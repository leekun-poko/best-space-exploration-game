// Every tuning number and colour for Starfall Survey in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, and the star chart itself is a much larger world the camera roams.

export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 15,
  thrust: 300,
  drag: 0.55,
  maxSpeed: 430,
  turnRate: 3.6,
  fuelUse: 3.4, // fuel per second at full thrust
  scanRange: 190,
};

export const RUN = {
  sols: 240, // seconds on the clock: one survey run
  startFuel: 100,
  startHull: 100,
  goalSites: 9,
};

export const PALETTE = {
  space: '#070a1c',
  spaceDeep: '#04050f',
  panel: 'rgba(10, 16, 38, 0.88)',
  panelEdge: '#3d5a99',
  text: '#eef3ff',
  muted: '#93a5cc',
  accent: '#ffd166',
  fuel: '#ffb454',
  hull: '#7ee08a',
  data: '#6ee7ff',
  danger: '#ff6b6b',
  scan: '#8ef6ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'starfall-survey.best';
