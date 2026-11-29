// Seeded randomness for Boltbay Workshop: every scene that must look the
// same on every load (screenshot stages, scattered props) draws from a
// mulberry32 stream keyed by an explicit seed, never from Math.random.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, low, high) {
  return low + random() * (high - low);
}

export function randomInt(random, low, high) {
  return Math.floor(randomRange(random, low, high + 1));
}

export function pickRandom(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}
