/* Living Word — expanded achievements. Stores ids and references only. */
const arr = x => Array.isArray(x) ? x : [];
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const add = (a, v) => { if (v != null && v !== '' && !a.includes(v)) a.push(v); };
const nonempty = x => typeof x === 'string' ? !!x.trim() : !!x;

let cache = null;
export function clearExpansionCache() { cache = null; }
function stored(k, d) {
  if (!cache) {
    cache = new Map();
    queueMicrotask(() => { cache = null; });
  }
  if (!cache.has(k)) {
    let v = d;
    try { const raw = localStorage.getItem(k); if (raw != null) v = JSON.parse(raw); } catch (e) {}
    cache.set(k, v);
  }
  return cache.get(k);
}

export function parseRef(x) {
  if (Array.isArray(x)) return x.length >= 2 && x[0] && +x[1] > 0 ? { b: String(x[0]), c: +x[1], v: +x[2] || 0 } : null;
  if (x && typeof x === 'object') return parseRef([x.book || x.b, x.chapter || x.c, x.verse || x.v || 0]);
  let s = String(x || '').trim();
  try { s = decodeURIComponent(s); } catch (e) {}
  if (s.startsWith('#/read/')) {
    const p = s.slice(7).split('?')[0].split('/');
    return p[0] && +p[1] > 0 ? { b: p[0], c: +p[1], v: parseInt(p[2], 10) || 0 } : null;
  }
  const m = /^([1-3]?[A-Za-z]+)[./](\d+)(?:[./:](\d+))?/.exec(s);
  return m ? { b: m[1], c: +m[2], v: +m[3] || 0 } : null;
}

export function testament(book, books) {
  const b = arr(books).find(x => x.id === book);
  return b ? b.testament : '';
}

export function expansion(st) {
  if (!st.expansion || typeof st.expansion !== 'object') st.expansion = {};
  const e = st.expansion;
  for (const k of ['search', 'feelings', 'shares', 'timeline', 'trees', 'notes', 'walkthroughs' , 'intros']) {
    if (!Array.isArray(e[k])) e[k] = [];
  }
  for (const k of ['themes', 'words', 'quotations', 'reader']) {
    if (!e[k] || typeof e[k] !== 'object' || Array.isArray(e[k])) e[k] = {};
  }
  return e;
}

function refTestaments(refs, books) {
  const ts = arr(refs).map(r => { const p = parseRef(r); return p ? testament(p.b, books) : ''; });
  return (ts.includes('OT') ? 1 : 0) + (ts.includes('NT') ? 1 : 0);
}

const SCRIPTURE = ['verse', 'xref', 'fill-in'];
function scriptItems(s) {
  return arr(s && s.items).filter(it => it && SCRIPTURE.includes(it.kind) && it.ref);
}
function textItems(s) {
  return scriptItems(s).filter(it => String(it.text || '').trim());
}
function studies() {
  return arr(obj(stored('lw_study_desk', {})).studies).filter(s => s && s.id);
}
export function hasStudyScripture(s) { return scriptItems(s).length > 0; }

