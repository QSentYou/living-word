/* Living Word App-wide Theme System (THEMES-PREEM-3 + NATURE-THEMES-WIRE-3):
   7 themes: classic, grace-rose, radiant-crimson, campfire, stable, heavens, still-waters
   Persisted in localStorage 'lw.appTheme' & 'lw.colorMode' ('dark' | 'light').
   Campfire Fellowship adds painted backdrop, subtle animated ember canvas,
   and continuous looping Lo-Fi audio that pauses cleanly when a Living Scene plays. */

const KEY_THEME = 'lw.appTheme';
const KEY_MODE = 'lw.colorMode';
const KEY_CF_SCENE = 'lw.cfScene';
const KEY_CF_TRACK = 'lw.cfTrack';
const KEY_CF_MUSIC = 'lw.cfMusic';
const KEY_CF_VOL = 'lw.cfVol';
const KEY_BG_PIC = 'lw.bgPic';
const KEY_BG_SCROLL = 'lw.bgScroll';

export const APP_THEMES = [
  {
    id: 'classic',
    name: 'Classic',
    short: 'Classic',
    tagline: 'Original Living Word dark & antique gold',
    metaDark: '#0a0c12',
    metaLight: '#faf6ee',
    swatches: ['#0a0c12', '#1b1a22', '#d9b56a', '#f3dca6']
  },
  {
    id: 'grace-rose',
    name: 'Grace & Rose',
    short: 'Grace',
    tagline: 'Velvet plum & champagne rose-gold',
    metaDark: '#160d14',
    metaLight: '#fdf6f5',
    swatches: ['#160d14', '#21131e', '#e5b3a8', '#faf3ef']
  },
  {
    id: 'radiant-crimson',
    name: 'Radiant Crimson',
    short: 'Crimson',
    tagline: 'Obsidian, crisp white & ruby-crimson',
    metaDark: '#0a0a0c',
    metaLight: '#fafafa',
    swatches: ['#0a0a0c', '#18181f', '#d92638', '#f7f7f8']
  },
  {
    id: 'campfire',
    name: 'Campfire Fellowship',
    short: 'Campfire',
    tagline: 'Cozy lo-fi hearth, embers & warm music',
    metaDark: '#120d09',
    metaLight: '#faf3e8',
    swatches: ['#120d09', '#2b180c', '#f0a352', '#ffd08a']
  },
  {
    id: 'stable',
    name: 'Bethlehem Stable & Harvest',
    short: 'Stable',
    tagline: 'Warm cedar stable, lantern amber & harvest calm',
    metaDark: '#140e0a',
    metaLight: '#faf4ea',
    swatches: ['#140e0a', '#2a1c10', '#e8a852', '#f6d9a0']
  },
  {
    id: 'heavens',
    name: 'Heavens Declare',
    short: 'Heavens',
    tagline: 'Midnight indigo, silver-gold starlight',
    metaDark: '#090d18',
    metaLight: '#f4f6fb',
    swatches: ['#090d18', '#141c33', '#e8c97e', '#d8e2ff']
  },
  {
    id: 'still-waters',
    name: 'Still Waters & Wild',
    short: 'Waters',
    tagline: 'Cedar-forest slate, sage & wildflower gold',
    metaDark: '#0b1411',
    metaLight: '#f3f7f1',
    swatches: ['#0b1411', '#14241d', '#9ec4a3', '#e0c178']
  }
];


/* Bezalel campfire paintings in site/art/themes/campfire/.
   Falls back to warm hearth gradient + live ember canvas if a file is missing. */
export const CAMPFIRE_SCENES = [
  { id: 'david-ruth', name: 'David & Ruth', src: 'art/themes/campfire/campfire-david-ruth.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #59260b 0%, #2b1308 42%, #120d09 82%)' },
  { id: 'moses-elijah', name: 'Moses & Elijah', src: 'art/themes/campfire/campfire-moses-elijah.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #4d210e 0%, #241312 45%, #110c0a 84%)' },
  { id: 'paul-peter', name: 'Paul & Peter', src: 'art/themes/campfire/campfire-paul-peter.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #52290a 0%, #21180d 45%, #0f0d09 84%)' }
];

/* Asaph campfire lo-fi tracks in site/audio/campfire/. */
export const CAMPFIRE_TRACKS = [
  { id: 'campfire-lofi-1', name: 'Campfire Lo-Fi 1', src: 'audio/campfire/campfire-lofi-1.mp3' },
  { id: 'campfire-lofi-2', name: 'Campfire Lo-Fi 2', src: 'audio/campfire/campfire-lofi-2.mp3' }
];

/* Atmospheric themes share the Campfire architecture: painted full-bleed backdrop,
   animated canvas, and continuous looping Reader audio that pauses for Living Scenes. */
export const ATMOS = {
  campfire: {
    label: 'Campfire Fellowship', canvas: 'embers', music: 'Lo-Fi',
    scenes: CAMPFIRE_SCENES, tracks: CAMPFIRE_TRACKS, sceneKey: KEY_CF_SCENE, trackKey: KEY_CF_TRACK
  },
  stable: {
    label: 'Bethlehem Stable & Harvest', canvas: 'dust', music: 'Stable Music',
    scenes: [{ id: 'stable-bethlehem', name: 'Bethlehem Stable', src: 'art/themes/nature/stable-bethlehem.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' },
      { id: 'stable-harvest-fields', name: 'Harvest Fields', src: 'art/themes/nature/stable-harvest-fields.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' },
      { id: 'stable-shepherd-hillside', name: 'Shepherd Hillside', src: 'art/themes/nature/stable-shepherd-hillside.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' }],
    tracks: [{ id: 'stable-evening', name: 'Stable Evening', src: 'audio/nature/stable-evening.mp3' }]
  },
  heavens: {
    label: 'Heavens Declare', canvas: 'stars', music: 'Starlight Music',
    scenes: [{ id: 'stars-heavens', name: 'Starry Heavens', src: 'art/themes/nature/stars-heavens.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' },
      { id: 'stars-milky-way-sinai', name: 'Milky Way over Sinai', src: 'art/themes/nature/stars-milky-way-sinai.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' },
      { id: 'stars-sea-of-galilee', name: 'Sea of Galilee at Night', src: 'art/themes/nature/stars-sea-of-galilee.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' }],
    tracks: [{ id: 'stars-heavens', name: 'Heavens Declare', src: 'audio/nature/stars-heavens.mp3' }]
  },
  'still-waters': {
    label: 'Still Waters & Wild', canvas: 'mist', music: 'Waters Music',
    scenes: [{ id: 'wild-still-waters', name: 'Still Waters', src: 'art/themes/nature/wild-still-waters.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 70%, #1d3a2c 0%, #10201a 48%, #0b1411 86%)' },
      { id: 'wild-cedars-stream', name: 'Cedars by the Stream', src: 'art/themes/nature/wild-cedars-stream.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 70%, #1d3a2c 0%, #10201a 48%, #0b1411 86%)' }],
    tracks: [{ id: 'wild-still-waters', name: 'Still Waters', src: 'audio/nature/wild-still-waters.mp3' }]
  }
};
const isAtmos = id => Object.prototype.hasOwnProperty.call(ATMOS, id);

/* THEME-TOGGLES-AND-ROSE-CRIMSON-PREP: Grace & Rose / Radiant Crimson scenic paintings.
   Set ROSE_CRIMSON_SCENIC = true once site/art/themes/rose-crimson/grace-rose.jpg and
   radiant-crimson.jpg are in place. While false, no image request is made (no 404) and
   both themes keep their pure palette. */
const ROSE_CRIMSON_SCENIC = true;
const ROSE_CRIMSON = {
  'grace-rose': [{ id: 'grace-rose', name: 'Grace & Rose', src: 'art/themes/rose-crimson/grace-rose.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #4a2238 0%, #2a1422 46%, #160d14 86%)' },
    { id: 'grace-rose-garden', name: 'Rose Garden', src: 'art/themes/rose-crimson/grace-rose-garden.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #4a2238 0%, #2a1422 46%, #160d14 86%)' }],
  'radiant-crimson': [{ id: 'radiant-crimson', name: 'Radiant Crimson', src: 'art/themes/rose-crimson/radiant-crimson.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #3a0d14 0%, #1c0a0e 46%, #0a0a0c 86%)' },
    { id: 'radiant-crimson-jerusalem', name: 'Jerusalem at Dawn', src: 'art/themes/rose-crimson/radiant-crimson-jerusalem.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #3a0d14 0%, #1c0a0e 46%, #0a0a0c 86%)' }]
};
const isScenic = id => isAtmos(id) || (ROSE_CRIMSON_SCENIC && Object.prototype.hasOwnProperty.call(ROSE_CRIMSON, id));
const bgPicOn = () => ls.get(KEY_BG_PIC) !== '0';
const bgScrollOn = () => ls.get(KEY_BG_SCROLL) !== '0';
const atmosOf = id => ATMOS[id] || ATMOS.campfire;

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

