// Tiny Web Audio synth — no external audio files needed.
let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delayMs = 0,
  slideTo?: number,
) {
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + delayMs / 1000;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** Bright "ting" when picking up a Nón Lá */
export function playTing(pitchStep = 0) {
  const base = 880 * Math.pow(1.06, pitchStep);
  tone(base, 0.18, 'triangle', 0.25);
  tone(base * 2, 0.12, 'sine', 0.12, 10);
}

/** Cascading coin-drop sparkle when the Rich Boss is tapped */
export function playCoinRain() {
  for (let i = 0; i < 6; i++) {
    tone(1200 + Math.random() * 800, 0.1, 'triangle', 0.15, i * 45);
  }
}

/** Rising "ka-ching" reward jingle */
export function playReward() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 90));
}

/** Soft alarm siren when the skunk or thief shows up */
export function playAlarm() {
  tone(600, 0.35, 'sawtooth', 0.08, 0, 300);
  tone(600, 0.35, 'sawtooth', 0.08, 380, 300);
}

/** Sad "womp" when the thief escapes with coins */
export function playLoss() {
  tone(400, 0.3, 'square', 0.12, 0, 150);
  tone(300, 0.4, 'square', 0.12, 200, 100);
}

/** Little "pop" when the skunk is hit */
export function playPoof() {
  tone(250, 0.12, 'square', 0.15, 0, 120);
}

/** Customer arriving bell */
export function playDoorBell() {
  tone(987, 0.15, 'sine', 0.2);
  tone(1318, 0.25, 'sine', 0.2, 120);
}
