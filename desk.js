import { renderDesk2, migrateDeskState } from './desk2.js?v=0.1.133-172f7a24';
import { initDeskToggle, deskChangeSource } from './desk-toggle.js?v=0.1.133-172f7a24';
import { emitStudy, identifyPassage } from './desk-common.js?v=0.1.133-172f7a24';
import { findChainsForVerse, loadRichBookIntros, getOutlineForChapter, findParallelsForVerse, openCompareSheet, rangeHref, rangeLabel, rangeContains, findQuotationsForVerse, loadKjvPreview, openQuotationCompare } from './wave2.js?v=0.1.133-172f7a24';
/* Wave 1 Theology UI: Reader Binder (Passage Study tabs), Word Lab, Strong\'s verse search, Study Desk (lw_study_desk). */
let C = null;
const DESK_KEY = 'lw_study_desk';
const NAVE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWYZ'.split('');
const OCC_CACHE = {};
let REV_XREF = null;
let WS_MAP = null;
let BI_MAP = null;
let NAVE_LOADED = null;
const NAVE_BY_REF = new Map();

export function initDesk(ctx) {
  C = ctx;
  const beginToggle = () => initDeskToggle(C, { getState: deskState, saveState: saveDesk });
  if (document.body) beginToggle(); else document.addEventListener('DOMContentLoaded', beginToggle, { once: true });
  import('./desk-teach.js?v=0.1.133-172f7a24').then(m => m.initTeachDesk(C, { getState: deskState, saveState: saveDesk }))
    .catch(e => console.error('Study Desk tools could not load', e));
}

const esc = s => C.esc(s);

function loadOcc(L) {
  L = String(L || '').toUpperCase();
  if (L !== 'H' && L !== 'G') return Promise.resolve({});
  if (OCC_CACHE[L]) return OCC_CACHE[L];
  OCC_CACHE[L] = C.j('data/strongs/occ-' + L + '.json')
    .then(d => (d && d.entries) || {})
    .catch(() => ({}));
  return OCC_CACHE[L];
}

function loadRevXref() {
  if (REV_XREF) return REV_XREF;
  REV_XREF = C.j('data/xref/reverse.json').catch(() => ({}));
  return REV_XREF;
}

function loadWordStudies() {
  if (WS_MAP) return WS_MAP;
  WS_MAP = C.j('data/theology/word-study.json')
    .then(d => {
      const m = new Map();
      for (const w of (d && d.words) || []) {
        if (w.strongs) m.set(String(w.strongs).toUpperCase(), w);
      }
      return m;
    })
    .catch(() => new Map());
  return WS_MAP;
}

let WALK_CACHE = null;
function loadWalkthroughs() {
  if (WALK_CACHE) return WALK_CACHE;
  WALK_CACHE = C.j('data/theology/walkthroughs.json')
    .then(d => (d && Array.isArray(d.walkthroughs) ? d.walkthroughs : []).map(w => {
      let b = w.book_id || '', c = +w.chapter || 0, vs = +w.verse_start || 0, ve = +w.verse_end || 0;
      if ((!b || !c) && w.passage) {
        const parts = String(w.passage).split('-');
        const a = parts[0].split('.');
        b = a[0] || ''; c = +a[1] || 0; vs = +a[2] || 1;
        ve = parts[1] ? (+parts[1].split('.').pop() || vs) : vs;
      }
      return {
        id: w.id,
        title: w.title,
        summary: w.summary || '',
        passage: w.passage || '',
        b, c, vs, ve,
        isV2: Array.isArray(w.verses) && w.verses.length > 0
      };
    }))
    .catch(() => []);
  return WALK_CACHE;
}
async function findWalkthroughsForVerse(b, c, v) {
  const list = await loadWalkthroughs();
  return list.filter(w => w.b === b && w.c === c && v >= w.vs && v <= w.ve);
}
function loadBookIntros() {
  if (BI_MAP) return BI_MAP;
  BI_MAP = C.j('data/theology/book-intros.json')
    .then(d => {
      const m = new Map();
      for (const b of (d && d.books) || []) {
        if (b.id) m.set(b.id, b);
      }
      return m;
    })
    .catch(() => new Map());
  return BI_MAP;
}

async function loadNaveForVerse(key) {
  if (NAVE_BY_REF.has(key)) return NAVE_BY_REF.get(key);
  if (!NAVE_LOADED) {
    NAVE_LOADED = Promise.all(
      NAVE_LETTERS.map(L => C.memo('nave' + L, () => C.j('data/nave/' + L + '.json')).catch(() => ({})))
    );
  }
  const dicts = await NAVE_LOADED;
  const needle = '[[' + key + '|';
  const hits = [];
  for (const d of dicts) {
    for (const [topic, arr] of Object.entries(d)) {
      if (Array.isArray(arr) && arr.some(line => typeof line === 'string' && line.includes(needle))) {
        hits.push(topic);
      }
    }
  }
  NAVE_BY_REF.set(key, hits);
  return hits;
}

async function loadStrongEntry(code) {
  const L = code[0].toUpperCase();
  const n = parseInt(code.slice(1), 10);
  if (!n || (L !== 'H' && L !== 'G')) return null;
  try {
    const d = await C.memo('sd' + L + Math.floor(n / 500), () => C.j('data/strongs/' + L + '/' + Math.floor(n / 500) + '.json'));
    return d[n] || d[String(n)] || null;
  } catch (e) {
    return null;
  }
}

/* ==================== Study Desk (lw_study_desk) ==================== */

function defaultDesk() {
  return {
    activeId: 'default',
    studies: [{ id: 'default', name: 'Current Study', updated: Date.now(), items: [] }]
  };
}

export function deskState() {
  try {
    const raw = C.Store.get(DESK_KEY);
    if (!raw) return migrateDeskState(defaultDesk());
    const d = JSON.parse(raw);
    return migrateDeskState(d);
  } catch (e) {
    return migrateDeskState(defaultDesk());
  }
}

function saveDesk(d) {
  const before = C.Store.get(DESK_KEY);
  const after = JSON.stringify(d);
  C.Store.set(DESK_KEY, after);
  if (before !== after && C.Store.get(DESK_KEY) === after) {
    window.lw?.ach?.emit('study:content-saved', { studyId: d.activeId || null });
  }
  updateReaderDeskBadge();
  document.dispatchEvent(new CustomEvent('desk:change', {
    bubbles: true, composed: true,
    detail: { activeId: d.activeId, source: deskChangeSource() }
  }));
}

export function activeStudy() {
  const d = deskState();
  return d.studies.find(s => s.id === d.activeId) || d.studies[0];
}

export function deskCount() {
  return activeStudy().items.length;
}

function itemSig(it) {
  if (['person', 'place', 'topic'].includes(it.kind)) return it.kind + ':' + (it.sourceId || it.id);
  if (it.kind === 'verse') return 'v:' + it.ref;
  if (it.kind === 'word') return 'w:' + String(it.code || '').toUpperCase();
  if (it.kind === 'xref') return 'x:' + it.ref + ':' + (it.fromRef || '');
  return '';
}

export function hasDeskItem(kind, sigVal) {
  const s = activeStudy();
  return s.items.some(it => itemSig(it) === sigVal);
}

export function addToDesk(item) {
  const d = deskState();
  const s = d.studies.find(x => x.id === d.activeId) || d.studies[0];
  const sig = itemSig(item);
  if (sig && s.items.some(it => itemSig(it) === sig)) {
    return { added: false, studyName: s.name };
  }
  const entry = Object.assign({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), added: Date.now() }, item);
  s.items.push(entry);
  s.updated = Date.now();
  saveDesk(d);
  if ((entry.kind === 'verse' || entry.kind === 'xref') && (!entry.translation || !String(entry.text || '').trim())) {
    identifyPassage(C, entry).then(change => {
      if (!change) return;
      const cur = deskState();
      const target = cur.studies.find(x => x.id === s.id)?.items.find(x => x.id === entry.id);
      if (target && target.ref === entry.ref && target.text === entry.text) {
        Object.assign(target, change);
        saveDesk(cur);
      }
    }).catch(() => {});
  }
  emitStudy('study:created', { id: s.id });
  return { added: true, studyName: s.name, studyId: s.id };
}

export function updateReaderDeskBadge() {
  const el = document.querySelector('.rltog.dk .dkcnt');
  if (!el) return;
  const n = deskCount();
  el.textContent = n ? String(n) : '';
  el.hidden = !n;
}

