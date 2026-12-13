// Dawnwater Angler — canvas rendering: sky, water, shore, fish, HUD, panels.
// Logical stage is 960x600; main.js scales it to the window. All drawing is
// procedural (gradients, value-noise sparkle, path-drawn fish) — no assets.

import { SPECIES, SPOTS, RARITY_NAMES, RARITY_STARS, speciesById, spotById } from './species.js';
import { shopRows, creelValue } from './economy.js';
import { questView, ACHIEVEMENTS } from './quests.js';
import { clockLabel } from './sim.js';
import { fbm2D } from './random.js';

export const W = 960, H = 600;
const WATER_Y = 218;
const ROD_TIP = { x: 168, y: 150 };

const SKY = {
  dawn: ['#2e3a5c', '#e88ca0', '#ffd9a0'],
  day: ['#3a7bd5', '#7ec8e3', '#dff4fb'],
  dusk: ['#3b2f5e', '#c65d7b', '#ffb36b'],
  night: ['#0b1026', '#1b2a4a', '#2c4a73'],
};
const WATER = {
  dawn: ['#3d6e8f', '#1d3f57'],
  day: ['#2e86ab', '#14506e'],
  dusk: ['#4a5f8a', '#22354f'],
  night: ['#14273f', '#081426'],
};

export function bobberX(dist) { return 200 + (dist / 32) * 700; }
export function depthY(depth) { return WATER_Y + 46 + depth * 92; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size = 14, color = '#fff', align = 'left', bold = false) {
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(13,26,38,0.94)';
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = 'rgba(255,214,140,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// One fish, drawn from its species palette with a swaying tail. dir: 1 faces
// right, -1 faces left. alpha < 1 renders the underwater shadow form.
export function drawFish(ctx, x, y, len, sp, dir, sway, alpha = 1, shadow = false) {
  const h = len * 0.36;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const body = shadow ? 'rgba(6,20,32,0.85)' : sp.body;
  const fin = shadow ? 'rgba(6,20,32,0.85)' : sp.fin;
  // tail
  const tailSwing = Math.sin(sway) * len * 0.10;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.lineTo(-len * 0.58, -h * 0.62 + tailSwing);
  ctx.lineTo(-len * 0.52, tailSwing * 0.4);
  ctx.lineTo(-len * 0.58, h * 0.62 + tailSwing);
  ctx.closePath();
  ctx.fill();
  // body
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 0.62, -len * 0.36, -h * 0.16);
  ctx.quadraticCurveTo(-len * 0.44, 0, -len * 0.36, h * 0.16);
  ctx.quadraticCurveTo(len * 0.18, h * 0.62, len * 0.5, 0);
  ctx.fill();
  if (!shadow) {
    // belly
    ctx.fillStyle = sp.belly;
    ctx.beginPath();
    ctx.moveTo(len * 0.44, h * 0.08);
    ctx.quadraticCurveTo(len * 0.1, h * 0.5, -len * 0.3, h * 0.14);
    ctx.quadraticCurveTo(len * 0.1, h * 0.22, len * 0.44, h * 0.08);
    ctx.fill();
    // dorsal fin
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.05, -h * 0.42);
    ctx.lineTo(len * 0.08, -h * 0.78);
    ctx.lineTo(len * 0.2, -h * 0.4);
    ctx.closePath();
    ctx.fill();
    // patterns
    ctx.save();
    ctx.clip();
    if (sp.pattern === 'spots') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 7; i++) {
        const px = -len * 0.25 + i * len * 0.1;
        const py = Math.sin(i * 2.3) * h * 0.2;
        ctx.beginPath(); ctx.arc(px, py, len * 0.035, 0, 7); ctx.fill();
      }
    } else if (sp.pattern === 'stripes') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.2 + i * len * 0.14, -h * 0.6, len * 0.05, h * 1.2);
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = fin; ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.15 + i * len * 0.11, 0, h * 0.34, -1.1, 1.1);
        ctx.stroke();
      }
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = 'rgba(255,240,170,0.9)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(-len * 0.2 + i * len * 0.14, h * 0.05, len * 0.03, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    // eye + gill
    ctx.fillStyle = '#101820';
    ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.1, Math.max(1.6, len * 0.03), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(len * 0.24, 0, h * 0.3, -1.2, 1.2); ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, sim, t) {
  const phase = sim.phase;
  const cols = SKY[phase];
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, cols[0]); g.addColorStop(0.65, cols[1]); g.addColorStop(1, cols[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);
  // sun / moon travels with the clock
  const sunX = 120 + sim.state.clock * 720;
  const sunY = phase === 'night' ? 70 : 150 - Math.sin(sim.state.clock * Math.PI) * 95;
  ctx.save();
  if (phase === 'night') {
    ctx.fillStyle = '#e8eef7';
    ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, 7); ctx.fill();
    ctx.fillStyle = cols[0];
    ctx.beginPath(); ctx.arc(sunX + 9, sunY - 5, 16, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) {
      const sx = fbm2D(i * 3.7, 1.2) * W, sy = fbm2D(i * 1.3, 8.8) * 150;
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,236,170,0.95)');
    glow.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, 7); ctx.fill();
  }
  ctx.restore();
  // drifting clouds (value-noise placed, slow drift)
  ctx.fillStyle = phase === 'night' ? 'rgba(20,30,55,0.8)' : 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((fbm2D(i * 9.1, 4.4) * 1100 + t * (4 + i)) % 1100) - 70;
    const cy = 34 + fbm2D(i * 5.3, 2.2) * 80;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 13, 0, 0, 7);
    ctx.ellipse(cx + 30, cy + 4, 36, 10, 0, 0, 7);
    ctx.fill();
  }
  // distant treeline
  ctx.fillStyle = phase === 'night' ? '#0d1b2e' : 'rgba(38,77,62,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 24) {
    ctx.lineTo(x, WATER_Y - 12 - fbm2D(x * 0.02, 3.3) * 34);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, sim, t) {
  const cols = WATER[sim.phase];
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  const sunX = 120 + sim.state.clock * 720;
  ctx.save();
  ctx.globalAlpha = sim.phase === 'night' ? 0.08 : 0.13;
  ctx.fillStyle = '#ffeec0';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 8;
    const wob = Math.sin(t * 2 + i * 1.7) * (10 + i);
    const wdt = 14 + fbm2D(i * 1.9, t * 0.15) * 60;
    ctx.fillRect(sunX + wob - wdt / 2, y, wdt, 2.4);
  }
  ctx.restore();
  // animated wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 52;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row) * 2.6;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // depth band guides (faint) so aim depth reads on screen
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  for (let d = 0; d < 3; d++) {
    ctx.beginPath();
    ctx.moveTo(170, depthY(d));
    ctx.lineTo(W - 20, depthY(d));
    ctx.stroke();
  }
  ctx.restore();
  text(ctx, 'shallow', W - 26, depthY(0) - 10, 10, 'rgba(255,255,255,0.45)', 'right');
  text(ctx, 'deep', W - 26, depthY(2) - 10, 10, 'rgba(255,255,255,0.45)', 'right');
  // rain
  if (sim.state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = (fbm2D(i * 7.7, 1.1) * 1200 + t * 260) % 1000;
      const ry = (fbm2D(i * 3.1, 5.5) * 700 + t * 520) % 620;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
    }
    ctx.stroke();
  }
}

