import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  kitchenAudio,
  loadKitchenSoundEnabled,
  saveKitchenSoundEnabled,
} from './kitchenAudio';

describe('kitchenAudio', () => {
  const originalAudioContext = window.AudioContext;

  afterEach(() => {
    kitchenAudio.reset();
    window.AudioContext = originalAudioContext;
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('returns false safely when Web Audio API is unavailable', () => {
    // @ts-expect-error testing missing browser API
    window.AudioContext = undefined;
    expect(kitchenAudio.playNewOrderBeep()).toBe(false);
  });

  it('reuses a shared AudioContext unlocked on user gesture and synthesizes a beep', () => {
    const start = vi.fn();
    const stop = vi.fn();
    const connectOsc = vi.fn();
    const connectGain = vi.fn();
    const setValueAtTime = vi.fn();
    const exponentialRampToValueAtTime = vi.fn();
    const resume = vi.fn().mockResolvedValue(undefined);

    // Regular function (not arrow) so the mock is constructible with `new` (Vitest >= 4).
    const mockAudioContext = vi.fn().mockImplementation(function () {
      return {
        currentTime: 0,
        state: 'suspended',
        destination: {},
        resume,
        createOscillator: () => ({
          type: 'sine',
          frequency: { setValueAtTime },
          connect: connectOsc,
          start,
          stop,
        }),
        createGain: () => ({
          gain: { setValueAtTime, exponentialRampToValueAtTime },
          connect: connectGain,
        }),
      };
    });

    window.AudioContext = mockAudioContext as unknown as typeof AudioContext;

    kitchenAudio.unlock();
    const playedFirst = kitchenAudio.playNewOrderBeep();
    const playedSecond = kitchenAudio.playNewOrderBeep();

    expect(playedFirst).toBe(true);
    expect(playedSecond).toBe(true);
    expect(mockAudioContext).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalled();
    expect(connectOsc).toHaveBeenCalledTimes(2);
    expect(connectGain).toHaveBeenCalledTimes(2);
    expect(start).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('defaults sound preference to enabled and persists toggles in localStorage', () => {
    expect(loadKitchenSoundEnabled()).toBe(true);

    saveKitchenSoundEnabled(false);
    expect(loadKitchenSoundEnabled()).toBe(false);

    saveKitchenSoundEnabled(true);
    expect(loadKitchenSoundEnabled()).toBe(true);
  });
});
