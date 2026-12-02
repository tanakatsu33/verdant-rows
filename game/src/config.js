// Verdant Rows — shared constants and crop/tool definitions.
// Tile grid and canvas geometry are fixed (no camera scroll): the whole walled garden is always
// visible, which keeps every HUD panel and the gardener in frame for both play and screenshots.

export const TILE = 48;
export const COLS = 18;
export const ROWS = 11;

export const CANVAS_W = 1024;
export const CANVAS_H = 640;

// The calendar strip reserves the top band; the garden grid is centred below it.
export const TOP_BAND = 72;
export const ORIGIN_X = Math.floor((CANVAS_W - COLS * TILE) / 2);
export const ORIGIN_Y = TOP_BAND;

export const NUM_DAYS = 10;
export const SEASON_NAME = 'Spring';

export const CAN_CAPACITY = 6;
export const PLAYER_SPEED = 170; // pixels per second
export const PLAYER_HALF = 14; // collision half-width in pixels

export const WEED_SPAWN_CHANCE = 0.1; // per empty grass tile, per day
export const RAIN_CHANCE = 0.32;

export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

export const CROPS = {
  carrot: { id: 'carrot', label: 'Carrot', leaf: '#3f9142', stem: '#2f6f34', head: '#e8792a', accent: '#f7b26a', sell: 6, startSeeds: 6 },
  tomato: { id: 'tomato', label: 'Tomato', leaf: '#3c7d3f', stem: '#2b5c2e', head: '#c62f2f', accent: '#f0a3a3', sell: 10, startSeeds: 5 },
  pumpkin: { id: 'pumpkin', label: 'Pumpkin', leaf: '#2f7a3c', stem: '#245c2d', head: '#d9821b', accent: '#f4b860', sell: 14, startSeeds: 4 },
  sunflower: { id: 'sunflower', label: 'Sunflower', leaf: '#3f8a44', stem: '#2d6530', head: '#f0c419', accent: '#7a4a21', sell: 9, startSeeds: 5 },
};

// Keyboard tool hotbar, left to right, numbers 1-7.
export const TOOLS = [
  { id: 'hoe', key: '1', label: 'Hoe' },
  { id: 'can', key: '2', label: 'Watering Can' },
  { id: 'basket', key: '3', label: 'Basket' },
  { id: 'seed_carrot', key: '4', label: 'Carrot Seeds', crop: 'carrot' },
  { id: 'seed_tomato', key: '5', label: 'Tomato Seeds', crop: 'tomato' },
  { id: 'seed_pumpkin', key: '6', label: 'Pumpkin Seeds', crop: 'pumpkin' },
  { id: 'seed_sunflower', key: '7', label: 'Sunflower Seeds', crop: 'sunflower' },
];

export const DIR_OFFSET = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};
