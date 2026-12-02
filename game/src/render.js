// Sunglow Hollow — everything the player sees, drawn on one canvas.
// One clear job: turn state into pixels (garden, plants, HUD, calendar).

import { VIEW_W, VIEW_H, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, BEDS, PLOTS_PER_BED, PALETTE, CAN_CAPACITY, COMPOST_COST, GOAL_COINS } from './config.js';
import { seasonOf, dayNumber, stageOf, sellPrice, isInSeason } from './state.js';
import { isMuted } from './audio.js';

// ---- layout (shared with input.js through layout()) ----
export const L = {
  topH: 56, calY: 62, calH: 46,
  gardenX: 36, gardenY: 122,
  plotW: 104, plotH: 62, plotGapX: 12, bedPad: 8, bedGapY: 16,
  panelX: 540, panelW: VIEW_W - 540 - 36,
  bottomY: 686, bottomH: VIEW_H - 686 - 12,
};
L.bedH = L.plotH + L.bedPad * 2;
L.bedPitch = L.bedH + L.bedGapY;
L.bedW = PLOTS_PER_BED * L.plotW + (PLOTS_PER_BED - 1) * L.plotGapX + L.bedPad * 2;

export function plotRect(bed, plot) {
  return {
    x: L.gardenX + L.bedPad + plot * (L.plotW + L.plotGapX),
    y: L.gardenY + bed * L.bedPitch + L.bedPad,
    w: L.plotW, h: L.plotH,
  };
}
export function bedRect(bed) {
  return { x: L.gardenX, y: L.gardenY + bed * L.bedPitch, w: L.bedW, h: L.bedH };
}
function inRect(x, y, r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }

// Every clickable rect, rebuilt each frame so input and render agree.
export function layout(g) {
  const ui = { plots: [], buttons: {} };
  for (let b = 0; b < BEDS; b++) for (let p = 0; p < PLOTS_PER_BED; p++) ui.plots.push({ bed: b, plot: p, rect: plotRect(b, p) });
  const px = L.panelX, pw = L.panelW;
  // Tool buttons
  const tools = [['plant', '🌱 Plant (1-6)'], ['water', '💧 Water (Q)'], ['harvest', '🧺 Harvest (E)'], ['tend', '🌿 Tend (T)']];
  const tw = (pw - 18) / 4;
  tools.forEach(([id, label], i) => {
    ui.buttons['tool:' + id] = { x: px + i * (tw + 6), y: 150, w: tw, h: 34, label };
  });
  // Pond + sell row
  ui.buttons.pond = { x: px, y: 252, w: (pw - 8) / 2, h: 48, label: '🏞 Pond — refill can' };
  ui.buttons.sell = { x: px + (pw - 8) / 2 + 8, y: 252, w: (pw - 8) / 2, h: 48, label: '💰 Sell basket' };
  ui.buttons.endDay = { x: VIEW_W - 36 - 170, y: 10, w: 170, h: 36, label: g.over ? '↻ Play again' : '🌙 End Day (Space)' };
  ui.buttons.mute = { x: VIEW_W - 36 - 170 - 44, y: 10, w: 36, h: 36, label: isMuted() ? '🔇' : '🔊' };
  // Shop rows (one Buy + select per crop)
  CROP_ORDER.forEach((id, i) => {
    const y = 318 + i * 38;
    ui.buttons['select:' + id] = { x: px, y, w: pw - 92, h: 34, label: id };
    ui.buttons['buy:' + id] = { x: px + pw - 84, y, w: 84, h: 34, label: 'Buy +' + 1 };
  });
  // Summary / year-end overlay buttons
  if (g.daySummary && !g.over) ui.buttons.closeSummary = { x: VIEW_W / 2 - 90, y: 404, w: 180, h: 44, label: '☀ Start the new day' };
  if (g.over) ui.buttons.playAgain = { x: VIEW_W / 2 - 90, y: 440, w: 180, h: 44, label: '↻ Play again' };
  return ui;
}

export function hitTest(g, ui, x, y) {
  // Overlay buttons first: they sit on top of the shop rows beneath them.
  for (const id of ['closeSummary', 'playAgain']) {
    const r = ui.buttons[id];
    if (r && inRect(x, y, r)) return { kind: 'button', id };
  }
  for (const p of ui.plots) if (inRect(x, y, p.rect)) return { kind: 'plot', bed: p.bed, plot: p.plot };
  for (const [id, r] of Object.entries(ui.buttons)) if (inRect(x, y, r)) return { kind: 'button', id };
  return null;
}

