// The part catalog: every buildable piece in Boltbay Workshop, what it is
// made of, and how it becomes particles and constraints in the physics
// world. Materials carry real mass differences — a steel girder is heavy and
// stiff, a pine plank is light and springy — so a build behaves the way the
// player expects from looking at it.

import { addParticle, addConstraint } from './physics-step.js';

export const PART_CATALOG = [
  { id: 'crate', name: 'Crate', material: 'pine', mass: 2.2, hint: 'Stackable pine box' },
  { id: 'plank', name: 'Plank', material: 'pine', mass: 1.4, hint: 'Long pine board, R rotates' },
  { id: 'girder', name: 'Girder', material: 'steel', mass: 4.5, hint: 'Click two points to bolt a steel beam' },
  { id: 'rope', name: 'Rope', material: 'hemp', mass: 0.4, hint: 'Click two points to tie a rope' },
  { id: 'wheel', name: 'Wheel', material: 'rubber', mass: 1.2, hint: 'Free-rolling wheel' },
  { id: 'motor', name: 'Motor Wheel', material: 'rubber', mass: 1.8, hint: 'Drives with A and D in Test mode' },
  { id: 'balloon', name: 'Gale Balloon', material: 'canvas', mass: 0.5, hint: 'Lifts what it is tied to' },
  { id: 'rocket', name: 'Puff Rocket', material: 'steel', mass: 1.6, hint: 'Hold W in Test mode to fire' },
  { id: 'barrel', name: 'Barrel', material: 'oak', mass: 2.8, hint: 'Heavy roller, fun to drop' },
  { id: 'bomb', name: 'Pop Charge', material: 'iron', mass: 1.0, hint: 'Press B in Test mode to pop' },
  { id: 'bolt', name: 'Bolt', material: 'steel', mass: 0, hint: 'Pin a point to the world' },
  { id: 'erase', name: 'Eraser', material: 'none', mass: 0, hint: 'Click a part to remove it' },
];

export function createPartCatalog() {
  return PART_CATALOG;
}

let nextBodyId = 1;

function makeBoxBody(world, cx, cy, w, h, angle, partId, material) {
  const bodyId = nextBodyId++;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [];
  for (const [ox, oy] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
    const p = addParticle(world, cx + ox * cos - oy * sin, cy + ox * sin + oy * cos, 4, 1);
    p.bodyId = bodyId;
    corners.push(p);
  }
  const stiff = material === 'steel' ? 0.9 : 0.72;
  const breakStrain = material === 'steel' ? 0.55 : 0.34;
  const links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
  for (const [i, j] of links) {
    const c = addConstraint(world, corners[i], corners[j], 'strut', stiff, breakStrain);
    c.bodyId = bodyId;
  }
  // Edge-midpoint particles so a long plank rests on whatever is under its
  // middle, not only under its corners. Corners stay first in the list:
  // rendering reads the top edge from particles 0 and 1.
  const particles = [...corners];
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
    const a = corners[i];
    const b = corners[j];
    const mid = addParticle(world, (a.x + b.x) / 2, (a.y + b.y) / 2, 4, 1);
    mid.bodyId = bodyId;
    particles.push(mid);
    for (const end of [a, b]) {
      // Midpoint links are short, so a relative strain limit would snap
      // them under trivial motion; they brace the body and break last.
      const c = addConstraint(world, mid, end, 'strut', stiff, 1.5);
      c.bodyId = bodyId;
    }
  }
  return { id: bodyId, partId, material, particles, w, h, kind: 'box' };
}

function makeDiscBody(world, cx, cy, radius, partId, material, mass) {
  const bodyId = nextBodyId++;
  const p = addParticle(world, cx, cy, radius, mass);
  p.bodyId = bodyId;
  return { id: bodyId, partId, material, particles: [p], radius, kind: 'disc' };
}

export function spawnPart(world, partId, x, y, angle = 0) {
  switch (partId) {
    case 'crate': return makeBoxBody(world, x, y, 52, 52, angle, partId, 'pine');
    case 'plank': return makeBoxBody(world, x, y, 150, 18, angle, partId, 'pine');
    case 'girder': return makeBoxBody(world, x, y, 150, 16, angle, partId, 'steel');
    case 'wheel': return makeDiscBody(world, x, y, 22, partId, 'rubber', 1.2);
    case 'motor': return makeDiscBody(world, x, y, 24, partId, 'rubber', 1.8);
    case 'barrel': return makeDiscBody(world, x, y, 24, partId, 'oak', 2.8);
    case 'balloon': {
      const body = makeDiscBody(world, x, y, 26, partId, 'canvas', 1.6);
      body.particles[0].lift = 9500; // enough to lift a crate on ropes
      return body;
    }
    case 'rocket': {
      const body = makeBoxBody(world, x, y, 22, 46, angle, partId, 'steel');
      body.kind = 'rocket';
      return body;
    }
    case 'bomb': return makeDiscBody(world, x, y, 18, partId, 'iron', 1.0);
    default: return null;
  }
}

export function connectParticles(world, a, b, kind) {
  if (kind === 'rope') return addConstraint(world, a, b, 'rope', 0.85, 0.5);
  return addConstraint(world, a, b, 'strut', 0.92, 0.6);
}

export function bodyCenter(body) {
  let x = 0;
  let y = 0;
  for (const p of body.particles) { x += p.x; y += p.y; }
  return { x: x / body.particles.length, y: y / body.particles.length };
}

export function bodyAngle(body) {
  if (body.kind === 'disc') return body.particles[0].spin;
  const a = body.particles[0];
  const b = body.particles[1];
  return Math.atan2(b.y - a.y, b.x - a.x);
}
