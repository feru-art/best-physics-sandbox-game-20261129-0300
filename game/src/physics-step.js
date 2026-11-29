// Verlet physics for Boltbay Workshop. Bodies are clouds of particles held
// together by distance constraints, so a crate, a bridge girder and a rope
// are all the same machinery with different stiffness. The step is a fixed
// 1/60 second tick with substeps, which keeps tall stacks calm instead of
// jittering, and every solver pass runs in a fixed order so a seeded scene
// replays identically.

export const GRAVITY = 1500; // pixels per second squared, feels weighty at 1280x720
export const FIXED_STEP = 1 / 60;
const SUBSTEPS = 2;
const SOLVER_PASSES = 20;
const AIR_DRAG = 0.999;
const GROUND_FRICTION = 0.82;

export function createPhysicsWorld() {
  return {
    particles: [],
    constraints: [],
    terrain: [], // {x1,y1,x2,y2} solid segments, normal points up-left of travel
    anchors: [], // bolt pads fixed to the world: {x, y}
    time: 0,
  };
}

export function addParticle(world, x, y, radius, mass) {
  const particle = {
    x, y, px: x, py: y,
    radius,
    mass,
    invMass: mass > 0 ? 1 / mass : 0,
    pinned: false,
    pinX: x, pinY: y,
    lift: 0, // upward acceleration from balloons, px/s^2
    thrustX: 0, thrustY: 0, // rocket thrust, px/s^2, set each tick
    spin: 0, // visual rotation for wheels and barrels
    bodyId: -1,
  };
  world.particles.push(particle);
  return particle;
}

export function addConstraint(world, a, b, kind, stiffness, breakStrain) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const constraint = {
    a, b,
    rest: Math.hypot(dx, dy),
    kind, // 'strut' rigid both ways, 'rope' slack allowed, 'spring' soft
    stiffness,
    breakStrain: breakStrain ?? Infinity,
    strain: 0,
    broken: false,
    bodyId: -1,
  };
  world.constraints.push(constraint);
  return constraint;
}

export function pinParticle(particle) {
  particle.pinned = true;
  particle.pinX = particle.x;
  particle.pinY = particle.y;
}

export function unpinParticle(particle) {
  particle.pinned = false;
  particle.px = particle.x;
  particle.py = particle.y;
}

export function applyImpulse(particle, ix, iy) {
  if (particle.pinned || particle.invMass === 0) return;
  particle.px -= ix * particle.invMass;
  particle.py -= iy * particle.invMass;
}

export function stepPhysicsWorld(world, hooks) {
  const sub = FIXED_STEP / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    integrateParticles(world, sub);
    for (let pass = 0; pass < SOLVER_PASSES; pass++) {
      solveConstraints(world, hooks);
      collideWithTerrain(world, hooks);
      if (pass % 3 === 0) collideParticles(world);
    }
  }
  world.time += FIXED_STEP;
  updateSpins(world);
}

function integrateParticles(world, dt) {
  const dt2 = dt * dt;
  for (const p of world.particles) {
    if (p.pinned) {
      p.x = p.pinX;
      p.y = p.pinY;
      p.px = p.x;
      p.py = p.y;
      continue;
    }
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    const ax = p.thrustX;
    const ay = GRAVITY - p.lift + p.thrustY;
    p.x += vx + ax * dt2;
    p.y += vy + ay * dt2;
  }
}

function solveConstraints(world, hooks) {
  for (const c of world.constraints) {
    if (c.broken) continue;
    const a = c.a;
    const b = c.b;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let dist = Math.hypot(dx, dy);
    if (dist < 0.0001) {
      dx = 0.0001;
      dist = 0.0001;
    }
    c.strain = (dist - c.rest) / c.rest;
    if (Math.abs(c.strain) > c.breakStrain) {
      c.broken = true;
      if (hooks?.onBreak) hooks.onBreak(c);
      continue;
    }
    if (c.kind === 'rope' && dist <= c.rest) continue; // ropes only pull
    const weightA = a.pinned ? 0 : a.invMass;
    const weightB = b.pinned ? 0 : b.invMass;
    const totalInv = weightA + weightB;
    if (totalInv === 0) continue;
    const diff = ((dist - c.rest) / dist) * c.stiffness;
    const shareA = weightA / totalInv;
    const shareB = weightB / totalInv;
    a.x += dx * diff * shareA;
    a.y += dy * diff * shareA;
    b.x -= dx * diff * shareB;
    b.y -= dy * diff * shareB;
  }
}

