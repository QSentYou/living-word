/* Living Word reading-kit ambient FX. Self-contained, no dependencies.
   Usage:
     <div class="rk-head rk-reader" data-rk-fx="motes"> ... <div class="rk-copy">title</div></div>
     <script src="fx/reading-fx.js" defer></script>
   data-rk-fx: "dust" (Journeys), "motes" (reader), "shimmer" (VOTD), "ripple" (feelings).
   The canvas is inserted as the first child of the header, under the scrim and the text.
   Opacity of every FX element is capped at 0.15. Honours prefers-reduced-motion,
   Save-Data and low-end devices (static), pauses when the tab or the header is hidden.
   API: window.LWReadingFX.mount(root?), .refresh(), .destroy().
*/
(function () {
  'use strict';
  var MAX_A = 0.15;
  var FPS = 24;                 // capped frame rate: subtle motion needs no more
  var mqReduce = safeMq('(prefers-reduced-motion: reduce)');
  var instances = [];
  var raf = 0, last = 0, running = false;

  function safeMq(q) { try { return window.matchMedia(q); } catch (e) { return null; } }
  function lowEnd() {
    try {
      var n = navigator;
      if (n.connection && n.connection.saveData) return true;
      if (n.deviceMemory && n.deviceMemory <= 2) return true;
      if (n.hardwareConcurrency && n.hardwareConcurrency <= 2) return true;
    } catch (e) {}
    return false;
  }
  function isStatic() { return (mqReduce && mqReduce.matches) || lowEnd(); }

  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function makeParticles(kind, W, H, seed) {
    var r = rnd(seed), area = W * H, list = [];
    var n = kind === 'motes' ? Math.round(area / 9000) : Math.round(area / 14000);
    n = Math.max(8, Math.min(kind === 'motes' ? 46 : 30, n));
    for (var i = 0; i < n; i++) {
      list.push({
        x: r() * W, y: r() * H,
        r: kind === 'motes' ? 0.7 + r() * 1.6 : 0.5 + r() * 1.1,
        vx: (kind === 'dust' ? 4 + r() * 6 : (r() - 0.5) * 4),   // px per second
        vy: kind === 'dust' ? (r() - 0.5) * 2 : -(2 + r() * 5),
        ph: r() * Math.PI * 2,
        sp: 0.3 + r() * 0.6,
        a: 0.45 + r() * 0.55
      });
    }
    return list;
  }

  function draw(inst, t, dt) {
    var c = inst.ctx, W = inst.w, H = inst.h, k = inst.kind;
    c.clearRect(0, 0, W, H);
    c.save();
    c.globalCompositeOperation = k === 'shimmer' ? 'source-over' : 'lighter';
    var i, p, a, g;
    if (k === 'motes' || k === 'dust') {
      var ps = inst.parts;
      for (i = 0; i < ps.length; i++) {
        p = ps[i];
        p.x += (p.vx + Math.sin(t * p.sp + p.ph) * 3) * dt;
        p.y += (p.vy + Math.cos(t * p.sp * 0.7 + p.ph) * 2) * dt;
        if (p.x > W + 4) p.x = -4; if (p.x < -4) p.x = W + 4;
        if (p.y < -4) p.y = H + 4; if (p.y > H + 4) p.y = -4;
        // motes gather near the lamp (right side) for the reader; dust is spread along the road
        var zone = k === 'motes' ? 0.35 + 0.65 * Math.min(1, p.x / W * 1.3) : 1;
        a = MAX_A * p.a * zone * (0.6 + 0.4 * Math.sin(t * p.sp * 1.3 + p.ph));
        if (a <= 0.004) continue;
        c.fillStyle = 'rgba(255,214,140,' + Math.min(MAX_A, a).toFixed(3) + ')';
        c.beginPath(); c.arc(p.x, p.y, p.r * inst.dpr, 0, 6.2832); c.fill();
      }
    } else if (k === 'shimmer') {
      // soft morning light: two wide, slow-moving glows from the upper right
      for (i = 0; i < 2; i++) {
        var ph = t * (0.05 + i * 0.025) + i * 2.1;
        var cx = W * (0.74 + 0.06 * Math.sin(ph)), cy = H * (0.22 + 0.08 * Math.cos(ph * 0.8));
        var rad = Math.max(W, H) * (0.42 + 0.05 * Math.sin(ph * 1.3));
        g = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
        a = MAX_A * 0.5 * (0.75 + 0.25 * Math.sin(ph * 0.9));
        g.addColorStop(0, 'rgba(255,206,130,' + a.toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(255,190,110,' + (a * 0.35).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,190,110,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
      // faint rays
      c.save();
      c.translate(W * 0.8, H * 0.18);
      c.rotate(-0.9 + 0.05 * Math.sin(t * 0.07));
      for (i = 0; i < 3; i++) {
        var rw = W * 0.035, off = (i - 1) * W * 0.11 + Math.sin(t * 0.04 + i) * W * 0.02;
        g = c.createLinearGradient(off - rw, 0, off + rw, 0);
        g.addColorStop(0, 'rgba(255,220,160,0)');
        g.addColorStop(0.5, 'rgba(255,220,160,' + (MAX_A * 0.3).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,220,160,0)');
        c.fillStyle = g; c.fillRect(off - rw, 0, rw * 2, Math.max(W, H) * 1.2);
      }
      c.restore();
    } else if (k === 'ripple') {
      // still waters: slow horizontal bands of light drifting across the lower half, plus faint expanding rings
      var top = H * 0.48;
      for (i = 0; i < 5; i++) {
        var y = top + (H - top) * (i + 0.5) / 5 + Math.sin(t * 0.25 + i) * H * 0.008;
        var shift = ((t * (3 + i) * 0.6) % (W * 0.5));
        g = c.createLinearGradient(-shift, 0, W - shift + W * 0.5, 0);
        a = MAX_A * (0.35 + 0.25 * Math.sin(t * 0.3 + i * 1.7)) * (0.6 + 0.4 * i / 5);
        g.addColorStop(0, 'rgba(190,215,225,0)');
        g.addColorStop(0.25, 'rgba(190,215,225,' + Math.max(0, a).toFixed(3) + ')');
        g.addColorStop(0.5, 'rgba(190,215,225,0)');
        g.addColorStop(0.75, 'rgba(190,215,225,' + Math.max(0, a * 0.8).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(190,215,225,0)');
        c.fillStyle = g;
        c.fillRect(0, y, W, Math.max(1, H * 0.006) * inst.dpr);
      }
      for (i = 0; i < 2; i++) {
        var u = ((t / 14) + i / 2) % 1;
        var rx = W * 0.16 * u, ry = rx * 0.18;
        a = MAX_A * 0.6 * Math.sin(Math.PI * u);
        c.strokeStyle = 'rgba(205,225,230,' + a.toFixed(3) + ')';
        c.lineWidth = Math.max(1, inst.dpr * 0.8);
        c.beginPath(); c.ellipse(W * 0.56, H * 0.8, rx, ry, 0, 0, 6.2832); c.stroke();
      }
    }
    c.restore();
    if (k === 'shimmer' || k === 'ripple') capAlpha(c, W, H);
  }
  function capAlpha(c, W, H) {
    var img = c.getImageData(0, 0, W, H), d = img.data, lim = Math.round(MAX_A * 255), hit = false;
    for (var i = 3; i < d.length; i += 4) if (d[i] > lim) { d[i] = lim; hit = true; }
    if (hit) c.putImageData(img, 0, 0);
  }

  function resize(inst) {
    var rect = inst.host.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr));
    if (w === inst.w && h === inst.h && dpr === inst.dpr) return;
    inst.w = w; inst.h = h; inst.dpr = dpr;
    inst.canvas.width = w; inst.canvas.height = h;
    if (inst.kind === 'motes' || inst.kind === 'dust') inst.parts = makeParticles(inst.kind, w, h, inst.seed);
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    var step = 1000 / FPS;
    if (now - last >= step - 1) {
      var dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      for (var i = 0; i < instances.length; i++) {
        var inst = instances[i];
        if (!inst.visible || inst.staticMode) continue;
        inst.t += dt;
        draw(inst, inst.t, dt);
      }
    }
    schedule();
  }
  function anyActive() {
    if (document.hidden || isStatic()) return false;
    for (var i = 0; i < instances.length; i++) if (instances[i].visible && !instances[i].staticMode) return true;
    return false;
  }
  function schedule() { if (running && !raf) raf = requestAnimationFrame(frame); }
  function update() {
    var st = isStatic();
    for (var i = 0; i < instances.length; i++) {
      var inst = instances[i];
      inst.staticMode = st;
      inst.host.classList.toggle('rk-static', st);
      if (st) inst.ctx.clearRect(0, 0, inst.canvas.width, inst.canvas.height);
    }
    running = anyActive();
    if (running) schedule();
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        for (var i = 0; i < instances.length; i++) if (instances[i].host === e.target) instances[i].visible = e.isIntersecting;
      });
      update();
    }, { threshold: 0.01 });
  }

  function mountOne(host) {
    for (var i = 0; i < instances.length; i++) if (instances[i].host === host) return;
    var kind = host.getAttribute('data-rk-fx') || 'dust';
    var layer = document.createElement('div');
    layer.className = 'rk-fx';
    layer.setAttribute('aria-hidden', 'true');
    var canvas = document.createElement('canvas');
    layer.appendChild(canvas);
    var inst = { host: host, layer: layer, canvas: canvas, ctx: canvas.getContext('2d'), kind: kind,
      w: 0, h: 0, dpr: 1, t: Math.random() * 10, visible: !io, staticMode: false,
      seed: (kind.length * 7919 + instances.length * 104729 + 17) >>> 0, parts: [] };
    if (!inst.ctx) { layer.remove(); return; }
    host.insertBefore(layer, host.firstChild);
    instances.push(inst);
    resize(inst);
    if ('ResizeObserver' in window) { inst.ro = new ResizeObserver(function () { resize(inst); }); inst.ro.observe(host); }
    if (io) io.observe(host);
  }

  function mount(root) {
    var scope = root || document;
    var list = scope.querySelectorAll('[data-rk-fx]');
    for (var i = 0; i < list.length; i++) mountOne(list[i]);
    update();
  }
  function destroy() {
    running = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    instances.forEach(function (inst) {
      if (io) io.unobserve(inst.host);
      if (inst.ro) inst.ro.disconnect();
      inst.layer.remove();
      inst.host.classList.remove('rk-static');
    });
    instances = [];
  }

  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', function () { instances.forEach(resize); });
  if (mqReduce) { try { mqReduce.addEventListener('change', update); } catch (e) { try { mqReduce.addListener(update); } catch (e2) {} } }
  // Re-mount when the app swaps views (SPA route changes replace #view contents).
  var pending = 0;
  function watch() {
    if (!('MutationObserver' in window)) return;
    new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () {
        pending = 0;
        instances = instances.filter(function (inst) {
          if (inst.host.isConnected) return true;
          if (io) io.unobserve(inst.host); if (inst.ro) inst.ro.disconnect();
          return false;
        });
        mount(document);
      }, 60);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  window.LWReadingFX = { mount: mount, refresh: update, destroy: destroy, isStatic: isStatic,
    get count() { return instances.length; },
    get running() { return running; } };

  function boot() { mount(document); watch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