const validTheme = id => APP_THEMES.some(t => t.id === id);
export function currentTheme() { const v = ls.get(KEY_THEME); return validTheme(v) ? v : 'classic'; }
export function currentMode() { return ls.get(KEY_MODE) === 'light' ? 'light' : 'dark'; }
/* Scene/track for the active atmospheric theme (campfire keeps its saved picks). */
export function currentCfScene(theme) {
  const a = atmosOf(theme || currentTheme());
  const id = a.sceneKey ? ls.get(a.sceneKey) : null;
  return a.scenes.find(s => s.id === id) || a.scenes[0];
}
export function currentCfTrack(theme) {
  const a = atmosOf(theme || currentTheme());
  const id = a.trackKey ? ls.get(a.trackKey) : null;
  return a.tracks.find(t => t.id === id) || a.tracks[0];
}

const reducedMotion = () => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
};

let CTX = { toast: () => {}, I: { x: '✕' } };

/* ---- SVG icons ---- */
const IC_PALETTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a1.5 1.5 0 0 1 0-3h3.5A4.5 4.5 0 0 0 21 8.5C21 5.5 17 3 12 3z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>';
const IC_FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.5 3.2-2 4.8-2 7.5a3.5 3.5 0 0 0 7 0c0-2.5-1.3-4.6-2.8-6.2C16.8 6 19 9.2 19 13a7 7 0 1 1-14 0c0-3.6 2.5-6.7 7-10z"/></svg>';
const IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/></svg>';
const IC_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/></svg>';
const IC_MUSIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
const IC_IMG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 15l-5-4-4 4-3-2-6 5"/></svg>';
const IC_SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const IC_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.2A8 8 0 1 1 8.8 4 6.5 6.5 0 0 0 20 15.2z"/></svg>';

/* ---- Campfire Backdrop & Ember Canvas ---- */
const CF = {
  bg: null,
  imgLayer: null,
  canvas: null,
  ctx: null,
  raf: 0,
  running: false,
  particles: [],
  w: 0,
  h: 0,
  imgCache: new Map(),
  lastTs: 0
};

function ensureCampfireDOM() {
  if (CF.bg) return;
  const bg = document.createElement('div');
  bg.id = 'cfbg';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="cf-img"></div><canvas id="cfembers"></canvas><div class="cf-vignette"></div>';
  document.body.insertBefore(bg, document.body.firstChild);
  CF.bg = bg;
  CF.imgLayer = bg.querySelector('.cf-img');
  CF.canvas = bg.querySelector('#cfembers');
  CF.ctx = CF.canvas.getContext('2d');
  addEventListener('resize', resizeEmbers, { passive: true });
}

function loadCampfireImage(src) {
  if (CF.imgCache.has(src)) return CF.imgCache.get(src);
  const p = new Promise(res => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im.naturalWidth > 0);
    im.onerror = () => res(false);
    im.src = src;
  });
  CF.imgCache.set(src, p);
  return p;
}

async function applyCampfireScene() {
  const th = currentTheme();
  if (!isScenic(th)) return;
  ensureCampfireDOM();
  const sc = activeScene(th);
  CF.bg.dataset.theme = th;
  CF.bg.dataset.canvas = atmosOf(th).canvas;
  CF.bg.dataset.scene = sc.id;
  CF.imgLayer.style.backgroundImage = sc.tone; /* keep CSS background-size:cover (shorthand would reset it to auto) */
  const ok = await loadCampfireImage(sc.src);
  if (currentTheme() !== th || activeScene(th).id !== sc.id) return;
  if (ok) {
    CF.imgLayer.style.backgroundImage = 'url("' + sc.src + '")';
    CF.imgLayer.classList.add('has-art');
  } else {
    CF.imgLayer.style.backgroundImage = sc.tone;
    CF.imgLayer.classList.remove('has-art');
  }
  pxSync();
}