function closestPointOnSegment(px, py, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - seg.x1) * dx + (py - seg.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: seg.x1 + dx * t, y: seg.y1 + dy * t, t };
}

function collideWithTerrain(world, hooks) {
  for (const p of world.particles) {
    if (p.pinned) continue;
    for (const seg of world.terrain) {
      const near = closestPointOnSegment(p.x, p.y, seg);
      const dx = p.x - near.x;
      const dy = p.y - near.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.radius;
      if (dist >= minDist) continue;
      let nx;
      let ny;
      if (dist < 0.0001) {
        // Directly on the segment: push along the segment normal (up side).
        const sx = seg.x2 - seg.x1;
        const sy = seg.y2 - seg.y1;
        const len = Math.hypot(sx, sy) || 1;
        nx = -sy / len;
        ny = sx / len;
        if (ny > 0) { nx = -nx; ny = -ny; }
      } else {
        nx = dx / dist;
        ny = dy / dist;
      }
      // A fast particle can step past the segment in one tick; if it came
      // from above, put it back on top instead of pushing it through.
      if (ny > 0 && p.py <= near.y + 2) {
        nx = 0;
        ny = -1;
      }
      const push = minDist - dist;
      p.x += nx * push;
      p.y += ny * push;
      // Friction: bleed tangential velocity so wheels grip and crates settle.
      const vx = p.x - p.px;
      const vy = p.y - p.py;
      const vn = vx * nx + vy * ny;
      const tx = vx - vn * nx;
      const ty = vy - vn * ny;
      p.px = p.x - (vn * nx + tx * GROUND_FRICTION);
      p.py = p.y - (vn * ny + ty * GROUND_FRICTION);
      const impact = Math.abs(vn) / FIXED_STEP;
      if (impact > 260 && hooks?.onImpact) hooks.onImpact(p, impact);
    }
  }
}

function collideParticles(world) {
  const list = world.particles;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.pinned) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (a.bodyId >= 0 && a.bodyId === b.bodyId) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const dist2 = dx * dx + dy * dy;
      if (dist2 >= minDist * minDist || dist2 < 0.0001) continue;
      const dist = Math.sqrt(dist2);
      const overlap = (minDist - dist) / dist;
      const totalInv = a.invMass + b.invMass;
      if (totalInv === 0) continue;
      const shareA = b.pinned ? 1 : a.invMass / totalInv;
      const shareB = b.pinned ? 0 : b.invMass / totalInv;
      // Move the previous position with the correction so separating two
      // particles never injects velocity — stacks settle instead of popping.
      a.x -= dx * overlap * shareA;
      a.y -= dy * overlap * shareA;
      a.px -= dx * overlap * shareA;
      a.py -= dy * overlap * shareA;
      b.x += dx * overlap * shareB;
      b.y += dy * overlap * shareB;
      b.px += dx * overlap * shareB;
      b.py += dy * overlap * shareB;
    }
  }
}

function updateSpins(world) {
  for (const p of world.particles) {
    if (p.radius > 0) p.spin += (p.x - p.px) / p.radius;
  }
}

export function particleSpeed(particle) {
  return Math.hypot(particle.x - particle.px, particle.y - particle.py) / FIXED_STEP;
}

export function removeBody(world, bodyId) {
  world.particles = world.particles.filter((p) => p.bodyId !== bodyId);
  world.constraints = world.constraints.filter(
    (c) => c.bodyId !== bodyId && world.particles.includes(c.a) && world.particles.includes(c.b),
  );
}
