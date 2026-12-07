let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainValue: number = 0.04,
  delaySec: number = 0,
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context errors in restricted environments
  }
}

export function playKeySound(enabled: boolean): void {
  if (!enabled) return;
  playTone(340, 0.045, 'triangle', 0.03);
}

export function playBackspaceSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(230, 0.05, 'triangle', 0.025);
}

export function playErrorSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(165, 0.09, 'sawtooth', 0.025, 0);
  playTone(145, 0.11, 'sawtooth', 0.025, 0.08);
}

export function playSubmitSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.06, 'sine', 0.025, 0);
  playTone(520, 0.07, 'sine', 0.025, 0.07);
}

export function playWinSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.045, 0.08);
  playTone(659.25, 0.14, 'triangle', 0.045, 0.19);
  playTone(783.99, 0.24, 'triangle', 0.05, 0.30);
}

export function playLoseSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(293.66, 0.14, 'sine', 0.035, 0.05);
  playTone(246.94, 0.2, 'sine', 0.035, 0.18);
}
