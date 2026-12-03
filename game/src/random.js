// Seeded random helpers. A fixed seed makes the screenshot scenes repeatable;
// normal play seeds from the clock so every round differs.

/** mulberry32: a tiny deterministic generator returning floats in [0, 1). */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from a non-empty array. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Integer in [low, high], inclusive. */
export function intBetween(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}
