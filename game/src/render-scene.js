// Rendering for Boltbay Workshop: a harbor workshop at golden hour, parts
// drawn with material texture (pine grain, riveted steel, striped canvas),
// a large labelled build toolbar, and a goal banner the player can read at
// a glance. Everything is drawn from the live physics state, so what the
// screenshots show is exactly what the game simulates.

import { PART_CATALOG, bodyCenter, bodyAngle } from './part-catalog.js';
import { strainColor, drawEffects } from './impact-effects.js';
import { TOOLBAR_HEIGHT } from './build-tools.js';
import { WORLD_WIDTH, WORLD_HEIGHT, GROUND_Y } from './challenge-goals.js';

const SKY_TOP = '#2e5a88';
const SKY_MID = '#7fb2d9';
const SKY_LOW = '#f6c177';

export function drawScene(ctx, game) {
  drawSky(ctx, game);
  drawHarborBackdrop(ctx, game);
  drawWater(ctx, game);
  drawTerrain(ctx, game);
  drawGoalMarkers(ctx, game);
  drawConstraints(ctx, game);
  drawBodies(ctx, game);
  drawCart(ctx, game);
  drawEffects(ctx, game.effects);
  drawGhostPreview(ctx, game);
  drawBuildToolbar(ctx, game);
  drawChallengeBanner(ctx, game);
}