function drawShore(ctx, sim, t) {
  const phase = sim.phase;
  // dock + bank
  ctx.fillStyle = phase === 'night' ? '#243447' : '#6b4a2f';
  ctx.fillRect(0, WATER_Y + 26, 190, 14);
  ctx.fillStyle = phase === 'night' ? '#1a2839' : '#54381f';
  ctx.fillRect(24, WATER_Y + 40, 12, 60);
  ctx.fillRect(150, WATER_Y + 40, 12, 60);
  ctx.fillStyle = phase === 'night' ? '#16233a' : '#4a7a4e';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 30);
  ctx.quadraticCurveTo(60, WATER_Y - 26, 150, WATER_Y + 28);
  ctx.lineTo(0, WATER_Y + 28);
  ctx.fill();
  // reeds, denser at Reed River
  const reedCount = sim.state.spot === 'reed-river' ? 26 : 12;
  ctx.strokeStyle = phase === 'night' ? '#1d3325' : '#3f7a44';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < reedCount; i++) {
    const rx = 190 + fbm2D(i * 4.3, 9.1) * 740;
    const sway = Math.sin(t * 1.3 + i) * 4;
    const rh = 26 + fbm2D(i * 2.9, 1.4) * 30;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y + 6);
    ctx.quadraticCurveTo(rx + sway * 0.4, WATER_Y - rh * 0.6, rx + sway, WATER_Y - rh);
    ctx.stroke();
  }
  // angler silhouette with rod
  const ax = 96, ay = WATER_Y + 26;
  ctx.fillStyle = phase === 'night' ? '#0a1220' : '#22364a';
  ctx.beginPath(); ctx.arc(ax, ay - 52, 11, 0, 7); ctx.fill(); // head
  ctx.fillRect(ax - 8, ay - 42, 16, 34); // body
  ctx.fillRect(ax - 9, ay - 10, 7, 12); // legs
  ctx.fillRect(ax + 3, ay - 10, 7, 12);
  ctx.fillStyle = '#e8a13c'; // hat
  ctx.fillRect(ax - 14, ay - 62, 28, 5);
  ctx.fillRect(ax - 8, ay - 70, 16, 9);
  // rod: bends with tension
  const bend = sim.mode === 'fight' ? sim.tension * 26 : 4;
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax + 8, ay - 34);
  ctx.quadraticCurveTo(ax + 46, ay - 62 - bend * 0.4, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  return { x: ROD_TIP.x, y: ROD_TIP.y + bend };
}

