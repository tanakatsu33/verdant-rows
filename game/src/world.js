// Verdant Rows — the garden's state and the rules that change it. No rendering here: render.js
// reads this state to draw, input.js turns keys into calls here.

import { CAN_CAPACITY, COLS, CROPS, CROP_ORDER, DIR_OFFSET, NUM_DAYS, ORIGIN_X, ORIGIN_Y, PLAYER_HALF, RAIN_CHANCE, ROWS, TILE, WEED_SPAWN_CHANCE } from './config.js';
import { mulberry32, seedFromString } from './rng.js';

// Tile types: 'wall' (fence, solid), 'grass' (untilled), 'weed' (untilled + overgrown), 'soil'
// (tilled, empty), 'planted' (soil carrying a crop), 'cottage' (solid building), 'door' (the
// cottage's sleep spot), 'well' (the watering can's refill trough).

const COTTAGE = { c0: 7, c1: 10, r0: 1, r1: 2 };
const DOOR = { c: 8, r: 2 };
const WELL = { c: 2, r: 1 };

function emptyInventory(fn) {
  const o = {};
  for (const id of CROP_ORDER) o[id] = fn(id);
  return o;
}

export function createWorld(seedText) {
  const seed = seedFromString(String(seedText ?? 'verdant-rows'));
  const rng = mulberry32(seed);

  const grid = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      let tile;
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) tile = { type: 'wall' };
      else if (c === WELL.c && r === WELL.r) tile = { type: 'well' };
      else if (r >= COTTAGE.r0 && r <= COTTAGE.r1 && c >= COTTAGE.c0 && c <= COTTAGE.c1) {
        tile = c === DOOR.c && r === DOOR.r ? { type: 'door' } : { type: 'cottage' };
      } else tile = { type: 'grass' };
      row.push(tile);
    }
    grid.push(row);
  }

  // A handful of starting weeds, so the garden is not a blank canvas on day one.
  for (let i = 0; i < 9; i++) {
    const c = 1 + Math.floor(rng() * (COLS - 2));
    const r = 1 + Math.floor(rng() * (ROWS - 2));
    const t = grid[r]?.[c];
    if (t && t.type === 'grass') t.type = 'weed';
  }

  const spawn = tileCenter(DOOR.c, DOOR.r + 1);

  return {
    seed,
    rng,
    cols: COLS,
    rows: ROWS,
    grid,
    well: WELL,
    door: DOOR,
    player: { x: spawn.x, y: spawn.y, facing: 'down', moving: false },
    tool: 'hoe',
    canWater: CAN_CAPACITY,
    seeds: emptyInventory((id) => CROPS[id].startSeeds),
    harvest: emptyInventory(() => 0),
    coins: 0,
    day: 1,
    rainy: rng() < RAIN_CHANCE,
    title: true,
    seasonOver: false,
    message: '',
    messageTimer: 0,
    time: 0,
  };
}

export function tileCenter(c, r) {
  return { x: ORIGIN_X + c * TILE + TILE / 2, y: ORIGIN_Y + r * TILE + TILE / 2 };
}

export function pixelToTile(x, y) {
  return { c: Math.floor((x - ORIGIN_X) / TILE), r: Math.floor((y - ORIGIN_Y) / TILE) };
}

export function tileAt(world, c, r) {
  if (r < 0 || r >= world.rows || c < 0 || c >= world.cols) return null;
  return world.grid[r][c];
}

function isSolid(tile) {
  if (!tile) return true;
  return tile.type === 'wall' || tile.type === 'cottage' || tile.type === 'well';
}

/** Whether the pixel point (x, y) is free of solid tiles, checked at its four corners. */
function pointFree(world, x, y) {
  const half = PLAYER_HALF;
  const corners = [
    [x - half, y - half],
    [x + half, y - half],
    [x - half, y + half],
    [x + half, y + half],
  ];
  for (const [px, py] of corners) {
    const { c, r } = pixelToTile(px, py);
    if (isSolid(tileAt(world, c, r))) return false;
  }
  return true;
}

export function movePlayer(world, dx, dy, dt, speed) {
  const p = world.player;
  if (dx !== 0 && dy !== 0) {
    // Normalise diagonal movement so it is no faster than a cardinal direction.
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }
  const stepX = dx * speed * dt;
  const stepY = dy * speed * dt;
  if (stepX !== 0) {
    const nx = p.x + stepX;
    if (pointFree(world, nx, p.y)) p.x = nx;
  }
  if (stepY !== 0) {
    const ny = p.y + stepY;
    if (pointFree(world, p.x, ny)) p.y = ny;
  }
  if (Math.abs(dx) > Math.abs(dy)) p.facing = dx > 0 ? 'right' : dx < 0 ? 'left' : p.facing;
  else if (dy !== 0) p.facing = dy > 0 ? 'down' : 'up';
  p.moving = dx !== 0 || dy !== 0;
}

export function playerTile(world) {
  return pixelToTile(world.player.x, world.player.y);
}

