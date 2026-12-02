// Sunglow Hollow — mouse and keyboard input, wired to the layout render.js
// publishes. One clear job: turn clicks and keys into state actions.

import { CROP_ORDER } from './config.js';
import {
  plantSeed, waterPlot, harvestPlot, tendPlot, refillCan,
  buySeeds, sellHarvest, endDay, newGame,
} from './state.js';
import { layout, hitTest } from './render.js';
import { playSound, toggleMute } from './audio.js';

export function makeInput(canvas, getGame, setGame) {
  const mouse = { x: 0, y: 0, inside: false, hover: null };

  function toGameCoords(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  function refreshHover(e) {
    const p = toGameCoords(e);
    mouse.x = p.x; mouse.y = p.y; mouse.inside = true;
    const g = getGame();
    mouse.hover = hitTest(g, layout(g), p.x, p.y);
  }
  canvas.addEventListener('mousemove', refreshHover);
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; mouse.hover = null; });

  canvas.addEventListener('click', (e) => {
    const p = toGameCoords(e);
    const g = getGame();
    const ui = layout(g);
    const hit = hitTest(g, ui, p.x, p.y);
    if (!hit) return;
    let sound = null;
    if (hit.kind === 'plot') {
      if (g.daySummary) return;
      if (g.tool === 'plant') sound = plantSeed(g, hit.bed, hit.plot);
      else if (g.tool === 'water') sound = waterPlot(g, hit.bed, hit.plot);
      else if (g.tool === 'harvest') sound = harvestPlot(g, hit.bed, hit.plot);
      else sound = tendPlot(g, hit.bed, hit.plot);
      if (!sound) playSound('error');
    } else if (hit.kind === 'button') {
      const id = hit.id;
      if (id.startsWith('tool:')) { g.tool = id.slice(5); return; }
      if (id.startsWith('select:')) { g.selectedSeed = id.slice(7); g.tool = 'plant'; return; }
      if (id.startsWith('buy:')) sound = buySeeds(g, id.slice(4), 1);
      else if (id === 'pond') sound = refillCan(g);
      else if (id === 'sell') sound = sellHarvest(g);
      else if (id === 'mute') { toggleMute(); return; }
      else if (id === 'endDay') {
        if (g.over) { setGame(newGame(g.seed + 1)); return; }
        sound = endDay(g);
        if (sound === 'yearend') playSound('yearend');
        else if (sound === 'day') playSound('day');
        return;
      } else if (id === 'closeSummary') { g.daySummary = null; return; }
      else if (id === 'playAgain') { setGame(newGame(g.seed + 1)); return; }
      if (sound) playSound(sound); else if (sound === null) playSound('error');
    }
  });

  window.addEventListener('keydown', (e) => {
    const g = getGame();
    if (e.key >= '1' && e.key <= '6') { g.selectedSeed = CROP_ORDER[Number(e.key) - 1]; g.tool = 'plant'; return; }
    const k = e.key.toLowerCase();
    if (k === 'q') g.tool = 'water';
    else if (k === 'e') g.tool = 'harvest';
    else if (k === 't') g.tool = 'tend';
    else if (k === 'r') { const s = refillCan(g); playSound(s || 'error'); }
    else if (k === 'm') toggleMute();
    else if (k === ' ') {
      e.preventDefault();
      if (g.daySummary) { g.daySummary = null; return; }
      if (g.over) { setGame(newGame(g.seed + 1)); return; }
      const s = endDay(g);
      playSound(s === 'yearend' ? 'yearend' : s === 'day' ? 'day' : 'error');
    }
  });

  return mouse;
}
