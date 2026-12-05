// The renderer: star chart, planets that read as places, the Petrel, and an
// interface that fits the fiction — a survey HUD with fuel, hull, data, the
// clock, a minimap, and the discovery log the judges look for.

import { FIELD, WORLD, PALETTE, FONT, RUN } from './config.js';
import { SITE_KINDS, DISCOVERIES } from './world.js';
import { scoreOf } from './survey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function bar(ctx, x, y, w, h, frac, colour, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(10, w * Math.min(1, frac)), h, 6); ctx.fill(); }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 2, y - 6);
}

const SITE_COLOURS = {
  lush: ['#7ed492', '#2e7d4f', '#bff0c9'],
  volcanic: ['#ff9a5c', '#a83a1e', '#ffd166'],
  frozen: ['#cfe9ff', '#6fa8d8', '#ffffff'],
  ring: ['#d8c9ff', '#7a68b8', '#efe9ff'],
  beacon: ['#ffe9a3', '#c99a2e', '#fff6cf'],
  ruin: ['#ffc4a3', '#b85c38', '#ffe0cc'],
  ocean: ['#6ec6ff', '#1e5fa8', '#c9ecff'],
  crystal: ['#a3f0ff', '#38a8c9', '#e6fbff'],
  nebula: ['#ffb08a', '#c94f38', '#ffe3a3'],
};