function drawSky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.55, SKY_MID);
  grad.addColorStop(1, SKY_LOW);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // Sun low over the harbor.
  ctx.fillStyle = '#ffe3a3';
  ctx.beginPath();
  ctx.arc(1085, 150, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 227, 163, 0.35)';
  ctx.beginPath();
  ctx.arc(1085, 150, 74, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift slowly with world time.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const cloud of game.clouds) {
    const x = ((cloud.x + game.world.time * cloud.speed) % (WORLD_WIDTH + 240)) - 120;
    drawCloud(ctx, x, cloud.y, cloud.scale);
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.beginPath();
  ctx.arc(x, y, 26 * scale, 0, Math.PI * 2);
  ctx.arc(x + 30 * scale, y + 4 * scale, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x - 30 * scale, y + 5 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawHarborBackdrop(ctx, game) {
  // Distant cranes and warehouse silhouettes.
  ctx.fillStyle = 'rgba(38, 64, 94, 0.55)';
  ctx.fillRect(60, GROUND_Y - 120, 130, 120);
  ctx.fillRect(1090, GROUND_Y - 96, 150, 96);
  ctx.strokeStyle = 'rgba(38, 64, 94, 0.7)';
  ctx.lineWidth = 7;
  for (const cx of [150, 1150]) {
    ctx.beginPath();
    ctx.moveTo(cx, GROUND_Y);
    ctx.lineTo(cx, GROUND_Y - 190);
    ctx.lineTo(cx + 120, GROUND_Y - 190);
    ctx.lineTo(cx + 120, GROUND_Y - 150);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(38, 64, 94, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(300, GROUND_Y - 70);
  ctx.lineTo(620, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, game) {
  ctx.fillStyle = '#2f6f8f';
  ctx.fillRect(0, GROUND_Y + 26, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = GROUND_Y + 40 + i * 6;
    const offset = Math.sin(game.world.time * 1.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(430 + offset, y);
    ctx.lineTo(850 + offset, y);
    ctx.stroke();
  }
}

function drawTerrain(ctx, game) {
  for (const seg of game.world.terrain) {
    ctx.strokeStyle = '#5d4a33';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1 + 7);
    ctx.lineTo(seg.x2, seg.y2 + 7);
    ctx.stroke();
    ctx.strokeStyle = '#8a6f4d';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
  }
  // Bolt pads the player can anchor to.
  for (const anchor of game.world.anchors) {
    ctx.fillStyle = '#d9d9d9';
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const prop of game.props) {
    if (prop.kind === 'sign') drawSign(ctx, prop);
  }
}

function drawSign(ctx, prop) {
  ctx.fillStyle = '#6b4f2e';
  ctx.fillRect(prop.x - 4, prop.y - 56, 8, 56);
  ctx.fillStyle = '#a87c4f';
  ctx.fillRect(prop.x - 96, prop.y - 92, 192, 38);
  ctx.fillStyle = '#2b1d0e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(prop.text, prop.x, prop.y - 67);
}

function drawGoalMarkers(ctx, game) {
  if (game.flag) {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(game.flag.x, game.flag.y);
    ctx.lineTo(game.flag.x, game.flag.y - 84);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(game.flag.x, game.flag.y - 84);
    ctx.lineTo(game.flag.x + 42, game.flag.y - 72);
    ctx.lineTo(game.flag.x, game.flag.y - 60);
    ctx.closePath();
    ctx.fill();
  }
  if (game.heightLineY) {
    ctx.strokeStyle = '#ffe3a3';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(430, game.heightLineY);
    ctx.lineTo(850, game.heightLineY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe3a3';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('9 m', 856, game.heightLineY + 6);
  }
  if (game.distanceMarkerX) {
    ctx.strokeStyle = '#ffe3a3';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(game.distanceMarkerX, GROUND_Y);
    ctx.lineTo(game.distanceMarkerX, GROUND_Y - 220);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe3a3';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('40 m', game.distanceMarkerX, GROUND_Y - 232);
  }
}

function drawConstraints(ctx, game) {
  for (const c of game.world.constraints) {
    if (c.broken) continue;
    if (c.bodyId >= 0) continue; // internal body links are drawn as the body
    if (c.kind === 'rope') {
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = strainColor(c.strain);
      ctx.lineWidth = 9;
    }
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.stroke();
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.arc(c.a.x, c.a.y, 5, 0, Math.PI * 2);
    ctx.arc(c.b.x, c.b.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBodies(ctx, game) {
  for (const body of game.bodies) drawBody(ctx, body, game);
}

function drawBody(ctx, body, game) {
  const center = bodyCenter(body);
  const angle = bodyAngle(body);
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(angle);
  if (body.kind === 'box') drawBoxBody(ctx, body);
  else if (body.kind === 'rocket') drawRocketBody(ctx, body, game);
  else drawDiscBody(ctx, body);
  ctx.restore();
}

function drawBoxBody(ctx, body) {
  const w = body.w;
  const h = body.h;
  if (body.material === 'steel') {
    ctx.fillStyle = '#7d8ca3';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#5b6a82';
    ctx.fillRect(-w / 2, -h / 2, w, 4);
    ctx.fillRect(-w / 2, h / 2 - 4, w, 4);
    ctx.fillStyle = '#e8edf5';
    for (const rx of [-w / 2 + 10, 0, w / 2 - 10]) {
      ctx.beginPath();
      ctx.arc(rx, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#c99a5b';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(138, 90, 43, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -h / 6);
    ctx.lineTo(w / 2 - 4, -h / 6);
    ctx.moveTo(-w / 2 + 4, h / 6);
    ctx.lineTo(w / 2 - 4, h / 6);
    ctx.stroke();
    if (body.partId === 'crate') {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.moveTo(w / 2, -h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.stroke();
    }
  }
}

function drawDiscBody(ctx, body) {
  const r = body.radius;
  if (body.partId === 'balloon') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(0, -6, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6c177';
    ctx.beginPath();
    ctx.arc(0, -6, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-8, r - 6, 16, 10);
    return;
  }
  if (body.partId === 'barrel') {
    ctx.fillStyle = '#9a6a3a';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d3d1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
    return;
  }
  if (body.partId === 'bomb') {
    ctx.fillStyle = '#2f2f38';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -r - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B', 0, 5);
    return;
  }
  // Wheels.
  ctx.fillStyle = '#26262e';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body.partId === 'motor' ? '#e8b53a' : '#c9ced6';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
    ctx.stroke();
  }
}

function drawRocketBody(ctx, body, game) {
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(12, -8);
  ctx.lineTo(12, 20);
  ctx.lineTo(-12, 20);
  ctx.lineTo(-12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2f2f2';
  ctx.beginPath();
  ctx.arc(0, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d8ca3';
  ctx.fillRect(-16, 14, 7, 12);
  ctx.fillRect(9, 14, 7, 12);
  if (game.rocketsFiring) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-8, 22);
    ctx.lineTo(0, 52 + Math.sin(game.world.time * 40) * 8);
    ctx.lineTo(8, 22);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCart(ctx, game) {
  if (!game.cart) return;
  const cart = game.cart;
  ctx.save();
  ctx.translate(cart.x, cart.y);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-34, -22, 68, 24);
  ctx.fillStyle = '#c99a5b';
  ctx.fillRect(-30, -38, 60, 18);
  ctx.fillStyle = '#26262e';
  for (const wx of [-22, 22]) {
    ctx.beginPath();
    ctx.arc(wx, 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.arc(wx, 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#26262e';
  }
  ctx.restore();
}

function drawGhostPreview(ctx, game) {
  if (game.mode !== 'build' || game.shotMode) return;
  const build = game.build;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(build.ghostX, build.ghostY);
  ctx.rotate(build.angle);
  ctx.fillStyle = '#ffffff';
  if (build.selectedPart === 'plank' || build.selectedPart === 'girder') ctx.fillRect(-75, -8, 150, 16);
  else if (build.selectedPart === 'crate') ctx.fillRect(-26, -26, 52, 52);
  else {
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (build.pendingAnchor) {
    ctx.strokeStyle = '#ffe3a3';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(build.pendingAnchor.x, build.pendingAnchor.y);
    ctx.lineTo(build.ghostX, build.ghostY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawBuildToolbar(ctx, game) {
  const top = WORLD_HEIGHT - TOOLBAR_HEIGHT;
  ctx.fillStyle = 'rgba(24, 30, 44, 0.94)';
  ctx.fillRect(0, top, WORLD_WIDTH, TOOLBAR_HEIGHT);
  ctx.fillStyle = '#f6c177';
  ctx.fillRect(0, top, WORLD_WIDTH, 4);
  const slotW = 86;
  PART_CATALOG.forEach((part, i) => {
    const x = 14 + i * slotW;
    const selected = game.build.selectedPart === part.id;
    ctx.fillStyle = selected ? '#f6c177' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, top + 12, slotW - 10, 62);
    ctx.fillStyle = '#e8edf5';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(part.name, x + (slotW - 10) / 2, top + 92);
    drawToolbarIcon(ctx, part.id, x + (slotW - 10) / 2, top + 42);
  });
  // Mode buttons on the right.
  drawModeButton(ctx, 1064, top + 14, 96, 34, game.mode === 'build' ? '▶ TEST' : '✎ BUILD', game.mode !== 'build');
  drawModeButton(ctx, 1064, top + 56, 96, 34, '↺ RESET', false);
}

function drawModeButton(ctx, x, y, w, h, label, active) {
  ctx.fillStyle = active ? '#58b368' : '#3d5a80';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
}

function drawToolbarIcon(ctx, partId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  switch (partId) {
    case 'crate':
      ctx.fillStyle = '#c99a5b';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeStyle = '#8a5a2b';
      ctx.strokeRect(-16, -16, 32, 32);
      break;
    case 'plank':
      ctx.fillStyle = '#c99a5b';
      ctx.fillRect(-24, -6, 48, 12);
      break;
    case 'girder':
      ctx.fillStyle = '#7d8ca3';
      ctx.fillRect(-24, -6, 48, 12);
      break;
    case 'rope':
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.quadraticCurveTo(0, 14, 22, -10);
      ctx.stroke();
      break;
    case 'wheel':
    case 'motor':
      ctx.fillStyle = '#26262e';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = partId === 'motor' ? '#e8b53a' : '#c9ced6';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'balloon':
      ctx.fillStyle = '#e4572e';
      ctx.beginPath();
      ctx.arc(0, -4, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rocket':
      ctx.fillStyle = '#d64541';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(9, 12);
      ctx.lineTo(-9, 12);
      ctx.closePath();
      ctx.fill();
      break;
    case 'barrel':
      ctx.fillStyle = '#9a6a3a';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bomb':
      ctx.fillStyle = '#2f2f38';
      ctx.beginPath();
      ctx.arc(0, 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, -14, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bolt':
      ctx.fillStyle = '#d9d9d9';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'erase':
      ctx.fillStyle = '#f2a7bb';
      ctx.fillRect(-16, -9, 32, 18);
      break;
    default:
      break;
  }
  ctx.restore();
}

export function drawChallengeBanner(ctx, game) {
  ctx.fillStyle = 'rgba(24, 30, 44, 0.88)';
  ctx.fillRect(0, 0, WORLD_WIDTH, 64);
  ctx.fillStyle = '#f6c177';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BOLTBAY WORKSHOP — ${game.challenge.name}`, 18, 30);
  ctx.fillStyle = '#e8edf5';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(game.bannerText || game.challenge.goalText, 18, 54);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.mode === 'build' ? '#f6c177' : '#58b368';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(game.mode === 'build' ? 'BUILD MODE' : 'TESTING…', WORLD_WIDTH - 18, 30);
  ctx.fillStyle = '#e8edf5';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click: place · R: rotate · Space: test · C: challenge · B: pop · A/D: drive', WORLD_WIDTH - 18, 54);
  if (game.goalDone) {
    ctx.fillStyle = 'rgba(88, 179, 104, 0.92)';
    ctx.fillRect(WORLD_WIDTH / 2 - 300, 84, 600, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.bannerText, WORLD_WIDTH / 2, 122);
  }
}
