// Sunglow Hollow — bootstrap and the animation loop.
// One clear job: start the game, keep it drawing, save it between visits.

import { VIEW_W, VIEW_H } from './config.js';
import { newGame } from './state.js';
import { drawGame, layout } from './render.js';
import { makeInput } from './input.js';
import { buildShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '20261201') || 20261201;

let game;
if (shot) {
  game = buildShotState(shot, seed);
} else {
  game = loadSave() || newGame(seed);
}

const mouse = makeInput(canvas, () => game, (g) => { game = g; saveGame(); });

function saveGame() {
  try {
    const { rng, ...rest } = game;
    localStorage.setItem('sunglow-hollow-save', JSON.stringify(rest));
  } catch { /* hosted play or private mode: the game simply starts fresh */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem('sunglow-hollow-save');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.beds) || data.over) return null;
    const g = newGame(data.seed || seed);
    Object.assign(g, data);
    g.daySummary = null;
    return g;
  } catch { return null; }
}

// Autosave when the tab hides or unloads.
window.addEventListener('beforeunload', saveGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });

function frame(t) {
  const ui = layout(game);
  drawGame(ctx, game, ui, mouse, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose the live state for automated playtests (and for curious players).
window.__sunglow = { get game() { return game; }, saveGame };