function formatDeskExport(study, fmt) {
  const lines = [];
  const dt = new Date(study.updated || Date.now()).toLocaleDateString();
  if (fmt === 'md') {
    lines.push('# ' + study.name);
    lines.push('_Living Word Study Desk · ' + dt + '_');
    lines.push('');
    for (const it of study.items) {
      if (it.kind === 'verse') {
        lines.push('### ' + it.label);
        if (it.text) lines.push('> ' + it.text);
        lines.push('');
      } else if (it.kind === 'word') {
        lines.push('### ' + it.code + (it.lemma ? ' · ' + it.lemma : '') + (it.translit ? ' (' + it.translit + ')' : ''));
        if (it.gloss) lines.push(it.gloss);
        if (it.refLabel) lines.push('_From ' + it.refLabel + '_');
        lines.push('');
      } else if (it.kind === 'xref') {
        lines.push('- **Cross-ref:** ' + it.label + (it.fromLabel ? ' (from ' + it.fromLabel + ')' : '') + (it.text ? ' — ' + it.text : ''));
      } else if (['person', 'place', 'topic'].includes(it.kind)) {
        lines.push('### ' + it.kind[0].toUpperCase() + it.kind.slice(1) + ': ' + it.label);
        if (it.text) lines.push(it.text);
        lines.push('');
      } else if (it.kind === 'note') {
        lines.push('### Study Note');
        lines.push(it.text || '');
        lines.push('');
      }
    }
  } else {
    lines.push(study.name.toUpperCase());
    lines.push('Living Word Study Desk · ' + dt);
    lines.push('');
    for (const it of study.items) {
      if (it.kind === 'verse') {
        lines.push('[Verse] ' + it.label);
        if (it.text) lines.push(it.text);
        lines.push('');
      } else if (it.kind === 'word') {
        lines.push('[Word] ' + it.code + (it.lemma ? ' ' + it.lemma : '') + (it.translit ? ' (' + it.translit + ')' : ''));
        if (it.gloss) lines.push(it.gloss);
        lines.push('');
      } else if (it.kind === 'xref') {
        lines.push('[Cross-ref] ' + it.label + (it.fromLabel ? ' (from ' + it.fromLabel + ')' : '') + (it.text ? ' — ' + it.text : ''));
        lines.push('');
      } else if (['person', 'place', 'topic'].includes(it.kind)) {
        lines.push('[' + it.kind[0].toUpperCase() + it.kind.slice(1) + '] ' + it.label + (it.text ? ' — ' + it.text : ''));
      } else if (it.kind === 'note') {
        lines.push('[Note] ' + (it.text || ''));
        lines.push('');
      }
    }
  }
  return lines.join('\n').trim() + '\n';
}

function copyText(text, okMsg) {
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      C.toast(okMsg || 'Copied');
    } catch (e) {
      C.toast('Copy not allowed here');
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => C.toast(okMsg || 'Copied'), fallback);
  } else {
    fallback();
  }
}

function downloadFile(text, name, mime, study) {
  const u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
  emitStudy('study:exported', { format: 'text', studyId: study ? study.id : null, template: null, hasFillIn: false, output: 'handout', answerOnly: false, skipped: false, completed: true });
  C.toast('Exported ' + name);
}

let deskDraft = null, deskSearchRestore = null;

