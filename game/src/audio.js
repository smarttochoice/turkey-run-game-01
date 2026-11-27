// Tiny WebAudio sound effects, all synthesized — no audio files, no network.
// Everything is guarded: a browser with no audio (or a headless screenshot
// run) simply stays silent instead of throwing.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audioContext() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.1, delay = 0) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + delay);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + delay + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + delay);
    osc.stop(ac.currentTime + delay + dur + 0.02);
  } catch {
    // Sound is garnish; a failed beep never breaks the game.
  }
}

export const sfx = {
  click() {
    tone(440, 0.05, 'square', 0.05);
  },
  pickup() {
    tone(660, 0.07, 'sine', 0.1);
    tone(990, 0.09, 'sine', 0.09, 0.06);
  },
  hit() {
    tone(160, 0.18, 'sawtooth', 0.14);
    tone(90, 0.22, 'sawtooth', 0.12, 0.05);
  },
  level() {
    tone(587, 0.1, 'triangle', 0.1);
    tone(880, 0.14, 'triangle', 0.1, 0.09);
  },
  gate() {
    tone(523, 0.12, 'triangle', 0.11);
    tone(784, 0.16, 'triangle', 0.11, 0.1);
  },
  escaped() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.1));
  },
  caught() {
    tone(220, 0.3, 'sawtooth', 0.13);
    tone(110, 0.5, 'sawtooth', 0.13, 0.25);
  },
};
