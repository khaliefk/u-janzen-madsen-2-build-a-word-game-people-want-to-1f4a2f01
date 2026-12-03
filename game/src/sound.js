// Small generated sound effects with WebAudio: no audio files, no network.
// Each effect is a short tone shape composed here; Alt+M or the Sound
// button mutes (plain M types during play and mutes outside it).

let ctx = null;
let muted = false;

function audio() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Accepted word: a rising two-note chirp that climbs with the streak. */
export function playAccept(streak) {
  const base = 440 + Math.min(8, streak) * 30;
  tone(base, 0, 0.09, 'triangle', 0.14);
  tone(base * 1.5, 0.07, 0.12, 'triangle', 0.12);
}

/** Refused word: a low, flat buzz. */
export function playReject() {
  tone(160, 0, 0.16, 'sawtooth', 0.07);
  tone(120, 0.02, 0.16, 'sawtooth', 0.06);
}

/** The drift lands: a quick sweep up. */
export function playDrift() {
  tone(520, 0, 0.1, 'sine', 0.1);
  tone(700, 0.08, 0.1, 'sine', 0.1);
  tone(920, 0.16, 0.16, 'sine', 0.1);
}

/** Word clock ran out: two falling notes. */
export function playTimeout() {
  tone(380, 0, 0.14, 'triangle', 0.12);
  tone(240, 0.12, 0.2, 'triangle', 0.12);
}

/** Chain complete: a small arpeggio. */
export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.18, 'triangle', 0.12));
}

/** Round lost: a slow descent. */
export function playOver() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.13, 0.2, 'triangle', 0.11));
}

/** Flip the mute flag and report the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Whether sound is currently muted. */
export function isMuted() {
  return muted;
}