export function deskRoute() {
  return renderDesk2(C, { getState: deskState, saveState: saveDesk });
  const d = deskState();
  const s = d.studies.find(x => x.id === d.activeId) || d.studies[0];
  const lastRead = C.Store.get('lw.last') || 'Gen/1';
  const kindLabel = { verse: 'Verse', word: 'Word', xref: 'Cross-ref', note: 'Note', person: 'Person', place: 'Place', topic: 'Topic' };

  const itemsHtml = s.items.length
    ? s.items.map((it, idx) => {
        let body = '';
        if (it.kind === 'verse') {
          const [b, c, v] = String(it.ref || '').split('.');
          body = '<a class="dklink" data-tgo="1" href="#/read/' + esc(b) + '/' + esc(c) + '/' + esc(v) + '"><b>' + esc(it.label || it.ref) + '</b><span>' + esc(it.text || '') + '</span></a>';
        } else if (it.kind === 'word') {
          body = '<button type="button" class="dklink dkword" data-dk-word="' + esc(it.code) + '"><b>' + esc(it.code) + (it.lemma ? ' · <span lang="' + (it.code[0] === 'H' ? 'he' : 'el') + '">' + esc(it.lemma) + '</span>' : '') + (it.translit ? ' <i>' + esc(it.translit) + '</i>' : '') + '</b><span>' + esc(it.gloss || '') + '</span></button>';
        } else if (it.kind === 'xref') {
          const [b, c, v] = String(it.ref || '').split('.');
          body = '<a class="dklink" data-tgo="1" href="#/read/' + esc(b) + '/' + esc(c) + '/' + esc(v) + '"><b>' + esc(it.label || it.ref) + (it.fromLabel ? ' <small class="dim">from ' + esc(it.fromLabel) + '</small>' : '') + '</b><span>' + esc(it.text || '') + '</span></a>';
        } else if (['person', 'place', 'topic'].includes(it.kind)) {
          const href = String(it.href || '').startsWith('#/') ? it.href : '#/search';
          body = '<a class="dklink" href="' + esc(href) + '"><b>' + esc(it.label || '') + '</b><span>' + esc(it.text || '') + '</span></a>';
        } else {
          body = '<div class="dklink"><b>Study note</b><span class="dknote-t">' + esc(it.text || '') + '</span></div>';
        }
        return '<article class="dkitem" data-idx="' + idx + '">'
          + '<div class="dkitem-top"><span class="dkbadge dk-' + esc(it.kind) + '">' + esc(kindLabel[it.kind] || 'Item') + '</span>'
          + '<span class="dkacts">'
          + '<button type="button" class="dkmv" data-dk="up" data-idx="' + idx + '" aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>↑</button>'
          + '<button type="button" class="dkmv" data-dk="dn" data-idx="' + idx + '" aria-label="Move down"' + (idx === s.items.length - 1 ? ' disabled' : '') + '>↓</button>'
          + '<button type="button" class="dkmv dkrm" data-dk="rm" data-idx="' + idx + '" aria-label="Remove item">×</button>'
          + '</span></div>'
          + body + '</article>';
      }).join('')
    : '<p class="dim dkempty">No items in this study yet. Tap any verse in the Reader, any Strong\'s word, or any cross-reference and tap <b>Add to Study Desk</b>.</p>';

  C.view.innerHTML = '<section class="page pset dkpage">'
    + '<a class="xclose" href="#/read/' + esc(lastRead) + '" aria-label="Close">' + C.I.x + '</a>'
    + C.top()
    + '<p class="eyebrow">Theology Study Binder</p>'
    + '<h1 class="display sm">Study Desk</h1>'
    + '<div class="dkbar">'
    + '<label class="sr-only" for="dksel">Active study</label>'
    + '<select id="dksel" class="dksel" aria-label="Select study">'
    + d.studies.map(st => '<option value="' + esc(st.id) + '"' + (st.id === s.id ? ' selected' : '') + '>' + esc(st.name) + ' (' + st.items.length + ')</option>').join('')
    + '</select>'
    + '<button type="button" class="btn sm" data-dk="new-open">+ New</button>'
    + '<button type="button" class="btn sm" data-dk="ren-open">Rename</button>'
    + (d.studies.length > 1 ? '<button type="button" class="btn sm" data-dk="del-study">Delete</button>' : '')
    + '</div>'
    + '<div id="dkform" class="dkform" hidden>'
    + '<input id="dkname" type="text" maxlength="60" placeholder="Study name" aria-label="Study name">'
    + '<button type="button" class="btn gold sm" data-dk="form-save">Save</button>'
    + '<button type="button" class="btn sm" data-dk="form-cancel">Cancel</button>'
    + '</div>'
    + '<div class="dksearch"><label class="sr-only" for="dksearch">Search and add to this study</label>'
    + '<input id="dksearch" type="search" autocomplete="off" enterkeyhint="search" placeholder="Search and add to this study">'
    + '<div id="dksearch-results" class="dksearch-results" aria-live="polite" hidden></div></div>'
    + '<div class="dkadd dknoteadd">'
    + '<textarea id="dknote" rows="2" aria-label="Personal study note" placeholder="Add a personal study note to “' + esc(s.name) + '”…"></textarea>'
    + '<div class="row l"><button type="button" class="btn gold sm" data-dk="add-note">Add note</button></div>'
    + '</div>'
    + '<h2 class="h2">Collected items (' + s.items.length + ')</h2>'
    + '<div class="dklist">' + itemsHtml + '</div>'
    + (s.items.length ? '<div class="dkexp">'
      + '<button type="button" class="btn sm" data-dk="copy-md">Copy formatted</button>'
      + '<button type="button" class="btn sm" data-dk="copy-txt">Copy Text</button>'
      + '<button type="button" class="btn sm" data-dk="exp-md">Export .md</button>'
      + '<button type="button" class="btn sm" data-dk="exp-txt">Export .txt</button>'
      + '</div>' : '')
    + '</section>';

  document.title = 'Study Desk · Living Word';
  scrollTo(0, 0);

  const sec = C.view.querySelector('.dkpage');
  const noteBox = sec.querySelector('#dknote');
  const growNote = () => { noteBox.style.height = 'auto'; noteBox.style.height = Math.min(240, Math.max(64, noteBox.scrollHeight + 2)) + 'px'; };
  noteBox.addEventListener('input', growNote);
  if (deskDraft && deskDraft.id === s.id) { noteBox.value = deskDraft.text; deskDraft = null; }
  growNote();

  const searchInp = sec.querySelector('#dksearch');
  const searchOut = sec.querySelector('#dksearch-results');
  let searchTimer = 0, searchSeq = 0, searchResults = [];
  async function runDeskSearch() {
    clearTimeout(searchTimer);
    const q = searchInp.value.trim(), n = ++searchSeq;
    if (!q) { searchOut.hidden = true; searchOut.innerHTML = ''; searchResults = []; return; }
    searchOut.hidden = false;
    searchOut.innerHTML = '<p class="dim tiny">Searching…</p>';
    try {
      const found = await C.universalSearch(q);
      if (n !== searchSeq || !sec.isConnected) return;
      searchResults = found;
      searchOut.innerHTML = found.length ? found.map((it, i) => {
        const added = hasDeskItem(it.kind, itemSig(it));
        return '<div class="dksearch-row"><div><span class="dkbadge dk-' + esc(it.kind) + '">' + esc(kindLabel[it.kind]) + '</span><b>' + esc(it.label) + '</b>'
          + (it.text ? '<small>' + esc(it.text.length > 150 ? it.text.slice(0,149) + '…' : it.text) + '</small>' : '')
          + '</div><button type="button" class="dkplus dk-toggle-compact" data-dkplus="' + i + '" data-desk-ref="' + esc((it.kind === 'verse' || it.kind === 'xref' ? it.ref : it.kind === 'word' ? 'word:' + it.code : it.kind + ':' + (it.sourceId || it.id))) + '" data-desk-label="' + esc(it.kind === 'verse' || it.kind === 'xref' ? '' : (it.label || '')) + '" data-desk-text="' + esc(it.kind === 'verse' || it.kind === 'xref' ? '' : (it.text || '')) + '" data-desk-href="' + esc(it.href || '') + '" aria-label="' + esc(it.label) + '">' + (added ? '✓' : '+') + '</button></div>';
      }).join('') : '<p class="dim tiny">No verses, people, places, or topics found.</p>';
    } catch (e) {
      console.error(e);
      if (n === searchSeq && sec.isConnected) searchOut.innerHTML = '<p class="dim tiny">Search could not finish. Try again.</p>';
    }
  }
  if (deskSearchRestore && deskSearchRestore.id === s.id) {
    const restore = deskSearchRestore; deskSearchRestore = null;
    searchInp.value = restore.q;
    runDeskSearch();
    scrollTo(0, restore.y);
  }
  searchInp.addEventListener('input', () => {
    clearTimeout(searchTimer); ++searchSeq;
    searchResults = [];
    searchOut.hidden = false;
    searchOut.innerHTML = '<p class="dim tiny">Searching…</p>';
    if (!searchInp.value.trim()) { searchOut.hidden = true; searchOut.innerHTML = ''; searchResults = []; return; }
    searchTimer = setTimeout(runDeskSearch, 220);
  });
  searchInp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); runDeskSearch(); }
    else if (e.key === 'Escape' && searchInp.value) { e.preventDefault(); e.stopPropagation(); searchInp.value = ''; runDeskSearch(); }
  });
  searchInp.addEventListener('lwsuggest-add', async e => {
    const it = e.detail;
    const queue = hasDeskItem(it.kind, itemSig(it));
    if (!queue) addToDesk(it);
    C.toast('Added to ' + activeStudy().name);
    deskDraft = { id: activeStudy().id, text: noteBox.value };
    deskSearchRestore = { id: activeStudy().id, q: searchInp.value, y: scrollY };
    deskRoute();
  });
  searchOut.addEventListener('click', e => {
    const b = e.target.closest('[data-dkplus]'); if (!b) return;
    const it = searchResults[+b.dataset.dkplus]; if (!it) return;
    if (!hasDeskItem(it.kind, itemSig(it))) {
      const copy = { ...it };
      if (['person', 'place', 'topic'].includes(copy.kind)) { copy.sourceId = copy.id; delete copy.id; }
      addToDesk(copy);
    }
    C.toast('Added to ' + activeStudy().name);
    deskDraft = { id: activeStudy().id, text: noteBox.value };
    deskSearchRestore = { id: activeStudy().id, q: searchInp.value, y: scrollY };
    deskRoute();
  });

  const sel = sec.querySelector('#dksel');
  const form = sec.querySelector('#dkform');
  const nameInp = sec.querySelector('#dkname');
  let formMode = '';

  sel.addEventListener('change', () => {
    const st = deskState();
    st.activeId = sel.value;
    saveDesk(st);
    deskRoute();
  });

  sec.addEventListener('click', e => {
    const wbtn = e.target.closest('[data-dk-word]');
    if (wbtn) {
      openWordLab(wbtn.dataset.dkWord, '');
      return;
    }
    const b = e.target.closest('[data-dk]');
    if (!b) return;
    const act = b.dataset.dk;
    if (act === 'new-open') {
      formMode = 'new';
      nameInp.value = '';
      nameInp.placeholder = 'New study name (e.g. Romans 8)';
      form.hidden = false;
      nameInp.focus();
      return;
    }
    if (act === 'ren-open') {
      formMode = 'rename';
      nameInp.value = activeStudy().name;
      nameInp.placeholder = 'Rename study';
      form.hidden = false;
      nameInp.focus();
      return;
    }
    if (act === 'form-cancel') {
      form.hidden = true;
      formMode = '';
      return;
    }
    if (act === 'form-save') {
      const nm = nameInp.value.trim();
      if (!nm) { C.toast('Enter a study name'); return; }
      const st = deskState();
      if (formMode === 'new') {
        const id = 's' + Date.now().toString(36);
        st.studies.push({ id, name: nm, updated: Date.now(), items: [] });
        window.lw?.ach?.emit('study:created', { id });
        st.activeId = id;
        saveDesk(st);
        C.toast('Created “' + nm + '”');
      } else if (formMode === 'rename') {
        const curS = st.studies.find(x => x.id === st.activeId);
        if (curS) curS.name = nm;
        saveDesk(st);
        C.toast('Renamed to “' + nm + '”');
      }
      deskRoute();
      return;
    }
    if (act === 'del-study') {
      const st = deskState();
      if (st.studies.length <= 1) return;
      const curS = st.studies.find(x => x.id === st.activeId);
      st.studies = st.studies.filter(x => x.id !== st.activeId);
      st.activeId = st.studies[0].id;
      saveDesk(st);
      C.toast('Deleted “' + (curS ? curS.name : 'study') + '”');
      deskRoute();
      return;
    }
    if (act === 'add-note') {
      const ta = sec.querySelector('#dknote');
      const txt = ta.value.trim();
      if (!txt) { C.toast('Write a note first'); return; }
      addToDesk({ kind: 'note', text: txt });
      C.toast('Note added to Study Desk');
      deskRoute();
      return;
    }
    if (act === 'up' || act === 'dn' || act === 'rm') {
      const idx = parseInt(b.dataset.idx, 10);
      const st = deskState();
      const curS = st.studies.find(x => x.id === st.activeId);
      if (!curS || isNaN(idx) || idx < 0 || idx >= curS.items.length) return;
      if (act === 'rm') {
        curS.items.splice(idx, 1);
        C.toast('Item removed');
      } else if (act === 'up' && idx > 0) {
        const tmp = curS.items[idx - 1];
        curS.items[idx - 1] = curS.items[idx];
        curS.items[idx] = tmp;
      } else if (act === 'dn' && idx < curS.items.length - 1) {
        const tmp = curS.items[idx + 1];
        curS.items[idx + 1] = curS.items[idx];
        curS.items[idx] = tmp;
      }
      curS.updated = Date.now();
      saveDesk(st);
      deskRoute();
      return;
    }
    if (act === 'copy-md') { copyText(formatDeskExport(activeStudy(), 'md'), 'Copied formatted study'); return; }
    if (act === 'copy-txt') { copyText(formatDeskExport(activeStudy(), 'txt'), 'Copied plain-text study sheet'); return; }
    if (act === 'exp-md') {
      const curS = activeStudy();
      const slug = curS.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'study';
      downloadFile(formatDeskExport(curS, 'md'), 'living-word-' + slug + '.md', 'text/markdown', curS);
      return;
    }
    if (act === 'exp-txt') {
      const curS = activeStudy();
      const slug = curS.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'study';
      downloadFile(formatDeskExport(curS, 'txt'), 'living-word-' + slug + '.txt', 'text/plain', curS);
      return;
    }
  });
}

