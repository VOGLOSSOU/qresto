import type { RealtimeEvent } from '@/types/domain';
import type { RealtimeListener, RealtimeService } from '@/services/types';

const CHANNEL_NAME = 'juna-qresto-realtime';
const REALTIME_STORAGE_KEY = 'juna_qresto_realtime_event_v1';

export function createMockRealtimeService(): RealtimeService {
  const listeners = new Set<RealtimeListener>();
  let channel: BroadcastChannel | null = null;
  let storageBound = false;
  let transportInitialized = false;

  const notifyLocal = (event: RealtimeEvent) => {
    listeners.forEach((listener) => {
      try {
        listener(event);
      } catch {
        // Isolate listener failures
      }
    });
  };

  const ensureTransport = () => {
    if (transportInitialized || typeof window === 'undefined') return;
    transportInitialized = true;

    if (typeof window.BroadcastChannel !== 'undefined') {
      try {
        channel = new window.BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (msg: MessageEvent<RealtimeEvent>) => {
          if (msg.data && msg.data.type) {
            notifyLocal(msg.data);
          }
        };
        return;
      } catch {
        channel = null;
      }
    }

    // Fallback to window storage events only when BroadcastChannel is unavailable.
    if (!storageBound) {
      window.addEventListener('storage', (event) => {
        if (event.key !== REALTIME_STORAGE_KEY || !event.newValue) return;
        try {
          const parsed = JSON.parse(event.newValue) as RealtimeEvent;
          if (parsed && parsed.type && parsed.restaurantSlug) {
            notifyLocal(parsed);
          }
        } catch {
          // Ignore malformed payloads
        }
      });
      storageBound = true;
    }
  };

  return {
    subscribe(listener: RealtimeListener) {
      ensureTransport();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    publish(event: RealtimeEvent) {
      ensureTransport();
      notifyLocal(event);
      if (channel) {
        try {
          channel.postMessage(event);
          return;
        } catch {
          // Fall through to storage fallback if channel closed
        }
      }

      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        try {
          window.localStorage.setItem(REALTIME_STORAGE_KEY, JSON.stringify(event));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
  };
}
