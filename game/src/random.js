// Dawnwater Angler — seeded randomness and smooth value noise.
// Everything random in the game flows from mulberry32 so a ?seed=N run
// replays the same fish, weather and fights in tests and screenshots.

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
  float() { return this.next(); }
  range(lo, hi) { return lo + this.next() * (hi - lo); }
  int(lo, hi) { return Math.floor(this.range(lo, hi + 1)); }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  chance(p) { return this.next() < p; }
  // Weighted pick over [item, weight] pairs; returns the item.
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [item, w] of pairs) {
      roll -= w;
      if (roll <= 0) return item;
    }
    return pairs[pairs.length - 1][0];
  }
}

// Deterministic 2D value noise (simplex-noise-style, hand-rolled): a hashed
// lattice with smoothstep interpolation, used for water sparkle, cloud drift
// and reed sway so the scene breathes without any library.
function latticeHash(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x, y, seed = 7) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = latticeHash(ix, iy, seed), b = latticeHash(ix + 1, iy, seed);
  const c = latticeHash(ix, iy + 1, seed), d = latticeHash(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function fbm2D(x, y, seed = 7) {
  return valueNoise2D(x, y, seed) * 0.65 + valueNoise2D(x * 2.1, y * 2.1, seed + 31) * 0.35;
}

// Parse ?seed=N (and ?shot=) from a location search string; pure for tests.
export function seedFromSearch(search) {
  const m = /[?&]seed=(\d+)/.exec(search || '');
  return m ? Number(m[1]) >>> 0 : 20261213;
}
