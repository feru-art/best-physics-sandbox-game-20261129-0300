// Force made visible: dust puffs where parts land, sparks where steel
// breaks, and beam colours that run green to red as strain grows. The
// player reads weight and stress from these effects before anything fails.

export function createEffectField() {
  return { puffs: [], sparks: [], rings: [] };
}

export function spawnDustPuff(field, x, y, strength, random) {
  const count = Math.min(10, 3 + Math.floor(strength / 120));
  for (let i = 0; i < count; i++) {
    field.puffs.push({
      x: x + (random() - 0.5) * 26,
      y: y - random() * 6,
      vx: (random() - 0.5) * 90,
      vy: -20 - random() * 60,
      r: 5 + random() * 9,
      life: 0.55 + random() * 0.4,
      age: 0,
    });
  }
}

export function spawnBreakSparks(field, x, y, random) {
  for (let i = 0; i < 12; i++) {
    const angle = random() * Math.PI * 2;
    const speed = 120 + random() * 260;
    field.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.35 + random() * 0.3,
      age: 0,
    });
  }
  field.rings.push({ x, y, r: 4, life: 0.3, age: 0 });
}

export function spawnPopRing(field, x, y) {
  field.rings.push({ x, y, r: 8, life: 0.45, age: 0, pop: true });
}

export function updateEffects(field, dt) {
  for (const p of field.puffs) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy -= 30 * dt;
    p.r += 14 * dt;
  }
  for (const s of field.sparks) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 900 * dt;
  }
  for (const r of field.rings) {
    r.age += dt;
    r.r += (r.pop ? 520 : 260) * dt;
  }
  field.puffs = field.puffs.filter((p) => p.age < p.life);
  field.sparks = field.sparks.filter((s) => s.age < s.life);
  field.rings = field.rings.filter((r) => r.age < r.life);
}

export function strainColor(strain) {
  const t = Math.min(1, Math.abs(strain) / 0.3);
  if (t < 0.45) return '#58b368';
  if (t < 0.75) return '#e8b53a';
  return '#e4572e';
}

export function drawEffects(ctx, field) {
  for (const p of field.puffs) {
    const alpha = 0.32 * (1 - p.age / p.life);
    ctx.fillStyle = `rgba(214, 196, 168, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  for (const s of field.sparks) {
    ctx.globalAlpha = 1 - s.age / s.life;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const r of field.rings) {
    ctx.strokeStyle = r.pop ? 'rgba(255, 140, 66, 0.8)' : 'rgba(255, 209, 102, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}
