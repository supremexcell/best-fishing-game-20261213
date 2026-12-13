// Dawnwater Angler — headless playtest. Drives the DOM-free sim through
// cast -> bite -> hook -> fight -> catch -> sell -> buy -> quest, plus the
// snap/escape paths, day rollover and save round-trip. Run: node playtest.mjs

import { Sim, phaseOf, clockLabel } from './game/src/sim.js';
import { SPECIES, SPOTS, speciesWeight, pickSpecies, rollFish } from './game/src/species.js';
import { shopRows, buy, sellCreel, creelValue } from './game/src/economy.js';
import { QUESTS, ACHIEVEMENTS, questView } from './game/src/quests.js';
import { Rng, mulberry32, seedFromSearch, valueNoise2D } from './game/src/random.js';

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log(`  ok ${name}`); }
  else { fail++; console.log(`  FAIL ${name}`); }
}

// Angler AI: hooks on strike, reels below 55% tension, eases in surges.
function fishOnce(sim, power = 0.7, depth = 1, maxSteps = 4000) {
  if (sim.mode !== 'idle') return 'busy';
  sim.cast(power, depth);
  for (let i = 0; i < maxSteps; i++) {
    if (sim.mode === 'strike') sim.hook();
    else if (sim.mode === 'fight') sim.setReeling(sim.tension < sim.gear.line.snapAt * 0.55 && sim.surging <= 0);
    else if (sim.mode === 'result') {
      const r = sim.result;
      if (r === 'caught') sim.dismissCard();
      else sim.step(1.5);
      return r;
    }
    sim.step(1 / 60);
  }
  return 'timeout';
}

console.log('species table');
ok(SPECIES.length === 20, 'exactly 20 species');
ok(SPOTS.length === 3, 'exactly 3 spots');
ok(new Set(SPECIES.map((s) => s.id)).size === 20, 'species ids unique');
ok(SPOTS.every((sp) => SPECIES.some((s) => s.spot === sp.id)), 'every spot has species');
ok(SPECIES.every((s) => s.wMin < s.wMax && s.fight >= 1 && s.fight <= 10), 'weight/fight ranges sane');
ok(SPECIES.some((s) => s.rarity === 4), 'a legendary exists');
ok(QUESTS.length >= 6, 'at least 6 quests');
ok(ACHIEVEMENTS.length >= 8, 'at least 8 achievements');

console.log('rng');
const r1 = mulberry32(42), r2 = mulberry32(42);
ok(r1() === r2() && r1() === r2(), 'mulberry32 deterministic');
ok(seedFromSearch('?seed=99') === 99, 'seed parsed from query');
ok(valueNoise2D(3.3, 4.4) === valueNoise2D(3.3, 4.4), 'value noise deterministic');

console.log('species picking');
const rng = new Rng(7);
const dawnCtx = { spot: 'dawn-pond', depth: 0, bait: 'fly', phase: 'dawn', weather: 'clear' };
ok(speciesWeight(SPECIES.find((s) => s.id === 'reed-darter'), dawnCtx) > 0, 'reed darter active at dawn pond');
ok(speciesWeight(SPECIES.find((s) => s.id === 'firstlight-leviathan'), dawnCtx) === 0, 'leviathan not in dawn pond');
let sawDarter = false;
for (let i = 0; i < 300; i++) if (pickSpecies(rng, dawnCtx).id === 'reed-darter') sawDarter = true;
ok(sawDarter, 'weighted pick finds the darter');
const rolled = rollFish(rng, SPECIES[0]);
ok(rolled.weightKg >= SPECIES[0].wMin && rolled.weightKg <= SPECIES[0].wMax && rolled.value >= 1, 'rollFish within range');

console.log('core loop');
const sim = new Sim(1234);
ok(sim.mode === 'idle', 'starts idle');
ok(sim.cast(0.7, 1) === true && sim.mode === 'flying', 'cast launches');
ok(sim.castDist > 6, 'cast distance from power');
let sawWaiting = false, sawStrike = false;
for (let i = 0; i < 600 && sim.mode !== 'fight'; i++) {
  if (sim.mode === 'waiting') sawWaiting = true;
  if (sim.mode === 'strike') { sawStrike = true; sim.hook(); }
  sim.step(1 / 60);
}
ok(sawWaiting, 'bobber lands and waits');
ok(sawStrike, 'strike window opens');
ok(sim.mode === 'fight', 'hook starts the fight');
ok(sim.fish && sim.fish.weightKg > 0, 'hooked fish has weight');
for (let i = 0; i < 4000 && sim.mode === 'fight'; i++) {
  sim.setReeling(sim.tension < sim.gear.line.snapAt * 0.55 && sim.surging <= 0);
  sim.step(1 / 60);
}
ok(sim.result === 'caught', 'careful reeling lands the fish');
ok(sim.state.dayCaught === 1, 'catch is counted in the day counter');
ok(sim.state.creel.length === 1, 'fish lands in the creel');
ok(Object.keys(sim.state.dex).length === 1, 'fishdex records the species');
sim.dismissCard();

