// Dawnwater Angler — entry point: input, the frame loop, view switching,
// particles, toasts, localStorage saves and deterministic screenshot staging.

import { Sim, phaseOf } from './sim.js';
import { render, buttonsFor, bobberX, depthY, W, H } from './render.js';
import { buy, sellCreel, shopRows } from './economy.js';
import { seedFromSearch } from './random.js';
import { SoundBank } from './audio.js';

const SAVE_KEY = 'dawnwater-angler-save-v1';
const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const seed = seedFromSearch(location.search);
const SHOT = params.get('shot');
const sound = new SoundBank();

let sim = new Sim(seed);
const ui = {
  view: 'title', power: 0.4, aimDist: 16, aimDepth: 1,
  toasts: [], particles: [], hint: '', hasSave: false, saveDay: 1,
};
let charging = false;
let chargeDir = 1;
let reelTickIn = 0;
let frozen = false;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function toast(text, color) {
  ui.toasts.push({ text, color, until: performance.now() + 5200 });
  if (ui.toasts.length > 3) ui.toasts.shift();
}

function burst(x, y, color, n = 16, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    ui.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      r: 1.5 + Math.random() * 2.5, life: 0.7, maxLife: 0.7, color,
    });
  }
}

function saveGame() {
  try { localStorage.setItem(SAVE_KEY, sim.serialize()); } catch { /* private mode */ }
  refreshSaveInfo();
}

function refreshSaveInfo() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    ui.hasSave = !!raw;
    if (raw) ui.saveDay = JSON.parse(raw).state.day || 1;
  } catch { ui.hasSave = false; }
}

function handleEvents() {
  for (const e of sim.drainEvents()) {
    if (e.type === 'cast') { sound.cast(); announce('Cast away. Watch the bobber.'); }
    else if (e.type === 'splash') {
      sound.splash();
      burst(bobberX(sim.castDist), 222, '#cfeefc', 18, 110);
    } else if (e.type === 'nibble') sound.nibble();
    else if (e.type === 'strike') { sound.strike(); announce('Strike! Hook it now!'); }
    else if (e.type === 'hook') {
      sound.hook();
      burst(bobberX(sim.castDist), 222, '#ffe9a8', 14, 90);
      announce(e.perfect ? 'Perfect hook! Fight it in.' : 'Hooked! Fight it in.');
    } else if (e.type === 'surge') sound.surge();
    else if (e.type === 'caught') {
      sound.caught(e.fish.species.rarity);
      burst(bobberX(2), 240, '#ffd54f', 26, 130);
      announce(`Caught a ${e.fish.species.name}, ${e.fish.weightKg.toFixed(2)} kilograms, worth ${e.fish.value} coins.`);
      saveGame();
    } else if (e.type === 'result') {
      if (e.result === 'snapped') { sound.snap(); announce('The line snapped!'); }
      else if (e.result !== 'caught') { sound.escape(); announce('The fish got away.'); }
    } else if (e.type === 'quest') {
      sound.quest();
      toast(`Quest complete: ${e.q.name} (+${e.q.reward}c)`);
      announce(`Quest complete: ${e.q.name}.`);
    } else if (e.type === 'achievement') {
      toast(`★ Achievement: ${e.a.name}`, '#a8e6c9');
      announce(`Achievement unlocked: ${e.a.name}.`);
    } else if (e.type === 'day-end') {
      sound.dayEnd();
      ui.view = 'summary';
      announce(`Day ${e.summary.day} over. ${e.summary.caught} fish, ${e.summary.earned} coins earned.`);
      saveGame();
    } else if (e.type === 'weather') {
      toast(`Weather turns: ${e.weather}`, '#cfe3f2');
    } else if (e.type === 'spot') {
      announce(`Now fishing ${sim.state.spot.replace('-', ' ')}.`);
    }
  }
}

