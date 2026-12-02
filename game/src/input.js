// Verdant Rows — keyboard input. WASD or the arrow keys move the gardener continuously; E (or
// Space) acts with the selected tool, or sleeps on the cottage door; 1-7 switch tools. No mouse,
// no gamepad, no network: a desktop browser's keyboard is the whole interface.

import { TOOLS } from './config.js';
import { performAction, selectTool } from './world.js';

const MOVE_KEYS = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function createInput(world, onFirstKey) {
  const held = new Set();
  let firstKeySeen = false;

  function keydown(e) {
    if (!firstKeySeen) {
      firstKeySeen = true;
      onFirstKey?.();
    }
    if (MOVE_KEYS[e.code]) {
      held.add(MOVE_KEYS[e.code]);
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      performAction(world);
      e.preventDefault();
      return;
    }
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) {
      selectTool(world, tool.id);
      e.preventDefault();
    }
  }

  function keyup(e) {
    if (MOVE_KEYS[e.code]) {
      held.delete(MOVE_KEYS[e.code]);
      e.preventDefault();
    }
  }

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);

  return {
    dispose() {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
    },
    get direction() {
      let dx = 0;
      let dy = 0;
      if (held.has('left')) dx -= 1;
      if (held.has('right')) dx += 1;
      if (held.has('up')) dy -= 1;
      if (held.has('down')) dy += 1;
      return { dx, dy };
    },
  };
}
