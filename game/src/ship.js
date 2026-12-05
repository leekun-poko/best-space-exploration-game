// The survey ship Kestrel: thrust, drift and fuel. Movement is Newtonian on
// purpose — the ship keeps its velocity, so a good pilot plans the burn and
// lets the drift carry the survey, which is where the fuel decisions live.

import { SHIP, WORLD } from './config.js';

export function createShip() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2 + 420,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    trail: [],
  };
}

export function stepShip(ship, input, dt, fuel) {
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  ship.thrusting = false;
  if (input.thrust && fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.thrusting = true;
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The chart has soft edges: the ship slides along them instead of leaving.
  ship.x = Math.min(WORLD.width - 30, Math.max(30, ship.x));
  ship.y = Math.min(WORLD.height - 30, Math.max(30, ship.y));
  ship.trail.push({ x: ship.x, y: ship.y, life: 0.9 });
  if (ship.trail.length > 46) ship.trail.shift();
  for (const point of ship.trail) point.life -= dt;
  ship.trail = ship.trail.filter((point) => point.life > 0);
  return ship.thrusting ? SHIP.fuelUse * dt : 0;
}