/* ==================== Word Lab (upgraded Strong\'s sheet) ==================== */

export async function openWordLab(code, word, opts) {
  code = String(code || '').trim().toUpperCase();
  const L = code[0];
  const n = parseInt(code.slice(1), 10);
  if (!n || (L !== 'H' && L !== 'G')) return;

  const [entry, occMap, wsMap] = await Promise.all([
    loadStrongEntry(code),
    loadOcc(L),
    loadWordStudies()
  ]);
  const occ = occMap[code] || null;
  const deep = wsMap.get(code) || null;
  const sa = C.standaloneOn();
  const inDesk = !sa && hasDeskItem('word', 'w:' + code);

  let html = '';
  if (opts && opts.fromVerse) {
    const fv = opts.fromVerse;
    html += '<button type="button" class="psback" data-wl-back="' + esc(fv.b + '.' + fv.c + '.' + fv.v) + '">← Back to ' + esc(C.refLabel(fv.b, fv.c, fv.v)) + '</button>';
  }
  html += '<p class="eyebrow">Strong\'s ' + (L === 'H' ? 'Hebrew' : 'Greek') + ' ' + n + (occ ? ' · ' + occ.count.toLocaleString() + ' occurrences' : '') + '</p>';
  if (entry) {
    html += '<h3 class="sh3 sorig">' + (entry[0] ? '<span lang="' + (L === 'H' ? 'he' : 'el') + '">' + esc(entry[0]) + '</span> ' : '') + '<i>' + esc(entry[1] || '') + '</i></h3>';
    if (entry[2]) html += '<p class="dim">Pronounced ' + esc(entry[2]) + '</p>';
    html += '<p class="sdef">' + esc(entry[3] || '') + '</p>';
  } else {
    html += '<p class="dim">No dictionary entry for ' + esc(code) + '.</p>';
  }

  if (deep) {
    html += '<a class="wldeep" href="#/words/' + esc(deep.id) + '"><b>Deep word study: ' + esc(deep.translit) + ' (' + esc(deep.strongs) + ')</b><small>' + esc(deep.english) + ' · Open full study &amp; cautions</small></a>';
  }

  html += '<div class="row l wlacts">';
  html += '<a class="btn gold sm" href="#/search/' + esc(code) + '">Find every verse' + (occ && occ.verses ? ' (' + occ.verses.length.toLocaleString() + ')' : '') + '</a>';
  if (!sa) {
    html += '<button type="button" class="btn sm' + (inDesk ? ' on' : '') + '" data-wl-desk="' + esc(code) + '" data-desk-ref="word:' + esc(String(code).toUpperCase()) + '">' + (inDesk ? 'In Study Desk' : '+ Study Desk') + '</button>';
  }
  html += '</div>';

  if (occ && occ.kjv_renderings && Object.keys(occ.kjv_renderings).length) {
    const topR = Object.entries(occ.kjv_renderings).sort((a, b) => b[1] - a[1]).slice(0, 12);
    html += '<h3 class="sh3">KJV renderings</h3><div class="chips wlrend">'
      + topR.map(([w, cnt]) => '<span class="chip wlpill">' + esc(w) + ' <b>' + cnt + '</b></span>').join('')
      + '</div>';
  }

  if (occ && ((occ.roots && occ.roots.length) || (occ.derived_children && occ.derived_children.length))) {
    if (occ.roots && occ.roots.length) {
      html += '<h3 class="sh3">Root</h3><div class="chips conns">'
        + occ.roots.slice(0, 8).map(rc => '<button type="button" class="chip conn" data-wl-jump="' + esc(rc) + '">' + esc(rc) + '</button>').join('')
        + '</div>';
    }
    if (occ.derived_children && occ.derived_children.length) {
      html += '<h3 class="sh3">Related words</h3><div class="chips conns">'
        + occ.derived_children.slice(0, 12).map(rc => '<button type="button" class="chip conn" data-wl-jump="' + esc(rc) + '">' + esc(rc) + '</button>').join('')
        + '</div>';
    }
  }

  html += '<p class="dim tiny">' + (word ? 'KJV word: “' + esc(word) + '”. ' : '') + 'Strong\'s Exhaustive Concordance (1890), public domain.</p>';

  C.openSheet(html);
  const sbody = C.sheet.querySelector('.sbody');
  if (!sbody) return;
  sbody.addEventListener('click', e => {
    const back = e.target.closest('[data-wl-back]');
    if (back) {
      const [b, c, v] = back.dataset.wlBack.split('.');
      C.openVerse(b, +c, +v, 'words');
      return;
    }
    const jmp = e.target.closest('[data-wl-jump]');
    if (jmp) {
      openWordLab(jmp.dataset.wlJump, '', opts);
      return;
    }
    const dk = e.target.closest('[data-wl-desk]');
    if (dk) {
      const res = addToDesk({
        kind: 'word',
        code,
        lemma: entry ? entry[0] : '',
        translit: entry ? entry[1] : '',
        gloss: entry ? String(entry[3] || '').slice(0, 180) : '',
        refLabel: opts && opts.fromVerse ? C.refLabel(opts.fromVerse.b, opts.fromVerse.c, opts.fromVerse.v) : ''
      });
      dk.textContent = 'In Study Desk';
      dk.classList.add('on');
      C.toast(res.added ? 'Saved to ' + res.studyName : 'Already in ' + res.studyName);
    }
  });
}

/* ==================== Strong\'s Verse Search (#/search/H... & G...) ==================== */

