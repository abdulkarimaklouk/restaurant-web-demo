/**
 * Local browser-generated chime using Web Audio API.
 * Uses zero external assets, zero network calls, and requests zero device permissions.
 */

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) return null;

  try {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Plays a short, pleasant two-note chime suitable for an incoming restaurant order.
 * Returns true if the audio nodes were scheduled successfully; otherwise false.
 */
export function playNewOrderChime(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Autoplay restriction — safely ignore
      });
    }

    const now = ctx.currentTime;

    const scheduleTone = (freq: number, startOffset: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Soft pleasant two-tone notification chime (C6 -> E6)
    scheduleTone(1046.5, 0, 0.16, 0.12);
    scheduleTone(1318.5, 0.12, 0.22, 0.14);

    return true;
  } catch {
    return false;
  }
}
