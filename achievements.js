import { recordExpansion, evaluateExpansion, backfillExpansion, readerBegin, readerRendered, clearExpansionCache, parseRef, testament } from './ach-expansion.js?v=0.1.136-c0b94db1';
import * as ENT from './ent.js?v=0.1.136-c0b94db1';
/* Living Word — Achievements & Cosmetic FX Unlocks (offline, localStorage only) */
/* RC test mode: set emberAlwaysOn to false to restore the achievement unlock gate. */
window.lw = window.lw || {};
window.lw.fx = Object.assign(window.lw.fx || {}, { emberAlwaysOn: true });

const STATE_KEY = 'lw.ach.v1';
const REWARDS_KEY = 'lw.ach.rewards';
const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>';
const REDUCE_MOTION = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

let C = null;
let DATA = null;
let DATA_PROM = null;
let STATE = null;
let REWARDS_CFG = null;
let activeFilter = 'all';
let toastQueue = [];
let toastBusy = false;
let ambRaf = 0;
let ambT0 = 0;
let ambCanvas = null;
let candleVeil = null;
let watersTimer = 0;
let lastReadChKey = null;
let chEndTriggered = new Set();
const HOME_HERO_FX = Object.create(null);

const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function todayKey(d) {
  const dt = d || new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function defaultState() {
  return {
    v: 1,
    backfilled: false,
    readDays: [],
    maxStreak: 0,
    chapters: [],
    scenes: [],
    people: [],
    places: [],
    studiesBuilt: [],
    studiesExported: 0,
    versesShared: 0,
    feelings: [],
    votdDays: [],
    unlocked: {}
  };
}

function loadState() {
  if (STATE) return STATE;
  try {
    const raw = JSON.parse(LS.get(STATE_KEY) || 'null');
    STATE = Object.assign(defaultState(), raw || {});
    for (const k of ['readDays', 'chapters', 'scenes', 'people', 'places', 'studiesBuilt', 'feelings', 'votdDays']) {
      if (!Array.isArray(STATE[k])) STATE[k] = [];
    }
    if (!STATE.unlocked || typeof STATE.unlocked !== 'object') STATE.unlocked = {};
  } catch (e) {
    STATE = defaultState();
  }
  return STATE;
}

function saveState() {
  if (!STATE) return;
  LS.set(STATE_KEY, JSON.stringify(STATE));
}

function loadRewardsCfg() {
  if (REWARDS_CFG) return REWARDS_CFG;
  try {
    const raw = JSON.parse(LS.get(REWARDS_KEY) || 'null');
    REWARDS_CFG = raw && typeof raw === 'object' ? raw : { enabled: {} };
    if (!REWARDS_CFG.enabled || typeof REWARDS_CFG.enabled !== 'object') REWARDS_CFG.enabled = {};
  } catch (e) {
    REWARDS_CFG = { enabled: {} };
  }
  return REWARDS_CFG;
}

function saveRewardsCfg() {
  if (!REWARDS_CFG) return;
  LS.set(REWARDS_KEY, JSON.stringify(REWARDS_CFG));
}

async function loadData() {
  if (DATA) return DATA;
  if (!DATA_PROM) {
    DATA_PROM = fetch('data/achievements.json')
      .then(r => { if (!r.ok) throw new Error('achievements.json ' + r.status); return r.json(); })
      .then(d => { DATA = d; return d; })
      .catch(e => { DATA_PROM = null; throw e; });
  }
  return DATA_PROM;
}

/* ---------- streak & completion helpers ---------- */
function computeStreak(days) {
  if (!days || !days.length) return { current: 0, max: 0 };
  const sorted = [...new Set(days)].sort();
  let max = 1, run = 1;
  const toUtc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  for (let i = 1; i < sorted.length; i++) {
    const diff = Math.round((toUtc(sorted[i]) - toUtc(sorted[i - 1])) / 86400000);
    if (diff === 1) { run++; if (run > max) max = run; }
    else if (diff > 1) run = 1;
  }
  const today = toUtc(todayKey());
  const last = toUtc(sorted[sorted.length - 1]);
  const gap = Math.round((today - last) / 86400000);
  const current = gap <= 1 ? run : 0;
  return { current, max };
}

function booksMeta() {
  return (C && C.META && C.META.books) || [];
}

function completedBooksSet(st) {
  const chSet = new Set(st.chapters || []);
  const done = new Set();
  for (const b of booksMeta()) {
    let ok = true;
    for (let c = 1; c <= b.chapters; c++) {
      if (!chSet.has(b.id + '.' + c)) { ok = false; break; }
    }
    if (ok && b.chapters > 0) done.add(b.id);
  }
  return done;
}

function dynamicTotal(metric) {
  if (metric === 'scenes') {
    const arr = C && C.SCENES ? C.SCENES() : [];
    const n = arr.filter(s => s && s.status === 'ready').length;
    return n || 42;
  }
  if (metric === 'people') {
    const arr = C && C.PEOPLE ? C.PEOPLE() : [];
    return arr.length || 356;
  }
  if (metric === 'places') {
    const arr = C && C.places ? C.places() : [];
    return arr.length || 61;
  }
  if (metric === 'feelings') {
    return (C && C.feelingsCount) || 43;
  }
  return 1;
}

function evaluateMetric(ach, st, doneBooks) {
  const target = ach.target === 'all' ? dynamicTotal(ach.metric) : ach.target;
  const m = ach.metric;
  let val = 0;
  if (m.startsWith('exp:')) {
    val = DATA ? evaluateExpansion(ach, st, doneBooks, DATA, C) : 0;
  } else if (m === 'streak') {
    const sk = computeStreak(st.readDays);
    val = Math.max(st.maxStreak || 0, sk.max);
  } else if (m === 'chapters') {
    val = (st.chapters || []).length;
  } else if (m === 'booksCount') {
    val = doneBooks.size;
  } else if (m.startsWith('group:')) {
    const grp = m.slice(6);
    if (grp === 'psalms') {
      const chSet = new Set(st.chapters || []);
      let cnt = 0;
      for (let c = 1; c <= 150; c++) if (chSet.has('Ps.' + c)) cnt++;
      val = cnt;
    } else if (grp === 'ot') {
      val = booksMeta().filter(b => b.testament === 'OT' && doneBooks.has(b.id)).length;
    } else if (grp === 'nt') {
      val = booksMeta().filter(b => b.testament === 'NT' && doneBooks.has(b.id)).length;
    } else if (grp === 'bible') {
      val = doneBooks.size;
    } else if (DATA && DATA.bookGroups && DATA.bookGroups[grp]) {
      val = DATA.bookGroups[grp].filter(id => doneBooks.has(id)).length;
    }
  } else if (m === 'scenes') {
    val = (st.scenes || []).length;
  } else if (m === 'people') {
    val = (st.people || []).length;
  } else if (m === 'places') {
    val = (st.places || []).length;
  } else if (m === 'studiesBuilt') {
    val = (st.studiesBuilt || []).length;
  } else if (m === 'studiesExported') {
    val = st.studiesExported || 0;
  } else if (m === 'versesShared') {
    val = st.versesShared || 0;
  } else if (m === 'feelings') {
    val = (st.feelings || []).length;
  } else if (m === 'votdDays') {
    val = (st.votdDays || []).length;
  }
  return { val: Math.min(val, target), raw: val, target };
}

function checkUnlocks(silent) {
  if (!DATA) return [];
  const st = loadState();
  const doneBooks = completedBooksSet(st);
  const newly = [];
  for (const ach of DATA.achievements) {
    if (st.unlocked[ach.id]) continue;
    const { val, target } = evaluateMetric(ach, st, doneBooks);
    if (target > 0 && val >= target) {
      st.unlocked[ach.id] = Date.now();
      newly.push(ach);
    }
  }
  if (newly.length) {
    saveState();
    if (!silent) {
      for (const a of newly) enqueueUnlockToast(a);
    }
  }
  return newly;
}

/* ---------- backfill from existing localStorage on first run ---------- */
function backfill() {
  const st = loadState();
  let changed = false;
  if (!st.backfilled) {
    try {
      const desk = JSON.parse(LS.get('lw_study_desk') || 'null');
      if (desk && Array.isArray(desk.studies)) {
        for (const s of desk.studies) {
          if (s && s.id && Array.isArray(s.items) && s.items.length > 0 && !st.studiesBuilt.includes(s.id)) {
            st.studiesBuilt.push(s.id);
          }
        }
      }
    } catch (e) {}

    try {
      const sb = JSON.parse(LS.get('lw.shareBg') || 'null');
      if (sb && typeof sb === 'object') {
        for (const fid of Object.keys(sb)) {
          if (fid && !st.feelings.includes(fid)) st.feelings.push(fid);
        }
      }
    } catch (e) {}

    st.backfilled = true;
    changed = true;
  }
  if (DATA && backfillExpansion(st, DATA)) changed = true;
  if (changed) {
    saveState();
    checkUnlocks(true);
  }
  return changed;
}

/* ---------- event emitter ---------- */
let flameReadKey = null;
export function readerStart(book, chapter) {
  readerBegin(book, chapter);
  const key = book + '.' + chapter;
  if (flameReadKey && flameReadKey !== key) maybeFlameTurn();
  flameReadKey = key;
  lastReadChKey = key;
}
export function readerReady(book, chapter) {
  readerRendered(book, chapter, (b, c) => {
    chEndTriggered.delete(b + '.' + c);
    lastReadChKey = b + '.' + c;
    emit('chapter:read', { book: b, chapter: c });
    triggerChapterEndFx(b + '.' + c);
  });
}

export function emit(event, data) {
  const st = loadState();
  const d = data || {};
  const ev = String(event || '').toLowerCase();
  let changed = false;
  clearExpansionCache();
  if (ev === 'verse:shared' || ev === 'verseshared') {
    if (d.completed !== true) return;
  }
  if (ev === 'study:exported' || ev === 'studyexported') {
    if (d.skipped || d.cancelled || d.completed === false) return;
  }

  if (ev === 'chapter:read' || ev === 'chapterread') {
    const b = d.book || d.b, c = Number(d.chapter || d.c);
    if (b && c > 0) {
      const key = b + '.' + c;
      if (!st.chapters.includes(key)) { st.chapters.push(key); changed = true; }
      const day = d.date || todayKey();
      if (!st.readDays.includes(day)) { st.readDays.push(day); changed = true; }
      const sk = computeStreak(st.readDays);
      if (sk.max > (st.maxStreak || 0)) { st.maxStreak = sk.max; changed = true; }
      lastReadChKey = key;
      chEndTriggered.delete(key);
    }
  } else if (ev === 'scene:watched' || ev === 'scenewatched') {
    const id = d.id || d.sceneId;
    if (id && !st.scenes.includes(id)) { st.scenes.push(id); changed = true; }
  } else if (ev === 'person:opened' || ev === 'personopened') {
    const id = d.id || d.personId;
    if (id && !st.people.includes(id)) { st.people.push(id); changed = true; }
  } else if (ev === 'place:opened' || ev === 'placeopened') {
    const id = d.id || d.placeId;
    if (id && !st.places.includes(id)) { st.places.push(id); changed = true; }
  } else if (ev === 'study:created' || ev === 'studycreated' || ev === 'study:built') {
    const id = d.id || ('study-' + (st.studiesBuilt.length + 1));
    if (!st.studiesBuilt.includes(id)) { st.studiesBuilt.push(id); changed = true; }
  } else if (ev === 'study:exported' || ev === 'studyexported') {
    st.studiesExported = (st.studiesExported || 0) + 1;
    changed = true;
  } else if (ev === 'verse:shared' || ev === 'verseshared') {
    const n = Array.isArray(d.refs) ? Math.max(1, d.refs.length) : 1;
    st.versesShared = (st.versesShared || 0) + n;
    changed = true;
  } else if (ev === 'feeling:explored' || ev === 'feelingexplored') {
    const id = d.id || d.feelingId;
    if (id && !st.feelings.includes(id)) { st.feelings.push(id); changed = true; }
  } else if (ev === 'votd:opened' || ev === 'votdopened') {
    const day = d.date || todayKey();
    if (!st.votdDays.includes(day)) { st.votdDays.push(day); changed = true; }
  } else if (ev === 'journey-complete' || ev === 'plan-complete') {
    const key = ev === 'journey-complete' ? 'journeysCompleted' : 'plansCompleted';
    if (!Array.isArray(st[key])) st[key] = [];
    if (d.id && !st[key].includes(d.id)) { st[key].push(d.id); changed = true; }

  }

  if (recordExpansion(ev === 'verseshared' ? 'verse:shared' : ev === 'studyexported' ? 'study:exported' : ev, d, st, booksMeta())) changed = true;

  if (changed) {
    saveState();
    if (DATA) checkUnlocks(false);
    else loadData().then(() => checkUnlocks(false)).catch(() => {});
  }
}

/* ---------- fallback SVG wax seal (only if .webp fails) ---------- */
function fallbackSealSvg(slug) {
  const glyph = {
    lamp: 'M12 16c-3.5 0-6-1.8-6-4h9l3-2c0 3.5-2.5 6-6 6zm4-8c.8 1.2.8 2.4 0 3.2-.8-.8-.8-2 0-3.2z',
    flame: 'M12 5c2.8 3.2 4.5 5.6 4.5 8.5a4.5 4.5 0 1 1-9 0C7.5 10.6 9.2 8.2 12 5z',
    crown: 'M5 16l1.5-7 3.5 3 2-4 2 4 3.5-3L19 16H5z',
    'open-scroll': 'M6 7h12v10H6zM9 10h6M9 13h6',
    book: 'M6 6h5a2 2 0 0 1 2 2v10a2 2 0 0 0-2-2H6V6zm12 0h-5a2 2 0 0 0-2 2v10a2 2 0 0 1 2-2h5V6z',
    cross: 'M12 5v14M7 10h10',
    star: 'M12 5l2 5h5l-4 3 1.5 5-4.5-3-4.5 3L9 13l-4-3h5z',
    dove: 'M5 14c3-1 5-4 7-6 1 2 3 3 7 3-2 3-5 5-9 5-2 0-4-.7-5-2z'
  }[slug] || 'M12 6l1.8 4.2L18 12l-4.2 1.8L12 18l-1.8-4.2L6 12l4.2-1.8z';
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    + '<defs><radialGradient id="g" cx="38%" cy="32%" r="68%"><stop offset="0%" stop-color="#f2d68a"/><stop offset="55%" stop-color="#c69842"/><stop offset="100%" stop-color="#6e4d18"/></radialGradient></defs>'
    + '<circle cx="32" cy="32" r="29" fill="url(#g)" stroke="#f5dfa0" stroke-width="1.5"/>'
    + '<circle cx="32" cy="32" r="23" fill="none" stroke="rgba(45,28,8,0.45)" stroke-width="1.6"/>'
    + '<g transform="translate(14,14) scale(1.5)" fill="none" stroke="#3b2509" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + glyph + '"/></g>'
    + '</svg>'
  );
}