export async function renderStrongsSearch(code, box, infoEl, isCurrent) {
  code = String(code || '').trim().toUpperCase();
  const L = code[0];
  const n = parseInt(code.slice(1), 10);
  const [entry, occMap, wsMap] = await Promise.all([
    loadStrongEntry(code),
    loadOcc(L),
    loadWordStudies()
  ]);
  if (!isCurrent()) return;

  const occ = occMap[code] || null;
  const deep = wsMap.get(code) || null;
  const verses = occ && Array.isArray(occ.verses) ? occ.verses : [];
  const sa = C.standaloneOn();
  const inDesk = !sa && hasDeskItem('word', 'w:' + code);

  if (!entry && !verses.length) {
    infoEl.textContent = 'No Strong\'s entry ' + code + '.';
    box.innerHTML = '';
    return;
  }

  infoEl.textContent = code + ' · ' + (occ ? occ.count.toLocaleString() + ' occurrences in ' + verses.length.toLocaleString() + ' KJV verses' : 'Strong\'s entry');

  const topR = occ && occ.kjv_renderings
    ? Object.entries(occ.kjv_renderings).sort((a, b) => b[1] - a[1]).slice(0, 8)
    : [];

  let hdr = '<div class="sstrong-hdr">'
    + '<p class="eyebrow">Strong\'s ' + (L === 'H' ? 'Hebrew' : 'Greek') + ' ' + n + '</p>'
    + (entry
      ? '<h2 class="sorig">' + (entry[0] ? '<span lang="' + (L === 'H' ? 'he' : 'el') + '">' + esc(entry[0]) + '</span> ' : '') + '<i>' + esc(entry[1] || '') + '</i></h2>'
        + (entry[2] ? '<p class="dim">Pronounced ' + esc(entry[2]) + '</p>' : '')
        + '<p class="sdef">' + esc(entry[3] || '') + '</p>'
      : '')
    + (topR.length ? '<div class="chips wlrend">' + topR.map(([w, cnt]) => '<span class="chip wlpill">' + esc(w) + ' <b>' + cnt + '</b></span>').join('') + '</div>' : '')
    + '<div class="row l">'
    + (deep ? '<a class="btn gold sm" href="#/words/' + esc(deep.id) + '">Deep word study</a>' : '')
    + (!sa ? '<button type="button" class="btn sm' + (inDesk ? ' on' : '') + '" id="ss-desk" data-desk-ref="word:' + esc(code) + '">' + (inDesk ? 'In Study Desk' : '+ Study Desk') + '</button>' : '')
    + '</div></div>';

  box.innerHTML = hdr + '<div class="ssvlist"></div><div class="ssmore"></div>';

  const deskBtn = box.querySelector('#ss-desk');
  if (deskBtn) {
    deskBtn.addEventListener('click', () => {
      const res = addToDesk({
        kind: 'word',
        code,
        lemma: entry ? entry[0] : '',
        translit: entry ? entry[1] : '',
        gloss: entry ? String(entry[3] || '').slice(0, 180) : ''
      });
      deskBtn.textContent = 'In Study Desk';
      deskBtn.classList.add('on');
      C.toast(res.added ? 'Saved to ' + res.studyName : 'Already in ' + res.studyName);
    });
  }

  const listEl = box.querySelector('.ssvlist');
  const moreEl = box.querySelector('.ssmore');
  const PAGE = 30;
  let shown = 0;

  async function renderPage() {
    const slice = verses.slice(shown, shown + PAGE);
    if (!slice.length) {
      if (!shown) listEl.innerHTML = '<p class="dim">No tagged KJV verses found for ' + esc(code) + '.</p>';
      moreEl.innerHTML = '';
      return;
    }
    const booksNeeded = [...new Set(slice.map(r => r.split('.')[0]))];
    const [bks, sns] = await Promise.all([
      Promise.all(booksNeeded.map(b => C.loadBook('kjv', b).then(d => [b, d]).catch(() => [b, null]))),
      Promise.all(booksNeeded.map(b => C.loadSN(b).then(d => [b, d]).catch(() => [b, null])))
    ]);
    if (!isCurrent()) return;
    const bkMap = Object.fromEntries(bks);
    const snMap = Object.fromEntries(sns);

    const frag = slice.map(ref => {
      const [b, cs, vs] = ref.split('.');
      const ci = +cs, vi = +vs;
      const bk = bkMap[b];
      const txt = bk && bk.ch && bk.ch[ci - 1] ? (bk.ch[ci - 1][vi - 1] || '') : '';
      const sn = snMap[b] && snMap[b][ci - 1] ? snMap[b][ci - 1][vi - 1] : null;
      let rendered = esc(txt);
      if (txt && Array.isArray(sn)) {
        const words = txt.split(/\s+/);
        rendered = words.map((w, idx) => sn[idx] === n ? '<mark>' + esc(w) + '</mark>' : esc(w)).join(' ');
      }
      return '<a class="xr" data-tgo="1" href="#/read/' + esc(b) + '/' + ci + '/' + vi + '"><b>' + esc(C.refLabel(b, ci, vi)) + '</b><span>' + rendered + '</span></a>';
    }).join('');

    listEl.insertAdjacentHTML('beforeend', frag);
    shown += slice.length;
    if (shown < verses.length) {
      moreEl.innerHTML = '<button type="button" class="btn sm" id="ss-more-btn">Show more verses (showing ' + shown.toLocaleString() + ' of ' + verses.length.toLocaleString() + ')</button>';
      const mb = moreEl.querySelector('#ss-more-btn');
      if (mb) mb.addEventListener('click', () => { mb.disabled = true; renderPage(); });
    } else {
      moreEl.innerHTML = verses.length > PAGE ? '<p class="dim tiny">Showing all ' + verses.length.toLocaleString() + ' verses.</p>' : '';
    }
  }

  await renderPage();
}

/* ==================== Passage Study Tabs inside openVerse ==================== */

function parseVerseTokenRanges(str) {
  const ranges = [];
  const re = /\[\[[^.\]]+\.\d+\.(\d+)\|([^\]]*)\]\]/g;
  let m;
  while ((m = re.exec(String(str || '')))) {
    const start = +m[1];
    const disp = m[2] || '';
    const rm = /(\d+)\s*[-–—]\s*(\d+)/.exec(disp);
    if (rm) ranges.push([+rm[1], +rm[2]]);
    else ranges.push([start, start]);
  }
  return ranges;
}

function coversVerse(ranges, v) {
  return ranges.some(([a, b]) => v >= a && v <= b);
}