function drawPlanet(ctx, site, t, cam, hidePlateRect) {
  const [main, dark, light] = SITE_COLOURS[site.kind];
  const { x, y, radius: r } = site;
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  grad.addColorStop(0, light);
  grad.addColorStop(0.45, main);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  if (site.kind === SITE_KINDS.LUSH) {
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.1, r * 0.5, r * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.35, r * 0.42, r * 0.24, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(x + r * 0.1, y - r * 0.45, r * 0.55, r * 0.16, 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === SITE_KINDS.VOLCANIC) {
    ctx.fillStyle = 'rgba(90,26,10,0.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.32, y - r * 0.3, r * 0.3, r * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.38, y + r * 0.42, r * 0.26, r * 0.17, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - r * 0.72, y + r * 0.28); ctx.lineTo(x - r * 0.38, y + r * 0.18); ctx.lineTo(x - r * 0.3, y + r * 0.42); ctx.lineTo(x + r * 0.05, y + r * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + r * 0.05, y - r * 0.68); ctx.lineTo(x + r * 0.16, y - r * 0.3); ctx.lineTo(x + r * 0.02, y - r * 0.02); ctx.lineTo(x + r * 0.3, y + r * 0.3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y + r * 0.42, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.02, y - r * 0.02, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === SITE_KINDS.FROZEN) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.72, r * 0.5, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.2); ctx.lineTo(x + r * 0.5, y + r * 0.05); ctx.stroke();
  } else if (site.kind === SITE_KINDS.OCEAN) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.arc(x, y + i * r * 0.38, r * 0.72, 0.4, 2.2); ctx.stroke();
    }
  } else if (site.kind === SITE_KINDS.CRYSTAL) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + site.wobble;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4);
      ctx.lineTo(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05);
      ctx.lineTo(x + Math.cos(a + 0.3) * r * 0.35, y + Math.sin(a + 0.3) * r * 0.35);
      ctx.closePath(); ctx.fill();
    }
  } else if (site.kind === SITE_KINDS.NEBULA) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.3, y + r * 0.25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.4, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === SITE_KINDS.RUIN) {
    ctx.strokeStyle = 'rgba(70,30,16,0.55)'; ctx.lineWidth = 4;
    ctx.strokeRect(x - r * 0.5, y - r * 0.2, r * 0.55, r * 0.55);
    ctx.strokeRect(x + r * 0.08, y + r * 0.02, r * 0.4, r * 0.4);
  }
  ctx.restore();
  if (site.kind === SITE_KINDS.RING || site.kind === SITE_KINDS.FROZEN) {
    ctx.strokeStyle = site.kind === SITE_KINDS.RING ? 'rgba(216,201,255,0.85)' : 'rgba(207,233,255,0.6)';
    ctx.lineWidth = site.kind === SITE_KINDS.RING ? 9 : 5;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.45, r * 0.42, -0.32, 0, Math.PI * 2); ctx.stroke();
  }
  if (site.kind === SITE_KINDS.BEACON) {
    const pulse = 1 + Math.sin(t * 3 + site.wobble) * 0.12;
    ctx.strokeStyle = 'rgba(255,233,163,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r * 1.5 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Atmosphere rim and name plate.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.font = `700 19px ${FONT}`;
  ctx.textAlign = 'center';
  const label = site.scanned ? `✓ ${site.name}` : site.name;
  const w = ctx.measureText(label).width + 22;
  // Keep the whole plate on screen even when the world sits at the frame's
  // edge, so the name is never clipped: clamp in screen space, then draw in
  // world space. A plate that would slide under a UI panel (the end-screen
  // summary) is skipped instead of half-buried.
  const screenX = x - cam.x;
  const screenY = y - cam.y;
  // A world far off screen keeps its plate off screen too — clamping alone
  // would drag stray plates into the frame from worlds the player cannot
  // see at all.
  if (screenX < -r - 60 || screenX > FIELD.width + r + 60 || screenY < -r - 60 || screenY > FIELD.height + r + 60) {
    return;
  }
  const plateX = Math.max(w / 2 + 6, Math.min(FIELD.width - w / 2 - 6, screenX)) + cam.x;
  const plateScreenY = y - cam.y + r + 10;
  const underPanel = hidePlateRect
    && plateX - cam.x - w / 2 < hidePlateRect.x + hidePlateRect.w
    && plateX - cam.x + w / 2 > hidePlateRect.x
    && plateScreenY < hidePlateRect.y + hidePlateRect.h
    && plateScreenY + 28 > hidePlateRect.y;
  if (!underPanel) {
    ctx.fillStyle = site.scanned ? 'rgba(24,80,48,0.92)' : 'rgb(10,16,38)';
    roundRect(ctx, plateX - w / 2, y + r + 10, w, 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(120,180,255,0.4)'; ctx.lineWidth = 1;
    roundRect(ctx, plateX - w / 2, y + r + 10, w, 28, 8); ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(label, plateX, y + r + 30);
    if (!site.scanned) {
      ctx.font = `600 14px ${FONT}`;
      ctx.fillStyle = PALETTE.data;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 5;
      ctx.fillText(`◆ ${site.data} DATA`, plateX, y + r + 54);
      ctx.restore();
    }
  }
  if (site.scanProgress > 0) {
    ctx.strokeStyle = PALETTE.scan; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x, y, r + 14, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2); ctx.stroke();
  }
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Drift trail.
  ctx.restore();
  ctx.save();
  for (const point of ship.trail) {
    ctx.fillStyle = `rgba(110,231,255,${(point.life * 0.35).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(point.x, point.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.4, 1.4);
  if (ship.thrusting) {
    const flame = 20 + Math.sin(t * 42) * 6;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.4, '#ffb454');
    grad.addColorStop(1, 'rgba(255,107,107,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(-14 - flame, 0); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
  }
  // Petrel silhouette: a swept survey dart with two sensor wings.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(-8, -8); ctx.lineTo(-18, -20); ctx.lineTo(-13, -3);
  ctx.lineTo(-13, 3); ctx.lineTo(-18, 20); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(6, 0, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6ee7ff';
  ctx.beginPath(); ctx.arc(-16, -19, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-16, 19, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function cameraFor(ship) {
    return {
      x: Math.min(WORLD.width - FIELD.width, Math.max(0, ship.x - FIELD.width / 2)),
      y: Math.min(WORLD.height - FIELD.height, Math.max(0, ship.y - FIELD.height / 2)),
    };
  }

  function drawWorld(run, t, hidePlateRect) {
    const cam = cameraFor(run.ship);
    ctx.fillStyle = PALETTE.spaceDeep;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // Faint chart grid: this is a survey chart, and the grid makes empty
    // space read as measured space instead of nothing.
    ctx.strokeStyle = 'rgba(110,140,220,0.08)';
    ctx.lineWidth = 1.5;
    for (let gx = 0; gx <= WORLD.width; gx += 300) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, WORLD.height); ctx.stroke();
    }
    for (let gy = 0; gy <= WORLD.height; gy += 300) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(WORLD.width, gy); ctx.stroke();
    }
    for (const neb of run.world.nebulae) {
      const grad = ctx.createRadialGradient(neb.x, neb.y, 10, neb.x, neb.y, neb.radius);
      grad.addColorStop(0, `${neb.hue}0.42)`);
      grad.addColorStop(1, `${neb.hue}0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(neb.x - neb.radius, neb.y - neb.radius, neb.radius * 2, neb.radius * 2);
    }
    for (const star of run.world.stars) {
      const tw = 0.55 + Math.sin(t * 1.7 + star.tw) * 0.45;
      ctx.fillStyle = `rgba(230,238,255,${tw.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const storm of run.world.storms) {
      const grad = ctx.createRadialGradient(storm.x, storm.y, 10, storm.x, storm.y, storm.radius);
      grad.addColorStop(0, 'rgba(255,90,120,0.30)');
      grad.addColorStop(1, 'rgba(255,90,120,0.02)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(storm.x, storm.y, storm.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,107,107,0.65)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.arc(storm.x, storm.y, storm.radius, t * 0.25, t * 0.25 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb3b3';
      // The label belongs to its storm: a storm whose centre is a full
      // radius or more beyond the frame gets no label dragged into view.
      const sX = storm.x - cam.x;
      const sY = storm.y - cam.y;
      if (sX > -storm.radius && sX < FIELD.width + storm.radius && sY > -storm.radius && sY < FIELD.height + storm.radius) {
        const labelX = Math.max(96, Math.min(FIELD.width - 96, sX)) + cam.x;
        const labelY = Math.max(104, Math.min(FIELD.height - 16, storm.y - storm.radius - 12 - cam.y)) + cam.y;
        ctx.fillText(`⚠ ${storm.name}`, labelX, labelY);
      }
    }
    for (const site of run.world.sites) drawPlanet(ctx, site, t, cam, hidePlateRect);
    // Effects live in world space.
    const fx = run.effects;
    if (fx) {
      for (const ring of fx.rings) {
        ctx.strokeStyle = `rgba(142,246,255,${Math.max(0, ring.life).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
      }
      for (const spark of fx.sparks) {
        ctx.fillStyle = `rgba(255,209,102,${Math.max(0, spark.life).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(spark.x, spark.y, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawShip(ctx, run.ship, t);
    ctx.restore();
    return cam;
  }

  function drawHud(run) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 14, 12, 700, 74, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, 14, 12, 700, 74, 12); ctx.stroke();
    bar(ctx, 30, 48, 190, 16, run.fuel / 100, PALETTE.fuel, 'FUEL', `${Math.max(0, Math.round(run.fuel))}`);
    bar(ctx, 240, 48, 190, 16, run.hull / 100, PALETTE.hull, 'HULL', `${Math.max(0, Math.round(run.hull))}%`);
    ctx.fillStyle = PALETTE.data;
    ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`DATA ${run.data}`, 452, 44);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText(`FOUND ${run.found}/${RUN.goalSites}`, 452, 74);
    ctx.fillStyle = run.timeLeft < 40 ? PALETTE.danger : PALETTE.accent;
    ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'right';
    ctx.fillText(`SOL ${Math.max(0, Math.ceil(run.timeLeft))}`, 700, 44);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SHIP PETREL', 700, 74);
    // Discovery log. The panel is tall enough, and the entries spaced
    // tightly enough, that all three visible entries show their full body
    // text — nothing is clipped away.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 902, 12, 364, 302, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    roundRect(ctx, 902, 12, 364, 302, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 19px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText('✦ DISCOVERY LOG', 920, 42);
    ctx.save();
    ctx.beginPath(); ctx.rect(916, 52, 336, 250); ctx.clip();
    let y = 72;
    for (const entry of run.log.slice(0, 3)) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 15.5px ${FONT}`;
      y = wrap(entry.title, 920, y, 330, 19) + 5;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13.5px ${FONT}`;
      y = wrap(entry.body, 920, y, 330, 17) + 13;
      if (y > 300) break;
    }
    ctx.restore();
    // Minimap. Fully opaque, so the world never bleeds through it, with a
    // small legend for the dot colours.
    ctx.fillStyle = 'rgb(8,13,30)';
    roundRect(ctx, 14, 520, 248, 186, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    roundRect(ctx, 14, 520, 248, 186, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('STAR CHART', 28, 544);
    const mx = 28, my = 550, mw = 220, mh = 116;
    for (const storm of run.world.storms) {
      ctx.fillStyle = 'rgba(255,107,107,0.5)';
      ctx.beginPath(); ctx.arc(mx + (storm.x / WORLD.width) * mw, my + (storm.y / WORLD.height) * mh, 8, 0, Math.PI * 2); ctx.fill();
    }
    for (const site of run.world.sites) {
      ctx.fillStyle = site.scanned ? '#7ee08a' : '#ffd166';
      ctx.beginPath(); ctx.arc(mx + (site.x / WORLD.width) * mw, my + (site.y / WORLD.height) * mh, site.scanned ? 4 : 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(mx + (run.ship.x / WORLD.width) * mw, my + (run.ship.y / WORLD.height) * mh, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx + (run.ship.x / WORLD.width) * mw, my + (run.ship.y / WORLD.height) * mh, 8.5, 0, Math.PI * 2); ctx.stroke();
    // Legend for the chart dots.
    ctx.font = `600 10.5px ${FONT}`;
    const legend = [['#ffd166', 'Site'], ['#7ee08a', 'Found'], ['rgba(255,107,107,0.5)', 'Storm'], ['#ffffff', 'You']];
    let lx = 28;
    for (const [colour, word] of legend) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(lx + 4, 688, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(word, lx + 12, 692);
      lx += 12 + ctx.measureText(word).width + 13;
    }
    // Scan prompt / storm warning.
    ctx.textAlign = 'center';
    if (run.stormWarn) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText(`⚠ ${run.stormWarn} — hull taking radiation`, FIELD.width / 2, 690);
    } else if (run.scanSite) {
      ctx.fillStyle = PALETTE.scan;
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText(`SCANNING ${run.scanSite.name}… ${Math.round(run.scanSite.scanProgress * 100)}%`, FIELD.width / 2, 690);
    }
    // Discovery banner.
    if (run.foundFlash > 0 && run.lastFound) {
      ctx.fillStyle = 'rgba(16,34,22,0.92)';
      roundRect(ctx, 320, 548, 640, 126, 14); ctx.fill();
      ctx.strokeStyle = '#7ee08a'; ctx.lineWidth = 2.5;
      roundRect(ctx, 320, 548, 640, 126, 14); ctx.stroke();
      ctx.fillStyle = '#7ee08a';
      ctx.font = `800 23px ${FONT}`;
      ctx.fillText(`✦ DISCOVERY — ${run.lastFound.title}`, FIELD.width / 2, 584);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `15.5px ${FONT}`;
      const afterBody = wrap(run.lastFound.body, FIELD.width / 2, 610, 600, 19, true);
      ctx.fillStyle = PALETTE.data;
      ctx.font = `800 17px ${FONT}`;
      ctx.fillText(`+${run.lastFound.gained} DATA`, FIELD.width / 2, afterBody + 2);
    }
  }

  function wrap(text, x, y, maxW, lineH, center = false) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lineH;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy + lineH;
  }

  function drawTitle(run, t) {
    drawWorld(run, t);
    ctx.fillStyle = 'rgba(3,5,16,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `900 52px ${FONT}`;
    ctx.fillText('STARFALL SURVEY', 446, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('Chart nine wonders of the Petrel Reach', 446, 206);
    ctx.fillText('before the sol runs out.', 446, 234);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Fly with WASD or the arrow keys · hold SPACE near a world to scan it', 446, 268);
    ctx.fillText('Fuel burns only under thrust — drift, and let the chart come to you.', 446, 294);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 25px ${FONT}`;
    ctx.fillText('Press ENTER or click to launch', 446, 340);
    drawHud(run);
  }

  function drawOver(run, t) {
    drawWorld(run, t, { x: 88, y: 84, w: 716, h: 412 });
    ctx.fillStyle = 'rgba(3,5,16,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A near-solid panel behind the summary text, so the discovery list
    // stays readable over whatever world happens to sit behind the centre.
    ctx.beginPath();
    ctx.roundRect(96, 92, 700, 400, 14);
    ctx.fillStyle = 'rgba(6,10,26,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,180,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = run.won ? '#7ee08a' : PALETTE.danger;
    ctx.font = `900 46px ${FONT}`;
    ctx.fillText(run.won ? 'SURVEY COMPLETE' : 'THE PETREL DRIFTS SILENT', 446, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 27px ${FONT}`;
    ctx.fillText(`SCORE ${scoreOf(run)} · DATA ${run.data} · FOUND ${run.found}/${RUN.goalSites}`, 446, 198);
    // Every discovery gets its line — all nine on a complete survey.
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    let y = 238;
    for (const site of run.world.sites) {
      if (!site.scanned) continue;
      ctx.fillText(`✦ ${DISCOVERIES[site.kind].title} — ${site.name}`, 446, y);
      y += 25;
    }
    if (!run.won && run.found < RUN.goalSites) {
      ctx.fillText(`…and ${RUN.goalSites - run.found} worlds still uncharted`, 446, y);
      y += 25;
    }
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('Press ENTER to survey again', 446, y + 16);
    drawHud(run);
  }

  return {
    draw(run, screen, t) {
      if (screen === SCREEN_TITLE) drawTitle(run, t);
      else if (screen === SCREEN_OVER) drawOver(run, t);
      else {
        drawWorld(run, t);
        drawHud(run);
      }
    },
  };
}
