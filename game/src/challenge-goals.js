// Challenges and goals. Free play is always available; each challenge sets
// a terrain, a plain-language goal, and a check the game runs every tick so
// the player sees the exact moment a build succeeds or fails.

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 540; // play field sits above the 104px toolbar

export function createChallengeList() {
  return [
    {
      id: 'free',
      name: 'Free Play',
      goalText: 'Build anything. Press TEST and watch it move.',
      setup: setupFreePlay,
      evaluate: () => ({ done: false, message: '' }),
    },
    {
      id: 'bridge',
      name: 'Bridge Crossing',
      goalText: 'Bridge the harbor gap so the cart reaches the flag.',
      setup: setupBridge,
      evaluate: evaluateBridge,
    },
    {
      id: 'tower',
      name: 'Tower Height',
      goalText: 'Stack a tower past the 9 m line and hold it for 3 seconds.',
      setup: setupTower,
      evaluate: evaluateTower,
    },
    {
      id: 'rocket',
      name: 'Rocket Run',
      goalText: 'Build a vehicle and fly it past the 40 m marker.',
      setup: setupRocketRun,
      evaluate: evaluateRocketRun,
    },
  ];
}

function flatGround(world, x1, x2, y = GROUND_Y) {
  world.terrain.push({ x1, y1: y, x2, y2: y });
}

function setupFreePlay(game) {
  flatGround(game.world, -100, WORLD_WIDTH + 100);
  game.world.anchors.push({ x: 240, y: GROUND_Y }, { x: 1040, y: GROUND_Y });
  game.props.push({ kind: 'sign', x: 640, y: GROUND_Y, text: 'BOLTBAY WORKSHOP' });
}

function setupBridge(game) {
  flatGround(game.world, -100, 430);
  flatGround(game.world, 850, WORLD_WIDTH + 100);
  game.world.terrain.push({ x1: 430, y1: GROUND_Y, x2: 430, y2: GROUND_Y + 120 });
  game.world.terrain.push({ x1: 850, y1: GROUND_Y + 120, x2: 850, y2: GROUND_Y });
  game.world.anchors.push({ x: 430, y: GROUND_Y - 4 }, { x: 850, y: GROUND_Y - 4 });
  game.cart = { x: 170, y: GROUND_Y - 30, vx: 0, active: false, crossed: false };
  game.flag = { x: 1050, y: GROUND_Y };
  game.props.push({ kind: 'sign', x: 240, y: GROUND_Y, text: 'CART START' });
}

function setupTower(game) {
  flatGround(game.world, -100, WORLD_WIDTH + 100);
  game.world.anchors.push({ x: 500, y: GROUND_Y }, { x: 780, y: GROUND_Y });
  game.heightLineY = GROUND_Y - 270; // 9 m at 30 px per metre
  game.holdTimer = 0;
}

function setupRocketRun(game) {
  flatGround(game.world, -100, WORLD_WIDTH + 100);
  game.world.anchors.push({ x: 200, y: GROUND_Y });
  game.distanceMarkerX = 200 + 40 * 24; // 40 m at 24 px per metre
  game.bestDistance = 0;
}

function evaluateBridge(game) {
  if (!game.cart) return { done: false, message: '' };
  if (game.cart.crossed) return { done: true, message: 'CART CROSSED! The bridge held.' };
  if (game.cart.y > GROUND_Y + 60) return { done: false, message: 'The cart fell in the harbor. Strengthen the span and test again.' };
  return { done: false, message: '' };
}

function evaluateTower(game) {
  let top = GROUND_Y;
  for (const p of game.world.particles) top = Math.min(top, p.y - p.radius);
  const heightM = Math.max(0, (GROUND_Y - top) / 30);
  game.towerHeightM = heightM;
  if (top < game.heightLineY) {
    game.holdTimer += 1 / 60;
    if (game.holdTimer >= 3) return { done: true, message: `TOWER HELD at ${heightM.toFixed(1)} m!` };
    return { done: false, message: `Past the line — hold it… ${game.holdTimer.toFixed(1)} / 3 s` };
  }
  game.holdTimer = 0;
  return { done: false, message: `Tower height ${heightM.toFixed(1)} m of 9 m` };
}

function evaluateRocketRun(game) {
  let furthest = 0;
  for (const body of game.bodies) {
    if (body.partId !== 'rocket' && body.partId !== 'motor') continue;
    for (const p of body.particles) furthest = Math.max(furthest, p.x);
  }
  const distM = Math.max(0, (furthest - 200) / 24);
  game.bestDistance = Math.max(game.bestDistance ?? 0, distM);
  if (furthest >= game.distanceMarkerX) return { done: true, message: `PAST 40 m! Best run ${game.bestDistance.toFixed(1)} m` };
  return { done: false, message: `Distance ${game.bestDistance.toFixed(1)} m of 40 m — hold W to fire rockets` };
}

export function evaluateChallengeGoal(game) {
  return game.challenge.evaluate(game);
}
