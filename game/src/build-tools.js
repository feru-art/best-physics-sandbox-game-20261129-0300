// Build tools: precise placement with grid snap and a ghost preview, two-
// click beams and ropes, dragging, bolting and erasing. Everything the
// player does to a build goes through here so the Edit → Test → fix cycle
// stays predictable.

import { spawnPart, connectParticles, bodyCenter } from './part-catalog.js';
import { pinParticle, unpinParticle, removeBody } from './physics-step.js';

export const GRID_SNAP = 10;
export const TOOLBAR_HEIGHT = 104;

export function createBuildState() {
  return {
    selectedPart: 'crate',
    angle: 0,
    pendingAnchor: null, // first click of a beam/rope, a particle
    dragging: null, // { body, dx, dy }
    ghostX: 0,
    ghostY: 0,
  };
}

export function snapToGrid(value) {
  return Math.round(value / GRID_SNAP) * GRID_SNAP;
}

export function nearestParticle(world, x, y, maxDist = 46) {
  let best = null;
  let bestDist = maxDist;
  for (const p of world.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function nearestAnchor(world, x, y, maxDist = 40) {
  let best = null;
  let bestDist = maxDist;
  for (const a of world.anchors) {
    const d = Math.hypot(a.x - x, a.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  return best;
}

export function placePartWithSnap(game, x, y) {
  const build = game.build;
  const sx = snapToGrid(x);
  const sy = snapToGrid(y);
  if (build.selectedPart === 'girder' || build.selectedPart === 'rope') {
    return placeConnector(game, sx, sy);
  }
  if (build.selectedPart === 'bolt') {
    const p = nearestParticle(game.world, sx, sy);
    if (p) {
      p.bolted = true; // stays pinned when Test mode unpins the build
      pinParticle(p);
    }
    return null;
  }
  if (build.selectedPart === 'erase') {
    eraseAt(game, sx, sy);
    return null;
  }
  const body = spawnPart(game.world, build.selectedPart, sx, sy, build.angle);
  if (body) {
    game.bodies.push(body);
    if (game.mode === 'build') for (const p of body.particles) pinParticle(p);
    autoBoltNearAnchors(game, body);
  }
  return body;
}

function placeConnector(game, x, y) {
  const build = game.build;
  const target = nearestParticle(game.world, x, y) ?? anchorParticle(game, x, y);
  if (!target) return null;
  if (!build.pendingAnchor) {
    build.pendingAnchor = target;
    return null;
  }
  const kind = build.selectedPart === 'rope' ? 'rope' : 'strut';
  connectParticles(game.world, build.pendingAnchor, target, kind);
  build.pendingAnchor = null;
  return null;
}

function anchorParticle(game, x, y) {
  const anchor = nearestAnchor(game.world, x, y);
  if (!anchor) return null;
  if (anchor.particle) return anchor.particle;
  const { addParticle } = game.helpers;
  const p = addParticle(game.world, anchor.x, anchor.y, 7, 0);
  pinParticle(p);
  anchor.particle = p;
  return p;
}

function autoBoltNearAnchors(game, body) {
  for (const p of body.particles) {
    const anchor = nearestAnchor(game.world, p.x, p.y, 30);
    if (anchor) {
      p.x = anchor.x;
      p.y = anchor.y;
      pinParticle(p);
    }
  }
}

export function beginDrag(game, x, y) {
  const p = nearestParticle(game.world, x, y, 60);
  if (!p || p.bodyId < 0) return false;
  const body = game.bodies.find((b) => b.id === p.bodyId);
  if (!body) return false;
  const center = bodyCenter(body);
  game.build.dragging = { body, dx: center.x - x, dy: center.y - y };
  return true;
}

export function dragTo(game, x, y) {
  const drag = game.build.dragging;
  if (!drag) return;
  const center = bodyCenter(drag.body);
  const mx = x + drag.dx - center.x;
  const my = y + drag.dy - center.y;
  for (const p of drag.body.particles) {
    if (p.pinned && game.mode === 'build') {
      p.pinX += mx;
      p.pinY += my;
    }
    p.x += mx;
    p.y += my;
    p.px = p.x;
    p.py = p.y;
  }
}

export function endDrag(game) {
  game.build.dragging = null;
}

export function eraseAt(game, x, y) {
  const p = nearestParticle(game.world, x, y, 60);
  if (!p || p.bodyId < 0) return;
  removeBody(game.world, p.bodyId);
  game.bodies = game.bodies.filter((b) => b.id !== p.bodyId);
}

export function setBuildMode(game, mode) {
  game.mode = mode;
  if (mode === 'build') {
    for (const body of game.bodies) for (const p of body.particles) pinParticle(p);
  } else {
    for (const body of game.bodies) {
      for (const p of body.particles) {
        if (!p.bolted) unpinParticle(p);
      }
    }
    if (game.cart) game.cart.active = true;
  }
}