console.log('miss paths');
const early = new Sim(55);
early.cast(0.6, 1);
for (let i = 0; i < 200 && early.mode !== 'waiting'; i++) early.step(1 / 60);
ok(early.hook() === 'too-early', 'hooking during the wait scares the fish');
const late = new Sim(56);
late.cast(0.6, 1);
for (let i = 0; i < 1200 && late.mode !== 'result'; i++) late.step(1 / 60);
ok(late.result === 'too-late', 'an ignored strike escapes');

console.log('snap and slack paths');
const snapper = new Sim(77);
snapper.cast(0.9, 2);
for (let i = 0; i < 1200 && snapper.mode !== 'fight'; i++) {
  if (snapper.mode === 'strike') snapper.hook();
  snapper.step(1 / 60);
}
snapper.setReeling(true);
for (let i = 0; i < 1200 && snapper.mode === 'fight'; i++) snapper.step(1 / 60);
ok(snapper.result === 'snapped', 'mashing the reel snaps the line');
ok(snapper.state.stats.snaps === 1, 'snap counted');
const slacker = new Sim(78);
slacker.cast(0.9, 2);
for (let i = 0; i < 1200 && slacker.mode !== 'fight'; i++) {
  if (slacker.mode === 'strike') slacker.hook();
  slacker.step(1 / 60);
}
slacker.setReeling(false);
for (let i = 0; i < 1200 && slacker.mode === 'fight'; i++) slacker.step(1 / 60);
ok(slacker.result === 'escaped', 'total slack lets the fish shake free');

console.log('economy');
const shop = new Sim(9);
shop.state.coins = 500;
const rows = shopRows(shop.state);
const willow = rows.find((r) => r.id === 'willow');
ok(buy(shop.state, willow).ok && shop.state.gear.rod === 1, 'buying the Willow Rod works');
ok(shop.state.coins === 380, 'coins deducted exactly');
ok(buy(shop.state, rows.find((r) => r.id === 'dawnmaster')).ok === false, 'skipping a tier is refused');
shop.state.coins = 10;
ok(buy(shop.state, shopRows(shop.state).find((r) => r.id === 'carbon')).ok === false, 'broke anglers cannot buy');
const flyRow = shopRows(shop.state).find((r) => r.id === 'fly');
shop.state.coins = 200;
ok(buy(shop.state, flyRow).ok && shop.state.bait === 'fly', 'buying a lure equips it');
shop.state.creel.push({ speciesId: 'pebble-perch', weightKg: 0.5, lengthCm: 15, value: 33 });
ok(creelValue(shop.state) === 33, 'creel value sums');
const before = shop.state.coins;
ok(sellCreel(shop.state) === 33 && shop.state.coins === before + 33 && shop.state.creel.length === 0, 'sellCreel pays and empties');

console.log('quests and achievements');
const quester = new Sim(31);
for (let i = 0; i < 40 && quester.state.stats.caught < 5; i++) fishOnce(quester, 0.5 + (i % 4) * 0.12, i % 3);
ok(quester.state.stats.caught >= 5, 'angler AI lands 5 fish');
ok(quester.state.questsDone.includes('first-five'), 'First Five quest completes');
ok(quester.state.achievements.includes('first-fish'), 'First Fish achievement unlocks');
ok(quester.state.achievements.includes('first-cast'), 'First Cast achievement unlocks');
ok(questView(quester.state).every((q) => q.progress <= q.goal), 'quest progress clamped');

console.log('day cycle');
ok(phaseOf(0.02) === 'dawn' && phaseOf(0.5) === 'day' && phaseOf(0.99) === 'night', 'phases map across the day');
ok(clockLabel(0) === '05:00', 'day starts at 05:00');
const daySim = new Sim(2024);
fishOnce(daySim, 0.6, 1);
const dayBefore = daySim.state.day;
daySim.state.clock = 0.999;
daySim.step(1);
ok(daySim.state.day === dayBefore + 1, 'nightfall rolls to the next day');
ok(daySim.state.lastSummary && daySim.state.lastSummary.day === dayBefore, 'day summary recorded');
ok(daySim.state.creel.length === 0, 'creel auto-sold at day end');
ok(daySim.setSpot('deep-lake') === true, 'Deep Lake unlocked on day 2');

console.log('save round-trip');
const saver = new Sim(4242);
fishOnce(saver, 0.65, 1);
saver.state.coins = 777;
const json = saver.serialize();
const loaded = Sim.deserialize(json);
ok(loaded.state.coins === 777 && loaded.state.stats.caught === saver.state.stats.caught, 'save/load preserves progress');
ok(loaded.serialize() === json, 'round-trip is byte-stable');
const a = new Sim(99), b = new Sim(99);
fishOnce(a, 0.7, 1); fishOnce(b, 0.7, 1);
ok(a.state.stats.caught === b.state.stats.caught && a.serialize() === b.serialize(), 'same seed, same day');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
