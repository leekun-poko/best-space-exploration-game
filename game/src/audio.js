// Tiny generated sounds: a soft scan hum tick and a warm discovery chime,
// made with oscillators only, so the game needs no audio files at all.

export function createAudio() {
  let ctx = null;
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
  return {
    scan() { tone(880, 0, 0.08, 'sine', 0.04); },
    found() { tone(523, 0, 0.22, 'sine', 0.07); tone(659, 0.09, 0.22, 'sine', 0.07); tone(784, 0.18, 0.34, 'sine', 0.08); },
    warn() { tone(196, 0, 0.16, 'square', 0.03); },
  };
}
