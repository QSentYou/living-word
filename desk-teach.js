/* Living Word — Reader and teaching tools for Study Desk. All data stays on this device. */
import { deskUI } from './desk2.js?v=0.1.141-22d6d5e2';
import { localDate, formatDate, loadPassage, joinPassage, scriptureRef, fillTokens, validFill, emitStudy, prepareOutput, notesFor } from './desk-common.js?v=0.1.141-22d6d5e2';

let C = null, getState = null, saveState = null;
let reader = null;
let drawerOpen = false, drawerTab = 'outline';
let mode = ''; // select | words
let selection = null; // { b, c, a, z, tr, excerpt }
let drag = null;
let suppressClickUntil = 0;
let suppressLongClickUntil = 0;
let drawerStudy = '';
let drawerSection = '';
let xrefData = new Map();
let scheduled = 0;
let clock = { studyId: '', running: false, elapsed: 0, started: 0, minutes: 30, timer: 0 };
let wordSeq = 0;

const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke-linecap="round"/></svg>';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isDesk = () => /^#\/(?:study-)?desk(?:\/|$)/.test(location.hash);
const isRead = () => /^#\/read\//.test(location.hash);
const standalone = () => !!(C && C.standaloneOn && C.standaloneOn());

function ssGet(k, d = null) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function ssSet(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

function active(d = getState()) {
  return d.studies.find(s => s.id === d.activeId) || d.studies[0];
}
function changeStudy(id, fn) {
  const d = getState();
  const s = d.studies.find(x => x.id === id);
  if (!s) return null;
  fn(s, d);
  s.updated = Date.now();
  saveState(d);
  return s;
}
function endOf(items, sid) {
  if (!sid) return items.length;
  const i = items.findIndex(x => x.id === sid && x.kind === 'section');
  if (i < 0) return items.length;
  let j = i + 1;
  while (j < items.length && items[j].kind !== 'section') j++;
  return j;
}
function sectionOptions(s, chosen = '', endLabel = 'End of study') {
  return '<option value="">' + esc(endLabel) + '</option>' + s.items.filter(x => x.kind === 'section')
    .map(x => '<option value="' + esc(x.id) + '"' + (x.id === chosen ? ' selected' : '') + '>' + esc(x.title || 'Section') + '</option>').join('');
}
function parse(ref) {
  const str = String(ref || '');
  const [left, right] = str.split('-');
  const [b, c, v] = left.split('.');
  let c2 = +c, v2 = +v || 1;
  if (right) {
    const p = right.split('.');
    if (p.length === 1) v2 = +p[0];
    else if (p.length === 2) { c2 = +p[0]; v2 = +p[1]; }
    else { c2 = +p[1]; v2 = +p[2]; }
  }
  return { b, c: +c, v: +v || 1, c2, v2 };
}
function href(ref) {
  const p = parse(ref);
  return '#/read/' + p.b + '/' + p.c + '/' + p.v;
}
function copyStudyName(name, studies) {
  const base = String(name || 'Study').replace(/(?: \(Copy(?: \d+)?\))+$/g, '').trim() || 'Study';
  const names = new Set((studies || []).map(s => s.name));
  if (!names.has(base + ' (Copy)')) return base + ' (Copy)';
  let n = 2;
  while (names.has(base + ' (Copy ' + n + ')')) n++;
  return base + ' (Copy ' + n + ')';
}
function toast(m) { if (C && C.toast) C.toast(m); }
function toastAdded(msg, studyId, duplicate) {
  toast(msg);
  if (duplicate) return;
  const old = document.getElementById('lw-study-toast');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'lw-study-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span></span><button type="button" data-lw-view-study>View</button>';
  el.querySelector('span').textContent = msg;
  el.querySelector('button').onclick = () => { el.remove(); location.hash = '#/desk/study/' + encodeURIComponent(studyId); };
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}
function suggestTitle(studyId, it) {
  const s = getStudy(studyId);
  if (!s || (s.name && s.name.trim() && s.name.trim() !== 'Untitled Study')) return;
  const words = String(it.text || '').replace(/[“”"]/g, '').replace(/^\d+\s*/, '').trim().split(/\s+/).slice(0, 6).map(w=>w.replace(/[,:;.]+$/,'')).join(' ');
  const ref = scriptureRef(it) || it.label || '';
  const name = (words ? words + ' · ' : '') + ref;
  changeStudy(studyId, st => { if (!st.name || !st.name.trim() || st.name.trim() === 'Untitled Study') st.name = name; });
}

function dialog(title, body) {
  closeOnePanel();
  return deskUI.openDialog(esc(title), '<div class="lt-dialog">' + body + '</div>');
}
function closeOnePanel() {
  // Only one Reader panel at a time.
  if (drawerOpen && window.innerWidth < 720) closeDrawer();
}

/* ---------- Passage loading ---------- */
async function makePassage(b, c, a, z, tr = 'KJV') {
  tr = String(tr || 'KJV').toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
  a = +a; z = +(z || a);
  const ref = b + '.' + c + '.' + a + (z > a ? '-' + z : '');
  const vs = await loadPassage(C, ref, tr);
  if (!vs.length) throw new Error('Could not load this passage in ' + tr + '.');
  return { id: uid('i'), kind: 'verse', ref, label: C.refLabel(b, c, a) + (z > a ? '–' + z : ''), text: joinPassage(vs), translation: tr, added: Date.now(), note: '', hl: [] };
}

async function refPassage(ref, tr = 'KJV') {
  const p = parse(ref);
  if (p.c === p.c2) return makePassage(p.b, p.c, p.v, p.v2, tr);
  tr = String(tr).toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
  const canonical = p.b + '.' + p.c + '.' + p.v + '-' + p.c2 + '.' + p.v2;
  const vs = await loadPassage(C, canonical, tr);
  if (!vs.length) throw new Error('Could not load this passage in ' + tr + '.');
  return { id: uid('i'), kind: 'verse', ref: canonical, label: C.refLabel(p.b, p.c, p.v) + '–' + p.c2 + ':' + p.v2, text: joinPassage(vs), translation: tr, added: Date.now(), note: '', hl: [] };
}

async function addSelection(studyId, sectionId, asCross = '') {
  if (!selection) return false;
  const sel = { ...selection };
  try {
    const it = await makePassage(sel.b, sel.c, sel.a, sel.z, sel.tr);
    if (sel.excerpt) it.excerpt = sel.excerpt;
    let duplicate = false, sectionName = 'End of study';
    changeStudy(studyId, (s, d) => {
      d.activeId = studyId;
      if (!asCross) s.lastSection = sectionId || '';
      let end = endOf(s.items, sectionId), start = 0;
      if (sectionId) start = s.items.findIndex(x => x.id === sectionId) + 1;
      const sec = s.items.find(x => x.id === sectionId);
      if (sec) sectionName = sec.title || 'Section';
      if (asCross) {
        const parent = s.items.findIndex(x => x.id === asCross);
        if (parent >= 0) {
          it.kind = 'xref'; it.parentId = asCross; it.fromRef = s.items[parent].ref;
          it.fromLabel = s.items[parent].label || s.items[parent].ref;
          end = parent + 1;
          while (end < s.items.length && s.items[end].parentId === asCross) end++;
          start = end;
        }
      }
      const scope = sectionId && !asCross ? s.items.slice(start, end) : (!asCross ? s.items : []);
      if (scope.some(x => ['verse','xref'].includes(x.kind) && x.ref === it.ref && (x.translation || 'KJV') === it.translation)) { duplicate = true; return; }
      s.items.splice(end, 0, it);
    });
    const s = getState().studies.find(x => x.id === studyId);
    toastAdded(duplicate ? it.label + ' is already in ' + s.name : 'Added ' + scriptureRef(it) + ' to ' + (asCross ? 'cross-references' : sectionName), studyId, duplicate);
    if (!duplicate) suggestTitle(studyId, it);
    if (!duplicate) {
      emitStudy('study:reader-passage-added', { studyId, ref: it.ref });
      clearSelection(false);
      setMode('');
    }
    if (drawerOpen) drawDrawer();
    decorateReader();
    return !duplicate;
  } catch (e) { toast(e.message || 'Could not add this passage.'); return false; }
}

function defaultSection(s) {
  if (!s) return '';
  const valid = id => s.items.some(x => x.kind === 'section' && x.id === id);
  if (typeof s.lastSection === 'string' && valid(s.lastSection)) return s.lastSection;
  const first = s.items.find(x => x.kind === 'section');
  if (first && !(typeof s.lastSection === 'string' && s.lastSection && valid(s.lastSection))) return first.id;
  // Older studies: use the section containing the most recently added item.
  let current = '', latest = 0, found = '';
  for (const it of s.items) {
    if (it.kind === 'section') current = it.id;
    else if (Number(it.added) > latest) { latest = Number(it.added); found = current; }
  }
  return found;
}
function rememberSection(sid, sectionId) {
  drawerSection = sectionId || '';
  const s = getState().studies.find(x => x.id === sid);
  if (s && s.lastSection !== drawerSection) changeStudy(sid, st => { st.lastSection = drawerSection; });
}

/* ---------- Reader ---------- */
function readerTranslation(el) {
  const tr = C.trans ? C.trans() : 'kjv';
  if (tr !== 'side') return String(tr).toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
  if (!el) return 'KJV';
  const side = el.closest('.side');
  if (!side) return 'KJV';
  const idx = [...side.children].indexOf(el);
  return idx >= 2 && (idx - 2) % 2 === 1 ? 'BSB' : 'KJV';
}

function currentReader() {
  const m = location.hash.match(/^#\/read\/([^/]+)\/(\d+)/);
  if (!m) return null;
  return { b: decodeURIComponent(m[1]), c: +m[2] };
}

function setMode(next) {
  mode = next;
  document.body.classList.toggle('lt-selecting', mode === 'select');
  document.body.classList.toggle('lt-wordlooking', mode === 'words');
  if (mode !== 'select') selection = null;
  markSelection();
  drawReaderUI();
}

function clearSelection(redraw = true) {
  selection = null;
  markSelection();
  if (redraw) drawReaderUI();
}

function markSelection() {
  $$('.reader .v.lt-selected').forEach(e => e.classList.remove('lt-selected'));
  if (!selection) return;
  const a = Math.min(selection.a, selection.z), z = Math.max(selection.a, selection.z);
  $$('.reader .v[data-v]').forEach(e => {
    const n = +e.dataset.v;
    if (n >= a && n <= z && !e.classList.contains('empty') && readerTranslation(e) === selection.tr) e.classList.add('lt-selected');
  });
}

function setRange(start, end, tr, excerpt = '') {
  const r = currentReader();
  if (!r) return;
  selection = { b: r.b, c: r.c, a: Math.min(start, end), z: Math.max(start, end), tr, excerpt };
  markSelection();
}

function selectionLabel() {
  if (!selection) return '';
  return C.refLabel(selection.b, selection.c, selection.a) + (selection.z > selection.a ? '–' + selection.z : '');
}

function ensureLayer() {
  let bar = $('#lt-bar');
  if (!bar) {
    bar = document.createElement('section');
    bar.id = 'lt-bar';
    bar.setAttribute('aria-label', 'Selected passage');
    document.body.appendChild(bar);
  }
  return bar;
}

function drawReaderUI() {
  drawReaderUIInner();
  finishReaderDraw();
}
function drawReaderUIInner() {
  if (!C) return;
  const bar = ensureLayer();
  const root = $('.reader', C.view);
  if (!root || !isRead() || standalone()) {
    bar.hidden = true;
    updateReturn();
    return;
  }
  const oldTools = $('.lt-reader-tools', root);
  if (oldTools) oldTools.remove();
  window.__lwToggleMyStudyDrawer = () => {
    drawerOpen = !drawerOpen;
    if (drawerOpen) drawerCollapsed = false;
    if (drawerOpen) { drawDrawer(); drawReaderUI(); }
    else closeDrawer();
  };

  const d = getState();
  if (!drawerStudy || !d.studies.some(s => s.id === drawerStudy)) drawerStudy = active(d).id;
  const s = d.studies.find(x => x.id === drawerStudy);
  const exploring = ssGet('lw.lt.trail');

  if (!selection && !mode) {
    bar.hidden = true;
  } else if (mode === 'words') {
    bar.hidden = false;
    const html = '<div class="lt-bar-head"><b>Word look</b><button type="button" class="lt-x" data-lt="clear" aria-label="Close word look">' + X + '</button></div><p class="lt-small">Tap a word to see the original Hebrew or Greek.</p>';
    if (bar.innerHTML !== html) bar.innerHTML = html;
  } else if (!selection) {
    bar.hidden = false;
    bar.innerHTML = '<div class="lt-bar-head"><b>Select verses</b><button type="button" class="lt-x" data-lt="clear" aria-label="Close verse selection">' + X + '</button></div><p class="lt-small">Drag across verses, or tap the first and last verse.</p>';
  } else {
    bar.hidden = false;
    drawerSection = defaultSection(s);
    bar.innerHTML = '<div class="lt-bar-head"><div><b>' + esc(selectionLabel()) + ' (' + esc(selection.tr) + ')</b>'
      + (selection.excerpt ? '<div class="lt-small lt-excerpt">“' + esc(selection.excerpt) + '”</div>' : '') + '</div>'
      + '<button type="button" class="lt-x" data-lt="clear" aria-label="Clear selection">' + X + '</button></div>'
      + '<div class="lt-bar-target"><select class="dk2-input" data-lt-study aria-label="Study">' + studyOptions(d, s.id) + '</select>'
      + '<select class="dk2-input" data-lt-section aria-label="Section">' + sectionOptions(s, drawerSection) + '</select></div>'
      + '<div class="lt-actions">'
      + '<button type="button" class="dk2-btn" data-lt="add" data-desk-reader-keep' + ' data-desk-study="' + esc(s.id) + '" data-desk-tr="' + esc(selection.tr) + '"' + (selection.excerpt ? ' data-desk-excerpt="' + esc(selection.excerpt) + '"' : '') + ' data-desk-section="' + esc(drawerSection || '') + '">Add to study</button>'
      + '<button type="button" class="dk2-btn" data-lt-share="' + esc(JSON.stringify([selection.b + '.' + selection.c + '.' + selection.a + (selection.z > selection.a ? '-' + selection.z : '')])) + '">Share</button>'
      + '<button type="button" class="dk2-btn lt-drag" data-lt-drag aria-label="Drag passage into a section">⠿ Drag to section</button>'
      + '<button type="button" class="dk2-btn" data-lt="xref">Cross-references</button>'
      + '<button type="button" class="dk2-btn" data-lt="margin">Margin thought</button>'
      + '<button type="button" class="dk2-btn" data-lt="fill">Fill-in</button>'
      + '</div>';
  }

  let trail = $('#lt-trail');
  if (!trail) {
    trail = document.createElement('nav'); trail.id = 'lt-trail'; trail.setAttribute('aria-label', 'Cross-reference trail');
  }
  if (exploring && exploring.length) {
    const holder = navHolder();
    if (trail.parentElement !== holder) holder.prepend(trail);
    trail.innerHTML = exploring.map((t, i) => (i ? '<span aria-hidden="true">›</span>' : '')
      + '<button type="button" data-lt-trail="' + i + '"' + (i === exploring.length - 1 ? ' aria-current="page"' : '') + '>' + esc(t.label) + '</button>').join('')
      + '<button type="button" class="lt-x" data-lt="clear-trail" aria-label="Clear cross-reference trail">' + X + '</button>';
    trail.hidden = false;
  } else trail.remove();
  updateReturn();
}

function studyOptions(d, id) {
  return [...d.studies].sort((a, b) => (b.updated || 0) - (a.updated || 0))
    .map(s => '<option value="' + esc(s.id) + '"' + (s.id === id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
}

/* ---------- Return to my spot ---------- */
function spotNow() {
  return { hash: location.hash || '#/', y: window.scrollY || 0, ix: history.state && history.state.ix };
}

function rememberOrigin(extra = {}) {
  const origin = { ...spotNow(), ...extra, pending: true };
  ssSet('lw.lt.origin', origin);
  return origin;
}

function navHolder() {
  let h = $('#lt-nav');
  if (!h) {
    h = document.createElement('div'); h.id = 'lt-nav';
    document.body.appendChild(h);
  }
  return h;
}
function updateReturn() {
  let el = $('#lt-return');
  const o = ssGet('lw.lt.origin');
  if (!isRead() || standalone()) $('#lt-trail')?.remove();
  if (/^#\/(?:study-)?desk\/slides\//.test(location.hash)) {
    $('#lt-nav')?.remove();
    return;
  }
  if (!o || standalone() || (!isRead() && !isDesk())) {
    if (el) el.remove();
    document.body.classList.remove('lt-has-return');
    return;
  }
  if (o.pending) {
    if (location.hash === o.hash) return;
    o.pending = false;
    ssSet('lw.lt.origin', o);
  }
  if (location.hash === o.hash) {
    // Returned to the same page by browser Back.
    if (!o.samePageAway) {
      ssSet('lw.lt.origin', null);
      ssSet('lw.lt.trail', null);
      if (el) el.remove();
      document.body.classList.remove('lt-has-return');
      return;
    }
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'lt-return';
  }
  navHolder().appendChild(el);
  el.classList.remove('lt-floating');
  const label = o.kind === 'study' ? 'Back to study: ' + o.label : 'Back to my spot' + (o.label ? ': ' + o.label : '');
  el.innerHTML = '<button type="button" class="lt-return-main" data-lt="return">← ' + esc(label) + '</button>'
    + '<button type="button" class="lt-x" data-lt="dismiss-return" aria-label="Dismiss return bar">' + X + '</button>';
}

function jump(ref, opts = {}) {
  incomingRange = parse(ref);
  const r = currentReader();
  if (!ssGet('lw.lt.origin')) {
    if (r) rememberOrigin({ kind: 'reader', label: readerLabel() });
  }
  const o = ssGet('lw.lt.origin');
  if (o) {
    o.samePageAway = href(ref) === o.hash;
    if (o.samePageAway) o.pending = false;
    ssSet('lw.lt.origin', o);
  }
  const target = href(ref);
  if (location.hash === target) {
    const p = parse(ref);
    const el = $('.reader .v[data-v="' + p.v + '"]', C.view);
    if (el) el.scrollIntoView({ block: 'center' });
  } else location.hash = target;
}

function readerLabel() {
  const r = currentReader();
  if (!r) return '';
  const verses = $$('.reader .v[data-v]', C.view);
  const first = verses.find(v => v.getBoundingClientRect().bottom > 80);
  try { return first ? C.refLabel(r.b, r.c, +first.dataset.v) : C.refLabel(r.b, r.c); }
  catch (e) { return ''; }
}

function restoreSpot() {
  const o = ssGet('lw.lt.origin');
  if (!o) return;
  const trail = ssGet('lw.lt.trail') || [];
  if (o.kind === 'reader' && Array.isArray(trail) && trail.length >= 3) {
    const origin = trail[0].ref;
    if (!o.ref || o.ref === origin || trail.some(x => x.ref === o.ref)) {
      emitStudy('xref:chain-returned', { origin, refs: trail.slice(1).map(x => x.ref) });
    }
  }
  ssSet('lw.lt.origin', null);
  ssSet('lw.lt.trail', null);
  pendingRestore = o;
  if (o.ix != null && history.state && history.state.ix === o.ix + 1 && $$('#unused').length === 0) {
    // Use Back only when the previous entry is exactly the origin.
    if (history.state.deskPrev === o.hash) { history.back(); afterRestore(); return; }
  }
  if (location.hash === o.hash) setTimeout(applyRestore, 0);
  else location.hash = o.hash;
  afterRestore();
}
let pendingRestore = null;
function afterRestore() {
  requestAnimationFrame(() => { updateReturn(); drawReaderUI(); });
}
let restoreAnchor = null;
document.addEventListener('lw-history-restored', () => {
  if (!restoreAnchor) return;
  const a = restoreAnchor;
  if (Date.now() > a.until || location.hash !== a.o.hash) { restoreAnchor = null; return; }
  a.run();
});
for (const type of ['wheel','touchstart','pointerdown','keydown']) {
  window.addEventListener(type, e => {
    if (restoreAnchor && Date.now() > restoreAnchor.start + 100) restoreAnchor = null;
  }, { capture: true, passive: true });
}
function applyRestore() {
  const o = pendingRestore;
  if (!o || location.hash !== o.hash) return;
  const run = () => {
    if (location.hash !== o.hash) return;
    window.scrollTo(0, o.y || 0);
    if (o.ref && isRead()) {
      const origin = parse(o.ref);
      const el = $('.reader .v[data-v="' + origin.v + '"]', C.view);
      if (el) {
        const top = o.anchorTop ?? 120;
        const maxTop = Math.max(120, window.innerHeight - navBottomOffset() - Math.min(el.getBoundingClientRect().height, 180) - 12);
        const visibleTop = top >= 60 && top <= maxTop ? top : Math.min(maxTop, Math.max(120, window.innerHeight / 3));
        window.scrollBy(0, el.getBoundingClientRect().top - visibleTop);
      }
    }
  };
  if (o.ref) restoreAnchor = { o, run, start: Date.now(), until: Date.now() + 2500 };
  run(); requestAnimationFrame(run);
  setTimeout(run, 120); setTimeout(run, 320);
  setTimeout(() => { run(); if (pendingRestore === o) pendingRestore = null; }, 700);
}

/* ---------- Drawer ---------- */
let drawerCollapsed = false;
function setDrawerCollapsed(value) {
  drawerCollapsed = !!value;
  const dr = $('#lt-drawer');
  if (dr) {
    dr.classList.toggle('lt-collapsed', drawerCollapsed);
    const h = $('.lt-drawer-handle', dr);
    if (h) {
      h.setAttribute('aria-expanded', String(!drawerCollapsed));
      h.textContent = drawerCollapsed ? '▴ My Study · ' + (getState().studies.find(x => x.id === drawerStudy)?.name || '') 
                                      : '▾ Collapse My Study';
    }
  }
  document.body.classList.toggle('lt-drawer-collapsed', drawerOpen && drawerCollapsed);
  updateReaderLayout(true);
}
function openDrawer(tab = drawerTab, opts = {}) {
  drawerTab = tab;
  drawerCollapsed = window.innerWidth < 720 && !opts.expand;
  drawerOpen = true;
  const d = getState();
  if (!drawerStudy || !d.studies.some(s => s.id === drawerStudy)) drawerStudy = active(d).id;
  drawDrawer();
  drawReaderUI();
  // On a narrow screen, let the drawer take the place of the selection bar.
}
function closeDrawer() {
  drawerOpen = false;
  $('#lt-drawer')?.remove();
  document.body.classList.remove('lt-drawer-open','lt-drawer-collapsed');
  drawerCollapsed = false;
  if (C) drawReaderUI();
  updateReaderLayout(false);
}

function itemSummary(it) {
  if (it.kind === 'section') return it.title || 'Section';
  if (['verse','xref','fill-in'].includes(it.kind)) return scriptureRef(it);
  if (it.kind === 'word') return [it.code, it.lemma].filter(Boolean).join(' · ');
  return ({ 'teaching-note':'Teaching note', note:'Note', illustration:'Illustration', application:'Application' })[it.kind] || it.label || 'Item';
}

function drawDrawer() {
  if (!drawerOpen || !C) return;
  let dr = $('#lt-drawer');
  if (!dr) {
    dr = document.createElement('aside');
    dr.id = 'lt-drawer';
    dr.setAttribute('aria-label', 'My Study');
    document.body.appendChild(dr);
  }
  document.body.classList.add('lt-drawer-open');
  const d = getState();
  const s = d.studies.find(x => x.id === drawerStudy) || active(d);
  drawerStudy = s.id;
  const oldScroll = $('.lt-drawer-body', dr)?.scrollTop || 0;
  let content = '';
  if (drawerTab === 'outline') {
    const firstNo = s.items.findIndex(x => x.kind === 'section');
    const groups = [];
    let g = { id: '', title: firstNo === -1 ? 'End of study' : 'Before the first section', items: [] };
    groups.push(g);
    for (const it of s.items) {
      if (it.kind === 'section') { g = { id: it.id, title: it.title || 'Section', items: [] }; groups.push(g); }
      else g.items.push(it);
    }
    // The empty leading group is only needed when it has items or there are no sections.
    content = groups.filter((g, i) => i > 0 || g.items.length || groups.length === 1).map(g => {
      const dropId = g.id || (groups.length > 1 ? '__start__' : '');
      return '<section class="lt-group" data-lt-drop="' + esc(dropId) + '"><div class="lt-group-head"><h3>' + esc(g.title) + '</h3>'
        + '<button type="button" class="dk2-btn lt-mini" data-lt-addto="' + esc(dropId) + '"' + (selection ? ' data-desk-ref="' + esc(selection.b + '.' + selection.c + '.' + selection.a + (selection.z > selection.a ? '-' + selection.z : '')) + '" data-desk-study="' + esc(s.id) + '" data-desk-tr="' + esc(selection.tr) + '"' + (selection.excerpt ? ' data-desk-excerpt="' + esc(selection.excerpt) + '"' : '') + ' data-desk-begin="' + (dropId === '__start__' ? '1' : '') + '" data-desk-section="' + esc(dropId === '__start__' ? '' : dropId) + '"' : ' disabled') + '>+ Add here</button></div>'
        + (g.items.length ? g.items.map(it => {
          const linked = ['verse','xref','fill-in'].includes(it.kind) && it.ref;
          const body = it.kind === 'fill-in' ? fillTokens(it).map(t => t.blank ? '____' + t.punct : t.text).join(' ') : (it.text || it.gloss || '');
          return '<div class="lt-item' + (it.parentId ? ' lt-child' : '') + '">'
            + (linked ? '<a href="' + esc(href(it.ref)) + '" data-lt-open="' + esc(it.id) + '">' + esc(itemSummary(it)) + '</a>' : '<b>' + esc(itemSummary(it)) + '</b>')
            + (it.excerpt ? '<p class="lt-small">Excerpt: “' + esc(it.excerpt) + '”</p>' : '')
            + (body ? '<p class="lt-small lt-clamp">' + esc(body) + '</p>' : '') + '</div>';
        }).join('') : '<p class="lt-small">Drop a passage here.</p>')
        + '</section>';
    }).join('') + '<div class="lt-actions lt-newsec"><input class="dk2-input" id="lt-newsec" placeholder="New section" aria-label="New section"><button type="button" class="dk2-btn" data-lt="newsec">+ Section</button></div>';
  } else if (drawerTab === 'xref') {
    content = '<div id="lt-xref-content"><p class="lt-small">Loading cross-references…</p></div>';
  } else if (drawerTab === 'margin') {
    const r = currentReader();
    const all = marginsOf(s);
    const here = r ? all.filter(m => { const p = parse(m.ref); return p.b === r.b && p.c === r.c; }) : all;
    const other = all.filter(m => !here.includes(m));
    const card = m => '<article class="lt-margin-card"><a href="' + esc(href(m.ref)) + '" data-lt-margin-link="' + esc(m.ref) + '">' + esc(refTextLabel(m.ref)) + '</a>'
      + '<p>' + esc(m.text) + '</p><div class="lt-actions"><button type="button" class="dk2-btn lt-mini" data-lt-medit="' + esc(m.id) + '">Edit</button>'
      + '<button type="button" class="dk2-btn lt-mini" data-lt-mdelete="' + esc(m.id) + '">Remove</button></div></article>';
    const ref = selection ? selection.b + '.' + selection.c + '.' + selection.a : visibleRef();
    content = (r ? '<label class="dk2-field"><span class="lt-small">Margin thought on ' + esc(selection ? selectionLabel() : refTextLabel(ref)) + '</span>'
      + '<textarea id="lt-margin-input" class="dk2-input" rows="3" data-ref="' + esc(ref) + '" placeholder="Write a thought for yourself…"></textarea></label>'
      + '<div class="lt-actions"><button type="button" class="dk2-btn gold" data-lt="save-margin">Save thought</button></div>' : '')
      + (here.length ? '<h3 class="lt-h">This chapter</h3>' + here.map(card).join('') : '')
      + (other.length ? '<h3 class="lt-h">Elsewhere in this study</h3>' + other.map(card).join('') : '')
      + '<p class="lt-small">Margin thoughts are private. They appear only in the Leader sheet when its notes are included.</p>';
  }
  dr.classList.toggle('lt-collapsed', drawerCollapsed);
  document.body.classList.toggle('lt-drawer-collapsed', drawerCollapsed);
  dr.innerHTML = '<div class="lt-drawer-handle-row"><button type="button" class="lt-drawer-handle" data-lt="toggle-drawer" aria-expanded="' + !drawerCollapsed + '">'
    + esc(drawerCollapsed ? '▴ My Study · ' + s.name : '▾ Collapse My Study') + '</button>'
    + '<button type="button" class="lt-x lt-handle-close" data-lt="close-drawer" aria-label="Close My Study">' + X + '</button></div>'
    + '<div class="lt-drawer-head"><h2>My Study</h2><button type="button" class="lt-x" data-lt="close-drawer" aria-label="Close My Study">' + X + '</button></div>'
    + '<div class="lt-drawer-pick"><select class="dk2-input" data-lt-study aria-label="Study">' + studyOptions(d, s.id) + '</select>'
    + '<a class="dk2-btn" href="#/desk/study/' + encodeURIComponent(s.id) + '">Open study</a></div>'
    + '<div class="lt-tabs" role="tablist">' + [['outline','Outline'],['xref','Cross-references'],['margin','Thoughts']].map(([k,l]) =>
      '<button type="button" role="tab" aria-selected="' + (drawerTab === k) + '" class="' + (drawerTab === k ? 'on' : '') + '" data-lt-tab="' + k + '">' + l + '</button>').join('') + '</div>'
    + '<div class="lt-drawer-body">' + content + '</div>';
  $('.lt-drawer-body', dr).scrollTop = oldScroll;
  if (drawerTab === 'xref') loadXrefs();
  updateReaderLayout(true);
}

function navBottomOffset() {
  const nav = $('#bnav');
  if (!nav || nav.hidden) return 8;
  const cs = getComputedStyle(nav), r = nav.getBoundingClientRect();
  if (cs.display === 'none' || cs.visibility === 'hidden' || !r.height) return 8;
  return Math.max(8, window.innerHeight - r.top + 6);
}

let layoutFrame = 0;
function selectionBounds() {
  const els = $$('.reader .v.lt-selected', C.view);
  if (!els.length) return null;
  const rects = els.map(e => e.getBoundingClientRect());
  return { top: rects[0].top, bottom: rects[rects.length - 1].bottom };
}
function overlap(a, b) {
  return a && b && b.bottom > a.top + 1 && b.top < a.bottom - 1;
}

function updateReaderLayout(reveal = false) {
  if (!C) return;
  const root = $('.reader', C.view);
  const bar = $('#lt-bar');
  const dr = isRead() ? $('#lt-drawer') : null;
  if (!root || !isRead()) {
    document.body.classList.remove('lt-bar-visible');
    return;
  }
  const bottom = navBottomOffset();
  document.body.style.setProperty('--lt-bottom', bottom + 'px');
  const mobile = window.innerWidth < 720;
  let lower = window.innerHeight - bottom;
  if (dr && mobile) lower = Math.min(lower, dr.getBoundingClientRect().top - 6);

  const hasBar = !!(bar && !bar.hidden);
  document.body.classList.toggle('lt-bar-visible', hasBar);
  const nav = $('#lt-nav');
  let upper = nav && nav.children.length ? nav.getBoundingClientRect().bottom + 8 : 8;

  if (hasBar) {
    bar.style.visibility = '';
    bar.style.removeProperty('--lt-bar-bottom');
    const setSide = side => {
      bar.classList.toggle('lt-bar-top', side === 'top');
      if (side === 'top') {
        bar.style.top = upper + 'px';
        bar.style.bottom = 'auto';
      } else {
        bar.style.top = 'auto';
        bar.style.bottom = (window.innerHeight - lower) + 'px';
      }
    };
    const h = bar.getBoundingClientRect().height;
    const region = side => side === 'top'
      ? { top: upper, bottom: upper + h }
      : { top: lower - h, bottom: lower };
    let sel = selectionBounds();
    let side = bar.classList.contains('lt-bar-top') && !reveal ? 'top' : 'bottom';
    if (sel) {
      const center = (Math.max(sel.top, upper) + Math.min(sel.bottom, lower)) / 2;
      if (reveal) {
        side = (sel.bottom > lower - h || center > (upper + lower) / 2) ? 'top' : 'bottom';
        // Prefer the opposite side only when it leaves enough room.
        if (side === 'top' && sel.top < upper + h && sel.bottom <= lower - h) side = 'bottom';
      } else {
        const current = bar.classList.contains('lt-bar-top') ? 'top' : 'bottom';
        side = current;
        if (overlap(region(current), sel)) {
          const other = current === 'top' ? 'bottom' : 'top';
          if (!overlap(region(other), sel)) side = other;
        }
      }
    } else if (!reveal || !bar.classList.contains('lt-bar-top')) {
      side = 'bottom';
    }
    setSide(side);
  }

  const reserved = window.innerHeight - lower + (hasBar && !bar.classList.contains('lt-bar-top') ? bar.offsetHeight : 0);
  root.style.paddingBottom = (dr || hasBar) ? Math.max(0, reserved + 20) + 'px' : '';

  if (reveal) {
    let sel = selectionBounds();
    let freeTop = upper, freeBottom = lower;
    if (hasBar) {
      if (bar.classList.contains('lt-bar-top')) freeTop = bar.getBoundingClientRect().bottom + 8;
      else freeBottom = bar.getBoundingClientRect().top - 8;
    }
    if (!sel && dr && mobile) {
      const ref = visibleRef();
      const els = $$('.reader .v[data-v]', root);
      // Keep the verse that is most visible in the middle of the free area.
      const chosen = els.find(e => {
        const r = e.getBoundingClientRect();
        return r.bottom > freeTop + 20 && r.top < freeBottom;
      });
      if (chosen && chosen.getBoundingClientRect().bottom > freeBottom) {
        const r = chosen.getBoundingClientRect();
        sel = { top: r.top, bottom: r.bottom };
      }
      void ref;
    }
    if (sel) {
      const avail = Math.max(40, freeBottom - freeTop);
      if (sel.bottom - sel.top > avail) {
        if (sel.top < freeTop || sel.top > freeBottom - 40) window.scrollBy(0, sel.top - freeTop);
      } else if (sel.bottom > freeBottom) window.scrollBy(0, sel.bottom - freeBottom);
      else if (sel.top < freeTop) window.scrollBy(0, sel.top - freeTop);
    }
  }

  if (hasBar && selection) {
    // If the user scrolls a long range under the controls, hide the bar rather than cover the range.
    const sel = selectionBounds();
    const r = bar.getBoundingClientRect();
    if (overlap(r, sel)) bar.style.visibility = 'hidden';
  }
}
function queueLayout() {
  if (layoutFrame) return;
  layoutFrame = requestAnimationFrame(() => {
    layoutFrame = 0;
    if (drag) {
      // Keep controls stable while selecting.
      const bar = $('#lt-bar');
      if (bar && selection && !bar.hidden && overlap(bar.getBoundingClientRect(), selectionBounds())) bar.style.visibility = 'hidden';
      return;
    }
    updateReaderLayout(false);
  });
}
let lastLayoutKey = '';
function finishReaderDraw() {
  const key = isRead() ? JSON.stringify([location.hash, mode, selection, drawerOpen, drawerCollapsed]) : '';
  const changed = key !== lastLayoutKey;
  lastLayoutKey = key;
  updateReaderLayout(changed);
}


function refTextLabel(ref) {
  const p = parse(ref);
  try { return C.refLabel(p.b, p.c, p.v); } catch (e) { return ref; }
}
function visibleRef() {
  const r = currentReader();
  if (!r) return '';
  const first = $$('.reader .v[data-v]', C.view).find(v => v.getBoundingClientRect().bottom > 100);
  return r.b + '.' + r.c + '.' + (first ? first.dataset.v : '1');
}

let kjvConcordancePromise = null;
let xrefRoot = null;
async function loadXrefs() {
  const box = $('#lt-xref-content');
  if (!box) return;
  let ref;
  if (selection) ref = selection.b + '.' + selection.c + '.' + selection.a;
  else {
    const trail = ssGet('lw.lt.trail');
    ref = trail && trail.length ? trail[trail.length - 1].ref : visibleRef();
  }
  xrefRoot = ref;
  const p = parse(ref);
  if (!p.b) { box.innerHTML = '<p>Open a passage in the Reader.</p>'; return; }
  try {
    if (!xrefData.has(p.b)) {
      const r = await fetch('data/xref/' + encodeURIComponent(p.b) + '.json');
      xrefData.set(p.b, r.ok ? await r.json() : {});
    }
    const data = xrefData.get(p.b);
    const end = selection ? selection.z : p.v;
    let refs = [];
    for (let v = p.v; v <= end; v++) for (const x of data[p.c + ':' + v] || []) if (!refs.includes(x)) refs.push(x);
    const tr = selection ? selection.tr : readerTranslation($('.reader .v[data-v]'));
    const entries = await Promise.all(refs.slice(0, 20).map(async x => {
      try { return await refPassage(x, tr); } catch (e) { return null; }
    }));
    if (!box.isConnected || xrefRoot !== ref) return;
    const ok = entries.filter(Boolean);
    box.innerHTML = '<h3 class="lt-h">From ' + esc(selection ? selectionLabel() : refTextLabel(ref)) + '</h3>'
      + (ok.length ? ok.map((it, i) => '<article class="lt-xref"><a href="' + esc(href(it.ref)) + '" data-lt-xref="' + esc(it.ref) + '"><b>' + esc(scriptureRef(it)) + '</b></a>'
        + '<p class="lt-small">' + esc(it.text) + '</p><button type="button" class="dk2-btn lt-mini" data-lt-addx="' + i + '" data-desk-ref="' + esc(it.ref) + '" data-desk-study="' + esc(drawerStudy) + '" data-desk-tr="' + esc(it.translation || tr) + '" data-desk-from="' + esc(ref) + '" data-desk-from-label="' + esc(refTextLabel(ref)) + '">+ Study Desk</button></article>').join('')
        : '<p class="lt-small">No cross-references for this passage.</p>')
      + '<p class="lt-small">Cross references: OpenBible.info (CC-BY)</p>';
    xrefEntries = ok;
  } catch (e) {
    if (box.isConnected) box.innerHTML = '<p class="lt-small">Could not load cross-references.</p>';
  }
}
let xrefEntries = [];

function followXref(ref) {
  const from = selection ? selection.b + '.' + selection.c + '.' + selection.a : (xrefRoot || visibleRef());
  let trail = ssGet('lw.lt.trail') || [];
  const here = currentReader();
  if (!trail.length && from) trail = [{ ref: from, label: refTextLabel(from) }];
  else if (trail.length && here) {
    const last = parse(trail[trail.length - 1].ref);
    if (last.b !== here.b || last.c !== here.c) trail = [{ ref: from, label: refTextLabel(from) }];
  }
  if (!ssGet('lw.lt.origin') && from) {
    const origin = parse(from);
    const el = $$('.reader .v[data-v="' + origin.v + '"]', C.view).find(v => v.classList.contains('lt-selected'))
      || $('.reader .v[data-v="' + origin.v + '"]', C.view);
    rememberOrigin({ kind: 'reader', label: refTextLabel(from), ref: from, anchorTop: el ? el.getBoundingClientRect().top : 120 });
  }
  const p = parse(ref);
  trail.push({ ref, label: refTextLabel(ref) + (p.c !== p.c2 ? '–' + p.c2 + ':' + p.v2 : p.v2 > p.v ? '–' + p.v2 : '') });
  ssSet('lw.lt.trail', trail);
  selection = null; mode = '';
  document.body.classList.remove('lt-selecting','lt-wordlooking');
  if (window.innerWidth < 720) closeDrawer();
  jump(ref);
  if (drawerOpen) setTimeout(() => { drawerTab = 'xref'; }, 0);
}

/* ---------- Word look ---------- */
async function lookupWord(el, e) {
  const p = el.closest('.v');
  const r = currentReader();
  if (!p || !r) return;
  const v = +p.dataset.v;
  const tr = readerTranslation(p);
  const span = p.querySelector('.t') || p;
  let clicked = '', index = -1;
  try {
    let node = null, offset = 0;
    if (document.caretRangeFromPoint) {
      const range = document.caretRangeFromPoint(e.clientX, e.clientY);
      if (range) { node = range.startContainer; offset = range.startOffset; }
    } else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(e.clientX, e.clientY);
      if (pos) { node = pos.offsetNode; offset = pos.offset; }
    }
    if (node && span.contains(node)) {
      const before = document.createRange();
      before.selectNodeContents(span);
      before.setEnd(node, offset);
      const full = span.textContent;
      let at = before.toString().length;
      // Caret can land just after the end of a word.
      if (at > 0 && !/[\p{L}\p{N}’']/u.test(full[at] || '') ) at--;
      let a = at, b = at;
      while (a > 0 && !/\s/.test(full[a - 1])) a--;
      while (b < full.length && !/\s/.test(full[b])) b++;
      clicked = full.slice(a, b).trim();
      index = full.slice(0, a).trim().split(/\s+/).filter(Boolean).length;
    }
  } catch (err) { /* fall back below */ }

  const ref = r.b + '.' + r.c + '.' + v;
  const dlg = dialog('Word look · ' + refTextLabel(ref), '<div id="lt-word-result">Loading…</div>');
  const seq = ++wordSeq;
  const result = $('#lt-word-result', dlg);
  try {
    const [kjv, nums, books] = await Promise.all([
      loadPassage(C, ref, 'kjv'),
      fetch('data/strongs/kjv/' + encodeURIComponent(r.b) + '.json').then(r => r.ok ? r.json() : null),
      fetch('data/books.json').then(r => r.json())
    ]);
    const text = kjv[0] ? kjv[0].text : '';
    const words = text.trim().split(/\s+/).filter(Boolean);
    const ns = nums && nums[r.c - 1] && nums[r.c - 1][v - 1] || [];
    const book = books.books.find(b => b.id === r.b);
    const L = book && book.testament === 'OT' ? 'H' : 'G';
    let wi = index;
    if (tr !== 'KJV') {
      const clean = w => String(w || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      wi = words.findIndex(w => clean(w) === clean(clicked));
    }

    async function show(i) {
      const n = i >= 0 ? Number(ns[i] || 0) : 0;
      let html = '<p class="lt-small">' + (tr !== 'KJV' ? 'Original-language matches use the KJV wording. ' : '') + 'KJV: </p><div class="lt-word-list">'
        + words.map((w, j) => '<button type="button" data-lt-word="' + j + '" class="' + (j === i ? 'on' : '') + '"' + (ns[j] ? '' : ' data-plain="1"') + '>' + esc(w) + '</button>').join(' ') + '</div>';
      let entry = null;
      if (n) {
        try {
          const res = await fetch('data/strongs/' + L + '/' + Math.floor(n / 500) + '.json');
          if (res.ok) entry = (await res.json())[n] || null;
        } catch (e) {}
      }
      if (seq !== wordSeq || !dlg.isConnected) return;
      if (entry) {
        const code = L + n;
        html += '<div class="lt-definition"><p class="lt-small">Strong’s ' + code + ' · ' + (L === 'H' ? 'Hebrew' : 'Greek') + '</p>'
          + '<h3><span lang="' + (L === 'H' ? 'he' : 'el') + '">' + esc(entry[0] || '') + '</span> <i>' + esc(entry[1] || '') + '</i></h3>'
          + (entry[2] ? '<p class="lt-small">Pronounced ' + esc(entry[2]) + '</p>' : '')
          + '<p>' + esc(entry[3] || '') + '</p>'
          + '<button type="button" class="dk2-btn" data-lt-addword data-desk-ref="word:' + esc(code) + '" data-desk-study="' + esc((getStudy(drawerStudy) || active()).id) + '" data-desk-thread="' + esc(refTextLabel(ref)) + '">+ Study Desk</button></div>';
        dlg._word = { id: uid('i'), kind: 'word', code, lemma: entry[0] || '', translit: entry[1] || '', gloss: String(entry[3] || ''), text: '', refLabel: refTextLabel(ref), added: Date.now(), note: '', hl: [] };
      } else {
        html += '<p class="lt-definition">' + (i >= 0 && words[i] ? 'No original-language entry is recorded for “' + esc(words[i]) + '”.' : 'Tap a word above.') + '</p>';
        dlg._word = null;
      }
      result.innerHTML = html;
      if (i >= 0 && words[i]) concordanceList(words[i]);
    }

    let lookupSeq = 0;
    function concordanceList(word) {
      const token = ++lookupSeq;
      const terms = (String(word).toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || []);
      if (!terms.length) return;
      const term = terms.join(' ');
      const box = document.createElement('section');
      box.className = 'lt-concordance';
      box.innerHTML = '<h3 class="lt-h">“' + esc(term) + '” in the KJV</h3><div class="lt-concordance-list" aria-live="polite"><p class="lt-small">Searching the KJV…</p></div>';
      result.appendChild(box);
      (async () => {
        try {
          if (!kjvConcordancePromise) {
            kjvConcordancePromise = (async () => {
              const out = new Array(books.books.length);
              let next = 0;
              const worker = async () => {
                while (next < books.books.length) {
                  const k = next++;
                  const b = books.books[k];
                  const data = await C.loadBook('kjv', b.id);
                  out[k] = { b: b.id, ch: data.ch || [] };
                }
              };
              await Promise.all(Array.from({ length: 6 }, worker));
              return out;
            })().catch(e => { kjvConcordancePromise = null; throw e; });
          }
          const all = await kjvConcordancePromise;
          if (!box.isConnected || seq !== wordSeq || token !== lookupSeq) return;
          const special = '$()*+.?[' + String.fromCharCode(92) + ']^' + '{|}' ;
          const escapeRe = x => Array.from(x, ch => special.includes(ch) ? String.fromCharCode(92) + ch : ch).join('');
          const source = terms.map(escapeRe).join("[^\\p{L}\\p{N}]+");
          const re = new RegExp("(?<![\\p{L}\\p{N}])" + source + "(?![\\p{L}\\p{N}])", 'giu');
          const hits = [];
          let occurrences = 0;
          for (const b of all) b.ch.forEach((ch, ci) => (ch || []).forEach((raw, vi) => {
            const text = String(raw || '').replace(/<[^>]*>/g, '').replace(/’/g, "'");
            const matches = [...text.matchAll(re)];
            if (matches.length) {
              occurrences += matches.length;
              hits.push({ b: b.b, c: ci + 1, v: vi + 1, ref: b.b + '.' + (ci + 1) + '.' + (vi + 1), text });
            }
          }));
          const list = $('.lt-concordance-list', box);
          list.innerHTML = '<p class="lt-small">' + occurrences + (occurrences === 1 ? ' occurrence' : ' occurrences') + ' in '
            + hits.length + (hits.length === 1 ? ' verse' : ' verses') + '</p><div class="lt-concordance-items"></div>'
            + '<button type="button" class="dk2-btn" data-lt-more hidden>Show more</button>';
          let shown = 0;
          const items = $('.lt-concordance-items', list), more = $('[data-lt-more]', list);
          const renderMore = () => {
            const chunk = hits.slice(shown, shown + 50);
            items.insertAdjacentHTML('beforeend', chunk.map(h => {
              let out = '', at = 0;
              for (const m of h.text.matchAll(re)) {
                out += esc(h.text.slice(at, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
                at = m.index + m[0].length;
              }
              out += esc(h.text.slice(at));
              return '<article class="lt-xref"><a href="' + esc(href(h.ref)) + '" data-lt-concord="' + esc(h.ref) + '"><b>'
                + esc(C.refLabel(h.b, h.c, h.v)) + ' (KJV)</b></a><p class="lt-small">' + out + '</p></article>';
            }).join(''));
            shown += chunk.length;
            more.hidden = shown >= hits.length;
            more.textContent = 'Show more (' + (hits.length - shown) + ' remaining)';
          };
          renderMore();
          more.onclick = renderMore;
          box.addEventListener('click', ev => {
            const a = ev.target.closest('[data-lt-concord]');
            if (!a) return;
            stop(ev);
            dlg.remove();
            setMode('');
            if (!ssGet('lw.lt.origin')) {
              const el = $('.reader .v[data-v="' + parse(ref).v + '"]', C.view);
              rememberOrigin({ kind: 'reader', label: refTextLabel(ref), ref, anchorTop: el ? el.getBoundingClientRect().top : 120 });
            }
            goToTranslation('KJV');
            jump(a.dataset.ltConcord);
          });
        } catch (e) {
          if (box.isConnected) $('.lt-concordance-list', box).innerHTML = '<p class="lt-small">Could not search the KJV.</p>';
        }
      })();
    }
    dlg.addEventListener('click', ev => {
      const w = ev.target.closest('[data-lt-word]');
      if (w) { show(+w.dataset.ltWord); return; }
      if (ev.target.closest('[data-lt-addword]') && dlg._word) {
        const d = getState(), s = d.studies.find(x => x.id === drawerStudy) || active(d);
        let dup = false;
        changeStudy(s.id, st => {
          if (st.items.some(x => x.kind === 'word' && x.code === dlg._word.code)) { dup = true; return; }
          const sid = st.items.some(x => x.id === drawerSection) ? drawerSection : '';
          st.items.splice(endOf(st.items, sid), 0, dlg._word);
        });
        dlg.remove();
        toast(dup ? 'Word is already in ' + s.name : 'Added word to ' + s.name);
        if (drawerOpen) drawDrawer();
      }
    });
    await show(wi);
  } catch (err) {
    if (dlg.isConnected) result.textContent = 'Could not load the word meanings.';
  }
}

/* ---------- Margin decorations ---------- */
function marginsOf(s) {
  const legacy = Array.isArray(s && s.margins) ? s.margins : [];
  const linked = (s && s.items || []).filter(x => x.kind === 'teaching-note' && x.margin && x.ref);
  return legacy.concat(linked);
}
function marginLabel(m) {
  const p = parse(m.ref);
  return refTextLabel(m.ref) + (m.rangeEnd > p.v ? '–' + m.rangeEnd : '') + (m.translation ? ' (' + m.translation + ')' : '');
}
function saveMarginNote(studyId, sectionId, m) {
  changeStudy(studyId, s => {
    const label = marginLabel(m);
    const item = { ...m, kind: 'teaching-note', margin: true, title: 'Margin thought · ' + label, label, hl: [], note: '' };
    let at = endOf(s.items, sectionId || '');
    // Place the note after a matching passage in the chosen section when present.
    if (sectionId) {
      const start = s.items.findIndex(x => x.id === sectionId);
      for (let i = start + 1; i < at; i++) {
        const x = s.items[i];
        if (x.kind === 'verse' && x.ref && (x.ref === m.ref || x.ref.split('-')[0] === m.ref)) {
          at = i + 1;
          while (at < s.items.length && s.items[at].parentId === x.id) at++;
          break;
        }
      }
    }
    s.items.splice(at, 0, item);
  });
}
function longPressMargin(v) {
  const r = currentReader();
  if (!r) return;
  const n = +v.dataset.v;
  const tr = readerTranslation(v);
  const d = getState();
  const s = d.studies.find(x => x.id === drawerStudy) || active(d);
  drawerStudy = s.id;
  const initial = defaultSection(s);
  try { window.getSelection()?.removeAllRanges(); } catch (e) {}
  drag = null; cancelAnimationFrame(autoScroll); autoScroll = 0;
  const dlg = dialog('Margin thought · ' + C.refLabel(r.b, r.c, n) + ' (' + tr + ')',
    '<div class="lt-two">'
    + field('Study', '<select id="lt-lp-study" class="dk2-input">' + studyOptions(d, s.id) + '</select>')
    + field('Section', '<select id="lt-lp-sec" class="dk2-input">' + sectionOptions(s, initial) + '</select>')
    + '</div>'
    + field('Teaching note', '<textarea id="lt-lp-text" class="dk2-input" rows="4" placeholder="Write a thought for yourself…"></textarea>')
    + '<p class="lt-error" role="alert"></p>'
    + '<p class="lt-small">Saved as a Teaching note linked to this verse and shown in the Reader margin.</p>'
    + '<div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-lp-save">Save teaching note</button></div>');
  $('#lt-lp-study', dlg).onchange = e => {
    const st = getStudy(e.target.value);
    $('#lt-lp-sec', dlg).innerHTML = sectionOptions(st, defaultSection(st));
  };
  $('#lt-lp-save', dlg).onclick = () => {
    const text = $('#lt-lp-text', dlg).value.trim();
    if (!text) { $('.lt-error', dlg).textContent = 'Write something first.'; return; }
    const sid = $('#lt-lp-study', dlg).value;
    saveMarginNote(sid, $('#lt-lp-sec', dlg).value, {
      id: uid('m'), ref: r.b + '.' + r.c + '.' + n, text, translation: tr, added: Date.now()
    });
    dlg.remove();
    suppressLongClickUntil = 0;
    suppressClickUntil = 0;
    decorateReader();
    if (drawerOpen) drawDrawer();
    toast('Saved teaching note to ' + getStudy(sid).name);
  };
}
function decorateReader() {
  const root = $('.reader', C.view);
  const r = currentReader();
  if (!root || !r || standalone()) return;
  $$('.lt-margin', root).forEach(e => e.remove());
  const d = getState();
  for (const s of d.studies) {
    for (const m of marginsOf(s)) {
      const p = parse(m.ref);
      if (p.b !== r.b || p.c !== r.c) continue;
      const matches = $$('.v[data-v="' + p.v + '"]', root);
      const target = matches.find(x => readerTranslation(x) === (m.translation || 'KJV')) || matches[0];
      if (!target) continue;
      const note = document.createElement('aside');
      note.className = 'lt-margin';
      note.innerHTML = '<button type="button" data-lt-mopen="' + esc(s.id) + '|' + esc(m.id) + '"><b>Thought</b> ' + esc(m.text) + '</button>';
      let anchor = target;
      if (target.parentElement && target.parentElement.classList.contains('side')) {
        if (readerTranslation(target) === 'KJV') {
          let next = target.nextElementSibling;
          while (next && !next.matches('.v')) next = next.nextElementSibling;
          if (next) anchor = next;
        }
      }
      while (anchor.nextElementSibling && anchor.nextElementSibling.classList.contains('lt-margin')) anchor = anchor.nextElementSibling;
      anchor.insertAdjacentElement('afterend', note);
    }
  }
}

/* ---------- Selection and dragging ---------- */
let anchorVerse = null;
let autoScroll = 0;

function onPointerDown(e) {
  if (!C || mode !== 'select' || !isRead()) return;
  const v = e.target.closest && e.target.closest('.reader .v[data-v]');
  if (!v || v.classList.contains('empty')) return;
  if (e.button && e.button !== 0) return;
  const tr = readerTranslation(v);
  drag = { type: 'select', start: +v.dataset.v, tr, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
}

function onPointerMove(e) {
  if (!drag) return;
  if (drag.type === 'select') {
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.moved = true;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const v = el && el.closest('.reader .v[data-v]');
    if (v && !v.classList.contains('empty')) setRange(drag.start, +v.dataset.v, drag.tr);
    drag.y = e.clientY;
    if (!autoScroll) autoScroll = requestAnimationFrame(scrollWhileSelecting);
  } else if (drag.type === 'carry') {
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      if (!drawerOpen) openDrawer('outline', { expand: true });
      else if (drawerTab !== 'outline') openDrawer('outline', { expand: true });
      else if (drawerCollapsed) setDrawerCollapsed(false);
      const g = document.createElement('div');
      g.id = 'lt-ghost'; g.textContent = selectionLabel() + ' (' + selection.tr + ')';
      document.body.appendChild(g);
      document.body.classList.add('lt-carrying');
    }
    e.preventDefault();
    const g = $('#lt-ghost');
    if (g) { g.style.left = (e.clientX + 10) + 'px'; g.style.top = (e.clientY + 10) + 'px'; }
    $$('.lt-drop-on').forEach(x => x.classList.remove('lt-drop-on'));
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const drop = el && el.closest('[data-lt-drop]');
    if (drop) drop.classList.add('lt-drop-on');
    const body = $('#lt-drawer .lt-drawer-body');
    if (body) {
      const rect = body.getBoundingClientRect();
      if (e.clientY > rect.bottom - 40 && e.clientY < rect.bottom + 10) body.scrollTop += 12;
      else if (e.clientY < rect.top + 40 && e.clientY > rect.top - 10) body.scrollTop -= 12;
    }
  }
}

function scrollWhileSelecting() {
  autoScroll = 0;
  if (!drag || drag.type !== 'select' || !drag.moved) return;
  if (drag.y < 60) window.scrollBy(0, -10);
  else if (drag.y > window.innerHeight - 150) {
    const bar = $('#lt-bar');
    const limit = bar && !bar.hidden ? bar.getBoundingClientRect().top : window.innerHeight - 70;
    if (drag.y > limit - 25) window.scrollBy(0, 10);
  }
  autoScroll = requestAnimationFrame(scrollWhileSelecting);
}

async function onPointerUp(e) {
  if (!drag) return;
  const d = drag;
  drag = null;
  cancelAnimationFrame(autoScroll); autoScroll = 0;
  if (d.type === 'select') {
    suppressClickUntil = Date.now() + 450;
    if (d.moved) {
      anchorVerse = null;
    } else if (selection && anchorVerse != null && selection.tr === d.tr && selection.a === selection.z) {
      setRange(anchorVerse, d.start, d.tr);
      anchorVerse = null;
    } else {
      anchorVerse = d.start;
      setRange(d.start, d.start, d.tr);
    }
    // Keep the anchor for a single tap.
    drawReaderUI();
    if (drawerOpen && drawerTab === 'xref') drawDrawer();
    else if (drawerOpen) drawDrawer();
    return;
  }
  if (d.type === 'carry') {
    $('#lt-ghost')?.remove();
    $$('.lt-drop-on').forEach(x => x.classList.remove('lt-drop-on'));
    document.body.classList.remove('lt-carrying');
    if (d.moved) {
      suppressClickUntil = Date.now() + 450;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const drop = el && el.closest('[data-lt-drop]');
      if (drop) await addToDrop(drop.dataset.ltDrop);
    } else {
      openDrawer('outline', { expand: true });
    }
  }
}

async function addToDrop(id) {
  if (id === '__start__') {
    // Add to the beginning group, before the first section.
    const d = getState(), s = d.studies.find(x => x.id === drawerStudy) || active(d);
    if (!selection) return;
    const sel = { ...selection };
    try {
      const it = await makePassage(sel.b, sel.c, sel.a, sel.z, sel.tr);
      if (sel.excerpt) it.excerpt = sel.excerpt;
      changeStudy(s.id, st => {
        let i = st.items.findIndex(x => x.kind === 'section');
        if (i < 0) i = st.items.length;
        st.items.splice(i, 0, it);
      });
      emitStudy('study:reader-passage-added', { studyId: s.id, ref: it.ref });
      clearSelection(false); setMode('');
      toast('Added ' + scriptureRef(it) + ' to ' + s.name);
      drawDrawer();
    } catch (e) { toast(e.message); }
    return;
  }
  await addSelection(drawerStudy || active().id, id);
}

/* ---------- Shared desk helpers ---------- */
const getStudy = id => getState().studies.find(s => s.id === id);
const field = (label, control) => '<label class="dk2-field lt-field"><span>' + esc(label) + '</span>' + control + '</label>';

function cloneStudy(orig) {
  const copy = JSON.parse(JSON.stringify(orig));
  const map = new Map();
  copy.id = uid('s');
  copy.items = (copy.items || []).map(it => {
    const id = uid('i');
    map.set(it.id, id);
    return { ...it, id };
  });
  copy.items.forEach(it => { if (it.parentId && map.has(it.parentId)) it.parentId = map.get(it.parentId); });
  if (Array.isArray(copy.margins)) copy.margins = copy.margins.map(m => ({ ...m, id: uid('m') }));
  copy.updated = Date.now();
  delete copy.planKey;
  return copy;
}

function persist(d) {
  const raw = JSON.stringify(d);
  try {
    localStorage.setItem('lw_study_desk', raw);
  } catch (e) {
    throw new Error('This device could not save the study. Free some space or use a smaller study.');
  }
  saveState(d);
}

function storeNew(s, open = true, activate = true) {
  const d = getState();
  d.studies.unshift(s);
  if (activate) d.activeId = s.id;
  persist(d);
  emitStudy('study:created', { id: s.id });
  if (activate) drawerStudy = s.id;
  if (open) location.hash = '#/desk/study/' + encodeURIComponent(s.id);
  else rerender();
  return s;
}

function rerender() {
  if (!C || !isDesk() || /^#\/(?:study-)?desk\/slides\//.test(location.hash)) return;
  const y = window.scrollY;
  deskUI.renderDesk2(C, { getState, saveState });
  window.scrollTo(0, y);
}

function nextDay(day, after = localDate()) {
  if (!day) return localDate();
  const target = day === 'sun' ? 0 : 3;
  const m = String(after).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  do { d.setDate(d.getDate() + 1); } while (d.getDay() !== target);
  return localDate(d);
}
function meetingOf(s) {
  if (s.meeting === 'sun' || s.meeting === 'wed' || s.meeting === 'other') return s.meeting;
  const m = String(s.date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const day = new Date(+m[1], +m[2] - 1, +m[3]).getDay();
    if (day === 0) return 'sun';
    if (day === 3) return 'wed';
  }
  const name = String(s.series || '').toLowerCase();
  if (/\bsun(day)?\b/.test(name)) return 'sun';
  if (/\bwed(nesday)?\b/.test(name)) return 'wed';
  return 'other';
}
const meetingOptions = value => [['sun','Sunday'],['wed','Wednesday'],['other','Other / unscheduled']]
  .map(([k,l]) => '<option value="' + k + '"' + (value === k ? ' selected' : '') + '>' + l + '</option>').join('');
function seriesList() {
  return '<datalist id="lt-series-list">' + [...new Set(getState().studies.map(s => s.series || '').filter(Boolean))]
    .map(s => '<option value="' + esc(s) + '"></option>').join('') + '</datalist>';
}

/* ---------- Illustration and application ---------- */
function slotDialog(studyId, kind, itemId = '', sectionId = '', pointId = '') {
  const s = getStudy(studyId);
  if (!s) return;
  const it = itemId ? s.items.find(x => x.id === itemId) : null;
  const name = kind === 'illustration' ? 'Illustration' : 'Application';
  const dlg = dialog((it ? 'Edit ' : 'Add ') + name.toLowerCase(),
    (it ? '' : field('Section', '<select id="lt-slot-sec" class="dk2-input">' + sectionOptions(s, sectionId) + '</select>'))
    + field('Heading (optional)', '<input id="lt-slot-title" class="dk2-input" value="' + esc(it && it.heading || '') + '">')
    + field(name, '<textarea id="lt-slot-text" class="dk2-input" rows="5" placeholder="' + (kind === 'illustration' ? 'A story or picture that makes the point clear…' : 'What can we do this week because of this passage?') + '">' + esc(it && it.text || '') + '</textarea>')
    + (kind === 'illustration' ? field('Source (optional)', '<input id="lt-slot-source" class="dk2-input" value="' + esc(it && it.source || '') + '">') : '')
    + '<p class="lt-error" role="alert"></p>'
    + '<div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-slot-save">Save ' + name.toLowerCase() + '</button></div>');
  $('#lt-slot-save', dlg).onclick = () => {
    let text = $('#lt-slot-text', dlg).value.trim();
    if (!text) { $('.lt-error', dlg).textContent = 'Write something first.'; return; }
    const heading = $('#lt-slot-title', dlg).value.trim();
    const source = kind === 'illustration' ? $('#lt-slot-source', dlg).value.trim() : '';
    const values = {
      label: name + (heading ? ' · ' + heading : ''),
      heading, source,
      text: text + (source ? '\n— ' + source : '')
    };
    changeStudy(studyId, st => {
      if (it) {
        const cur = st.items.find(x => x.id === it.id);
        if (cur) Object.assign(cur, values, { hl: [] });
      } else {
        const added = { id: uid('i'), kind, ...values, added: Date.now(), note: '', hl: [] };
        const target = $('#lt-slot-sec', dlg).value;
        let at = pointId && target === sectionId ? st.items.findIndex(x => x.id === pointId) : -1;
        if (at >= 0) {
          added.pointId = pointId;
          at++;
          while (at < st.items.length && (st.items[at].kind === 'xref' && st.items[at].parentId === pointId || ['illustration', 'application'].includes(st.items[at].kind))) at++;
        } else at = endOf(st.items, target);
        st.items.splice(at, 0, added);
      }
    });
    dlg.remove();
    rerender();
  };
  if (it && it.source) $('#lt-slot-text', dlg).value = String(it.text || '').replace('\n— ' + it.source, '');
}

/* ---------- Margin thoughts ---------- */
function marginEdit(studyId, id) {
  const s = getStudy(studyId);
  const m = s && marginsOf(s).find(x => x.id === id);
  if (!m) return;
  const dlg = dialog('Margin thought · ' + refTextLabel(m.ref),
    field('Private thought', '<textarea id="lt-medit-text" class="dk2-input" rows="5">' + esc(m.text) + '</textarea>')
    + '<div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-medit-save">Save thought</button></div>');
  $('#lt-medit-save', dlg).onclick = () => {
    const text = $('#lt-medit-text', dlg).value.trim();
    if (!text) return;
    changeStudy(studyId, st => { const x = marginsOf(st).find(y => y.id === id); if (x) x.text = text; });
    dlg.remove(); decorateReader();
    if (drawerOpen) drawDrawer(); else rerender();
  };
}
function deskMargins(studyId) {
  const s = getStudy(studyId);
  if (!s) return;
  const list = marginsOf(s);
  const dlg = dialog('Margin thoughts', (list.length ? list.map(m =>
    '<article class="lt-margin-card"><b>' + esc(refTextLabel(m.ref)) + '</b><p>' + esc(m.text) + '</p>'
    + '<div class="lt-actions"><button type="button" class="dk2-btn" data-dm-edit="' + esc(m.id) + '">Edit</button>'
    + '<button type="button" class="dk2-btn" data-dm-del="' + esc(m.id) + '">Remove</button></div></article>').join('')
    : '<p>No margin thoughts yet. Select verses in the Reader and choose Margin thought.</p>')
    + '<p class="lt-small">Margin thoughts are private. They appear only in the Leader sheet when its notes are included.</p>');
  dlg.addEventListener('click', e => {
    const ed = e.target.closest('[data-dm-edit]');
    const del = e.target.closest('[data-dm-del]');
    if (ed) { dlg.remove(); marginEdit(studyId, ed.dataset.dmEdit); }
    if (del) {
      removeMargin(studyId, del.dataset.dmDel);
      dlg.remove(); deskMargins(studyId);
    }
  });
}
function removeMargin(studyId, id) {
  let removed = null, at = -1, legacy = false;
  changeStudy(studyId, s => {
    at = (s.margins || []).findIndex(m => m.id === id);
    if (at >= 0) { legacy = true; removed = s.margins.splice(at, 1)[0]; return; }
    at = s.items.findIndex(m => m.id === id && m.margin);
    if (at >= 0) removed = s.items.splice(at, 1)[0];
  });
  decorateReader();
  if (removed) deskUI.undoToast('Removed margin thought', () => {
    changeStudy(studyId, s => {
      const list = legacy ? (s.margins = s.margins || []) : s.items;
      list.splice(Math.min(at, list.length), 0, removed);
    });
    decorateReader();
    if (drawerOpen) drawDrawer(); else rerender();
  });
}

/* ---------- Message clock ---------- */
function elapsedClock() {
  return clock.elapsed + (clock.running ? Date.now() - clock.started : 0);
}
function timeText(ms) {
  const sign = ms < 0 ? '+' : '';
  const total = Math.ceil(Math.abs(ms) / 1000);
  const h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), sec = total % 60;
  return sign + (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(sec).padStart(2, '0');
}
function clockHost() {
  return document.body;
}
function openClock(studyId) {
  if (document.querySelector('.dk2-slides')) {
    document.dispatchEvent(new CustomEvent('lw-open-speaker'));
    return;
  }
  const s = getStudy(studyId);
  if (!s) return;
  if (clock.studyId !== studyId) {
    const runningOld = false;
    clock.studyId = studyId; clock.running = runningOld; clock.elapsed = 0;
    clock.minutes = Math.max(1, Number(s.minutes) || 30);
  }
  let el = $('#lt-clock');
  if (!el) {
    el = document.createElement('section');
    el.id = 'lt-clock'; el.setAttribute('aria-label', 'Message clock');
  }
  const host = clockHost();
  host.appendChild(el);
  const sections = s.items.filter(x => x.kind === 'section');
  el.innerHTML = '<div class="lt-drawer-head"><h2>Message clock</h2><button type="button" class="lt-x" data-clock="close" aria-label="Close message clock">' + X + '</button></div>'
    + '<div class="lt-clock-time" id="lt-clock-time" role="timer"></div>'
    + '<div class="lt-clock-status lt-small" id="lt-clock-status" aria-live="polite"></div>'
    + '<div class="lt-actions"><button type="button" class="dk2-btn gold" data-clock="toggle"></button>'
    + '<button type="button" class="dk2-btn" data-clock="reset">Reset</button>'
    + '<label class="lt-minutes"><input type="number" min="1" max="600" id="lt-clock-min" class="dk2-input" value="' + clock.minutes + '" aria-label="Message length in minutes"> min</label></div>'
    + (sections.length ? '<details class="lt-timing"><summary>Time per section</summary>'
      + sections.map(x => '<label class="lt-time-row"><span>' + esc(x.title || 'Section') + '</span><input type="number" class="dk2-input" min="0" max="600" value="' + esc(x.minutes || '') + '" data-clock-sec="' + esc(x.id) + '" aria-label="Minutes for ' + esc(x.title || 'Section') + '"></label>').join('')
      + '</details>' : '');
  $('#lt-clock-min', el).onchange = e => {
    const n = Math.min(600, Math.max(1, Math.round(Number(e.target.value) || 30)));
    e.target.value = n; clock.minutes = n;
    changeStudy(studyId, st => { st.minutes = n; });
    tickClock();
  };
  $$('[data-clock-sec]', el).forEach(inp => inp.onchange = () => {
    const n = Math.min(600, Math.max(0, Number(inp.value) || 0));
    changeStudy(studyId, st => { const x = st.items.find(i => i.id === inp.dataset.clockSec); if (x) x.minutes = n; });
    tickClock();
  });
  el.onclick = e => {
    const b = e.target.closest('[data-clock]');
    if (!b) return;
    const a = b.dataset.clock;
    if (a === 'close') { el.remove(); return; }
    if (a === 'toggle') {
      if (clock.running) { clock.elapsed = elapsedClock(); clock.running = false; }
      else { clock.started = Date.now(); clock.running = true; }
    }
    if (a === 'reset') { clock.elapsed = 0; clock.started = Date.now(); clock.running = false; }
    tickClock();
  };
  if (!clock.timer) clock.timer = setInterval(tickClock, 250);
  tickClock();
}
function tickClock() {
  const el = $('#lt-clock');
  if (!el) {
    if (!clock.running && clock.timer) { clearInterval(clock.timer); clock.timer = 0; }
    return;
  }
  if (document.querySelector('.dk2-slides')) { el.remove(); return; }
  const host = clockHost();
  if (el.parentElement !== host) host.appendChild(el);
  const used = elapsedClock();
  const remaining = clock.minutes * 60000 - used;
  const t = $('#lt-clock-time', el);
  // Use floor for elapsed overtime so +1 second appears after a full second.
  t.textContent = remaining >= 0 ? timeText(remaining) : '+' + timeText(Math.floor(-remaining / 1000) * 1000);
  el.classList.toggle('lt-over', remaining < 0);
  el.classList.toggle('lt-warn', remaining >= 0 && remaining <= Math.min(300000, clock.minutes * 12000));
  let status = remaining < 0 ? 'Over time' : clock.running ? 'Time remaining' : used ? 'Paused' : 'Ready';
  const s = clockCache(clock.studyId);
  if (s) {
    let sum = 0;
    for (const sec of s.items.filter(x => x.kind === 'section' && Number(x.minutes) > 0)) {
      sum += Number(sec.minutes) * 60000;
      if (used < sum) { status += ' · ' + (sec.title || 'Section') + ' (' + timeText(sum - used) + ')'; break; }
    }
  }
  const st = $('#lt-clock-status', el);
  if (st.textContent !== status) st.textContent = status;
  const b = $('[data-clock="toggle"]', el);
  const label = clock.running ? 'Pause' : used ? 'Resume' : 'Start';
  if (b.textContent !== label) b.textContent = label;
}
let clockRaw = null, clockStudy = null;
function clockCache(id) {
  const raw = localStorage.getItem('lw_study_desk') + '|' + id;
  if (raw !== clockRaw) { clockRaw = raw; clockStudy = getStudy(id); }
  return clockStudy;
}

/* ---------- Series shelf ---------- */
let shelfDay = 'all';
function seriesDialog(studyId = '', duplicate = false, presetDay = '') {
  const orig = studyId ? getStudy(studyId) : null;
  const day = presetDay || (orig ? meetingOf(orig) : 'sun');
  let date = orig && !duplicate ? (orig.date || '') : '';
  if (!date && day !== 'other') date = nextDay(day);
  if (duplicate && orig) {
    const base = orig.date && orig.date >= localDate() ? orig.date : localDate();
    date = day === 'other' ? localDate() : nextDay(day, base);
  }
  const title = duplicate ? 'Duplicate as a study' : orig ? 'Series and day' : 'New series study';
  const dlg = dialog(title, seriesList()
    + field('Study title', '<input id="lt-ser-name" class="dk2-input" value="' + esc(orig ? duplicate ? copyStudyName(orig.name, getState().studies) : orig.name : '') + '" placeholder="Study title">')
    + field('Series', '<input id="lt-ser-series" class="dk2-input" list="lt-series-list" value="' + esc(orig ? orig.series : '') + '" placeholder="Series name">')
    + '<div class="lt-two">' + field('Day', '<select id="lt-ser-day" class="dk2-input">' + meetingOptions(day) + '</select>')
    + field('Date', '<input id="lt-ser-daydate" type="date" class="dk2-input" value="' + esc(date) + '">') + '</div>'
    + '<p class="lt-error" role="alert"></p><div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-ser-save">'
    + (duplicate ? 'Create copy' : orig ? 'Save' : 'Create study') + '</button></div>');
  const dayEl = $('#lt-ser-day', dlg), dateEl = $('#lt-ser-daydate', dlg);
  dayEl.onchange = () => {
    if (dayEl.value !== 'other') {
      const base = duplicate && orig && orig.date && orig.date >= localDate() ? orig.date : localDate();
      dateEl.value = nextDay(dayEl.value, base);
    }
  };
  dateEl.onchange = () => {
    if (!dateEl.value) return;
    dayEl.value = meetingOf({ date: dateEl.value, series: '' });
  };
  $('#lt-ser-save', dlg).onclick = () => {
    const name = $('#lt-ser-name', dlg).value.trim();
    if (!name) { $('.lt-error', dlg).textContent = 'Enter a study title.'; return; }
    const values = { name, series: $('#lt-ser-series', dlg).value.trim(), meeting: dayEl.value, date: dateEl.value };
    try {
      if (orig && !duplicate) {
        changeStudy(orig.id, s => Object.assign(s, values));
        dlg.remove(); rerender();
      } else {
        const s = duplicate ? Object.assign(cloneStudy(orig), values) : {
          id: uid('s'), subtitle: '', speaker: '', coverSceneId: '', updated: Date.now(),
          items: [{ id: uid('sec'), kind: 'section', title: 'Opening', sceneId: '', note: '', hl: [] }],
          ...values
        };
        dlg.remove();
        if (duplicate) {
          // Replace the current editor entry so Back still returns to the shelf.
          storeNew(s, false);
          if (/^#\/(?:study-)?desk\/study\//.test(location.hash)) deskUI.navigateReplace('#/desk/study/' + encodeURIComponent(s.id));
          else location.hash = '#/desk/study/' + encodeURIComponent(s.id);
        } else storeNew(s, true);
      }
    } catch (e) { toast(e.message); }
  };
}

let shelfPairs = false;
function weekStart(date) {
  const m = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  d.setDate(d.getDate() - d.getDay());
  return localDate(d);
}
function renderPairs(shelf) {
  let box = $('#lt-pairs', shelf);
  if (!box) {
    box = document.createElement('div');
    box.id = 'lt-pairs';
    $('#lt-shelf-tools', shelf).insertAdjacentElement('afterend', box);
  }
  box.hidden = !shelfPairs;
  $$('.dk2-series-group', shelf).forEach(g => g.classList.toggle('lt-pairs-hidden', shelfPairs));
  const toggle = $('[data-lt-pairs]', shelf);
  if (toggle) {
    toggle.classList.toggle('on', shelfPairs);
    toggle.setAttribute('aria-pressed', String(shelfPairs));
  }
  if (!shelfPairs) { box.innerHTML = ''; return; }

  const groups = new Map();
  for (const card of $$('.dk2-scard', shelf)) {
    if (card.hidden) continue;
    const s = getStudy(card.dataset.sid);
    if (!s) continue;
    const day = meetingOf(s);
    if (day !== 'sun' && day !== 'wed') continue;
    const key = (s.series || '').trim() || 'Individual studies';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  const cardHtml = s => {
    if (!s) return '<div class="lt-pair-empty">No study</div>';
    const first = s.items.find(x => ['verse','fill-in'].includes(x.kind) && x.ref);
    return '<a class="lt-pair-card" href="#/desk/study/' + encodeURIComponent(s.id) + '"><b>' + esc(s.name) + '</b>'
      + '<span>' + esc(s.date ? formatDate(s.date, true) : 'No date') + '</span>'
      + (first ? '<span>' + esc(scriptureRef(first)) + '</span>' : '') + '</a>';
  };
  let html = '';
  for (const [name, list] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
    const rows = new Map();
    const undated = { sun: [], wed: [] };
    list.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    for (const s of list) {
      const day = meetingOf(s), week = weekStart(s.date);
      if (!week) { undated[day].push(s); continue; }
      if (!rows.has(week)) rows.set(week, []);
      let row = rows.get(week).find(r => !r[day]);
      if (!row) { row = {}; rows.get(week).push(row); }
      row[day] = s;
    }
    const all = [...rows.entries()].sort((a, b) => a[0].localeCompare(b[0])).flatMap(x => x[1]);
    for (let i = 0; i < Math.max(undated.sun.length, undated.wed.length); i++) all.push({ sun: undated.sun[i], wed: undated.wed[i] });
    html += '<section class="lt-pair-series"><h2>' + esc(name) + '</h2>'
      + '<div class="lt-pair-grid"><h3>Sunday</h3><h3>Wednesday</h3>'
      + all.map(r => cardHtml(r.sun) + cardHtml(r.wed)).join('') + '</div></section>';
  }
  box.innerHTML = html || '<p class="lt-small">No Sunday or Wednesday studies here yet.</p>';
}

function shelfFilter() {
  const filter = $('#lt-shelf-filter');
  if (!filter) return;
  // Remove the cached full list only when the shelf itself is replaced.
  $$('.dk2-scard', C.view).forEach(card => {
    const s = getStudy(card.dataset.sid);
    card.hidden = !!s && shelfDay !== 'all' && meetingOf(s) !== shelfDay;
  });
  $$('.dk2-series-group', C.view).forEach(g => {
    const visible = $$('.dk2-scard', g).filter(c => !c.hidden);
    g.hidden = visible.length === 0;
    const count = $('.dk2-series-hd > span', g);
    if (count) count.textContent = visible.length;
  });
  $$('[data-lt-day]', filter).forEach(b => {
    const on = b.dataset.ltDay === shelfDay;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
  const empty = $('#lt-shelf-empty');
  if (empty) empty.hidden = $$('.dk2-scard', C.view).some(c => !c.hidden);
  const shelf = $('.dk2-shelf', C.view);
  if (shelf) renderPairs(shelf);
}

/* ---------- Reading plan hook ---------- */
let booksPromise = null;
function knownBooks() {
  if (!booksPromise) booksPromise = fetch('data/books.json').then(r => r.json())
    .then(d => new Set(d.books.map(b => b.id)))
    .catch(e => { booksPromise = null; throw e; });
  return booksPromise;
}
function normalizePlanRef(x) {
  if (Array.isArray(x)) {
    const [b, c, a, z] = x;
    if (!b || !c) return null;
    return { b: String(b), c: +c, a: a == null ? 1 : +a, z: a == null ? null : +(z == null ? a : z) };
  }
  if (x && typeof x === 'object') {
    if (Array.isArray(x.r)) return normalizePlanRef(x.r);
    if (x.ref) return normalizePlanRef(x.ref);
    const b = x.b || x.book;
    const c = x.c || x.chapter;
    if (!b || !c) return null;
    const a = x.v1 ?? x.v ?? x.verse ?? null;
    return { b: String(b), c: +c, a: a == null ? 1 : +a, z: a == null ? null : +(x.v2 ?? x.end ?? a) };
  }
  if (typeof x === 'string') {
    const str = x.trim().replace(/^#\/read\//, '#/');
    const route = str.match(/^#\/([^/]+)\/(\d+)(?:\/(\d+)(?:-(\d+))?)?$/);
    if (route) return { b: decodeURIComponent(route[1]), c: +route[2], a: +(route[3] || 1), z: route[3] ? +(route[4] || route[3]) : null };
    const m = str.match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:[.:](\d+)(?:-(?:[1-3]?[A-Za-z]+\.\d+\.)?(?:\d+\.)?(\d+))?)?$/);
    // Handled below; cross-chapter ranges are split by caller if needed.
    const cross = str.match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)-(?:([1-3]?[A-Za-z]+)\.)?(\d+)\.(\d+)$/);
    if (cross && (!cross[4] || cross[4] === cross[1])) return { b: cross[1], c: +cross[2], a: +cross[3], c2: +cross[5], z: +cross[6] };
    if (m) {
      const end = str.match(/^\S+?\.\d+[.:]\d+-(\d+)$/);
      return { b: m[1], c: +m[2], a: +(m[3] || 1), z: m[3] ? +(end ? end[1] : m[3]) : null };
    }
    const human = deskUI.parseBulkRefTokens(str);
    if (!human.invalid.length && human.results.length === 1) {
      const r = human.results[0];
      return { b: r.b, c: r.c, a: r.v1, z: r.whole ? null : r.v2 };
    }
  }
  return null;
}

const planPending = new Map();
async function buildFromPlan(day, options = {}) {
  try {
    if (!day) return { ok: false, error: 'No reading plan day was given.' };
    let info = typeof day === 'object' && !Array.isArray(day) ? day : {};
    let refs;
    if (typeof day === 'string') refs = [day];
    else if (Array.isArray(day)) refs = typeof day[0] === 'string' && typeof day[1] === 'number' ? [day] : day;
    else if (typeof day === 'number') {
      const data = await fetch('data/books.json').then(r => r.json());
      const all = [];
      data.books.forEach(b => { for (let c = 1; c <= b.chapters; c++) all.push([b.id, c]); });
      const d = day - 1;
      if (!Number.isInteger(day) || d < 0 || d > 364) throw new Error('Choose a reading plan day from 1 to 365.');
      refs = all.slice(Math.floor(d * all.length / 365), Math.floor((d + 1) * all.length / 365));
      info = { day };
    } else {
      refs = day.refs || day.r || day.readings || day.passages || day.chapters || day.chs || day.ref;
      if (refs && typeof refs === 'string') refs = [refs];
      if (Array.isArray(refs) && typeof refs[0] === 'string' && typeof refs[1] === 'number') refs = [refs];
      if (!refs && (day.b || day.book) && (day.c || day.chapter)) refs = [day];
    }
    if (!Array.isArray(refs) || !refs.length) throw new Error('This reading plan day has no passages.');
    if (refs.length > 30) throw new Error('Choose fewer passages for one study.');
    const tr = String(options.translation || info.translation || (C.trans && C.trans() === 'bsb' ? 'BSB' : 'KJV')).toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
    const books = await knownBooks();
    const passages = [];
    for (const raw of refs) {
      const p = normalizePlanRef(raw);
      if (!p || !books.has(p.b) || !Number.isInteger(p.c) || p.c < 1) throw new Error('This reading plan day has a passage that could not be read.');
      const book = await C.loadBook(tr.toLowerCase(), p.b);
      const lastChapter = p.c2 || p.c;
      for (let c = p.c; c <= lastChapter; c++) {
        const ch = book && book.ch && book.ch[c - 1];
        if (!ch) throw new Error('Could not load this passage in ' + tr + '.');
        const a = c === p.c ? p.a : 1;
        const z = c === lastChapter && p.z != null ? p.z : ch.length;
        if (!Number.isInteger(a) || !Number.isInteger(z) || a < 1 || z < a || a > ch.length || z > ch.length) throw new Error('This reading plan passage is outside the chapter.');
        const it = await makePassage(p.b, c, a, z, tr);
        if (!passages.some(x => x.ref === it.ref)) passages.push(it);
      }
    }
    const title = String(info.title || info.name || (typeof info.day === 'number' ? 'Reading plan · Day ' + info.day : passages.map(p => p.label).slice(0, 2).join('; ')));
    const key = String(info.planId || info.plan || '') + '|' + String(info.id ?? info.day ?? '') + '|' + tr + '|' + passages.map(p => p.ref).join(',');
    const givenDate = options.date ?? info.date ?? info.teachingDate;
    let date = localDate();
    if (givenDate != null && givenDate !== '') {
      if (givenDate instanceof Date && !Number.isNaN(givenDate.getTime())) date = localDate(givenDate);
      else if (typeof givenDate === 'string' && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(givenDate)) {
        date = givenDate.slice(0, 10);
        const [y, m, d] = date.split('-').map(Number);
        const check = new Date(y, m - 1, d);
        if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) throw new Error('This reading plan date is not valid.');
      } else throw new Error('This reading plan date is not valid.');
    }
    const existing = !options.newCopy && getState().studies.find(s => s.planKey === key);
    if (existing) {
      if (givenDate != null && givenDate !== '' && existing.date !== date) {
        changeStudy(existing.id, st => { st.date = date; });
        rerender();
      }
      if (options.open) location.hash = '#/desk/study/' + encodeURIComponent(existing.id);
      return { ok: true, id: existing.id, existing: true, name: existing.name };
    }
    const section = (title, extra = {}) => ({ id: uid('sec'), kind: 'section', title, sceneId: '', note: '', hl: [], ...extra });
    const study = {
      id: uid('s'), name: title, subtitle: '', date, speaker: '',
      series: String(options.series || info.planTitle || ''), coverSceneId: '', updated: Date.now(), planKey: key,
      items: [
        section('Scripture'), ...passages,
        section('Teaching points'),
        section('Application')
      ]
    };
    storeNew(study, !!options.open, !!options.open);
    if (!options.open) toast('Created study: ' + study.name);
    return { ok: true, id: study.id, existing: false, name: study.name };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Could not create a study from this day.' };
  }
}
function addFromPlan(day, options = {}) {
  try {
    const k = JSON.stringify([day, options]);
    if (planPending.has(k)) return planPending.get(k);
    const p = buildFromPlan(day, options || {}).finally(() => planPending.delete(k));
    planPending.set(k, p);
    return p;
  } catch (e) {
    return Promise.resolve({ ok: false, error: 'Could not read this plan day.' });
  }
}
function planButton(day, options = {}) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dk2-btn'; b.textContent = 'Teach this';
  b.dataset.ltPlan = '';
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true;
    const res = await addFromPlan(day, { ...options, open: true });
    b.disabled = false;
    if (!res.ok) toast(res.error);
  });
  return b;
}

/* ---------- Ready check ---------- */
let readyClosing = false;
function readiness(s) {
  const checks = [];
  const add = (ok, text, opts = {}) => checks.push({ ok: !!ok, text, ...opts });
  add(String(s.name || '').trim() && !/^(Untitled Study|New Study)$/.test(String(s.name).trim()), 'Study has a title', { required: true });
  add(!!s.date, 'Study has a date');
  const scripture = s.items.filter(x => ['verse','xref','fill-in'].includes(x.kind));
  add(scripture.length, 'Includes Scripture', { required: true });
  const missing = scripture.filter(x => !x.ref || !String(x.text || '').trim());
  add(!missing.length, missing.length ? missing.length + ' Scripture block(s) missing text or reference' : 'All Scripture blocks have text', { required: true, item: missing[0]?.id });
  const fills = s.items.filter(x => x.kind === 'fill-in');
  if (fills.length) {
    const bad = fills.filter(x => !validFill(x));
    add(!bad.length, bad.length ? bad.length + ' fill-in block(s) need blanks' : 'Fill-in blanks have an answer key', { required: true, item: bad[0]?.id });
  }
  const empty = s.items.filter((x, i) => {
    if (x.kind === 'section') {
      if (x.templateSection) return false;
      return !s.items[i + 1] || s.items[i + 1].kind === 'section';
    }
    return ['teaching-note','note','illustration','application'].includes(x.kind) && !String(x.text || '').trim();
  });
  add(!empty.length, empty.length ? empty.length + ' empty section(s) or block(s)' : 'No unfinished sections or blocks', { item: empty[0]?.id });
  const hasIllustration = s.items.some(x => x.kind === 'illustration' && String(x.text || '').trim());
  const hasApplication = s.items.some(x => x.kind === 'application' && String(x.text || '').trim());
  add(hasIllustration, 'Includes an illustration', { action: 'illustration' });
  add(hasApplication, 'Includes an application', { action: 'application' });
  const minutes = s.items.filter(x => x.kind === 'section').reduce((n, x) => n + (Number(x.minutes) || 0), 0);
  add(minutes <= (Number(s.minutes) || 30), minutes > (Number(s.minutes) || 30)
    ? 'Sections take ' + minutes + ' minutes, longer than the message length of ' + (Number(s.minutes) || 30)
    : 'Section timing fits the message length', { action: 'clock' });
  return checks;
}
function readyCheck(studyId) {
  const s = getStudy(studyId);
  if (!s) return;
  const checks = readiness(s);
  const manual = [
    ['scripture','Read through the Scripture in the chosen translation'],
    ['slides','Review the slides'],
    ['handout','Check what the handout will share']
  ];
  const done = s.readyChecks || {};
  const needed = checks.filter(c => !c.ok);
  const dlg = dialog('Ready check', '<p><b>' + (needed.length ? needed.filter(c => c.required).length
      ? 'Fix the required items before teaching.' : 'Ready to teach. Review the suggestions below.'
      : 'Everything is ready.') + '</b></p>'
    + '<ul class="lt-checks">' + checks.map((c, i) => '<li class="' + (c.ok ? 'ok' : c.required ? 'bad' : 'warn') + '"><span aria-hidden="true">' + (c.ok ? '✓' : '!') + '</span><span class="lt-check-text">' + esc(c.text)
    + (!c.ok ? '<small>' + (c.required ? 'Required' : 'Suggestion') + '</small>' : '') + '</span>'
    + (!c.ok && (c.item || c.action) ? '<button type="button" class="dk2-btn lt-mini" data-ready-fix="' + i + '">Fix</button>' : '') + '</li>').join('') + '</ul>'
    + '<h3 class="lt-h">Before you begin</h3>'
    + manual.map(([k,l]) => '<label class="dk2-check lt-manual"><input type="checkbox" data-ready-manual="' + k + '"' + (done[k] ? ' checked' : '') + '> ' + l + '</label>').join('')
    + '<div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-ready-slides">Open Slides</button><button type="button" class="dk2-btn" id="lt-ready-export">Export</button></div>');
  const reportReady = () => {
    const cur = getStudy(studyId);
    if (!cur) return;
    const required = readiness(cur).filter(c => c.required).every(c => c.ok);
    if (required && manual.every(([k]) => cur.readyChecks && cur.readyChecks[k])) emitStudy('study:ready', { studyId });
  };
  dlg.addEventListener('change', e => {
    const k = e.target.dataset.readyManual;
    if (k) {
      try {
        changeStudy(studyId, st => { st.readyChecks = { ...(st.readyChecks || {}), [k]: e.target.checked }; });
      } catch (err) { toast(err.message || 'Could not save this change.'); return; }
      reportReady();
    }
  });
  reportReady();
  dlg.addEventListener('click', e => {
    const fix = e.target.closest('[data-ready-fix]');
    if (fix) {
      const c = checks[+fix.dataset.readyFix];
      dlg.remove();
      if (c.item) focusItem(c.item);
      else if (c.action === 'clock') openClock(studyId);
      else slotDialog(studyId, c.action);
    }
    if (e.target.closest('#lt-ready-slides')) { dlg.remove(); location.hash = '#/desk/slides/' + encodeURIComponent(studyId); }
    if (e.target.closest('#lt-ready-export')) { dlg.remove(); openExports(studyId); }
  });
}
function focusItem(id) {
  const card = $$('#dk2-list > [data-id]', C.view).find(x => x.dataset.id === id);
  if (card) {
    card.scrollIntoView({ block: 'center' });
    card.classList.add('lt-focus');
    setTimeout(() => card.classList.remove('lt-focus'), 1800);
  }
}
function openExports(id) {
  closeOnePanel();
  deskUI.openExportModal(C, { getState, saveState }, id);
}

/* ---------- Local handoff ---------- */
async function encodeStudy(s) {
  const payload = JSON.stringify({ format: 'living-word-study', version: 1, study: s });
  let bytes = new TextEncoder().encode(payload), prefix = 'j.';
  if (typeof CompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    prefix = 'z.';
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return prefix + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function decodeStudy(code) {
  if (typeof code !== 'string' || code.length > 3000000) throw new Error('This handoff link is too large.');
  const prefix = code.slice(0, 2);
  if (prefix !== 'z.' && prefix !== 'j.') throw new Error('This is not a Living Word handoff link.');
  let bytes;
  try {
    const b64 = code.slice(2).replace(/-/g, '+').replace(/_/g, '/');
    bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  } catch (e) { throw new Error('This handoff link is incomplete or damaged.'); }
  if (prefix === 'z.') {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open compressed links. Use the handoff file instead.');
    const readerStream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks = []; let size = 0;
    try {
      while (true) {
        const { done, value } = await readerStream.read();
        if (done) break;
        size += value.length;
        if (size > 2000000) { readerStream.cancel(); throw new Error('too large'); }
        chunks.push(value);
      }
    } catch (e) { throw new Error('This handoff link is damaged or too large.'); }
    bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function validateTransfer(data) {
  if (!data || data.format !== 'living-word-study' || data.version !== 1 || !data.study || typeof data.study !== 'object') throw new Error('This is not a supported Living Word study file.');
  const s = data.study;
  if (typeof s.name !== 'string' || !Array.isArray(s.items) || s.items.length > 2000) throw new Error('The study file is damaged.');
  const ids = new Set();
  for (const it of s.items) {
    if (!it || typeof it !== 'object' || Array.isArray(it) || typeof it.id !== 'string' || typeof it.kind !== 'string' || ids.has(it.id)) throw new Error('The study file contains an invalid block.');
    ids.add(it.id);
    for (const k of ['text','label','ref','title','note','gloss','excerpt','code','lemma','translit','hint','sceneId','heading','source']) {
      if (it[k] != null && typeof it[k] !== 'string') throw new Error('The study file contains an invalid block.');
    }
    if (it.segments != null && (!Array.isArray(it.segments) || it.segments.some(g => !g || typeof g !== 'object' ||
      (g.blank ? typeof g.blank.KJV !== 'string' : typeof g.KJV !== 'string')))) throw new Error('The study file contains an invalid fill-in.');
    if (it.suggestedBlocks != null && !Array.isArray(it.suggestedBlocks)) throw new Error('The study file contains an invalid section.');
  }
  for (const k of ['subtitle','date','speaker','series','coverSceneId']) {
    if (s[k] != null && typeof s[k] !== 'string') throw new Error('The study file is damaged.');
  }
  if (s.margins != null && (!Array.isArray(s.margins) || s.margins.some(m => !m || typeof m.id !== 'string' || typeof m.ref !== 'string' || typeof m.text !== 'string'))) throw new Error('The study file contains an invalid margin thought.');
  // Reject prototype-polluting keys at every depth.
  const walk = (v, depth = 0) => {
    if (depth > 30) throw new Error('The study file is too complex.');
    if (v && typeof v === 'object') for (const k of Object.keys(v)) {
      if (['__proto__','constructor','prototype'].includes(k)) throw new Error('The study file is damaged.');
      walk(v[k], depth + 1);
    }
  };
  walk(s);
  return JSON.parse(JSON.stringify(s));
}
function confirmImport(data) {
  const s = validateTransfer(data);
  const existing = getStudy(s.id);
  const dlg = dialog('Import study', '<h3>' + esc(s.name) + '</h3><p class="lt-small">' + s.items.length + ' outline items'
    + (Array.isArray(s.margins) && s.margins.length ? ' · ' + s.margins.length + ' private margin thoughts' : '') + '</p>'
    + (existing ? '<p>This study is already on this device. Importing creates a separate copy and keeps your existing study.</p>' : '<p>It will be added to this device. Your other studies stay as they are.</p>')
    + '<p class="lt-error" role="alert"></p><div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-import-confirm">Import study</button><button type="button" class="dk2-btn" data-mclose>Cancel</button></div>');
  $('#lt-import-confirm', dlg).onclick = () => {
    try {
      const same = getStudy(s.id);
      const copy = same ? cloneStudy(s) : s;
      if (same) copy.name = s.name + ' (Imported)';
      // Use only safe route identifiers.
      if (!/^[\w-]+$/.test(String(copy.id || ''))) {
        const safe = cloneStudy(copy);
        Object.assign(copy, safe);
      }
      copy.updated = Date.now();
      const d = getState();
      d.studies.unshift(copy); d.activeId = copy.id;
      persist(d);
      emitStudy('study:created', { id: copy.id });
      dlg.remove();
      toast('Imported ' + copy.name);
      const target = '#/desk/study/' + encodeURIComponent(copy.id);
      if (location.hash.startsWith('#/desk/handoff/')) location.replace(target);
      else location.hash = target;
    } catch (e) { $('.lt-error', dlg).textContent = e.message; }
  };
}
async function handoffDialog(studyId = '', error = '') {
  const s = studyId ? getStudy(studyId) : null;
  const dlg = dialog(s ? 'Move study to another device' : 'Import a study',
    (s ? '<p class="lt-small">A handoff file or link includes the whole study, including private teaching notes and margin thoughts. Nothing is uploaded.</p>'
      + '<div class="lt-actions"><button type="button" class="dk2-btn gold" id="lt-save-file">Save study file</button><button type="button" class="dk2-btn" id="lt-make-link">Create handoff link</button></div>'
      + '<div id="lt-link-area" hidden><label class="dk2-field lt-field"><span>Handoff link</span><textarea id="lt-link" class="dk2-input" rows="3" readonly></textarea></label>'
      + '<p class="lt-small" id="lt-link-note"></p><div class="lt-actions"><button type="button" class="dk2-btn" id="lt-copy-link">Copy link</button></div></div><hr class="lt-hr">' : '')
    + field('Open a study file', '<input type="file" id="lt-import-file" accept=".json,.lwstudy,application/json" class="dk2-input">')
    + field('Or paste a handoff link', '<textarea id="lt-import-link" class="dk2-input" rows="2" placeholder="Paste a handoff link"></textarea>')
    + '<div class="lt-actions"><button type="button" class="dk2-btn" id="lt-import-link-go">Read link</button></div>'
    + '<p class="lt-error" role="alert">' + esc(error) + '</p>');
  const fail = e => { $('.lt-error', dlg).textContent = e instanceof SyntaxError ? 'The study data is incomplete or damaged.' : (e.message || 'Could not open this study.'); };
  if (s) {
    $('#lt-save-file', dlg).onclick = () => {
      const cur = getStudy(studyId);
      if (!cur) return;
      const blob = new Blob([JSON.stringify({ format: 'living-word-study', version: 1, study: cur }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (cur.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'study') + '.lwstudy.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000);
      emitStudy('study:handoff-created', { studyId, method: 'file' });
    };
    $('#lt-make-link', dlg).onclick = async () => {
      try {
        const cur = getStudy(studyId);
        const link = location.origin + location.pathname + '#/desk/handoff/' + await encodeStudy(cur);
        $('#lt-link', dlg).value = link;
        $('#lt-link-area', dlg).hidden = false;
        emitStudy('study:handoff-created', { studyId, method: 'link' });
        $('#lt-link-note', dlg).textContent = link.length > 8000
          ? 'This study makes a very long link. The study file is more reliable for this study.'
          : 'Open this link on your other device. The study is stored inside the link itself.';
      } catch (e) { fail(e); }
    };
    $('#lt-copy-link', dlg).onclick = async () => {
      const ta = $('#lt-link', dlg);
      try { await navigator.clipboard.writeText(ta.value); toast('Copied handoff link'); }
      catch (e) { ta.focus(); ta.select(); toast('Link selected. Copy it to share.'); }
    };
  }
  $('#lt-import-file', dlg).onchange = async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      if (f.size > 2000000) throw new Error('This study file is too large.');
      const data = JSON.parse(await f.text());
      validateTransfer(data);
      dlg.remove(); confirmImport(data);
    } catch (err) { fail(err); e.target.value = ''; }
  };
  $('#lt-import-link-go', dlg).onclick = async () => {
    try {
      const value = $('#lt-import-link', dlg).value.trim();
      const m = value.match(/#\/(?:study-)?desk\/handoff\/([A-Za-z0-9_.-]+)$/);
      if (!m) throw new Error('Paste a complete Living Word handoff link.');
      const data = await decodeStudy(m[1]);
      validateTransfer(data);
      dlg.remove(); confirmImport(data);
    } catch (e) { fail(e); }
  };
}
let lastHandoff = '';
async function checkHandoffRoute() {
  const m = location.hash.match(/^#\/(?:study-)?desk\/handoff\/(.*)$/);
  if (!m) { lastHandoff = ''; return; }
  if (lastHandoff === location.hash) return;
  lastHandoff = location.hash;
  try {
    const data = await decodeStudy(m[1]);
    if (location.hash !== lastHandoff) return;
    confirmImport(data);
  } catch (e) {
    if (location.hash !== lastHandoff) return;
    handoffDialog('', e instanceof SyntaxError ? 'The handoff link is incomplete or damaged.' : e.message);
  }
}

/* ---------- Desk decoration ---------- */
let seenDesk = null;
function decorateDesk() {
  const editor = $('.dk2-editor', C.view);
  const shelf = $('.dk2-shelf', C.view);
  if (editor && !$('.lt-desk-tools', editor)) {
    seenDesk = editor;
    const s = getStudy(editor.dataset.sid);
    if (!s) return;
    drawerStudy = s.id;
    const tools = document.createElement('nav');
    tools.className = 'lt-desk-tools';
    tools.setAttribute('aria-label', 'Teaching tools');
    tools.innerHTML = [
      ['ready','Ready check'],['clock','Message clock'],['export','Export options'],
      ['series','Series and day'],['duplicate','Duplicate as study'],
      ['margins','Margin thoughts' + (marginsOf(s).length ? ' (' + marginsOf(s).length + ')' : '')],
      ['handoff','Move to another device'],['reader','Read in Bible']
    ].map(([k,l]) => '<button type="button" class="dk2-btn" data-lt-desk="' + k + '">' + l + '</button>').join('');
    $('.dk2-hero', editor)?.insertAdjacentElement('afterend', tools);
    const tabs = $('.dk2-add-tabs', editor);
    if (tabs) tabs.insertAdjacentHTML('beforeend', '<button type="button" class="dk2-tab" data-lt-slot="illustration">+ Illustration</button><button type="button" class="dk2-tab" data-lt-slot="application">+ Application</button>');
  }
  if (editor) {
    const s = getStudy(editor.dataset.sid);
    if (s) {
      for (const card of $$('#dk2-list > article[data-id]', editor)) {
        const it = s.items.find(x => x.id === card.dataset.id);
        if (!it) continue;
        if (['verse', 'teaching-note', 'fill-in', 'word', 'note'].includes(it.kind) && !it.parentId && !it.margin && !$('.lt-sec-slots', card)) {
          let sectionId = '';
          const at = s.items.indexOf(it);
          for (let j = 0; j < at; j++) if (s.items[j].kind === 'section') sectionId = s.items[j].id;
          const box = document.createElement('div');
          box.className = 'lt-sec-slots lt-point-slots';
          box.innerHTML = '<button type="button" class="lt-point-slot" data-lt-point-slot="' + esc(it.id) + '" data-lt-sec="' + esc(sectionId) + '" aria-haspopup="dialog">Add illustration / application</button>';
          const menu = $('.dk2-menu', card);
          if (menu) menu.insertAdjacentElement('beforebegin', box); else card.appendChild(box);
        } else if (['illustration','application'].includes(it.kind) && !$('.lt-edit-slot', card)) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'dk2-btn lt-mini lt-edit-slot';
          b.dataset.ltEditSlot = it.id; b.textContent = 'Edit';
          const menu = $('.dk2-menu', card);
          if (menu) menu.insertAdjacentElement('beforebegin', b); else card.appendChild(b);
        }
        if (it.excerpt && !$('.lt-card-excerpt', card)) {
          const p = document.createElement('p');
          p.className = 'lt-small lt-card-excerpt';
          p.textContent = 'Excerpt: “' + it.excerpt + '”';
          $('.dk2-ctop', card)?.insertAdjacentElement('afterend', p);
        }
        if (it.parentId) card.classList.add('lt-card-child');
      }
    }
  }
  if (shelf) {
    if (!$('#lt-shelf-tools', shelf)) {
      const d = getState();
      const count = k => d.studies.filter(s => meetingOf(s) === k).length;
      const el = document.createElement('div');
      el.id = 'lt-shelf-tools';
      el.innerHTML = '<div id="lt-shelf-filter" class="dk2-series-bar" role="group" aria-label="Filter by day">'
        + [['all','All days'],['sun','Sunday (' + count('sun') + ')'],['wed','Wednesday (' + count('wed') + ')'],['other','Other (' + count('other') + ')']]
          .map(([k,l]) => '<button type="button" class="dk2-pill" data-lt-day="' + k + '">' + l + '</button>').join('') + '</div>'
        + '<div class="lt-actions"><button type="button" class="dk2-btn" data-lt="shelf-sun">+ Sunday study</button>'
        + '<button type="button" class="dk2-btn" data-lt="shelf-wed">+ Wednesday study</button>'
        + '<button type="button" class="dk2-btn" data-lt="shelf-import">Import study</button>'
        + '<button type="button" class="dk2-btn" data-lt-pairs aria-pressed="false">' + (shelfPairs ? 'Show cards' : 'Sunday + Wednesday') + '</button></div>'
        + '<p id="lt-shelf-empty" class="lt-small" hidden>No studies match this filter.</p>';
      $('.dk2-head-row', shelf)?.insertAdjacentElement('afterend', el);

      // Keep dated series in calendar order.
      $$('.dk2-shelf-grid', shelf).forEach(grid => {
        const cards = [...grid.children];
        const studies = cards.map(c => getStudy(c.dataset.sid));
        if (studies.some(s => s && s.series)) {
          cards.sort((a, b) => {
            const x = getStudy(a.dataset.sid), y = getStudy(b.dataset.sid);
            return (x?.date || '9999').localeCompare(y?.date || '9999');
          });
          grid.append(...cards);
        }
      });
      $$('.dk2-scard', shelf).forEach(card => {
        const s = getStudy(card.dataset.sid);
        if (!s) return;
        const day = meetingOf(s);
        const extra = document.createElement('div');
        extra.className = 'lt-shelf-extra';
        extra.innerHTML = '<span class="lt-small">' + (day === 'sun' ? 'Sunday' : day === 'wed' ? 'Wednesday' : 'Other') + '</span>'
          + '<button type="button" class="dk2-btn lt-mini" data-lt-organize="' + esc(s.id) + '">Series and day</button>';
        card.appendChild(extra);
      });
      shelfFilter();
    }
  }
}

/* ---------- Reader events ---------- */
async function crossAdd(i) {
  const base = xrefEntries[i];
  if (!base) return;
  const d = getState();
  const s = d.studies.find(x => x.id === drawerStudy) || active(d);
  const from = parse(xrefRoot);
  const parent = s.items.find(x => ['verse','fill-in'].includes(x.kind) && (() => {
    const p = parse(x.ref);
    return p.b === from.b && p.c === from.c && from.v >= p.v && (p.c2 > p.c || from.v <= p.v2);
  })());
  const it = { ...base, id: uid('i'), kind: 'xref', fromRef: xrefRoot, fromLabel: refTextLabel(xrefRoot) };
  if (parent) it.parentId = parent.id;
  let duplicate = false;
  changeStudy(s.id, (st, state) => {
    duplicate = st.items.some(x => x.kind === 'xref' && x.ref === it.ref && x.parentId === it.parentId);
    if (duplicate) return;
    let at = endOf(st.items, drawerSection);
    if (parent) {
      at = st.items.findIndex(x => x.id === parent.id) + 1;
      while (at < st.items.length && st.items[at].parentId === parent.id) at++;
    }
    st.items.splice(at, 0, it);
    state.activeId = st.id;
  });
  if (!duplicate && location.hash.startsWith('#/read/')) emitStudy('study:reader-passage-added', { studyId: s.id, ref: it.ref });
  toast(duplicate ? 'Cross-reference is already in ' + s.name : 'Added ' + scriptureRef(it) + (parent ? ' under ' + (parent.label || parent.ref) : ' to ' + s.name));
}

function rememberStudy(editor, itemId = '') {
  const s = getStudy(editor.dataset.sid);
  if (!s) return;
  rememberOrigin({ kind: 'study', label: s.name, itemId, studyId: s.id });
}

function goToTranslation(tr) {
  if (!tr) return;
  const want = String(tr).toLowerCase();
  if (!['kjv','bsb'].includes(want)) return;
  const current = C.trans ? C.trans() : 'kjv';
  if (current !== want && current !== 'side') pendingTranslation = want;
}
let pendingTranslation = '';

function openStudyPassage(ref, it) {
  const trail = ssGet('lw.lt.trail');
  void trail;
  if (it && it.parentId) {
    const s = getStudy(drawerStudy);
    const parent = s && s.items.find(x => x.id === it.parentId);
    ssSet('lw.lt.trail', parent ? [
      { ref: parent.ref, label: parent.label || refTextLabel(parent.ref) },
      { ref, label: it.label || refTextLabel(ref) }
    ] : null);
  } else ssSet('lw.lt.trail', null);
  goToTranslation(it && it.translation);
  if (window.innerWidth < 720) closeDrawer();
  selection = null;
  mode = '';
  document.body.classList.remove('lt-selecting','lt-wordlooking');
  if (isRead() && !ssGet('lw.lt.origin') && href(ref) !== location.hash) {
    const here = selectionAnchor();
    if (here) rememberOrigin({ kind: 'reader', ...here });
  }
  jump(ref);
}

function selectionAnchor() {
  const ref = visibleRef();
  if (!ref) return null;
  const el = $('.reader .v[data-v="' + parse(ref).v + '"]', C.view);
  return { label: refTextLabel(ref), ref, anchorTop: el ? el.getBoundingClientRect().top : 120 };
}

function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); }

function onClick(e) {
  if (!C || !(e.target instanceof Element)) return;
  const t = e.target;
  // The shared binder handles every Study Desk toggle.
  if (t.closest('[data-desk-ref]') && window.lw?.desk?.toggle && !standalone()) {
    if (Date.now() < suppressClickUntil && t.closest('[data-lt-drop]')) { stop(e); return; }
    return;
  }
  if (Date.now() < suppressClickUntil && t.closest('.reader, #lt-bar, #lt-drawer') && !t.closest('[data-lt="close-drawer"]')) {
    // Suppress only the click generated by the completed pointer gesture.
    if (t.closest('.reader .v') || t.closest('[data-lt-drag]') || t.closest('[data-lt-drop]')) { stop(e); return; }
  }

  if (mode === 'words' && isRead() && t.closest('.reader .v[data-v] .t')) {
    stop(e); lookupWord(t.closest('.v'), e); return;
  }
  if (mode === 'select' && isRead() && t.closest('.reader .v[data-v]')) {
    const v = t.closest('.reader .v[data-v]');
    stop(e);
    // Keyboard activation of a verse number.
    if (e.detail === 0 && !v.classList.contains('empty')) {
      const n = +v.dataset.v, tr = readerTranslation(v);
      if (selection && anchorVerse != null) { setRange(anchorVerse, n, tr); anchorVerse = null; }
      else { setRange(n, n, tr); anchorVerse = n; }
      drawReaderUI();
    }
    return;
  }

  const xref = t.closest('[data-lt-xref]');
  if (xref) { stop(e); followXref(xref.dataset.ltXref); return; }
  const addx = t.closest('[data-lt-addx]');
  if (addx) { stop(e); crossAdd(+addx.dataset.ltAddx); return; }
  const addto = t.closest('[data-lt-addto]');
  if (addto) {
    stop(e); drawerSection = addto.dataset.ltAddto === '__start__' ? '' : addto.dataset.ltAddto;
    addToDrop(addto.dataset.ltAddto); return;
  }
  const tab = t.closest('[data-lt-tab]');
  if (tab) { stop(e); openDrawer(tab.dataset.ltTab, { expand: true }); return; }
  const crumb = t.closest('[data-lt-trail]');
  if (crumb) {
    stop(e);
    const trail = (ssGet('lw.lt.trail') || []).slice(0, +crumb.dataset.ltTrail + 1);
    if (trail.length === 1) {
      ssSet('lw.lt.trail', null);
      const o = ssGet('lw.lt.origin');
      if (o && o.kind === 'reader') { restoreSpot(); return; }
    } else ssSet('lw.lt.trail', trail);
    if (trail.length) { selection = null; jump(trail[trail.length - 1].ref); }
    setTimeout(() => { drawReaderUI(); if (drawerOpen) drawDrawer(); }, 0);
    return;
  }
  const open = t.closest('[data-lt-open]');
  if (open) {
    stop(e);
    const s = getStudy(drawerStudy);
    const it = s && s.items.find(x => x.id === open.dataset.ltOpen);
    if (it) openStudyPassage(it.ref, it);
    return;
  }
  const ml = t.closest('[data-lt-margin-link]');
  if (ml) {
    stop(e);
    if (window.innerWidth < 720) closeDrawer();
    jump(ml.dataset.ltMarginLink); return;
  }
  const mo = t.closest('[data-lt-mopen]');
  if (mo) {
    stop(e);
    const [sid, id] = mo.dataset.ltMopen.split('|');
    marginEdit(sid, id); return;
  }
  const me = t.closest('[data-lt-medit]');
  if (me) { stop(e); marginEdit(drawerStudy, me.dataset.ltMedit); return; }
  const md = t.closest('[data-lt-mdelete]');
  if (md) { stop(e); removeMargin(drawerStudy, md.dataset.ltMdelete); drawDrawer(); return; }

  const editor = t.closest('.dk2-editor');
  if (editor) {
    const sid = editor.dataset.sid;
    const desk = t.closest('[data-lt-desk]');
    if (desk) {
      stop(e);
      const a = desk.dataset.ltDesk;
      if (a === 'ready') readyCheck(sid);
      if (a === 'clock') openClock(sid);
      if (a === 'export') openExports(sid);
      if (a === 'series') seriesDialog(sid);
      if (a === 'duplicate') seriesDialog(sid, true);
      if (a === 'margins') deskMargins(sid);
      if (a === 'handoff') handoffDialog(sid);
      if (a === 'reader') {
        const s = getStudy(sid);
        const first = s.items.find(x => ['verse','xref','fill-in'].includes(x.kind) && x.ref);
        rememberStudy(editor, first?.id || '');
        if (first) {
          goToTranslation(first.translation);
          ssSet('lw.lt.trail', null);
          location.hash = href(first.ref);
        } else location.hash = '#/read/' + (C.Store.get('lw.last') || 'Gen/1');
      }
      return;
    }
    const pointSlot = t.closest('[data-lt-point-slot]');
    if (pointSlot) {
      stop(e);
      const dlg = dialog('Illustration or application', '<div class="lt-actions"><button type="button" class="dk2-btn" data-lt-choose="illustration">Illustration</button><button type="button" class="dk2-btn" data-lt-choose="application">Application</button></div>');
      dlg.querySelectorAll('[data-lt-choose]').forEach(b => b.onclick = () => {
        dlg.remove();
        slotDialog(sid, b.dataset.ltChoose, '', pointSlot.dataset.ltSec || '', pointSlot.dataset.ltPointSlot);
      });
      return;
    }
    const slot = t.closest('[data-lt-slot]');
    if (slot) {
      stop(e);
      const target = $('#dk2-target', editor);
      const sec = slot.dataset.ltSec || (target && target.value !== '__end__' ? target.value : '');
      slotDialog(sid, slot.dataset.ltSlot, '', sec); return;
    }
    const edit = t.closest('[data-lt-edit-slot]');
    if (edit) {
      stop(e);
      const it = getStudy(sid)?.items.find(x => x.id === edit.dataset.ltEditSlot);
      if (it) slotDialog(sid, it.kind, it.id);
      return;
    }
    const link = t.closest('#dk2-list a.dk2-ref[href^="#/read/"]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      const card = link.closest('[data-id]');
      const it = getStudy(sid)?.items.find(x => x.id === card?.dataset.id);
      if (it && it.ref) {
        stop(e);
        rememberStudy(editor, it.id);
        drawerStudy = sid;
        openStudyPassage(it.ref, it);
        return;
      }
    }
  }

  const pairs = t.closest('[data-lt-pairs]');
  if (pairs) {
    stop(e);
    shelfPairs = !shelfPairs;
    if (shelfPairs) shelfDay = 'all';
    pairs.textContent = shelfPairs ? 'Show cards' : 'Sunday + Wednesday';
    shelfFilter();
    return;
  }
  const day = t.closest('[data-lt-day]');
  if (day) { stop(e); shelfDay = day.dataset.ltDay; shelfFilter(); return; }
  const org = t.closest('[data-lt-organize]');
  if (org) { stop(e); seriesDialog(org.dataset.ltOrganize); return; }

  const act = t.closest('[data-lt]');
  if (!act) return;
  stop(e);
  const a = act.dataset.lt;
  if (a === 'drawer') { if (drawerOpen) closeDrawer(); else openDrawer(); }
  else if (a === 'close-drawer') closeDrawer();
  else if (a === 'toggle-drawer') setDrawerCollapsed(!drawerCollapsed);
  else if (a === 'select') { if (mode === 'select') setMode(''); else { setMode('select'); anchorVerse = null; } }
  else if (a === 'words') setMode(mode === 'words' ? '' : 'words');
  else if (a === 'clear') { anchorVerse = null; setMode(''); }
  else if (a === 'add') addSelection(drawerStudy || active().id, drawerSection);
  else if (a === 'xref') openDrawer('xref', { expand: true });
  else if (a === 'margin') { openDrawer('margin', { expand: true }); $('#lt-margin-input')?.focus({ preventScroll: true }); }
  else if (a === 'fill' && selection) {
    const sel = { ...selection };
    const id = drawerStudy || active().id;
    closeOnePanel();
    deskUI.openFillDialog(C, { getState, saveState }, id, {
      source: { id: '', ref: sel.b + '.' + sel.c + '.' + sel.a + (sel.z > sel.a ? '-' + sel.z : ''), label: selectionLabel(), translation: sel.tr },
      sectionId: drawerSection, fromReader: true
    });
  }
  else if (a === 'return') restoreSpot();
  else if (a === 'dismiss-return') { ssSet('lw.lt.origin', null); updateReturn(); }
  else if (a === 'clear-trail') { ssSet('lw.lt.trail', null); drawReaderUI(); }
  else if (a === 'newsec') {
    const input = $('#lt-newsec');
    const title = input && input.value.trim();
    if (!title) { input?.focus(); return; }
    const id = uid('sec');
    changeStudy(drawerStudy, s => {
      s.items.push({ id, kind: 'section', title, sceneId: '', note: '', hl: [], added: Date.now() });
      s.lastSection = id;
    });
    drawerSection = id;
    drawDrawer(); drawReaderUI();
  }
  else if (a === 'save-margin') {
    const input = $('#lt-margin-input');
    const text = input && input.value.trim();
    if (!text) { input?.focus(); return; }
    const r = currentReader();
    const sel = selection;
    const ref = input.dataset.ref;
    const el = r && $('.reader .v[data-v="' + parse(ref).v + '"]', C.view);
    const m = { id: uid('m'), ref, text, translation: sel ? sel.tr : readerTranslation(el), added: Date.now() };
    if (sel && sel.z > sel.a) m.rangeEnd = sel.z;
    if (sel && sel.excerpt) m.excerpt = sel.excerpt;
    const sid = drawerStudy || active().id;
    saveMarginNote(sid, defaultSection(getStudy(sid)), m);
    if (window.innerWidth < 720) setDrawerCollapsed(true);
    decorateReader(); drawDrawer(); toast('Note saved');
  }
  else if (a === 'shelf-sun') seriesDialog('', false, 'sun');
  else if (a === 'shelf-wed') seriesDialog('', false, 'wed');
  else if (a === 'shelf-import') handoffDialog();
  else if (a === 'new-reader-study') {
    const s = { id: uid('s'), name: 'New Study', subtitle: '', date: localDate(), speaker: '', series: '', coverSceneId: '', updated: Date.now(), items: [] };
    // The drawer needs a meaningful initial title.
    s.name = 'Study · ' + formatDate(localDate(), true);
    storeNew(s, false); drawerStudy = s.id; drawerSection = '';
    drawDrawer(); drawReaderUI();
  }
}

/* ---------- Lifecycle ---------- */
let lastRoot = null, lastHash = '';
function enhanceDrawer() {
  const dr = $('#lt-drawer');
  if (!dr || $('[data-lt="new-reader-study"]', dr)) return;
  const pick = $('.lt-drawer-pick', dr);
  pick?.insertAdjacentHTML('afterend', '<div class="lt-drawer-sub"><button type="button" class="lt-linkbtn" data-lt="new-reader-study">+ New study</button></div>');
}

function sync() {
  if (!C) return;
  const hash = location.hash;
  const changed = hash !== lastHash;
  if (changed) {
    const old = lastHash;
    lastHash = hash;
    if (old) {
      const om = old.match(/^#\/read\/([^/]+)\/(\d+)/);
      const nm = hash.match(/^#\/read\/([^/]+)\/(\d+)/);
      if (!om || !nm || om[1] !== nm[1] || om[2] !== nm[2]) {
        selection = null;
        if (mode !== 'words') {
          mode = '';
          document.body.classList.remove('lt-selecting');
        }
      }
      if (nm && /slides/.test(old)) { /* retain clock */ }
      if (!nm && drawerOpen) {
        drawerOpen = false; $('#lt-drawer')?.remove();
        document.body.classList.remove('lt-drawer-open','lt-drawer-collapsed');
      }
      if (!isDesk() && !/^#\/read\//.test(hash)) $('#lt-clock')?.remove();
    }
  }

  const root = $('.reader', C.view);
  if (root && isRead()) {
    if (root !== lastRoot || (!standalone() && !$('.lt-reader-tools', root))) {
      lastRoot = root;
      if (pendingTranslation) {
        const want = pendingTranslation;
        pendingTranslation = '';
        const b = root.querySelector('[data-tr="' + want + '"]');
        if (b && C.trans() !== want && C.trans() !== 'side') {
          const p = parse(hash.replace(/^#\/read\/([^/]+)\/(\d+)(?:\/(\d+))?.*$/, '$1.$2.$3'));
          keepTranslationVerse = p.v || 0;
          b.click();
          return;
        }
      }
      drawReaderUI();
      decorateReader();
      markSelection();
      if (keepTranslationVerse) {
        const el = $('.reader .v[data-v="' + keepTranslationVerse + '"]', root);
        keepTranslationVerse = 0;
        if (el) el.scrollIntoView({ block: 'center' });
      }
      const o = ssGet('lw.lt.origin');
      if (o) {
        // Show the complete incoming range when arriving from a study.
        if (incomingRange) {
          const p = incomingRange; incomingRange = null;
          if (p.b === currentReader()?.b && p.c === currentReader()?.c) {
            $$('.reader .v[data-v]', root).forEach(v => {
              const n = +v.dataset.v;
              if (n >= p.v && n <= (p.c2 === p.c ? p.v2 : p.v)) v.classList.add('flash');
            });
          }
        }
      }
      if (drawerOpen) drawDrawer();
    }
  } else lastRoot = null;

  if (isDesk()) decorateDesk();
  if (changed) {
    updateReturn();
    drawReaderUI();
    checkHandoffRoute();
  }
  if (pendingRestore && location.hash === pendingRestore.hash &&
      ((isRead() && $('.reader', C.view)) || (isDesk() && $('.dk2-page', C.view)))) {
    const o = pendingRestore;
    applyRestore();
    if (o.itemId && isDesk()) focusItem(o.itemId);
    if (o.itemId) o.itemId = '';
  }
  const clockEl = $('#lt-clock');
  if (clockEl && document.querySelector('.dk2-slides')) clockEl.remove();
  else if (clockEl && clockEl.parentElement !== clockHost()) clockHost().appendChild(clockEl);
}
let keepTranslationVerse = 0, incomingRange = null;

export function initTeachDesk(ctx, api) {
  if (C) return;
  C = ctx; getState = api.getState; saveState = api.saveState;

  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = 'desk-teach.css' + new URL(import.meta.url).search;
  document.head.appendChild(link);

  window.addEventListener('click', onClick, true);
  let press = null;
  const cancelPress = () => { if (press) clearTimeout(press.timer); press = null; };
  const firePress = () => {
    if (!press) return;
    const v = press.v;
    press = null;
    if (!v.isConnected || !isRead()) return;
    suppressClickUntil = Date.now() + 1200;
    suppressLongClickUntil = Date.now() + 1500;
    longPressMargin(v);
  };
  document.addEventListener('pointerdown', e => {
    cancelPress();
    if (!C || !isRead() || standalone() || !(e.target instanceof Element)) return;
    if (e.button !== 0 || e.isPrimary === false) return;
    const v = e.target.closest('.reader .v[data-v]');
    if (!v || v.classList.contains('empty')) return;
    press = { v, x: e.clientX, y: e.clientY, timer: setTimeout(firePress, 550) };
  }, true);
  document.addEventListener('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancelPress();
  }, true);
  document.addEventListener('pointerup', () => {
    if (Date.now() < suppressLongClickUntil) {
      drag = null;
      cancelAnimationFrame(autoScroll); autoScroll = 0;
      suppressClickUntil = Date.now() + 700;
    }
    cancelPress();
  }, true);
  document.addEventListener('pointercancel', cancelPress, true);
  window.addEventListener('contextmenu', e => {
    if (!C || !isRead() || standalone() || !(e.target instanceof Element)) return;
    const v = e.target.closest('.reader .v[data-v]');
    if (!v || v.classList.contains('empty')) return;
    if (press) {
      stop(e);
      firePress();
    } else if (Date.now() < suppressLongClickUntil) {
      stop(e);
    }
  }, true);
  window.addEventListener('touchend', e => {
    if (Date.now() < suppressLongClickUntil && e.target instanceof Element && e.target.closest('.reader .v[data-v]')) {
      if (e.cancelable) e.preventDefault();
      suppressLongClickUntil = Date.now() + 500;
    }
  }, { capture: true, passive: false });
  window.addEventListener('scroll', queueLayout, { passive: true });
  window.addEventListener('resize', () => updateReaderLayout(true));
  document.addEventListener('change', e => {
    if (!(e.target instanceof Element)) return;
    if (e.target.matches('[data-lt-study]')) {
      drawerStudy = e.target.value; drawerSection = defaultSection(getStudy(drawerStudy));
      const d = getState(); d.activeId = drawerStudy; saveState(d);
      drawReaderUI(); if (drawerOpen) drawDrawer();
    } else if (e.target.matches('[data-lt-section]')) {
      rememberSection(drawerStudy || active().id, e.target.value);
      $$('[data-lt-section]').forEach(x => { x.value = drawerSection; });
    }
  });

  document.addEventListener('pointerdown', e => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest('[data-lt-drag]') && selection) {
      if (e.button && e.button !== 0) return;
      drag = { type: 'carry', x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
      e.preventDefault();
      return;
    }
    onPointerDown(e);
  });
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointercancel', () => {
    drag = null;
    cancelAnimationFrame(autoScroll); autoScroll = 0;
    $('#lt-ghost')?.remove();
    $$('.lt-drop-on').forEach(x => x.classList.remove('lt-drop-on'));
    document.body.classList.remove('lt-carrying');
    drawReaderUI();
  });
  document.addEventListener('touchmove', e => {
    if (drag && (drag.type === 'carry' || (e.target instanceof Element && e.target.closest('.reader .v')))) e.preventDefault();
  }, { passive: false });

  // Native text selection saves whole verses and preserves the selected excerpt.
  let nativeTimer = 0;
  document.addEventListener('selectionchange', () => {
    clearTimeout(nativeTimer);
    nativeTimer = setTimeout(() => {
      if (!C || !isRead() || standalone() || mode === 'words' || drag) return;
      if (Date.now() < suppressLongClickUntil) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      const verses = $$('.reader .v[data-v]', C.view).filter(v => !v.classList.contains('empty') && range.intersectsNode(v));
      if (!verses.length) return;
      const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
      if (!startEl || !startEl.closest('.reader')) return;
      const tr = readerTranslation(verses[0]);
      const same = verses.filter(v => readerTranslation(v) === tr);
      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (!text) return;
      mode = 'select';
      document.body.classList.add('lt-selecting');
      setRange(+same[0].dataset.v, +same[same.length - 1].dataset.v, tr, text);
      anchorVerse = null;
      drawReaderUI();
    }, 180);
  });

  document.addEventListener('lw-desk-clock', e => {
    if (e.detail) openClock(e.detail.studyId);
  });
  document.addEventListener('lw-desk-changed', () => schedule());
  document.addEventListener('lw-fill-saved', () => { setMode(''); if (drawerOpen) drawDrawer(); });

  function closeTop() {
    if ($('#lt-clock') && $('.dk2-slides')) { $('#lt-clock').remove(); return true; }
    const mods = $$('.dk2-modal-bg');
    if (mods.length) { mods[mods.length - 1].remove(); return true; }
    if ($('#lt-clock')) { $('#lt-clock').remove(); return true; }
    if (drawerOpen && window.innerWidth < 720 && !drawerCollapsed) { setDrawerCollapsed(true); return true; }
    if (drawerOpen) { closeDrawer(); return true; }
    if (mode) { setMode(''); return true; }
    return false;
  }
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('#lt-clock') && !$('.dk2-modal-bg')) {
      $('#lt-clock').remove(); e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if ($('.dk2-modal-bg')) return;
    if (drawerOpen || mode) {
      if (drawerOpen && window.innerWidth < 720 && !drawerCollapsed) setDrawerCollapsed(true);
      else if (drawerOpen) closeDrawer(); else setMode('');
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  const nativeBack = window.LW && window.LW.back;
  if (typeof nativeBack === 'function') {
    window.LW.back = function (...args) {
      // Keep only teaching overlays involved; other app modals retain priority.
      const mods = $$('.dk2-modal-bg');
      if (mods.length && mods[mods.length - 1].querySelector('.lt-dialog')) {
        mods[mods.length - 1].remove(); return true;
      }
      if (!mods.length && ($('#lt-clock') || drawerOpen || mode)) return closeTop();
      return nativeBack.apply(this, args);
    };
  }

  let lastActiveDesk = getState().activeId;
  document.addEventListener('lw-desk-reader-toggled', () => {
    clearSelection(false); setMode('');
    if (drawerOpen) drawDrawer();
    decorateReader();
  });
  document.addEventListener('desk:change', e => {
    const d = getState();
    const switched = d.activeId !== lastActiveDesk;
    if (switched) {
      lastActiveDesk = d.activeId;
      if (getStudy(d.activeId)) drawerStudy = d.activeId;
    }
    const source = e.detail && e.detail.source;
    if (!switched && source !== 'toggle' && source !== 'storage') return;
    queueMicrotask(() => {
      if (isRead()) {
        decorateReader();
        if (switched) drawReaderUI();
        else {
          // Keep the chosen section controls in sync with saved section changes.
          const st = getStudy(drawerStudy);
          if (st && selection && source === 'toggle') {
            drawerSection = defaultSection(st);
            $$('[data-lt-section]').forEach(x => { x.value = drawerSection; });
            $$('#lt-bar [data-desk-reader]').forEach(x => x.setAttribute('data-desk-section', drawerSection));
          }
        }
      }
      if (drawerOpen && (drawerTab === 'outline' || switched)) {
        const f = document.activeElement;
        if (!(f && f.matches('#lt-drawer input,#lt-drawer textarea'))) {
          if (drawerTab !== 'margin') drawDrawer();
        }
      }
    });
  });
  window.addEventListener('hashchange', () => schedule());
  const observer = new MutationObserver(records => {
    const relevant = records.some(r => {
      if (r.target instanceof Element && (r.target.closest('.lt-reader-tools,#lt-trail,#lt-return,.lt-desk-tools,.lt-sec-slots,#lt-shelf-tools'))) return false;
      return [...r.addedNodes, ...r.removedNodes].some(n => !(n instanceof Element && n.matches('.lt-margin,.lt-sec-slots,.lt-edit-slot,.lt-card-excerpt,.lt-reader-tools,#lt-trail,#lt-return,.lt-desk-tools,#lt-shelf-tools,.lt-shelf-extra')));
    });
    if (relevant) schedule();
  });
  observer.observe(C.view, { childList: true, subtree: true });

  // Redrawing the drawer replaces its inner content; restore the new-study control.
  new MutationObserver(enhanceDrawer).observe(document.body, { childList: true });
  document.addEventListener('click', () => { if (drawerOpen) queueMicrotask(enhanceDrawer); });

  window.lw = window.lw || {};
  window.lw.desk = Object.assign(window.lw.desk || {}, { addFromPlan, planButton });
  window.LW = window.LW || {};
  window.LW.desk = window.lw.desk;
  document.dispatchEvent(new CustomEvent('lw-desk-ready'));
  schedule();
}
function cleanNav() {
  const h = $('#lt-nav');
  if (h && !h.children.length) h.remove();
}
function schedule() {
  if (scheduled) return;
  scheduled = requestAnimationFrame(() => {
    scheduled = 0;
    sync();
    enhanceDrawer();
    cleanNav();
  });
}
document.addEventListener('click', () => setTimeout(cleanNav, 0));

/* 0.1.136: Long-press a verse in Reader to enter multi-select mode */
(function bindLongPressSelect(){
  let timer = null, startV = null;
  document.addEventListener('pointerdown', e => {
    const vEl = e.target && e.target.closest && e.target.closest('.reader .v[data-v]');
    if (!vEl || e.button > 0) return;
    startV = +vEl.dataset.v;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!startV || !vEl.isConnected) return;
      try { navigator.vibrate && navigator.vibrate(15); } catch (_) {}
      vEl.classList.add('lt-sel');
      document.dispatchEvent(new CustomEvent('lw-longpress-select', { detail: { v: startV } }));
    }, 450);
  }, { passive: true });
  const cancel = () => { clearTimeout(timer); timer = null; };
  document.addEventListener('pointerup', cancel, { passive: true });
  document.addEventListener('pointercancel', cancel, { passive: true });
  document.addEventListener('pointermove', cancel, { passive: true });
})();
