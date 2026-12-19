import type { RealtimeEvent } from '@/types/domain';
import type { RealtimeListener, RealtimeService } from '@/services/types';
import { appConfig } from '@/config/env';
import { getConnectionContext, onConnectionContextChange } from './client';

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
    const { slug, tableNumber, token } = getConnectionContext();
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

    nextSocket.onclose = () => {
      if (socket !== nextSocket) return; // Une connexion plus récente a déjà pris le relais.
      socket = null;
      // Reconnexion automatique : une coupure réseau ou un redémarrage serveur
      // ne doit jamais laisser l'app silencieusement hors temps réel.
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