export function recordExpansion(ev, d, st, books) {
  const e = expansion(st);
  const p = parseRef(d.ref);
  switch (ev) {
    case 'search:result-opened': {
      const b = (p && p.b) || d.book;
      if (b && books.some(x => x.id === b)) add(e.search, b);
      return true;
    }
    case 'feeling:passage-opened':
      if (d.id && p) add(e.feelings, String(d.id));
      return true;
    case 'verse:shared':
      for (const r of arr(d.refs)) {
        const q = parseRef(r);
        const t = q && testament(q.b, books);
        if (t) add(e.shares, t);
      }
      return true;
    case 'theme:passage-opened': {
      const t = p && testament(p.b, books);
      if (d.id && t) {
        if (!Array.isArray(e.themes[d.id])) e.themes[d.id] = [];
        add(e.themes[d.id], t);
      }
      return true;
    }
    case 'timeline:event-opened':
      if (d.id != null && d.era) add(e.timeline, String(d.era));
      return true;
    case 'tree:genealogy-opened':
      if (d.gospel === 'matthew' || d.gospel === 'luke') add(e.trees, d.gospel);
      return true;
    case 'note:saved':
      if (p) add(e.notes, p.b + '.' + p.c);
      return true;
    case 'walkthrough:note-saved':
      if (d.id) add(e.walkthroughs, String(d.id));
      return true;
    case 'word:opened':
      if (d.id && (d.language === 'Hebrew' || d.language === 'Greek')) e.words[d.id] = d.language;
      return true;
    case 'book-intro:opened':
      if (d.book && books.some(b => b.id === d.book)) add(e.intros, d.book);
      return true;
    case 'quotation:passage-opened':
      if (d.id && (d.side === 'ot' || d.side === 'nt')) {
        const expected = d.side === 'ot' ? 'OT' : 'NT';
        if (p && testament(p.b, books) === expected) {
          if (!Array.isArray(e.quotations[d.id])) e.quotations[d.id] = [];
          add(e.quotations[d.id], d.side);
        }
      }
      return true;
    case 'xref:chain-returned': {
      const origin = d.origin;
      const refs = [...new Set(arr(d.refs).filter(r => r && r !== origin))];
      if (origin && refs.length >= 2) e.xrefReturned = true;
      return true;
    }
    case 'study:reader-passage-added':
      if (d.studyId && p) {
        const k = String(d.studyId);
        if (!Array.isArray(e.reader[k])) e.reader[k] = [];
        syncReader(st);
        add(e.reader[k], String(d.ref));
      }
      return true;
    case 'study:content-saved':
      syncReader(st);
      return true;
    case 'study:ready':
      if (d.studyId) e.ready = true;
      return true;
    case 'study:exported':
      if (['pdf', 'image'].includes(d.format) && d.template === 'fill-in-notes' && d.hasFillIn &&
          !d.skipped && !d.answerOnly && d.output !== 'leader' && d.output !== 'slides') {
        e.fillInExports = (e.fillInExports || 0) + 1;
      }
      return true;
    case 'study:slides-completed':
      if (d.studyId && +d.slideCount >= 2) e.slides = true;
      return true;
    case 'study:handoff-created': {
      const s = studies().find(x => x.id === d.studyId);
      if (['file', 'link'].includes(d.method) && (d.hasScripture || (s && hasStudyScripture(s)))) {
        e.handoffs = (e.handoffs || 0) + 1;
      }
      return true;
    }
    case 'plan:day-changed':
    case 'theology:step-changed':
      return true;
    default:
      return false;
  }
}

function normPassage(r) {
  const s = String(r || '');
  const m = /^(.+)\.(\d+)-(\d+)$/.exec(s);
  return m && m[2] === m[3] ? m[1] + '.' + m[2] : s;
}
function syncReader(st) {
  const e = st.expansion;
  if (!e || !e.reader) return;
  const all = studies();
  for (const k of Object.keys(e.reader)) {
    const s = all.find(x => String(x.id) === k);
    const present = new Set(s ? scriptItems(s).map(it => normPassage(it.ref)) : []);
    // Removing a desk passage removes it from pending progress.
    if (!(st.unlocked && st.unlocked['teach-gathered-reader'])) {
      e.reader[k] = arr(e.reader[k]).filter(r => present.has(normPassage(r)));
    }
  }
}