// ---- drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function circle(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function ellipse(ctx, x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

// A watering can, drawn at (x,y) pointing right, scale s.
export function drawCan(ctx, x, y, s, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  ctx.fillStyle = '#5b8dd9';
  rr(ctx, -16, -10, 30, 20, 6); ctx.fill();                 // body
  ctx.fillStyle = '#3f6fb0';
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(26, -14); ctx.lineTo(26, -8); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill(); // spout
  circle(ctx, 27, -16, 4, '#7fb2e8');                        // rose head
  ctx.strokeStyle = '#3f6fb0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-16, 0, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); // handle
  ctx.restore();
}

// One plant at a growth stage, rooted at (x, groundY), size s.
function drawPlant(ctx, crop, stage, x, groundY, s, t, ready) {
  const c = CROPS[crop];
  const sway = Math.sin(t / 600 + x) * 1.5;
  ctx.save(); ctx.translate(x + sway, groundY);
  if (stage === 0) {
    ellipse(ctx, 0, -2, 7 * s, 3 * s, '#6b4e33');
    ellipse(ctx, -3, -6, 3.5 * s, 2 * s, c.leaf); ellipse(ctx, 3, -6, 3.5 * s, 2 * s, c.leaf);
  } else if (stage === 1) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -10 * s, 0, -16 * s); ctx.stroke();
    ellipse(ctx, -6, -10, 6 * s, 3 * s, c.leaf); ellipse(ctx, 6, -13, 6 * s, 3 * s, c.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -16 * s, 0, -26 * s); ctx.stroke();
    ellipse(ctx, -8, -14, 7 * s, 3.5 * s, c.leaf); ellipse(ctx, 8, -18, 7 * s, 3.5 * s, c.leaf);
    ellipse(ctx, -4, -24, 5 * s, 3 * s, c.leaf);
    circle(ctx, 0, -30 * s, 4.5 * s, c.petal); // bud
  } else {
    const h = stage === 4 ? 34 : 30;
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -18 * s, 0, -h * s); ctx.stroke();
    ellipse(ctx, -10, -16, 8 * s, 4 * s, c.leaf); ellipse(ctx, 10, -20, 8 * s, 4 * s, c.leaf);
    ellipse(ctx, -5, -28, 6 * s, 3.5 * s, c.leaf);
    // bloom / fruit in the crop's own colour
    const fy = -h * s - 4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circle(ctx, Math.cos(a) * 7 * s, fy + Math.sin(a) * 7 * s, 5 * s, c.color);
    }
    circle(ctx, 0, fy, 5 * s, c.petal);
    if (stage === 4) {
      circle(ctx, -12, -8, 4 * s, c.color); circle(ctx, 12, -6, 4 * s, c.color);
      const pulse = 0.5 + 0.5 * Math.sin(t / 300);
      ctx.strokeStyle = `rgba(242,178,52,${0.5 + pulse * 0.5})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -18 * s, 26 * s + pulse * 3, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, s) {
  ctx.strokeStyle = '#4a7a3a'; ctx.lineWidth = 2.5 * s;
  for (const dx of [-8, -3, 3, 8]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx, y - 10 * s, x + dx * 1.4, y - 18 * s); ctx.stroke();
  }
}

// ---- the frame ----
export function drawGame(ctx, g, ui, mouse, t) {
  const season = seasonOf(g);
  // Sky + grass
  ctx.fillStyle = season.sky; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.grass; ctx.fillRect(0, L.gardenY - 14, VIEW_W, VIEW_H - L.gardenY + 14);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i++) { // grass tufts, deterministic positions
    const gx = ((i * 173) % VIEW_W) + 10, gy = L.gardenY + 8 + ((i * 97) % (VIEW_H - L.gardenY - 30));
    ctx.fillRect(gx, gy, 3, 6); ctx.fillRect(gx + 4, gy - 2, 3, 8);
  }
  // Sun / weather in the sky corner
  if (g.weather === 'sunny') { circle(ctx, VIEW_W - 90, 34, 20, '#ffd23e'); circle(ctx, VIEW_W - 90, 34, 26, 'rgba(255,210,62,0.35)'); }
  else if (g.weather === 'rainy') {
    ctx.fillStyle = '#9db8cc';
    ellipse(ctx, VIEW_W - 110, 30, 34, 14, '#9db8cc'); ellipse(ctx, VIEW_W - 70, 34, 28, 12, '#b8cddd');
    ctx.strokeStyle = 'rgba(74,144,217,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const rx = VIEW_W - 140 + i * 12 + ((t / 40 + i * 30) % 20);
      ctx.beginPath(); ctx.moveTo(rx, 52); ctx.lineTo(rx - 4, 64); ctx.stroke();
    }
  } else { ellipse(ctx, VIEW_W - 100, 32, 36, 14, '#e8e8e8'); ellipse(ctx, VIEW_W - 66, 36, 26, 11, '#f2f2f2'); }

  drawTopBar(ctx, g);
  drawCalendar(ctx, g);
  drawGarden(ctx, g, ui, mouse, t);
  drawPanel(ctx, g, ui, mouse);
  drawBottomBar(ctx, g, mouse);
  if (g.daySummary && !g.over) drawSummary(ctx, g, ui);
  if (g.over) drawYearEnd(ctx, g, ui);
  // Watering can follows the mouse when the water tool is armed.
  if (g.tool === 'water' && mouse.inside && !g.over && !g.daySummary) {
    drawCan(ctx, mouse.x + 14, mouse.y - 6, 0.9, -0.25);
  }
}

function drawTopBar(ctx, g) {
  const season = seasonOf(g);
  ctx.fillStyle = 'rgba(255,248,231,0.95)'; ctx.fillRect(0, 0, VIEW_W, L.topH);
  ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, L.topH, VIEW_W, 2);
  text(ctx, '🌻 Sunglow Hollow', 36, 29, 24, PALETTE.ink, '800');
  text(ctx, `${season.name} · Day ${g.day} of ${DAYS_PER_SEASON}  (Day ${dayNumber(g)} of 28)`, 300, 29, 16, PALETTE.inkSoft);
  const weatherIcon = g.weather === 'rainy' ? '🌧 Rainy' : g.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
  text(ctx, `${weatherIcon} · tomorrow: ${g.tomorrowWeather}`, 640, 29, 15, PALETTE.inkSoft);
  // Coins
  ctx.fillStyle = '#fff3c4'; rr(ctx, 880, 12, 150, 32, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; rr(ctx, 880, 12, 150, 32, 16); ctx.stroke();
  text(ctx, `🪙 ${g.coins} coins`, 955, 29, 17, PALETTE.ink, '800', 'center');
}

function drawCalendar(ctx, g) {
  const y = L.calY;
  text(ctx, '📅 Season calendar', 36, y + 12, 14, PALETTE.ink, '800');
  const cellW = 26, cellH = 30, gap = 3, x0 = 200;
  SEASONS.forEach((s, si) => {
    text(ctx, s.name.slice(0, 3), x0 + si * (DAYS_PER_SEASON * (cellW + gap) + 14) - 2, y - 2, 11, PALETTE.inkSoft, '700');
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const cx = x0 + si * (DAYS_PER_SEASON * (cellW + gap) + 14) + (d - 1) * (cellW + gap);
      const isToday = si === g.seasonIndex && d === g.day;
      const isPast = si < g.seasonIndex || (si === g.seasonIndex && d < g.day);
      ctx.fillStyle = isToday ? PALETTE.gold : isPast ? '#d8cbb2' : s.color;
      rr(ctx, cx, y + 6, cellW, cellH, 5); ctx.fill();
      if (isToday) { ctx.strokeStyle = '#8a6a00'; ctx.lineWidth = 2.5; rr(ctx, cx, y + 6, cellW, cellH, 5); ctx.stroke(); }
      text(ctx, String(d), cx + cellW / 2, y + 22, 13, isToday ? '#3a2c1c' : '#fff', '800', 'center');
    }
  });
  const star = CROPS[seasonOf(g).star];
  text(ctx, `★ Star: ${star.name} · 2×`, 200 + 4 * (DAYS_PER_SEASON * (cellW + gap) + 14) + 10, y + 22, 13, '#8a6a00', '700');
}

function drawGarden(ctx, g, ui, mouse, t) {
  text(ctx, 'Your garden — click a bed with a tool', L.gardenX, L.gardenY - 10, 14, '#2f4a24', '800');
  for (let b = 0; b < BEDS; b++) {
    const br = bedRect(b);
    ctx.fillStyle = PALETTE.bedWood; rr(ctx, br.x, br.y, br.w, br.h, 8); ctx.fill();
    ctx.fillStyle = PALETTE.bedWoodDark; rr(ctx, br.x + 3, br.y + 3, br.w - 6, br.h - 6, 6); ctx.fill();
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const plot = g.beds[b][p];
      const r = plotRect(b, p);
      const wet = plot.moisture > 55;
      ctx.fillStyle = plot.fertility === 0 ? '#7a5a3c' : wet ? PALETTE.soilWet : PALETTE.soilDry;
      rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
      // moisture sheen
      if (plot.moisture > 0) {
        ctx.fillStyle = `rgba(74,144,217,${0.10 + plot.moisture / 400})`;
        rr(ctx, r.x + 3, r.y + r.h - 12, r.w - 6, 9, 4); ctx.fill();
      }
      // fertility dots
      for (let f = 0; f < 3; f++) circle(ctx, r.x + 10 + f * 9, r.y + 10, 3, f < plot.fertility ? '#ffd23e' : 'rgba(0,0,0,0.25)');
      if (plot.weed) drawWeed(ctx, r.x + r.w - 22, r.y + r.h - 8, 1);
      if (plot.crop) {
        const st = stageOf(plot);
        drawPlant(ctx, plot.crop, st, r.x + r.w / 2, r.y + r.h - 10, 1, t, plot.ready);
        if (plot.ready) text(ctx, 'READY!', r.x + r.w / 2, r.y + 12, 11, '#fff', '800', 'center');
        else if (plot.moisture <= 0) text(ctx, '💧 thirsty', r.x + r.w / 2, r.y + 12, 10, '#bfe3ff', '700', 'center');
      } else if (!plot.weed) {
        text(ctx, '· · ·', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255,255,255,0.4)', '700', 'center');
      }
      // hover ring
      if (mouse.hover && mouse.hover.kind === 'plot' && mouse.hover.bed === b && mouse.hover.plot === p) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8); ctx.stroke();
      }
    }
  }
}

function drawPanel(ctx, g, ui, mouse) {
  const px = L.panelX, pw = L.panelW;
  // Tools
  text(ctx, 'Tools — pick one, then click a bed', px, 140, 14, PALETTE.ink, '800');
  for (const [id, r] of Object.entries(ui.buttons)) {
    if (!id.startsWith('tool:')) continue;
    const tool = id.slice(5);
    const active = g.tool === tool;
    ctx.fillStyle = active ? PALETTE.gold : PALETTE.panel;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = active ? '#8a6a00' : PALETTE.panelEdge; ctx.lineWidth = active ? 2.5 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    text(ctx, r.label, r.x + r.w / 2, r.y + r.h / 2 + 1, 13, PALETTE.ink, active ? '800' : '600', 'center');
  }
  // Watering can gauge
  ctx.fillStyle = PALETTE.panel; rr(ctx, px, 192, pw, 52, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; rr(ctx, px, 192, pw, 52, 10); ctx.stroke();
  drawCan(ctx, px + 34, 218, 1.1);
  text(ctx, `Watering can  ${g.can}/${g.canCapacity}`, px + 62, 206, 14, PALETTE.ink, '800');
  ctx.fillStyle = '#dfe9f2'; rr(ctx, px + 62, 220, 220, 12, 6); ctx.fill();
  ctx.fillStyle = '#4a90d9'; rr(ctx, px + 62, 220, 220 * (g.can / g.canCapacity), 12, 6); ctx.fill();
  text(ctx, g.can === 0 ? 'Empty! Click the pond below.' : 'Click the pond below to refill', px + 62, 240, 11, PALETTE.inkSoft);
  // Pond + Sell buttons
  const pond = ui.buttons.pond, sell = ui.buttons.sell;
  let basketCount = 0, basketValue = 0;
  for (const id of Object.keys(g.harvest)) { basketCount += g.harvest[id]; basketValue += sellPrice(id, g) * g.harvest[id]; }
  ctx.fillStyle = '#7fb2e8'; rr(ctx, pond.x, pond.y, pond.w, pond.h, 8); ctx.fill();
  text(ctx, '🏞 Pond', pond.x + pond.w / 2, pond.y + 16, 13, '#1d4e79', '800', 'center');
  text(ctx, 'refill the can', pond.x + pond.w / 2, pond.y + 34, 11, '#1d4e79', '600', 'center');
  ctx.fillStyle = basketCount > 0 ? '#ffe9a8' : PALETTE.panel;
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.5; rr(ctx, sell.x, sell.y, sell.w, sell.h, 8); ctx.stroke();
  text(ctx, '💰 Sell basket', sell.x + sell.w / 2, sell.y + 16, 13, PALETTE.ink, '800', 'center');
  text(ctx, basketCount > 0 ? `${basketCount} crops · +${basketValue} coins` : 'basket empty', sell.x + sell.w / 2, sell.y + 34, 11, PALETTE.inkSoft, '600', 'center');

  // Seed shop + seed inventory
  text(ctx, '🌱 Seed shop — click a row to plant it, Buy for more', px, 310, 14, PALETTE.ink, '800');
  CROP_ORDER.forEach((id, i) => {
    const c = CROPS[id];
    const sel = ui.buttons['select:' + id], buy = ui.buttons['buy:' + id];
    const y = sel.y;
    const chosen = g.selectedSeed === id;
    ctx.fillStyle = chosen ? '#fff3c4' : '#fffdf6';
    rr(ctx, sel.x, y, sel.w + 92, sel.h, 7); ctx.fill();
    ctx.strokeStyle = chosen ? PALETTE.gold : PALETTE.panelEdge; ctx.lineWidth = chosen ? 2 : 1;
    rr(ctx, sel.x, y, sel.w + 92, sel.h, 7); ctx.stroke();
    circle(ctx, sel.x + 16, y + 17, 8, c.color);
    text(ctx, c.name, sel.x + 30, y + 11, 13, PALETTE.ink, '700');
    text(ctx, `${c.days}d · ${isInSeason(id, g) ? '★ in season · 2×' : 'off-season'}`, sel.x + 30, y + 26, 10, isInSeason(id, g) ? '#8a6a00' : PALETTE.inkSoft);
    text(ctx, `seeds: ${g.seeds[id] || 0}`, sel.x + sel.w - 130, y + 17, 12, PALETTE.ink, '700', 'center');
    text(ctx, `${c.seedCost}🪙`, sel.x + sel.w - 70, y + 17, 12, PALETTE.ink, '700', 'center');
    ctx.fillStyle = g.coins >= c.seedCost ? '#e8f5d8' : '#f0e6d2';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 7); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; rr(ctx, buy.x, buy.y, buy.w, buy.h, 7); ctx.stroke();
    text(ctx, `Buy +1`, buy.x + buy.w / 2, buy.y + 18, 12, PALETTE.ink, '700', 'center');
  });

  // Harvest inventory
  const hy = 318 + CROP_ORDER.length * 38 + 8;
  text(ctx, '🧺 Harvest basket', px, hy, 14, PALETTE.ink, '800');
  const held = CROP_ORDER.filter((id) => (g.harvest[id] || 0) > 0);
  const shown = held.slice(0, 4);
  if (held.length === 0) text(ctx, 'Nothing harvested yet — ripe crops glow gold.', px, hy + 22, 12, PALETTE.inkSoft);
  else {
    shown.forEach((id, i) => {
      const c = CROPS[id];
      circle(ctx, px + 12, hy + 22 + i * 20, 7, c.color);
      text(ctx, `${c.name} × ${g.harvest[id]}  —  ${sellPrice(id, g)} coins each${isInSeason(id, g) ? ' ★' : ''}`, px + 26, hy + 22 + i * 20, 13, PALETTE.ink);
    });
    if (held.length > shown.length) text(ctx, `…and ${held.length - shown.length} more in the basket`, px, hy + 22 + shown.length * 20, 12, PALETTE.inkSoft);
  }
  // Goal
  const earned = g.coins + g.soldTotal;
  const goalY = hy + 22 + Math.max(shown.length, 1) * 20 + 8;
  text(ctx, `🏆 Year goal: ${GOAL_COINS} coins  ·  you hold ${earned}  (${Math.min(100, Math.round(earned / GOAL_COINS * 100))}%)`, px, goalY, 13, PALETTE.ink, '700');
  ctx.fillStyle = '#e8dcc2'; rr(ctx, px, goalY + 10, pw, 10, 5); ctx.fill();
  ctx.fillStyle = PALETTE.gold; rr(ctx, px, goalY + 10, pw * Math.min(1, earned / GOAL_COINS), 10, 5); ctx.fill();
}

function drawBottomBar(ctx, g, mouse) {
  const y = L.bottomY;
  ctx.fillStyle = 'rgba(255,248,231,0.95)'; rr(ctx, 24, y, VIEW_W - 48, L.bottomH, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; rr(ctx, 24, y, VIEW_W - 48, L.bottomH, 10); ctx.stroke();
  const kindColor = g.messageKind === 'warn' ? '#a33d1e' : g.messageKind === 'good' ? '#2f7d3a' : PALETTE.ink;
  text(ctx, g.message, 44, y + 22, 15, kindColor, '700');
  // hover detail
  if (mouse.hover && mouse.hover.kind === 'plot') {
    const p = g.beds[mouse.hover.bed][mouse.hover.plot];
    const detail = p.crop
      ? `${CROPS[p.crop].name} · stage ${stageOf(p)}/4 · moisture ${Math.round(p.moisture)}% · soil ${'★'.repeat(p.fertility)}${'☆'.repeat(3 - p.fertility)}${p.ready ? ' · READY — harvest!' : ''}`
      : p.weed ? 'Weedy patch — use Tend to pull it.' : 'Empty bed — plant a seed here.';
    text(ctx, `Bed ${mouse.hover.bed + 1}, plot ${mouse.hover.plot + 1}: ${detail}`, 44, y + 46, 13, PALETTE.inkSoft);
  } else {
    text(ctx, 'Keys: 1–6 pick a seed · Q water · E harvest · T tend · R refill can · Space end day', 44, y + 46, 13, PALETTE.inkSoft);
  }
  // log
  g.log.slice(0, 2).forEach((line, i) => text(ctx, line, VIEW_W - 44, y + 22 + i * 20, 11, '#9a8a6d', '500', 'right'));
}

function drawSummary(ctx, g, ui) {
  const s = g.daySummary;
  ctx.fillStyle = 'rgba(30,25,15,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panel; rr(ctx, VIEW_W / 2 - 260, 220, 520, 240, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; rr(ctx, VIEW_W / 2 - 260, 220, 520, 240, 14); ctx.stroke();
  text(ctx, s.yearEnd ? '🌻 The year is done!' : `🌙 Night falls — Day ${dayNumber(g) - 1} ends`, VIEW_W / 2, 256, 22, PALETTE.ink, '800', 'center');
  text(ctx, `Weather tomorrow: ${s.weather === 'rainy' ? '🌧 Rain — beds watered free!' : s.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny'}`, VIEW_W / 2, 292, 15, PALETTE.inkSoft, '600', 'center');
  text(ctx, `${s.grew} crops grew · ${s.ripened} ripened · ${s.dried} thirsty plots stalled`, VIEW_W / 2, 322, 15, PALETTE.ink, '700', 'center');
  text(ctx, `Coins: ${g.coins}  ·  Harvested so far: ${g.harvestedTotal}  ·  Earned from sales: ${g.soldTotal}`, VIEW_W / 2, 352, 14, PALETTE.inkSoft, '600', 'center');
  text(ctx, 'Water carries between days — moist soil tonight means growth tomorrow.', VIEW_W / 2, 382, 13, PALETTE.inkSoft, '500', 'center');
  const b = ui.buttons.closeSummary;
  ctx.fillStyle = PALETTE.gold; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, '☀ Start the new day', VIEW_W / 2, b.y + 23, 15, PALETTE.ink, '800', 'center');
}

