// Deterministic seeded PRNG (Mulberry32) plus small helpers shared by every system.
// A run is fully described by its seed: map layout, enemy picks, card drafts and shuffles
// all draw from streams forked off the run seed, so the same seed replays the same spire.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
  }

  float() {
    return this.next();
  }

  // Inclusive integer in [lo, hi].
  int(lo, hi) {
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(p) {
    return this.next() < p;
  }

  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // A child stream whose sequence is independent of the parent's future draws.
  fork(tag) {
    let h = this.seed ^ 0x9e3779b9;
    for (let i = 0; i < tag.length; i++) {
      h = Math.imul(h ^ tag.charCodeAt(i), 0x01000193) >>> 0;
    }
    return new Rng(h);
  }
}

// Weighted pick: items with a higher weight are proportionally more likely.
export function weightedPick(rng, items, weightOf) {
  let total = 0;
  for (const item of items) total += weightOf(item);
  let roll = rng.float() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

// Hash a human seed string ("cinder-7") into a uint32.
export function seedFromString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
