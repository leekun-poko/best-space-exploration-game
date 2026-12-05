// The survey rules: the run state, scanning, discovery effects, storms and
// the clock. A discovery is never just points — fuel, a warp lane, a chart
// reveal and a hardened hull each change what the next move should be.

import { RUN, SHIP } from './config.js';
import { DISCOVERIES } from './world.js';
import { createShip } from './ship.js';

export const EVENT_FOUND = 1;
export const EVENT_OVER = 2;

export function createRun(world) {
  return {
    world,
    ship: createShip(),
    fuel: RUN.startFuel,
    hull: RUN.startHull,
    data: 0,
    found: 0,
    timeLeft: RUN.sols,
    shielded: false,
    warpKnown: false,
    chartKnown: false,
    log: [{ title: 'Survey begins', body: 'Nine sites on the chart. Bring back what they hold.' }],
    lastFound: null,
    foundFlash: 0,
    scanSite: null,
    over: false,
    won: false,
    stormWarn: '',
  };
}

function addLog(run, title, body) {
  run.log.unshift({ title, body });
  if (run.log.length > 6) run.log.pop();
}

function applyDiscovery(run, site) {
  const found = DISCOVERIES[site.kind];
  site.scanned = true;
  run.found += 1;
  let gained = site.data;
  if (found.effect === 'fuel+') run.fuel = Math.min(100, run.fuel + 35);
  if (found.effect === 'data+') gained += 15;
  if (found.effect === 'warp') run.warpKnown = true;
  if (found.effect === 'shield') run.shielded = true;
  run.data += gained;
  run.lastFound = { name: site.name, title: found.title, body: found.body, gained };
  run.foundFlash = 3.2;
  addLog(run, `${found.title} — ${site.name}`, found.body);
  return EVENT_FOUND;
}

export function nearestSite(run, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of run.world.sites) {
    if (site.scanned) continue;
    const dist = Math.hypot(site.x - run.ship.x, site.y - run.ship.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best;
}

export function stepSurvey(run, dt, scanning) {
  let events = 0;
  run.timeLeft -= dt;
  if (run.foundFlash > 0) run.foundFlash -= dt;
  // Storms bite the hull of an unshielded ship that lingers inside them.
  run.stormWarn = '';
  for (const storm of run.world.storms) {
    const dist = Math.hypot(storm.x - run.ship.x, storm.y - run.ship.y);
    if (dist < storm.radius) {
      run.stormWarn = storm.name;
      if (!run.shielded) run.hull -= 5.5 * dt;
    }
  }
  // Scanning: hold position inside scan range of an unscanned site.
  const target = nearestSite(run, SHIP.scanRange + 60);
  run.scanSite = null;
  if (target && scanning) {
    target.scanProgress += dt / 1.6;
    run.scanSite = target;
    if (target.scanProgress >= 1) {
      target.scanProgress = 0;
      run.scanSite = null;
      events |= applyDiscovery(run, target);
    }
  } else if (target) {
    target.scanProgress = Math.max(0, target.scanProgress - dt * 0.5);
  }
  // Warp: a charted Lantern lane lets the ship jump home-ward (to the chart
  // centre) for a flat fuel cost, which rewrites the endgame route.
  if (run.warpKnown && run.fuel <= 0.5 && run.found < RUN.goalSites) {
    // Out of fuel with a known lane: drift home on the lane, slowly.
    run.ship.x += (1800 - run.ship.x) * dt * 0.4;
    run.ship.y += (1250 - run.ship.y) * dt * 0.4;
  }
  if (run.found >= RUN.goalSites) {
    run.over = true;
    run.won = true;
    events |= EVENT_OVER;
  } else if (run.timeLeft <= 0 || run.hull <= 0 || (run.fuel <= 0 && Math.hypot(run.ship.vx, run.ship.vy) < 4 && !run.warpKnown)) {
    run.over = true;
    events |= EVENT_OVER;
  }
  return events;
}

export function scoreOf(run) {
  return run.data * 10 + run.found * 250 + Math.round(run.fuel) * 2 + Math.round(run.hull);
}