function glow(c, x, y, r, rgb, a) {
  if (a <= 0.003 || r <= 1) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
  g.addColorStop(0.42, 'rgba(' + rgb + ',' + (a * 0.42).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(' + rgb + ',0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
/* 1 at the flanking edges, ~0.22 through the center reading column */
function flank(x, w) {
  const d = Math.min(1, Math.abs(x / w - 0.5) / 0.42);
  return 0.22 + 0.78 * d * d * (3 - 2 * d);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const sideX = (w, lo, hi) => (Math.random() < 0.5 ? rnd(lo, hi) : 1 - rnd(lo, hi)) * w;

function initParticles(w, h) {
  const mode = CF.mode || 'embers';
  const wide = w >= 840;
  const arr = [];
  CF.extra = [];
  CF.shoot = { on: false, next: 5 + Math.random() * 5 };
  if (mode === 'stars') {
    /* Three depth layers, kept to the upper sky and the flanking sides */
    const n = wide ? 170 : 96;
    for (let i = 0; i < n; i++) {
      const layer = i % 3;
      let x = Math.random() * w, y = Math.random() * h * (layer === 0 ? 0.7 : 0.55);
      if (y > h * 0.3 && Math.random() < 0.7) x = sideX(w, 0, 0.3);
      arr.push({ x, y, layer, r: [0.45, 0.8, 1.35][layer] + Math.random() * [0.35, 0.45, 0.6][layer], ph: Math.random() * Math.PI * 2, sp: [0.5, 0.9, 1.6][layer] + Math.random() * 0.9, a: [0.45, 0.6, 0.8][layer] + Math.random() * 0.2, warm: Math.random() });
    }
  } else if (mode === 'mist') {
    const n = wide ? 14 : 9;
    for (let i = 0; i < n; i++) {
      arr.push({ x: Math.random() * w, y: h * rnd(0.55, 1.02), r: 50 + Math.random() * 80, vx: 3 + Math.random() * 6, ph: Math.random() * Math.PI * 2, a: 0.06 + Math.random() * 0.06, warm: Math.random(), side: i % 2 });
    }
    const nf = wide ? 9 : 6;
    for (let i = 0; i < nf; i++) {
      CF.extra.push({ x: sideX(w, 0.02, 0.24), y: h * rnd(0.3, 0.85), ph: Math.random() * Math.PI * 2, sp: rnd(0.5, 1.1), r: rnd(1.1, 2.0), dx: rnd(6, 14), dy: rnd(5, 11) });
    }
  } else if (mode === 'dust') {
    const n = wide ? 44 : 28;
    for (let i = 0; i < n; i++) {
      arr.push({ x: w * rnd(-0.02, 0.46), y: h * rnd(0.08, 0.95), r: 0.6 + Math.random() * 1.4, vx: rnd(1.5, 4.5), vy: rnd(-3, 2), ph: Math.random() * Math.PI * 2, a: 0.22 + Math.random() * 0.4, warm: Math.random() });
    }
  } else {
    const n = wide ? 40 : 26;
    for (let i = 0; i < n; i++) {
      arr.push({ x: w * rnd(0.02, 0.36), y: h * rnd(0.45, 1.02), r: 0.8 + Math.random() * 1.9, vy: 10 + Math.random() * 18, vx: rnd(-3, 5), ph: Math.random() * Math.PI * 2, a: 0.3 + Math.random() * 0.45, warm: Math.random(), curl: rnd(0.7, 1.6) });
    }
    const ns = wide ? 6 : 4;
    for (let i = 0; i < ns; i++) {
      CF.extra.push({ x: w * rnd(0.06, 0.26), y: h * rnd(0.55, 0.98), r: rnd(26, 52), vy: rnd(9, 16), ph: Math.random() * Math.PI * 2, a: rnd(0.05, 0.09) });
    }
  }
  CF.particles = arr;
  CF.pMode = mode;
  CF.pw = w; CF.phh = h;
}

/* Map a point in the 1920x1080 painting (fractions) to viewport coords under cover + current pan */
const PAINT_FOCUS = {
  'david-ruth': [0.188, 0.824],
  'moses-elijah': [0.062, 0.847],
  'paul-peter': [0.070, 0.806],
  'stable-bethlehem': [0.133, 0.384]
};
function paintPoint(fx, fy, w, h) {
  let px = 50, py = 58;
  try {
    const bp = getComputedStyle(CF.imgLayer).backgroundPosition.split(' ');
    const a = parseFloat(bp[0]), b = parseFloat(bp[1]);
    if (isFinite(a) && bp[0].indexOf('%') >= 0) px = a;
    if (isFinite(b) && bp[1] && bp[1].indexOf('%') >= 0) py = b;
  } catch (e) {}
  const ew = w * 1.18, eh = h * 1.18;
  let sc = Math.max(ew / 1920, eh / 1080);
  try { /* 0.1.83: portrait zoom uses background-size:auto N% of the layer height */
    const bs = getComputedStyle(CF.imgLayer).backgroundSize.split(' ');
    if (bs[0] === 'auto' && bs[1] && bs[1].indexOf('px') > 0) { const zh = parseFloat(bs[1]); if (zh > 0) sc = zh / 1080; }
  } catch (e) {}
  const dw = 1920 * sc, dh = 1080 * sc;
  return { x: -w * 0.09 + (ew - dw) * px / 100 + fx * dw, y: -h * 0.09 + (eh - dh) * py / 100 + fy * dh };
}
function focusPoint(w, h, dx, dy) {
  const f = PAINT_FOCUS[CF.bg && CF.bg.dataset.scene];
  return f ? paintPoint(f[0], f[1], w, h) : { x: w * dx, y: h * dy };
}

function drawCampfire(c, w, h, dt, t, L) {
  const fp = focusPoint(w, h, 0.15, 0.93);
  const fx = fp.x, fy = fp.y;
  /* Organic multi-sine firelight flicker, warm amber/orange radial falloff */
  const fl = 0.80 + 0.10 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.9 + 1.3) + 0.04 * Math.sin(t * 17.1 + 0.6) + 0.03 * Math.sin(t * 3.1 + 2.2);
  const sway = Math.sin(t * 2.3) * w * 0.008;
  const R = Math.max(w, h) * 0.42;
  glow(c, fx + sway, fy, R, L ? '232,140,52' : '255,138,46', (L ? 0.16 : 0.30) * fl);
  glow(c, fx + sway * 1.6, fy - h * 0.01, R * 0.42, L ? '240,160,70' : '255,186,92', (L ? 0.14 : 0.34) * (fl * 1.05 - 0.05));
  glow(c, fx, fy + h * 0.02, R * 0.18, '255,214,140', (L ? 0.12 : 0.30) * fl);

  /* Faint drifting woodsmoke wisps rising from the fire zone */
  for (const s of CF.extra) {
    s.y -= s.vy * dt;
    s.x += (4 + Math.sin(t * 0.35 + s.ph) * 7) * dt;
    if (s.y < fy - h * 0.68) { s.y = h * rnd(0.9, 1.0); s.x = fx + w * rnd(-0.08, 0.10); }
    const rise = Math.min(1, Math.max(0, (s.y - (fy - h * 0.68)) / (h * 0.6)));
    const a = s.a * rise * (L ? 0.6 : 1);
    glow(c, s.x, s.y, s.r * (1.25 - rise * 0.25), L ? '120,104,92' : '196,184,172', a);
  }

  /* Rising glowing embers with slight curl and twinkle */
  for (const p of CF.particles) {
    p.y -= p.vy * dt;
    p.x += (p.vx + Math.sin(t * p.curl + p.ph) * 9 + Math.sin(t * 0.4 + p.ph) * 3) * dt;
    if (p.y < fy - h * 0.62 || p.x > fx + w * 0.36 || p.x < fx - w * 0.2) { p.y = fy + h * rnd(-0.02, 0.1); p.x = fx + w * rnd(-0.12, 0.16); }
    const fade = Math.min(1, Math.max(0, (p.y - (fy - h * 0.62)) / (h * 0.35)));
    const tw = 0.6 + 0.4 * Math.sin(t * 3.1 + p.ph) * Math.sin(t * 1.7 + p.ph * 0.5);
    const a = p.a * fade * tw * (L ? 0.55 : 1);
    if (a < 0.02) continue;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fillStyle = p.warm > 0.45 ? 'rgba(255,200,118,' + a.toFixed(3) + ')' : 'rgba(246,132,52,' + a.toFixed(3) + ')';
    c.fill();
    if (p.r > 1.8) glow(c, p.x, p.y, p.r * 3.2, '255,160,70', a * 0.35);
  }
}

function drawStable(c, w, h, dt, t, L) {
  const lp = focusPoint(w, h, 0.17, 0.30);
  const lx = lp.x, ly = lp.y;
  const br = 0.82 + 0.12 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 2.1 + 1.1) + 0.02 * Math.sin(t * 5.3 + 0.3);
  const R = Math.max(w, h) * 0.40;
  /* Subtle diagonal lantern light cone falling down toward the manger */
  c.save();
  c.translate(lx, ly);
  c.rotate(0.62);
  c.scale(0.55, 1.9);
  glow(c, 0, R * 0.55, R * 0.62, L ? '232,168,82' : '246,190,104', (L ? 0.10 : 0.16) * br);
  c.restore();
  /* Soft amber breathing pool over the upper-left lantern */
  glow(c, lx, ly, R, L ? '232,168,82' : '240,170,80', (L ? 0.14 : 0.26) * br);
  glow(c, lx, ly, R * 0.3, '255,214,140', (L ? 0.14 : 0.30) * br);

  /* Slow golden dust motes drifting through the lantern beam */
  for (const p of CF.particles) {
    p.x += (p.vx + Math.sin(t * 0.35 + p.ph) * 2.5) * dt;
    p.y += (p.vy + Math.cos(t * 0.27 + p.ph) * 3) * dt;
    if (p.x > w * 0.5) p.x = -6;
    if (p.x < -8) p.x = w * 0.48;
    if (p.y < h * 0.04) p.y = h * 0.96;
    if (p.y > h * 0.98) p.y = h * 0.06;
    const dx = (p.x - lx) / (w * 0.34), dy = (p.y - ly) / (h * 0.6);
    const beam = Math.max(0.25, 1 - Math.sqrt(dx * dx + dy * dy));
    const tw = 0.55 + 0.45 * Math.sin(t * 0.9 + p.ph);
    const a = p.a * tw * beam * (L ? 0.55 : 1);
    if (a < 0.02) continue;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fillStyle = p.warm > 0.4 ? 'rgba(246,206,130,' + a.toFixed(3) + ')' : 'rgba(232,168,82,' + a.toFixed(3) + ')';
    c.fill();
  }
}

function drawHeavens(c, w, h, dt, t, L) {
  /* Gentle breathing starlight glow along the upper sky */
  const br = 0.75 + 0.25 * Math.sin(t * 0.45);
  const g = c.createLinearGradient(0, 0, 0, h * 0.42);
  g.addColorStop(0, L ? 'rgba(150,166,214,' + (0.10 * br).toFixed(3) + ')' : 'rgba(150,172,236,' + (0.13 * br).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(150,172,236,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h * 0.42);
  glow(c, w * 0.12, h * 0.08, Math.max(w, h) * 0.3, L ? '190,170,110' : '232,201,126', (L ? 0.06 : 0.10) * br);
  glow(c, w * 0.88, h * 0.10, Math.max(w, h) * 0.3, '200,214,255', (L ? 0.06 : 0.10) * (1.5 - br));

  /* Layered twinkling stars */
  for (const p of CF.particles) {
    const s1 = 0.5 + 0.5 * Math.sin(t * p.sp + p.ph);
    const tw = p.layer === 2 ? 0.35 + 0.65 * s1 * s1 : 0.5 + 0.5 * s1;
    const fw = p.y < h * 0.3 ? 0.55 + 0.45 * flank(p.x, w) : flank(p.x, w);
    const a = p.a * tw * fw * (L ? 0.4 : 1);
    if (a < 0.02) continue;
    const col = p.warm > 0.72 ? '232,201,126' : '216,226,255';
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
    c.fill();
    if (p.layer === 2 && !L) glow(c, p.x, p.y, p.r * 3.4, col, a * 0.22);
  }

  /* Occasional soft shooting star across the upper sky */
  const S = CF.shoot;
  if (!S.on && t >= S.next) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    S.on = true; S.t0 = t; S.dur = rnd(0.9, 1.3); S.dir = dir;
    S.x0 = dir > 0 ? w * rnd(0.02, 0.3) : w * rnd(0.7, 0.98);
    S.y0 = h * rnd(0.04, 0.16);
    S.len = w * rnd(0.35, 0.55) * dir;
    S.drop = h * rnd(0.06, 0.12);
  }
  if (S.on) {
    const k = (t - S.t0) / S.dur;
    if (k >= 1) { S.on = false; S.next = t + rnd(7, 14); }
    else {
      const hx = S.x0 + S.len * k, hy = S.y0 + S.drop * k;
      const tail = 0.28;
      const tx = hx - S.len * tail, ty = hy - S.drop * tail;
      const fade = Math.sin(Math.PI * k) * (L ? 0.45 : 0.85);
      const lg = c.createLinearGradient(tx, ty, hx, hy);
      lg.addColorStop(0, 'rgba(216,226,255,0)');
      lg.addColorStop(1, 'rgba(236,242,255,' + (0.8 * fade).toFixed(3) + ')');
      c.strokeStyle = lg;
      c.lineWidth = 1.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(hx, hy);
      c.stroke();
      glow(c, hx, hy, 5, '236,242,255', 0.55 * fade);
    }
  }
}

function drawWaters(c, w, h, dt, t, L) {
  /* Slow drifting twilight mist along the lower and flanking edges */
  for (const p of CF.particles) {
    p.x += p.vx * dt;
    if (p.x - p.r > w) p.x = -p.r;
    const y = p.y + Math.sin(t * 0.25 + p.ph) * 6;
    const edge = 0.35 + 0.65 * flank(p.x, w);
    const breath = 0.75 + 0.25 * Math.sin(t * 0.3 + p.ph);
    const a = p.a * breath * edge * (L ? 0.7 : 1);
    const gr = c.createRadialGradient(p.x, y, 0, p.x, y, p.r);
    const col = p.warm > 0.72 ? '224,193,120' : p.warm > 0.4 ? '190,214,196' : '158,196,163';
    gr.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(p.x, y, p.r, 0, Math.PI * 2);
    c.fill();
  }

  /* Shimmering moonlit ripples along the lower left/right brook edges */
  const span = Math.min(w * 0.34, 300);
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 5; i++) {
      const y = h * (0.74 + i * 0.05);
      const sh = 0.5 + 0.5 * Math.sin(t * (0.8 + i * 0.17) + i * 1.3 + side * 2.1);
      const a = (0.05 + 0.13 * sh) * (L ? 0.6 : 1);
      const x0 = side ? w - span : 0, x1 = side ? w : span;
      const lg = c.createLinearGradient(x0, 0, x1, 0);
      const col = i % 2 ? '224,206,150' : '206,222,236';
      if (side) { lg.addColorStop(0, 'rgba(' + col + ',0)'); lg.addColorStop(1, 'rgba(' + col + ',' + a.toFixed(3) + ')'); }
      else { lg.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); lg.addColorStop(1, 'rgba(' + col + ',0)'); }
      c.strokeStyle = lg;
      c.lineWidth = 1.2;
      c.beginPath();
      const steps = 14;
      for (let k = 0; k <= steps; k++) {
        const x = x0 + (x1 - x0) * (k / steps);
        const yy = y + Math.sin(x * 0.045 + t * 1.1 + i) * 1.8 + Math.sin(x * 0.013 - t * 0.6) * 1.2;
        if (k) c.lineTo(x, yy); else c.moveTo(x, yy);
      }
      c.stroke();
    }
  }

  /* A few soft glowing fireflies near the trees on the left/right edges */
  for (const f of CF.extra) {
    const x = f.x + Math.sin(t * 0.23 * f.sp + f.ph) * f.dx;
    const y = f.y + Math.cos(t * 0.19 * f.sp + f.ph * 1.7) * f.dy;
    const bl = Math.max(0, Math.sin(t * f.sp + f.ph));
    const a = (0.12 + 0.7 * bl * bl) * (L ? 0.5 : 1);
    glow(c, x, y, f.r * 4.5, '226,232,140', a * 0.35);
    c.beginPath();
    c.arc(x, y, f.r * 0.7, 0, Math.PI * 2);
    c.fillStyle = 'rgba(240,240,170,' + a.toFixed(3) + ')';
    c.fill();
  }
}

