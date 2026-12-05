// Starfall Survey — entry point. Wires the chart, the ship, the survey
// rules and the renderer together, runs the fixed-step loop, and stages the
// deterministic screenshot scenes when ?shot= is present.

import { STEP, BEST_KEY } from './config.js';
import { buildWorld } from './world.js';
import { createInput } from './input.js';
import { stepShip } from './ship.js';
import { createRun, stepSurvey, EVENT_FOUND, EVENT_OVER } from './survey.js';
import { createEffects, spawnScanRing, spawnDiscoveryBurst, stepEffects } from './effects.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;

let world = buildWorld(seed);
let run = createRun(world);
run.effects = createEffects();
let screen = SCREEN_TITLE;
let best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, run, run.effects);
  screen = staged.screen;
  renderer.draw(run, screen, 2.4);
  status.textContent = `Starfall Survey screenshot scene: ${shot}`;
} else {
  const input = createInput();
  const audio = createAudio();
  let last = performance.now();
  let acc = 0;
  let elapsed = 0;
  let scanTick = 0;

  function reset() {
    world = buildWorld(seed);
    run = createRun(world);
    run.effects = createEffects();
    screen = SCREEN_PLAY;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    elapsed += dt;
    while (acc >= STEP) {
      acc -= STEP;
      if (screen === SCREEN_TITLE) {
        if (input.start) { input.start = false; reset(); audio.pad(); }
      } else if (screen === SCREEN_OVER) {
        if (input.start) { input.start = false; screen = SCREEN_TITLE; }
      } else {
        const burn = stepShip(run.ship, input, STEP, run.fuel);
        run.fuel = Math.max(0, run.fuel - burn);
        const before = run.found;
        const events = stepSurvey(run, STEP, input.scan);
        if (run.scanSite) {
          scanTick += STEP;
          if (scanTick > 0.22) { scanTick = 0; spawnScanRing(run.effects, run.scanSite.x, run.scanSite.y); audio.scan(); }
        }
        if (run.found > before) {
          const site = run.world.sites.find((s) => s.name === (run.lastFound && run.lastFound.name));
          if (site) spawnDiscoveryBurst(run.effects, site.x, site.y);
          audio.found();
        }
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          const score = run.data * 10 + run.found * 250 + Math.round(run.fuel) * 2 + Math.round(run.hull);
          if (score > best) { best = score; localStorage.setItem(BEST_KEY, String(best)); }
        }
        stepEffects(run.effects, STEP);
      }
    }
    renderer.draw(run, screen, elapsed);
    if (screen === SCREEN_PLAY) {
      status.textContent = `Fuel ${Math.round(run.fuel)}, hull ${Math.round(run.hull)}, data ${run.data}, found ${run.found} of 9 sites`;
    }
  }
  requestAnimationFrame(frame);
}
