// Verdant Rows — entry point. Wires the canvas, the world, input and the render loop together,
// and branches into a deterministic screenshot scene when the URL carries ?shot=.

import { CANVAS_H, CANVAS_W, PLAYER_SPEED } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { buildShotWorld, shotTotals } from './shots.js';
import { createWorld, movePlayer, seasonTotals, updateWellProximity } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = params.get('seed') ?? 'verdant-rows';

const statusEl = document.getElementById('status');
function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

if (shot) {
  // A frozen, fully deterministic scene for the headless screenshot tool: build it, draw one
  // frame through the game's own render code, then signal readiness.
  const world = buildShotWorld(shot, seed);
  render(ctx, world, shotTotals(world));
  announce(`Verdant Rows — ${shot} scene`);
  window.__verdantShotReady = true;
  canvas.dataset.ready = 'true';
} else {
  const world = createWorld(seed);
  const input = createInput(world, () => {
    world.title = false;
    announce('Verdant Rows begins.');
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    world.time += dt;
    if (world.messageTimer > 0) world.messageTimer -= dt;

    if (!world.title && !world.seasonOver) {
      const { dx, dy } = input.direction;
      movePlayer(world, dx, dy, dt, PLAYER_SPEED);
      updateWellProximity(world);
    }

    render(ctx, world, world.seasonOver ? seasonTotals(world) : null);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  canvas.dataset.ready = 'true';
  window.__verdantWorld = world;
}