function hintFor() {
  if (ui.view !== 'play') return '';
  if (sim.caughtCard) return '';
  switch (sim.mode) {
    case 'idle': return charging ? 'Release to cast!' : 'Aim with the mouse · hold SPACE to charge · release to cast';
    case 'flying': return '…';
    case 'waiting': return 'A shadow approaches… wait for the plunge';
    case 'strike': return 'NOW! Click / SPACE to hook!';
    case 'fight': return sim.surging > 0 ? 'SURGE — ease off the reel!' : 'Hold to reel · release to ease tension';
    default: return '';
  }
}

// ---- actions ----------------------------------------------------------------

function doButton(id) {
  sound.ensure();
  if (id === 'new-game') {
    sim = new Sim(seed);
    ui.view = 'play';
    saveGame();
    announce('A new day at Dawn Pond. Cast when ready.');
  } else if (id === 'continue') {
    try {
      sim = Sim.deserialize(localStorage.getItem(SAVE_KEY));
      ui.view = 'play';
      announce(`Welcome back. Day ${sim.state.day}.`);
    } catch { ui.view = 'play'; }
  } else if (id === 'help') ui.view = 'help';
  else if (id === 'close') { ui.view = 'play'; saveGame(); }
  else if (id === 'open-shop') ui.view = 'shop';
  else if (id === 'open-dex') ui.view = 'dex';
  else if (id === 'open-quests') ui.view = 'quests';
  else if (id === 'sell-all') {
    const got = sellCreel(sim.state);
    if (got > 0) {
      sound.coin();
      toast(`Sold the creel for ${got} coins`);
      announce(`Sold the creel for ${got} coins.`);
      burst(W - 120, 60, '#ffd54f', 18, 80);
      saveGame();
    }
  } else if (id === 'cycle-bait') cycleBait();
  else if (id.startsWith('spot:')) {
    if (sim.setSpot(id.slice(5))) sound.nibble();
    else toast('Deep Lake opens on Day 2', '#ffb3a3');
  } else if (id.startsWith('buy:')) {
    const [, kind, idx] = id.split(':');
    const row = shopRows(sim.state).find((r) => r.kind === kind && r.index === Number(idx));
    if (!row) return;
    const res = buy(sim.state, row);
    if (res.ok) {
      sound.buy();
      toast(res.reason === 'equipped' ? `${row.name} equipped` : `Bought ${row.name}`);
      announce(`Bought ${row.name}.`);
      saveGame();
    } else {
      toast(res.reason === 'not-enough-coins' ? 'Not enough coins yet' : 'Buy the tier before it first', '#ffb3a3');
    }
  }
}

function cycleBait() {
  const owned = sim.state.gear.baits;
  const i = owned.indexOf(sim.state.bait);
  sim.setBait(owned[(i + 1) % owned.length]);
  announce(`Bait: ${sim.state.bait}.`);
}

function pressAction() {
  sound.ensure();
  if (ui.view !== 'play') return;
  if (sim.caughtCard) { sim.dismissCard(); return; }
  if (sim.mode === 'idle') { charging = true; chargeDir = 1; }
  else if (sim.mode === 'waiting' || sim.mode === 'strike') sim.hook();
  else if (sim.mode === 'fight') sim.setReeling(true);
}

function releaseAction() {
  if (charging) {
    charging = false;
    sim.cast(ui.power, ui.aimDepth);
  }
  if (sim.mode === 'fight') sim.setReeling(false);
}

function pointerPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (W / rect.width),
    y: (ev.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (ev) => {
  const p = pointerPos(ev);
  if (ui.view === 'play' && sim.mode === 'idle' && !charging) {
    ui.aimDist = Math.min(32, Math.max(6, ((p.x - 200) / 700) * 32));
    const maxCast = 6 + 26 * sim.gear.rod.castMax;
    ui.power = Math.min(1, Math.max(0.08, (ui.aimDist - 6) / (maxCast - 6)));
    ui.aimDepth = p.y < depthY(0) + 46 ? 0 : p.y < depthY(1) + 46 ? 1 : 2;
  }
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = pointerPos(ev);
  const hit = buttonsFor(ui.view, sim, ui).find((b) => !b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { doButton(hit.id); return; }
  pressAction();
});
canvas.addEventListener('pointerup', releaseAction);
canvas.addEventListener('pointerleave', releaseAction);

window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (k === ' ' || k === 'Spacebar') {
    ev.preventDefault();
    if (!ev.repeat) {
      if (ui.view === 'title') doButton(ui.hasSave ? 'continue' : 'new-game');
      else pressAction();
    }
  } else if (k === 'ArrowLeft') { ui.aimDist = Math.max(6, ui.aimDist - 1.5); syncPowerFromAim(); }
  else if (k === 'ArrowRight') { ui.aimDist = Math.min(32, ui.aimDist + 1.5); syncPowerFromAim(); }
  else if (k === 'ArrowUp') ui.aimDepth = Math.max(0, ui.aimDepth - 1);
  else if (k === 'ArrowDown') ui.aimDepth = Math.min(2, ui.aimDepth + 1);
  else if (k === 'Tab') { ev.preventDefault(); if (ui.view === 'play') cycleBait(); }
  else if (k === '1') doButton('spot:dawn-pond');
  else if (k === '2') doButton('spot:reed-river');
  else if (k === '3') doButton('spot:deep-lake');
  else if (k.toLowerCase() === 'b') ui.view = ui.view === 'shop' ? 'play' : 'shop';
  else if (k.toLowerCase() === 'f') ui.view = ui.view === 'dex' ? 'play' : 'dex';
  else if (k.toLowerCase() === 'q') ui.view = ui.view === 'quests' ? 'play' : 'quests';
  else if (k.toLowerCase() === 'm') { sound.muted = !sound.muted; toast(sound.muted ? 'Sound off' : 'Sound on', '#cfe3f2'); }
  else if (k === 'Escape') { if (ui.view !== 'title') { ui.view = 'play'; saveGame(); } }
});
window.addEventListener('keyup', (ev) => {
  if (ev.key === ' ' || ev.key === 'Spacebar') releaseAction();
});

function syncPowerFromAim() {
  const maxCast = 6 + 26 * sim.gear.rod.castMax;
  ui.power = Math.min(1, Math.max(0.08, (ui.aimDist - 6) / (maxCast - 6)));
}

// ---- deterministic screenshot staging ---------------------------------------
// Drives the real sim with a simple angler AI so shots are honest renders.

function autoCatch(target) {
  let guard = 0;
  while (sim.state.stats.caught < target && guard++ < 20000) {
    if (sim.mode === 'idle') {
      if (sim.caughtCard) sim.dismissCard();
      else sim.cast(0.55 + (guard % 5) * 0.09, guard % 3);
    } else if (sim.mode === 'strike') sim.hook();
    else if (sim.mode === 'fight') {
      sim.setReeling(sim.tension < sim.gear.line.snapAt * 0.55 && sim.surging <= 0);
    } else if (sim.mode === 'result') {
      if (sim.result === 'caught') sim.dismissCard();
    }
    sim.step(1 / 60);
    sim.drainEvents();
  }
}

