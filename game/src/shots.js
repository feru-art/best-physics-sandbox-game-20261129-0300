// Deterministic showcase scenes for screenshots. Each scene builds a real
// construction with the same part and physics code the player uses, runs a
// fixed number of simulation ticks, and freezes mid-action — a cart halfway
// across a bridge, a tower coming down — so the screenshots are honest
// renders of the game, identical on every load.

import { spawnPart, connectParticles } from './part-catalog.js';
import { pinParticle, stepPhysicsWorld } from './physics-step.js';
import { setBuildMode } from './build-tools.js';
import { GROUND_Y } from './challenge-goals.js';

export function buildShotScene(game, shotName) {
  if (shotName === 'cover') buildCoverScene(game);
  else if (shotName === 'collapse') buildCollapseScene(game);
  else if (shotName === 'build') buildBuildScene(game);
  else if (shotName === 'result') buildResultScene(game);
}

const CRATE_STACK_STEP = 53; // crate height plus a hair of settling room

function addBody(game, partId, x, y, angle = 0) {
  const body = spawnPart(game.world, partId, x, y, angle);
  if (body) game.bodies.push(body);
  return body;
}

function anchorPoint(game, x, y) {
  const anchor = game.world.anchors.find((a) => Math.abs(a.x - x) < 6 && Math.abs(a.y - y) < 8);
  if (!anchor) return null;
  if (!anchor.particle) {
    const p = game.helpers.addParticle(game.world, anchor.x, anchor.y, 7, 0);
    pinParticle(p);
    anchor.particle = p;
  }
  return anchor.particle;
}

function buildTrussBridge(game) {
  const left = anchorPoint(game, 430, GROUND_Y - 4);
  const right = anchorPoint(game, 850, GROUND_Y - 4);
  const deckY = GROUND_Y - 26;
  const nodes = [];
  for (let i = 0; i <= 6; i++) {
    const x = 430 + i * 70;
    const p = game.helpers.addParticle(game.world, x, deckY, 7, 2.4);
    nodes.push(p);
  }
  for (let i = 0; i < 6; i++) connectParticles(game.world, nodes[i], nodes[i + 1], 'strut');
  if (left) connectParticles(game.world, left, nodes[0], 'strut');
  if (right) connectParticles(game.world, right, nodes[6], 'strut');
  // A lower chord with diagonals turns the span into a proper truss.
  const lower = [];
  for (let i = 0; i <= 6; i++) {
    const p = game.helpers.addParticle(game.world, 430 + i * 70, deckY + 54, 7, 2.4);
    lower.push(p);
  }
  for (let i = 0; i < 6; i++) {
    connectParticles(game.world, lower[i], lower[i + 1], 'strut');
    connectParticles(game.world, nodes[i], lower[i], 'strut');
    connectParticles(game.world, nodes[i], lower[i + 1], 'strut');
  }
  connectParticles(game.world, nodes[6], lower[6], 'strut');
  if (left) connectParticles(game.world, left, lower[0], 'strut');
  if (right) connectParticles(game.world, right, lower[6], 'strut');
  // Bolted crate stacks flank the span as the player's spare-parts piles.
  for (let i = 0; i < 2; i++) {
    addBody(game, 'crate', 372, GROUND_Y - 30 - i * CRATE_STACK_STEP);
    addBody(game, 'crate', 908, GROUND_Y - 30 - i * CRATE_STACK_STEP);
  }
  // The truss itself is the road: the cart rides the deck nodes.
  return nodes;
}

function runTicks(game, ticks, eachTick) {
  for (let i = 0; i < ticks; i++) {
    if (eachTick) eachTick(i);
    stepPhysicsWorld(game.world, game.hooks);
    game.updateCart();
    game.updateEffectsTick();
  }
}

function buildCoverScene(game) {
  game.loadChallenge('bridge');
  buildTrussBridge(game);
  // A balloon crate lifting off the left bank: built parts in motion.
  const crate = addBody(game, 'crate', 250, GROUND_Y - 30);
  const balloon = addBody(game, 'balloon', 250, GROUND_Y - 130);
  connectParticles(game.world, balloon.particles[0], crate.particles[0], 'rope');
  connectParticles(game.world, balloon.particles[0], crate.particles[1], 'rope');
  // A small tower on the right bank beginning to topple.
  addBody(game, 'crate', 990, GROUND_Y - 30);
  addBody(game, 'crate', 990, GROUND_Y - 30 - CRATE_STACK_STEP);
  addBody(game, 'crate', 1008, GROUND_Y - 30 - 2 * CRATE_STACK_STEP, 0.35);
  addBody(game, 'barrel', 1080, GROUND_Y - 24);
  setBuildMode(game, 'test');
  game.cart.x = 540;
  runTicks(game, 48);
  game.bannerText = 'Bridge Crossing — the cart is halfway over!';
}

