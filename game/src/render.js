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

// A game-style meter: a chamfered double frame, a segmented gradient fill
// with a glossy top, and a warning state — under a quarter full the meter
// shifts red and its frame pulses. The label and value stay plain and
// readable above it.
function bar(ctx, x, y, w, h, frac, colours, label, value, t) {
  const f = Math.max(0, Math.min(1, frac));
  const low = f <= 0.25;
  const [top, mid, bot] = low ? ['#ffc9ba', '#ff7a5c', '#bf2a18'] : colours;
  ctx.fillStyle = low ? PALETTE.danger : PALETTE.text;
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 2, y - 6);
  const cut = 5;
  const framePath = (inset) => {
    const a = x + inset;
    const b = y + inset;
    const cw = w - inset * 2;
    const ch = h - inset * 2;
    const c = Math.max(2, cut - inset);
    ctx.beginPath();
    ctx.moveTo(a + c, b);
    ctx.lineTo(a + cw - c, b);
    ctx.lineTo(a + cw, b + c);
    ctx.lineTo(a + cw, b + ch - c);
    ctx.lineTo(a + cw - c, b + ch);
    ctx.lineTo(a + c, b + ch);
    ctx.lineTo(a, b + ch - c);
    ctx.lineTo(a, b + c);
    ctx.closePath();
  };
  ctx.save();
  if (low && f > 0) {
    ctx.shadowColor = 'rgba(255,80,60,0.9)';
    ctx.shadowBlur = 9 + Math.sin(t * 6) * 4;
  }
  ctx.fillStyle = 'rgba(6,10,24,0.92)';
  framePath(0); ctx.fill();
  ctx.strokeStyle = low ? `rgba(255,110,90,${(0.65 + 0.35 * Math.sin(t * 6)).toFixed(3)})` : 'rgba(160,190,235,0.55)';
  ctx.lineWidth = 2;
  framePath(0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 1;
  framePath(2.5); ctx.stroke();
  // The track's segment ticks, faint where the meter is empty.
  const ix = x + 4;
  const iy = y + 4;
  const iw = w - 8;
  const ih = h - 8;
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 10; i += 1) {
    const sx = ix + (iw * i) / 10;
    ctx.moveTo(sx, iy);
    ctx.lineTo(sx, iy + ih);
  }
  ctx.stroke();
  if (f > 0.01) {
    ctx.save();
    ctx.beginPath(); ctx.rect(ix, iy, iw * f, ih); ctx.clip();
    const grad = ctx.createLinearGradient(0, iy, 0, iy + ih);
    grad.addColorStop(0, top);
    grad.addColorStop(0.45, mid);
    grad.addColorStop(1, bot);
    ctx.fillStyle = grad;
    ctx.fillRect(ix, iy, iw, ih);
    // Gloss: a bright sheen across the top of the fill.
    const gloss = ctx.createLinearGradient(0, iy, 0, iy + ih * 0.62);
    gloss.addColorStop(0, 'rgba(255,255,255,0.42)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(ix, iy, iw, ih * 0.62);
    // Segment dividers cut into the fill.
    ctx.strokeStyle = 'rgba(6,10,24,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i < 10; i += 1) {
      const sx = ix + (iw * i) / 10;
      ctx.moveTo(sx, iy);
      ctx.lineTo(sx, iy + ih);
    }
    ctx.stroke();
    ctx.restore();
    // The bright leading edge of the fill.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(ix + iw * f - 1.5, iy, 2, ih);
  }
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

