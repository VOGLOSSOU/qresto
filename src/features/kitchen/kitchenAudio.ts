const SOUND_STORAGE_KEY = 'juna_qresto_kitchen_sound_v1';

interface WebkitWindow extends Window {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as WebkitWindow;
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function loadKitchenSoundEnabled(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveKitchenSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota errors
  }
}

let sharedAudioContext: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') {
    return sharedAudioContext;
  }
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;
  try {
    sharedAudioContext = new AudioCtx();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export const kitchenAudio = {
  /**
   * Unlocks/resumes the shared AudioContext during a user gesture (e.g. clicking the
   * sound toggle or an order action button) so subsequent realtime alerts can play
   * under browser autoplay policies.
   */
  unlock(): void {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {
        // Ignore browser autoplay restrictions
      });
    }
  },

  /**
   * Plays a short, pleasant two-tone chime via Web Audio API (no external audio file).
   * Returns true if synthesized, false if Web Audio API is unavailable or blocked.
   */
  playNewOrderBeep(): boolean {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        void ctx.resume().catch(() => {
          // Ignore browser autoplay restrictions until next user gesture
        });
      }

      const now = ctx.currentTime;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, now);
      oscillator.frequency.setValueAtTime(1174.66, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(now);
      oscillator.stop(now + 0.35);

      return true;
    } catch {
      return false;
    }
  },

  /**
   * Releases the cached AudioContext (used in tests or teardown).
   */
  reset(): void {
    sharedAudioContext = null;
  },
};