function buildCollapseScene(game) {
  game.loadChallenge('tower');
  for (let i = 0; i < 5; i++) addBody(game, 'crate', 640, GROUND_Y - 26 - i * 52);
  addBody(game, 'plank', 640, GROUND_Y - 26 - 5 * 52, 0.06);
  addBody(game, 'crate', 600, GROUND_Y - 26 - 6 * 52);
  addBody(game, 'crate', 684, GROUND_Y - 26 - 6 * 52);
  addBody(game, 'barrel', 640, GROUND_Y - 26 - 7 * 52);
  const bomb = addBody(game, 'bomb', 560, GROUND_Y - 18);
  addBody(game, 'crate', 300, GROUND_Y - 26);
  addBody(game, 'crate', 352, GROUND_Y - 26);
  addBody(game, 'plank', 326, GROUND_Y - 62);
  setBuildMode(game, 'test');
  runTicks(game, 40);
  game.popChargeAt(bomb);
  runTicks(game, 10);
  game.bannerText = 'Tower Height — it is coming down!';
}

function buildBuildScene(game) {
  game.loadChallenge('bridge');
  const left = anchorPoint(game, 430, GROUND_Y - 4);
  const deckY = GROUND_Y - 26;
  const nodes = [];
  for (let i = 0; i <= 3; i++) {
    const p = game.helpers.addParticle(game.world, 430 + i * 70, deckY, 7, 2.4);
    pinParticle(p);
    nodes.push(p);
  }
  for (let i = 0; i < 3; i++) connectParticles(game.world, nodes[i], nodes[i + 1], 'strut');
  if (left) connectParticles(game.world, left, nodes[0], 'strut');
  for (let i = 0; i < 3; i++) addBody(game, 'crate', 372, GROUND_Y - 30 - i * CRATE_STACK_STEP);
  addBody(game, 'plank', 500, deckY - 14);
  addBody(game, 'wheel', 240, GROUND_Y - 22);
  addBody(game, 'rocket', 300, GROUND_Y - 40);
  setBuildMode(game, 'build');
  game.build.selectedPart = 'girder';
  game.build.pendingAnchor = nodes[3];
  game.build.ghostX = 710;
  game.build.ghostY = deckY;
  game.shotMode = false; // show the ghost preview and pending beam
  game.bannerText = 'Build mode — click a second point to bolt the girder.';
}

function buildResultScene(game) {
  game.loadChallenge('rocket');
  // A rocket cart: plank chassis, motor wheels, rocket and balloon.
  const chassis = addBody(game, 'plank', 420, GROUND_Y - 70, -0.18);
  const wheelA = addBody(game, 'motor', 370, GROUND_Y - 34);
  const wheelB = addBody(game, 'motor', 470, GROUND_Y - 34);
  const rocket = addBody(game, 'rocket', 420, GROUND_Y - 130, -0.3);
  const balloon = addBody(game, 'balloon', 500, GROUND_Y - 180);
  connectParticles(game.world, wheelA.particles[0], chassis.particles[2], 'strut');
  connectParticles(game.world, wheelB.particles[0], chassis.particles[3], 'strut');
  connectParticles(game.world, rocket.particles[2], chassis.particles[0], 'strut');
  connectParticles(game.world, rocket.particles[3], chassis.particles[1], 'strut');
  connectParticles(game.world, balloon.particles[0], chassis.particles[1], 'rope');
  addBody(game, 'crate', 1010, GROUND_Y - 26);
  addBody(game, 'crate', 1010, GROUND_Y - 78);
  addBody(game, 'barrel', 1090, GROUND_Y - 24);
  setBuildMode(game, 'test');
  game.rocketsFiring = true;
  runTicks(game, 42, () => game.applyRocketThrust(0.9, -1.05));
  game.bannerText = 'Rocket Run — airborne and climbing!';
}

export function buildVariantScene(game, variant) {
  if (variant === 'v1') {
    game.loadChallenge('free');
    addBody(game, 'crate', 500, GROUND_Y - 26);
    addBody(game, 'crate', 500, GROUND_Y - 78);
    addBody(game, 'crate', 552, GROUND_Y - 26);
    addBody(game, 'plank', 526, GROUND_Y - 112);
    addBody(game, 'barrel', 640, GROUND_Y - 24);
    const balloon = addBody(game, 'balloon', 760, GROUND_Y - 160);
    const crate = addBody(game, 'crate', 760, GROUND_Y - 70);
    connectParticles(game.world, balloon.particles[0], crate.particles[0], 'rope');
    setBuildMode(game, 'test');
    runTicks(game, 80);
  } else if (variant === 'v2') {
    game.loadChallenge('bridge');
    buildTrussBridge(game);
    setBuildMode(game, 'test');
    game.cart.x = 470;
    runTicks(game, 120);
  } else if (variant === 'v3') {
    buildResultScene(game);
  } else if (variant === 'v4') {
    buildCollapseScene(game);
  } else {
    buildCoverScene(game);
  }
}
