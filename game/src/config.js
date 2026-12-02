// Sunglow Hollow — tuning, crops, seasons and palette.
// One clear job: every number the game balances on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// A season lasts 7 days; a full year is 4 seasons (28 days). The goal is to
// finish the year with as many coins as possible; the season's star crop
// pays double, so what to plant is a real choice every week.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', star: 'sunpetal' },
  { id: 'summer', name: 'Summer', color: '#f2b234', sky: '#ffe9a8', star: 'emberroot' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#ffd9b0', star: 'moonmelon' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', sky: '#d6e9f7', star: 'frostberry' },
];

// Crops: days = full-grown in that many watered days. A crop only grows on a
// day its soil is moist, so watering (and rain) is the clock you control.
// sell = base coins per harvest; in-season crops sell for 2x.
export const CROPS = {
  sunpetal:  { name: 'Sunpetal',  days: 2, seedCost: 4,  sell: 9,  seasons: ['spring', 'summer'], color: '#ffd23e', petal: '#ff9f1c', leaf: '#3f9e4d' },
  starbean:  { name: 'Starbean',  days: 3, seedCost: 6,  sell: 15, seasons: ['spring', 'summer', 'autumn'], color: '#9be15d', petal: '#57b25e', leaf: '#2f7d3a' },
  emberroot: { name: 'Ember Root', days: 4, seedCost: 9, sell: 24, seasons: ['summer', 'autumn'], color: '#ff6b35', petal: '#c1440e', leaf: '#e07b39' },
  cloudberry:{ name: 'Cloudberry', days: 4, seedCost: 10, sell: 26, seasons: ['autumn', 'winter'], color: '#b388eb', petal: '#7e57c2', leaf: '#5e8c61' },
  moonmelon: { name: 'Moonmelon', days: 5, seedCost: 14, sell: 40, seasons: ['autumn'], color: '#7fd8a4', petal: '#2e8b57', leaf: '#3f9e4d' },
  frostberry:{ name: 'Frostberry', days: 3, seedCost: 8, sell: 20, seasons: ['winter', 'spring'], color: '#a8d8ff', petal: '#5b8dd9', leaf: '#7fb2d9' },
};
export const CROP_ORDER = ['sunpetal', 'starbean', 'emberroot', 'cloudberry', 'moonmelon', 'frostberry'];

// Garden geometry: 6 beds x 4 plots.
export const BEDS = 6;
export const PLOTS_PER_BED = 4;
export const PLOT_W = 96;
export const PLOT_H = 78;
export const PLOT_GAP_X = 14;
export const PLOT_GAP_Y = 12;
export const BED_GAP_Y = 26;
export const GARDEN_X = 36;
export const GARDEN_Y = 128;

export const CAN_CAPACITY = 12;      // watering-can units; one water = 1 unit
export const WATER_PER_CLICK = 34;    // moisture added per watering
export const MOISTURE_DECAY = 22;     // moisture lost overnight
export const RAIN_MOISTURE = 45;      // rain adds this to every plot
export const COMPOST_COST = 5;        // coins to restore one plot's soil
export const WEED_CHANCE = 0.10;      // per empty plot, per night
export const START_COINS = 40;
export const START_SEEDS = { sunpetal: 4, starbean: 3, emberroot: 2, cloudberry: 0, moonmelon: 0, frostberry: 0 };
export const GOAL_COINS = 400;        // year-end target for the top rating

export const WEATHERS = ['sunny', 'sunny', 'sunny', 'cloudy', 'rainy'];

export const PALETTE = {
  soilDry: '#8a6a4a', soilWet: '#6b4e33', soilRich: '#5d4128',
  bedWood: '#a9805a', bedWoodDark: '#8a6a45',
  grass: '#79b264', grassDark: '#5f9a4e',
  panel: '#fff8e7', panelEdge: '#d9c39a',
  ink: '#3a2c1c', inkSoft: '#6d5a41',
  gold: '#f2b234', red: '#d94f3d', blue: '#4a90d9',
};
