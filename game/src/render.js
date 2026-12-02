// Verdant Rows — all drawing. Every visual is a vector shape drawn with the 2D canvas API: no
// images, no external library, nothing fetched over the network.

import { CANVAS_H, CANVAS_W, CAN_CAPACITY, COLS, CROPS, CROP_ORDER, NUM_DAYS, ORIGIN_X, ORIGIN_Y, ROWS, SEASON_NAME, TILE, TOOLS } from './config.js';
import { onDoorTile, playerTile } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileHash(c, r) {
  const n = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// ---------------------------------------------------------------- tiles

function drawGrass(ctx, tx, ty, c, r) {
  const h = tileHash(c, r);
  const shade = 0.9 + h * 0.18;
  ctx.fillStyle = `rgb(${Math.round(70 * shade)}, ${Math.round(150 * shade)}, ${Math.round(68 * shade)})`;
  ctx.fillRect(tx, ty, TILE, TILE);
  ctx.fillStyle = 'rgba(40, 110, 45, 0.5)';
  for (let i = 0; i < 4; i++) {
    const seed = tileHash(c * 3 + i, r * 7 + i);
    const bx = tx + 6 + seed * (TILE - 12);
    const by = ty + 6 + tileHash(c * 11 + i, r * 5 + i) * (TILE - 12);
    ctx.fillRect(bx, by, 2, 6);
  }
}

function drawSoil(ctx, tx, ty) {
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(tx, ty, TILE, TILE);
  ctx.strokeStyle = 'rgba(60, 36, 20, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const y = ty + (TILE / 4) * i;
    ctx.beginPath();
    ctx.moveTo(tx + 4, y);
    ctx.lineTo(tx + TILE - 4, y);
    ctx.stroke();
  }
}

function drawWeed(ctx, tx, ty, c, r) {
  drawGrass(ctx, tx, ty, c, r);
  ctx.strokeStyle = '#1f5a28';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const seed = tileHash(c * 13 + i, r * 17 + i);
    const bx = tx + 8 + seed * (TILE - 16);
    const by = ty + TILE - 8 - tileHash(c * 19 + i, r * 23 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 4, by - 14 - seed * 6);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 5, by - 12 - seed * 4);
    ctx.stroke();
  }
}

function drawWall(ctx, tx, ty, c, r) {
  ctx.fillStyle = '#6b5438';
  ctx.fillRect(tx, ty, TILE, TILE);
  ctx.fillStyle = '#8a7152';
  ctx.fillRect(tx + 6, ty + 4, TILE - 12, TILE - 8);
  ctx.strokeStyle = '#4b3a26';
  ctx.lineWidth = 2;
  ctx.strokeRect(tx + 6, ty + 4, TILE - 12, TILE - 8);
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(tx + 6 + (i * (TILE - 12)) / 3, ty + 4);
    ctx.lineTo(tx + 6 + (i * (TILE - 12)) / 3, ty + TILE - 4);
    ctx.stroke();
  }
}

