// Synthesized Web Audio sound effects (zero external MP3 files)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type SoundPresetId =
  | 'coin'
  | 'jump'
  | 'checkpoint'
  | 'hurt'
  | 'sword'
  | 'laser'
  | 'click'
  | 'publish'
  | 'bounce'
  | 'portal'
  | 'victory'
  | 'ambient_wind';

export function playSynthSound(preset: SoundPresetId, volume = 0.25): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    gainVal = volume,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now + delay);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + delay + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.02);
  };

  switch (preset) {
    case 'coin':
      tone('sine', 988, 988, 0.09, 0, volume);
      tone('sine', 1319, 1319, 0.22, 0.08, volume);
      break;
    case 'jump':
      tone('triangle', 190, 460, 0.16, 0, volume * 0.8);
      break;
    case 'checkpoint':
      tone('sine', 523, 523, 0.12, 0, volume);
      tone('sine', 659, 659, 0.12, 0.1, volume);
      tone('sine', 784, 784, 0.24, 0.2, volume);
      break;
    case 'hurt':
      tone('sawtooth', 190, 70, 0.22, 0, volume * 0.7);
      break;
    case 'sword':
      tone('sawtooth', 420, 120, 0.14, 0, volume * 0.6);
      break;
    case 'laser':
      tone('square', 980, 180, 0.18, 0, volume * 0.5);
      break;
    case 'bounce':
      tone('sine', 160, 620, 0.22, 0, volume * 0.9);
      break;
    case 'portal':
      tone('sine', 300, 880, 0.28, 0, volume * 0.6);
      tone('triangle', 450, 1100, 0.28, 0.06, volume * 0.45);
      break;
    case 'victory':
      tone('triangle', 523, 523, 0.14, 0, volume);
      tone('triangle', 659, 659, 0.14, 0.12, volume);
      tone('triangle', 784, 784, 0.14, 0.24, volume);
      tone('triangle', 1046, 1046, 0.4, 0.36, volume);
      break;
    case 'publish':
      tone('sine', 440, 660, 0.15, 0, volume * 0.7);
      tone('sine', 660, 880, 0.28, 0.14, volume * 0.7);
      break;
    case 'ambient_wind':
      tone('sine', 140, 180, 0.5, 0, volume * 0.25);
      break;
    case 'click':
    default:
      tone('sine', 640, 420, 0.05, 0, volume * 0.4);
      break;
  }
}