export function facedTileCoords(world) {
  const { c, r } = playerTile(world);
  const off = DIR_OFFSET[world.player.facing];
  return { c: c + off.dx, r: r + off.dy };
}

/** Refills the can when the gardener is beside the well trough. */
export function updateWellProximity(world) {
  const { c, r } = playerTile(world);
  const dc = Math.abs(c - world.well.c);
  const dr = Math.abs(r - world.well.r);
  if (dc <= 1 && dr <= 1 && world.canWater < CAN_CAPACITY) world.canWater = CAN_CAPACITY;
}

function setMessage(world, text) {
  world.message = text;
  world.messageTimer = 2.4;
}

export function onDoorTile(world) {
  const { c, r } = playerTile(world);
  return c === world.door.c && r === world.door.r;
}

/** The player's current action: either "use the selected tool on the faced tile" or, standing on
 * the cottage door, ending the day. Returns a short status string shown in the HUD. */
export function performAction(world) {
  if (world.seasonOver) return;
  if (onDoorTile(world)) {
    advanceDay(world);
    return;
  }
  const { c, r } = facedTileCoords(world);
  const tile = tileAt(world, c, r);
  if (!tile) return setMessage(world, 'Nothing there.');

  const tool = world.tool;
  if (tool === 'hoe') {
    if (tile.type === 'grass') {
      tile.type = 'soil';
      setMessage(world, 'Tilled the soil.');
    } else if (tile.type === 'weed') {
      tile.type = 'soil';
      setMessage(world, 'Cleared the weeds.');
    } else if (tile.type === 'soil') {
      setMessage(world, 'Already tilled.');
    } else {
      setMessage(world, "Can't till that.");
    }
    return;
  }

  if (tool === 'can') {
    if (tile.type !== 'planted') return setMessage(world, 'Nothing to water there.');
    if (tile.watered) return setMessage(world, 'Already watered.');
    if (world.canWater <= 0) return setMessage(world, 'Can is empty — visit the well.');
    tile.watered = true;
    world.canWater -= 1;
    setMessage(world, 'Watered the bed.');
    return;
  }

  if (tool === 'basket') {
    if (tile.type !== 'planted') return setMessage(world, 'Nothing ripe there.');
    if (tile.stage < 3) return setMessage(world, 'Not ripe yet.');
    const cropLabel = CROPS[tile.crop].label;
    world.harvest[tile.crop] += 1;
    world.coins += CROPS[tile.crop].sell;
    tile.type = 'soil';
    delete tile.crop;
    delete tile.stage;
    delete tile.watered;
    setMessage(world, `Harvested a ${cropLabel}!`);
    return;
  }

  if (tool.startsWith('seed_')) {
    const cropId = tool.slice('seed_'.length);
    if (tile.type !== 'soil') return setMessage(world, 'Needs tilled soil.');
    if (world.seeds[cropId] <= 0) return setMessage(world, 'No seeds left.');
    world.seeds[cropId] -= 1;
    tile.type = 'planted';
    tile.crop = cropId;
    tile.stage = 0;
    tile.watered = false;
    setMessage(world, `Planted ${CROPS[cropId].label.toLowerCase()} seeds.`);
    return;
  }
}

export function advanceDay(world) {
  // Grow whatever was watered (by hand or by rain) today.
  for (let r = 0; r < world.rows; r++) {
    for (let c = 0; c < world.cols; c++) {
      const tile = world.grid[r][c];
      if (tile.type === 'planted' && tile.watered && tile.stage < 3) tile.stage += 1;
      if (tile.type === 'planted') tile.watered = false;
    }
  }
  // Weeds creep onto a few empty grass tiles overnight.
  for (let r = 0; r < world.rows; r++) {
    for (let c = 0; c < world.cols; c++) {
      const tile = world.grid[r][c];
      if (tile.type === 'grass' && world.rng() < WEED_SPAWN_CHANCE) tile.type = 'weed';
    }
  }

  world.day += 1;
  if (world.day > NUM_DAYS) {
    world.seasonOver = true;
    return;
  }

  world.rainy = world.rng() < RAIN_CHANCE;
  if (world.rainy) {
    for (let r = 0; r < world.rows; r++) {
      for (let c = 0; c < world.cols; c++) {
        const tile = world.grid[r][c];
        if (tile.type === 'planted') tile.watered = true;
      }
    }
    setMessage(world, 'Rain is watering the whole garden.');
  } else {
    setMessage(world, 'A new day begins.');
  }
  world.canWater = CAN_CAPACITY;
  const spawn = tileCenter(world.door.c, world.door.r + 1);
  world.player.x = spawn.x;
  world.player.y = spawn.y;
  world.player.facing = 'down';
}

export function seasonTotals(world) {
  const totalHarvested = CROP_ORDER.reduce((sum, id) => sum + world.harvest[id], 0);
  return { days: Math.min(world.day, NUM_DAYS), coins: world.coins, totalHarvested, harvest: { ...world.harvest } };
}

export function selectTool(world, toolId) {
  world.tool = toolId;
}
