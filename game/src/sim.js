// Dawnwater Angler — the DOM-free simulation: cast, bite, hook, fight,
// day clock, weather, catches and saves. render.js draws what this decides;
// playtest.mjs drives this file headlessly through the whole core loop.

import { Rng } from './random.js';
import { SPECIES, SPOTS, pickSpecies, rollFish, speciesById, spotById } from './species.js';
import { gearOf, sellCreel } from './economy.js';
import { settleAchievements, settleQuests } from './quests.js';

export const DAY_SECONDS = 300; // one in-game day, 05:00 -> 22:00
export const WEATHERS = ['clear', 'overcast', 'rain'];
const WEATHER_BITE = { clear: 1.0, overcast: 1.15, rain: 1.3 };

export function phaseOf(clock) {
  const hour = 5 + clock * 17;
  if (hour < 8) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}

export function clockLabel(clock) {
  const mins = Math.floor((5 + clock * 17) * 60);
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function newState(seed) {
  return {
    seed, day: 1, clock: 0.02, weather: 'clear', middayRolled: false,
    coins: 30, spot: 'dawn-pond', bait: 'worm',
    gear: { rod: 0, line: 0, creel: 0, baits: ['worm'] },
    creel: [], dayLog: [], dayCaught: 0, dayEarned: 0,
    dex: {}, questsDone: [], achievements: [],
    stats: {
      casts: 0, caught: 0, earned: 0, snaps: 0, escapes: 0, misses: 0,
      perfectHooks: 0, hardestLanded: 0, heaviestKg: 0, bestRarity: -1,
      rarities: [0, 0, 0, 0, 0], spots: {}, dawnCaught: 0, nightCaught: 0, rainCaught: 0,
    },
    lastSummary: null,
  };
}

export class Sim {
  constructor(seed) {
    this.state = newState(seed);
    this.rng = new Rng(seed);
    this.rngDraws = 0;
    const raw = this.rng.next;
    this.rng.next = () => { this.rngDraws++; return raw(); };
    this.mode = 'idle'; // idle|flying|waiting|strike|fight|result
    this.events = [];
    this.resetCast();
    this.state.weather = this.rollWeather();
  }

  resetCast() {
    this.power = 0; this.depth = 1; this.castDist = 0; this.flyT = 0;
    this.biteIn = 0; this.shadowT = 0; this.nibbleIn = 0; this.nibbling = 0;
    this.strikeIn = 0; this.strikeWindow = 0; this.pending = null; this.fish = null;
    this.distance = 0; this.tension = 0; this.slack = 0; this.surgeIn = 0; this.surging = 0;
    this.result = null; this.resultIn = 0; this.reeling = false;
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  rollWeather() {
    return this.rng.weighted([['clear', 5], ['overcast', 3], ['rain', 2]]);
  }

  get phase() { return phaseOf(this.state.clock); }
  get gear() { return gearOf(this.state); }

  setSpot(id) {
    if (this.mode !== 'idle') return false;
    const spot = spotById(id);
    if (this.state.day < spot.unlockDay) return false;
    this.state.spot = id;
    this.emit('spot', { spot: id });
    return true;
  }

  setBait(id) {
    if (!this.state.gear.baits.includes(id)) return false;
    this.state.bait = id;
    return true;
  }

  // Launch the bobber. power 0..1 from the meter, depth band 0..2 from aim.
  cast(power, depth) {
    if (this.mode !== 'idle') return false;
    const s = this.state;
    this.resetCast();
    this.power = Math.min(1, Math.max(0.08, power));
    this.depth = Math.min(2, Math.max(0, Math.round(depth)));
    const maxCast = 6 + 26 * this.gear.rod.castMax;
    this.castDist = 6 + this.power * (maxCast - 6);
    this.mode = 'flying';
    this.flyT = 0;
    s.stats.casts++;
    this.emit('cast', { power: this.power, depth: this.depth });
    for (const a of settleAchievements(s)) this.emit('achievement', { a });
    return true;
  }

  landBobber() {
    const s = this.state;
    this.pending = pickSpecies(this.rng, {
      spot: s.spot, depth: this.depth, bait: s.bait, phase: this.phase, weather: s.weather,
    });
    const spot = spotById(s.spot);
    const baitBonus = this.pending.bait === s.bait ? 1.5 : 1.0;
    const rate = spot.biteRate * WEATHER_BITE[s.weather] * baitBonus;
    this.biteIn = this.rng.range(2.2, 6.5) / rate;
    this.nibbleIn = this.rng.range(0.8, 1.6);
    this.shadowT = 0;
    this.mode = 'waiting';
    this.emit('splash', { dist: this.castDist });
  }

  // Click/Space: hook during the strike window, scare the fish if early.
  hook() {
    if (this.mode === 'waiting') {
      this.state.stats.misses++;
      this.finish('too-early');
      return 'too-early';
    }
    if (this.mode !== 'strike') return 'none';
    const s = this.state;
    const reactedIn = this.strikeWindow - this.strikeIn;
    this.fish = rollFish(this.rng, this.pending);
    this.fish.species = this.pending;
    if (reactedIn <= 0.25) s.stats.perfectHooks++;
    this.distance = this.castDist;
    this.tension = 0.22;
    this.slack = 0;
    this.surgeIn = this.rng.range(0.9, 1.8);
    this.surging = 0;
    this.mode = 'fight';
    this.emit('hook', { species: this.pending.id, perfect: reactedIn <= 0.25 });
    return 'hooked';
  }

  setReeling(on) { this.reeling = !!on; }

  strength() {
    if (!this.fish) return 1;
    const sp = this.fish.species;
    const ratio = this.fish.weightKg / sp.wMax;
    return sp.fight * (0.65 + 0.55 * ratio);
  }

  finish(result) {
    this.mode = 'result';
    this.result = result;
    this.resultIn = result === 'caught' ? 0 : 1.4;
    this.emit('result', { result });
  }

  landFish() {
    const s = this.state;
    const sp = this.fish.species;
    const caught = { speciesId: sp.id, weightKg: this.fish.weightKg, lengthCm: this.fish.lengthCm, value: this.fish.value };
    s.stats.caught++;
    s.dayCaught++;
    s.stats.rarities[sp.rarity]++;
    s.stats.bestRarity = Math.max(s.stats.bestRarity, sp.rarity);
    s.stats.heaviestKg = Math.max(s.stats.heaviestKg, caught.weightKg);
    s.stats.hardestLanded = Math.max(s.stats.hardestLanded, sp.fight);
    s.stats.spots[s.spot] = (s.stats.spots[s.spot] || 0) + 1;
    if (this.phase === 'dawn') s.stats.dawnCaught++;
    if (this.phase === 'night') s.stats.nightCaught++;
    if (s.weather === 'rain') s.stats.rainCaught++;
    const prev = s.dex[sp.id];
    const isNew = !prev;
    s.dex[sp.id] = {
      bestKg: Math.max(prev?.bestKg || 0, caught.weightKg),
      count: (prev?.count || 0) + 1,
    };
    let soldOnSpot = false;
    if (s.creel.length >= this.gear.creel.capacity) {
      s.coins += caught.value;
      s.stats.earned += caught.value;
      s.dayEarned += caught.value;
      soldOnSpot = true;
    } else {
      s.creel.push(caught);
    }
    s.dayLog.push({ ...caught, phase: this.phase, clock: clockLabel(s.clock) });
    this.caughtCard = { ...caught, species: sp, isNew, soldOnSpot };
    this.emit('caught', { fish: this.caughtCard });
    for (const q of settleQuests(s)) this.emit('quest', { q });
    for (const a of settleAchievements(s)) this.emit('achievement', { a });
    this.finish('caught');
  }

  endDay() {
    const s = this.state;
    const sold = sellCreel(s);
    const best = s.dayLog.reduce((b, f) => (!b || f.value > b.value ? f : b), null);
    const summary = {
      day: s.day, caught: s.dayCaught, earned: s.dayEarned, autoSold: sold,
      best: best ? { ...best, name: speciesById(best.speciesId)?.name || best.speciesId } : null,
      log: [...s.dayLog],
    };
    s.lastSummary = summary;
    s.day++;
    s.clock = 0.02;
    s.dayCaught = 0;
    s.dayEarned = 0;
    s.dayLog = [];
    s.middayRolled = false;
    s.weather = this.rollWeather();
    this.mode = 'idle';
    this.resetCast();
    this.emit('day-end', { summary });
    return summary;
  }

  step(dt) {
    const s = this.state;
    if (this.mode !== 'result' || this.result !== 'caught') {
      s.clock += dt / DAY_SECONDS;
    }
    if (s.clock >= 0.5 && !s.middayRolled) {
      s.middayRolled = true;
      if (this.rng.chance(0.35)) {
        s.weather = this.rollWeather();
        this.emit('weather', { weather: s.weather });
      }
    }
    if (s.clock >= 1) { this.endDay(); return; }

    if (this.mode === 'flying') {
      this.flyT += dt / 0.75;
      if (this.flyT >= 1) this.landBobber();
    } else if (this.mode === 'waiting') {
      this.biteIn -= dt;
      this.shadowT = Math.min(1, this.shadowT + dt / Math.max(1.2, this.biteIn + 1.2));
      this.nibbleIn -= dt;
      if (this.nibbling > 0) this.nibbling -= dt;
      if (this.nibbleIn <= 0 && this.biteIn > 0.5) {
        this.nibbling = 0.35;
        this.nibbleIn = this.rng.range(0.7, 1.5);
        this.emit('nibble');
      }
      if (this.biteIn <= 0) {
        this.strikeWindow = Math.max(0.55, 1.05 - this.pending.fight * 0.045) * (s.weather === 'rain' ? 0.9 : 1);
        this.strikeIn = this.strikeWindow;
        this.mode = 'strike';
        this.emit('strike', { window: this.strikeWindow });
      }
    } else if (this.mode === 'strike') {
      this.strikeIn -= dt;
      if (this.strikeIn <= 0) {
        s.stats.escapes++;
        this.finish('too-late');
      }
    } else if (this.mode === 'fight') {
      this.stepFight(dt);
    } else if (this.mode === 'result') {
      if (this.result !== 'caught') {
        this.resultIn -= dt;
        if (this.resultIn <= 0) { this.mode = 'idle'; this.resetCast(); }
      }
    }
  }

  stepFight(dt) {
    const s = this.state;
    const str = this.strength();
    const snapAt = this.gear.line.snapAt;
    const forgive = this.gear.rod.tensionForgive;

    this.surgeIn -= dt;
    if (this.surgeIn <= 0 && this.surging <= 0) {
      this.surging = this.rng.range(0.5, 0.9);
      this.surgeIn = this.rng.range(1.1, 2.4) * (11 - str) / 6;
      this.emit('surge');
    }
    if (this.surging > 0) this.surging -= dt;
    const surging = this.surging > 0;

    if (this.reeling) {
      const pull = surging ? 2.4 * (str / 10) : 0.5 * (str / 10);
      this.distance -= (3.4 - pull) * dt;
      this.tension += ((0.22 + str * 0.055) / forgive + (surging ? 0.30 / forgive : 0)) * dt;
    } else {
      this.tension -= 0.55 * dt;
      this.distance += (surging ? 1.5 * (str / 10) : 0.25 * (str / 10)) * dt;
    }
    this.distance = Math.min(this.castDist + 4, this.distance);
    this.tension = Math.max(0, this.tension);

    if (this.tension < 0.08) {
      this.slack += dt;
      if (this.slack >= 1.6) {
        s.stats.escapes++;
        this.finish('escaped');
        return;
      }
    } else {
      this.slack = Math.max(0, this.slack - dt * 2);
    }

    if (this.tension >= snapAt) {
      s.stats.snaps++;
      for (const a of settleAchievements(s)) this.emit('achievement', { a });
      this.finish('snapped');
      return;
    }
    if (this.distance <= 0.4) {
      this.distance = 0;
      this.landFish();
    }
  }

  dismissCard() {
    if (this.mode === 'result' && this.result === 'caught') {
      this.mode = 'idle';
      this.resetCast();
      this.caughtCard = null;
    }
  }

  // Save/load: plain JSON of state + rng draw count, so a Continue replays
  // the same stream. localStorage wiring lives in main.js.
  serialize() {
    return JSON.stringify({ state: this.state, rngDraws: this.rngDraws });
  }

  static deserialize(json) {
    const data = JSON.parse(json);
    const sim = new Sim(data.state.seed);
    sim.state = data.state;
    for (let i = 0; i < (data.rngDraws || 0); i++) sim.rng.next();
    sim.rngDraws = data.rngDraws || 0;
    sim.mode = 'idle';
    sim.resetCast();
    return sim;
  }
}

export { SPECIES, SPOTS };