function resizeEmbers() {
  if (!CF.canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth || 360;
  const h = window.innerHeight || 640;
  CF.w = w;
  CF.h = h;
  CF.canvas.width = Math.round(w * dpr);
  CF.canvas.height = Math.round(h * dpr);
  if (CF.ctx) CF.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!CF.particles.length || CF.pMode !== (CF.mode || 'embers') || CF.pw !== w || CF.phh !== h) initParticles(w, h);
}

function drawEmbersFrame(dt, nowSec) {
  const c = CF.ctx;
  if (!c) return;
  const w = CF.w, h = CF.h;
  c.clearRect(0, 0, w, h);
  const mode = CF.mode || 'embers';
  const L = currentMode() === 'light';
  if (mode === 'stars') drawHeavens(c, w, h, dt, nowSec, L);
  else if (mode === 'dust') drawStable(c, w, h, dt, nowSec, L);
  else if (mode === 'mist') drawWaters(c, w, h, dt, nowSec, L);
  else drawCampfire(c, w, h, dt, nowSec, L);
  CF.frames = (CF.frames || 0) + 1;
}

/* THEME-SCROLL-PARALLAX: scroll-linked, damped pan/parallax of the atmospheric painting */
const PX = { raf: 0, x: 0, y: 0, bx: -1, by: -1, on: false };
function pxProgress() {
  const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  return max > 4 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
function pxActive() {
  return CF.imgLayer && isScenic(currentTheme()) && bgPicOn() && bgScrollOn() && !reducedMotion() && !document.hidden && !document.body.classList.contains('playing');
}
function pxApply(x, y, bx, by) {
  const L = CF.imgLayer;
  L.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
  if (Math.abs(bx - PX.bx) > 0.05) { L.style.backgroundPositionX = bx.toFixed(2) + '%'; PX.bx = bx; }
  if (Math.abs(by - PX.by) > 0.05) { L.style.backgroundPositionY = by.toFixed(2) + '%'; PX.by = by; }
}
function pxTick() {
  PX.raf = 0;
  if (!pxActive()) return;
  const p = pxProgress(), w = innerWidth, h = innerHeight;
  const tx = (0.5 - p) * w * 0.08, ty = (0.5 - p) * h * 0.10;
  /* 0.1.83: portrait/narrow stays centered horizontally (gentle 42%..58% pan, never the 0% left edge)
     and frames the lower-middle band vertically (64%..76%) instead of the upper sky */
  const portrait = h > w || w <= 720;
  /* 0.1.84: Bethlehem Stable in portrait frames the warm lantern-lit manger on the left, not the dark center archway */
  const stableLeft = portrait && CF.bg && CF.bg.dataset.scene === 'stable-bethlehem';
  const tbx = stableLeft ? 2 + p * 8 : portrait ? 42 + p * 16 : 46 + p * 8;
  const tby = portrait ? 64 + p * 12 : 55 + p * 16;
  PX.x += (tx - PX.x) * 0.12; PX.y += (ty - PX.y) * 0.12;
  PX.cx = (PX.cx === undefined ? tbx : PX.cx); PX.cy = (PX.cy === undefined ? tby : PX.cy);
  PX.cx += (tbx - PX.cx) * 0.12; PX.cy += (tby - PX.cy) * 0.12;
  pxApply(PX.x, PX.y, PX.cx, PX.cy);
  if (Math.abs(tx - PX.x) > 0.05 || Math.abs(ty - PX.y) > 0.05 || Math.abs(tbx - PX.cx) > 0.02 || Math.abs(tby - PX.cy) > 0.02) PX.raf = requestAnimationFrame(pxTick);
}
function pxKick() { if (!PX.raf && pxActive()) PX.raf = requestAnimationFrame(pxTick); }
function pxPortrait() { return innerHeight > innerWidth || innerWidth <= 720; }
function pxResetStatic() {
  if (PX.raf) { cancelAnimationFrame(PX.raf); PX.raf = 0; }
  const L = CF.imgLayer;
  L.style.transform = 'none';
  L.style.backgroundPosition = pxPortrait() ? ((CF.bg && CF.bg.dataset.scene === 'stable-bethlehem') ? '6% 64%' : '50% 68%') : '50% 50%';
  PX.bx = PX.by = -1; PX.cx = PX.cy = undefined; PX.x = PX.y = 0;
}
function pxSync() {
  if (!CF.imgLayer) return;
  if (!bgScrollOn() || !bgPicOn()) { pxResetStatic(); return; }
  if (CF.imgLayer.style.transform === 'none') { CF.imgLayer.style.transform = ''; CF.imgLayer.style.backgroundPosition = ''; }
  if (reducedMotion()) {
    if (PX.raf) { cancelAnimationFrame(PX.raf); PX.raf = 0; }
    CF.imgLayer.style.transform = ''; CF.imgLayer.style.backgroundPositionX = ''; CF.imgLayer.style.backgroundPositionY = '';
    PX.bx = PX.by = -1; PX.cx = PX.cy = undefined; PX.x = PX.y = 0;
    return;
  }
  pxKick();
}
function initParallax() {
  if (PX.on) return; PX.on = true;
  addEventListener('scroll', pxKick, { passive: true });
  addEventListener('hashchange', () => setTimeout(pxKick, 60));
  addEventListener('resize', pxKick, { passive: true });
  document.addEventListener('visibilitychange', pxSync);
  try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', pxSync); } catch (e) {}
  new MutationObserver(pxSync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(pxSync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-app-theme'] });
}

function startEmbers() {
  const th = currentTheme();
  if (!isAtmos(th)) return;
  if (!bgPicOn() || fxChoice() !== 'auto') { stopEmbers(); return; }
  ensureCampfireDOM();
  const m = atmosOf(th).canvas;
  if (CF.mode !== m) { CF.mode = m; CF.particles = []; }
  resizeEmbers();
  CF.bg.classList.add('live');
  if (reducedMotion()) {
    CF.bg.classList.add('pan-paused');
    CF.running = false;
    if (CF.raf) { cancelAnimationFrame(CF.raf); CF.raf = 0; }
    drawEmbersFrame(0, 1.7);
    return;
  }
  if (document.hidden || document.body.classList.contains('playing')) { CF.bg.classList.add('pan-paused'); return; }
  CF.bg.classList.remove('pan-paused');
  if (CF.running) return;
  CF.running = true;
  CF.lastTs = performance.now();
  const tick = ts => {
    if (!CF.running) return;
    const dt = Math.min(0.06, Math.max(0.001, (ts - CF.lastTs) / 1000));
    CF.lastTs = ts;
    drawEmbersFrame(dt, ts / 1000);
    CF.raf = requestAnimationFrame(tick);
  };
  CF.raf = requestAnimationFrame(tick);
}

function stopEmbers() {
  CF.running = false;
  if (CF.raf) { cancelAnimationFrame(CF.raf); CF.raf = 0; }
  if (CF.bg) CF.bg.classList.add('pan-paused');
  if (CF.bg && !isAtmos(currentTheme())) CF.bg.classList.remove('live');
}

/* ---- Campfire Lo-Fi Audio Player (continuous across chapters, pauses for Living Scenes) ---- */
const AUD = {
  el: null,
  playing: false,
  pausedByScene: false,
  trackId: null,
  themeId: null,
  gen: 0
};

/* Theme music volume: 0..100, persisted in lw.cfVol, default 42 */
function readCfVol() {
  const raw = ls.get(KEY_CF_VOL);
  if (raw === null || raw === undefined || String(raw).trim() === '') return 42;
  const n = Number(raw);
  if (!Number.isFinite(n)) return 42;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function applyCfVol() {
  if (AUD.el) AUD.el.volume = readCfVol() / 100;
}

function setCfVol(v, source) {
  const n = Number(v);
  const vol = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 42;
  ls.set(KEY_CF_VOL, String(vol));
  if (AUD.el) AUD.el.volume = vol / 100;
  syncCfVolUI(source);
  return vol;
}

function volSliderHTML(where) {
  const v = readCfVol();
  return '<label class="cfvol' + (where === 'pop' ? ' cfvol-pop' : '') + '" title="Volume">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z"/><path d="M15.5 8.8a4.2 4.2 0 0 1 0 6.4"/></svg>'
    + '<input type="range" class="cfvolr" min="0" max="100" step="1" value="' + v + '" data-cfvol="1" aria-label="Theme music volume">'
    + '</label>';
}

function syncCfVolUI(source) {
  const v = readCfVol();
  document.querySelectorAll('input[data-cfvol]').forEach(inp => {
    if (inp !== source && inp.value !== String(v)) inp.value = String(v);
    inp.setAttribute('aria-valuetext', v + '%');
  });
}

function ensureAudio() {
  if (AUD.el) { applyCfVol(); return AUD.el; }
  const a = new Audio();
  a.loop = true;
  a.preload = 'none';
  a.volume = readCfVol() / 100;
  a.addEventListener('error', () => {
    if (AUD.playing) {
      AUD.playing = false;
      ls.set(KEY_CF_MUSIC, 'off');
      syncCampfireUI();
    }
  });
  a.addEventListener('ended', () => {
    if (AUD.playing) {
      a.currentTime = 0;
      a.play().catch(() => {});
    }
  });
  AUD.el = a;
  return a;
}

async function playCampfireMusic(userInitiated) {
  const th = currentTheme();
  if (!isAtmos(th)) return false;
  if (document.body.classList.contains('playing')) return false;
  const tr = currentCfTrack(th);
  const a = ensureAudio();
  const gen = ++AUD.gen;
  if (AUD.trackId !== tr.id || AUD.themeId !== th) {
    try { a.pause(); } catch (e) {}
    AUD.trackId = tr.id;
    AUD.themeId = th;
    a.src = tr.src;
    applyCfVol();
  }
  try {
    await a.play();
    if (gen !== AUD.gen || currentTheme() !== th) {
      /* A newer request (theme switch / pause) superseded this one */
      if (gen === AUD.gen) { try { a.pause(); } catch (e) {} }
      return false;
    }
    AUD.playing = true;
    AUD.pausedByScene = false;
    ls.set(KEY_CF_MUSIC, 'on');
    syncCampfireUI();
    return true;
  } catch (e) {
    if (gen !== AUD.gen) return false; /* superseded by a theme switch or pause */
    AUD.playing = false;
    ls.set(KEY_CF_MUSIC, 'off');
    syncCampfireUI();
    if (gen !== AUD.gen) return false;
    if (userInitiated && CTX.toast) {
      CTX.toast(th === 'campfire' ? 'Campfire Lo-Fi audio pack not loaded yet' : atmosOf(th).label + ' audio is not available yet');
    }
    return false;
  }
}

function pauseCampfireMusic(byScene) {
  AUD.gen++;
  if (byScene) {
    if (AUD.playing) AUD.pausedByScene = true;
  } else {
    AUD.pausedByScene = false;
    ls.set(KEY_CF_MUSIC, 'off');
  }
  if (AUD.el && !AUD.el.paused) {
    try { AUD.el.pause(); } catch (e) {}
  }
  AUD.playing = false;
  syncCampfireUI();
}

export function onSceneStart() {
  pauseCampfireMusic(true);
  stopEmbers();
  fxStop(false);
}

export function onSceneEnd() {
  syncAmbientFx();
  if (isAtmos(currentTheme()) && !document.hidden) {
    startEmbers();
    if (AUD.pausedByScene && ls.get(KEY_CF_MUSIC) === 'on') {
      AUD.pausedByScene = false;
      playCampfireMusic(false);
    }
  }
}

function toggleCampfireMusic() {
  if (AUD.playing) pauseCampfireMusic(false);
  else playCampfireMusic(true);
}

function cycleCampfireTrack(nextId) {
  const th = currentTheme();
  const a = atmosOf(th);
  if (!isAtmos(th) || !a.trackKey || a.tracks.length < 2) return;
  const cur = currentCfTrack(th);
  let nx;
  if (nextId) nx = a.tracks.find(t => t.id === nextId) || a.tracks[0];
  else {
    const idx = a.tracks.findIndex(t => t.id === cur.id);
    nx = a.tracks[(idx + 1) % a.tracks.length];
  }
  ls.set(a.trackKey, nx.id);
  const wasPlaying = AUD.playing;
  AUD.trackId = null;
  if (wasPlaying) playCampfireMusic(true);
  syncCampfireUI();
  if (CTX.toast) CTX.toast('Track: ' + nx.name);
}

function cycleCampfireScene(nextId) {
  const th = currentTheme();
  const a = atmosOf(th);
  if (!isAtmos(th) || !a.sceneKey || a.scenes.length < 2) return;
  const cur = currentCfScene(th);
  let nx;
  if (nextId) nx = a.scenes.find(s => s.id === nextId) || a.scenes[0];
  else {
    const idx = a.scenes.findIndex(s => s.id === cur.id);
    nx = a.scenes[(idx + 1) % a.scenes.length];
  }
  ls.set(a.sceneKey, nx.id);
  SCENE_NOW[th] = nx.id;
  applyCampfireScene();
  syncCampfireUI();
  if (CTX.toast) CTX.toast('Campfire scene: ' + nx.name);
}


/* ---- SEARCH-BAR-THEME-AND-READER-FX: optional Ambient FX (lw.fx) ---- */
const KEY_FX = 'lw.fx';
const FX_OPTS = [['auto', 'Theme default'], ['off', 'Off'], ['embers', 'Embers'], ['starlight', 'Starlight'], ['candlelight', 'Candlelight'], ['rain', 'Soft Rain'], ['motes', 'Golden Dust Motes'], ['snow', 'Gentle Snow'], ['petals', 'Rose Petals']];
const fxChoice = () => { const v = ls.get(KEY_FX); return FX_OPTS.some(o => o[0] === v) ? v : 'auto'; };
const AFX = { cv: null, ctx: null, raf: 0, running: false, mode: '', parts: [], extra: [], w: 0, h: 0, last: 0, t: 0, frames: 0, shoot: null };
function fxEnsure() {
  if (AFX.cv) return;
  const cv = document.createElement('canvas');
  cv.id = 'lwfx';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  AFX.cv = cv; AFX.ctx = cv.getContext('2d');
  addEventListener('resize', () => { if (AFX.mode) { fxResize(); if (!AFX.running) fxDraw(0); } }, { passive: true });
}
function fxInit(mode, w, h) {
  const wide = w >= 840, arr = [], ex = [];
  const N = (a, b) => wide ? b : a;
  if (mode === 'embers') {
    for (let i = 0; i < N(30, 48); i++) arr.push({ x: Math.random() * w, y: h * rnd(0.3, 1.05), r: rnd(0.8, 2.1), vy: rnd(12, 26), vx: rnd(-4, 6), ph: rnd(0, 6.28), a: rnd(0.35, 0.8), curl: rnd(0.6, 1.6) });
  } else if (mode === 'starlight') {
    for (let i = 0; i < N(80, 150); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.5, 1.5), ph: rnd(0, 6.28), sp: rnd(0.6, 2.2), a: rnd(0.35, 0.85) });
    AFX.shoot = { on: false, next: rnd(3, 7) };
  } else if (mode === 'rain') {
    for (let i = 0; i < N(46, 80); i++) arr.push({ x: Math.random() * w * 1.1, y: Math.random() * h, len: rnd(9, 20), vy: rnd(260, 420), a: rnd(0.10, 0.24) });
  } else if (mode === 'motes') {
    for (let i = 0; i < N(26, 44); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.7, 2.0), vx: rnd(-4, 6), vy: rnd(-7, -2), ph: rnd(0, 6.28), a: rnd(0.25, 0.6) });
  } else if (mode === 'snow') {
    for (let i = 0; i < N(40, 70); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.9, 2.6), vy: rnd(14, 34), ph: rnd(0, 6.28), sw: rnd(6, 18), a: rnd(0.35, 0.75) });
  } else if (mode === 'petals') {
    for (let i = 0; i < N(16, 26); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(3.5, 6.5), vy: rnd(16, 30), ph: rnd(0, 6.28), sw: rnd(14, 30), rot: rnd(0, 6.28), vr: rnd(-0.8, 0.8), a: rnd(0.35, 0.62), tone: Math.random() });
  }
  AFX.parts = arr; AFX.extra = ex; AFX.mode = mode; AFX.pw = w; AFX.ph = h;
}
function fxResize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth || 360, h = innerHeight || 640;
  AFX.w = w; AFX.h = h;
  AFX.cv.width = Math.round(w * dpr); AFX.cv.height = Math.round(h * dpr);
  AFX.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (AFX.pw !== w || AFX.ph !== h || !AFX.parts.length) fxInit(AFX.mode, w, h);
}
function fxDraw(dt) {
  const c = AFX.ctx, w = AFX.w, h = AFX.h, m = AFX.mode, L = currentMode() === 'light';
  if (!c || !m) return;
  AFX.t += dt;
  const t = AFX.t;
  c.clearRect(0, 0, w, h);
  const P = AFX.parts;
  if (m === 'candlelight') {
    const b = 0.5 + 0.5 * Math.sin(t * 0.9) * 0.7 + 0.15 * Math.sin(t * 2.3);
    const a = (L ? 0.16 : 0.24) * (0.6 + 0.4 * b);
    glow(c, 0, h, w * 0.7, '255,176,84', a);
    glow(c, w, h, w * 0.7, '255,176,84', a);
    glow(c, 0, 0, w * 0.45, '255,190,110', a * 0.45);
    glow(c, w, 0, w * 0.45, '255,190,110', a * 0.45);
  } else if (m === 'embers') {
    const a = (L ? 0.12 : 0.2) * (0.8 + 0.2 * Math.sin(t * 1.3));
    glow(c, w * 0.08, h, w * 0.6, '255,120,40', a);
    glow(c, w * 0.92, h, w * 0.6, '255,120,40', a);
    for (const p of P) {
      p.y -= p.vy * dt; p.x += (p.vx + Math.sin(t * p.curl + p.ph) * 8) * dt;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      const fl = 0.65 + 0.35 * Math.sin(t * 3 + p.ph);
      const al = p.a * fl * flank(p.x, w) * (L ? 0.8 : 1);
      glow(c, p.x, p.y, p.r * 4, '255,140,50', al * 0.5);
      c.fillStyle = (L ? 'rgba(196,84,16,' : 'rgba(255,186,96,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'starlight') {
    for (const p of P) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.sp + p.ph));
      const al = p.a * tw * (0.35 + 0.65 * flank(p.x, w)) * (L ? 0.7 : 1);
      c.fillStyle = (L ? 'rgba(92,74,30,' : 'rgba(236,232,214,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
    const s = AFX.shoot;
    if (s) {
      if (!s.on) { s.next -= dt; if (s.next <= 0 && dt > 0) { s.on = true; s.p = 0; s.x = rnd(0.1, 0.7) * w; s.y = rnd(0.04, 0.3) * h; } }
      else {
        s.p += dt / 0.9;
        const sx = s.x + s.p * w * 0.35, sy = s.y + s.p * h * 0.12, fade = Math.sin(Math.min(1, s.p) * Math.PI) * (L ? 0.45 : 0.7);
        const g = c.createLinearGradient(sx, sy, sx - 70, sy - 24);
        g.addColorStop(0, (L ? 'rgba(120,96,40,' : 'rgba(255,250,230,') + fade.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,250,230,0)');
        c.strokeStyle = g; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 70, sy - 24); c.stroke();
        if (s.p >= 1) { s.on = false; s.next = rnd(6, 12); }
      }
    }
  } else if (m === 'rain') {
    c.lineWidth = 1; c.lineCap = 'round';
    for (const p of P) {
      p.y += p.vy * dt; p.x -= p.vy * 0.18 * dt;
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w * 1.15; }
      c.strokeStyle = (L ? 'rgba(60,80,110,' : 'rgba(190,210,235,') + (p.a * (L ? 1.1 : 1)).toFixed(3) + ')';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.len * 0.18, p.y - p.len); c.stroke();
    }
  } else if (m === 'motes') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 0.6 + p.ph) * 5) * dt;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      if (p.x > w + 6) p.x = -6; else if (p.x < -6) p.x = w + 6;
      const al = p.a * (0.6 + 0.4 * Math.sin(t * 1.1 + p.ph)) * (L ? 0.75 : 1);
      glow(c, p.x, p.y, p.r * 3.5, L ? '190,140,40' : '255,214,130', al * 0.45);
      c.fillStyle = (L ? 'rgba(170,120,30,' : 'rgba(255,226,160,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'snow') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += Math.sin(t * 0.5 + p.ph) * p.sw * dt;
      if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w; }
      const al = p.a * (L ? 0.7 : 0.85);
      c.fillStyle = (L ? 'rgba(120,140,170,' : 'rgba(240,246,255,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'petals') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += Math.sin(t * 0.7 + p.ph) * p.sw * dt; p.rot += p.vr * dt;
      if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 1.2 + p.ph)));
      const al = p.a * (L ? 0.85 : 0.9);
      c.fillStyle = (p.tone < 0.5 ? 'rgba(226,130,150,' : 'rgba(240,170,180,') + al.toFixed(3) + ')';
      c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.8, 0, 0, 6.2832); c.fill();
      c.restore();
    }
  }
  AFX.frames++;
}
function fxStop(hide) {
  AFX.running = false;
  if (AFX.raf) { cancelAnimationFrame(AFX.raf); AFX.raf = 0; }
  if (hide && AFX.cv) { AFX.cv.classList.remove('on'); AFX.ctx && AFX.ctx.clearRect(0, 0, AFX.w, AFX.h); }
}
function syncAmbientFx() {
  const root = document.documentElement, fx = fxChoice();
  root.dataset.fx = fx;
  const custom = fx !== 'auto' && fx !== 'off';
  root.dataset.fxc = custom ? 'on' : 'off';
  if (!custom) { fxStop(true); AFX.mode = ''; return; }
  fxEnsure();
  if (AFX.mode !== fx) { AFX.mode = fx; AFX.parts = []; }
  fxResize();
  AFX.cv.classList.add('on');
  if (reducedMotion()) { fxStop(false); fxDraw(0); return; } /* static frame, no animation */
  if (document.hidden || document.body.classList.contains('playing')) { fxStop(false); return; }
  if (AFX.running) return;
  AFX.running = true; AFX.last = performance.now();
  const tick = ts => {
    if (!AFX.running) return;
    const dt = Math.min(0.06, Math.max(0.001, (ts - AFX.last) / 1000));
    AFX.last = ts;
    fxDraw(dt);
    AFX.raf = requestAnimationFrame(tick);
  };
  AFX.raf = requestAnimationFrame(tick);
}
function setFx(v) {
  if (!FX_OPTS.some(o => o[0] === v)) return;
  ls.set(KEY_FX, v);
  syncAll();
}
function fxSelectHTML() {
  const cur = fxChoice();
  return '<label class="thfxrow"><span class="thfxlbl">Ambient FX</span><select class="thfxsel" data-fxsel="1" aria-label="Ambient FX">'
    + FX_OPTS.map(o => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>').join('')
    + '</select></label>';
}


/* ---- CHAPTER-CHANGE-RANDOM-SCENE-CROSSFADE ---- */
function scenesOf(th) {
  if (ATMOS[th]) return ATMOS[th].scenes || [];
  const r = ROSE_CRIMSON[th];
  if (!r) return [];
  return Array.isArray(r) ? r : (Array.isArray(r.scenes) ? r.scenes : [r]);
}
const SCENE_NOW = {};
function activeScene(th) {
  const list = scenesOf(th);
  const id = SCENE_NOW[th];
  return list.find(s => s.id === id) || (ATMOS[th] ? currentCfScene(th) : list[0]) || list[0];
}
const PXSAVE = { t: '', bx: '', by: '', ok: false };
function rememberPx() {
  if (!CF.imgLayer || PXSAVE.freeze || scrollY <= 2) return;
  PXSAVE.t = CF.imgLayer.style.transform; PXSAVE.bx = CF.imgLayer.style.backgroundPositionX; PXSAVE.by = CF.imgLayer.style.backgroundPositionY; PXSAVE.ok = true;
}
function freezePx() {
  if (!CF.imgLayer || PXSAVE.freeze) return;
  if (scrollY > 2) rememberPx();
  if (PXSAVE.ok) { PXSAVE.freeze = true; setTimeout(() => { PXSAVE.freeze = false; }, 1500); }
}
function ensurePrevLayer() {
  if (CF.prev || !CF.imgLayer) return;
  const prev = document.createElement('div');
  prev.className = 'cf-img cf-img-prev';
  prev.setAttribute('aria-hidden', 'true');
  CF.imgLayer.after(prev);
  CF.prev = prev;
}
let XF_GEN = 0;
async function crossfadeChapterScene() {
  const th = currentTheme();
  if (!isScenic(th) || !bgPicOn()) return;
  ensureCampfireDOM(); ensurePrevLayer();
  const list = scenesOf(th);
  const cur = activeScene(th);
  let nx = cur;
  if (list.length > 1) { const o = list.filter(s => s.id !== (cur && cur.id)); nx = o[Math.floor(Math.random() * o.length)]; }
  if (!nx) return;
  const gen = ++XF_GEN, L = CF.imgLayer, prev = CF.prev;
  /* outgoing layer: freeze the prior painting at its prior parallax position */
  prev.style.transition = 'none';
  prev.style.backgroundImage = L.style.backgroundImage;
  prev.style.transform = (PXSAVE.ok && PXSAVE.t) ? PXSAVE.t : (L.style.transform || '');
  prev.style.backgroundPositionX = (PXSAVE.ok && PXSAVE.bx) ? PXSAVE.bx : L.style.backgroundPositionX;
  prev.style.backgroundPositionY = (PXSAVE.ok && PXSAVE.by) ? PXSAVE.by : L.style.backgroundPositionY;
  prev.style.opacity = '1';
  L.style.transition = 'none';
  L.style.opacity = '0';
  SCENE_NOW[th] = nx.id;
  CF.lastPick = { theme: th, from: cur && cur.id, to: nx.id };
  /* incoming layer starts parallax cleanly from the top of the new chapter */
  if (PX.raf) { cancelAnimationFrame(PX.raf); PX.raf = 0; }
  PX.x = PX.y = 0; PX.cx = PX.cy = undefined; PX.bx = PX.by = -1;
  L.style.transform = ''; L.style.backgroundPosition = '';
  PXSAVE.ok = false; PXSAVE.freeze = false;
  await loadCampfireImage(nx.src);
  if (gen !== XF_GEN) return;
  await applyCampfireScene();
  if (gen !== XF_GEN) return;
  pxSync();
  if (reducedMotion()) { L.style.opacity = ''; prev.style.opacity = '0'; return; }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (gen !== XF_GEN) return;
    L.style.transition = 'opacity .72s ease-in-out';
    prev.style.transition = 'opacity .72s ease-in-out';
    L.style.opacity = '1';
    prev.style.opacity = '0';
    setTimeout(() => { if (gen !== XF_GEN) return; L.style.transition = ''; L.style.opacity = ''; prev.style.transition = ''; }, 800);
  }));
}
let LAST_READ = null;
const readKey = h => { const m = /^#\/read\/([^\/?#]+)\/(\d+)/.exec(h || ''); return m ? m[1] + '/' + (+m[2]) : null; };
function initChapterCrossfade() {
  LAST_READ = readKey(location.hash);
  addEventListener('scroll', rememberPx, { passive: true });
  document.addEventListener('click', freezePx, true);
  document.addEventListener('pointerdown', freezePx, true);
  addEventListener('popstate', freezePx, true);
  addEventListener('hashchange', () => {
    const k = readKey(location.hash);
    if (k && LAST_READ && k !== LAST_READ) crossfadeChapterScene();
    if (k) LAST_READ = k;
  });
}

/* ---- Core Theme Sync ---- */
function updateMetaThemeColor(themeId, mode) {
  const def = APP_THEMES.find(t => t.id === themeId) || APP_THEMES[0];
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', mode === 'light' ? def.metaLight : def.metaDark);
}

let LAST_THEME = null;

function syncAll() { initParallax(); pxSync();
  const t = currentTheme();
  const mode = currentMode();
  const root = document.documentElement;
  root.dataset.appTheme = t;
  root.dataset.colorMode = mode;
  updateMetaThemeColor(t, mode);

  const atmos = isAtmos(t);
  const scenic = isScenic(t);
  root.dataset.scenic = scenic ? 'on' : 'off';
  root.dataset.bgPic = bgPicOn() ? 'on' : 'off';
  root.dataset.bgScroll = bgScrollOn() ? 'on' : 'off';
  const switched = LAST_THEME !== null && LAST_THEME !== t;
  if (scenic && !atmos) applyCampfireScene();
  if (atmos) {
    applyCampfireScene();
    if (bgPicOn() && !document.hidden && !document.body.classList.contains('playing')) startEmbers();
    else stopEmbers();
    /* Switching between atmospheric themes while music plays: swap to the new track, no overlap */
    if (switched && isAtmos(LAST_THEME) && (AUD.playing || AUD.pausedByScene)) {
      if (AUD.el && !AUD.el.paused) { try { AUD.el.pause(); } catch (e) {} }
      AUD.trackId = null;
      if (AUD.pausedByScene || document.body.classList.contains('playing')) {
        AUD.pausedByScene = true;
        AUD.playing = false;
        AUD.themeId = null;
      } else {
        playCampfireMusic(false);
      }
    }
  } else {
    pauseCampfireMusic(false);
    stopEmbers();
  }
  LAST_THEME = t;

  /* Keep Living Scenes Home background synced */
  if (window.LW_homeTheme && typeof window.LW_homeTheme.sync === 'function') {
    window.LW_homeTheme.sync();
  }
  syncAmbientFx();
  syncThemeControls();
  syncCampfireUI();
}

export function setAppTheme(id) {
  if (!validTheme(id)) return;
  ls.set(KEY_THEME, id);
  syncAll();
}

export function setColorMode(mode) {
  const m = mode === 'light' ? 'light' : 'dark';
  ls.set(KEY_MODE, m);
  syncAll();
}

/* ---- UI Builders ---- */
function scenicTogglesHTML() {
  if (!isScenic(currentTheme())) return '';
  const pic = bgPicOn(), scr = bgScrollOn();
  const row = (k, label, on, dis) => '<button type="button" class="thbgtog' + (on && !dis ? ' on' : '') + '" data-bgtog="' + k + '" role="switch" aria-checked="' + (on && !dis) + '"' + (dis ? ' disabled aria-disabled="true"' : '') + '><span>' + label + '</span><i class="thbgsw" aria-hidden="true"></i></button>';
  return '<div class="thbgtogs" role="group" aria-label="Background options">'
    + row('pic', 'Background picture', pic, false)
    + row('scroll', 'Scenery scroll', scr, !pic)
    + '</div>';
}
function setBgToggle(k) {
  const key = k === 'pic' ? KEY_BG_PIC : KEY_BG_SCROLL;
  if (k === 'scroll' && !bgPicOn()) return;
  ls.set(key, ls.get(key) === '0' ? '1' : '0');
  syncAll();
}
function atmosControlsHTML(where) {
  const cur = currentTheme();
  if (!isAtmos(cur)) return '';
  const sc = currentCfScene(cur);
  const tr = currentCfTrack(cur);
  const a = atmosOf(cur);
  const on = AUD.playing;
  return '<div class="thcfbox" data-cfwhere="' + where + '">'
    + '<p class="eyebrow">' + a.label + '</p>'
    + '<div class="thcfrow">'
    + '<button type="button" class="cfbtn cfplay' + (on ? ' on' : '') + '" data-cf="toggle" aria-pressed="' + on + '" aria-label="' + (on ? 'Pause ' : 'Play ') + a.music + '">' + (on ? IC_PAUSE : IC_PLAY) + '<span>' + (on ? 'Pause ' : 'Play ') + a.music + '</span></button>'
    + volSliderHTML('pop')
    + '<button type="button" class="cfbtn cftrack" data-cf="track" aria-label="' + (a.tracks.length > 1 ? 'Switch music track' : 'Music track') + '"' + (a.tracks.length > 1 ? '' : ' disabled') + '>' + IC_MUSIC + '<span class="cflbl">' + tr.name + '</span></button>'
    + (a.scenes.length > 1 ? '<button type="button" class="cfbtn cfscene" data-cf="scene" aria-label="Switch campfire scene" title="Switch backdrop">' + IC_IMG + '<span class="cflbl">' + sc.name + '</span></button>' : '')
    + '</div></div>';
}

export function themeSettingsSection() {
  const cur = currentTheme();
  const mode = currentMode();
  const cards = APP_THEMES.map(t => {
    const on = t.id === cur;
    const sw = t.swatches.map(c => '<span class="thsw" style="background:' + c + '"></span>').join('');
    return '<button type="button" class="thcard' + (on ? ' on' : '') + '" data-apptheme="' + t.id + '" aria-pressed="' + on + '">'
      + '<span class="thsws">' + sw + '</span>'
      + '<span class="thmeta"><b>' + t.name + '</b><small>' + t.tagline + '</small></span>'
      + '</button>';
  }).join('');

  return '<div class="setrow thsetrow">'
    + '<div class="thsethead"><div><b>App Theme</b><p class="dim">Choose your reading atmosphere across the whole app.</p></div>'
    + '<div class="seg thmseg" role="group" aria-label="Appearance mode">'
    + '<button type="button" data-cmode="dark" class="' + (mode === 'dark' ? 'on' : '') + '" aria-pressed="' + (mode === 'dark') + '">' + IC_MOON + 'Dark</button>'
    + '<button type="button" data-cmode="light" class="' + (mode === 'light' ? 'on' : '') + '" aria-pressed="' + (mode === 'light') + '">' + IC_SUN + 'Light</button>'
    + '</div></div>'
    + '<div class="thgrid" role="group" aria-label="App theme">' + cards + '</div>'
    + '<div class="thbgslot">' + scenicTogglesHTML() + '</div>'
    + fxSelectHTML()
    + '<div class="thcfslot">' + atmosControlsHTML('settings') + '</div>'
    + '</div>';
}

export function readerThemePill() {
  const cur = APP_THEMES.find(t => t.id === currentTheme()) || APP_THEMES[0];
  return '<button type="button" class="thpill" data-thopen="1" aria-label="Theme: ' + cur.name + '" title="Change theme">'
    + (cur.id === 'campfire' ? IC_FLAME : IC_PALETTE)
    + '<span class="thpillt">' + cur.short + '</span></button>';
}

/* THEMES-VISIBILITY-CLEANUP: atmospheric controls moved out of the Reader (now in Settings > App Theme and the quick Theme sheet) */
export function campfireBarHTML() {
  return '';
}

function syncThemeControls() {
  const cur = currentTheme();
  const mode = currentMode();
  const def = APP_THEMES.find(t => t.id === cur) || APP_THEMES[0];
  document.querySelectorAll('[data-apptheme]').forEach(b => {
    const on = b.dataset.apptheme === cur;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-cmode]').forEach(b => {
    const on = b.dataset.cmode === mode;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('.thpill').forEach(b => {
    b.setAttribute('aria-label', 'Theme: ' + def.name);
    b.innerHTML = (def.id === 'campfire' ? IC_FLAME : IC_PALETTE) + '<span class="thpillt">' + def.short + '</span>';
  });
}

function syncCampfireUI() {
  document.querySelectorAll('.thcfslot').forEach(slot => {
    const html = atmosControlsHTML('settings');
    if (slot.innerHTML !== html) slot.innerHTML = html;
  });
  document.querySelectorAll('.thbgslot').forEach(slot => {
    const html = scenicTogglesHTML();
    if (slot.innerHTML !== html) slot.innerHTML = html;
  });
  const pop = document.getElementById('thpop');
  if (pop && !pop.hidden) renderPopoverBody(pop);
  syncCfVolUI();
}

/* ---- Quick Theme Popover / Sheet ---- */
let POP = null;
function ensurePopover() {
  if (POP) return POP;
  const el = document.createElement('div');
  el.id = 'thpop';
  el.hidden = true;
  el.innerHTML = '<div class="thscrim" data-thclose="1"></div><div class="thpop-card" role="dialog" aria-label="Choose theme"></div>';
  document.body.appendChild(el);
  POP = el;
  return el;
}

function renderPopoverBody(el) {
  const cur = currentTheme();
  const mode = currentMode();
  const sc = currentCfScene(cur);
  const tr = currentCfTrack(cur);
  const a = atmosOf(cur);
  const cards = APP_THEMES.map(t => {
    const on = t.id === cur;
    const sw = t.swatches.map(c => '<span class="thsw" style="background:' + c + '"></span>').join('');
    return '<button type="button" class="thcard' + (on ? ' on' : '') + '" data-apptheme="' + t.id + '" aria-pressed="' + on + '">'
      + '<span class="thsws">' + sw + '</span>'
      + '<span class="thmeta"><b>' + t.name + '</b><small>' + t.tagline + '</small></span>'
      + '</button>';
  }).join('');

  const cfExtra = atmosControlsHTML('pop');

  el.querySelector('.thpop-card').innerHTML =
    '<button type="button" class="x thclose" data-thclose="1" aria-label="Close theme picker">' + (CTX.I && CTX.I.x ? CTX.I.x : '✕') + '</button>'
    + '<p class="eyebrow">Atmosphere</p>'
    + '<h2 class="thpopt">Choose Theme</h2>'
    + '<div class="seg thmseg thmseg-pop" role="group" aria-label="Appearance mode">'
    + '<button type="button" data-cmode="dark" class="' + (mode === 'dark' ? 'on' : '') + '" aria-pressed="' + (mode === 'dark') + '">' + IC_MOON + 'Dark</button>'
    + '<button type="button" data-cmode="light" class="' + (mode === 'light' ? 'on' : '') + '" aria-pressed="' + (mode === 'light') + '">' + IC_SUN + 'Light</button>'
    + '</div>'
    + '<div class="thgrid" role="group" aria-label="App theme">' + cards + '</div>'
    + scenicTogglesHTML()
    + fxSelectHTML()
    + cfExtra;
}

export function openThemePopover() {
  const el = ensurePopover();
  renderPopoverBody(el);
  el.hidden = false;
  if (CTX.pushPanel) CTX.pushPanel();
}

export function closeThemePopover(noback) {
  if (!POP || POP.hidden) return;
  POP.hidden = true;
  if (!noback && CTX.dropPanel) CTX.dropPanel();
}

/* ---- Init ---- */
export function initThemes(ctx) {
  if (ctx) CTX = Object.assign(CTX, ctx);

  document.addEventListener('click', e => {
    const openB = e.target.closest && e.target.closest('[data-thopen]');
    if (openB) { e.preventDefault(); openThemePopover(); return; }

    const closeB = e.target.closest && e.target.closest('[data-thclose]');
    if (closeB) { e.preventDefault(); closeThemePopover(); return; }

    const thB = e.target.closest && e.target.closest('[data-apptheme]');
    if (thB) {
      e.preventDefault();
      const id = thB.dataset.apptheme;
      setAppTheme(id);
      const def = APP_THEMES.find(x => x.id === id);
      if (def && CTX.toast) CTX.toast('Theme: ' + def.name);
      return;
    }

    const cmB = e.target.closest && e.target.closest('[data-cmode]');
    if (cmB) {
      e.preventDefault();
      setColorMode(cmB.dataset.cmode);
      return;
    }

    const fxB = e.target.closest && e.target.closest('[data-fxsel]');
    if (fxB) return;

    const bgB = e.target.closest && e.target.closest('[data-bgtog]');
    if (bgB) { e.preventDefault(); if (!bgB.disabled) setBgToggle(bgB.dataset.bgtog); return; }

    const cfB = e.target.closest && e.target.closest('[data-cf]');
    if (cfB) {
      e.preventDefault();
      const act = cfB.dataset.cf;
      if (act === 'toggle') toggleCampfireMusic();
      else if (act === 'track') cycleCampfireTrack();
      else if (act === 'scene') cycleCampfireScene();
    }
  });

  document.addEventListener('input', e => {
    const r = e.target;
    if (r && r.matches && r.matches('input[data-cfvol]')) setCfVol(r.value, r);
  });
  document.addEventListener('change', e => {
    const r = e.target;
    if (r && r.matches && r.matches('input[data-cfvol]')) setCfVol(r.value, r);
    if (r && r.matches && r.matches('select[data-fxsel]')) setFx(r.value);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && POP && !POP.hidden) closeThemePopover();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopEmbers(); fxStop(false); }
    else { syncAmbientFx(); if (isAtmos(currentTheme()) && !document.body.classList.contains('playing')) startEmbers(); }
  });

  /* Watch body.playing class as a belt-and-suspenders guard for Living Scenes */
  const bmo = new MutationObserver(() => {
    if (document.body.classList.contains('playing')) onSceneStart();
    else onSceneEnd();
  });
  bmo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  addEventListener('storage', e => {
    if (e.key === KEY_THEME || e.key === KEY_MODE || e.key === KEY_CF_SCENE || e.key === KEY_CF_TRACK) syncAll();
    if (e.key === KEY_CF_VOL) { applyCfVol(); syncCfVolUI(); }
    if (e.key === KEY_BG_PIC || e.key === KEY_BG_SCROLL || e.key === KEY_FX) syncAll();
  });

  window.LW_themes = {
    sceneNow: () => { const t = currentTheme(); const s = activeScene(t); return s ? s.id : null; }, lastPick: () => CF.lastPick || null, scenesOf,
    fx: fxChoice,
    fxState: () => ({ choice: fxChoice(), custom: AFX.mode || null, running: AFX.running, frames: AFX.frames, visible: !!(AFX.cv && AFX.cv.classList.contains('on')), native: CF.running }),
    current: currentTheme,
    mode: currentMode,
    set: setAppTheme,
    setMode: setColorMode,
    open: openThemePopover,
    close: closeThemePopover,
    onSceneStart,
    onSceneEnd,
    themes: APP_THEMES.map(t => t.id),
    campfire: {
      scenes: CAMPFIRE_SCENES,
      tracks: CAMPFIRE_TRACKS,
      scene: currentCfScene,
      track: currentCfTrack,
      setScene: id => cycleCampfireScene(id),
      setTrack: id => cycleCampfireTrack(id),
      toggleMusic: toggleCampfireMusic,
      volume: () => readCfVol(), setVolume: v => setCfVol(v), state: () => ({ volume: AUD.el ? AUD.el.volume : null, vol: readCfVol(), playing: AUD.playing, pausedByScene: AUD.pausedByScene, embers: CF.running, theme: AUD.themeId, canvas: CF.mode || null, src: AUD.el ? AUD.el.currentSrc || AUD.el.src : '', paused: AUD.el ? AUD.el.paused : true, loop: AUD.el ? AUD.el.loop : false, time: AUD.el ? AUD.el.currentTime : 0, backdrop: CF.imgLayer ? CF.imgLayer.style.backgroundImage : '' })
    }
  };

  initChapterCrossfade();
  syncAll();
}