function drawYearEnd(ctx, g, ui) {
  ctx.fillStyle = 'rgba(30,25,15,0.6)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panel; rr(ctx, VIEW_W / 2 - 280, 180, 560, 330, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; rr(ctx, VIEW_W / 2 - 280, 180, 560, 330, 16); ctx.stroke();
  text(ctx, '🌻 The year in Sunglow Hollow', VIEW_W / 2, 222, 24, PALETTE.ink, '800', 'center');
  text(ctx, '★'.repeat(Math.max(1, g.rating.stars)) + '☆'.repeat(3 - Math.max(1, g.rating.stars)), VIEW_W / 2, 262, 30, PALETTE.gold, '800', 'center');
  text(ctx, g.rating.label, VIEW_W / 2, 300, 15, PALETTE.ink, '700', 'center');
  text(ctx, `Coins held: ${g.coins}  ·  Sold: ${g.soldTotal}  ·  Harvested: ${g.harvestedTotal} crops`, VIEW_W / 2, 336, 15, PALETTE.inkSoft, '600', 'center');
  text(ctx, `Planted ${g.stats.planted} · watered ${g.stats.watered} · weeds pulled ${g.stats.weedsPulled} · compost ${g.stats.composted}`, VIEW_W / 2, 364, 14, PALETTE.inkSoft, '600', 'center');
  text(ctx, 'Thanks for playing — plant a new year and beat your score!', VIEW_W / 2, 392, 13, PALETTE.inkSoft, '500', 'center');
  const b = ui.buttons.playAgain;
  ctx.fillStyle = PALETTE.gold; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  text(ctx, '↻ Play again', VIEW_W / 2, b.y + 23, 15, PALETTE.ink, '800', 'center');
}