function stageShot(name) {
  sim = new Sim(seed);
  ui.view = 'play';
  if (name === 'cast') {
    autoCatch(1);
    sim.dismissCard();
    sim.state.clock = 0.06; // dawn light
    sim.cast(0.72, 1);
    let g = 0;
    while (!(sim.mode === 'waiting' && sim.shadowT > 0.72) && g++ < 2000) sim.step(1 / 60);
    sim.drainEvents();
    ui.hint = 'A shadow approaches… wait for the plunge';
  } else if (name === 'fight') {
    // Day 2 at Deep Lake with upgraded gear: a big fish, mid-fight, with
    // two catches already counted in the HUD.
    sim.state.day = 2;
    sim.state.gear.rod = 2;
    sim.state.gear.line = 1;
    sim.state.gear.baits = ['worm', 'fly', 'spinner', 'minnow'];
    sim.setBait('minnow');
    sim.setSpot('deep-lake');
    sim.state.clock = 0.78; // dusk
    sim.state.weather = 'rain';
    autoCatch(2);
    sim.dismissCard();
    sim.state.clock = 0.75; // back to dusk for the big fight
    sim.state.weather = 'rain';
    let g = 0;
    while (g++ < 60000) {
      if (sim.mode === 'idle') sim.cast(0.85, 1);
      else if (sim.mode === 'strike') sim.hook();
      else if (sim.mode === 'fight') {
        if (sim.fish.species.fight >= 6 && sim.distance < sim.castDist * 0.6 && sim.tension > 0.35) break;
        sim.setReeling(sim.tension < sim.gear.line.snapAt * 0.6 && sim.surging <= 0);
      } else if (sim.mode === 'result' && sim.result === 'caught') sim.dismissCard();
      sim.step(1 / 60);
      sim.drainEvents();
    }
    sim.setReeling(true);
  } else if (name === 'catch') {
    // Reed River at dusk with a spinner: keep fishing until a Rare-or-better
    // (or simply heavy) fish is on the card.
    sim.state.gear.baits = ['worm', 'fly', 'spinner'];
    sim.setBait('spinner');
    sim.setSpot('reed-river');
    sim.state.clock = 0.8; // dusk
    let g = 0;
    while (g++ < 90000) {
      if (sim.caughtCard && (sim.caughtCard.species.rarity >= 2 || sim.caughtCard.weightKg >= 1.2)) break;
      if (sim.mode === 'idle') sim.cast(0.7, 1);
      else if (sim.mode === 'strike') sim.hook();
      else if (sim.mode === 'fight') sim.setReeling(sim.tension < sim.gear.line.snapAt * 0.55 && sim.surging <= 0);
      else if (sim.mode === 'result' && sim.result === 'caught') { sim.dismissCard(); sim.state.clock = 0.8; }
      sim.step(1 / 60);
      sim.drainEvents();
    }
  } else if (name === 'shop') {
    sim.state.clock = 0.7;
    autoCatch(3);
    sellCreel(sim.state);
    autoCatch(5);
    sim.dismissCard();
    sim.state.coins += 140; // quest payouts already settled may add more; keep the purse shop-ready
    ui.view = 'shop';
    sim.drainEvents();
  }
  frozen = true;
}

// ---- frame loop --------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!frozen) {
    if (charging) {
      ui.power += chargeDir * dt * 0.9;
      if (ui.power >= 1) { ui.power = 1; chargeDir = -1; }
      if (ui.power <= 0.08) { ui.power = 0.08; chargeDir = 1; }
      const maxCast = 6 + 26 * sim.gear.rod.castMax;
      ui.aimDist = 6 + ui.power * (maxCast - 6);
    }
    if (ui.view === 'play' || ui.view === 'summary') {
      sim.step(dt);
      handleEvents();
    }
    if (sim.mode === 'fight' && sim.reeling) {
      reelTickIn -= dt;
      if (reelTickIn <= 0) { sound.reelTick(); reelTickIn = 0.09; }
    }
    for (const p of ui.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
    }
    ui.particles = ui.particles.filter((p) => p.life > 0);
    ui.toasts = ui.toasts.filter((x) => x.until > now);
    ui.hint = hintFor();
  }
  render(ctx, sim, ui, frozen ? 3.7 : t);
  requestAnimationFrame(frame);
}

refreshSaveInfo();
if (SHOT) stageShot(SHOT);
else announce('Dawnwater Angler. Press New Game to fish.');
requestAnimationFrame(frame);
