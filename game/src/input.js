// Keyboard and mouse input. Mouse places, drags and connects parts;
// keyboard rotates, switches Build/Test, drives motor wheels, fires
// rockets and pops charges. Every control is also reachable from the
// on-screen toolbar so the game reads well in screenshots.

import { placePartWithSnap, beginDrag, dragTo, endDrag, setBuildMode, snapToGrid } from './build-tools.js';
import { PART_CATALOG } from './part-catalog.js';
import { TOOLBAR_HEIGHT } from './build-tools.js';
import { WORLD_HEIGHT } from './challenge-goals.js';

export function attachInput(canvas, game, actions) {
  const toWorld = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const pos = toWorld(event);
    game.build.ghostX = snapToGrid(pos.x);
    game.build.ghostY = snapToGrid(pos.y);
    if (game.build.dragging) dragTo(game, pos.x, pos.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = toWorld(event);
    if (pos.y >= WORLD_HEIGHT - TOOLBAR_HEIGHT) {
      handleToolbarClick(game, pos, actions);
      return;
    }
    if (game.mode === 'build') {
      if (event.shiftKey || game.build.selectedPart === 'erase') {
        placePartWithSnap(game, pos.x, pos.y);
      } else if (!beginDrag(game, pos.x, pos.y)) {
        placePartWithSnap(game, pos.x, pos.y);
      }
    } else {
      actions.grabAt(pos.x, pos.y);
    }
  });

  canvas.addEventListener('pointerup', () => {
    endDrag(game);
    actions.releaseGrab();
  });

  window.addEventListener('keydown', (event) => {
    game.keys[event.key.toLowerCase()] = true;
    if (event.key === ' ') {
      event.preventDefault();
      setBuildMode(game, game.mode === 'build' ? 'test' : 'build');
    }
    if (event.key.toLowerCase() === 'r') game.build.angle += Math.PI / 12;
    if (event.key.toLowerCase() === 'b') actions.popCharges();
    if (event.key.toLowerCase() === 'c') actions.cycleChallenge();
    const digit = Number(event.key);
    if (digit >= 1 && digit <= PART_CATALOG.length) {
      game.build.selectedPart = PART_CATALOG[digit - 1].id;
    }
  });

  window.addEventListener('keyup', (event) => {
    game.keys[event.key.toLowerCase()] = false;
  });
}

function handleToolbarClick(game, pos, actions) {
  const top = WORLD_HEIGHT - TOOLBAR_HEIGHT;
  if (pos.x >= 1064 && pos.x <= 1160) {
    if (pos.y >= top + 14 && pos.y <= top + 48) {
      setBuildMode(game, game.mode === 'build' ? 'test' : 'build');
    } else if (pos.y >= top + 56 && pos.y <= top + 90) {
      actions.resetChallenge();
    }
    return;
  }
  const slotW = 86;
  const index = Math.floor((pos.x - 14) / slotW);
  if (index >= 0 && index < PART_CATALOG.length) {
    game.build.selectedPart = PART_CATALOG[index].id;
    game.build.pendingAnchor = null;
  }
}
