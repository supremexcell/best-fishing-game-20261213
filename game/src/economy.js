// Dawnwater Angler — tackle shop: rods, line, lures and the creel.
// Gear changes the game: rods cast farther and forgive tension, line raises
// the snap threshold, lures unlock species that ignore a bare worm.

export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, castMax: 0.62, tensionForgive: 1.0, blurb: 'A bent branch and hope.' },
  { id: 'willow', name: 'Willow Rod', price: 120, castMax: 0.78, tensionForgive: 1.25, blurb: 'Longer casts, softer hands.' },
  { id: 'carbon', name: 'Carbon Rod', price: 380, castMax: 0.92, tensionForgive: 1.5, blurb: 'Feather light, fights hard.' },
  { id: 'dawnmaster', name: 'Dawnmaster Rod', price: 900, castMax: 1.0, tensionForgive: 1.9, blurb: 'Built for the Leviathan.' },
];

export const LINES = [
  { id: 'thread', name: 'Cotton Thread', price: 0, snapAt: 1.0, blurb: 'Snaps if you bully it.' },
  { id: 'braid', name: 'Braided Line', price: 150, snapAt: 1.25, blurb: 'Holds through a surge.' },
  { id: 'titan', name: 'Titan Weave', price: 450, snapAt: 1.55, blurb: 'Nearly unbreakable.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, blurb: 'Everything nibbles a worm.' },
  { id: 'fly', name: 'Mayfly', price: 80, blurb: 'Surface feeders rise for it.' },
  { id: 'spinner', name: 'Copper Spinner', price: 200, blurb: 'Flash that predators chase.' },
  { id: 'minnow', name: 'Live Minnow', price: 320, blurb: 'The big ones cannot resist.' },
];

export const CREEL_SIZES = [
  { id: 'pocket', name: 'Pocket Creel', price: 0, capacity: 6, blurb: 'Holds 6 fish.' },
  { id: 'willow-creel', name: 'Willow Creel', price: 100, capacity: 12, blurb: 'Holds 12 fish.' },
  { id: 'tackle-vault', name: 'Tackle Vault', price: 300, capacity: 24, blurb: 'Holds 24 fish.' },
];

export function gearOf(state) {
  return {
    rod: RODS[state.gear.rod] || RODS[0],
    line: LINES[state.gear.line] || LINES[0],
    creel: CREEL_SIZES[state.gear.creel] || CREEL_SIZES[0],
    baits: state.gear.baits,
  };
}

// Every purchasable row for the shop panel, with owned/next state resolved.
export function shopRows(state) {
  const rows = [];
  const tier = (kind, list, ownedIdx) => {
    list.forEach((item, i) => {
      rows.push({
        kind, index: i, id: item.id, name: item.name, price: item.price, blurb: item.blurb,
        state: i < ownedIdx ? 'owned' : i === ownedIdx ? 'equipped' : i === ownedIdx + 1 ? 'next' : 'locked',
      });
    });
  };
  tier('rod', RODS, state.gear.rod);
  tier('line', LINES, state.gear.line);
  tier('creel', CREEL_SIZES, state.gear.creel);
  for (const b of BAITS) {
    rows.push({
      kind: 'bait', index: BAITS.indexOf(b), id: b.id, name: b.name, price: b.price, blurb: b.blurb,
      state: state.gear.baits.includes(b.id) ? (state.bait === b.id ? 'equipped' : 'owned') : 'next',
    });
  }
  return rows;
}

// Buy one shop row. Returns {ok, reason}. Pure: mutates only the state copy
// it is handed, so the playtest can drive purchases headlessly.
export function buy(state, row) {
  if (row.state === 'equipped' || row.state === 'owned') {
    if (row.kind === 'bait') { state.bait = row.id; return { ok: true, reason: 'equipped' }; }
    return { ok: false, reason: 'already-owned' };
  }
  if (row.state === 'locked') return { ok: false, reason: 'buy-the-tier-before' };
  if (state.coins < row.price) return { ok: false, reason: 'not-enough-coins' };
  state.coins -= row.price;
  if (row.kind === 'rod') state.gear.rod = row.index;
  else if (row.kind === 'line') state.gear.line = row.index;
  else if (row.kind === 'creel') state.gear.creel = row.index;
  else if (row.kind === 'bait') { state.gear.baits.push(row.id); state.bait = row.id; }
  return { ok: true, reason: 'bought' };
}

// Sell every fish in the creel; returns the coins earned.
export function sellCreel(state) {
  const total = state.creel.reduce((sum, f) => sum + f.value, 0);
  state.coins += total;
  state.stats.earned += total;
  state.dayEarned += total;
  state.creel = [];
  return total;
}

export function creelValue(state) {
  return state.creel.reduce((sum, f) => sum + f.value, 0);
}
