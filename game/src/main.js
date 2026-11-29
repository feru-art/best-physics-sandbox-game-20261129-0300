// Boltbay Workshop — a physics sandbox game. Build bridges, towers and
// rocket carts from crates, girders, ropes, wheels, balloons and rockets,
// then press TEST and watch the physics decide. This file boots the game,
// owns the fixed-step loop, and wires input, challenges and rendering.

import { createPhysicsWorld, stepPhysicsWorld, addParticle, applyImpulse, particleSpeed } from './physics-step.js';
import { createBuildState, setBuildMode } from './build-tools.js';
import { createChallengeList, evaluateChallengeGoal, GROUND_Y } from './challenge-goals.js';
import { createEffectField, spawnDustPuff, spawnBreakSparks, spawnPopRing, updateEffects } from './impact-effects.js';
import { drawScene } from './render-scene.js';
import { attachInput } from './input.js';
import { createSeededRandom } from './random.js';
import { buildShotScene, buildVariantScene } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status-line');

const game = {
  world: createPhysicsWorld(),
  bodies: [],
  build: createBuildState(),
  effects: createEffectField(),
  challenges: createChallengeList(),
  challenge: null,
  mode: 'build',
  keys: {},
  props: [],
  clouds: [],
  cart: null,
  flag: null,
  heightLineY: 0,
  distanceMarkerX: 0,
  bannerText: '',
  goalDone: false,
  rocketsFiring: false,
  shotMode: false,
  helpers: { addParticle },
  hooks: null,
  random: createSeededRandom(20261129),
};

game.hooks = {
  onImpact(particle, impact) {
    spawnDustPuff(game.effects, particle.x, particle.y + particle.radius, impact, game.random);
  },
  onBreak(constraint) {
    const x = (constraint.a.x + constraint.b.x) / 2;
    const y = (constraint.a.y + constraint.b.y) / 2;
    spawnBreakSparks(game.effects, x, y, game.random);
  },
};

game.loadChallenge = function loadChallenge(challengeId) {
  game.world = createPhysicsWorld();
  game.bodies = [];
  game.props = [];
  game.cart = null;
  game.flag = null;
  game.heightLineY = 0;
  game.distanceMarkerX = 0;
  game.goalDone = false;
  game.bannerText = '';
  game.build.pendingAnchor = null;
  game.challenge = game.challenges.find((c) => c.id === challengeId) ?? game.challenges[0];
  game.challenge.setup(game);
  game.mode = 'build';
  statusLine.textContent = `${game.challenge.name}: ${game.challenge.goalText}`;
};

game.updateEffectsTick = function updateEffectsTick() {
  updateEffects(game.effects, 1 / 60);
};

game.updateCart = function updateCart() {
  const cart = game.cart;
  if (!cart || !cart.active) return;
  cart.x += 95 / 60;
  let support = null;
  for (const seg of game.world.terrain) {
    if (cart.x >= Math.min(seg.x1, seg.x2) && cart.x <= Math.max(seg.x1, seg.x2)) {
      support = Math.min(seg.y1, seg.y2);
    }
  }
  for (const p of game.world.particles) {
    if (Math.abs(p.x - cart.x) < 34 && p.y > cart.y - 60 && p.y < cart.y + 30) {
      support = support === null ? p.y : Math.min(support, p.y);
    }
  }
  if (support !== null) {
    // A deck particle or the ground is under the cart: ride on it.
    cart.y = support - 16;
    cart.vy = 0;
  } else {
    cart.vy = (cart.vy ?? 0) + 1500 / 60;
    cart.y += cart.vy / 60;
  }
  if (game.flag && cart.x >= game.flag.x && cart.y < GROUND_Y + 20) cart.crossed = true;
};

game.applyRocketThrust = function applyRocketThrust(dirX, dirY) {
  for (const body of game.bodies) {
    if (body.partId !== 'rocket') continue;
    for (const p of body.particles) {
      p.thrustX = dirX * 2400;
      p.thrustY = dirY * 2400;
    }
  }
};

game.popChargeAt = function popChargeAt(bombBody) {
  if (!bombBody) return;
  const center = bombBody.particles[0];
  spawnPopRing(game.effects, center.x, center.y);
  spawnBreakSparks(game.effects, center.x, center.y, game.random);
  for (const p of game.world.particles) {
    const dx = p.x - center.x;
    const dy = p.y - center.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4 && dist < 230) {
      // Impulse is a per-tick position offset, so scale by the tick length:
      // a close particle gains about 700 px/s, enough to topple a tower.
      const force = ((1 - dist / 230) * 700) / 60;
      applyImpulse(p, (dx / dist) * force, (dy / dist) * force - force * 0.35);
    }
  }
  game.bodies = game.bodies.filter((b) => b.id !== bombBody.id);
  game.world.particles = game.world.particles.filter((p) => p.bodyId !== bombBody.id);
};

function applyPlayerForces() {
  game.rocketsFiring = false;
  for (const body of game.bodies) {
    for (const p of body.particles) {
      p.thrustX = 0;
      p.thrustY = 0;
    }
  }
  if (game.mode !== 'test') return;
  if (game.keys.w) {
    game.rocketsFiring = true;
    game.applyRocketThrust(0.35, -1.5);
  }
  const drive = (game.keys.d ? 1 : 0) - (game.keys.a ? 1 : 0);
  if (drive !== 0) {
    for (const body of game.bodies) {
      if (body.partId !== 'motor') continue;
      applyImpulse(body.particles[0], drive * 5, 0);
    }
  }
}

function tickGame() {
  applyPlayerForces();
  if (game.mode === 'test') {
    stepPhysicsWorld(game.world, game.hooks);
    game.updateCart();
  }
  game.updateEffectsTick();
  const result = evaluateChallengeGoal(game);
  if (result.message) game.bannerText = result.message;
  if (result.done && !game.goalDone) {
    game.goalDone = true;
    statusLine.textContent = result.message;
  }
}

function seedClouds() {
  const random = createSeededRandom(77);
  for (let i = 0; i < 7; i++) {
    game.clouds.push({ x: random() * 1400, y: 70 + random() * 150, scale: 0.8 + random() * 0.9, speed: 4 + random() * 7 });
  }
}

const actions = {
  grabAt(x, y) {
    game.grab = { x, y };
  },
  releaseGrab() {
    game.grab = null;
  },
  popCharges() {
    for (const body of [...game.bodies]) {
      if (body.partId === 'bomb') game.popChargeAt(body);
    }
  },
  resetChallenge() {
    game.loadChallenge(game.challenge.id);
  },
  cycleChallenge() {
    const index = game.challenges.findIndex((c) => c.id === game.challenge.id);
    const next = game.challenges[(index + 1) % game.challenges.length];
    game.loadChallenge(next.id);
  },
};

function bootGame() {
  seedClouds();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const variant = params.get('variant');
  game.loadChallenge('free');
  if (shot) {
    game.shotMode = shot !== 'build';
    buildShotScene(game, shot);
    drawScene(ctx, game);
    return;
  }
  if (variant) {
    game.shotMode = true;
    buildVariantScene(game, variant);
    drawScene(ctx, game);
    return;
  }
  attachInput(canvas, game, actions);
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(100, now - last);
    last = now;
    while (accumulator >= 1000 / 60) {
      tickGame();
      accumulator -= 1000 / 60;
    }
    drawScene(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootGame();