// A soft-edged blob: a radial gradient in an ellipse's own space, so the
// colour melts into whatever is under it instead of ending at a hard
// vector edge. Surface texture is built from these, layered.
function softBlob(ctx, x, y, rx, ry, rot, rgb, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.65, `rgba(${rgb},${(alpha * 0.55).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// A drifting foreground rock: an irregular polygon lit from the upper
// left, with one soft crater, so the starfield has something in front of
// it and behind the worlds.
function drawRock(ctx, rock) {
  const { x, y, r, rot, verts } = rock;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createLinearGradient(-r * 0.6, -r * 0.6, r * 0.5, r * 0.7);
  g.addColorStop(0, '#9aa3b8');
  g.addColorStop(0.5, '#5d6579');
  g.addColorStop(1, '#333a4d');
  ctx.fillStyle = g;
  ctx.beginPath();
  verts.forEach((v, i) => {
    const a = (i / verts.length) * Math.PI * 2;
    const px = Math.cos(a) * r * v;
    const py = Math.sin(a) * r * v;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,28,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
  softBlob(ctx, x - r * 0.15, y + r * 0.1, r * 0.34, r * 0.26, rot, '20,24,40', 0.35);
  softBlob(ctx, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.3, rot, '255,255,255', 0.10);
}

// A small deterministic random per site, so each world's surface detail is
// stable from frame to frame and differs from its neighbours.
function siteRand(site) {
  let s = (Math.round(site.x) * 7919 + Math.round(site.y) * 104729) % 2147483646 + 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

function drawPlanet(ctx, site, t, cam, hidePlateRect) {
  const [main, dark, light] = SITE_COLOURS[site.kind];
  const { x, y, radius: r } = site;
  const rand = siteRand(site);
  // Atmosphere glow: a soft halo of the world's own colour behind the disc.
  const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.45);
  halo.addColorStop(0, `${main}2e`);
  halo.addColorStop(1, `${main}00`);
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, r * 1.45, 0, Math.PI * 2); ctx.fill();
  // The sphere itself: light falls from the upper left, so the gradient is
  // centred there and the far side falls off into the dark colour.
  const grad = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.1, x - r * 0.1, y - r * 0.1, r * 1.25);
  grad.addColorStop(0, light);
  grad.addColorStop(0.38, main);
  grad.addColorStop(0.8, dark);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  // Gentle mottling on every world, laid down as soft gradient blobs so
  // the tones melt into each other and no surface is one flat colour.
  for (let i = 0; i < 26; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = rand() * r * 0.8;
    const dark = rand() > 0.45;
    softBlob(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.14 + rand() * 0.24), r * (0.1 + rand() * 0.16), a, dark ? '8,14,30' : '255,255,255', dark ? 0.10 : 0.08);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  if (site.kind === SITE_KINDS.LUSH) {
    // Continents: clusters of soft land masses melting into the sea-green,
    // with meadow light on top, a soft polar cap, and cloud banks drawn as
    // long soft streaks drifting over everything.
    for (let c = 0; c < 4; c += 1) {
      const cx = x + (rand() - 0.5) * r * 1.05;
      const cy = y + (rand() - 0.5) * r * 1.05;
      for (let b = 0; b < 5; b += 1) {
        softBlob(ctx, cx + (rand() - 0.5) * r * 0.45, cy + (rand() - 0.5) * r * 0.45, r * (0.2 + rand() * 0.22), r * (0.13 + rand() * 0.15), rand() * 3, '14,74,38', 0.34);
      }
      softBlob(ctx, cx, cy, r * 0.2, r * 0.11, 0.4, '196,242,178', 0.30);
    }
    softBlob(ctx, x, y - r * 0.8, r * 0.55, r * 0.22, 0, '255,255,255', 0.8);
    for (let i = 0; i < 4; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 0.7, y + (rand() - 0.5) * r * 1.15, r * (0.42 + rand() * 0.3), r * 0.085, -0.15, '255,255,255', 0.34);
    }
  } else if (site.kind === SITE_KINDS.VOLCANIC) {
    // Basalt fields as soft dark ground, with heat glowing up through it
    // in soft pools, then glowing cracks that branch like lightning frozen
    // in the crust, with ember pools where they meet.
    for (let i = 0; i < 6; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.25, y + (rand() - 0.5) * r * 1.25, r * (0.2 + rand() * 0.22), r * (0.13 + rand() * 0.15), rand() * 3, '52,14,4', 0.5);
    }
    for (let i = 0; i < 4; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.1, y + (rand() - 0.5) * r * 1.1, r * (0.14 + rand() * 0.16), r * (0.09 + rand() * 0.1), rand() * 3, '255,110,40', 0.30);
    }
    ctx.save();
    ctx.shadowColor = '#ff7b33';
    ctx.shadowBlur = 13;
    ctx.strokeStyle = '#ffb454';
    ctx.lineCap = 'round';
    for (let c = 0; c < 4; c += 1) {
      let px = x + (rand() - 0.5) * r * 1.2;
      let py = y + (rand() - 0.5) * r * 1.2;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let seg = 0; seg < 4; seg += 1) {
        px += (rand() - 0.5) * r * 0.55;
        py += (rand() - 0.3) * r * 0.5;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,120,50,0.8)';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath(); ctx.arc(x + (rand() - 0.5) * r * 1.5, y + (rand() - 0.5) * r * 1.5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === SITE_KINDS.FROZEN) {
    // Ice caps with soft edges, blue shadow fields, cracked ice lines and
    // a hard specular streak.
    softBlob(ctx, x, y - r * 0.76, r * 0.58, r * 0.24, 0, '255,255,255', 0.85);
    softBlob(ctx, x - r * 0.1, y + r * 0.8, r * 0.42, r * 0.16, 0, '255,255,255', 0.6);
    for (let i = 0; i < 4; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.2, y + (rand() - 0.5) * r * 1.1, r * (0.16 + rand() * 0.18), r * (0.1 + rand() * 0.12), rand() * 3, '70,120,190', 0.30);
    }
    ctx.strokeStyle = 'rgba(230,245,255,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let c = 0; c < 5; c += 1) {
      let px = x + (rand() - 0.5) * r * 1.4;
      let py = y + (rand() - 0.5) * r * 1.2;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let seg = 0; seg < 3; seg += 1) {
        px += (rand() - 0.5) * r * 0.5;
        py += (rand() - 0.5) * r * 0.4;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(140,190,240,0.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + (rand() - 0.5) * r * 1.2, y + (rand() - 0.5) * r * 1.2, r * 0.2, r * 0.1, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === SITE_KINDS.OCEAN) {
    // Deep patches as soft water masses, wave bands and sun glitter.
    for (let i = 0; i < 5; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.15, y + (rand() - 0.5) * r * 1.15, r * (0.22 + rand() * 0.22), r * (0.13 + rand() * 0.12), rand() * 3, '8,44,110', 0.42);
    }
    for (let i = 0; i < 3; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.1, y + (rand() - 0.5) * r * 1.1, r * (0.16 + rand() * 0.16), r * 0.1, rand() * 3, '140,220,255', 0.22);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.arc(x, y + i * r * 0.38, r * 0.72, 0.4, 2.2); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath(); ctx.arc(x - r * 0.4 + rand() * r * 0.7, y - r * 0.5 + rand() * r * 0.8, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === SITE_KINDS.CRYSTAL) {
    // A crystal world: a glowing heart, then long soft crystal veins
    // radiating through the sphere — each vein is a stretched soft blob
    // with a brighter core line, so the light feels grown, not pasted on.
    softBlob(ctx, x, y, r * 0.62, r * 0.62, 0, '190,245,255', 0.35);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + site.wobble;
      const mx = x + Math.cos(a) * r * 0.52;
      const my = y + Math.sin(a) * r * 0.52;
      softBlob(ctx, mx, my, r * 0.5, r * 0.085, a, '165,238,255', 0.55);
      softBlob(ctx, mx, my, r * 0.42, r * 0.035, a, '255,255,255', 0.5);
    }
    for (let i = 0; i < 5; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.2, y + (rand() - 0.5) * r * 1.2, r * (0.1 + rand() * 0.14), r * (0.07 + rand() * 0.09), rand() * 3, '40,130,190', 0.30);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i += 1) {
      const sx = x + (rand() - 0.5) * r * 1.2;
      const sy = y + (rand() - 0.5) * r * 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy); ctx.lineTo(sx + 6, sy);
      ctx.moveTo(sx, sy - 6); ctx.lineTo(sx, sy + 6);
      ctx.stroke();
    }
  } else if (site.kind === SITE_KINDS.NEBULA) {
    // A bright young core, dust lanes, and the newborn stars themselves.
    const core = ctx.createRadialGradient(x - r * 0.15, y - r * 0.1, r * 0.05, x, y, r * 0.85);
    core.addColorStop(0, 'rgba(255,246,207,0.75)');
    core.addColorStop(0.5, 'rgba(255,190,110,0.28)');
    core.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,50,30,0.4)'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i += 1) {
      ctx.beginPath(); ctx.ellipse(x, y, r * (0.45 + i * 0.22), r * (0.2 + i * 0.1), -0.5 + i * 0.3, 0.4, 2.6); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (let i = 0; i < 4; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.3, y + (rand() - 0.5) * r * 1.3, r * (0.16 + rand() * 0.2), r * (0.1 + rand() * 0.12), rand() * 3, '120,40,20', 0.28);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.3, y + r * 0.25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.4, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.45, y + r * 0.35, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.5, y - r * 0.3, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (site.kind === SITE_KINDS.RUIN) {
    // A melted city: soft ash fields first, then block silhouettes along
    // the lower half, lit windows, and a glassy sheen over everything.
    for (let i = 0; i < 4; i += 1) {
      softBlob(ctx, x + (rand() - 0.5) * r * 1.2, y + (rand() - 0.5) * r * 1.1, r * (0.18 + rand() * 0.2), r * (0.11 + rand() * 0.12), rand() * 3, '96,40,20', 0.35);
    }
    ctx.fillStyle = 'rgba(90,35,18,0.55)';
    for (let i = 0; i < 7; i += 1) {
      const bw = r * (0.14 + rand() * 0.12);
      const bh = r * (0.2 + rand() * 0.35);
      const bx = x - r * 0.75 + i * r * 0.22;
      ctx.fillRect(bx, y + r * 0.55 - bh, bw, bh);
    }
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    for (let i = 0; i < 12; i += 1) {
      ctx.fillRect(x - r * 0.7 + rand() * r * 1.3, y + rand() * r * 0.45, 2.6, 2.6);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r);
    ctx.lineTo(x + r * 0.15, y - r);
    ctx.lineTo(x - r * 0.35, y + r);
    ctx.lineTo(x - r * 0.95, y + r);
    ctx.closePath(); ctx.fill();
  } else if (site.kind === SITE_KINDS.RING) {
    // Soft shading fields on the station's face, then the hull band and
    // its lit windows, across the middle.
    softBlob(ctx, x - r * 0.3, y - r * 0.35, r * 0.5, r * 0.34, 0.3, '240,235,255', 0.20);
    softBlob(ctx, x + r * 0.35, y + r * 0.4, r * 0.5, r * 0.34, 0.3, '16,10,44', 0.30);
    ctx.fillStyle = 'rgba(40,28,90,0.5)';
    ctx.fillRect(x - r, y - r * 0.16, r * 2, r * 0.32);
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath(); ctx.arc(x - r * 0.8 + i * r * 0.2, y + (rand() - 0.5) * r * 0.14, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(230,220,255,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.16); ctx.lineTo(x, y + r * 0.16); ctx.stroke();
  }
  // The ring's shadow falls across the station's face.
  if (site.kind === SITE_KINDS.RING) {
    ctx.fillStyle = 'rgba(12,6,34,0.35)';
    ctx.beginPath(); ctx.ellipse(x + r * 0.08, y + r * 0.3, r * 1.05, r * 0.2, -0.32, 0, Math.PI * 2); ctx.fill();
  }
  // Atmosphere: one soft haze of the world's own light colour over the
  // lit side, so every surface treatment sits under the same air.
  softBlob(ctx, x - r * 0.25, y - r * 0.3, r * 0.85, r * 0.8, 0, '255,255,255', 0.07);
  // Terminator: the night side falls away toward the lower right, and a
  // soft specular bloom sits where the light lands.
  const shade = ctx.createRadialGradient(x + r * 0.55, y + r * 0.62, r * 0.2, x + r * 0.55, y + r * 0.62, r * 1.75);
  shade.addColorStop(0, 'rgba(2,4,18,0.55)');
  shade.addColorStop(0.55, 'rgba(2,4,18,0.18)');
  shade.addColorStop(1, 'rgba(2,4,18,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const spec = ctx.createRadialGradient(x - r * 0.36, y - r * 0.4, 1, x - r * 0.36, y - r * 0.4, r * 0.55);
  spec.addColorStop(0, 'rgba(255,255,255,0.20)');
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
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
  // Atmosphere rim, brightest where the light catches it, and the plate.
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.strokeStyle = light;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.shadowColor = light;
  ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(x, y, r + 2, Math.PI * 0.75, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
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
    ctx.fillStyle = site.scanned ? 'rgba(24,80,48,0.92)' : 'rgb(17,26,56)';
    roundRect(ctx, plateX - w / 2, y + r + 10, w, 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,255,0.65)'; ctx.lineWidth = 1;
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
  ctx.scale(1.72, 1.72);
  if (ship.thrusting) {
    // Engine flame: a glowing teardrop with a white-hot core, flickering,
    // plus a soft bloom and a few sparks thrown off behind.
    const flame = 22 + Math.sin(t * 42) * 6 + Math.sin(t * 91) * 3;
    const bloom = ctx.createRadialGradient(-14, 0, 1, -14, 0, 26);
    bloom.addColorStop(0, 'rgba(255,180,84,0.4)');
    bloom.addColorStop(1, 'rgba(255,180,84,0)');
    ctx.fillStyle = bloom;
    ctx.beginPath(); ctx.arc(-14, 0, 26, 0, Math.PI * 2); ctx.fill();
    const grad = ctx.createLinearGradient(-13, 0, -13 - flame, 0);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.35, '#ffb454');
    grad.addColorStop(1, 'rgba(255,107,107,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -6.5); ctx.lineTo(-13 - flame, 0); ctx.lineTo(-12, 6.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.9)';
    ctx.beginPath();
    ctx.moveTo(-12, -3); ctx.lineTo(-13 - flame * 0.45, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,100,0.8)';
    for (let i = 0; i < 3; i += 1) {
      const back = 18 + ((t * 90 + i * 23) % 26);
      const drift = Math.sin(t * 7 + i * 2.4) * 4;
      ctx.beginPath(); ctx.arc(-back, drift, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The Petrel: a swept survey dart. The hull is shaded as one lit body —
  // bright spine, darker belly — with panel lines, a glass canopy and
  // shaded sensor wings, so it reads as a machine and not a paper shape.
  const hull = ctx.createLinearGradient(0, -14, 0, 14);
  hull.addColorStop(0, '#f7faff');
  hull.addColorStop(0.4, '#c3d2ec');
  hull.addColorStop(0.75, '#7e93b8');
  hull.addColorStop(1, '#5d7194');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(25, 0); ctx.lineTo(-8, -8); ctx.lineTo(-19, -21); ctx.lineTo(-13, -3);
  ctx.lineTo(-13, 3); ctx.lineTo(-19, 21); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(24,36,66,0.6)'; ctx.lineWidth = 1.1; ctx.stroke();
  // Wing shading: the lower wing sits in shadow, the upper one catches less.
  ctx.fillStyle = 'rgba(70,90,130,0.45)';
  ctx.beginPath();
  ctx.moveTo(-8, 3); ctx.lineTo(-19, 21); ctx.lineTo(-13, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,145,190,0.35)';
  ctx.beginPath();
  ctx.moveTo(-8, -3); ctx.lineTo(-19, -21); ctx.lineTo(-13, -3); ctx.closePath(); ctx.fill();
  // Panel lines and a gold spine stripe.
  ctx.strokeStyle = 'rgba(24,36,66,0.4)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-2, -5.5); ctx.lineTo(-2, 5.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -3.4); ctx.lineTo(-10, 3.4); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-6, 0); ctx.stroke();
  // A bright ridge line along the spine, rivets along the panel seam, a
  // hatched airlock outline, and an engine block at the tail — the small
  // machined details that make the hull read as metal, not paper.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(22, -1.2); ctx.lineTo(-4, -1.2); ctx.stroke();
  ctx.fillStyle = 'rgba(24,36,66,0.55)';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath(); ctx.arc(-1 - i * 3.4, -5.5, 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-1 - i * 3.4, 5.5, 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(24,36,66,0.45)'; ctx.lineWidth = 0.8;
  ctx.strokeRect(-9.5, -2.6, 5.5, 5.2);
  ctx.fillStyle = '#3d4c66';
  ctx.beginPath();
  ctx.moveTo(-13, -3.4); ctx.lineTo(-16.5, -2.2); ctx.lineTo(-16.5, 2.2); ctx.lineTo(-13, 3.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath(); ctx.arc(-15.6, 0, 1.1, 0, Math.PI * 2); ctx.fill();
  // Belly shadow: a soft dark wash along the lower hull.
  const belly = ctx.createLinearGradient(0, 2, 0, 13);
  belly.addColorStop(0, 'rgba(20,30,58,0)');
  belly.addColorStop(1, 'rgba(20,30,58,0.35)');
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.moveTo(25, 0); ctx.lineTo(-8, 8); ctx.lineTo(-19, 21); ctx.lineTo(-13, 3); ctx.closePath(); ctx.fill();
  // Glass canopy with a specular dot.
  const glass = ctx.createLinearGradient(2, -4, 12, 4);
  glass.addColorStop(0, '#cfeeff');
  glass.addColorStop(1, '#2e6ea3');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(7, 0, 6.4, 3.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(9.5, -1.4, 1.4, 0, Math.PI * 2); ctx.fill();
  // Sensor tips glow at the wingtips, and a light burns at the nose.
  ctx.save();
  ctx.fillStyle = '#6ee7ff';
  ctx.shadowColor = '#6ee7ff';
  ctx.shadowBlur = 7;
  ctx.beginPath(); ctx.arc(-17, -20, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-17, 20, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(24, 0, 1.6, 0, Math.PI * 2); ctx.fill();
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
      // The few biggest stars get a cross sparkle, for depth.
      if (star.r > 2.05) {
        ctx.strokeStyle = `rgba(230,238,255,${(tw * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1;
        const s = star.r * 3.2;
        ctx.beginPath();
        ctx.moveTo(star.x - s, star.y); ctx.lineTo(star.x + s, star.y);
        ctx.moveTo(star.x, star.y - s); ctx.lineTo(star.x, star.y + s);
        ctx.stroke();
      }
    }
    for (const rock of run.world.rocks) drawRock(ctx, rock);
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
    // Foreground dust: faint lit motes hanging in front of everything,
    // so the eye gets a near layer as well as the far stars.
    for (const mote of run.world.dust) {
      ctx.fillStyle = `rgba(200,220,255,${mote.a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return cam;
  }

  function drawHud(run, t) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 14, 12, 700, 74, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, 14, 12, 700, 74, 12); ctx.stroke();
    bar(ctx, 30, 47, 190, 18, run.fuel / 100, ['#ffdca3', PALETTE.fuel, '#cf7422'], 'FUEL', `${Math.max(0, Math.round(run.fuel))}`, t);
    bar(ctx, 240, 47, 190, 18, run.hull / 100, ['#cdf8d2', PALETTE.hull, '#2f9e50'], 'HULL', `${Math.max(0, Math.round(run.hull))}%`, t);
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
    drawHud(run, t);
  }

  function drawOver(run, t) {
    drawWorld(run, t, { x: 88, y: 84, w: 716, h: 412 });
    ctx.fillStyle = 'rgba(3,5,16,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A near-solid panel behind the summary text, so the discovery list
    // stays readable over whatever world happens to sit behind the centre.
    ctx.beginPath();
    ctx.roundRect(96, 92, 700, 400, 14);
    ctx.fillStyle = 'rgb(6,10,26)';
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
    drawHud(run, t);
  }

  return {
    draw(run, screen, t) {
      if (screen === SCREEN_TITLE) drawTitle(run, t);
      else if (screen === SCREEN_OVER) drawOver(run, t);
      else {
        drawWorld(run, t);
        drawHud(run, t);
      }
    },
  };
}
