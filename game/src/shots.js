// Verdant Rows — deterministic scenes for the ?shot= query parameter, used to take the four
// cover screenshots (start, grow, harvest, end) as real renders of the running game, never a
// separate mock-up. Each scene builds a world with createWorld and then overrides exactly the
// fields the scene needs, so every other system (tiles, crops, HUD) draws through its normal code.

import { CROP_ORDER } from './config.js';
import { createWorld, tileCenter } from './world.js';

function plantDemoBed(world, baseC, baseR) {
  // A 4x4 demonstration bed: one row per crop, one column per growth stage (0-3), so every crop
  // and every stage is visible side by side.
  CROP_ORDER.forEach((cropId, rowIdx) => {
    for (let stage = 0; stage < 4; stage++) {
      const c = baseC + stage;
      const r = baseR + rowIdx;
      const tile = world.grid[r]?.[c];
      if (!tile) continue;
      tile.type = 'planted';
      tile.crop = cropId;
      tile.stage = stage;
      tile.watered = stage < 3;
    }
  });
}

export function buildShotWorld(name, seedText) {
  const world = createWorld(seedText ?? 'shot-1');

  if (name === 'start') {
    world.title = true;
    world.day = 1;
    world.tool = 'hoe';
    return world;
  }

  if (name === 'grow') {
    world.title = false;
    world.day = 6;
    world.rainy = false;
    world.tool = 'can';
    world.coins = 38;
    world.canWater = 3;
    world.seeds = { carrot: 3, tomato: 2, pumpkin: 2, sunflower: 3 };
    world.harvest = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 1 };
    plantDemoBed(world, 4, 4);
    const spot = tileCenter(2, 5);
    world.player.x = spot.x;
    world.player.y = spot.y;
    world.player.facing = 'right';
    world.player.moving = false;
    world.message = '';
    return world;
  }

  if (name === 'harvest') {
    world.title = false;
    world.day = 9;
    world.rainy = false;
    world.tool = 'basket';
    world.coins = 182;
    world.canWater = 5;
    world.seeds = { carrot: 1, tomato: 1, pumpkin: 0, sunflower: 1 };
    world.harvest = { carrot: 6, tomato: 5, pumpkin: 3, sunflower: 4 };
    CROP_ORDER.forEach((cropId, rowIdx) => {
      for (let stage = 0; stage < 4; stage++) {
        const c = 4 + stage;
        const r = 4 + rowIdx;
        const tile = world.grid[r]?.[c];
        if (!tile) continue;
        tile.type = 'planted';
        tile.crop = cropId;
        // Mostly ripe, with one bed per crop left mid-growth for contrast.
        tile.stage = stage === 1 ? 2 : 3;
        tile.watered = false;
      }
    });
    const spot = tileCenter(8, 4);
    world.player.x = spot.x;
    world.player.y = spot.y;
    world.player.facing = 'down';
    world.player.moving = false;
    world.message = '';
    return world;
  }

  if (name === 'end') {
    world.title = false;
    world.day = 11;
    world.seasonOver = true;
    world.coins = 231;
    world.harvest = { carrot: 7, tomato: 6, pumpkin: 4, sunflower: 5 };
    world.tool = 'basket';
    return world;
  }

  return world;
}

export function shotTotals(world) {
  const totalHarvested = CROP_ORDER.reduce((sum, id) => sum + world.harvest[id], 0);
  return { days: Math.min(world.day, 10), coins: world.coins, totalHarvested, harvest: { ...world.harvest } };
}
