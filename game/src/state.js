// Sunglow Hollow — game state and the day-cycle rules.
// One clear job: what the garden IS, and what happens overnight.

import {
  BEDS, PLOTS_PER_BED, CAN_CAPACITY, WATER_PER_CLICK, MOISTURE_DECAY,
  RAIN_MOISTURE, COMPOST_COST, WEED_CHANCE, START_COINS, START_SEEDS,
  DAYS_PER_SEASON, SEASONS, CROPS, WEATHERS, GOAL_COINS,
} from './config.js';
import { makeRng, pick } from './rng.js';

export function newPlot() {
  return { crop: null, growth: 0, moisture: 30, fertility: 3, weed: false, ready: false, justGrew: 0 };
}

export function newGame(seed = 20261201) {
  const rng = makeRng(seed);
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(newPlot());
    beds.push(plots);
  }
  return {
    seed,
    rng,
    day: 1,                 // day within the season (1..7)
    seasonIndex: 0,         // 0 spring .. 3 winter
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},            // cropId -> count in the basket
    soldTotal: 0,           // coins earned from selling, all year
    harvestedTotal: 0,      // crops picked, all year
    can: CAN_CAPACITY,
    canCapacity: CAN_CAPACITY,
    beds,
    weather: 'sunny',
    tomorrowWeather: pick(rng, WEATHERS),
    tool: 'water',          // plant | water | harvest | tend
    selectedSeed: 'sunpetal',
    message: 'Welcome to Sunglow Hollow! Plant seeds, water them, harvest at dusk.',
    messageKind: 'info',
    log: [],
    over: false,
    rating: null,
    daySummary: null,       // overnight report shown after End Day
    stats: { planted: 0, watered: 0, harvested: 0, weedsPulled: 0, composted: 0 },
  };
}

export function seasonOf(g) { return SEASONS[Math.min(g.seasonIndex, SEASONS.length - 1)]; }
export function dayNumber(g) { return g.seasonIndex * DAYS_PER_SEASON + g.day; }
export function isInSeason(cropId, g) {
  return CROPS[cropId].seasons.includes(seasonOf(g).id);
}
export function sellPrice(cropId, g) {
  const base = CROPS[cropId].sell;
  return isInSeason(cropId, g) ? base * 2 : base;
}
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const days = CROPS[plot.crop].days;
  const frac = Math.min(1, plot.growth / days);
  if (frac >= 1) return 4;          // ready
  if (frac >= 0.66) return 3;
  if (frac >= 0.33) return 2;
  if (frac > 0) return 1;
  return 0;                          // just sown
}

export function say(g, text, kind = 'info') {
  g.message = text;
  g.messageKind = kind;
  g.log.unshift(`Day ${dayNumber(g)} · ${text}`);
  if (g.log.length > 6) g.log.pop();
}

// ---- player actions (each answers at once, with a sound hook via return) ----
export function plantSeed(g, bed, plot) {
  const p = g.beds[bed][plot];
  const id = g.selectedSeed;
  if (g.over) return null;
  if (p.crop) { say(g, 'Something already grows here.', 'warn'); return null; }
  if (p.weed) { say(g, 'Pull the weed first!', 'warn'); return null; }
  if ((g.seeds[id] || 0) <= 0) { say(g, `No ${CROPS[id].name} seeds left — buy more in the shop.`, 'warn'); return null; }
  g.seeds[id]--;
  p.crop = id; p.growth = 0; p.ready = false; p.justGrew = 0;
  g.stats.planted++;
  say(g, `Planted ${CROPS[id].name}. It needs ${CROPS[id].days} watered days to ripen.`, 'good');
  return 'plant';
}

export function waterPlot(g, bed, plot) {
  const p = g.beds[bed][plot];
  if (g.over) return null;
  if (!p.crop) { say(g, 'Nothing planted here to water.', 'warn'); return null; }
  if (p.ready) { say(g, 'Already ripe — harvest it!', 'warn'); return null; }
  if (g.can <= 0) { say(g, 'The can is empty! Click the pond to refill.', 'warn'); return null; }
  if (p.moisture >= 100) { say(g, 'This soil is soaked already.', 'warn'); return null; }
  g.can--;
  p.moisture = Math.min(100, p.moisture + WATER_PER_CLICK);
  g.stats.watered++;
  say(g, `Watered the ${CROPS[p.crop].name} (${Math.round(p.moisture)}% moist).`, 'good');
  return 'water';
}

export function harvestPlot(g, bed, plot) {
  const p = g.beds[bed][plot];
  if (g.over) return null;
  if (!p.crop || !p.ready) { say(g, 'Nothing ripe here yet.', 'warn'); return null; }
  const id = p.crop;
  g.harvest[id] = (g.harvest[id] || 0) + 1;
  g.harvestedTotal++;
  g.stats.harvested++;
  const price = sellPrice(id, g);
  p.crop = null; p.growth = 0; p.ready = false;
  p.fertility = Math.max(0, p.fertility - 1);   // harvest tires the soil
  say(g, `Harvested ${CROPS[id].name}! Worth ${price} coins in the basket.`, 'good');
  return 'harvest';
}

