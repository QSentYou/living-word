/*!
 * Living Word - Creation page-turn FX (Bezalel / Scene Studio, QS-85)
 * Seven edge/frame-only page-turn effects that sit beside the Ember page-turn
 * ("Pentecost Flame Page-Turn", achievements.js maybeFlameTurn()).
 *
 * Mirrors Ember's contract:
 *   - trigger point: window.lw.ach.readerStart(book, chapter), when the chapter key changes
 *   - geometry: same edge bands as Ember (side bands 16px <600w / 20px, top/bottom 12px,
 *     one pixel clear of .reader .verses, bottom clipped above #bnav)
 *   - duration: 520 ms (Ember's achFlameTurn animation), hard cleanup at 540 ms
 *   - low-end test: hardwareConcurrency<=4 || deviceMemory<=4 || navigator.connection.saveData
 *   - stops on: new turn, navigation away, resize, tab hidden, reduced-motion change,
 *     reader removed, incoming chapter with different side margins
 *   - top/bottom bands hide while they would overlap the verses (scroll "protect")
 *   - z-index 60, pointer-events:none, aria-hidden, like .ach-flame-turn
 *
 * Differences (deliberate, documented in README):
 *   - prefers-reduced-motion: Ember shows nothing; these show a simple static edge fade (brief).
 *   - drawing: one canvas clipped to the four bands (Ember uses DOM <i> particles).
 *
 * No dependencies, no assets, no network. Classic script or ES module.
 */