function drawLineAndBobber(ctx, sim, tip, t) {
  if (sim.mode === 'idle') return;
  const bx = bobberX(sim.mode === 'fight' ? sim.distance : sim.castDist);
  let by = WATER_Y + 4;
  if (sim.mode === 'flying') {
    const ft = sim.flyT;
    const x = tip.x + (bx - tip.x) * ft;
    const y = tip.y + (by - tip.y) * ft - Math.sin(ft * Math.PI) * 90;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 20, x, y);
    ctx.stroke();
    drawBobber(ctx, x, y, t);
    return;
  }
  const dip = sim.mode === 'strike' ? 7 : sim.nibbling > 0 ? 4 : Math.sin(t * 2.2) * 1.6;
  by += dip;
  const sag = sim.mode === 'fight' ? Math.max(2, 26 - sim.tension * 22) : 22;
  ctx.strokeStyle = sim.mode === 'fight' && sim.tension > sim.gear.line.snapAt * 0.75 ? '#ff7a6b' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = sim.mode === 'fight' ? 1.8 : 1.3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bx) / 2, Math.max(tip.y, by) + sag, bx, by);
  ctx.stroke();
  // leader down to the hook depth
  const hookY = depthY(sim.depth);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx, hookY);
  ctx.stroke();
  drawBobber(ctx, bx, by, t);
  // ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 2; i++) {
    const r = ((t * 14 + i * 16) % 34) + 6;
    ctx.globalAlpha = 0.4 - r / 90;
    ctx.beginPath();
    ctx.ellipse(bx, WATER_Y + 5, r, r * 0.28, 0, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBobber(ctx, x, y, t) {
  ctx.fillStyle = '#e33f2e';
  ctx.beginPath(); ctx.arc(x, y, 6, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f7f3e8';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(x - 1, y - 11, 2, 6);
}

function drawUnderwater(ctx, sim, t, particles) {
  // ambient fish silhouettes drifting
  for (let i = 0; i < 4; i++) {
    const sp = SPECIES[(i * 5 + sim.state.day) % SPECIES.length];
    const fx = ((fbm2D(i * 6.1, 2.8) * 900 + t * (8 + i * 3)) % 980) + 120;
    const fy = WATER_Y + 60 + fbm2D(i * 3.3, 7.7) * 260;
    drawFish(ctx, fx, fy, 34 + i * 6, sp, 1, t * 6 + i * 2, 0.30, true);
  }
  // the interested fish approaches the bobber
  if ((sim.mode === 'waiting' || sim.mode === 'strike') && sim.pending) {
    const bx = bobberX(sim.castDist);
    const hy = depthY(sim.depth);
    const startX = bx + 260;
    const fx = startX + (bx + 26 - startX) * sim.shadowT;
    const fy = hy + Math.sin(t * 3) * 5;
    const len = 30 + sim.pending.fight * 7;
    drawFish(ctx, fx, fy, len, sim.pending, -1, t * 7, 0.82, true);
    if (sim.mode === 'strike') {
      text(ctx, '!', bx, WATER_Y - 26, 30, '#ffd54f', 'center', true);
    }
  }
  // hooked fish thrashes on the line
  if (sim.mode === 'fight' && sim.fish) {
    const bx = bobberX(sim.distance);
    const hy = depthY(sim.depth) + Math.sin(t * 9) * 8;
    const len = 42 + sim.fish.species.fight * 9;
    const surgeShake = sim.surging > 0 ? Math.sin(t * 40) * 4 : 0;
    drawFish(ctx, bx + 20 + surgeShake, hy, len, sim.fish.species, -1, t * 12, 0.95, false);
    // line from bobber to fish mouth
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, WATER_Y + 4);
    ctx.lineTo(bx + 20 + len * 0.42, hy);
    ctx.stroke();
  }
  // particles (splashes, sparkles)
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAim(ctx, ui, sim) {
  if (sim.mode !== 'idle') return;
  const tip = ROD_TIP;
  const bx = bobberX(ui.aimDist);
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = 'rgba(255,235,180,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bx) / 2, tip.y - 60 - ui.power * 40, bx, WATER_Y + 4);
  ctx.stroke();
  ctx.restore();
  // target ring at aim depth
  ctx.strokeStyle = 'rgba(255,213,79,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bx, depthY(ui.aimDepth), 16, 6, 0, 0, 7);
  ctx.stroke();
  // power meter
  const mx = 210, my = H - 96, mw = 320, mh = 16;
  panel(ctx, mx - 10, my - 30, mw + 20, 62);
  text(ctx, 'CAST POWER — hold SPACE / mouse, release to cast', mx, my - 16, 11, '#cfe3f2');
  rr(ctx, mx, my, mw, mh, 8);
  ctx.fillStyle = '#17324a'; ctx.fill();
  const pg = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  pg.addColorStop(0, '#7ac74f'); pg.addColorStop(0.7, '#ffd54f'); pg.addColorStop(1, '#ff7a6b');
  rr(ctx, mx, my, mw * ui.power, mh, 8);
  ctx.fillStyle = pg; ctx.fill();
  text(ctx, `${Math.round(ui.aimDist)} m · ${['shallow', 'mid', 'deep'][ui.aimDepth]}`, mx + mw, my - 16, 11, '#ffd98a', 'right', true);
}

function drawFightHud(ctx, sim) {
  if (sim.mode !== 'fight') return;
  const x = 300, y = H - 128, w = 440;
  panel(ctx, x - 14, y - 34, w + 28, 96);
  text(ctx, sim.surging > 0 ? 'SURGE! Ease off!' : 'Hold to reel · release to ease tension', x, y - 18, 12, sim.surging > 0 ? '#ff9d8a' : '#cfe3f2', 'left', sim.surging > 0);
  // tension bar
  const snapAt = sim.gear.line.snapAt;
  rr(ctx, x, y, w, 16, 8);
  ctx.fillStyle = '#17324a'; ctx.fill();
  const frac = Math.min(1, sim.tension / snapAt);
  const tg = ctx.createLinearGradient(x, 0, x + w, 0);
  tg.addColorStop(0, '#7ac74f'); tg.addColorStop(0.65, '#ffd54f'); tg.addColorStop(1, '#ff5340');
  rr(ctx, x, y, w * frac, 16, 8);
  ctx.fillStyle = tg; ctx.fill();
  text(ctx, 'TENSION', x + 4, y + 8, 10, '#0d1a26', 'left', true);
  if (sim.slack > 0.15) text(ctx, `slack! ${Math.max(0, 1.6 - sim.slack).toFixed(1)}s`, x + w, y + 8, 11, '#ff9d8a', 'right', true);
  // distance bar
  const dFrac = 1 - Math.max(0, sim.distance) / Math.max(1, sim.castDist);
  rr(ctx, x, y + 26, w, 12, 6);
  ctx.fillStyle = '#17324a'; ctx.fill();
  rr(ctx, x, y + 26, w * dFrac, 12, 6);
  ctx.fillStyle = '#6ec3e8'; ctx.fill();
  text(ctx, `${sim.fish.species.name} · ${sim.distance.toFixed(1)} m to shore`, x + 4, y + 32, 10, '#0d1a26', 'left', true);
}

function drawHud(ctx, sim, ui) {
  const s = sim.state;
  ctx.fillStyle = 'rgba(9,20,32,0.82)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(255,214,140,0.6)';
  ctx.fillRect(0, 45, W, 1.5);
  text(ctx, `DAY ${s.day}`, 14, 23, 16, '#ffd98a', 'left', true);
  text(ctx, `${clockLabel(s.clock)} ${sim.phase}`, 96, 23, 13, '#cfe3f2');
  const wIcon = { clear: '☀ clear', overcast: '☁ overcast', rain: '☂ rain' }[s.weather];
  text(ctx, wIcon, 196, 23, 13, '#cfe3f2');
  text(ctx, spotById(s.spot).name, 300, 23, 13, '#a8e6c9', 'left', true);
  // the counted catch: fish + today's haul (sold + creel value) always visible
  const haul = s.dayEarned + creelValue(s);
  rr(ctx, 470, 7, 300, 32, 9);
  ctx.fillStyle = 'rgba(255,213,79,0.14)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.5)'; ctx.stroke();
  text(ctx, `🐟 ${s.dayCaught} caught today · haul ${haul}c`, 620, 23, 14, '#ffe9a8', 'center', true);
  text(ctx, `${s.coins} coins`, W - 14, 23, 15, '#ffd98a', 'right', true);
  // day progress
  ctx.fillStyle = '#17324a';
  ctx.fillRect(0, 46, W, 4);
  ctx.fillStyle = '#ffb36b';
  ctx.fillRect(0, 46, W * s.clock, 4);
  // hint line
  if (ui.hint) text(ctx, ui.hint, W / 2, 66, 13, 'rgba(255,255,255,0.85)', 'center', true);
  // toasts
  ui.toasts.forEach((toast, i) => {
    const y = 92 + i * 40;
    panel(ctx, W / 2 - 210, y - 16, 420, 34);
    text(ctx, toast.text, W / 2, y + 1, 13, toast.color || '#ffe9a8', 'center', true);
  });
}

function drawCatchCard(ctx, sim, t) {
  const card = sim.caughtCard;
  if (!card) return;
  const sp = card.species;
  const pop = 1 + Math.max(0, 0.12 - (t % 10)) * 0; // steady card; pop handled by caller timing
  const w = 430, h = 252, x = W / 2 - w / 2, y = 120;
  panel(ctx, x, y, w, h);
  text(ctx, card.isNew ? 'NEW SPECIES!' : 'CAUGHT!', W / 2, y + 26, 15, '#ffd54f', 'center', true);
  drawFish(ctx, W / 2, y + 84, 150 + sp.fight * 8, sp, 1, t * 5, 1, false);
  text(ctx, sp.name, W / 2, y + 140, 21, '#ffffff', 'center', true);
  text(ctx, `${RARITY_STARS[sp.rarity]} ${RARITY_NAMES[sp.rarity]}`, W / 2, y + 164, 13, '#ffd98a', 'center', true);
  text(ctx, `${card.weightKg.toFixed(2)} kg · ${card.lengthCm} cm · worth ${card.value} coins`, W / 2, y + 188, 14, '#cfe3f2', 'center');
  text(ctx, card.soldOnSpot ? 'Creel full — sold on the spot!' : `In creel (${sim.state.creel.length}/${sim.gear.creel.capacity}) — sell at the shop`, W / 2, y + 212, 12, '#a8e6c9', 'center');
  text(ctx, 'Click or press SPACE to keep fishing', W / 2, y + h - 16, 11, 'rgba(255,255,255,0.6)', 'center');
}

function drawResultBanner(ctx, sim) {
  if (sim.mode !== 'result' || sim.result === 'caught') return;
  const msg = {
    'too-early': 'Too early — the fish bolted!',
    'too-late': 'Too late — it slipped the hook…',
    snapped: 'SNAP! The line broke!',
    escaped: 'It shook free in the slack…',
  }[sim.result];
  panel(ctx, W / 2 - 230, 120, 460, 54);
  text(ctx, msg, W / 2, 147, 17, '#ffb3a3', 'center', true);
}

// ---- Panels & buttons -------------------------------------------------------
// Buttons are computed in one place so drawing and hit-testing never drift.

export function buttonsFor(view, sim, ui) {
  const s = sim.state;
  const btns = [];
  if (view === 'title') {
    btns.push({ id: 'new-game', x: W / 2 - 130, y: 330, w: 260, h: 46, label: 'New Game' });
    if (ui.hasSave) btns.push({ id: 'continue', x: W / 2 - 130, y: 388, w: 260, h: 46, label: `Continue — Day ${ui.saveDay}` });
    btns.push({ id: 'help', x: W / 2 - 130, y: ui.hasSave ? 446 : 388, w: 260, h: 40, label: 'How to Play' });
  } else if (view === 'play') {
    SPOTS.forEach((spot, i) => {
      btns.push({ id: `spot:${spot.id}`, x: 14 + i * 118, y: H - 44, w: 110, h: 34, label: `${i + 1} ${spot.name.split(' ')[0]}`, disabled: s.day < spot.unlockDay, active: s.spot === spot.id });
    });
    btns.push({ id: 'open-shop', x: W - 356, y: H - 44, w: 104, h: 34, label: 'B Shop' });
    btns.push({ id: 'open-dex', x: W - 244, y: H - 44, w: 104, h: 34, label: 'F Fishdex' });
    btns.push({ id: 'open-quests', x: W - 132, y: H - 44, w: 118, h: 34, label: 'Q Quests' });
    // bait cycler
    btns.push({ id: 'cycle-bait', x: 14, y: 58, w: 190, h: 30, label: `Bait: ${s.bait} (Tab)` });
  } else if (view === 'shop') {
    btns.push({ id: 'sell-all', x: 600, y: 96, w: 200, h: 38, label: `Sell creel (${creelValue(s)}c)`, disabled: s.creel.length === 0 });
    shopRows(s).forEach((row, i) => {
      const col = i < 7 ? 0 : 1;
      const r = i % 7;
      btns.push({ id: `buy:${row.kind}:${row.index}`, x: 130 + col * 370, y: 150 + r * 56, w: 340, h: 48, row });
    });
    btns.push({ id: 'close', x: W / 2 - 80, y: H - 58, w: 160, h: 38, label: 'Back (Esc)' });
  } else if (view === 'dex' || view === 'quests' || view === 'help' || view === 'summary') {
    btns.push({ id: 'close', x: W / 2 - 80, y: H - 58, w: 160, h: 38, label: view === 'summary' ? 'Start Day ' + s.day : 'Back (Esc)' });
  }
  return btns;
}

function drawButtons(ctx, btns) {
  for (const b of btns) {
    if (b.row) continue; // shop rows drawn by the shop panel
    rr(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = b.disabled ? 'rgba(40,55,70,0.85)' : b.active ? 'rgba(255,180,84,0.9)' : 'rgba(16,36,54,0.92)';
    ctx.fill();
    ctx.strokeStyle = b.active ? '#ffe9a8' : 'rgba(255,214,140,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 13, b.disabled ? '#7d8fa3' : b.active ? '#2b1d08' : '#ffe9c9', 'center', true);
  }
}

function drawShop(ctx, sim) {
  const s = sim.state;
  panel(ctx, 100, 66, 760, 480);
  text(ctx, 'TACKLE SHOP', 130, 94, 20, '#ffd98a', 'left', true);
  text(ctx, `${s.coins} coins · creel ${s.creel.length}/${sim.gear.creel.capacity} fish (${creelValue(s)}c)`, 130, 120, 13, '#cfe3f2');
  const rows = shopRows(s);
  rows.forEach((row, i) => {
    const col = i < 7 ? 0 : 1;
    const r = i % 7;
    const x = 130 + col * 370, y = 150 + r * 56;
    rr(ctx, x, y, 340, 48, 9);
    ctx.fillStyle = row.state === 'equipped' ? 'rgba(255,180,84,0.22)' : row.state === 'locked' ? 'rgba(30,42,56,0.7)' : 'rgba(22,46,68,0.9)';
    ctx.fill();
    ctx.strokeStyle = row.state === 'equipped' ? '#ffd54f' : 'rgba(255,255,255,0.18)';
    ctx.stroke();
    text(ctx, row.name, x + 12, y + 15, 13.5, '#ffffff', 'left', true);
    text(ctx, row.blurb, x + 12, y + 34, 10.5, '#9fb8cc');
    const tag = row.state === 'equipped' ? 'EQUIPPED' : row.state === 'owned' ? 'OWNED' : row.state === 'locked' ? 'LOCKED' : `${row.price}c`;
    text(ctx, tag, x + 328, y + 24, 12, row.state === 'next' ? '#ffd54f' : '#a8e6c9', 'right', true);
  });
}

function drawDex(ctx, sim, t) {
  const s = sim.state;
  panel(ctx, 70, 60, 820, 486);
  text(ctx, `FISHDEX — ${Object.keys(s.dex).length}/${SPECIES.length} species recorded`, 100, 88, 18, '#ffd98a', 'left', true);
  SPECIES.forEach((sp, i) => {
    const col = Math.floor(i / 10), r = i % 10;
    const x = 100 + col * 410, y = 112 + r * 42;
    const rec = s.dex[sp.id];
    rr(ctx, x, y, 390, 36, 8);
    ctx.fillStyle = rec ? 'rgba(22,46,68,0.9)' : 'rgba(18,28,40,0.75)';
    ctx.fill();
    drawFish(ctx, x + 34, y + 18, 44, sp, 1, t * 4 + i, rec ? 1 : 0.5, !rec);
    text(ctx, rec ? sp.name : '???', x + 66, y + 12, 12.5, rec ? '#fff' : '#6b7f93', 'left', true);
    text(ctx, rec ? `${RARITY_STARS[sp.rarity]} best ${rec.bestKg.toFixed(2)} kg · ×${rec.count}` : `${spotById(sp.spot).name} · ${['shallow', 'mid', 'deep'][sp.depth]} · ${sp.time}`, x + 66, y + 27, 10, '#9fb8cc');
  });
}

function drawQuests(ctx, sim) {
  const s = sim.state;
  panel(ctx, 90, 60, 780, 486);
  text(ctx, 'QUESTS', 120, 88, 18, '#ffd98a', 'left', true);
  questView(s).forEach((q, i) => {
    const col = Math.floor(i / 4), r = i % 4;
    const x = 120 + col * 385, y = 110 + r * 62;
    rr(ctx, x, y, 365, 54, 9);
    ctx.fillStyle = q.done ? 'rgba(90,140,80,0.35)' : 'rgba(22,46,68,0.9)';
    ctx.fill();
    text(ctx, `${q.done ? '✓ ' : ''}${q.name} — ${q.reward}c`, x + 12, y + 15, 13, '#fff', 'left', true);
    text(ctx, q.desc, x + 12, y + 32, 10.5, '#9fb8cc');
    rr(ctx, x + 12, y + 42, 200, 6, 3);
    ctx.fillStyle = '#17324a'; ctx.fill();
    rr(ctx, x + 12, y + 42, 200 * (q.progress / q.goal), 6, 3);
    ctx.fillStyle = '#ffd54f'; ctx.fill();
    text(ctx, `${q.progress}/${q.goal}`, x + 222, y + 45, 10.5, '#ffd98a');
  });
  text(ctx, 'ACHIEVEMENTS', 120, 372, 15, '#ffd98a', 'left', true);
  ACHIEVEMENTS.forEach((a, i) => {
    const col = Math.floor(i / 5), r = i % 5;
    const x = 120 + col * 385, y = 392 + r * 24;
    const got = s.achievements.includes(a.id);
    text(ctx, `${got ? '★' : '☆'} ${a.name}`, x, y, 12, got ? '#ffe9a8' : '#6b7f93', 'left', got);
  });
}

function drawSummary(ctx, sim) {
  const sum = sim.state.lastSummary;
  panel(ctx, 180, 70, 600, 440);
  if (!sum) { text(ctx, 'A new day dawns…', W / 2, 200, 18, '#fff', 'center', true); return; }
  text(ctx, `DAY ${sum.day} — THE LOG`, W / 2, 104, 20, '#ffd98a', 'center', true);
  text(ctx, `${sum.caught} fish caught · ${sum.earned} coins earned`, W / 2, 132, 15, '#cfe3f2', 'center', true);
  if (sum.best) text(ctx, `Best catch: ${sum.best.name} (${sum.best.weightKg.toFixed(2)} kg, ${sum.best.value}c)`, W / 2, 156, 13, '#a8e6c9', 'center');
  sum.log.slice(0, 12).forEach((f, i) => {
    const sp = speciesById(f.speciesId);
    const y = 190 + i * 24;
    text(ctx, f.clock, 240, y, 12, '#9fb8cc');
    text(ctx, sp ? sp.name : f.speciesId, 300, y, 12.5, '#fff');
    text(ctx, `${f.weightKg.toFixed(2)} kg`, 560, y, 12, '#cfe3f2');
    text(ctx, `${f.value}c`, 720, y, 12, '#ffd98a', 'right', true);
  });
  if (sum.log.length === 0) text(ctx, 'No fish today. The water keeps its secrets.', W / 2, 220, 13, '#9fb8cc', 'center');
  text(ctx, `Coins in purse: ${sim.state.coins}c — the shop awaits.`, W / 2, 486, 12.5, '#ffe9a8', 'center', true);
}

function drawHelp(ctx) {
  panel(ctx, 170, 80, 620, 420);
  text(ctx, 'HOW TO PLAY', W / 2, 112, 20, '#ffd98a', 'center', true);
  const lines = [
    'AIM — move the mouse (or ← →) to pick distance, ↑ ↓ for depth.',
    'CAST — hold SPACE or mouse to charge power, release to cast.',
    'WATCH — a fish shadow slides toward your bobber. Nibbles telegraph.',
    'HOOK — click / SPACE the instant the bobber plunges (!).',
    'FIGHT — hold to reel, release to ease. Ease off during a SURGE:',
    'reeling through a surge spikes tension and snaps the line.',
    'Slack too long and the fish shakes free. Land it to count it.',
    'SELL & BUY — the shop (B) sells your creel and upgrades gear.',
    'Spots, baits, depth, weather and time of day change what bites.',
    'Deep Lake opens on Day 2. Night hides the biggest fish.',
    'Keys: 1-3 spots · Tab bait · B shop · F fishdex · Q quests · M mute',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 150 + i * 28, 13.5, '#e6f0f8', 'center'));
}

function drawTitle(ctx, sim, t) {
  ctx.fillStyle = 'rgba(6,14,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DAWNWATER', W / 2, 150, 54, '#ffe9a8', 'center', true);
  text(ctx, 'ANGLER', W / 2, 202, 54, '#a8e6c9', 'center', true);
  text(ctx, '20 species · 3 waters · one long day at a time', W / 2, 244, 16, '#e6f0f8', 'center');
  text(ctx, 'Cast at dawn. Read the water. Land the Leviathan.', W / 2, 272, 13, 'rgba(230,240,248,0.8)', 'center');
  // hero fish
  drawFish(ctx, W / 2, 300, 120, SPECIES[19], 1, t * 5, 0.95, false);
}

// Main entry: draws one frame. ui carries view, aim, toasts, particles.
export function render(ctx, sim, ui, t) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, sim, t);
  drawWater(ctx, sim, t);
  const tip = drawShore(ctx, sim, t);
  drawUnderwater(ctx, sim, t, ui.particles);
  drawLineAndBobber(ctx, sim, tip, t);
  if (ui.view === 'play') {
    drawAim(ctx, ui, sim);
    drawFightHud(ctx, sim);
    drawCatchCard(ctx, sim, t);
    drawResultBanner(ctx, sim);
  }
  drawHud(ctx, sim, ui);
  if (ui.view === 'title') drawTitle(ctx, sim, t);
  else if (ui.view === 'shop') drawShop(ctx, sim);
  else if (ui.view === 'dex') drawDex(ctx, sim, t);
  else if (ui.view === 'quests') drawQuests(ctx, sim);
  else if (ui.view === 'summary') drawSummary(ctx, sim);
  else if (ui.view === 'help') drawHelp(ctx);
  drawButtons(ctx, buttonsFor(ui.view, sim, ui));
}
