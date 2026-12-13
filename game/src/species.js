// Dawnwater Angler — the species table: 20 original fish across 3 waters.
// Rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary.
// Depth band: 0 shallow, 1 mid, 2 deep. Time: dawn/day/dusk/night/any.
// Bait: worm, fly, spinner, minnow. Fight: 1 (gentle) .. 10 (leviathan).

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_STARS = ['★', '★★', '★★★', '★★★★', '★★★★★'];
export const RARITY_MULT = [1, 1.8, 3.2, 6, 12];

export const SPOTS = [
  { id: 'dawn-pond', name: 'Dawn Pond', blurb: 'Still water, first light, easy casts.', biteRate: 1.0, unlockDay: 1 },
  { id: 'reed-river', name: 'Reed River', blurb: 'Moving current; trout hold in the seams.', biteRate: 0.9, unlockDay: 1 },
  { id: 'deep-lake', name: 'Deep Lake', blurb: 'Cold and dark. Big fish, long fights.', biteRate: 0.75, unlockDay: 2 },
];

// body/fin/belly are canvas colours; pattern: spots|stripes|plain|glow|scales
export const SPECIES = [
  // ---- Dawn Pond ----
  { id: 'pebble-perch', name: 'Pebble Perch', spot: 'dawn-pond', depth: 0, rarity: 0, wMin: 0.1, wMax: 0.6, lenCm: 14, coinsPerKg: 40, bait: 'worm', time: 'any', fight: 1, body: '#8fae6b', fin: '#5d7d43', belly: '#e8ecc8', pattern: 'stripes' },
  { id: 'sunspotted-minnow', name: 'Sunspotted Minnow', spot: 'dawn-pond', depth: 0, rarity: 0, wMin: 0.05, wMax: 0.3, lenCm: 9, coinsPerKg: 55, bait: 'fly', time: 'day', fight: 1, body: '#e9c46a', fin: '#c98f2e', belly: '#fdf3d0', pattern: 'spots' },
  { id: 'reed-darter', name: 'Reed Darter', spot: 'dawn-pond', depth: 0, rarity: 1, wMin: 0.2, wMax: 0.9, lenCm: 18, coinsPerKg: 70, bait: 'fly', time: 'dawn', fight: 2, body: '#6bb3a7', fin: '#3f7d72', belly: '#dff2ec', pattern: 'stripes' },
  { id: 'dawnfin-carp', name: 'Dawnfin Carp', spot: 'dawn-pond', depth: 1, rarity: 1, wMin: 0.8, wMax: 3.2, lenCm: 34, coinsPerKg: 45, bait: 'worm', time: 'dawn', fight: 3, body: '#d9a05b', fin: '#a96f33', belly: '#f7e3bd', pattern: 'scales' },
  { id: 'mudwhisker', name: 'Mudwhisker Catfish', spot: 'dawn-pond', depth: 2, rarity: 1, wMin: 1.0, wMax: 4.5, lenCm: 42, coinsPerKg: 50, bait: 'worm', time: 'night', fight: 4, body: '#7a6a8a', fin: '#4e425e', belly: '#cfc4dd', pattern: 'plain' },
  { id: 'amber-koi', name: 'Amber Koi', spot: 'dawn-pond', depth: 1, rarity: 2, wMin: 0.6, wMax: 2.4, lenCm: 30, coinsPerKg: 160, bait: 'fly', time: 'dusk', fight: 3, body: '#f4a259', fin: '#bc4b26', belly: '#ffe8cf', pattern: 'spots' },
  { id: 'mirror-eel', name: 'Mirror Eel', spot: 'dawn-pond', depth: 2, rarity: 2, wMin: 0.5, wMax: 2.0, lenCm: 55, coinsPerKg: 190, bait: 'minnow', time: 'night', fight: 5, body: '#b8c9d9', fin: '#7d94ab', belly: '#eef4fa', pattern: 'glow' },
  // ---- Reed River ----
  { id: 'silver-dace', name: 'Silver Dace', spot: 'reed-river', depth: 0, rarity: 0, wMin: 0.1, wMax: 0.5, lenCm: 13, coinsPerKg: 60, bait: 'fly', time: 'day', fight: 2, body: '#c9d4dc', fin: '#8fa3b3', belly: '#ffffff', pattern: 'plain' },
  { id: 'copper-chub', name: 'Copper Chub', spot: 'reed-river', depth: 1, rarity: 0, wMin: 0.3, wMax: 1.4, lenCm: 22, coinsPerKg: 55, bait: 'worm', time: 'any', fight: 2, body: '#b87333', fin: '#7c4a1e', belly: '#f2d5ae', pattern: 'scales' },
  { id: 'glassfin-trout', name: 'Glassfin Trout', spot: 'reed-river', depth: 1, rarity: 1, wMin: 0.4, wMax: 1.8, lenCm: 28, coinsPerKg: 110, bait: 'fly', time: 'dawn', fight: 4, body: '#9fc5d8', fin: '#e08a7a', belly: '#f4e9e2', pattern: 'spots' },
  { id: 'stone-loach', name: 'Stone Loach', spot: 'reed-river', depth: 2, rarity: 1, wMin: 0.2, wMax: 0.8, lenCm: 16, coinsPerKg: 95, bait: 'worm', time: 'any', fight: 2, body: '#8a7f6a', fin: '#5c5340', belly: '#e3dcc9', pattern: 'spots' },
  { id: 'heron-pike', name: 'Heron Pike', spot: 'reed-river', depth: 1, rarity: 2, wMin: 1.2, wMax: 5.0, lenCm: 58, coinsPerKg: 120, bait: 'spinner', time: 'day', fight: 6, body: '#5f7f5a', fin: '#37502f', belly: '#e6eec9', pattern: 'spots' },
  { id: 'emberfin-salmon', name: 'Emberfin Salmon', spot: 'reed-river', depth: 1, rarity: 2, wMin: 1.5, wMax: 6.0, lenCm: 62, coinsPerKg: 170, bait: 'spinner', time: 'dusk', fight: 7, body: '#d97b5f', fin: '#8f3b2a', belly: '#f6d9c8', pattern: 'scales' },
  { id: 'kingfisher-bass', name: 'Kingfisher Bass', spot: 'reed-river', depth: 2, rarity: 3, wMin: 2.0, wMax: 7.5, lenCm: 55, coinsPerKg: 260, bait: 'minnow', time: 'dawn', fight: 8, body: '#3e7cb1', fin: '#e07a3f', belly: '#d9ecf7', pattern: 'stripes' },
  // ---- Deep Lake ----
  { id: 'abyss-perch', name: 'Abyss Perch', spot: 'deep-lake', depth: 2, rarity: 1, wMin: 0.5, wMax: 2.2, lenCm: 26, coinsPerKg: 130, bait: 'minnow', time: 'any', fight: 4, body: '#4a5a7d', fin: '#2c3752', belly: '#b9c6de', pattern: 'stripes' },
  { id: 'crystal-walleye', name: 'Crystal Walleye', spot: 'deep-lake', depth: 2, rarity: 2, wMin: 1.0, wMax: 4.0, lenCm: 48, coinsPerKg: 210, bait: 'spinner', time: 'night', fight: 6, body: '#cfd8dc', fin: '#90a4ae', belly: '#ffffff', pattern: 'glow' },
  { id: 'lantern-pike', name: 'Lantern Pike', spot: 'deep-lake', depth: 1, rarity: 2, wMin: 1.4, wMax: 5.5, lenCm: 66, coinsPerKg: 200, bait: 'minnow', time: 'dusk', fight: 7, body: '#546e5a', fin: '#ffd54f', belly: '#e8f0d8', pattern: 'glow' },
  { id: 'moonwater-sturgeon', name: 'Moonwater Sturgeon', spot: 'deep-lake', depth: 2, rarity: 3, wMin: 4.0, wMax: 14.0, lenCm: 120, coinsPerKg: 240, bait: 'minnow', time: 'night', fight: 9, body: '#6d7f8e', fin: '#3d4a57', belly: '#dfe7ee', pattern: 'scales' },
  { id: 'grandfather-whisker', name: 'Grandfather Whisker', spot: 'deep-lake', depth: 2, rarity: 3, wMin: 5.0, wMax: 18.0, lenCm: 135, coinsPerKg: 280, bait: 'worm', time: 'night', fight: 9, body: '#5e5480', fin: '#372f52', belly: '#c9c0e0', pattern: 'plain' },
  { id: 'firstlight-leviathan', name: 'Firstlight Leviathan', spot: 'deep-lake', depth: 2, rarity: 4, wMin: 12.0, wMax: 40.0, lenCm: 210, coinsPerKg: 500, bait: 'minnow', time: 'dawn', fight: 10, body: '#f2b04e', fin: '#7fb3d5', belly: '#fff3d6', pattern: 'glow' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || null;
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// Activity weight of one species right now: spot, depth band, bait, time of
// day and weather all matter, so where and when you fish changes the catch.
export function speciesWeight(sp, ctx) {
  if (sp.spot !== ctx.spot) return 0;
  let w = [100, 55, 22, 7, 2][sp.rarity];
  const depthGap = Math.abs(sp.depth - ctx.depth);
  w *= depthGap === 0 ? 1 : depthGap === 1 ? 0.35 : 0.08;
  if (sp.bait === ctx.bait) w *= 2.2;
  if (sp.time === 'any') w *= 1;
  else if (sp.time === ctx.phase) w *= 2.4;
  else w *= 0.25;
  if (ctx.weather === 'rain' && sp.depth === 0) w *= 1.4;
  if (ctx.weather === 'clear' && ctx.phase === 'day' && sp.depth === 2) w *= 0.7;
  return w;
}

export function pickSpecies(rng, ctx) {
  const pairs = SPECIES.map((sp) => [sp, speciesWeight(sp, ctx)]).filter(([, w]) => w > 0);
  return rng.weighted(pairs);
}

// Roll a caught fish: weight skews small, length follows weight, value is
// coinsPerKg * weight * rarity multiplier, rounded to whole coins.
export function rollFish(rng, sp) {
  const t = Math.pow(rng.float(), 1.6);
  const weightKg = sp.wMin + (sp.wMax - sp.wMin) * t;
  const lengthCm = Math.round(sp.lenCm * (0.55 + 0.45 * Math.cbrt(weightKg / sp.wMax)) * rng.range(0.95, 1.05));
  const value = Math.max(1, Math.round(sp.coinsPerKg * weightKg * RARITY_MULT[sp.rarity] * 0.35));
  return { speciesId: sp.id, weightKg: Math.round(weightKg * 100) / 100, lengthCm, value };
}
