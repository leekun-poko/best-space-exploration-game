// The star chart itself: nine named sites worth reaching, the storms that
// punish a careless route, and the starfield behind everything. All names,
// descriptions and discovery texts are original to this game.

import { WORLD } from './config.js';
import { makeRandom, range } from './random.js';

export const SITE_KINDS = {
  LUSH: 'lush',
  VOLCANIC: 'volcanic',
  FROZEN: 'frozen',
  RING: 'ring',
  BEACON: 'beacon',
  RUIN: 'ruin',
  OCEAN: 'ocean',
  CRYSTAL: 'crystal',
  NEBULA: 'nebula',
};

// kind, name, x, y, radius, data value, one-line promise shown before a visit
const SITE_TABLE = [
  [SITE_KINDS.LUSH, 'Verdance', 620, 520, 92, 30, 'A green world breathing under pearl clouds'],
  [SITE_KINDS.VOLCANIC, 'Cindervault', 1420, 340, 82, 25, 'A cracked world with rivers of light'],
  [SITE_KINDS.RING, 'The Hollow Choir', 2280, 480, 96, 40, 'A ring station that still sings to no one'],
  [SITE_KINDS.FROZEN, 'Pale Shepherd', 3080, 360, 88, 30, 'An ice giant watched by seven small moons'],
  [SITE_KINDS.OCEAN, 'Morrow Deep', 760, 1420, 94, 35, 'An ocean world with no shore anywhere'],
  [SITE_KINDS.BEACON, 'The First Lantern', 1800, 1250, 48, 20, 'An ancient beacon, lit before any living map'],
  [SITE_KINDS.RUIN, 'Glass Ruins of Aro', 2620, 1480, 84, 45, 'A city melted into glass, still holding its shape'],
  [SITE_KINDS.CRYSTAL, 'The Singing Field', 1180, 2050, 90, 35, 'Crystals that hum when starlight crosses them'],
  [SITE_KINDS.NEBULA, 'Ember Nursery', 2920, 2080, 118, 50, 'A nursery of new stars inside a red-gold nebula'],
];

// What a completed scan finds. `effect` is read by the survey rules:
// fuel+ refills the tank, warp opens the Lantern lane, data+ pays bonus
// data, shield hardens the hull against storms.
export const DISCOVERIES = {
  lush: { title: 'Breath of Verdance', body: 'Forests under pearl cloud. The air samples read clean: this world could hold a colony.', effect: 'data' },
  volcanic: { title: 'Fuel of Cindervault', body: 'The lava rivers carry burnable crystal. Scoops full: the tank breathes again.', effect: 'fuel+' },
  ring: { title: 'Choir Recording', body: 'The ring was a relay. Its last song is a star chart fragment no archive holds.', effect: 'data+' },
  frozen: { title: 'Shepherd Archive', body: 'Under the ice, a frozen sea — and in it, lights that move against the current.', effect: 'data' },
  ocean: { title: 'Voice in the Deep', body: 'Sonar answers sonar, in a rhythm too even to be weather. Logged, sealed, priceless.', effect: 'data+' },
  beacon: { title: 'Lantern Wake', body: 'The beacon recognises the ship and opens its old road: warp lanes are now charted.', effect: 'warp' },
  ruin: { title: 'Glass Library', body: 'Every melted wall is a page. The survey drones copy a library written in light.', effect: 'data+' },
  crystal: { title: 'Resonant Hull Song', body: 'The crystals tune themselves to the hull and sing it stronger. Plating reinforced.', effect: 'shield' },
  nebula: { title: 'First Light Census', body: 'A census of stars being born, counted one by one. The crown of the whole survey.', effect: 'data+' },
};

export function buildWorld(seed) {
  const next = makeRandom(seed);
  const sites = SITE_TABLE.map(([kind, name, x, y, radius, data, hint], index) => ({
    id: index,
    kind,
    name,
    x: x + range(next, -40, 40),
    y: y + range(next, -30, 30),
    radius,
    data,
    hint,
    scanned: false,
    scanProgress: 0,
    wobble: range(next, 0, Math.PI * 2),
  }));
  const storms = [
    { x: 1050, y: 880, radius: 210, name: 'Radiant Squall' },
    { x: 2250, y: 1020, radius: 240, name: 'The Bruise' },
    { x: 2050, y: 1880, radius: 200, name: 'Ashen Veil' },
  ];
  const stars = [];
  for (let i = 0; i < 950; i += 1) {
    stars.push({ x: next() * WORLD.width, y: next() * WORLD.height, r: range(next, 0.6, 2.6), tw: range(next, 0, Math.PI * 2) });
  }
  const nebulae = [
    { x: 2920, y: 2080, radius: 420, hue: 'rgba(255, 120, 80,' },
    { x: 500, y: 1900, radius: 360, hue: 'rgba(90, 140, 255,' },
    { x: 2100, y: 300, radius: 380, hue: 'rgba(150, 90, 255,' },
    { x: 1500, y: 1300, radius: 300, hue: 'rgba(60, 220, 200,' },
  ];
  // Foreground depth: drifting rocks between the stars and the worlds, and
  // a fine dust that hangs in front of everything, faintly lit.
  const rocks = [];
  for (let i = 0; i < 26; i += 1) {
    const verts = [];
    const n = 7 + Math.floor(next() * 3);
    for (let v = 0; v < n; v += 1) verts.push(range(next, 0.62, 1));
    rocks.push({ x: next() * WORLD.width, y: next() * WORLD.height, r: range(next, 9, 30), rot: range(next, 0, Math.PI * 2), verts });
  }
  const dust = [];
  for (let i = 0; i < 130; i += 1) {
    dust.push({ x: next() * WORLD.width, y: next() * WORLD.height, r: range(next, 0.8, 2.2), a: range(next, 0.04, 0.13) });
  }
  return { sites, storms, stars, nebulae, rocks, dust, seed };
}
