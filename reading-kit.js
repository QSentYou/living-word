/* Living Word — Reading Kit (QF-115): painted headers + ambient FX, gold-ink verse reveal,
   connected chips, one reflection prompt, journey path seals, Listen (device TTS). */
const V = new URL(import.meta.url).search;
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOW = () => (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const IMG = 'img/reading-kit/';
let PROMPTS = null, PLACES = null, PEOPLE = null;
const cache = new Map();
async function getJSON(u) { if (!cache.has(u)) cache.set(u, fetch(u).then(r => r.ok ? r.json() : null).catch(() => null)); return cache.get(u); }
async function prompts() { if (!PROMPTS) PROMPTS = await getJSON('data/reading-kit/prompts.json' + V) || {}; return PROMPTS; }

function picture(surface) {
  return '<picture><source media="(max-width:700px)" type="image/webp" srcset="' + IMG + surface + '-mobile-1080x720.webp">'
    + '<source media="(max-width:700px)" srcset="' + IMG + surface + '-mobile-1080x720.jpg">'
    + '<source type="image/webp" srcset="' + IMG + surface + '.webp">'
    + '<img src="' + IMG + surface + '.jpg" alt="" decoding="async"></picture>';
}
function header(surface, fx, inner, center) {
  const h = document.createElement('div');
  h.className = 'rk-head rk-' + surface + ' rk-slot rk-slot-' + surface;
  h.dataset.rkFx = fx;
  h.dataset.rkSurface = surface;
  h.innerHTML = picture(surface) + '<div class="rk-copy' + (center ? ' rk-center' : '') + '">' + inner + '</div>';
  const img = h.querySelector('img');
  img.addEventListener('error', () => { h.classList.add('rk-fallback'); img.remove(); }, { once: true });
  return h;
}
function mountFx() { try { window.LWReadingFX && window.LWReadingFX.mount(); } catch (e) {} }

/* ---------- gold-ink verse reveal ---------- */
function reveal(nodes) {
  if (RM()) return;
  nodes.forEach(n => { n.classList.remove('rk-ink'); void n.offsetWidth; n.classList.add('rk-ink'); });
}

/* ---------- Listen (device TTS, KJV only) ---------- */
const ttsOK = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let speaking = null;
function stopSpeak() { if (ttsOK()) speechSynthesis.cancel(); if (speaking) { speaking.set(false); speaking = null; } }
function listenBtn(getText) {
  if (!ttsOK()) return null;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'rk-listen'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<span class="rk-li" aria-hidden="true">▶</span><span class="rk-lt">Listen</span>';
  const set = on => { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.querySelector('.rk-li').textContent = on ? '❚❚' : '▶'; b.querySelector('.rk-lt').textContent = on ? 'Pause' : 'Listen'; b.setAttribute('aria-label', on ? 'Pause listening' : 'Listen to the King James Version'); };
  set(false);
  b.addEventListener('click', () => {
    const ss = speechSynthesis;
    if (speaking === ctl && ss.speaking) {
      if (ss.paused) { ss.resume(); set(true); } else { ss.pause(); set(false); b.querySelector('.rk-lt').textContent = 'Resume'; }
      return;
    }
    stopSpeak();
    Promise.resolve(getText()).then(t => {
      t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t) return;
      const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US';
      u.onend = u.onerror = () => { if (speaking === ctl) { speaking = null; set(false); } };
      speaking = ctl; set(true); ss.speak(u);
    });
  });
  const ctl = { set };
  return b;
}
async function kjvText(b, c, v1, v2) {
  const bk = await getJSON('data/kjv/' + b + '.json'); if (!bk) return '';
  const ch = bk.ch[+c - 1] || [];
  const a = v1 ? +v1 : 1, z = v2 ? +v2 : (v1 ? +v1 : ch.length);
  return ch.slice(a - 1, z).map(t => String(t).replace(/<[^>]*>/g, '')).join(' ');
}

/* ---------- reflection prompt ---------- */
function promptBox(p, extraRef) {
  if (!p || !p.prompt) return null;
  const d = document.createElement('aside');
  d.className = 'rk-prompt';
  d.innerHTML = '<p class="rk-plabel">Reflect</p><p class="rk-ptext">' + esc(p.prompt) + '</p>' + (extraRef && p.label ? '<a class="rk-pref" href="' + refHref(p.ref) + '">' + esc(p.label) + '</a>' : '');
  return d;
}
function refHref(ref) { const p = String(ref || '').split('.'); return '#/read/' + p.map(encodeURIComponent).join('/'); }