(function (root) {
  'use strict';

  var DURATION = 520;      // Ember: animation:achFlameTurn 520ms
  var CLEANUP_MS = 540;    // Ember: setTimeout(stop, 540)
  var STORE_KEY = 'lw.pageTurnFx';
  var TAU = Math.PI * 2;

  /* ---------------------------------------------------------------- registry */
  var EFFECTS = [
    { id: 'light',  name: 'Light',      ref: 'Genesis 1:3',  refText: 'And God said, Let there be light: and there was light.',
      desc: 'Golden rays and a soft bloom sweep from the turning edge.' },
    { id: 'waters', name: 'Waters',     ref: 'Genesis 1:2',  refText: 'And the Spirit of God moved upon the face of the waters.',
      desc: 'A ripple and wave sheen runs along the frame edge.' },
    { id: 'garden', name: 'Garden',     ref: 'Genesis 2:8',  refText: 'And the LORD God planted a garden eastward in Eden.',
      desc: 'Leaves and petals drift off the turning edge.' },
    { id: 'stars',  name: 'Stars',      ref: 'Genesis 1:16', refText: 'He made the stars also.',
      desc: 'A twinkle trail with a tiny shooting star along the frame.' },
    { id: 'wings',  name: 'Wings',      ref: 'Psalm 91:4',   refText: 'He shall cover thee with his feathers, and under his wings shalt thou trust.',
      desc: 'Soft white feathers and a wing-sweep shimmer.' },
    { id: 'fire',   name: 'Fire',       ref: 'Malachi 3:2',  refText: 'For he is like a refiner\'s fire.',
      desc: 'A refiner\'s-fire flame lick runs along the frame edge (distinct from Ember\'s floating sparks).' },
    { id: 'snow',   name: 'Snow & Ice', ref: 'Job 38:22',    refText: 'Hast thou entered into the treasures of the snow?',
      desc: 'Frost creeps in at the corners, then snowflakes drift down the edges.' }
  ];
  var IDS = EFFECTS.map(function (e) { return e.id; });

  /* ---------------------------------------------------------------- sprites (procedural, cached) */
  var sprites = {};
  function sprite(key, size, paint) {
    if (sprites[key]) return sprites[key];
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    paint(g, size / 2);
    sprites[key] = c;
    return c;
  }
  function glowSprite(key, rgb) {
    return sprite(key, 64, function (g, r) {
      var grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grd.addColorStop(0, 'rgba(' + rgb + ',1)');
      grd.addColorStop(0.25, 'rgba(' + rgb + ',.55)');
      grd.addColorStop(0.6, 'rgba(' + rgb + ',.14)');
      grd.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grd; g.fillRect(-r, -r, r * 2, r * 2);
    });
  }
  function leafSprite(key, a, b) {
    return sprite(key, 48, function (g) {
      g.scale(1.6, 1.6);
      var grd = g.createLinearGradient(-10, 0, 10, 0);
      grd.addColorStop(0, a); grd.addColorStop(1, b);
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(-11, 0);
      g.quadraticCurveTo(0, -7.5, 11, 0);
      g.quadraticCurveTo(0, 7.5, -11, 0);
      g.fill();
      g.strokeStyle = 'rgba(255,255,230,.45)'; g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke();
    });
  }
  function petalSprite() {
    return sprite('petal', 48, function (g) {
      g.scale(1.7, 1.7);
      var grd = g.createRadialGradient(-2, -2, 1, 0, 0, 10);
      grd.addColorStop(0, '#fff4f6'); grd.addColorStop(0.55, '#f6c9d4'); grd.addColorStop(1, '#d98aa0');
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(-8, 1);
      g.bezierCurveTo(-8, -7, -2, -10, 0, -7);
      g.bezierCurveTo(2, -10, 8, -7, 8, 1);
      g.bezierCurveTo(6, 7, -6, 7, -8, 1);
      g.fill();
    });
  }
  function featherSprite() {
    return sprite('feather', 64, function (g) {
      g.scale(1.5, 1.5);
      var grd = g.createLinearGradient(0, -16, 0, 16);
      grd.addColorStop(0, 'rgba(255,255,255,.98)');
      grd.addColorStop(0.6, 'rgba(240,240,246,.85)');
      grd.addColorStop(1, 'rgba(214,214,228,.55)');
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(0, -17);
      g.bezierCurveTo(6.5, -10, 6, 4, 1.2, 11);
      g.lineTo(0, 17);
      g.lineTo(-1.2, 11);
      g.bezierCurveTo(-6, 4, -6.5, -10, 0, -17);
      g.fill();
      g.strokeStyle = 'rgba(170,160,140,.55)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(0, -15); g.lineTo(0, 17); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.5;
      for (var i = -10; i <= 8; i += 3) {
        g.beginPath(); g.moveTo(0, i); g.lineTo(4.2, i + 3.2); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(-4.2, i + 3.2); g.stroke();
      }
    });
  }
  function flakeSprite() {
    return sprite('flake', 48, function (g) {
      g.scale(1.5, 1.5);
      g.strokeStyle = 'rgba(232,244,255,.95)'; g.lineWidth = 1.1; g.lineCap = 'round';
      for (var i = 0; i < 6; i++) {
        g.save(); g.rotate(i * TAU / 6);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -11);
        g.moveTo(0, -6); g.lineTo(2.6, -8.6); g.moveTo(0, -6); g.lineTo(-2.6, -8.6);
        g.stroke(); g.restore();
      }
    });
  }
  function starSprite() {
    return sprite('star', 48, function (g) {
      var grd = g.createRadialGradient(0, 0, 0, 0, 0, 22);
      grd.addColorStop(0, 'rgba(255,250,230,1)'); grd.addColorStop(0.2, 'rgba(255,240,200,.6)'); grd.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = grd; g.fillRect(-24, -24, 48, 48);
      g.fillStyle = 'rgba(255,252,240,.95)';
      g.beginPath();
      for (var i = 0; i < 8; i++) {
        var a = i * TAU / 8, rr = i % 2 ? 2.2 : 11;
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
    });
  }

  /* ---------------------------------------------------------------- helpers */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /* Ember's root opacity curve: 0 -> .5 at 12% -> .42 at 27% -> .48 at 38% -> 0 at 100%.
     We use a smoother premium envelope with the same start/end and similar peak. */
  function envelope(t) {
    var a = t < 0.16 ? easeOut(t / 0.16) : 1 - easeInOut((t - 0.16) / 0.84);
    return clamp(a, 0, 1);
  }
  function lcg(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function reducedMotion() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function lowEndDevice() {
    var n = root.navigator || {};
    return !!((n.hardwareConcurrency && n.hardwareConcurrency <= 4) ||
      (n.deviceMemory && n.deviceMemory <= 4) ||
      (n.connection && n.connection.saveData));
  }

  /* ---------------------------------------------------------------- geometry (copied from Ember) */
  function measure() {
    var view = document.getElementById('view');
    if (!view) return null;
    var reader = view.querySelector('.reader');
    var verses = reader && (reader.querySelector('.verses') || reader.querySelector('.v'));
    if (!reader || !verses) return null;
    var W = document.documentElement.clientWidth || root.innerWidth;
    var H = root.innerHeight;
    var rr = reader.getBoundingClientRect(), tr = verses.getBoundingClientRect();
    var x0 = Math.max(0, Math.ceil(rr.left));
    var x1 = Math.min(W, Math.floor(rr.right));
    var nav = document.getElementById('bnav');
    var y1 = H;
    if (nav && !nav.hidden && getComputedStyle(nav).display !== 'none') {
      var nr = nav.getBoundingClientRect();
      if (nr.height && nr.top > H / 2) y1 = Math.min(H, Math.floor(nr.top));
    }
    var band = W >= 600 ? 20 : 16;
    var wideL = Math.max(0, x0 - Math.max(0, band - Math.floor(tr.left - x0)));
    var wideR = Math.min(W, x1 + Math.max(0, band - Math.floor(x1 - tr.right)));
    var leftEnd = Math.min(Math.floor(tr.left) - 1, wideL + band);
    var rightStart = Math.max(Math.ceil(tr.right) + 1, wideR - band);
    var lw = Math.max(0, leftEnd - wideL);
    var rw = Math.max(0, wideR - rightStart);
    var tb = 12;
    return {
      W: W, H: H, y1: y1, reader: reader, verses: verses,
      text: { left: tr.left, right: tr.right, top: tr.top, bottom: tr.bottom },
      l: { x: wideL, y: 0, w: lw, h: y1 },
      r: { x: rightStart, y: 0, w: rw, h: y1 },
      t: { x: leftEnd, y: 0, w: Math.max(0, rightStart - leftEnd), h: tb },
      b: { x: leftEnd, y: y1 - tb, w: Math.max(0, rightStart - leftEnd), h: tb }
    };
  }

  /* ---------------------------------------------------------------- runtime state */
  var active = null;        // current run
  var forceLow = false;     // demo / QA override
  var listeners = [];

  function stopActive() { if (active) active.stop(); }

  /* ---------------------------------------------------------------- drawing */
  function clipBands(ctx, G, hideTB) {
    ctx.beginPath();
    var sides = ['l', 'r'];
    if (!hideTB) sides.push('t', 'b');
    for (var i = 0; i < sides.length; i++) {
      var q = G[sides[i]];
      if (q.w > 0 && q.h > 0) ctx.rect(q.x, q.y, q.w, q.h);
    }
    ctx.clip();
  }

  /* Frame path: outer screen edge -> around the corners -> along the frame.
     Used by effects that travel "along the frame". Returns points every ~step px. */
  function framePoints(G, step) {
    var pts = [];
    var L = G.l, R = G.r;
    var lx = L.x + L.w * 0.5, rx = R.x + R.w * 0.5;
    var topY = G.t.h * 0.5, botY = G.b.y + G.b.h * 0.5;
    function seg(x1, y1, x2, y2) {
      var d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(d / step));
      for (var i = 0; i < n; i++) pts.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
    }
    // start bottom-left, up the left edge, across the top, down the right edge, across the bottom
    seg(lx, botY, lx, topY);
    seg(lx, topY, rx, topY);
    seg(rx, topY, rx, botY);
    seg(rx, botY, lx, botY);
    return pts;
  }

  function edgeGradient(ctx, q, side, stops) {
    var g;
    if (side === 'l') g = ctx.createLinearGradient(q.x, 0, q.x + q.w, 0);
    else if (side === 'r') g = ctx.createLinearGradient(q.x + q.w, 0, q.x, 0);
    else if (side === 't') g = ctx.createLinearGradient(0, q.y, 0, q.y + q.h);
    else g = ctx.createLinearGradient(0, q.y + q.h, 0, q.y);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  function frameGlow(ctx, G, hideTB, rgb, alpha, core) {
    var sides = ['l', 'r'];
    if (!hideTB) sides.push('t', 'b');
    for (var i = 0; i < sides.length; i++) {
      var s = sides[i], q = G[s];
      if (q.w <= 0 || q.h <= 0) continue;
      ctx.fillStyle = edgeGradient(ctx, q, s, [
        [0, 'rgba(' + rgb + ',' + (core == null ? 0.95 : core) + ')'],
        [0.08, 'rgba(' + rgb + ',' + (alpha * 0.75).toFixed(3) + ')'],
        [0.5, 'rgba(' + rgb + ',' + (alpha * 0.28).toFixed(3) + ')'],
        [1, 'rgba(' + rgb + ',0)']
      ]);
      ctx.fillRect(q.x, q.y, q.w, q.h);
    }
  }

  function blit(ctx, img, x, y, w, h, rot, alpha) {
    if (alpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  /* side columns helper: iterate left and right bands */
  function eachSide(G, fn) {
    if (G.l.w > 0) fn(G.l, 'l');
    if (G.r.w > 0) fn(G.r, 'r');
  }

  /* ================================================================ EFFECTS */
  var DRAW = {};
  var TINT = {
    light: '255,214,130', waters: '120,200,230', garden: '170,210,120', stars: '220,226,255',
    wings: '245,245,250', fire: '255,150,60', snow: '200,230,255'
  };

  /* ---- fallback painters ---- */
  function drawStaticGlow(ctx, G, hideTB, id, t) {
    // low-end fallback: a static frame glow in the effect's colour, fading with the envelope
    frameGlow(ctx, G, hideTB, TINT[id], 0.85, 0.9);
  }
  function drawReducedFade(ctx, G, hideTB, id, t) {
    // reduced motion: simple fade in/out of a soft edge glow, no movement
    var a = t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7;
    ctx.globalAlpha *= clamp(a, 0, 1) * 0.8;
    frameGlow(ctx, G, hideTB, TINT[id], 0.6, 0.7);
  }

  /* ---- LIGHT: golden rays and bloom sweeping from the turning edge ---- */
  DRAW.light = function (ctx, G, t, S) {
    var dir = S.dir;                          // +1: turning edge is right, -1: left
    var lead = dir > 0 ? G.r : G.l;           // the edge the page turns from
    var trail = dir > 0 ? G.l : G.r;
    var bloom = glowSprite('g-gold', '255,226,160');
    var hot = glowSprite('g-white', '255,248,225');
    frameGlow(ctx, G, S.hideTB, TINT.light, 0.55, 0.75);
    // bloom travelling down the turning edge
    var by = -G.H * 0.15 + easeInOut(t) * G.H * 1.3;
    var bx = dir > 0 ? lead.x + lead.w : lead.x;
    blit(ctx, bloom, bx, by, 150, 260, 0, 0.95);
    blit(ctx, hot, bx, by, 50, 110, 0, 0.8);
    // rays: diagonal shafts fanning out of the turning edge, sweeping downward
    var n = S.low ? 4 : 9;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) {
      var ph = i / n;
      var yy = ((ph + t * 0.9) % 1) * (G.H + 160) - 80;
      var len = 90 + 60 * Math.sin(ph * 9.1 + 1);
      var a = 0.42 + 0.25 * Math.sin(ph * 5 + t * 6);
      var grd = ctx.createLinearGradient(bx, yy, bx - dir * len, yy + len * 0.55);
      grd.addColorStop(0, 'rgba(255,232,170,' + a.toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(bx, yy - 5); ctx.lineTo(bx, yy + 7);
      ctx.lineTo(bx - dir * len, yy + len * 0.55 + 16);
      ctx.lineTo(bx - dir * len, yy + len * 0.55 - 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // soft answer-glow on the far edge, slightly delayed
    var ty = -G.H * 0.15 + easeInOut(clamp(t - 0.12, 0, 1)) * G.H * 1.3;
    blit(ctx, bloom, dir > 0 ? trail.x : trail.x + trail.w, ty, 110, 220, 0, 0.55);
    // glints along top and bottom bands
    if (!S.hideTB) {
      var m = S.low ? 3 : 7;
      for (var k = 0; k < m; k++) {
        var u = (k + 0.5) / m;
        var gx = G.t.x + ((u + (dir > 0 ? -t * 0.35 : t * 0.35)) % 1 + 1) % 1 * G.t.w;
        var tw = 0.5 + 0.5 * Math.sin(t * 14 + k * 2.3);
        blit(ctx, hot, gx, G.t.h * 0.5, 26, 10, 0, 0.55 * tw);
        blit(ctx, bloom, G.b.x + G.b.w - (gx - G.t.x), G.b.y + G.b.h * 0.5, 34, 12, 0, 0.45 * tw);
      }
    }
  };

  /* ---- WATERS: ripple / wave sheen along the edge ---- */
  DRAW.waters = function (ctx, G, t, S) {
    frameGlow(ctx, G, S.hideTB, '70,150,200', 0.45, 0.6);
    var sheen = glowSprite('g-water', '190,235,255');
    var lines = S.low ? 2 : 3;
    eachSide(G, function (q, side) {
      var outer = side === 'l' ? q.x : q.x + q.w;
      var sgn = side === 'l' ? 1 : -1;
      for (var j = 0; j < lines; j++) {
        var base = 2.5 + j * (q.w - 4) / lines;
        ctx.beginPath();
        for (var y = 0; y <= q.h; y += 6) {
          var x = outer + sgn * (base + Math.sin(y * 0.035 - t * 9 + j * 1.7) * 2.2 + Math.sin(y * 0.011 + t * 4) * 1.2);
          if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(200,238,255,' + (0.55 - j * 0.13).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // ripple rings expanding from points on the edge, travelling down
      var rings = S.low ? 2 : 4;
      for (var r = 0; r < rings; r++) {
        var cy = ((r + 0.5) / rings + t * 0.35) % 1 * q.h;
        var age = (t * 1.6 + r * 0.27) % 1;
        ctx.save();
        ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip();
        for (var k = 0; k < 2; k++) {
          var rad = (age * 26) + k * 6;
          ctx.beginPath(); ctx.arc(outer, cy, rad, 0, TAU);
          ctx.strokeStyle = 'rgba(210,242,255,' + ((1 - age) * 0.5).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
      // moving sheen
      var sy = ((side === 'l' ? t : 1 - t) * 1.2 - 0.1) * q.h;
      blit(ctx, sheen, q.x + q.w / 2, sy, q.w * 2.2, 150, 0, 0.55);
    });
    if (!S.hideTB) {
      ['t', 'b'].forEach(function (s, idx) {
        var q = G[s];
        var outer = s === 't' ? q.y : q.y + q.h, sgn = s === 't' ? 1 : -1;
        ctx.beginPath();
        for (var x = q.x; x <= q.x + q.w; x += 6) {
          var y = outer + sgn * (4 + Math.sin(x * 0.04 + (idx ? -1 : 1) * t * 10) * 1.8);
          if (x === q.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(200,238,255,.45)'; ctx.lineWidth = 1.1; ctx.stroke();
        var sx = q.x + ((idx ? 1 - t : t) * 1.2 - 0.1) * q.w;
        blit(ctx, sheen, sx, q.y + q.h / 2, 160, q.h * 2.2, 0, 0.5);
      });
    }
  };

  /* ---- GARDEN: leaves and petals drifting off the edge ---- */
  DRAW.garden = function (ctx, G, t, S) {
    frameGlow(ctx, G, S.hideTB, TINT.garden, 0.32, 0.45);
    var leaves = [leafSprite('leaf-a', '#6f9a3c', '#b9d36a'), leafSprite('leaf-b', '#3f6b2e', '#8fb356'), leafSprite('leaf-c', '#9a7a2e', '#d8b45a')];
    var petal = petalSprite();
    var parts = S.parts.garden;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var lt = (t - p.delay) / (1 - p.delay);
      if (lt <= 0) continue;
      var q = p.side === 'l' ? G.l : G.r;
      if (q.w <= 0) continue;
      var inner = p.side === 'l' ? q.x + q.w : q.x;
      var out = p.side === 'l' ? -1 : 1;
      // born at the inner edge (beside the text, never over it), drift outward and fall, swaying
      var x = inner + out * (2 + easeOut(lt) * (q.w + 10) * p.reach) + Math.sin(lt * 9 + p.ph) * 3;
      var y = p.y * G.H + lt * p.fall * G.H * 0.35;
      var rot = p.rot + lt * p.spin;
      var a = lt < 0.15 ? lt / 0.15 : 1 - Math.max(0, (lt - 0.7) / 0.3);
      var img = p.petal ? petal : leaves[p.kind];
      var sz = p.petal ? p.size * 0.9 : p.size;
      blit(ctx, img, x, y, sz * 1.25, sz * (p.petal ? 1.1 : 0.8) * (0.6 + 0.4 * Math.abs(Math.cos(lt * 7 + p.ph))), rot, a * 0.95);
    }
    if (!S.hideTB) {
      var tp = S.parts.gardenTB;
      for (var k = 0; k < tp.length; k++) {
        var q2 = tp[k];
        var l2 = (t - q2.delay) / (1 - q2.delay);
        if (l2 <= 0) continue;
        var band = q2.top ? G.t : G.b;
        var xx = band.x + q2.u * band.w + Math.sin(l2 * 8 + q2.ph) * 6;
        var yy = q2.top ? band.y + 1 + l2 * (band.h + 4) : band.y + band.h - 1 - l2 * (band.h + 4);
        blit(ctx, q2.petal ? petal : leaves[q2.kind], xx, yy, q2.size, q2.size * 0.7, q2.rot + l2 * q2.spin, (1 - l2) * 0.9);
      }
    }
  };

  /* ---- STARS: twinkle trail and a tiny shooting star along the frame ---- */
  DRAW.stars = function (ctx, G, t, S) {
    frameGlow(ctx, G, S.hideTB, '120,140,220', 0.28, 0.4);
    var star = starSprite();
    var pts = S.parts.frame;
    var head = easeInOut(clamp(t / 0.75, 0, 1));
    var n = pts.length;
    var count = S.low ? Math.ceil(n / 2) : n;
    for (var i = 0; i < count; i++) {
      var idx = S.low ? i * 2 : i;
      var u = idx / n;
      var lit = clamp((head - u) / 0.08, 0, 1);
      if (lit <= 0) continue;
      var tw = 0.55 + 0.45 * Math.sin(t * 22 + idx * 1.9);
      var p = pts[idx];
      blit(ctx, star, p[0], p[1], 9 + 5 * tw, 9 + 5 * tw, t * 0.6, lit * tw * 0.95);
    }
    // tiny shooting star following the head along the frame
    var hi = Math.min(n - 1, Math.floor(head * n));
    var tail = S.low ? 6 : 12;
    for (var k = 0; k < tail; k++) {
      var j = hi - k;
      if (j < 0) break;
      var q = pts[j];
      var a = (1 - k / tail) * (t < 0.8 ? 1 : (1 - t) / 0.2);
      blit(ctx, star, q[0], q[1], 5 - k * 0.25, 5 - k * 0.25, 0, a * 0.7);
    }
    var hp = pts[hi];
    blit(ctx, star, hp[0], hp[1], 20, 20, t, t < 0.85 ? 1 : (1 - t) / 0.15);
  };

  /* ---- WINGS: soft white feathers and a wing-sweep shimmer ---- */
  DRAW.wings = function (ctx, G, t, S) {
    frameGlow(ctx, G, S.hideTB, TINT.wings, 0.3, 0.5);
    var feather = featherSprite();
    var shim = glowSprite('g-wing', '255,255,255');
    // wing-sweep shimmer: a soft white band sweeping down both side edges
    eachSide(G, function (q, side) {
      var sy = (side === 'l' ? easeInOut(t) : easeInOut(clamp(t - 0.08, 0, 1))) * (q.h + 200) - 100;
      blit(ctx, shim, q.x + q.w / 2, sy, q.w * 3, 220, 0, 0.55);
    });
    var parts = S.parts.wings;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var lt = (t - p.delay) / (1 - p.delay);
      if (lt <= 0) continue;
      var q = p.side === 'l' ? G.l : G.r;
      if (q.w <= 0) continue;
      // feathers sway side to side as they fall, like a feather rocking down
      var sway = Math.sin(lt * 6 + p.ph);
      var x = q.x + q.w * (0.5 + 0.28 * sway);
      var y = p.y * G.H + lt * p.fall * G.H * 0.3;
      var rot = sway * 0.9 + p.rot;
      var a = lt < 0.18 ? lt / 0.18 : 1 - Math.max(0, (lt - 0.72) / 0.28);
      blit(ctx, feather, x, y, p.size * 0.55, p.size, rot, a * 0.95);
    }
    if (!S.hideTB) {
      var sx = G.t.x + easeInOut(t) * G.t.w;
      blit(ctx, shim, sx, G.t.h / 2, 200, G.t.h * 2.4, 0, 0.5);
      blit(ctx, shim, G.b.x + G.b.w - (sx - G.t.x), G.b.y + G.b.h / 2, 200, G.b.h * 2.4, 0, 0.45);
    }
  };

  /* ---- FIRE: refiner's-fire flame lick along the frame edge ---- */
  DRAW.fire = function (ctx, G, t, S) {
    // Separate flame tongues rooted on the outer frame edge, licking inward, with a bright core.
    // A wave of taller tongues ("lick") travels along the frame. Distinct from Ember's drifting round sparks.
    var prog = easeOut(clamp(t / 0.6, 0, 1));
    function tongues(q, side) {
      var vertical = side === 'l' || side === 'r';
      var len = vertical ? q.h : q.w;
      var depth = vertical ? q.w : q.h;
      if (len <= 0 || depth <= 0) return;
      var outer = side === 'l' ? q.x : side === 'r' ? q.x + q.w : side === 't' ? q.y : q.y + q.h;
      var sgn = (side === 'l' || side === 't') ? 1 : -1;
      var pitch = S.low ? 22 : 15;
      var n = Math.ceil(len / pitch) + 1;
      // backing glow along the root
      ctx.save();
      ctx.fillStyle = edgeGradient(ctx, q, side, [[0, 'rgba(160,40,8,.55)'], [0.6, 'rgba(120,30,6,.18)'], [1, 'rgba(120,30,6,0)']]);
      ctx.fillRect(q.x, q.y, q.w, q.h);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < n; i++) {
        var c = i * pitch + pitch * 0.5;
        var u = c / len;
        var front = Math.exp(-Math.pow((u - prog) * 3.6, 2));
        var flick = 0.5 + 0.5 * Math.sin(t * 30 + i * 2.3) * Math.sin(t * 19 - i * 1.1 + 0.7);
        var hgt = depth * (0.42 + 0.5 * flick) * (0.55 + 0.45 * front);
        hgt = Math.min(depth * 0.98, hgt);
        var wdt = pitch * (0.42 + 0.08 * flick);
        var sway = Math.sin(t * 17 + i * 1.7) * pitch * 0.22;
        for (var L = 0; L < 3; L++) {
          var sc = 1 - L * 0.3;
          var hh = hgt * sc, ww = wdt * sc;
          var tipC = c + sway * (1 + L * 0.3);
          ctx.beginPath();
          if (vertical) {
            ctx.moveTo(outer, c - ww);
            ctx.quadraticCurveTo(outer + sgn * hh * 0.55, c - ww * 0.9, outer + sgn * hh, tipC);
            ctx.quadraticCurveTo(outer + sgn * hh * 0.55, c + ww * 0.9, outer, c + ww);
          } else {
            ctx.moveTo(c - ww, outer);
            ctx.quadraticCurveTo(c - ww * 0.9, outer + sgn * hh * 0.55, tipC, outer + sgn * hh);
            ctx.quadraticCurveTo(c + ww * 0.9, outer + sgn * hh * 0.55, c + ww, outer);
          }
          ctx.closePath();
          ctx.fillStyle = L === 0 ? 'rgba(220,60,12,.75)' : L === 1 ? 'rgba(255,140,30,.8)' : 'rgba(255,226,140,.9)';
          ctx.fill();
        }
      }
      ctx.restore();
    }
    eachSide(G, tongues);
    if (!S.hideTB) { tongues(G.t, 't'); tongues(G.b, 'b'); }
  };

  /* ---- SNOW & ICE: frost creeping in at the corners, then snowflakes ---- */
  DRAW.snow = function (ctx, G, t, S) {
    var frost = clamp(t / 0.45, 0, 1);
    var ice = glowSprite('g-ice', '215,238,255');
    // corner frost glow grows in
    var corners = [[G.l.x, 0], [G.r.x + G.r.w, 0], [G.l.x, G.y1], [G.r.x + G.r.w, G.y1]];
    for (var c = 0; c < corners.length; c++) {
      blit(ctx, ice, corners[c][0], corners[c][1], 70 * easeOut(frost) + 10, 150 * easeOut(frost) + 10, 0, 0.55 * frost);
    }
    frameGlow(ctx, G, S.hideTB, TINT.snow, 0.35 * frost, 0.7 * frost);
    // frost crystals: dendrite branches growing from the corners along the side bands
    var branches = S.parts.frost;
    ctx.save();
    ctx.lineCap = 'round';
    for (var i = 0; i < branches.length; i++) {
      var b = branches[i];
      var q = b.side === 'l' ? G.l : G.r;
      if (q.w <= 0) continue;
      var g = clamp((frost - b.delay) / (1 - b.delay), 0, 1);
      if (g <= 0) continue;
      var ox = b.side === 'l' ? q.x : q.x + q.w;
      var sgn = b.side === 'l' ? 1 : -1;
      var oy = b.top ? 0 : G.y1;
      var vy = b.top ? 1 : -1;
      var L = b.len * g;
      var ex = ox + sgn * Math.cos(b.ang) * L * 0.55, ey = oy + vy * Math.sin(b.ang) * L;
      ctx.strokeStyle = 'rgba(226,242,255,' + (0.75 * (1 - b.delay)).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
      var twigs = S.low ? 2 : 4;
      for (var k = 1; k <= twigs; k++) {
        var f = k / (twigs + 1);
        if (f > g) break;
        var tx = ox + (ex - ox) * f, ty = oy + (ey - oy) * f;
        var tl = 5 * (1 - f * 0.5) * g;
        ctx.beginPath();
        ctx.moveTo(tx, ty); ctx.lineTo(tx + sgn * tl * 0.6, ty + vy * tl * 0.2);
        ctx.moveTo(tx, ty); ctx.lineTo(tx + sgn * tl * 0.1, ty + vy * tl);
        ctx.stroke();
      }
    }
    ctx.restore();
    // snowflakes after the frost has crept in
    var flake = flakeSprite();
    var parts = S.parts.snow;
    for (var j = 0; j < parts.length; j++) {
      var p = parts[j];
      var lt = (t - 0.3 - p.delay * 0.4) / 0.7;
      if (lt <= 0) continue;
      var qq = p.side === 'l' ? G.l : G.r;
      if (qq.w <= 0) continue;
      var x = qq.x + qq.w * (0.5 + 0.3 * Math.sin(lt * 7 + p.ph));
      var y = p.y * G.H + lt * p.fall * G.H * 0.3;
      var a = lt < 0.2 ? lt / 0.2 : 1 - Math.max(0, (lt - 0.75) / 0.25);
      blit(ctx, flake, x, y, p.size, p.size, p.rot + lt * p.spin, a * 0.95);
    }
  };

  function makeParts(seed, low) {
    var rnd = lcg(seed);
    var div = low ? 2 : 1;
    var garden = [], gardenTB = [], wings = [], snow = [], frost = [];
    var n = Math.round(16 / div);
    for (var i = 0; i < n; i++) {
      garden.push({ side: i % 2 ? 'r' : 'l', y: (Math.floor(i / 2) + 0.2 + rnd() * 0.6) / Math.ceil(n / 2), delay: rnd() * 0.35,
        reach: 0.6 + rnd() * 0.5, fall: 0.5 + rnd() * 0.8, ph: rnd() * TAU, rot: rnd() * TAU, spin: (rnd() - 0.5) * 8,
        petal: rnd() < 0.45, kind: Math.floor(rnd() * 3), size: 11 + rnd() * 7 });
    }
    for (var k = 0; k < Math.round(6 / div); k++) {
      gardenTB.push({ top: k % 2 === 0, u: rnd(), delay: rnd() * 0.3, ph: rnd() * TAU, rot: rnd() * TAU, spin: (rnd() - 0.5) * 6,
        petal: rnd() < 0.5, kind: Math.floor(rnd() * 3), size: 9 + rnd() * 4 });
    }
    var m = Math.round(10 / div);
    for (var j = 0; j < m; j++) {
      wings.push({ side: j % 2 ? 'r' : 'l', y: (Math.floor(j / 2) + 0.2 + rnd() * 0.6) / Math.ceil(m / 2), delay: rnd() * 0.35,
        fall: 0.5 + rnd() * 0.6, ph: rnd() * TAU, rot: (rnd() - 0.5) * 0.6, size: 22 + rnd() * 12 });
    }
    var s = Math.round(14 / div);
    for (var q = 0; q < s; q++) {
      snow.push({ side: q % 2 ? 'r' : 'l', y: rnd(), delay: rnd(), ph: rnd() * TAU, fall: 0.5 + rnd() * 0.7, rot: rnd() * TAU,
        spin: (rnd() - 0.5) * 3, size: 7 + rnd() * 6 });
    }
    for (var f = 0; f < 4; f++) {
      var cnt = low ? 3 : 5;
      for (var b = 0; b < cnt; b++) {
        frost.push({ side: f % 2 ? 'r' : 'l', top: f < 2, ang: 0.35 + rnd() * 1.0, len: 40 + rnd() * 90, delay: rnd() * 0.35 });
      }
    }
    return { garden: garden, gardenTB: gardenTB, wings: wings, snow: snow, frost: frost, frame: null };
  }

  /* ================================================================ RUN */
  function play(id, opts) {
    opts = opts || {};
    stopActive();
    if (IDS.indexOf(id) < 0) return null;
    if (document.hidden && !opts.force) return null;
    if (reducedMotion() && !opts.force) return null; /* match Ember: no effect under reduced motion */
    var G = measure();
    if (!G) return null;

    var rm = opts.reducedMotion != null ? !!opts.reducedMotion : reducedMotion();
    var low = opts.low != null ? !!opts.low : (forceLow || lowEndDevice());
    var mode = rm ? 'reduced' : (low ? 'low' : 'full');
    var dir = opts.dir === 'prev' || opts.dir === -1 ? -1 : 1;
    var dur = opts.duration || DURATION;

    var dpr = Math.min(rm || low ? 1 : 1.5, root.devicePixelRatio || 1);
    var cv = document.createElement('canvas');
    cv.className = 'lw-ptfx go';
    cv.setAttribute('aria-hidden', 'true');
    cv.dataset.fx = id;
    cv.dataset.mode = mode;
    cv.dataset.low = low ? '1' : '0';
    cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr);
    cv.style.width = G.W + 'px'; cv.style.height = G.H + 'px';
    var ctx = cv.getContext('2d');

    var parts = makeParts(17, low || rm);
    parts.frame = framePoints(G, low ? 44 : 26);

    var run = {
      id: id, mode: mode, canvas: cv, raf: 0, timer: 0, observer: null, ended: false,
      frames: 0, frameTimes: [], drawMs: [], t0: 0, last: 0, hideTB: false
    };

    function protect() {
      if (run.ended) return;
      var v = G.reader.querySelector('.verses') || G.reader.querySelector('.v') || G.verses;
      if (!v || !v.isConnected) return;
      var t = v.getBoundingClientRect();
      var hit = false;
      ['t', 'b'].forEach(function (s) {
        var e = G[s];
        if (t.top < e.y + e.h && t.bottom > e.y) hit = true;
      });
      run.hideTB = hit;
    }

    var hash = location.hash;
    var before = G.reader;
    function onNav() { if (location.hash !== hash) run.stop(); }
    function onHide() { if (document.hidden) run.stop(); }
    function onMotion() { if (reducedMotion() && mode !== 'reduced') run.stop(); }
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;

    run.stop = function () {
      if (run.ended) return;
      run.ended = true;
      if (run.raf) cancelAnimationFrame(run.raf);
      clearTimeout(run.timer);
      if (run.observer) run.observer.disconnect();
      removeEventListener('hashchange', onNav);
      removeEventListener('resize', run.stop);
      removeEventListener('scroll', protect);
      document.removeEventListener('visibilitychange', onHide);
      if (mq && mq.removeEventListener) mq.removeEventListener('change', onMotion);
      cv.remove();
      if (active === run) active = null;
      listeners.forEach(function (fn) { try { fn({ type: 'end', id: id, mode: mode }); } catch (e) {} });
    };

    function render(now) {
      if (run.ended) return;
      if (!run.t0) { run.t0 = now; run.last = now; }
      var t = clamp((now - run.t0) / dur, 0, 1);
      var ds = performance.now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, G.W, G.H);
      ctx.save();
      clipBands(ctx, G, run.hideTB);
      var S = { low: low, dir: dir, hideTB: run.hideTB, parts: parts };
      if (mode === 'reduced') drawReducedFade(ctx, G, run.hideTB, id, t);
      else {
        ctx.globalAlpha = mode === 'low' ? Math.min(1, envelope(t) * 1.6) : envelope(t);
        if (mode === 'low') drawStaticGlow(ctx, G, run.hideTB, id, t);
        else DRAW[id](ctx, G, t, S);
      }
      ctx.restore();
      run.frames++;
      if (run.frames > 1) run.frameTimes.push(now - run.last);
      run.last = now;
      run.drawMs.push(performance.now() - ds);
      if (opts.hold != null && t >= opts.hold) { run.held = true; return; }   // QA: freeze at mid-turn
      if (t >= 1) { run.stop(); return; }
      run.raf = requestAnimationFrame(render);
    }

    protect();
    document.body.appendChild(cv);
    addEventListener('hashchange', onNav);
    addEventListener('resize', run.stop);
    addEventListener('scroll', protect, { passive: true });
    document.addEventListener('visibilitychange', onHide);
    if (mq && mq.addEventListener) mq.addEventListener('change', onMotion);
    run.observer = new MutationObserver(function () {
      var view = document.getElementById('view');
      var now = view && view.querySelector('.reader');
      if (!now) { run.stop(); return; }
      if (now !== before) {
        var v = now.querySelector('.verses') || now.querySelector('.v');
        if (v) {
          var t = v.getBoundingClientRect();
          if ((G.l.w > 0 && G.l.x + G.l.w > t.left) || (G.r.w > 0 && G.r.x < t.right)) { run.stop(); return; }
        }
        G.reader = now;
        protect();
      }
    });
    var view = document.getElementById('view');
    if (view) run.observer.observe(view, { childList: true });
    if (opts.hold == null) run.timer = setTimeout(run.stop, Math.max(CLEANUP_MS, dur + 20));
    run.raf = requestAnimationFrame(render);
    active = run;
    listeners.forEach(function (fn) { try { fn({ type: 'start', id: id, mode: mode }); } catch (e) {} });
    return run;
  }

  /* ================================================================ selection + Ember hook */
  function getSelected() {
    try { var v = localStorage.getItem(STORE_KEY); return v || 'ember'; } catch (e) { return 'ember'; }
  }
  function setSelected(v) {
    v = String(v || 'ember');
    if (v !== 'ember' && v !== 'off' && IDS.indexOf(v) < 0) return false;
    try { localStorage.setItem(STORE_KEY, v); } catch (e) {}
    return true;
  }

  var hook = { on: false, lastKey: null, orig: null, wrapped: null };

  /* Call from the same place Ember fires: achievements.js readerStart(), after the key check.
     Returns true if a creation effect ran (Forge should then skip maybeFlameTurn). */
  function onChapterChange(book, chapter, meta) {
    var sel = getSelected();
    if (IDS.indexOf(sel) < 0) return false;       // 'ember' or 'off' -> Ember keeps its own logic
    play(sel, { dir: meta && meta.dir });
    return true;
  }

  /* Optional drop-in: wraps window.lw.ach.readerStart so no achievements.js edit is needed.
     Same trigger as Ember: fires only when the chapter key changes. */
  function install() {
    var ach = root.lw && root.lw.ach;
    if (!ach || typeof ach.readerStart !== 'function' || hook.on) return false;
    hook.orig = ach.readerStart;
    hook.wrapped = function (book, chapter) {
      var key = book + '.' + chapter;
      var changed = hook.lastKey && hook.lastKey !== key;
      hook.lastKey = key;
      var r = hook.orig.apply(this, arguments);
      if (changed) {
        var sel = getSelected();
        if (IDS.indexOf(sel) >= 0) {
          play(sel);
          // Ember is always-on in RC builds; remove its overlay so only the chosen effect shows.
          var em = document.querySelectorAll('.ach-flame-turn');
          for (var i = 0; i < em.length; i++) em[i].remove();
        } else if (sel === 'off') {
          var em2 = document.querySelectorAll('.ach-flame-turn');
          for (var j = 0; j < em2.length; j++) em2[j].remove();
        }
      }
      return r;
    };
    ach.readerStart = hook.wrapped;
    hook.on = true;
    return true;
  }
  function uninstall() {
    var ach = root.lw && root.lw.ach;
    if (!hook.on || !ach) return;
    if (ach.readerStart === hook.wrapped) ach.readerStart = hook.orig;
    hook.on = false;
  }

  var api = {
    version: '1.0.0',
    DURATION: DURATION,
    effects: EFFECTS.map(function (e) { return Object.assign({}, e); }),
    ids: IDS.slice(),
    play: play,
    stop: stopActive,
    active: function () { return active ? { id: active.id, mode: active.mode, frames: active.frames } : null; },
    stats: function () {
      if (!active) return null;
      return { id: active.id, mode: active.mode, frames: active.frames, frameTimes: active.frameTimes.slice(), drawMs: active.drawMs.slice() };
    },
    measure: measure,
    getSelected: getSelected,
    setSelected: setSelected,
    onChapterChange: onChapterChange,
    install: install,
    uninstall: uninstall,
    setLowEnd: function (v) { forceLow = !!v; },
    isLowEnd: function () { return forceLow || lowEndDevice(); },
    on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    _counts: function () { return active ? particleCounts(active) : null; }
  };
  function particleCounts(run) { return null; }

  root.lw = root.lw || {};
  root.lw.pageTurnFx = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
