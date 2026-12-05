// Tiny generated sounds: a soft scan hum tick, a warm discovery chime and a
// quiet ambient pad that hums under the whole flight, made with oscillators
// only, so the game needs no audio files at all.

export function createAudio() {
  let ctx = null;
  let padNodes = null;
  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = false;
      }
    }
    return ctx || null;
  }
  function tone(freq, at, dur, type, gain) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur);
  }
  // The ambient pad: two low detuned triangles through a soft lowpass,
  // breathing slowly under everything. Started once, on launch.
  function pad() {
    const ac = ensure();
    if (!ac || padNodes) return;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.028, ac.currentTime + 2.5);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const oscA = ac.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.value = 55;
    const oscB = ac.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 82.41;
    oscB.detune.value = 4;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.009;
    lfo.connect(lfoGain).connect(amp.gain);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(amp).connect(ac.destination);
    oscA.start();
    oscB.start();
    lfo.start();
    padNodes = { oscA, oscB, lfo };
  }
  return {
    scan() { tone(880, 0, 0.08, 'sine', 0.04); },
    found() { tone(523, 0, 0.22, 'sine', 0.07); tone(659, 0.09, 0.22, 'sine', 0.07); tone(784, 0.18, 0.34, 'sine', 0.08); },
    warn() { tone(196, 0, 0.16, 'square', 0.03); },
    pad,
  };
}
