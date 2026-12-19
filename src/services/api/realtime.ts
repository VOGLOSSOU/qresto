import type { RealtimeEvent } from '@/types/domain';
import type { RealtimeListener, RealtimeService } from '@/services/types';
import { appConfig } from '@/config/env';
import { getCachedSession, getConnectionContext, onConnectionContextChange, setSessionAndNotify } from './client';

// Code fermé explicitement par le backend quand le jeton du personnel n'est
// plus valide (compte désactivé, jeton expiré) — voir
// juna-backend/.../realtime/index.ts, revalidateStaffConnections().
const SESSION_INVALID_CLOSE_CODE = 4001;

const RECONNECT_DELAY_MS = 2000;

function wsBaseUrl(): string {
  // apiBaseUrl est de la forme http(s)://host[:port]/api/v1 — le WebSocket
  // partage le même hôte et le même préfixe que les routes REST QResto.
  return appConfig.apiBaseUrl.replace(/^http/, 'ws');
}

export function createApiRealtimeService(): RealtimeService {
  const listeners = new Set<RealtimeListener>();
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let lastKey = '';
  let started = false;

  const notify = (event: RealtimeEvent) => {
    listeners.forEach((listener) => {
      try {
        listener(event);
      } catch {
        // Isole les erreurs d'un abonné pour ne jamais casser les autres.
      }
    });
  };

  const connect = () => {
    const { slug, tableNumber: publicTableNumber, token } = getConnectionContext();
    // Le personnel suit tout son restaurant : les lectures de tables ne
    // doivent pas rouvrir sa connexion et déclencher une boucle de rechargements.
    const tableNumber = token && getCachedSession()?.restaurantSlug === slug ? null : publicTableNumber;
    if (!slug) return; // Rien à ouvrir tant qu'aucune page n'a encore chargé de données pour un restaurant.

    const key = `${slug}|${tableNumber ?? ''}|${token ?? ''}`;
    if (key === lastKey && socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      return; // Contexte inchangé, connexion déjà ouverte/en cours : rien à refaire.
    }
    lastKey = key;

    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const params = new URLSearchParams({ restaurantSlug: slug });
    if (token) params.set('token', token);
    if (typeof tableNumber === 'number') params.set('tableNumber', String(tableNumber));

    const nextSocket = new WebSocket(`${wsBaseUrl()}/qresto/ws?${params.toString()}`);
    socket = nextSocket;

    nextSocket.onopen = () => {
      // Rien ne garantit qu'un événement manqué pendant la coupure/l'ouverture
      // précédente sera rejoué : chaque page abonnée doit recharger ses
      // données à chaque (ré)ouverture, pas seulement attendre le prochain
      // événement serveur (qui peut ne jamais arriver si rien d'autre ne
      // change entre-temps).
      notify({
        type: 'connection.resynced',
        restaurantSlug: slug,
        timestamp: new Date().toISOString(),
        payload: {},
      });
    };

    nextSocket.onmessage = (message: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(message.data) as RealtimeEvent;
        if (parsed && parsed.type && parsed.restaurantSlug) {
          notify(parsed);
        }
      } catch {
        // Message malformé : ignoré silencieusement, jamais de crash du flux temps réel.
      }
    };

    nextSocket.onclose = (event) => {
      if (socket !== nextSocket) return; // Une connexion plus récente a déjà pris le relais.
      socket = null;
      if (event.code === SESSION_INVALID_CLOSE_CODE) {
        // Compte désactivé ou jeton expiré détecté côté serveur sur une
        // connexion déjà ouverte : le jeton local ne doit jamais rester actif
        // en silence, toute l'app doit se déconnecter (voir AuthContext).
        setSessionAndNotify(null);
      }
      // Reconnexion automatique : une coupure réseau ou un redémarrage serveur
      // ne doit jamais laisser l'app silencieusement hors temps réel. Si le
      // jeton vient d'être effacé ci-dessus, cette reconnexion repart sans
      // lui (connexion publique) plutôt que de reboucler sur un jeton mort.
      reconnectTimer = setTimeout(() => {
        lastKey = ''; // Force la reconnexion même si le contexte n'a pas changé.
        connect();
      }, RECONNECT_DELAY_MS);
    };

    nextSocket.onerror = () => {
      // La fermeture consécutive (onclose) gère déjà la reconnexion.
    };
  };

  const ensureStarted = () => {
    if (started) return;
    started = true;
    onConnectionContextChange(connect);
    connect();
  };

  return {
    subscribe(listener: RealtimeListener) {
      ensureStarted();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    publish() {
      // Les événements réels arrivent uniquement par le WebSocket serveur :
      // aucune page n'appelle publish() en mode API (vérifié dans tout le
      // code des features), ce n'est utile qu'au bus local du mode mock.
    },
  };
}
