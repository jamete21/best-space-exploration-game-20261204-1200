// rng.js — a tiny seeded pseudo-random generator (mulberry32).
// One job: make the sector deterministic. Same seed, same stars,
// same asteroids, same nebulae, every run, every machine.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max] inclusive from a rng function.
// Bounds are forgiven in either order so a caller typo cannot invert
// the range and return NaN into the world layout.
export function randInt(rng, min, max) {
  if (max < min) [min, max] = [max, min];
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick a float in [min, max) from a rng function.
export function randFloat(rng, min, max) {
  if (max < min) [min, max] = [max, min];
  return min + rng() * (max - min);
}

// Pick one element of an array using a rng function.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