export function tendPlot(g, bed, plot) {
  const p = g.beds[bed][plot];
  if (g.over) return null;
  if (p.weed) {
    p.weed = false;
    g.stats.weedsPulled++;
    say(g, 'Weed pulled. The bed breathes again.', 'good');
    return 'weed';
  }
  if (p.fertility >= 3) { say(g, 'This soil is already rich.', 'warn'); return null; }
  if (g.coins < COMPOST_COST) { say(g, `Compost costs ${COMPOST_COST} coins — not enough.`, 'warn'); return null; }
  g.coins -= COMPOST_COST;
  p.fertility = 3;
  g.stats.composted++;
  say(g, 'Compost worked in — soil rich again.', 'good');
  return 'compost';
}

export function refillCan(g) {
  if (g.over) return null;
  if (g.can >= g.canCapacity) { say(g, 'The can is already full.', 'warn'); return null; }
  g.can = g.canCapacity;
  say(g, 'Can refilled at the pond. Splash!', 'good');
  return 'refill';
}

export function buySeeds(g, cropId, n = 1) {
  const cost = CROPS[cropId].seedCost * n;
  if (g.over) return null;
  if (g.coins < cost) { say(g, `Need ${cost} coins for ${n}× ${CROPS[cropId].name} seed.`, 'warn'); return null; }
  g.coins -= cost;
  g.seeds[cropId] = (g.seeds[cropId] || 0) + n;
  say(g, `Bought ${n}× ${CROPS[cropId].name} seed for ${cost} coins.`, 'good');
  return 'buy';
}

export function sellHarvest(g) {
  if (g.over) return null;
  let total = 0, count = 0;
  for (const id of Object.keys(g.harvest)) {
    const n = g.harvest[id];
    if (n > 0) { total += sellPrice(id, g) * n; count += n; }
  }
  if (count === 0) { say(g, 'Basket is empty — harvest something first.', 'warn'); return null; }
  g.harvest = {};
  g.coins += total;
  g.soldTotal += total;
  say(g, `Sold ${count} crops for ${total} coins!`, 'good');
  return 'sell';
}

// ---- the day ends: growth, weather, weeds, season rollover ----
export function endDay(g) {
  if (g.over) return null;
  let grew = 0, ripened = 0, dried = 0;
  for (const bed of g.beds) {
    for (const p of bed) {
      p.justGrew = 0;
      if (p.crop && !p.ready) {
        if (p.moisture > 0) {
          // Rich soil grows a little faster; dry soil stalls.
          const gain = p.fertility >= 3 ? 1.25 : 1;
          p.growth += gain;
          p.justGrew = gain;
          grew++;
          if (p.growth >= CROPS[p.crop].days) { p.ready = true; p.growth = CROPS[p.crop].days; ripened++; }
        } else dried++;
      }
      p.moisture = Math.max(0, p.moisture - MOISTURE_DECAY);
      if (!p.crop && g.rng() < WEED_CHANCE && !p.weed) p.weed = true;
    }
  }
  g.weather = g.tomorrowWeather;
  g.tomorrowWeather = pick(g.rng, WEATHERS);
  if (g.weather === 'rainy') {
    for (const bed of g.beds) for (const p of bed) p.moisture = Math.min(100, p.moisture + RAIN_MOISTURE);
  }
  const summary = { grew, ripened, dried, weather: g.weather };
  g.daySummary = summary;
  g.day++;
  if (g.day > DAYS_PER_SEASON) {
    g.day = 1;
    g.seasonIndex++;
    if (g.seasonIndex >= SEASONS.length) {
      g.over = true;
      g.rating = rateYear(g);
      g.daySummary = { ...summary, yearEnd: true };
      say(g, `Year complete! ${g.rating.label}`, 'good');
      return 'yearend';
    }
    say(g, `${seasonOf(g).name} arrives — ${CROPS[seasonOf(g).star].name} is the star crop now (2× price)!`, 'good');
  } else {
    say(g, g.weather === 'rainy'
      ? `Rain overnight — every bed is watered. ${grew} crops grew, ${ripened} ripened.`
      : `${grew} crops grew overnight, ${ripened} ripened. ${dried} thirsty plot${dried === 1 ? '' : 's'} stalled.`, 'info');
  }
  return 'day';
}

function rateYear(g) {
  const coins = g.coins + g.soldTotal;
  if (coins >= GOAL_COINS) return { stars: 3, label: `Master Gardener! ${coins} coins — the hollow blooms.` };
  if (coins >= GOAL_COINS * 0.6) return { stars: 2, label: `Fine harvest — ${coins} coins. A little more planning and the hollow would sing.` };
  if (coins >= GOAL_COINS * 0.3) return { stars: 1, label: `A modest year — ${coins} coins. Try the star crop next season!` };
  return { stars: 0, label: `A lean year — ${coins} coins. Water daily and plant what the season loves.` };
}
