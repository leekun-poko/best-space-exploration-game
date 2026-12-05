// A small seeded random generator (mulberry32). The same seed always builds
// the same star chart, so screenshot scenes and replays are deterministic.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(next, min, max) {
  return min + next() * (max - min);
}

export function pick(next, list) {
  return list[Math.floor(next() * list.length) % list.length];
}
