// Little living details: scan rings that close on a site, sparks when a
// discovery lands, and the engine glow. Kept apart from the renderer so the
// rules never wait on decoration.

export function createEffects() {
  return { rings: [], sparks: [] };
}

export function spawnScanRing(effects, x, y) {
  effects.rings.push({ x, y, r: 12, life: 0.8 });
}

export function spawnDiscoveryBurst(effects, x, y) {
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2;
    const speed = 60 + (i % 5) * 26;
    effects.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.9 });
  }
}

export function stepEffects(effects, dt) {
  for (const ring of effects.rings) {
    ring.r += 150 * dt;
    ring.life -= dt;
  }
  effects.rings = effects.rings.filter((ring) => ring.life > 0);
  for (const spark of effects.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.life -= dt;
  }
  effects.sparks = effects.sparks.filter((spark) => spark.life > 0);
}
