// Sunglow Hollow — deterministic demo states for the screenshots.
// One clear job: build a rich, honest garden from the game's own rules so a
// screenshot shows the real game at its best (beds at every growth stage,
// the watering can in hand, seed + harvest inventory, the season calendar).
// ?shot=cover|play|harvest|end &seed=1 — used by shots.json only.

import { CROPS } from './config.js';
import { newGame } from './state.js';

function sow(g, bed, plot, cropId, growth, moisture = 80) {
  const p = g.beds[bed][plot];
  p.crop = cropId; p.growth = growth; p.moisture = moisture;
  p.ready = growth >= CROPS[cropId].days;
  p.fertility = 3;
}

export function buildShotState(shot, seed) {
  const g = newGame(seed);
  if (shot === 'cover') {
    // Spring Day 3: every growth stage visible across the beds.
    g.day = 3; g.coins = 86; g.can = 9; g.tool = 'water';
    g.seeds = { sunpetal: 6, starbean: 4, emberroot: 3, cloudberry: 2, moonmelon: 1, frostberry: 2 };
    g.harvest = { sunpetal: 3, starbean: 2 };
    sow(g, 0, 0, 'sunpetal', 0); sow(g, 0, 1, 'sunpetal', 1); sow(g, 0, 2, 'sunpetal', 2); sow(g, 0, 3, 'sunpetal', 2);
    sow(g, 1, 0, 'starbean', 0); sow(g, 1, 1, 'starbean', 1.5); sow(g, 1, 2, 'starbean', 3); sow(g, 1, 3, 'starbean', 2.2);
    sow(g, 2, 0, 'emberroot', 1); sow(g, 2, 1, 'emberroot', 2.5); sow(g, 2, 2, 'emberroot', 4); sow(g, 2, 3, 'emberroot', 3);
    sow(g, 3, 0, 'frostberry', 0.5); sow(g, 3, 1, 'frostberry', 3); sow(g, 3, 2, 'frostberry', 1.5);
    g.beds[3][3].weed = true;
    sow(g, 4, 0, 'cloudberry', 2); sow(g, 4, 1, 'cloudberry', 4); sow(g, 4, 2, 'cloudberry', 0.8);
    g.beds[4][3].moisture = 8; // thirsty plot
    sow(g, 5, 0, 'moonmelon', 1); sow(g, 5, 1, 'moonmelon', 5); sow(g, 5, 2, 'moonmelon', 3);
    g.selectedSeed = 'starbean';
    g.message = 'Spring Day 3 — Sunpetals ripen fast; water the thirsty bed!';
    g.soldTotal = 42; g.harvestedTotal = 5;
  } else if (shot === 'play') {
    // Summer Day 5, after a rainy night: full beds, can half-empty, big basket.
    g.seasonIndex = 1; g.day = 5; g.weather = 'rainy'; g.coins = 143; g.can = 5; g.tool = 'harvest';
    g.seeds = { sunpetal: 2, starbean: 5, emberroot: 4, cloudberry: 1, moonmelon: 2, frostberry: 0 };
    g.harvest = { emberroot: 4, starbean: 3, sunpetal: 5 };
    sow(g, 0, 0, 'emberroot', 4); sow(g, 0, 1, 'emberroot', 3); sow(g, 0, 2, 'sunpetal', 2); sow(g, 0, 3, 'sunpetal', 1);
    sow(g, 1, 0, 'starbean', 3); sow(g, 1, 1, 'starbean', 2); sow(g, 1, 2, 'emberroot', 4); sow(g, 1, 3, 'cloudberry', 2);
    sow(g, 2, 0, 'moonmelon', 3.5); sow(g, 2, 1, 'moonmelon', 5); sow(g, 2, 2, 'moonmelon', 2); sow(g, 2, 3, 'starbean', 3);
    sow(g, 3, 0, 'emberroot', 4); sow(g, 3, 1, 'emberroot', 1); sow(g, 3, 2, 'sunpetal', 2); sow(g, 3, 3, 'frostberry', 1.5);
    sow(g, 4, 0, 'cloudberry', 4); sow(g, 4, 1, 'cloudberry', 3); sow(g, 4, 2, 'starbean', 3);
    g.beds[4][3].weed = true;
    sow(g, 5, 0, 'moonmelon', 4); sow(g, 5, 1, 'sunpetal', 2); sow(g, 5, 2, 'emberroot', 4); sow(g, 5, 3, 'starbean', 1);
    g.selectedSeed = 'emberroot';
    g.message = 'Summer Day 5 — rain watered every bed overnight. Harvest the gold!';
    g.soldTotal = 128; g.harvestedTotal = 14;
  } else if (shot === 'harvest') {
    // Autumn Day 6: moonmelons ripe, basket overflowing, ready to sell.
    g.seasonIndex = 2; g.day = 6; g.coins = 212; g.can = 12; g.tool = 'harvest';
    g.seeds = { sunpetal: 1, starbean: 2, emberroot: 2, cloudberry: 3, moonmelon: 3, frostberry: 1 };
    g.harvest = { moonmelon: 6, cloudberry: 4, emberroot: 3, starbean: 2 };
    sow(g, 0, 0, 'moonmelon', 5); sow(g, 0, 1, 'moonmelon', 5); sow(g, 0, 2, 'moonmelon', 4); sow(g, 0, 3, 'cloudberry', 4);
    sow(g, 1, 0, 'cloudberry', 4); sow(g, 1, 1, 'moonmelon', 5); sow(g, 1, 2, 'emberroot', 4); sow(g, 1, 3, 'starbean', 3);
    sow(g, 2, 0, 'moonmelon', 5); sow(g, 2, 1, 'cloudberry', 2); sow(g, 2, 2, 'moonmelon', 3); sow(g, 2, 3, 'emberroot', 2);
    sow(g, 3, 0, 'starbean', 3); sow(g, 3, 1, 'cloudberry', 4); sow(g, 3, 2, 'moonmelon', 5); sow(g, 3, 3, 'sunpetal', 2);
    sow(g, 4, 0, 'emberroot', 4); sow(g, 4, 1, 'moonmelon', 5); sow(g, 4, 2, 'cloudberry', 4);
    g.beds[4][3].fertility = 1;
    sow(g, 5, 0, 'moonmelon', 5); sow(g, 5, 1, 'frostberry', 2); sow(g, 5, 2, 'cloudberry', 4); sow(g, 5, 3, 'starbean', 1);
    g.selectedSeed = 'moonmelon';
    g.message = 'Autumn Day 6 — Moonmelons are the star crop: 2× price! Sell the basket!';
    g.soldTotal = 236; g.harvestedTotal = 23;
  } else if (shot === 'end') {
    // Winter Day 7, year-end summary over a snowy garden.
    g.seasonIndex = 3; g.day = 7; g.coins = 318; g.can = 7; g.tool = 'water';
    g.seeds = { sunpetal: 0, starbean: 1, emberroot: 0, cloudberry: 2, moonmelon: 0, frostberry: 4 };
    g.harvest = { frostberry: 5, cloudberry: 2 };
    sow(g, 0, 0, 'frostberry', 3); sow(g, 0, 1, 'frostberry', 2); sow(g, 0, 2, 'frostberry', 3); sow(g, 0, 3, 'cloudberry', 4);
    sow(g, 1, 0, 'cloudberry', 4); sow(g, 1, 1, 'frostberry', 1); sow(g, 1, 2, 'frostberry', 3);
    g.beds[1][3].weed = true;
    sow(g, 2, 0, 'frostberry', 3); sow(g, 2, 1, 'cloudberry', 2); sow(g, 2, 2, 'frostberry', 0.5);
    sow(g, 3, 0, 'cloudberry', 4); sow(g, 3, 1, 'frostberry', 3); sow(g, 3, 2, 'frostberry', 2); sow(g, 3, 3, 'cloudberry', 1);
    sow(g, 4, 0, 'frostberry', 3); sow(g, 4, 1, 'frostberry', 2);
    sow(g, 5, 0, 'cloudberry', 4); sow(g, 5, 1, 'frostberry', 3); sow(g, 5, 2, 'cloudberry', 3); sow(g, 5, 3, 'frostberry', 1);
    g.selectedSeed = 'frostberry';
    g.soldTotal = 341; g.harvestedTotal = 31;
    g.stats = { planted: 34, watered: 58, harvested: 31, weedsPulled: 6, composted: 4 };
    g.over = true;
    g.rating = { stars: 3, label: 'Master Gardener! 659 coins — the hollow blooms.' };
    g.message = 'Year complete! Master Gardener! 659 coins — the hollow blooms.';
  }
  return g;
}
