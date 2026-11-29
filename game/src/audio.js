// Tiny WebAudio synth for hits, blocks, jumps and the round bell.
// No audio files: every sound is an oscillator blip shaped in code.
let ctx = null;
let enabled = true;

export function toggleSound() {
  enabled = !enabled;
  return enabled;
}
export function soundOn() { return enabled; }

function tone(freq, seconds, type, gain, slideTo) {
  if (!enabled) return;
  try {
    if (ctx === null) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Audio is a garnish; a silent browser never breaks the fight.
  }
}

export const sfx = {
  light() { tone(320, 0.07, 'square', 0.12, 140); },
  heavy() { tone(180, 0.14, 'sawtooth', 0.18, 60); },
  block() { tone(520, 0.06, 'triangle', 0.14, 380); },
  jump() { tone(240, 0.12, 'sine', 0.1, 520); },
  special() { tone(140, 0.22, 'sawtooth', 0.16, 700); },
  ko() { tone(420, 0.5, 'square', 0.2, 50); },
  bell() { tone(880, 0.3, 'sine', 0.16); tone(1320, 0.24, 'sine', 0.1); },
  select() { tone(660, 0.08, 'square', 0.1, 880); },
};
