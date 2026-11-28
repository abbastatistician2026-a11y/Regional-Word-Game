// Gentle sound effects made on the phone (soft sine tones), so no audio files are downloaded.
let ctx = null;
let enabled = true;

export function setSounds(on) { enabled = on; }

function tone(freq, start, dur, gain = 0.08) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

export function play(kind) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (kind === 'right') { tone(660, 0, 0.18); tone(880, 0.08, 0.25); }
    if (kind === 'combo') { tone(660, 0, 0.15); tone(880, 0.07, 0.15); tone(1100, 0.14, 0.3); }
    if (kind === 'wrong') { tone(240, 0, 0.22, 0.05); }
    if (kind === 'done') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.4, 0.07)); }
  } catch { /* sound not available */ }
}
