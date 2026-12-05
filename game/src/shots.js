// Screenshot scenes behind ?shot=start|play|voyage|end. The play scene
// steers the real ship with a simple pilot — aim at the nearest unscanned
// site, burn, drift, then hold scan range. The start, voyage and end scenes
// set the run's state directly (the pilot flies the voyage part-way first),
// and every scene is then drawn by the game's own rendering code, so each
// frame is a real render of the real game, and the same seed always gives
// the same frame.

import { STEP } from './config.js';
import { stepShip } from './ship.js';
import { stepSurvey, nearestSite, EVENT_OVER } from './survey.js';
import { spawnScanRing, spawnDiscoveryBurst, stepEffects } from './effects.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

function pilotInput(run) {
  const target = nearestSite(run, Infinity);
  const input = { left: false, right: false, thrust: false, scan: false, start: false };
  if (!target) return input;
  const dx = target.x - run.ship.x;
  const dy = target.y - run.ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  let diff = want - run.ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (diff > 0.09) input.right = true;
  else if (diff < -0.09) input.left = true;
  const speed = Math.hypot(run.ship.vx, run.ship.vy);
  if (Math.abs(diff) < 0.5 && dist > target.radius + 90) input.thrust = true;
  if (dist < target.radius + 150 && speed < 130) input.thrust = Math.abs(diff) < 0.4;
  input.scan = dist < 240;
  return input;
}

function runScene(run, seconds, effects) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilotInput(run);
    const burn = stepShip(run.ship, input, STEP, run.fuel);
    run.fuel = Math.max(0, run.fuel - burn);
    const before = run.found;
    const events = stepSurvey(run, STEP, input.scan);
    if (run.scanSite && i % 14 === 0) spawnScanRing(effects, run.scanSite.x, run.scanSite.y);
    if (run.found > before && run.lastFound) {
      const site = run.world.sites.find((s) => s.name === run.lastFound.name);
      if (site) spawnDiscoveryBurst(effects, site.x, site.y);
    }
    stepEffects(effects, STEP);
    if (events & EVENT_OVER) break;
  }
}

export function stageShot(name, run, effects) {
  if (name === 'play') {
    // Piloted survey in one-second chunks, stopped while the run is mid-flow:
    // three sites found, the log filled, a discovery banner still warm, and
    // the ship already travelling toward the next world.
    for (let chunk = 0; chunk < 110 && run.found < 3 && !run.over; chunk += 1) {
      runScene(run, 1, effects);
    }
    runScene(run, 1.2, effects);
    run.scanSite = null;
    run.foundFlash = Math.max(run.foundFlash, 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'voyage') {
    // A different region, late in the run: five sites already in the log, the
    // ship crossing toward the Ember Nursery in the red-gold nebula — a scene
    // the cover and the survey shot never show.
    for (let chunk = 0; chunk < 130 && run.found < 5 && !run.over; chunk += 1) {
      runScene(run, 1, effects);
    }
    const ship = run.ship;
    ship.x = 2700;
    ship.y = 2000;
    ship.vx = 120;
    ship.vy = 60;
    ship.angle = Math.atan2(2080 - ship.y, 2920 - ship.x);
    ship.thrusting = true;
    ship.trail = [];
    for (let i = 0; i < 22; i += 1) {
      ship.trail.push({ x: ship.x - Math.cos(ship.angle) * i * 7, y: ship.y - Math.sin(ship.angle) * i * 7, life: 0.9 - i * 0.03 });
    }
    run.scanSite = null;
    run.foundFlash = 0;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runScene(run, 400, effects);
    if (!run.over) {
      // The pilot is good; if the clock has not ended it, show the tally of
      // a completed chart by finishing the run honestly through the rules:
      run.timeLeft = 0;
      stepSurvey(run, STEP, false);
    }
    run.scanSite = null;
    run.foundFlash = 0;
    return { screen: SCREEN_OVER };
  }
  // start: a living chart with nothing found yet — the ship low in the
  // frame, climbing toward the Singing Field, engine lit, trail behind
  // it, the log still empty. The spot is chosen so the crystal world
  // sits fully inside the frame, clear of the log panel and the title
  // text, with its name plate clear of the ship.
  const ship = run.ship;
  ship.x = 1055;
  ship.y = 2080;
  ship.angle = Math.atan2(2050 - ship.y, 1180 - ship.x);
  ship.thrusting = true;
  for (let i = 0; i < 22; i += 1) {
    ship.trail.push({ x: ship.x - Math.cos(ship.angle) * i * 7, y: ship.y - Math.sin(ship.angle) * i * 7, life: 0.9 - i * 0.03 });
  }
  return { screen: SCREEN_TITLE };
}