function sealSrc(slug) {
  const pending = DATA && DATA.achievements.find(a => a.seal === slug && a.sealPending);
  if (pending) {
    const fallback = pending.fallbackSeal;
    if (fallback && DATA.seals.includes(fallback) && !DATA.achievements.some(a => a.seal === fallback && a.sealPending)) {
      return 'art/seals/' + encodeURIComponent(fallback) + '.webp';
    }
    return fallbackSealSvg(fallback || slug);
  }
  return 'art/seals/' + encodeURIComponent(slug) + '.webp';
}

function tierOf(ach) {
  return ach && ach.tier ? ach.tier : '';
}
function tierLabel(tier) {
  if (tier === 'pastor') return 'Teaching';
  const t = DATA && (DATA.tiers || []).find(x => x.id === tier);
  return t ? t.label : '';
}
function hasTierAccess(ach) {
  if (!ach || !ach.tier) return true;
  const tier = ach.accessTier || (ach.tier === 'pastor' ? 'base' : ach.tier);
  return ENT.has(tier);
}

/* ---------- unlock moment: gentle non-blocking toast + chime + gold dust ---------- */
function playUnlockChime() {
  if (LS.get('lw.shareMute') === '1' || LS.get('lw.mute') === '1') return;
  if (window.lw && typeof window.lw.playShareTone === 'function') {
    window.lw.playShareTone('peace').catch(() => {});
  }
}

