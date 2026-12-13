// Dawnwater Angler — quests and achievements.
// Quests pay coins once; achievements toast and live on the trophy panel.
// Both are checked against plain stats so the playtest can assert them.

import { SPECIES } from './species.js';

export const QUESTS = [
  { id: 'first-five', name: 'First Five', desc: 'Catch 5 fish in total', reward: 60, goal: 5, progress: (s) => s.stats.caught },
  { id: 'rare-find', name: 'Rare Find', desc: 'Catch a Rare or better fish', reward: 120, goal: 1, progress: (s) => (s.stats.bestRarity >= 2 ? 1 : 0) },
  { id: 'market-day', name: 'Market Day', desc: 'Earn 500 coins from sales', reward: 150, goal: 500, progress: (s) => s.stats.earned },
  { id: 'full-spectrum', name: 'Full Spectrum', desc: 'Catch one fish of each rarity (Common to Epic)', reward: 300, goal: 4, progress: (s) => [0, 1, 2, 3].filter((r) => s.stats.rarities[r] > 0).length },
  { id: 'three-waters', name: 'Three Waters', desc: 'Catch a fish at all 3 spots', reward: 200, goal: 3, progress: (s) => Object.keys(s.stats.spots).length },
  { id: 'heavy-haul', name: 'Heavy Haul', desc: 'Land a fish over 5 kg', reward: 250, goal: 1, progress: (s) => (s.stats.heaviestKg >= 5 ? 1 : 0) },
  { id: 'dawn-patrol', name: 'Dawn Patrol', desc: 'Catch 3 fish at dawn', reward: 140, goal: 3, progress: (s) => s.stats.dawnCaught },
  { id: 'dex-half', name: 'Half the Dex', desc: 'Record 10 species in the Fishdex', reward: 400, goal: 10, progress: (s) => Object.keys(s.dex).length },
];

export const ACHIEVEMENTS = [
  { id: 'first-cast', name: 'First Cast', desc: 'Make your first cast', test: (s) => s.stats.casts >= 1 },
  { id: 'first-fish', name: 'First Fish', desc: 'Land your first catch', test: (s) => s.stats.caught >= 1 },
  { id: 'perfect-hook', name: 'Perfect Hook', desc: 'Hook a fish in the first 0.25s of the strike', test: (s) => s.stats.perfectHooks >= 1 },
  { id: 'surge-rider', name: 'Surge Rider', desc: 'Land a fish with fight strength 7+', test: (s) => s.stats.hardestLanded >= 7 },
  { id: 'line-snapper', name: 'Line Snapper', desc: 'Snap a line (it happens)', test: (s) => s.stats.snaps >= 1 },
  { id: 'big-spender', name: 'Big Spender', desc: 'Own the Carbon Rod or better', test: (s) => s.gear.rod >= 2 },
  { id: 'night-owl', name: 'Night Owl', desc: 'Catch a fish at night', test: (s) => s.stats.nightCaught >= 1 },
  { id: 'rain-dancer', name: 'Rain Dancer', desc: 'Catch a fish in the rain', test: (s) => s.stats.rainCaught >= 1 },
  { id: 'legend-hunter', name: 'Legend Hunter', desc: 'Catch the Firstlight Leviathan', test: (s) => !!s.dex['firstlight-leviathan'] },
  { id: 'completionist', name: 'Completionist', desc: 'Record all 20 species', test: (s) => Object.keys(s.dex).length >= SPECIES.length },
];

// Returns newly completed quests (and pays them) — call after any catch/sell.
export function settleQuests(state) {
  const done = [];
  for (const q of QUESTS) {
    if (state.questsDone.includes(q.id)) continue;
    if (q.progress(state) >= q.goal) {
      state.questsDone.push(q.id);
      state.coins += q.reward;
      done.push(q);
    }
  }
  return done;
}

// Returns newly unlocked achievements — call after any stat change.
export function settleAchievements(state) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (state.achievements.includes(a.id)) continue;
    if (a.test(state)) {
      state.achievements.push(a.id);
      fresh.push(a);
    }
  }
  return fresh;
}

export function questView(state) {
  return QUESTS.map((q) => ({
    id: q.id, name: q.name, desc: q.desc, reward: q.reward,
    progress: Math.min(q.progress(state), q.goal), goal: q.goal,
    done: state.questsDone.includes(q.id),
  }));
}