/* ---------- connected chips ---------- */
async function placeName(id) {
  if (!PLACES) { PLACES = {}; const d = await getJSON('data/places.json'); for (const p of (d && (d.places || d)) || []) if (p && p.id) PLACES[p.id] = p.name; const a = await getJSON('data/people-places/places-additions.json'); for (const p of (a && a.places) || []) if (p && p.id && !PLACES[p.id]) PLACES[p.id] = p.name; }
  return PLACES[id] || id.replace(/-/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
}
async function personName(id) {
  if (!PEOPLE) { PEOPLE = {}; for (const u of ['data/people/catalog.json', 'data/people/index.json']) { const d = await getJSON(u) || []; for (const p of (Array.isArray(d) ? d : d.people || [])) if (p && p.id && p.name && !PEOPLE[p.id]) PEOPLE[p.id] = p.name; } }
  return PEOPLE[id] || id.replace(/-/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
}
function chipRow(items) {
  if (!items.length) return null;
  const d = document.createElement('nav');
  d.className = 'rk-chips'; d.setAttribute('aria-label', 'Connected people, places and verses');
  d.innerHTML = items.map(i => '<a class="rk-chip rk-chip-' + i.kind + '" href="' + esc(i.href) + '"><small>' + i.label + '</small>' + esc(i.name) + '</a>').join('');
  return d;
}
function xrefLabel(b, k) { return b + ' ' + k.replace(':', ':'); }

/* ---------- surfaces ---------- */
let lastKey = '';
async function decorateJourneyStep(sec) {
  const m = (location.hash || '').match(/^#\/journeys\/j\/([^/]+)\/(\d+)/); if (!m) return;
  const jid = decodeURIComponent(m[1]), n = +m[2];
  const art = sec.querySelector('.jy-passage'); if (!art) return;
  const title = art.querySelector('.jy-title');
  const hd = header('journeys', 'dust', '<span class="rk-eyebrow">Journey · Step ' + n + '</span><h1 class="rk-h">' + esc(title ? title.textContent : '') + '</h1>', false);
  const top = sec.querySelector('.jy-ptop'); (top || sec).after(hd);
  if (title) title.classList.add('rk-moved');
  reveal([...art.querySelectorAll('.jy-v')]);
  /* duplicate verse guard: hide a later verse whose text already appears above on this step */
  const seen = new Set();
  sec.querySelectorAll('.jy-v > span').forEach(s => { const t = s.textContent.replace(/\s+/g, ' ').trim(); if (t.length > 20 && seen.has(t)) { const p = s.closest('.jy-v'); p.classList.add('rk-dup'); } seen.add(t); });
  /* connected chips from the step stops */
  const stops = sec.querySelector('.jy-stops');
  if (stops) {
    const items = [...stops.querySelectorAll('a.jy-stop')].map(a => { const h = a.getAttribute('href') || ''; const kind = h.startsWith('#/person/') ? 'person' : h.startsWith('#/map/') ? 'place' : h.startsWith('#/scene/') ? 'scene' : 'ref'; return { kind, href: h, label: kind === 'person' ? 'Person' : kind === 'place' ? 'Place' : kind === 'scene' ? 'Scene' : 'Go', name: (a.querySelector('b') || a).textContent.trim() }; });
    const row = chipRow(items); if (row) { stops.after(row); stops.classList.add('rk-stops-src'); }
  }
  const P = await prompts();
  const pr = P.journeys && P.journeys[jid] && P.journeys[jid].steps && P.journeys[jid].steps[String(n)];
  const pb = promptBox(pr); const anchor = sec.querySelector('.rk-chips') || stops || art; if (pb) anchor.after(pb);
  const lb = listenBtn(() => [...art.querySelectorAll('.jy-v > span')].map(s => s.textContent).join(' '));
  if (lb) { const refs = art.querySelector('.jy-refs'); (refs || art).appendChild(lb); }
  mountFx();
}

async function decorateReader(sec) {
  const m = (location.hash || '').match(/^#\/read\/([^/]+)\/(\d+)(?:\/(\d+))?/); if (!m) return;
  const b = decodeURIComponent(m[1]), c = +m[2], v = m[3] ? +m[3] : null;
  const chap = sec.querySelector('h1.chap');
  if (chap && !sec.querySelector('.rk-slot-reader')) {
    const book = (chap.querySelector('small') || {}).textContent || b;
    const num = (chap.querySelector('.chapabout span, span') || chap).textContent.trim();
    const hd = header('reader', 'motes', '', true);
    chap.before(hd); hd.querySelector('.rk-copy').appendChild(chap); chap.classList.add('rk-inhead');
  }
  const verses = [...sec.querySelectorAll('.verses .v')];
  reveal(v ? verses.filter(x => +x.dataset.v === v) : verses.slice(0, 40));
  /* chips: people named in this chapter, cross references for the focused verse (or verse 1) */
  const items = [], seenP = new Set();
  sec.querySelectorAll('.verses a.pn[href^="#/person/"]').forEach(a => { const h = a.getAttribute('href'); if (!seenP.has(h) && seenP.size < 8) { seenP.add(h); items.push({ kind: 'person', href: h, label: 'Person', name: a.textContent.trim() }); } });
  sec.querySelectorAll('.verses a[href^="#/map/"], .verses a[href^="#/place/"]').forEach(a => { const h = a.getAttribute('href'); if (!seenP.has(h) && seenP.size < 12) { seenP.add(h); items.push({ kind: 'place', href: h, label: 'Place', name: a.textContent.trim() }); } });
  const X = await getJSON('data/xref/' + b + '.json') || {};
  const xr = X[c + ':' + (v || 1)] || [];
  for (const x of xr.slice(0, 4)) {
    const ref = typeof x === 'string' ? x : (x.ref || x.r || '');
    const s = Array.isArray(ref) ? ref.join('.') : String(ref);
    const mm = s.match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)/); if (!mm) continue;
    items.push({ kind: 'xref', href: '#/read/' + mm[1] + '/' + mm[2] + '/' + mm[3], label: 'Cross-ref', name: mm[1] + ' ' + mm[2] + ':' + mm[3] });
  }
  const vs = sec.querySelector('.verses');
  const old = sec.querySelector('.rk-chips'); if (old) old.remove();
  const row = chipRow(items); if (row && vs) vs.after(row);
  const P = await prompts();
  const key = b + '.' + c + (v ? '.' + v : '');
  let pr = null, showRef = false;
  const votd = window.LW && window.LW.votdRef ? window.LW.votdRef() : '';
  const isVotd = v && votd === b + '.' + c + '.' + v;
  if (isVotd) {
    const by = P.votd && P.votd.byRef && P.votd.byRef[votd];
    if (by) pr = by; else { const g = (P.votd && P.votd.general) || []; if (g.length) { pr = g[(dayOfYear() - 1) % g.length]; showRef = pr.ref !== votd; } }
  } else {
    const g = (P.votd && P.votd.general) || [];
    if (g.length) { let hsh = 0; for (const ch of key) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0; pr = g[hsh % g.length]; showRef = true; }
  }
  sec.querySelectorAll('.rk-prompt, .rk-listen, .rk-votdhead').forEach(e => e.remove());
  if (isVotd && chap) { /* VOTD reading uses the votd painting */ const hd = sec.querySelector('.rk-slot-reader'); if (hd) { hd.classList.replace('rk-reader', 'rk-votd'); hd.dataset.rkFx = 'shimmer'; hd.querySelector('picture').outerHTML = picture('votd'); hd.classList.add('rk-votdhead'); } }
  const pb = promptBox(pr, showRef);
  const lb = listenBtn(async () => kjvText(b, c));
  const tail = sec.querySelector('.rk-chips') || vs;
  if (pb && tail) tail.after(pb);
  if (lb && chap) { const bar = document.createElement('div'); bar.className = 'rk-actions rk-listen'; bar.replaceWith; lb.classList.add('rk-listen'); (pb || tail).after(lb); }
  mountFx();
}
function dayOfYear(d = new Date()) { return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5); }

function decorateVotd() {
  document.querySelectorAll('a.votd:not([data-rk-votd])').forEach(a => {
    a.dataset.rkVotd = '1';
    a.classList.add('rk-votdcard');
    const pic = document.createElement('span'); pic.className = 'rk-votdbg'; pic.setAttribute('aria-hidden', 'true'); pic.innerHTML = picture('votd');
    a.prepend(pic);
    const fx = document.createElement('span'); fx.className = 'rk-head rk-votd rk-fxhost'; fx.dataset.rkFx = 'shimmer'; fx.setAttribute('aria-hidden', 'true');
    a.prepend(fx);
  });
  mountFx();
}

function decorateFeelings() {
  const wrap = document.querySelector('#lwfeel .feelwrap'); if (!wrap) return;
  const hd = wrap.querySelector('.feelhd');
  if (hd && !hd.classList.contains('rk-head')) { hd.classList.add('rk-head', 'rk-feelings', 'rk-slot-feelings'); hd.dataset.rkFx = 'ripple'; hd.insertAdjacentHTML('afterbegin', picture('feelings')); }
  const res = wrap.querySelector('.feelres'); const card = res && res.querySelector('.feelcard');
  if (card) {
    reveal([...card.querySelectorAll('.feelv')]);
    const fid = card.dataset.feel;
    prompts().then(P => {
      if (!card.isConnected) return;
      res.querySelectorAll('.rk-prompt, .rk-listen').forEach(e => e.remove());
      const pb = promptBox(P.feelings && P.feelings[fid]); if (pb) card.after(pb);
      const lb = listenBtn(() => [...card.querySelectorAll('.feelv .feelvt')].map(e => { const sp = e.querySelector('span'); return sp ? sp.textContent : ''; }).join(' '));
      if (lb) (pb || card).after(lb);
    });
  }
  mountFx();
}

/* ---------- journey path seals ---------- */
function sealPath(sec) {
  const steps = [...sec.querySelectorAll('.jy-steps .jy-step')];
  steps.forEach(s => { const num = s.querySelector('.jy-num'); if (!num) return; if (s.classList.contains('done')) { if (!num.classList.contains('rk-seal')) { num.classList.add('rk-seal'); num.innerHTML = '<img src="art/seals/open-scroll.webp" alt="" width="34" height="34" onerror="this.replaceWith(document.createTextNode(\'✓\'))"><span class="rk-sr">Completed</span>'; } } else num.classList.remove('rk-seal'); });
  sec.classList.add('rk-path');
}

let busy = false;
async function run() {
  if (busy) return; busy = true;
  try {
    const h = location.hash || '#/';
    const view = document.getElementById('view');
    if (view) {
      const js = view.querySelector('section.jy-player');
      if (js && !js.dataset.rk) { js.dataset.rk = '1'; await decorateJourneyStep(js); }
      const rd = view.querySelector('section.reader');
      const key = h;
      if (rd && rd.dataset.rk !== key) { rd.dataset.rk = key; await decorateReader(rd); }
      const jo = view.querySelector('section.jy-over');
      if (jo) sealPath(jo);
    }
    decorateVotd();
    decorateFeelings();
  } catch (e) { console.error('reading-kit', e); }
  busy = false;
}
let t = 0;
const schedule = () => { clearTimeout(t); t = setTimeout(run, 60); };
new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
addEventListener('hashchange', () => { stopSpeak(); schedule(); });
addEventListener('pagehide', stopSpeak);
schedule();
/* Remember where Pray today's verse was opened (prayer.js may load after the click). */
addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href="#/prayer-hymns/prayer/votd"]');
  if (a && location.hash !== '#/prayer-hymns/prayer/votd') { try { sessionStorage.setItem('lw.prayReturn', JSON.stringify({ hash: location.hash || '#/', y: scrollY })); } catch (x) {} }
}, true);
/* BER-R2-005: close the verse preview on any route change */
addEventListener('hashchange', () => { const vp = document.getElementById('vprev'); if (vp && !vp.hidden) { const x = vp.querySelector('[data-vpx]'); if (x) x.click(); else vp.hidden = true; } });
/* BER-R2-004: hide the bug button on downward scroll; restore on upward scroll or after 1.5 s idle */
(function () {
  let q = 0, idle = 0, winLast = scrollY;
  const last = new WeakMap();
  function padding() {
    for (const el of document.querySelectorAll('#view,#view *')) {
      if (el.id !== 'view') {
        if (el.scrollHeight <= el.clientHeight + 2 || el.clientHeight < 160) continue;
        if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY)) continue;
      }
      if (el.style.getPropertyValue('--bug-pad')) continue;
      const cs = getComputedStyle(el);
      const cur = parseFloat(cs.paddingBottom) || 0;
      if (el.id === 'view' && cur >= 60) continue;
      let need = 56;
      if (el.id !== 'view') {
        const r = el.getBoundingClientRect();
        const b = document.getElementById('bugbtn');
        if (!b) continue;
        const br = b.getBoundingClientRect();
        if (br.top >= r.bottom || br.bottom <= r.top) continue;
        need = Math.ceil(Math.min(r.bottom, br.bottom) - br.top + 8);
      }
      el.style.setProperty('--bug-pad', Math.max(cur, need) + 'px');
      el.style.paddingBottom = 'var(--bug-pad)';
    }
  }
  addEventListener('scroll', e => {
    const t = e.target;
    const win = t === document || t === window || t === document.documentElement || t === document.body;
    if (!win && !(t instanceof Element)) return;
    const y = win ? scrollY : t.scrollTop;
    const prev = win ? winLast : (last.has(t) ? last.get(t) : 0);
    const d = y - prev;
    if (Math.abs(d) >= 3) {
      if (win) winLast = y; else last.set(t, y);
      const b = document.getElementById('bugbtn');
      if (b) b.classList.toggle('bug-hidden', d > 0);
    }
    clearTimeout(idle);
    idle = setTimeout(() => { const b = document.getElementById('bugbtn'); if (b) b.classList.remove('bug-hidden'); }, 1500);
  }, { passive: true, capture: true });
  const sched = () => { clearTimeout(q); q = setTimeout(padding, 250); };
  addEventListener('hashchange', () => {
    clearTimeout(idle);
    const b = document.getElementById('bugbtn'); if (b) b.classList.remove('bug-hidden');
    setTimeout(() => { winLast = scrollY; padding(); }, 400);
  });
  addEventListener('resize', sched);
  new MutationObserver(sched).observe(document.getElementById('view') || document.body, { childList: true, subtree: true });
  padding();
  setTimeout(padding, 800);
})();