function enqueueUnlockToast(ach) {
  toastQueue.push(ach);
  if (!toastBusy) nextUnlockToast();
}

const shareComposerOpen = () => document.body.classList.contains('feelon');
let deferActiveUnlockToast = null;
function nextUnlockToast() {
  if (shareComposerOpen()) { toastBusy = false; return; }
  if (!toastQueue.length) { toastBusy = false; return; }
  toastBusy = true;
  const ach = toastQueue.shift();
  let root = document.getElementById('ach-toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'ach-toast-root';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const rw = DATA && ach.reward ? DATA.rewards.find(r => r.id === ach.reward) : null;
  const el = document.createElement('div');
  el.className = 'ach-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = '<canvas class="ach-toast-cv" aria-hidden="true"></canvas>'
    + '<img class="ach-toast-seal" src="' + sealSrc(ach.seal) + '" alt="" width="64" height="64">'
    + '<div class="ach-toast-txt">'
    + '<div class="ach-toast-ey">Seal Unlocked</div>'
    + '<div class="ach-toast-tl">' + esc(ach.title) + '</div>'
    + (ach.description ? '<div class="ach-toast-sub">' + esc(ach.description) + '</div>' + (rw ? '<div class="ach-toast-sub">' + esc('Unlocked reward: ' + rw.title) + '</div>' : '')
      : '<div class="ach-toast-sub">' + esc(rw ? ('Unlocked reward: ' + rw.title) : ach.desc) + '</div>')
    + '</div>';
  const img = el.querySelector('img');
  img.addEventListener('error', () => { img.src = fallbackSealSvg(ach.seal); }, { once: true });
  root.replaceChildren(el);

  playUnlockChime();
  requestAnimationFrame(() => el.classList.add('in'));

  let dustRaf = 0;
  if (!REDUCE_MOTION()) {
    const cv = el.querySelector('.ach-toast-cv');
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = el.clientWidth || 320, h = el.clientHeight || 82;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    const motes = Array.from({ length: 18 }, (_, i) => ({
      x: (i / 18) * w + (Math.random() * 14 - 7),
      y: h * (0.3 + Math.random() * 0.65),
      vx: (Math.random() - 0.5) * 14,
      vy: -(10 + Math.random() * 16),
      r: 1.2 + Math.random() * 1.8,
      p: Math.random() * 6.28
    }));
    const t0 = performance.now();
    const step = now => {
      const dt = (now - t0) / 1000;
      if (dt > 3.6 || !el.isConnected) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const fade = dt < 0.4 ? dt / 0.4 : dt > 2.8 ? Math.max(0, (3.6 - dt) / 0.8) : 1;
      for (const m of motes) {
        const x = m.x + m.vx * dt + Math.sin(dt * 3 + m.p) * 5;
        const y = m.y + m.vy * dt;
        ctx.fillStyle = 'rgba(236, 206, 132, ' + (0.55 * fade).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      dustRaf = requestAnimationFrame(step);
    };
    dustRaf = requestAnimationFrame(step);
  }

  let closed = false;
  const defer = () => {
    if (closed) return;
    closed = true;
    if (dustRaf) cancelAnimationFrame(dustRaf);
    el.remove();
    toastQueue.unshift(ach);
    toastBusy = false;
    deferActiveUnlockToast = null;
  };
  deferActiveUnlockToast = defer;
  const finish = () => {
    if (closed) return;
    closed = true;
    if (deferActiveUnlockToast === defer) deferActiveUnlockToast = null;
    if (dustRaf) cancelAnimationFrame(dustRaf);
    el.classList.remove('in'); el.classList.add('out');
    setTimeout(() => { if (el.isConnected) el.remove(); nextUnlockToast(); }, 320);
  };
  el.addEventListener('click', () => { finish(); if (location.hash !== '#/achievements') location.hash = '#/achievements'; });
  setTimeout(finish, 3800);
}

new MutationObserver(() => {
  if (shareComposerOpen()) {
    if (deferActiveUnlockToast) deferActiveUnlockToast();
  } else if (!toastBusy && toastQueue.length) {
    nextUnlockToast();
  }
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });

/* ---------- Cosmetic FX: Share Reveals (registered in feelings.js lw.shareReveal) ---------- */
function registerShareReveals() {
  const reg = window.lw && window.lw.shareReveal && window.lw.shareReveal.register;
  if (!reg) return;
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  reg('golden-ink', {
    dur: 2.5,
    draw(c, S, p) {
      const { W, H } = S;
      const e = ease(p);
      const sweep = -0.2 + 1.4 * e;
      const g = c.createLinearGradient(0, 0, W, 0);
      const a0 = Math.max(0, Math.min(1, sweep - 0.16));
      const a1 = Math.max(0, Math.min(1, sweep + 0.16));
      g.addColorStop(0, 'rgba(12,9,5,0)');
      if (a0 > 0) g.addColorStop(a0, 'rgba(12,9,5,0)');
      g.addColorStop(Math.max(0.001, Math.min(0.999, sweep)), 'rgba(217,181,106,' + (0.42 * Math.sin(Math.PI * p)).toFixed(3) + ')');
      if (a1 < 1) g.addColorStop(a1, 'rgba(8,6,4,' + (0.72 * (1 - e)).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(8,6,4,' + (0.72 * (1 - e)).toFixed(3) + ')');
      c.save();
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      /* burnished gold ink sheen */
      const sh = c.createLinearGradient(W * (sweep - 0.12), 0, W * (sweep + 0.12), H * 0.3);
      sh.addColorStop(0, 'rgba(255,224,140,0)');
      sh.addColorStop(0.5, 'rgba(255,226,148,' + (0.36 * Math.sin(Math.PI * p)).toFixed(3) + ')');
      sh.addColorStop(1, 'rgba(255,224,140,0)');
      c.globalCompositeOperation = 'screen';
      c.fillStyle = sh;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  });

  reg('cloud-parting', {
    dur: 2.5,
    draw(c, S, p) {
      const { W, H } = S;
      const e = ease(p);
      const alpha = 0.72 * (1 - e);
      if (alpha <= 0.005) return;
      c.save();
      const spread = e * W * 0.68;
      for (const dir of [-1, 1]) {
        const cx = W * 0.5 + dir * (W * 0.18 + spread);
        const g = c.createRadialGradient(cx, H * 0.48, W * 0.05, cx, H * 0.48, W * 0.68);
        g.addColorStop(0, 'rgba(230,224,214,' + (alpha * 0.85).toFixed(3) + ')');
        g.addColorStop(0.6, 'rgba(180,176,170,' + (alpha * 0.45).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(20,18,16,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      }
      const ray = Math.sin(Math.PI * p) * 0.28;
      if (ray > 0.01) {
        c.globalCompositeOperation = 'screen';
        const rg = c.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, W * 0.55);
        rg.addColorStop(0, 'rgba(255,232,175,' + ray.toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(255,232,175,0)');
        c.fillStyle = rg;
        c.fillRect(0, 0, W, H);
      }
      c.restore();
    }
  });
}

/* ---------- Cosmetic FX: Reader Ambience (reuses feelings.js drawLoopFx, never forked) ---------- */
function isRewardUnlocked(rewardId) {
  if (!DATA) return false;
  const rw = DATA.rewards.find(r => r.id === rewardId);
  if (!rw) return false;
  const unlocked = loadState().unlocked;
  return !!unlocked[rw.unlockedBy] || DATA.achievements.some(a => a.reward === rw.id && !!unlocked[a.id]);
}

function isRewardEnabled(rewardId) {
  if (!isRewardUnlocked(rewardId)) return false;
  return !!loadRewardsCfg().enabled[rewardId];
}

function emberTurnEnabled() {
  return !!(window.lw && window.lw.fx && window.lw.fx.emberAlwaysOn) || isRewardEnabled('ambience-flame');
}

function activeAmbienceMode() {
  if (isRewardEnabled('ambience-candle')) return 'candle';
  if (isRewardEnabled('ambience-dust')) return 'dust';
  if (isRewardEnabled('ambience-dawn')) return 'rays';
  if (isRewardEnabled('ambience-stars')) return 'stars';
  return null;
}

function stopAmbience() {
  if (ambRaf) { cancelAnimationFrame(ambRaf); ambRaf = 0; }
  if (ambCanvas) ambCanvas.classList.remove('on');
  if (candleVeil) { candleVeil.remove(); candleVeil = null; }
}

/* BER-R1-004: light mode needs darker, stronger ambience so ON is visible on the cream page. */
const LIGHT_AMB = { dust: [110, 72, 10, 4], rays: [150, 96, 16, 3.5], stars: [45, 35, 95, 8], ripples: [18, 84, 112, 3] };
function lightBoost(ctx, canvas, kind) {
  if (document.documentElement.dataset.colorMode !== 'light') return;
  const cfg = LIGHT_AMB[kind]; if (!cfg) return;
  try {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      d[i] = cfg[0]; d[i + 1] = cfg[1]; d[i + 2] = cfg[2];
      d[i + 3] = Math.min(255, Math.round(d[i + 3] * cfg[3]));
    }
    ctx.putImageData(img, 0, 0);
  } catch (e) {}
}

function syncReaderAmbience() {
  const inReader = (location.hash || '').startsWith('#/read/');
  const mode = inReader ? activeAmbienceMode() : null;
  if (!mode || REDUCE_MOTION()) { stopAmbience(); return; }

  const eng = window.lw && window.lw.fxEngine;
  if (!eng || !eng.drawLoopFx) return;

  if (mode === 'candle') {
    if (!candleVeil) {
      candleVeil = document.createElement('div');
      candleVeil.className = 'ach-candle-veil';
      candleVeil.setAttribute('aria-hidden', 'true');
      document.body.appendChild(candleVeil);
    }
  } else if (candleVeil) {
    candleVeil.remove(); candleVeil = null;
  }

  if (!ambCanvas) {
    ambCanvas = document.createElement('canvas');
    ambCanvas.id = 'ach-ambience';
    ambCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ambCanvas);
  }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const moodMap = { candle: 'joy-gratitude', dust: 'joy-gratitude', rays: 'doubt-faith', stars: 'weariness-rest' };
  const mood = moodMap[mode] || 'joy-gratitude';
  ambCanvas.classList.add('on');
  ambCanvas.dataset.amb = mode;

  if (ambRaf) cancelAnimationFrame(ambRaf);
  ambT0 = performance.now();
  const loop = now => {
    if (!(location.hash || '').startsWith('#/read/') || activeAmbienceMode() !== mode || REDUCE_MOTION()) {
      stopAmbience(); return;
    }
    const W = window.innerWidth, H = window.innerHeight;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (ambCanvas.width !== cw || ambCanvas.height !== ch) { ambCanvas.width = cw; ambCanvas.height = ch; }
    const ctx = ambCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = mode === 'candle' ? 0.35 : 0.45;
    const tl = ((now - ambT0) / 1000) % (eng.LOOP_S || 6);
    eng.drawLoopFx(ctx, { W, H, mood }, tl);
    ctx.restore();
    lightBoost(ctx, ambCanvas, mode);
    ambRaf = requestAnimationFrame(loop);
  };
  ambRaf = requestAnimationFrame(loop);
}

let flameStop = null;
const flameMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

function maybeFlameTurn() {
  if (flameStop) flameStop();
  if (!emberTurnEnabled() || REDUCE_MOTION() || document.hidden) return;
  const view = document.getElementById('view');
  if (!view) return;

  const before = view.querySelector('.reader');
  const hash = location.hash;
  let root = null, observer = null, timer = 0, ended = false;
  let top = null, bottom = null;

  const stop = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    if (observer) observer.disconnect();
    removeEventListener('hashchange', onNav);
    removeEventListener('resize', stop);
    removeEventListener('scroll', protect);
    document.removeEventListener('visibilitychange', onHide);
    if (flameMQ && flameMQ.removeEventListener) flameMQ.removeEventListener('change', onMotion);
    if (root) root.remove();
    root = null;
    if (flameStop === stop) flameStop = null;
  };
  const onNav = () => { if (location.hash !== hash) stop(); };
  const onHide = () => { if (document.hidden) stop(); };
  const onMotion = () => { if (REDUCE_MOTION()) stop(); };

  function protect() {
    if (!root) return;
    const v = view.querySelector('.reader .verses') || view.querySelector('.reader .v');
    if (!v) return;
    const t = v.getBoundingClientRect();
    for (const edge of [top, bottom]) {
      if (!edge) continue;
      const y = +edge.dataset.y, h = +edge.dataset.h;
      edge.style.visibility = t.top < y + h && t.bottom > y ? 'hidden' : '';
    }
  }

  function start() {
    if (ended || root) return;
    if (observer) { observer.disconnect(); observer = null; }
    clearTimeout(timer);
    if (!emberTurnEnabled() || REDUCE_MOTION() || document.hidden) { stop(); return; }

    const W = document.documentElement.clientWidth || innerWidth;
    const H = innerHeight;
    const reader = view.querySelector('.reader');
    const verses = reader && (reader.querySelector('.verses') || reader.querySelector('.v'));
    if (!reader || !verses) { stop(); return; }
    const rr = reader.getBoundingClientRect(), tr = verses.getBoundingClientRect();
    const x0 = Math.max(0, Math.ceil(rr.left));
    const x1 = Math.min(W, Math.floor(rr.right));
    const nav = document.getElementById('bnav');
    let y1 = H;
    if (nav && !nav.hidden && getComputedStyle(nav).display !== 'none') {
      const nr = nav.getBoundingClientRect();
      if (nr.height && nr.top > H / 2) y1 = Math.min(H, Math.floor(nr.top));
    }

    /* Side bands stay in the margins, one pixel clear of the text column. */
    const band = W >= 600 ? 20 : 16;
    const wideL = Math.max(0, x0 - Math.max(0, band - Math.floor(tr.left - x0)));
    const wideR = Math.min(W, x1 + Math.max(0, band - Math.floor(x1 - tr.right)));
    const leftEnd = Math.min(Math.floor(tr.left) - 1, wideL + band);
    const rightStart = Math.max(Math.ceil(tr.right) + 1, wideR - band);
    const lw = Math.max(0, leftEnd - wideL);
    const rw = Math.max(0, wideR - rightStart);
    const tb = 12;

    const low = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
      (navigator.connection && navigator.connection.saveData);
    const div = low ? 2 : 1;

    root = document.createElement('div');
    root.className = 'ach-flame-turn go';
    root.setAttribute('aria-hidden', 'true');
    root.dataset.low = low ? '1' : '0';

    let seed = 17;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const addEdge = (side, x, y, w, h, count) => {
      if (w <= 0 || h <= 0) return null;
      const e = document.createElement('div');
      e.className = 'ach-flame-edge ach-flame-' + side;
      e.style.left = x + 'px'; e.style.top = y + 'px';
      e.style.width = w + 'px'; e.style.height = h + 'px';
      e.dataset.y = String(y); e.dataset.h = String(h);
      const vertical = side === 'l' || side === 'r';
      for (let i = 0; i < count; i++) {
        const p = document.createElement('i');
        p.className = 'ach-ember';
        const size = 6 + Math.round(random() * 4);
        const along = (i + 0.25 + random() * 0.5) / count;
        const across = 0.22 + random() * 0.3;
        let px, py;
        if (vertical) {
          px = (side === 'l' ? across : 1 - across) * w;
          py = along * h;
        } else {
          px = along * w;
          py = (side === 't' ? across : 1 - across) * h;
        }
        p.style.left = (px - size / 2).toFixed(1) + 'px';
        p.style.top = (py - size / 2).toFixed(1) + 'px';
        p.style.width = p.style.height = size + 'px';
        p.style.animationDelay = '-' + Math.round(random() * 120) + 'ms';
        e.appendChild(p);
      }
      root.appendChild(e);
      return e;
    };

    addEdge('l', wideL, 0, lw, y1, 10 / div);
    addEdge('r', rightStart, 0, rw, y1, 10 / div);
    top = addEdge('t', leftEnd, 0, rightStart - leftEnd, tb, 4 / div);
    bottom = addEdge('b', leftEnd, y1 - tb, rightStart - leftEnd, tb, 4 / div);
    protect();
    addEventListener('scroll', protect, { passive: true });
    root.addEventListener('animationend', e => { if (e.target === root) stop(); });
    document.body.appendChild(root);
    timer = setTimeout(stop, 540);
  }

  flameStop = stop;
  addEventListener('hashchange', onNav);
  addEventListener('resize', stop);
  document.addEventListener('visibilitychange', onHide);
  if (flameMQ && flameMQ.addEventListener) flameMQ.addEventListener('change', onMotion);

  start();
  if (ended) return;
  /* If the incoming chapter has different margins, stop rather than risk covering it. */
  observer = new MutationObserver(() => {
    const now = view.querySelector('.reader');
    if (!now) { stop(); return; }
    if (now !== before) {
      const v = now.querySelector('.verses');
      if (v && root) {
        const t = v.getBoundingClientRect();
        for (const e of root.children) {
          const x = parseFloat(e.style.left), w = parseFloat(e.style.width);
          if ((e.classList.contains('ach-flame-l') && x + w > t.left) ||
              (e.classList.contains('ach-flame-r') && x < t.right)) { stop(); return; }
        }
      }
      protect();
    }
  });
  observer.observe(view, { childList: true });
}

function triggerChapterEndFx(chKey) {
  if (!chKey || chEndTriggered.has(chKey)) return;
  chEndTriggered.add(chKey);
  if (isRewardEnabled('ambience-waters') && !REDUCE_MOTION()) {
    const eng = window.lw && window.lw.fxEngine;
    if (eng && eng.drawLoopFx) {
      const cv = document.createElement('canvas');
      cv.style.cssText = 'position:fixed;inset:0;z-index:55;pointer-events:none;opacity:.65;transition:opacity .6s';
      cv.dataset.achRipple = '1';
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const W = window.innerWidth, H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      document.body.appendChild(cv);
      const ctx = cv.getContext('2d');
      const t0 = performance.now();
      const step = now => {
        const dt = (now - t0) / 1000;
        if (dt > 2.4) { cv.remove(); return; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = dt > 1.8 ? Math.max(0, (2.4 - dt) / 0.6) : 1;
        eng.drawLoopFx(ctx, { W, H, mood: 'peace' }, dt);
        lightBoost(ctx, cv, 'ripples');
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }
  if (isRewardEnabled('fx-chapter-seal')) {
    const st = document.createElement('div');
    st.className = 'ach-ch-seal go';
    st.setAttribute('aria-hidden', 'true');
    st.innerHTML = '<img src="' + sealSrc('open-scroll') + '" alt="" width="64" height="64"><span>Chapter completed</span>';
    const img = st.querySelector('img');
    img.addEventListener('error', () => { img.src = fallbackSealSvg('open-scroll'); }, { once: true });
    document.body.appendChild(st);
    setTimeout(() => st.remove(), 2500);
  }
}

/* ---------- Home Hero FX registry hook (for Home redesign branch) ---------- */
function registerHomeHeroFx(id, def) {
  HOME_HERO_FX[id] = Object.assign({ id }, def || {});
}

function getHomeHeroFx() {
  return Object.values(HOME_HERO_FX);
}

function activeHomeHeroFx() {
  if (!DATA) return null;
  const rw = DATA.rewards.find(r => r.category === 'home-hero' && isRewardEnabled(r.id));
  if (!rw) return null;
  return HOME_HERO_FX[rw.heroFxId] || { id: rw.heroFxId, rewardId: rw.id, title: rw.title };
}

/* ---------- toggle reward in Settings > Rewards ---------- */
export function toggleReward(rewardId) {
  if (!DATA) return false;
  const rw = DATA.rewards.find(r => r.id === rewardId);
  if (!rw || !isRewardUnlocked(rewardId)) return false;
  const cfg = loadRewardsCfg();
  const next = !cfg.enabled[rewardId];

  /* mutually exclusive categories */
  const exclusiveCats = new Set(['share-reveal', 'home-hero']);
  const exclusiveAmb = new Set(['ambience-candle', 'ambience-dust', 'ambience-dawn', 'ambience-stars']);
  if (next) {
    if (exclusiveCats.has(rw.category)) {
      for (const other of DATA.rewards) {
        if (other.category === rw.category) cfg.enabled[other.id] = false;
      }
    } else if (exclusiveAmb.has(rw.id)) {
      for (const id of exclusiveAmb) cfg.enabled[id] = false;
    }
  }
  cfg.enabled[rewardId] = next;
  saveRewardsCfg();

  if (rw.category === 'share-reveal') {
    const activeRev = DATA.rewards.find(r => r.category === 'share-reveal' && cfg.enabled[r.id]);
    LS.set('lw.shareReveal', activeRev ? activeRev.revealId : 'dawn');
  }
  if (rw.category === 'home-hero') {
    window.dispatchEvent(new CustomEvent('lw:hero-fx-change', { detail: { id: next ? rw.heroFxId : null } }));
  }
  if (rw.category === 'ambience') {
    if (rw.id === 'ambience-flame' && !next && flameStop) flameStop();
    syncReaderAmbience();
  }
  return next;
}

/* ---------- Settings > Rewards section ---------- */
export function ensureAchievementsData() { return loadData().then(() => { backfill(); return DATA; }).catch(() => null); }

export function rewardsSettingsSection() {
  if (!DATA) return '';
  const groups = [
    ['ambience', 'Reader Ambience'],
    ['share-reveal', 'Share Reveals'],
    ['home-hero', 'Home Hero FX'],
    ['reader-fx', 'Chapter Milestones']
  ];
  let html = '<div class="ach-rw-sec" id="ach-rewards"><h2>Rewards</h2>'
    + '<p class="ach-rw-intro">Subtle visual flourishes unlocked through your reading and study milestones. Everything is optional and stays on this device.</p>';

  for (const [cat, label] of groups) {
    const items = DATA.rewards.filter(r => r.category === cat);
    if (!items.length) continue;
    html += '<div class="ach-rw-grp">' + esc(label) + '</div>';
    for (const r of items) {
      const unlocked = isRewardUnlocked(r.id);
      const on = unlocked && isRewardEnabled(r.id);
      const reqAch = DATA.achievements.find(a => a.id === r.unlockedBy);
      html += '<div class="ach-rw-row"><div><b>' + esc(r.title) + '</b><p>' + esc(r.description) + '</p></div>';
      html += '<div class="ach-rw-actions"><button type="button" class="btn ach-rw-preview" data-ach-preview="' + esc(r.id) + '" aria-expanded="false" aria-label="Preview ' + esc(r.title) + '">Preview</button>';
      if (unlocked) {
        html += '<button type="button" class="btn' + (on ? ' gold' : '') + '" data-ach-rw="' + esc(r.id) + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '">' + (on ? 'On' : 'Off') + '</button>';
      } else {
        html += '<span class="ach-rw-lock">' + esc(reqAch ? reqAch.title : 'Locked') + '</span>';
      }
      html += '</div></div>';
    }
  }
  html += '<div class="row l" style="margin-top:10px"><a class="btn sm" href="#/achievements">View Achievements</a></div></div>';
  return html;
}

export function handleRewardsClick(btn) {
  const id = btn && btn.dataset && btn.dataset.achRw;
  if (!id) return false;
  const on = toggleReward(id);
  if (C && C.toast) {
    const rw = DATA && DATA.rewards.find(r => r.id === id);
    if (rw) C.toast(rw.title + (on ? ' on' : ' off'));
  }
  return true;
}
document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('[data-ach-preview]');
  if (!btn || !DATA) return;
  const rw = DATA.rewards.find(r => r.id === btn.dataset.achPreview);
  const row = btn.closest('.ach-rw-row');
  if (!rw || !row) return;
  const old = row.querySelector('.ach-fx-prev');
  document.querySelectorAll('.ach-rw-row').forEach(r => {
    const p = r.querySelector('.ach-fx-prev'); if (p) p.remove();
    const b = r.querySelector('[data-ach-preview]'); if (b) b.setAttribute('aria-expanded', 'false');
  });
  if (old) return;
  const prev = document.createElement('div');
  prev.className = 'ach-fx-prev on' + (REDUCE_MOTION() ? '' : ' play');
  prev.dataset.fx = rw.id;
  prev.setAttribute('role', 'img');
  prev.setAttribute('aria-label', rw.title + ' preview');
  prev.innerHTML = '<span></span><i></i>';
  row.appendChild(prev);
  btn.setAttribute('aria-expanded', 'true');
});

/* ---------- Achievements Grid UI (#/achievements) ---------- */

function rewardLockedOn(rw) {
  return !!(rw && rw.id === 'ambience-flame' && window.lw && window.lw.fx && window.lw.fx.emberAlwaysOn);
}
function rewardUseHtml(rw) {
  const locked = rewardLockedOn(rw);
  const on = locked || isRewardEnabled(rw.id);
  return '<div class="ach-rw-use">'
    + '<button type="button" class="btn' + (on ? ' gold' : '') + '" data-ach-use="' + esc(rw.id) + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '"'
    + (locked ? ' disabled aria-disabled="true"' : '') + '>Use this reward: ' + (on ? 'On' : 'Off') + (locked ? ' · always on' : '') + '</button>'
    + '<div class="ach-fx-prev' + (on ? ' on' : '') + '" data-fx="' + esc(rw.id) + '" aria-hidden="true"' + (on ? '' : ' hidden') + '><span></span><i></i></div>'
    + '</div>';
}
function syncRewardUse(btn) {
  const id = btn.dataset.achUse;
  const rw = DATA && DATA.rewards.find(r => r.id === id);
  if (!rw) return;
  const locked = rewardLockedOn(rw);
  if (!locked) toggleReward(id);
  const on = locked || isRewardEnabled(id);
  btn.textContent = 'Use this reward: ' + (on ? 'On' : 'Off') + (locked ? ' · always on' : '');
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
  btn.classList.toggle('gold', on);
  const prev = btn.parentElement && btn.parentElement.querySelector('.ach-fx-prev');
  if (prev) {
    prev.classList.toggle('on', on);
    prev.hidden = !on;
    prev.classList.remove('play');
    if (on && !REDUCE_MOTION()) { void prev.offsetWidth; prev.classList.add('play'); }
  }
}

function openDetail(achId) {
  if (!DATA) return;
  const ach = DATA.achievements.find(a => a.id === achId);
  if (!ach) return;
  const st = loadState();
  const doneBooks = completedBooksSet(st);
  const { val, target } = evaluateMetric(ach, st, doneBooks);
  const unlocked = !!st.unlocked[ach.id];
  const rw = ach.reward ? DATA.rewards.find(r => r.id === ach.reward) : null;

  let m = document.getElementById('ach-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'ach-modal';
    m.className = 'ach-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    document.body.appendChild(m);
  }
  const pct = target > 0 ? Math.min(100, Math.round((val / target) * 100)) : 0;
  const dateStr = unlocked ? new Date(st.unlocked[ach.id]).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  m.innerHTML = '<div class="ach-card">'
    + '<button type="button" class="ach-x" data-ach-close aria-label="Close">' + X_SVG + '</button>'
    + '<div class="ach-card-seal ' + (unlocked ? 'unlocked' : 'locked') + '">'
    + '<img class="ach-seal-img" src="' + sealSrc(ach.seal) + '" alt="" width="98" height="98">'
    + (ach.badge ? '<span class="ach-badge">' + esc(ach.badge) + '</span>' : '')
    + '</div>'
    + '<h3>' + esc(ach.title) + '</h3>'
    + (tierOf(ach) ? '<p class="ach-tier">' + esc(tierLabel(ach.tier)) + '</p>' : '')
    + '<p class="ach-desc">' + esc(ach.desc) + '</p>'
    + (unlocked && ach.description ? '<p class="ach-desc">' + esc(ach.description) + '</p>' : '')
    + '<p class="ach-verse">' + esc(ach.verse) + ' · ' + (unlocked ? ('Earned ' + esc(dateStr)) : (val + ' / ' + target + ' (' + pct + '%)')) + '</p>'
    + (rw ? '<div class="ach-rw-box"><b>' + (unlocked ? 'Reward unlocked: ' : 'Unlocks reward: ') + esc(rw.title) + '</b>' + esc(rw.description) + '</div>' : '')
    + (ach.route ? (hasTierAccess(ach)
        ? '<div class="ach-actions"><a class="btn" href="' + esc(ach.route) + '">Go to this activity</a></div>'
        : '<div class="ach-actions"><a class="btn" href="' + esc(ach.route) + '"><span aria-hidden="true">🔒</span> ' + esc(tierLabel(ach.tier)) + '</a></div>') : '')
    + '<div class="ach-actions">'
    + (rw && unlocked ? rewardUseHtml(rw) : '')
    + '<button type="button" class="btn" data-ach-close>Done</button>'
    + '</div></div>';
  const img = m.querySelector('img');
  img.addEventListener('error', () => { img.src = fallbackSealSvg(ach.seal); }, { once: true });
  m.hidden = false;
  m.dataset.route = location.hash;
  if (C && C.pushPanel) C.pushPanel();
}

function dismissDetail() {
  const m = document.getElementById('ach-modal');
  if (m && !m.hidden) m.hidden = true;
}

function closeDetail() {
  const m = document.getElementById('ach-modal');
  if (m && !m.hidden) {
    m.hidden = true;
    if (C && C.dropPanel) C.dropPanel();
  }
}

export async function achievementsRoute() {
  dismissDetail();
  await loadData();
  backfill();
  const st = loadState();
  const doneBooks = completedBooksSet(st);
  const allAch = DATA.achievements;
  const totalCount = allAch.length;
  const unlockedCount = allAch.filter(a => st.unlocked[a.id]).length;
  const sk = computeStreak(st.readDays);

  const fltBtn = (id, label) => '<button type="button" class="ach-flt' + (activeFilter === id ? ' on' : '') + '" data-ach-flt="' + id + '">' + label + '</button>';

  let sectionsHtml = '';
  const circ = 2 * Math.PI * 36;

  for (const tr of DATA.tracks) {
    const list = allAch.filter(a => {
      if (a.track !== tr.id) return false;
      const isU = !!st.unlocked[a.id];
      if (activeFilter === 'unlocked') return isU;
      if (activeFilter === 'locked') return !isU;
      if (activeFilter === 'rewards') return !!a.reward;
      if (activeFilter.startsWith('tier:')) return a.tier === activeFilter.slice(5);
      return true;
    });
    if (!list.length) continue;

    const trackUnlocked = list.filter(a => st.unlocked[a.id]).length;
    sectionsHtml += '<section class="ach-track"><div class="ach-tr-hd"><h2>' + esc(tr.title) + '</h2><span>' + trackUnlocked + ' / ' + list.length + '</span></div><div class="ach-grid">';
    for (const a of list) {
      const { val, target } = evaluateMetric(a, st, doneBooks);
      const isU = !!st.unlocked[a.id];
      const frac = target > 0 ? Math.min(1, val / target) : 0;
      const offset = (circ * (1 - (isU ? 1 : frac))).toFixed(2);
      sectionsHtml += '<button type="button" class="ach-med ' + (isU ? 'unlocked' : 'locked') + '" data-ach-open="' + esc(a.id) + '" aria-label="' + esc(a.title) + (isU ? ', unlocked' : (', ' + val + ' of ' + target)) + '">'
        + '<span class="ach-seal-wrap">'
        + '<svg class="ach-ring" viewBox="0 0 78 78" aria-hidden="true"><circle class="ach-ring-bg" cx="39" cy="39" r="36"/><circle class="ach-ring-fg" cx="39" cy="39" r="36" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset + '"/></svg>'
        + '<img class="ach-seal-img" src="' + sealSrc(a.seal) + '" alt="" width="68" height="68" loading="lazy">'
        + (a.badge ? '<span class="ach-badge">' + esc(a.badge) + '</span>' : '')
        + (a.reward ? '<span class="ach-rw-dot" title="Unlocks cosmetic reward"></span>' : '')
        + '</span>'
        + '<span class="ach-name">' + esc(a.title) + '</span>'
        + (a.tier ? '<span class="ach-tier">' + esc(tierLabel(a.tier)) + '</span>' : '')
        + '<span class="ach-prog">' + (isU ? 'Unlocked' : (val + ' / ' + target)) + '</span>'
        + '</button>';
    }
    sectionsHtml += '</div>';

    if (tr.id === 'books' && booksMeta().length) {
      const ot = booksMeta().filter(b => b.testament === 'OT');
      const nt = booksMeta().filter(b => b.testament === 'NT');
      const chips = arr => arr.map(b => '<span class="ach-bk-chip' + (doneBooks.has(b.id) ? ' done' : '') + '">' + esc(b.name) + '</span>').join('');
      sectionsHtml += '<details class="ach-books"><summary><span>All 66 Books</span><span>' + doneBooks.size + ' / ' + booksMeta().length + ' completed</span></summary>'
        + '<div class="ach-books-body"><div class="ach-bk-sec"><h4>Old Testament</h4><div class="ach-bk-chips">' + chips(ot) + '</div></div>'
        + '<div class="ach-bk-sec"><h4>New Testament</h4><div class="ach-bk-chips">' + chips(nt) + '</div></div></div></details>';
    }
    sectionsHtml += '</section>';
  }

  if (!sectionsHtml) {
    sectionsHtml = '<p class="dim" style="margin:24px 0">No seals in this view yet.</p>';
  }

  C.view.innerHTML = '<section class="page ach-page">'
    + '<a class="xclose" href="#/hub-study" aria-label="Close">' + C.I.x + '</a>'
    + C.top()
    + '<p class="eyebrow">Study</p>'
    + '<h1 class="display sm">Achievements</h1>'
    + '<div class="ach-summary">'
    + '<span class="ach-pill"><b>' + unlockedCount + ' / ' + totalCount + '</b> seals</span>'
    + '<span class="ach-pill"><b>' + st.chapters.length + '</b> ' + (st.chapters.length === 1 ? 'chapter' : 'chapters') + '</span>'
    + '<span class="ach-pill"><b>' + doneBooks.size + '</b> ' + (doneBooks.size === 1 ? 'book' : 'books') + '</span>'
    + (sk.current > 0 ? '<span class="ach-pill"><b>' + sk.current + 'd</b> rhythm</span>' : '')
    + '</div>'
    + '<div class="ach-filters" role="tablist" aria-label="Filter seals">'
    + fltBtn('all', 'All')
    + fltBtn('unlocked', 'Unlocked')
    + fltBtn('locked', 'In progress')
    + fltBtn('rewards', 'With rewards')
    + '</div>'
    + (DATA.tiers ? '<div class="ach-filters" aria-label="Filter by edition">' + DATA.tiers.map(t => fltBtn('tier:' + t.id, esc(tierLabel(t.id)))).join('') + '</div>' : '')
    + sectionsHtml
    + '<div class="row l" style="margin-top:16px"><a class="btn" href="#/settings/rewards">Manage Rewards in Settings</a></div>'
    + '</section>';

  C.view.querySelectorAll('.ach-seal-img').forEach(img => {
    img.addEventListener('error', () => {
      const btn = img.closest('[data-ach-open]');
      const a = btn && DATA.achievements.find(x => x.id === btn.dataset.achOpen);
      img.src = fallbackSealSvg(a ? a.seal : 'star');
    }, { once: true });
  });
  document.title = 'Achievements · Living Word';
}

/* ---------- Init & global listeners ---------- */
export function initAchievements(ctx) {
  C = ctx;
  registerShareReveals();
  registerHomeHeroFx('golden-hour', { id: 'golden-hour', mood: 'strength', label: 'Golden Hour Drift' });
  registerHomeHeroFx('starlit-watch', { id: 'starlit-watch', mood: 'weariness-rest', label: 'Starlit Watch' });
  registerHomeHeroFx('living-waters', { id: 'living-waters', mood: 'peace', label: 'Living Waters' });

  loadData().then(() => {
    backfill();
    syncReaderAmbience();
    const hero = activeHomeHeroFx();
    window.dispatchEvent(new CustomEvent('lw:hero-fx-change', { detail: { id: hero ? hero.id : null } }));
  }).catch(() => {});

  addEventListener('hashchange', () => {
    dismissDetail();
    setTimeout(syncReaderAmbience, 60);
  });
  addEventListener('popstate', () => {
    const m = document.getElementById('ach-modal');
    if (m && !m.hidden && (m.dataset.route !== location.hash || !(history.state && history.state.panel))) dismissDetail();
  });
  document.addEventListener('click', e => {
    const m = document.getElementById('ach-modal');
    if (!m || m.hidden) return;
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (a && !a.hasAttribute('data-ach-close')) dismissDetail();
  }, true);

  addEventListener('scroll', () => {
    if (!(location.hash || '').startsWith('#/read/') || !lastReadChKey) return;
    if (!isRewardEnabled('ambience-waters') && !isRewardEnabled('fx-chapter-seal')) return;
    const doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 90) {
      triggerChapterEndFx(lastReadChKey);
    }
  }, { passive: true });

  document.addEventListener('click', e => {
    const flt = e.target.closest && e.target.closest('[data-ach-flt]');
    if (flt) {
      const id = flt.dataset.achFlt;
      activeFilter = id.startsWith('tier:') && activeFilter === id ? 'all' : id;
      achievementsRoute();
      return;
    }
    const op = e.target.closest && e.target.closest('[data-ach-open]');
    if (op) {
      openDetail(op.dataset.achOpen);
      return;
    }
    const use = e.target.closest && e.target.closest('[data-ach-use]');
    if (use) { syncRewardUse(use); return; }
    const cl = e.target.closest && e.target.closest('[data-ach-close]');
    if (cl) {
      closeDetail();
      return;
    }
    const m = document.getElementById('ach-modal');
    if (m && !m.hidden && e.target === m) {
      closeDetail();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDetail();
  });

  const linkOpened = (href, source) => {
    const p = parseRef(href);
    if (p && source === 'search') emit('search:result-opened', { ref: p.b + '.' + p.c + (p.v ? '.' + p.v : ''), book: p.b });
  };
  let pendingLink = null;
  addEventListener('hashchange', () => { pendingLink = null; });
  window.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const a = t.closest('a[href^="#/read/"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (a.hasAttribute('data-vpgo')) {
      const pending = pendingLink;
      pendingLink = null;
      if (pending && pending.from === location.hash && pending.href === href) emit(pending.event, pending.data);
      return;
    }
    pendingLink = null;
    const p = parseRef(href);
    if (!p) return;
    const ref = p.b + '.' + p.c + (p.v ? '.' + p.v : '');
    const feeling = a.closest('[data-ach-feel]');
    let event = null, data = null;
    if (a.matches('.fib') && a.closest('.fiv') && /^#\/search(?:[/?]|$)/.test(location.hash)) {
      event = 'search:result-opened'; data = { ref, book: p.b };
    } else if (feeling) {
      event = 'feeling:passage-opened'; data = { id: feeling.dataset.achFeel, ref };
    } else if (a.matches('.jy-tstop[data-ach-theme]')) {
      event = 'theme:passage-opened'; data = { id: a.dataset.achTheme, ref, testament: testament(p.b, booksMeta()) };
    } else if (a.hasAttribute('data-ach-quote')) {
      event = 'quotation:passage-opened'; data = { id: a.dataset.achQuote, side: a.dataset.achSide, ref };
    }
    if (!event) return;
    // Some passage links first show a preview; count the passage when it is opened in the Reader.
    const preview = /^#\/read\/[^/]+\/\d+\/\d+$/.test(href) && !a.closest('.rbar,.chnav,.tools,.hcont,#vprev') &&
      !a.classList.contains('home') && !a.hasAttribute('data-vsb') && !a.hasAttribute('data-tgo') &&
      !a.classList.contains('bsgo') && !document.body.classList.contains('playing');
    if (preview) pendingLink = { event, data, href, from: location.hash };
    else emit(event, data);
  }, true);

  document.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const summary = t.closest('details.mlgen[data-ach-gospel] > summary');
    if (!summary) return;
    const d = summary.parentElement;
    setTimeout(() => {
      if (d.open && /^#\/tree(?:[/?]|$)/.test(location.hash)) {
        emit('tree:genealogy-opened', { gospel: d.dataset.achGospel });
      }
    }, 0);
  });

  window.lw = window.lw || {};
  window.lw.ach = {
    emit,
    linkOpened,
    readerStart,
    readerReady,
    state: () => loadState(),
    list: () => (DATA ? DATA.achievements.slice() : []),
    rewards: () => (DATA ? DATA.rewards.slice() : []),
    isUnlocked: id => !!loadState().unlocked[id],
    isRewardUnlocked,
    isRewardEnabled,
    toggleReward,
    registerHomeHeroFx,
    getHomeHeroFx,
    activeHomeHeroFx,
    backfill,
    syncReaderAmbience,
    triggerChapterEndFx,
    open: () => { location.hash = '#/achievements'; }
  };
}