function renderMhccForVerse(rows, b, c, v, refTok) {
  if (!rows || !rows.length) {
    return '<p class="dim">No commentary available for this chapter.</p>';
  }
  const outlines = rows.filter(z => z[0] === 'o');
  const bodies = rows.filter(z => z[0] !== 'o');

  const matchOutIdx = [];
  outlines.forEach((z, idx) => {
    const rng = parseVerseTokenRanges(z[2]);
    if (coversVerse(rng, v)) matchOutIdx.push(idx);
  });

  // Match body sections covering verse v
  let matchedBodies = [];
  const pRows = bodies.filter(z => z[0] === 'p');
  const hasH = bodies.some(z => z[0] === 'h');

  if (!hasH && outlines.length === pRows.length && matchOutIdx.length) {
    matchedBodies = matchOutIdx.map(i => pRows[i]).filter(Boolean);
  } else {
    // Group by headings or Verse(s) tokens
    let curMatch = false;
    for (const z of bodies) {
      const rng = parseVerseTokenRanges(z[1]);
      if (z[0] === 'h' || /^Verses?\s+\[\[/i.test(z[1])) {
        curMatch = rng.length ? coversVerse(rng, v) : false;
      }
      if (curMatch) matchedBodies.push(z);
    }
  }

  let html = '';
  if (outlines.length) {
    const showOut = matchOutIdx.length ? matchOutIdx.map(i => outlines[i]) : outlines;
    html += '<h3 class="sh3">Passage outline</h3><ul class="mho">'
      + showOut.map(z => '<li><span>' + refTok(z[1]) + '</span><small>' + refTok(z[2]) + '</small></li>').join('')
      + '</ul>';
  }

  if (matchedBodies.length) {
    html += '<h3 class="sh3">Matthew Henry\'s Concise</h3>'
      + matchedBodies.map(z => z[0] === 'h' ? '<h4 class="mhsub">' + refTok(z[1]) + '</h4>' : '<p class="lxp">' + refTok(z[1]) + '</p>').join('');
  } else {
    html += '<h3 class="sh3">Matthew Henry\'s Concise (' + esc(C.refLabel(b, c)) + ')</h3>'
      + bodies.slice(0, 4).map(z => z[0] === 'h' ? '<h4 class="mhsub">' + refTok(z[1]) + '</h4>' : '<p class="lxp">' + refTok(z[1]) + '</p>').join('');
  }

  html += '<div class="row l"><a class="btn sm" href="#/library/mhcc/' + esc(b) + '/' + c + '">Read full chapter commentary</a></div>';
  html += '<p class="dim tiny">Matthew Henry\'s Concise Commentary (1706–1721), public domain, via CCEL.</p>';
  return html;
}

const PS_ICO = {
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>',
  mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  desk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/><path d="M18 16v5M15.5 18.5h5"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v12l-4 4H5z"/><path d="M8 9h8M8 13h5"/></svg>'
};
export async function openPassageStudy(b, c, v, initialTab) {
  const key = b + '.' + c + '.' + v;
  const tr = C.trans() === 'side' ? 'kjv' : C.trans();
  const bk = await C.loadBook(tr, b);
  const t = bk.ch[c - 1][v - 1] || '';
  const hl = C.st.get('hl', {})[key];
  const mk = C.st.get('marks', {})[key];
  const NL = C.notesOf(key);
  const sc = C.SCENES().find(s => s.status === 'ready' && C.inScene(s, b, c, v)) || null;
  const inDesk = hasDeskItem('verse', 'v:' + key);
  const activeTab = ['study', 'words', 'commentary', 'context'].includes(initialTab) ? initialTab : 'study';

  const studyHtml = '<p class="vq">' + (C.linkNames ? C.linkNames(t, key) : esc(t)) + '</p>'
    + (sc ? '<div class="row"><a class="btn gold" href="#/scene/' + esc(sc.id) + '" data-vsb="' + esc(sc.id + '|' + b + '|' + c + '|' + v) + '">' + C.I.play + ' Watch ' + esc(sc.title) + '</a></div>' : '')
    + '<div class="psHL"><span class="sh3">Highlight</span><div class="swatches psdots">'
    + ['gold', 'rose', 'sky', 'sage'].map(n => '<button class="sw sw-' + n + (hl === n ? ' on' : '') + '" data-a="hl" data-c="' + n + '" aria-label="Highlight ' + n + '"></button>').join('')
    + '<button class="psclear" data-a="hl" data-c="">Clear</button></div></div>'
    + '<div class="psacts" role="group" aria-label="Verse actions">'
    + '<button type="button" class="psact psshare" data-vshare="' + esc(key) + '" aria-label="Share this verse">' + PS_ICO.share + '<span>Share</span></button>'
    + '<button type="button" class="psact" data-a="mark" aria-pressed="' + !!mk + '">' + PS_ICO.mark + '<span>' + (mk ? 'Bookmarked' : 'Bookmark') + '</span></button>'
    + '<button type="button" class="psact" data-a="copy">' + PS_ICO.copy + '<span>Copy</span></button>'
    + '<button type="button" class="psact' + (inDesk ? ' on' : '') + '" data-ps-desk="verse" data-desk-ref="' + esc(key) + '" data-desk-tr="' + esc(String(tr).toUpperCase()) + '">' + PS_ICO.desk + '<span>' + (inDesk ? 'In Study Desk' : 'Study Desk') + '</span></button>'
    + '<button type="button" class="psact" data-ps-note>' + PS_ICO.note + '<span>Note</span></button>'
    + '</div>'
    + '<h3 class="sh3">Notes' + (NL.length ? ' (' + NL.length + ')' : '') + '</h3>'
    + (NL.length ? '<div class="nlist">' + NL.map((x, i) => '<div class="nitem"><p>' + esc(x) + '</p><button class="btn sm" data-a="delnote" data-i="' + i + '" aria-label="Delete note ' + (i + 1) + '">Delete</button></div>').join('') + '</div>' : '')
    + '<div class="psnote"><textarea id="note" rows="2" placeholder="Add a personal note on this verse…" aria-label="New note"></textarea><button type="button" class="psok" data-a="savenote" aria-label="Save note" title="Save note">&#10003;</button></div>';

  const html = '<p class="eyebrow">' + esc(C.refLabel(b, c, v)) + ' · ' + tr.toUpperCase() + '</p>'
    + '<div class="pstabs" role="tablist" aria-label="Passage Study">'
    + [['study', 'Study'], ['words', 'Words'], ['commentary', 'Commentary'], ['context', 'Context']]
      .map(([id, lbl]) => '<button type="button" class="pstab' + (activeTab === id ? ' on' : '') + '" role="tab" aria-selected="' + (activeTab === id) + '" data-pstab="' + id + '">' + lbl + '</button>').join('')
    + '</div>'
    + '<div class="pstab-panel" data-panel="study"' + (activeTab !== 'study' ? ' hidden' : '') + '>' + studyHtml + '</div>'
    + '<div class="pstab-panel" data-panel="words"' + (activeTab !== 'words' ? ' hidden' : '') + '><p class="dim">Loading Strong\'s words…</p></div>'
    + '<div class="pstab-panel" data-panel="commentary"' + (activeTab !== 'commentary' ? ' hidden' : '') + '><p class="dim">Loading commentary…</p></div>'
    + '<div class="pstab-panel" data-panel="context"' + (activeTab !== 'context' ? ' hidden' : '') + '><p class="dim">Loading context &amp; cross-references…</p></div>';

  C.openSheet(html);
  C.sheet.querySelector('.scard').classList.add('pssheet');
  { const tl = C.sheet.querySelector('.pstabs'); if (tl) tl.style.setProperty('--ti', String(['study', 'words', 'commentary', 'context'].indexOf(activeTab))); }
  if(C.linkPlaces)C.sheet.querySelectorAll('.vq').forEach(q=>C.linkPlaces(q));/* QF-73: place links in Passage Study verse */
  C.sheet.dataset.key = key;
  C.sheet.dataset.text = t;

  const loaded = { study: true, words: false, commentary: false, context: false };

  async function loadWordsTab() {
    if (loaded.words) return;
    loaded.words = true;
    const panel = C.sheet.querySelector('[data-panel="words"]');
    if (!panel || C.sheet.dataset.key !== key) return;
    const B = C.bm(b);
    const L = B && B.testament === 'OT' ? 'H' : 'G';
    const [kjvBk, snBk, wsMap] = await Promise.all([
      C.loadBook('kjv', b).catch(() => null),
      C.loadSN(b).catch(() => null),
      loadWordStudies()
    ]);
    if (C.sheet.dataset.key !== key) return;
    const kjvText = kjvBk && kjvBk.ch && kjvBk.ch[c - 1] ? (kjvBk.ch[c - 1][v - 1] || '') : '';
    const nums = snBk && snBk[c - 1] ? snBk[c - 1][v - 1] : null;
    if (!kjvText || !Array.isArray(nums)) {
      panel.innerHTML = '<p class="dim">Strong\'s word tagging is not available for this verse.</p>';
      return;
    }
    const words = kjvText.split(/\s+/);
    const tagged = [];
    for (let i = 0; i < words.length; i++) {
      const num = nums[i];
      if (num && num > 0) tagged.push({ kjv: words[i], code: L + num, num });
    }
    if (!tagged.length) {
      panel.innerHTML = '<p class="dim">No Strong\'s-tagged words in this verse.</p>';
      return;
    }
    const uniqCodes = [...new Set(tagged.map(x => x.code))];
    const entries = Object.fromEntries(await Promise.all(uniqCodes.map(async cd => [cd, await loadStrongEntry(cd)])));
    if (C.sheet.dataset.key !== key) return;

    const note = tr === 'bsb' ? '<p class="dim tiny">Strong\'s numbers are aligned to the KJV text.</p>' : '';
    panel.innerHTML = note + '<div class="wlist">' + tagged.map(item => {
      const e = entries[item.code];
      const gloss = e && e[3] ? String(e[3]).split(/[:;]/)[0].slice(0, 90) : '';
      const deep = wsMap.get(item.code);
      return '<div class="wcard" role="button" tabindex="0" data-wcode="' + esc(item.code) + '" data-wkjv="' + esc(item.kjv) + '">'
        + '<div class="wcard-top"><b>' + esc(item.kjv.replace(/^[^\w']+|[^\w']+$/g, '') || item.kjv) + '</b>'
        + '<span class="wcode">' + esc(item.code) + '</span>'
        + (deep ? '<a class="wdeep-pill" href="#/words/' + esc(deep.id) + '" data-stop="1">Deep study</a>' : '')
        + '</div>'
        + (e ? '<div class="wcard-orig">' + (e[0] ? '<span lang="' + (L === 'H' ? 'he' : 'el') + '">' + esc(e[0]) + '</span> ' : '') + '<i>' + esc(e[1] || '') + '</i></div>' : '')
        + (gloss ? '<p class="wcard-gloss">' + esc(gloss) + '</p>' : '')
        + '</div>';
    }).join('') + '</div>';
  }

  async function loadCommentaryTab() {
    if (loaded.commentary) return;
    loaded.commentary = true;
    const panel = C.sheet.querySelector('[data-panel="commentary"]');
    if (!panel || C.sheet.dataset.key !== key) return;
    let chRows = null;
    try {
      const d = await C.memo('mh' + b, () => C.j('data/mhcc/' + b + '.json'));
      chRows = d[c] || d[String(c)] || null;
    } catch (e) {}
    if (C.sheet.dataset.key !== key) return;
    panel.innerHTML = renderMhccForVerse(chRows, b, c, v, C.refTok);
  }

  let ctxParallels = [];
  let ctxQuotations = [];
  async function loadContextTab() {
    if (loaded.context) return;
    loaded.context = true;
    const panel = C.sheet.querySelector('[data-panel="context"]');
    if (!panel || C.sheet.dataset.key !== key) return;

    const [xMap, revMap, D, biMap, tpChains, richBi, parList, quotRes, ctxWalks] = await Promise.all([
      C.loadX(b),
      loadRevXref(),
      C.connData(),
      loadBookIntros(),
      findChainsForVerse(b, c, v),
      loadRichBookIntros(),
      findParallelsForVerse(b, c, v),
      findQuotationsForVerse(b, c, v),
      findWalkthroughsForVerse(b, c, v)
    ]);
    if (C.sheet.dataset.key !== key) return;
    ctxParallels = parList || [];
    ctxQuotations = [];

    // Wave 3A: Bidirectional OT-in-NT quotations with exact KJV previews
    const renderQuotSection = async (heading, items, targetField) => {
      if (!items || !items.length) return '';
      const cards = await Promise.all(items.map(async q => {
        const idx = ctxQuotations.length;
        ctxQuotations.push(q);
        const targetRef = q[targetField];
        const lbl = rangeLabel(targetRef);
        const prev = await loadKjvPreview(targetRef, 240);
        const isDirect = q.type === 'direct_quote';
        const badge = '<span class="thtag ' + (isDirect ? 'q-direct' : 'q-allusion') + '">' + (isDirect ? 'Direct quote' : 'Allusion') + '</span>';
        const metaParts = [];
        if (q.speaker) metaParts.push(q.speaker);
        if (q.formula) metaParts.push('“' + q.formula + '”');
        const saved = hasDeskItem('xref', 'x:' + targetRef + ':' + key);
        return '<div class="parbox qbox">'
          + '<div class="parbox-hd">'
          + '<div class="qbox-t"><a class="cmplink bsgo" href="' + rangeHref(targetRef) + '">' + esc(lbl) + '</a>' + badge + '</div>'
          + '<button type="button" class="btn sm gold" data-ps-qcmp="' + idx + '">Compare</button>'
          + '</div>'
          + (prev ? '<p class="qbox-prev">' + esc(prev) + '</p>' : '')
          + (metaParts.length ? '<p class="dim tiny">' + esc(metaParts.join(' · ')) + '</p>' : '')
          + (q.note ? '<p class="dim tiny parnote">' + esc(q.note) + '</p>' : '')
          + '<div class="qbox-acts">'
          + '<a class="btn sm bsgo" href="' + rangeHref(targetRef) + '">Read ' + esc(lbl) + '</a>'
          + '<button type="button" class="btn sm xrdk' + (saved ? ' on' : '') + '" data-ps-xref="' + esc(targetRef) + '" data-ps-xlbl="' + esc(lbl) + '" data-ps-xtxt="' + esc(prev.slice(0, 240)) + '">' + (saved ? 'Saved' : '+ Desk') + '</button>'
          + '</div>'
          + '</div>';
      }));
      return '<div class="ctxq"><div class="ctxpar-top"><h3 class="sh3">' + heading + ' (' + items.length + ')</h3><a class="dim tiny" href="#/quotations">All 350 →</a></div>' + cards.join('') + '</div>';
    };

    const quotOtHtml = await renderQuotSection('Quotes OT', quotRes && quotRes.quotesOt, 'ot_ref');
    const quotNtHtml = await renderQuotSection('Quoted in NT', quotRes && quotRes.quotedInNt, 'nt_ref');
    if (C.sheet.dataset.key !== key) return;
    const quotHtml = quotOtHtml + quotNtHtml;

    const outRefs = (xMap && xMap[c + ':' + v]) || [];
    const inRefs = (revMap && revMap[key]) || [];

    const renderRefRow = async (r) => {
      const p = C.parseRef(r);
      try {
        const k = await C.loadBook(tr, p.b);
        const vt = (k.ch[p.c - 1] && k.ch[p.c - 1][p.v - 1]) || '';
        const refKey = p.b + '.' + p.c + '.' + p.v;
        const lbl = C.refLabel(p.b, p.c, p.v);
        const saved = hasDeskItem('xref', 'x:' + refKey + ':' + key);
        return '<div class="xrrow">'
          + '<a class="xr" href="#/read/' + esc(p.b) + '/' + p.c + '/' + p.v + '"><b>' + esc(lbl) + '</b><span>' + esc(vt) + '</span></a>'
          + '<button type="button" class="btn sm xrdk' + (saved ? ' on' : '') + '" data-ps-xref="' + esc(refKey) + '" data-ps-xlbl="' + esc(lbl) + '" data-ps-xtxt="' + esc(vt.slice(0, 240)) + '" aria-label="Add ' + esc(lbl) + ' to Study Desk">' + (saved ? 'Saved' : '+ Desk') + '</button>'
          + '</div>';
      } catch (e) {
        return '';
      }
    };

    const outHtml = outRefs.length
      ? (await Promise.all(outRefs.map(r => renderRefRow(r)))).join('')
      : '<p class="dim">No outgoing cross-references for this verse.</p>';

    const REV_INIT = 10;
    const inInitHtml = inRefs.length
      ? (await Promise.all(inRefs.slice(0, REV_INIT).map(r => renderRefRow(r)))).join('')
      : '';

    if (C.sheet.dataset.key !== key) return;

    // Wave 2: Parallel Passages (Gospel Harmony & OT Parallels)
    const parHtml = ctxParallels.length
      ? '<div class="ctxpar"><div class="ctxpar-top"><h3 class="sh3">Parallel passages</h3><a class="dim tiny" href="#/parallels' + (ctxParallels[0].kind === 'ot' ? '/ot' : '/gospel') + '">All parallels →</a></div>'
        + ctxParallels.map((item, idx) => {
          const pills = item.passages.map(ps => {
            const isCur = rangeContains(ps.ref, b, c, v);
            return '<a class="chip conn' + (isCur ? ' on' : '') + '" href="' + rangeHref(ps.ref) + '">' + esc(ps.label) + '</a>';
          }).join('');
          const cmpBtn = item.passages.length >= 2
            ? '<button type="button" class="btn sm gold" data-ps-cmp="' + idx + '">Compare (' + item.passages.length + ')</button>'
            : '';
          return '<div class="parbox">'
            + '<div class="parbox-hd"><b>' + esc(item.title) + '</b>' + cmpBtn + '</div>'
            + (item.subtitle ? '<p class="dim tiny">' + esc(item.subtitle) + (item.setting ? ' · ' + esc(item.setting) : '') + '</p>' : '')
            + '<div class="chips conns">' + pills + '</div>'
            + (item.note ? '<p class="dim tiny parnote">' + esc(item.note) + '</p>' : '')
            + '</div>';
        }).join('')
        + '</div>'
      : '';

    // Wave 2: Typology, Prophecy & Covenant Chains (103 chains)
    const clsLbl = { explicit: 'Explicit', traditional: 'Traditional', typological: 'Typological' };
    const catLbl = { prophecy: 'Prophecy', theme: 'Theme', typology: 'Typology', covenant: 'Covenant' };
    const tpHtml = tpChains && tpChains.length
      ? '<div class="ctxtp"><h3 class="sh3">Typology, prophecy &amp; covenant chains (' + tpChains.length + ')</h3>'
        + tpChains.map(ch => {
          const badges = [];
          if (ch.classification) badges.push('<span class="thtag ' + esc(ch.classification) + '">' + esc(clsLbl[ch.classification] || ch.classification) + '</span>');
          if (ch.category === 'covenant') badges.push('<span class="thtag cat-covenant">Covenant</span>');
          else if (ch.category && ch.category !== ch.classification) badges.push('<span class="thtag cat-' + esc(ch.category) + '">' + esc(catLbl[ch.category] || ch.category) + '</span>');
          if (ch.disputed) badges.push('<span class="thtag disp">Views differ</span>');
          return '<a class="xr ctxchain" href="#/prophecy/t/' + esc(ch.id) + '">'
            + '<div class="ctxchain-hd"><b>' + esc(ch.title) + '</b><span class="thtags">' + badges.join('') + '</span></div>'
            + (ch.summary ? '<span>' + esc(ch.summary.slice(0, 150)) + (ch.summary.length > 150 ? '…' : '') + '</span>' : '')
            + '</a>';
        }).join('')
        + '</div>'
      : '';

    // Connections (People, Places, Scenes, legacy Follow the Thread if not already in tpChains)
    const chip = (href, txt) => '<a class="chip conn" href="' + href + '">' + esc(txt) + '</a>';
    const ppl = C.PEOPLE().filter(p => (p.nameVerses || p.verses || []).some(r => C.refHit(r, b, c, v)));
    const places = new Set();
    const ve = C.view.querySelector('.v[data-v="' + v + '"]');
    if (ve) ve.querySelectorAll('a[href^="#/map/"]').forEach(a => places.add(a.getAttribute('href').slice(6)));
    ((D.pp && D.pp.byRef && D.pp.byRef[key]) || []).forEach(x => x.place && places.add(x.place));
    const scenes = C.SCENES().filter(s => s.status === 'ready' && C.inScene(s, b, c, v));
    const tpIds = new Set((tpChains || []).map(x => x.id));
    const thr = [];
    const seen = new Set();
    ((D.pt && D.pt.byRef && D.pt.byRef[key]) || []).forEach(e => {
      if (tpIds.has(e.id)) return;
      const th = (D.pt.threads || []).find(x => x.id === e.id);
      if (th && !seen.has('p' + th.id)) { seen.add('p' + th.id); thr.push(chip('#/prophecy/t/' + th.id, th.title)); }
    });
    ((D.ft && D.ft.byRef && D.ft.byRef[key]) || []).forEach(e => {
      if (tpIds.has(e.id)) return;
      const ch = (D.ft.chains || []).find(x => x.id === e.id);
      if (ch && !seen.has('f' + ch.id)) { seen.add('f' + ch.id); thr.push(chip('#/follow-thread/' + ch.id + '/' + (e.stop + 1), ch.title)); }
    });
    const grp = (title, items) => items.length ? '<h4 class="ctxsub">' + title + '</h4><div class="chips conns">' + items.join('') + '</div>' : '';
    const connHtml = grp('People', ppl.map(p => chip('#/person/' + p.id, p.name)))
      + grp('Places on the map', [...places].map(id => chip('#/map/' + id, C.plName(id))))
      + grp('Scenes', scenes.map(s => chip('#/scene/' + s.id, s.title)))
      + grp('More threads', thr);

    // Wave 2: Rich Book Introduction + Current Chapter Outline (fallback to legacy 1-paragraph intro)
    const rb = richBi && richBi.byBook && richBi.byBook.get(b);
    let biHtml = '';
    if (rb) {
      const secs = getOutlineForChapter(rb, c);
      const sec = secs[0];
      const rng = sec ? (sec.chapter_start === sec.chapter_end ? 'Ch. ' + sec.chapter_start : 'Ch. ' + sec.chapter_start + '–' + sec.chapter_end) : '';
      const hasVd = (rb.disputed_notes && rb.disputed_notes.length) || (rb.authorship && rb.authorship.disputed);
      biHtml = '<h3 class="sh3">Book introduction &amp; outline</h3>'
        + '<a class="xr ctxbi" href="#/about-book/' + esc(b) + '">'
        + '<b>About ' + esc(rb.book_name) + (rng ? ' · ' + esc(rng) : '') + '</b>'
        + (sec ? '<span><strong>' + esc(sec.title) + ':</strong> ' + esc(sec.summary) + '</span>' : '<span>' + esc(rb.summary.slice(0, 170)) + '</span>')
        + (hasVd ? '<span class="ctxbi-vd"><span class="thtag disp">Views differ</span> Open full book intro, outline &amp; notes →</span>' : '<span class="ctxbi-vd">Open full book intro &amp; chapter outline →</span>')
        + '</a>';
    } else {
      const bi = biMap.get(b);
      biHtml = bi
        ? '<h3 class="sh3">Book introduction</h3><a class="xr ctxbi" href="#/about-book/' + esc(b) + '"><b>About ' + esc(bi.name || b) + '</b><span>' + esc(bi.simple && bi.simple.text ? bi.simple.text.slice(0, 160) : 'Open book introduction') + '</span></a>'
        : '';
    }

    // Wave 3B: Guided Walkthrough pill when verse falls inside any of the 12 walkthroughs
    const walkHtml = ctxWalks && ctxWalks.length
      ? '<div class="ctxwk"><h3 class="sh3">Guided walkthrough</h3>'
        + ctxWalks.map(w => '<a class="xr ctxwalk" href="#/walk/' + esc(w.id) + '/' + (w.isV2 ? v : 1) + '">'
          + '<div class="ctxchain-hd"><b>' + esc(w.title) + '</b><span class="thtag cat-covenant">Guided Walkthrough</span></div>'
          + (w.summary ? '<span>' + esc(w.summary.slice(0, 150)) + (w.summary.length > 150 ? '…' : '') + '</span>' : '')
          + '<span class="ctxbi-vd">' + (w.isV2 ? 'Open verse-by-verse walkthrough →' : 'Open step-by-step walkthrough →') + '</span>'
          + '</a>').join('')
        + '</div>'
      : '';

    panel.innerHTML = walkHtml
      + quotHtml
      + parHtml
      + tpHtml
      + biHtml
      + '<h3 class="sh3">Outgoing cross-references (' + outRefs.length + ')</h3>' + outHtml
      + (inRefs.length ? '<h3 class="sh3">Referenced by (' + inRefs.length + ')</h3><div class="revxrefs">' + inInitHtml + '</div>'
        + (inRefs.length > REV_INIT ? '<button type="button" class="btn sm" id="rev-more">Show all ' + inRefs.length + ' incoming references</button>' : '') : '')
      + (outRefs.length || inRefs.length ? '<p class="dim tiny">Cross-references: OpenBible.info (CC-BY)</p>' : '')
      + (connHtml ? '<div class="connwrap"><h3 class="sh3 connh">Connections</h3>' + connHtml + '</div>' : '')
      + '<h3 class="sh3">Nave\'s topics</h3><div class="ctxnave"><p class="dim tiny">Loading topics…</p></div>';

    const revMoreBtn = panel.querySelector('#rev-more');
    if (revMoreBtn) {
      revMoreBtn.addEventListener('click', async () => {
        revMoreBtn.disabled = true;
        const rest = await Promise.all(inRefs.slice(REV_INIT, 80).map(r => renderRefRow(r)));
        if (C.sheet.dataset.key !== key) return;
        const box = panel.querySelector('.revxrefs');
        if (box) box.insertAdjacentHTML('beforeend', rest.join(''));
        revMoreBtn.remove();
      });
    }

    loadNaveForVerse(key).then(topics => {
      if (C.sheet.dataset.key !== key) return;
      const nb = panel.querySelector('.ctxnave');
      if (!nb) return;
      if (!topics.length) {
        nb.innerHTML = '<p class="dim tiny">No Nave\'s topic directly lists this verse.</p>';
        return;
      }
      nb.innerHTML = '<div class="chips conns">'
        + topics.slice(0, 20).map(tp => '<a class="chip conn" href="#/library/nave/' + encodeURIComponent(tp) + '">' + esc(tp) + '</a>').join('')
        + '</div>';
    });
  }

  function activateTab(tabId) {
    C.sheet.querySelectorAll('[data-pstab]').forEach(btn => {
      const on = btn.dataset.pstab === tabId;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', String(on));
    });
    { const tl = C.sheet.querySelector('.pstabs'); if (tl) tl.style.setProperty('--ti', String(['study', 'words', 'commentary', 'context'].indexOf(tabId))); }
    C.sheet.querySelectorAll('[data-panel]').forEach(p => {
      p.hidden = p.dataset.panel !== tabId;
    });
    if (tabId === 'words') loadWordsTab();
    else if (tabId === 'commentary') loadCommentaryTab();
    else if (tabId === 'context') loadContextTab();
  }

  const sbody = C.sheet.querySelector('.sbody');
  if (sbody) {
    sbody.addEventListener('click', e => {
      if (e.target.closest('[data-stop]')) return;
      const tab = e.target.closest('[data-pstab]');
      if (tab) { activateTab(tab.dataset.pstab); return; }

      const wcard = e.target.closest('[data-wcode]');
      if (wcard) {
        openWordLab(wcard.dataset.wcode, wcard.dataset.wkjv || '', { fromVerse: { b, c, v } });
        return;
      }

      const qcmp = e.target.closest('[data-ps-qcmp]');
      if (qcmp) {
        const q = ctxQuotations[+qcmp.dataset.psQcmp];
        if (q) openQuotationCompare(q, { b, c, v });
        return;
      }

      const cmp = e.target.closest('[data-ps-cmp]');
      if (cmp) {
        const item = ctxParallels[+cmp.dataset.psCmp];
        if (item) openCompareSheet(item.title, item.passages, { fromVerse: { b, c, v }, note: item.note, setting: item.setting });
        return;
      }

      const nb = e.target.closest('[data-ps-note]');
      if (nb) { const ta = C.sheet.querySelector('#note'); if (ta) { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); ta.focus({ preventScroll: true }); } return; }
      const dv = e.target.closest('[data-ps-desk="verse"]');
      if (dv) {
        const res = addToDesk({ kind: 'verse', ref: key, label: C.refLabel(b, c, v), text: t });
        if (res.added && location.hash.startsWith('#/read/')) window.lw?.ach?.emit('study:reader-passage-added', { studyId: res.studyId, ref: key });
        dv.classList.add('on'); const sp = dv.querySelector('span'); if (sp) sp.textContent = 'In Study Desk'; else dv.textContent = 'In Study Desk';
        dv.classList.add('on');
        C.toast(res.added ? 'Saved to ' + res.studyName : 'Already in ' + res.studyName);
        return;
      }

      const dx = e.target.closest('[data-ps-xref]');
      if (dx) {
        const res = addToDesk({
          kind: 'xref',
          ref: dx.dataset.psXref,
          label: dx.dataset.psXlbl,
          fromRef: key,
          fromLabel: C.refLabel(b, c, v),
          text: dx.dataset.psXtxt || ''
        });
        if (res.added && location.hash.startsWith('#/read/')) window.lw?.ach?.emit('study:reader-passage-added', { studyId: res.studyId, ref: dx.dataset.psXref });
        dx.textContent = 'Saved';
        dx.classList.add('on');
        C.toast(res.added ? 'Saved cross-ref to ' + res.studyName : 'Already in ' + res.studyName);
        return;
      }
    });
  }

  if (activeTab !== 'study') activateTab(activeTab);
}