function dayNumber(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

function seriesCount(all) {
  const groups = new Map();
  for (const s of all) {
    const name = String(s.series || '').trim().toLowerCase();
    const items = scriptItems(s);
    if (!name || !items.length) continue;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push({
      id: s.id,
      title: String(s.name || s.title || '').trim().toLowerCase(),
      refs: [...new Set(items.map(it => String(it.ref)))].sort().join('|')
    });
  }
  let best = 0;
  for (const list of groups.values()) {
    // Build a set in which every study has a distinct title and distinct Scripture refs.
    const titles = new Set(), refs = new Set(), ids = new Set();
    let n = 0;
    for (const s of list) {
      if (ids.has(s.id) || titles.has(s.title) || refs.has(s.refs)) continue;
      ids.add(s.id); titles.add(s.title); refs.add(s.refs); n++;
    }
    if (n < list.length && list.length <= 300) {
      // Maximum bipartite matching keeps the result independent of study order.
      const graph = new Map();
      for (const s of list) {
        if (!graph.has(s.title)) graph.set(s.title, []);
        graph.get(s.title).push(s.refs);
      }
      const match = new Map();
      const visit = (t, seen) => {
        for (const r of graph.get(t)) {
          if (seen.has(r)) continue;
          seen.add(r);
          if (!match.has(r) || visit(match.get(r), seen)) { match.set(r, t); return true; }
        }
        return false;
      };
      let m = 0;
      for (const t of graph.keys()) if (visit(t, new Set())) m++;
      n = Math.max(n, m);
    }
    best = Math.max(best, n);
  }
  return best;
}

export function evaluateExpansion(ach, st, doneBooks, DATA, C) {
  const e = expansion(st);
  const id = ach.id;
  const books = (C && C.META && C.META.books) || [];
  const cat = (DATA && DATA.expansionCatalog) || {};
  const bookT = ids => {
    const ts = [...ids].map(b => testament(b, books));
    return (ts.includes('OT') ? 1 : 0) + (ts.includes('NT') ? 1 : 0);
  };

  if (DATA.chapterSets && DATA.chapterSets[id]) {
    const ch = new Set(st.chapters || []);
    return DATA.chapterSets[id].filter(k => ch.has(k)).length;
  }
  switch (id) {
    case 'books-both-testaments': return bookT(doneBooks);
    case 'streak-gentle-10':
    case 'streak-welcome-back': {
      const days = [...new Set(arr(st.readDays))].sort().map(dayNumber).filter(Number.isFinite);
      let run = days.length ? 1 : 0, best = run, welcome = 0;
      for (let i = 1; i < days.length; i++) {
        const diff = Math.round(days[i] - days[i - 1]);
        if (diff >= 4) { run = 1; welcome = 1; }
        else run++;
        best = Math.max(best, run);
      }
      return id === 'streak-gentle-10' ? best : welcome;
    }
    case 'search-in-context': return new Set(e.search).size;
    case 'feelings-in-context': return new Set(e.feelings).size;
    case 'share-both-testaments': return (e.shares.includes('OT') ? 1 : 0) + (e.shares.includes('NT') ? 1 : 0);
    case 'journey-first':
      return [...new Set(arr(st.journeysCompleted))].filter(x => arr(cat.journeys).includes(x)).length;
    case 'journey-five':
      return [...new Set(arr(st.journeysCompleted))].filter(x => arr(ach.journeyIds).includes(x)).length;
    case 'theme-both-testaments':
    case 'theo-themes-three':
      return arr(ach.themeIds).filter(t => arr(e.themes[t]).includes('OT') && arr(e.themes[t]).includes('NT')).length;
    case 'plan-seven-days':
    case 'plan-first-complete': {
      const prog = obj(stored('lw.plans.prog', {}));
      let max = 0, complete = 0;
      for (const pid of arr(ach.planIds)) {
        const valid = new Set(arr(obj(cat.plans)[pid]).map(Number));
        const done = new Set(arr(prog[pid]).map(Number).filter(n => valid.has(n)));
        max = Math.max(max, done.size);
        if (arr(st.plansCompleted).includes(pid) || (valid.size && done.size === valid.size)) complete++;
      }
      return id === 'plan-seven-days' ? max : complete;
    }
    case 'scenes-both-testaments': {
      const scenes = C && C.SCENES ? arr(C.SCENES()) : [];
      const bs = [];
      for (const sid of arr(st.scenes)) {
        const s = scenes.find(x => x && x.id === sid);
        if (s && s.ranges && s.ranges[0]) bs.push(s.ranges[0][0]);
      }
      return bookT(bs);
    }
    case 'places-exodus-road':
      return arr(ach.placeIds).filter(p => arr(st.places).includes(p)).length;
    case 'timeline-five-eras': return new Set(e.timeline).size;
    case 'tree-two-genealogies': return new Set(e.trees).size;
    case 'reader-reflections': return new Set(e.notes).size;
    case 'study-start-here': {
      const done = obj(stored('lw.thDone', {}));
      return arr(obj(cat.paths)['start-here']).filter(l => done['start-here/' + l] === true).length;
    }
    case 'theo-path-first':
    case 'theo-paths-three': {
      const done = obj(stored('lw.thDone', {}));
      return arr(ach.pathIds).filter(pid => {
        if (pid === 'start-here') return false;
        const steps = arr(obj(cat.paths)[pid]);
        return steps.length > 0 && steps.every(l => done[pid + '/' + l] === true);
      }).length;
    }
    case 'theo-walkthrough-note': return new Set(e.walkthroughs).size;
    case 'theo-words-both-languages': {
      const langs = Object.values(e.words);
      const n = langs.length;
      return langs.includes('Hebrew') && langs.includes('Greek') ? n : Math.min(n, 2);
    }
    case 'theo-book-introduction': return e.intros.some(b => doneBooks.has(b)) ? 1 : 0;
    case 'theo-quotation-both-sides':
      return Object.values(e.quotations).filter(v => arr(v).includes('ot') && arr(v).includes('nt')).length;
    case 'theo-crossref-return': return e.xrefReturned ? 1 : 0;
    case 'teach-gathered-reader': {
      syncReader(st);
      return Math.max(0, ...Object.values(e.reader).map(v => new Set(arr(v).map(normPassage)).size));
    }
    case 'teach-note-application':
      return studies().filter(s => textItems(s).length &&
        ['teaching-note', 'application'].every(k => arr(s.items).some(it => it && it.kind === k && String(it.text || '').trim()))).length;
    case 'teach-series-three': return seriesCount(studies());
    case 'teach-both-testaments':
      return studies().filter(s => refTestaments(textItems(s).map(it => it.ref), books) === 2).length;
    case 'teach-ready-check': return e.ready ? 1 : 0;
    case 'teach-fillin-handout': return e.fillInExports || 0;
    case 'teach-slides-whole': return e.slides ? 1 : 0;
    case 'teach-handoff': return e.handoffs || 0;
    default: return 0;
  }
}

export function backfillExpansion(st, DATA) {
  const e = expansion(st);
  if (e.backfilled) return false;
  clearExpansionCache();
  const cat = (DATA && DATA.expansionCatalog) || {};
  if (!Array.isArray(st.journeysCompleted)) st.journeysCompleted = [];
  if (!Array.isArray(st.plansCompleted)) st.plansCompleted = [];
  const js = obj(obj(stored('lw.journeys', {})).j);
  for (const [id, p] of Object.entries(js)) {
    if (p && p.sealed && arr(cat.journeys).includes(id)) add(st.journeysCompleted, id);
  }
  const prog = obj(stored('lw.plans.prog', {}));
  for (const [id, days] of Object.entries(obj(cat.plans))) {
    const done = new Set(arr(prog[id]).map(Number));
    if (days.length && days.every(n => done.has(Number(n)))) add(st.plansCompleted, id);
  }
  const notes = obj(stored('lw.notes', {}));
  for (const [k, v] of Object.entries(notes)) {
    const has = Array.isArray(v) ? v.some(x => String(x || '').trim()) : nonempty(v) && String(v).trim();
    const p = parseRef(k);
    if (has && p) add(e.notes, p.b + '.' + p.c);
  }
  // Plans, theology paths and saved studies are evaluated from their existing local data.
  e.backfilled = true;
  return true;
}

/* ---------- Chapter completion ---------- */
let visit = null;
let tracking = null;

function visibleEl(el) {
  if (!el || el.hidden || !el.isConnected) return false;
  const cs = getComputedStyle(el);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) !== 0;
}