function drawWell(ctx, tx, ty) {
  ctx.fillStyle = '#5fa845';
  ctx.fillRect(tx, ty, TILE, TILE);
  const cx = tx + TILE / 2;
  const cy = ty + TILE / 2;
  ctx.fillStyle = '#9a9a9a';
  ctx.beginPath();
  ctx.arc(cx, cy, TILE / 2 - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6fb0';
  ctx.beginPath();
  ctx.arc(cx, cy, TILE / 2 - 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e4e80';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE / 2 - 10, 0.2, 2.4);
  ctx.stroke();
}

function drawCottage(ctx, tx, ty, isTop) {
  ctx.fillStyle = '#9c7a52';
  ctx.fillRect(tx, ty, TILE, TILE);
  ctx.strokeStyle = '#5c4328';
  ctx.lineWidth = 1;
  ctx.strokeRect(tx, ty, TILE, TILE);
  if (isTop) {
    ctx.fillStyle = '#7a3f33';
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty + 6);
    ctx.lineTo(tx + TILE / 2, ty - 16);
    ctx.lineTo(tx + TILE + 4, ty + 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDoor(ctx, tx, ty, highlighted) {
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(tx + 6, ty, TILE - 12, TILE);
  ctx.fillStyle = '#4a2c18';
  ctx.beginPath();
  ctx.arc(tx + TILE - 14, ty + TILE / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  if (highlighted) {
    ctx.strokeStyle = 'rgba(255, 230, 120, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(tx + 3, ty + 1, TILE - 6, TILE - 2);
  }
}

// ---------------------------------------------------------------- crops

/** Draws one crop at growth `stage` (0-3), centred at (cx, cyBase) where cyBase is the soil line. */
export function drawCrop(ctx, cropId, stage, cx, cyBase, scale = 1) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cyBase);
  ctx.scale(scale, scale);
  const h = [8, 16, 24, 32][stage];

  if (cropId === 'carrot') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    const blades = [0, 2, 3, 5][stage];
    for (let i = 0; i < Math.max(blades, 2); i++) {
      const spread = (i - (blades - 1) / 2) * 4;
      ctx.beginPath();
      ctx.moveTo(spread * 0.4, 0);
      ctx.quadraticCurveTo(spread, -h * 0.6, spread * 1.3, -h);
      ctx.stroke();
    }
    if (stage >= 2) {
      ctx.fillStyle = crop.head;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, stage === 3 ? 12 : 7);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cropId === 'tomato') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -h);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    const leaves = [1, 2, 3, 4][stage];
    for (let i = 0; i < leaves; i++) {
      const ly = -4 - i * (h / leaves);
      const side = i % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(side * 7, ly, 7, 4, side * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 2) {
      const count = stage === 3 ? 3 : 1;
      ctx.fillStyle = stage === 3 ? crop.head : '#7bbf5e';
      for (let i = 0; i < count; i++) {
        const fx = (i - (count - 1) / 2) * 9;
        ctx.beginPath();
        ctx.arc(fx, -h * 0.6, stage === 3 ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (cropId === 'pumpkin') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -h * 0.5, -6, -h);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    const leafSize = 6 + stage * 3;
    ctx.beginPath();
    ctx.ellipse(-4, -h * 0.7, leafSize, leafSize * 0.7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      const r = stage === 3 ? 16 : 8;
      ctx.fillStyle = crop.head;
      ctx.beginPath();
      ctx.ellipse(6, -r * 0.7, r, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(6 + i * r * 0.5, -r * 1.4);
        ctx.lineTo(6 + i * r * 0.5, 0);
        ctx.stroke();
      }
      ctx.fillStyle = crop.stem;
      ctx.fillRect(4, -r * 1.5, 4, 5);
    }
  } else if (cropId === 'sunflower') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -h);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-6, -h * 0.5, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -h * 0.75, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    if (stage >= 2) {
      const r = stage === 3 ? 13 : 6;
      if (stage === 3) {
        ctx.fillStyle = crop.head;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * r, -h - Math.sin(a) * r, 5, 2.4, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = stage === 3 ? crop.accent : '#6fae46';
      ctx.beginPath();
      ctx.arc(0, -h, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (stage === 3) {
    ctx.strokeStyle = 'rgba(255, 255, 200, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, h * 0.75, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- player

export function drawPlayer(ctx, world) {
  const p = world.player;
  const bob = p.moving ? Math.sin(world.time * 12) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob);

  const faceDx = { up: 0, down: 0, left: -1, right: 1 }[p.facing];

  // Tool, drawn behind or beside the body depending on facing so it reads as "in hand".
  drawHeldTool(ctx, world.tool, faceDx);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(-8, 6, 6, 10);
  ctx.fillRect(2, 6, 6, 10);

  // Body
  ctx.fillStyle = '#3f6fb5';
  roundRect(ctx, -11, -10, 22, 20, 6);
  ctx.fill();

  // Head
  ctx.fillStyle = '#f0c27a';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();

  // Hat
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -21, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -24, 6, Math.PI, Math.PI * 2);
  ctx.fill();

  // Facing indicator (simple eyes)
  ctx.fillStyle = '#3a2a1a';
  if (p.facing === 'left') ctx.fillRect(-6, -17, 2, 2);
  else if (p.facing === 'right') ctx.fillRect(4, -17, 2, 2);
  else {
    ctx.fillRect(-4, -17, 2, 2);
    ctx.fillRect(2, -17, 2, 2);
  }

  ctx.restore();
}

function drawHeldTool(ctx, tool, faceDx) {
  const hx = (faceDx || 1) * 13;
  ctx.save();
  ctx.translate(hx, -2);
  if (tool === 'can') {
    ctx.fillStyle = '#4a7fae';
    roundRect(ctx, -7, -8, 14, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#3a6690';
    ctx.fillRect(-9, -4, 4, 4);
    ctx.beginPath();
    ctx.moveTo(7, -6);
    ctx.lineTo(13, -10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a6690';
    ctx.stroke();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(-6, -18, 12, 5);
  } else if (tool === 'basket') {
    ctx.fillStyle = '#c99a5b';
    roundRect(ctx, -8, -4, 16, 10, 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(0, -12, 6, -4);
    ctx.stroke();
  } else if (tool.startsWith('seed_')) {
    const crop = CROPS[tool.slice(5)];
    ctx.fillStyle = '#c9a36b';
    roundRect(ctx, -6, -8, 12, 12, 3);
    ctx.fill();
    ctx.fillStyle = crop.head;
    ctx.beginPath();
    ctx.arc(0, -10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the garden

export function drawGarden(ctx, world) {
  for (let r = 0; r < world.rows; r++) {
    for (let c = 0; c < world.cols; c++) {
      const tile = world.grid[r][c];
      const tx = ORIGIN_X + c * TILE;
      const ty = ORIGIN_Y + r * TILE;
      switch (tile.type) {
        case 'wall':
          drawWall(ctx, tx, ty, c, r);
          break;
        case 'grass':
          drawGrass(ctx, tx, ty, c, r);
          break;
        case 'weed':
          drawWeed(ctx, tx, ty, c, r);
          break;
        case 'soil':
        case 'planted':
          drawSoil(ctx, tx, ty);
          break;
        case 'well':
          drawWell(ctx, tx, ty);
          break;
        case 'cottage':
          drawCottage(ctx, tx, ty, r === 1);
          break;
        case 'door':
          drawDoor(ctx, tx, ty, onDoorTile(world));
          break;
        default:
          drawGrass(ctx, tx, ty, c, r);
      }
      if (tile.type === 'planted') {
        drawCrop(ctx, tile.crop, tile.stage, tx + TILE / 2, ty + TILE - 4);
        if (tile.watered) {
          ctx.fillStyle = 'rgba(60, 100, 180, 0.25)';
          ctx.fillRect(tx + 4, ty + TILE - 10, TILE - 8, 6);
        }
      }
    }
  }
}

export function drawRain(ctx, world) {
  if (!world.rainy) return;
  ctx.fillStyle = 'rgba(20, 30, 60, 0.12)';
  ctx.fillRect(ORIGIN_X, ORIGIN_Y, COLS * TILE, ROWS * TILE);
  ctx.strokeStyle = 'rgba(170, 200, 240, 0.55)';
  ctx.lineWidth = 2;
  const t = world.time * 220;
  for (let i = 0; i < 46; i++) {
    const seed = tileHash(i, 1);
    const x = ORIGIN_X + ((seed * COLS * TILE + t * 0.6 + i * 23) % (COLS * TILE));
    const y = ORIGIN_Y + ((tileHash(i, 2) * ROWS * TILE + t) % (ROWS * TILE));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 14);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- HUD

const CROP_ICON_ORDER = CROP_ORDER;

function drawCropIcon(ctx, cropId, x, y, size) {
  ctx.save();
  ctx.fillStyle = 'rgba(80, 56, 36, 0.4)';
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  drawCrop(ctx, cropId, 3, x, y + size * 0.6, size / 34);
  ctx.restore();
}

function drawCalendarStrip(ctx, world) {
  ctx.fillStyle = 'rgba(28, 36, 24, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, ORIGIN_Y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.beginPath();
  ctx.moveTo(0, ORIGIN_Y - 1);
  ctx.lineTo(CANVAS_W, ORIGIN_Y - 1);
  ctx.stroke();

  ctx.fillStyle = '#f3ead6';
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${SEASON_NAME} — Day ${Math.min(world.day, NUM_DAYS)} / ${NUM_DAYS}`, 18, 24);

  // Season progress bar.
  const barX = 18;
  const barY = 42;
  const barW = 260;
  const barH = 10;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, barX, barY, barW, barH, 5);
  ctx.fill();
  const pct = Math.min(1, (world.day - 1) / (NUM_DAYS - 1));
  ctx.fillStyle = '#8fd35a';
  roundRect(ctx, barX, barY, Math.max(8, barW * pct), barH, 5);
  ctx.fill();

  if (world.rainy) {
    ctx.fillStyle = '#9fc6ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('🌧 Rain today — beds water themselves', barX + barW + 16, 24);
  } else {
    ctx.fillStyle = '#e4c879';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('☀ Clear skies', barX + barW + 16, 24);
  }

  // Coin count, right-aligned.
  ctx.textAlign = 'right';
  ctx.font = '600 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4d35e';
  ctx.fillText(`${world.coins}`, CANVAS_W - 40, 24);
  ctx.beginPath();
  ctx.fillStyle = '#f0c419';
  ctx.arc(CANVAS_W - 20, 24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a1a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
}

function drawSeedPanel(ctx, world) {
  const x = 14;
  const y = ORIGIN_Y + 10;
  const w = 108;
  const h = 150;
  ctx.fillStyle = 'rgba(24, 30, 20, 0.78)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Seeds', x + 10, y + 14);
  CROP_ICON_ORDER.forEach((id, i) => {
    const iy = y + 34 + i * 29;
    drawCropIcon(ctx, id, x + 20, iy, 11);
    ctx.fillStyle = '#f3ead6';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`x ${world.seeds[id]}`, x + 40, iy + 4);
  });
}

function drawHarvestPanel(ctx, world) {
  const w = 128;
  const h = 150;
  const x = CANVAS_W - w - 14;
  const y = ORIGIN_Y + 10;
  ctx.fillStyle = 'rgba(24, 30, 20, 0.78)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Harvest', x + 10, y + 14);
  CROP_ICON_ORDER.forEach((id, i) => {
    const iy = y + 34 + i * 29;
    drawCropIcon(ctx, id, x + 20, iy, 11);
    ctx.fillStyle = '#f3ead6';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`x ${world.harvest[id]}`, x + 40, iy + 4);
  });
}

function drawWaterGauge(ctx, world) {
  if (world.tool !== 'can') return;
  const w = 180;
  const h = 18;
  const x = CANVAS_W / 2 - w / 2;
  const y = CANVAS_H - h - 14;
  ctx.fillStyle = 'rgba(20, 24, 32, 0.78)';
  roundRect(ctx, x - 10, y - 6, w + 20, h + 12, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  const pct = world.canWater / CAN_CAPACITY;
  ctx.fillStyle = pct > 0.25 ? '#4a9fe0' : '#e05a4a';
  roundRect(ctx, x, y, Math.max(0, w * pct), h, 7);
  ctx.fill();
  ctx.fillStyle = '#f3ead6';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Water ${world.canWater}/${CAN_CAPACITY}`, x + w / 2, y + h + 14);
  ctx.textAlign = 'left';
}

function drawHotbar(ctx, world) {
  const slotSize = 46;
  const gap = 6;
  const totalW = TOOLS.length * (slotSize + gap) - gap;
  const startX = CANVAS_W / 2 - totalW / 2;
  const y = CANVAS_H - slotSize - 14;
  TOOLS.forEach((tool, i) => {
    const x = startX + i * (slotSize + gap);
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? 'rgba(244, 211, 94, 0.9)' : 'rgba(20, 24, 32, 0.72)';
    roundRect(ctx, x, y, slotSize, slotSize, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fff6d6';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, slotSize, slotSize, 8);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x + slotSize / 2, y + slotSize / 2 + 4);
    if (tool.crop) drawCrop(ctx, tool.crop, 1, 0, 10, 0.8);
    else drawHeldTool(ctx, tool.id, 1);
    ctx.restore();
    ctx.fillStyle = active ? '#1c1c14' : '#e8e0cc';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.key, x + slotSize / 2, y - 4);
  });
  ctx.textAlign = 'left';
}

function drawPrompt(ctx, world) {
  if (world.title || world.seasonOver) return;
  const onDoor = onDoorTile(world);
  let text = '';
  if (onDoor) text = 'Press E to sleep and end the day';
  else if (world.message && world.messageTimer > 0) text = world.message;
  if (!text) return;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 24;
  const x = CANVAS_W / 2 - w / 2;
  const y = ORIGIN_Y + 8;
  ctx.fillStyle = 'rgba(20, 24, 32, 0.8)';
  roundRect(ctx, x, y, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#fff6d6';
  ctx.fillText(text, CANVAS_W / 2, y + 18);
  ctx.textAlign = 'left';
}

function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(14, 18, 12, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4d35e';
  ctx.font = '700 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Verdant Rows', CANVAS_W / 2, CANVAS_H / 2 - 40);
  ctx.fillStyle = '#eef0df';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Till, plant, water and harvest a walled cottage garden.', CANVAS_W / 2, CANVAS_H / 2 + 4);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#9fe08a';
  ctx.fillText('WASD / Arrow keys to move · E to act · 1-7 to pick a tool', CANVAS_W / 2, CANVAS_H / 2 + 36);
  ctx.fillStyle = '#d6cfa8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press any key to begin', CANVAS_W / 2, CANVAS_H / 2 + 66);
  ctx.textAlign = 'left';
}

function drawSummaryScreen(ctx, totals) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 440;
  const h = 330;
  const x = CANVAS_W / 2 - w / 2;
  const y = CANVAS_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(30, 38, 26, 0.95)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 211, 94, 0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4d35e';
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${SEASON_NAME} Complete!`, CANVAS_W / 2, y + 44);

  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#eef0df';
  ctx.fillText(`${totals.days} days tended · ${totals.totalHarvested} crops harvested`, CANVAS_W / 2, y + 76);
  ctx.fillStyle = '#f4d35e';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(`${totals.coins} coins earned`, CANVAS_W / 2, y + 108);

  ctx.textAlign = 'left';
  CROP_ICON_ORDER.forEach((id, i) => {
    const iy = y + 150 + i * 38;
    drawCropIcon(ctx, id, x + 44, iy, 13);
    ctx.fillStyle = '#eef0df';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`${CROPS[id].label}`, x + 70, iy + 5);
    ctx.textAlign = 'right';
    ctx.fillText(`${totals.harvest[id]}`, x + w - 40, iy + 5);
    ctx.textAlign = 'left';
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fb890';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Thank you for tending Verdant Rows.', CANVAS_W / 2, y + h - 20);
  ctx.textAlign = 'left';
}

export function render(ctx, world, totals) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = world.rainy ? '#4a5a63' : '#79b6e8';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawGarden(ctx, world);
  drawPlayer(ctx, world);
  drawRain(ctx, world);

  drawCalendarStrip(ctx, world);
  drawSeedPanel(ctx, world);
  drawHarvestPanel(ctx, world);
  drawWaterGauge(ctx, world);
  drawHotbar(ctx, world);
  drawPrompt(ctx, world);

  if (world.title) drawTitleScreen(ctx);
  if (world.seasonOver) drawSummaryScreen(ctx, totals ?? { days: NUM_DAYS, coins: world.coins, totalHarvested: 0, harvest: world.harvest });
}