function rectVisible(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

export function readerBegin(book, chapter) {
  const key = book + '.' + chapter;
  if (tracking) { tracking.cleanup(); tracking = null; }
  if (!visit || visit.key !== key) visit = { key, book, chapter, done: false, interacted: false };
  return visit;
}

export function readerLeave() {
  if (tracking) { tracking.cleanup(); tracking = null; }
  visit = null;
}

export function readerRendered(book, chapter, complete) {
  const key = book + '.' + chapter;
  if (!visit || visit.key !== key) readerBegin(book, chapter);
  if (tracking) { tracking.cleanup(); tracking = null; }
  const v = visit;
  if (v.done) return;
  const reader = document.querySelector('#view .reader');
  const verses = reader && reader.querySelector('.verses');
  if (!verses) return;
  const list = [...verses.querySelectorAll('.v[data-v]')];
  if (!list.length) return;
  const marker = verses.querySelector('.ach-chapter-end');
  if (!marker) return;

  let timer = 0, since = 0, stopped = false;
  const last = list[list.length - 1];
  const first = list[0];

  const bounds = () => {
    const vv = window.visualViewport;
    let top = vv ? vv.offsetTop : 0;
    let bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    const bars = document.querySelectorAll('.reader .rbar, #bnav, #lt-return, .tbar, #tselbar, #lt-bar, #bnav *, .ach-toast:not(.out)');
    for (const bar of bars) {
      if (bar.parentElement && bar.parentElement.id === 'bnav') continue;
      if (!visibleEl(bar) || !rectVisible(bar)) continue;
      const r = bar.getBoundingClientRect();
      const cs = getComputedStyle(bar);
      const fixed = cs.position === 'fixed' || cs.position === 'sticky';
      if (!fixed && bar.id !== 'lt-return') continue;
      // Temporary unlock notifications should not prevent a chapter from counting.
      if (bar.classList.contains('ach-toast')) continue;
      if (r.bottom <= top || r.top >= bottom) continue;
      if (r.top <= top + 80 && r.bottom < window.innerHeight / 2) top = Math.max(top, r.bottom);
      else if (r.bottom >= bottom - 100 && r.top > window.innerHeight / 2) bottom = Math.min(bottom, r.top);
    }
    return { top, bottom };
  };

  const covered = () => {
    for (const sel of ['#sheet', '#modal', '#lwfeel', '#ach-modal', '#thpop', '#vprev', '.dk2-slides', 'dialog[open]']) {
      for (const el of document.querySelectorAll(sel)) {
        if (visibleEl(el) && rectVisible(el) && getComputedStyle(el).pointerEvents !== 'none') return true;
      }
    }
    return document.body.classList.contains('playing');
  };

  const check = () => {
    if (stopped) return;
    if (!marker.isConnected) return;
    const hp = (location.hash || '').split('/');
    if (hp[0] === '#') {
      if (hp[1] !== 'read') return leave();
      if (hp[2]) {
        let b = hp[2];
        try { b = decodeURIComponent(b); } catch (e) {}
        if (hp[3] && (b + '.' + Number(hp[3])) !== key) {
          // Aliases are resolved by the Reader; only stop if the current route names another chapter.
          if (b !== book) return leave();
        }
      }
    }
    if (document.visibilityState !== 'visible' || document.hidden) { since = 0; return; }
    const { top, bottom } = bounds();
    const end = marker.getBoundingClientRect();
    const lr = last.getBoundingClientRect();
    const fr = first.getBoundingClientRect();
    const y = lr.bottom;
    const endVisible = y >= top && y <= bottom + 0.5 &&
      lr.right > 0 && lr.left < window.innerWidth;
    const fits = fr.top >= top - 0.5 && fr.top <= bottom && lr.bottom <= bottom + 0.5;
    if (!endVisible || covered()) { since = 0; return; }
    if (!v.interacted && !fits) { since = 0; return; }
    const now = performance.now();
    if (!since) { since = now; return; }
    if (now - since >= 1000) {
      v.done = true;
      cleanup();
      complete(book, chapter);
    }
  };

  const interact = e => {
    if (!e.isTrusted) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('#ach-toast-root,#bnav,#sheet,#modal,#lwfeel,#ach-modal')) return;
    if (e.type === 'keydown' && !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Enter'].includes(e.key)) return;
    v.interacted = true;
  };
  const visibility = () => { since = 0; };
  const nav = () => {
    const h = location.hash || '';
    const m = /^#\/read\/([^/?#]+)(?:\/(\d+))?/.exec(h);
    if (!m) return leave();
    let b = m[1];
    try { b = decodeURIComponent(b); } catch (e) {}
    if (b !== book || Number(m[2] || 1) !== Number(chapter)) leave();
  };

  function leave() {
    cleanup();
    if (visit === v) visit = null;
  }
  function cleanup() {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    for (const type of ['wheel','touchstart','touchmove','pointerdown','keydown','click']) document.removeEventListener(type, interact, true);
    document.removeEventListener('visibilitychange', visibility);
    removeEventListener('hashchange', nav);
    if (tracking && tracking.cleanup === cleanup) tracking = null;
  }

  for (const type of ['wheel','touchstart','touchmove','pointerdown','keydown','click']) document.addEventListener(type, interact, { capture: true, passive: true });
  document.addEventListener('visibilitychange', visibility);
  addEventListener('hashchange', nav);
  timer = setInterval(check, 100);
  tracking = { cleanup };
}
