/* Living Word — shared Study Desk toggles.
 * <button data-desk-ref="John.3.16"> adds or removes a passage in the current study.
 * Also accepts person:<id>, place:<id>, topic:<id>, word:<Strong's code>.
 * Optional: data-desk-label, data-desk-text, data-desk-tr, data-desk-study, data-desk-section.
 */
import { deskUI } from './desk2.js';
import { initPopupActions, popupRefresh } from './popup-actions.js?v=0.1.140-1bd7c1c8';
import { loadPassage, joinPassage, emitStudy } from './desk-common.js';

let C, getState, saveState;
const pending = new Set();
let observerTimer = 0, toastTimer = 0;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function normalize(input) {
  if (input && typeof input === 'object') {
    if (['person','place','topic'].includes(input.kind)) return input.kind + ':' + String(input.sourceId || input.id || '');
    if (input.kind === 'word') return 'word:' + String(input.code || '').toUpperCase();
    input = input.ref || input.href || '';
  }
  let s = String(input || '').trim();
  if (!s) return '';
  if (/^(person|place|topic):/.test(s)) return s;
  if (/^word:[HG]\d+$/i.test(s)) return 'word:' + s.slice(5).toUpperCase();
  const route = s.match(/^#\/(person|place|map)\/(.+)$/);
  if (route) return (route[1] === 'map' ? 'place' : route[1]) + ':' + route[2];
  const read = s.match(/^#\/read\/([^/]+)\/(\d+)(?:\/(\d+)(?:[-–](\d+))?)?/);
  if (read) {
    let b = read[1];
    try { b = decodeURIComponent(b); } catch (e) {}
    s = b + '.' + read[2] + (read[3] ? '.' + read[3] : '') + (read[4] && +read[4] > +read[3] ? '-' + read[4] : '');
  }
  const dotted = s.match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (dotted) s = dotted[1] + '.' + dotted[2] + '.' + dotted[3] + (+dotted[4] > +dotted[3] ? '-' + dotted[4] : '');
  const m = s.match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+)(?:[-–](?:(\d+)\.)?(\d+))?)?$/);
  if (m) {
    const b = m[1], c = +m[2];
    if (!m[3]) return b + '.' + c;
    const a = +m[3];
    if (m[4]) return b + '.' + c + '.' + a + '-' + (+m[4]) + '.' + (+m[5]);
    if (m[5] && +m[5] > a) return b + '.' + c + '.' + a + '-' + (+m[5]);
    return b + '.' + c + '.' + a;
  }
  const full = s.match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)-([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/);
  if (full && full[1] === full[4]) return full[1] + '.' + (+full[2]) + '.' + (+full[3]) + '-' + (+full[5]) + '.' + (+full[6]);
  try {
    const parsed = deskUI.parseBulkRefTokens(s);
    if (!parsed.invalid.length && parsed.results.length === 1) {
      const r = parsed.results[0];
      return r.b + '.' + r.c + (r.whole ? '' : '.' + r.v1 + (r.v2 > r.v1 ? '-' + r.v2 : ''));
    }
  } catch (e) {}
  return '';
}

function itemKey(it) {
  if (!it) return '';
  if (['person','place','topic','word'].includes(it.kind)) return normalize(it);
  if (['verse','xref'].includes(it.kind) && it.ref) {
    if (it.wholeChapter) return String(it.wholeChapter);
    return normalize(it.ref);
  }
  return '';
}
function same(it, key) {
  if (!key) return false;
  if (itemKey(it) === key) return true;
  return !!it && it.kind === 'verse' && !!it.canonicalWhole && it.canonicalWhole === key;
}
function fallbackSection(s) {
  if (typeof s.lastSection === 'string') {
    return s.items.some(x => x.id === s.lastSection && x.kind === 'section') ? s.lastSection : '';
  }
  let current = '', latest = 0, found = '';
  for (const it of s.items) {
    if (it.kind === 'section') current = it.id;
    else if (Number(it.added) > latest) { latest = Number(it.added); found = current; }
  }
  return found;
}
function studyFor(d, id) {
  return (id && d.studies.find(s => s.id === id)) || d.studies.find(s => s.id === d.activeId) || d.studies[0];
}
function has(ref, options = {}) {
  const key = normalize(ref);
  const s = studyFor(getState(), options.studyId);
  return !!s && s.items.some(it => same(it, key));
}

async function build(key, options) {
  const extra = options.item || {};
  const prefix = key.match(/^(person|place|topic|word):(.*)$/);
  if (prefix) {
    const kind = prefix[1], id = prefix[2];
    const base = { id: uid(), kind, added: Date.now(), note: '', hl: [] };
    if (kind === 'word') {
      const L = id[0], n = +id.slice(1);
      let entry = null;
      try {
        const r = await fetch('data/strongs/' + L + '/' + Math.floor(n / 500) + '.json');
        if (r.ok) entry = (await r.json())[n] || null;
      } catch (e) {}
      return { ...base, code: id, lemma: entry ? entry[0] : '', translit: entry ? entry[1] : '',
        gloss: entry ? String(entry[3] || '').slice(0, 180) : '', ...stripMeta(extra) };
    }
    let label = extra.label || '', text = extra.text || '';
    if (kind === 'person' && (!label || !text)) {
      let p = (C.PEOPLE ? C.PEOPLE() : []).find(x => x.id === id || encodeURIComponent(x.id) === id);
      if (p) { label = label || p.name; text = text || p.title || p.summary || ''; }
    }
    if (kind === 'place' && !label && C.plName) label = C.plName(id);
  const route = kind === 'person' ? '#/person/' + id : kind === 'place' ? '#/map/' + id : (id.startsWith('#/') ? id : '');
    return { ...base, sourceId: id, label: label || id, text, href: extra.href || route };
  }

  const tr = String(options.translation || (C.trans && C.trans() === 'bsb' ? 'BSB' : 'KJV')).toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
  let loadRef = key, whole = false;
  const wholeMatch = key.match(/^([1-3]?[A-Za-z]+)\.(\d+)$/);
  if (wholeMatch) {
    const book = await C.loadBook(tr.toLowerCase(), wholeMatch[1]);
    const ch = book && book.ch && book.ch[+wholeMatch[2] - 1];
    if (!ch || !ch.length) throw new Error('Could not load this passage in ' + tr + '.');
    loadRef = key + '.1-' + ch.length;
    whole = true;
  }
  const vs = await loadPassage(C, loadRef, tr);
  if (!vs.length) throw new Error('Could not load this passage in ' + tr + '.');
  const first = vs[0], last = vs[vs.length - 1], b = loadRef.split('.')[0];
  const c = +loadRef.split('.')[1];
  let label = extra.label || '';
  if (!label) {
    if (whole) label = C.refLabel(b, c);
    else {
      label = C.refLabel(b, first.c, first.v);
      if (last.c !== first.c) label += '–' + last.c + ':' + last.v;
      else if (last.v > first.v) label += '–' + last.v;
    }
  }
  const item = { id: uid(), kind: 'verse', ref: whole ? key + '.1' + (last.v > 1 ? '-' + last.v : '') : key,
    label, text: joinPassage(vs), translation: tr, added: Date.now(), note: '', hl: [] };
  if (whole) item.canonicalWhole = key;
  if (extra.excerpt) item.excerpt = extra.excerpt;
  if (extra.kind === 'xref') {
    item.kind = 'xref';
    item.fromRef = extra.fromRef || '';
    item.fromLabel = extra.fromLabel || '';
    if (extra.parentId) item.parentId = extra.parentId;
  }
  return item;
}
function stripMeta(extra) {
  const out = {};
  for (const k of ['lemma','translit','gloss','refLabel','text','label']) if (extra[k]) out[k] = extra[k];
  return out;
}

function persist(d) {
  try { localStorage.setItem('lw_study_desk', JSON.stringify(d)); }
  catch (e) { throw new Error('This device could not save the change.'); }
  const previous = markToggle;
  markToggle = true;
  try { saveState(d); } finally { markToggle = previous; }
}

async function toggle(ref, options = {}) {
  const key = normalize(ref);
  if (!key) {
    if (C && C.toast) C.toast('Could not read this reference.');
    return { ok: false, added: false };
  }
  const initial = studyFor(getState(), options.studyId);
  if (!initial) {
    if (C && C.toast && !options.silent) C.toast('Could not update Study Desk.');
    return { ok: false, added: false };
  }
  const sid = initial.id, lock = sid + '|' + key;
  if (pending.has(lock)) return { ok: false, pending: true, added: has(key, { studyId: sid }) };
  pending.add(lock);
  try {
    let d = getState(), s = studyFor(d, sid);
    if (s.items.some(it => same(it, key))) {
      const removed = [];
      s.items = s.items.filter((it, index) => {
        if (!same(it, key)) return true;
        removed.push({ it, index });
        return false;
      });
      s.updated = Date.now();
      persist(d);
      if (!options.silent) toggleMessage(false);
      return { ok: true, added: false, removed: true, studyId: sid, ref: key };
    }

    const item = await build(key, options);
    d = getState();
    s = d.studies.find(x => x.id === sid);
    if (!s) throw new Error('This study no longer exists.');
    if (s.items.some(it => same(it, key))) return { ok: true, added: true, studyId: sid, ref: key };

    let section = options.sectionId;
    if (section === undefined) section = fallbackSection(s);
    let at = s.items.length;
    if (section) {
      const start = s.items.findIndex(x => x.id === section && x.kind === 'section');
      if (start >= 0) {
        at = start + 1;
        while (at < s.items.length && s.items[at].kind !== 'section') at++;
      }
    }
    if (options.beginning) {
      at = s.items.findIndex(x => x.kind === 'section');
      if (at < 0) at = s.items.length;
    }
    if (item.parentId) {
      const parent = s.items.findIndex(x => x.id === item.parentId);
      if (parent >= 0) {
        at = parent + 1;
        while (at < s.items.length && s.items[at].parentId === item.parentId) at++;
      } else delete item.parentId;
    }
    s.items.splice(at, 0, item);
    if (options.rememberSection) s.lastSection = section || '';
    s.updated = Date.now();
    persist(d);
    if (!/^(person|place|topic|word):/.test(key)) emitStudy('study:created', { id: s.id });
    if (options.fromReader && ['verse','xref','fill-in'].includes(item.kind) && item.ref) {
      emitStudy('study:reader-passage-added', { studyId: s.id, ref: item.ref });
    }
    if (C && C.toast && !options.silent) toggleMessage(true, options.sceneView ? sid : undefined);
    return { ok: true, added: true, removed: false, studyId: sid, ref: key, item };
  } catch (e) {
    if (C && C.toast) C.toast(e.message || 'Could not update Study Desk.');
    return { ok: false, added: false, error: e.message };
  } finally {
    pending.delete(lock);
    refresh();
  }
}

function showUndo(sid, removed) {
  document.querySelectorAll('.lt-toggle-toast,.dk2-undo').forEach(e => e.remove());
  clearTimeout(toastTimer);
  const el = document.createElement('div');
  el.className = 'dk2-undo lt-toggle-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span>Removed · <button type="button" class="dk2-btn gold">Undo</button></span>';
  el.querySelector('button').addEventListener('click', () => {
    try {
      const d = getState(), s = d.studies.find(x => x.id === sid);
      if (s) {
        for (const r of removed) {
          if (!s.items.some(x => x.id === r.it.id || same(x, itemKey(r.it)))) s.items.splice(Math.min(r.index, s.items.length), 0, r.it);
        }
        s.updated = Date.now();
        persist(d);
      }
    } catch (e) { if (C.toast) C.toast(e.message); }
    clearTimeout(toastTimer);
    el.remove();
  });
  document.body.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), 4000);
}

/* ---------- Bind existing controls ---------- */
function setRef(el, ref, attrs = {}) {
  const key = normalize(ref);
  if (!el || !key) return;
  if (el.getAttribute('data-desk-ref') !== key) el.setAttribute('data-desk-ref', key);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null && v !== '' && el.getAttribute(k) !== String(v)) el.setAttribute(k, String(v));
  }
}
function makeButton(ref, attrs = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'dk-toggle dk-toggle-compact';
  setRef(b, ref, attrs);
  return b;
}
function addAfter(anchor, ref, attrs = {}) {
  const next = anchor.nextElementSibling;
  if (next && next.classList.contains('dk-toggle-added')) return;
  const b = makeButton(ref, attrs);
  b.classList.add('dk-toggle-added');
  anchor.insertAdjacentElement('afterend', b);
  return b;
}

function adapt() {
  document.querySelectorAll('[data-dkadd]:not([data-desk-ref])').forEach(el => setRef(el, el.dataset.dkadd));
  document.querySelectorAll('[data-wl-desk]:not([data-desk-ref])').forEach(el => setRef(el, 'word:' + el.dataset.wlDesk));
  document.querySelectorAll('[data-ps-xref]:not([data-desk-ref])').forEach(el => {
    const m = el.dataset.psXref || '';
    const first = m.split('-')[0];
    setRef(el, first === m ? m : normalizeXref(m), { 'data-desk-kind':'xref' });
  });

  if (C.standaloneOn && C.standaloneOn()) return;

  // Person and place profiles.
  const profile = document.querySelector('#view .page.profile');
  const route = location.hash.match(/^#\/(person|place)\/([^/?]+)/);
  if (profile && route && !profile.querySelector('[data-desk-profile]')) {
    const h = profile.querySelector('h1');
    const b = makeButton(route[1] + ':' + route[2], { 'data-desk-label': h ? h.textContent.trim() : '' });
    b.setAttribute('data-desk-profile', '');
    b.className = 'dk-toggle btn sm';
    const hero = profile.querySelector('.phero > div:last-child') || profile.querySelector('.phero');
    if (hero) hero.appendChild(b);
    else if (h) h.insertAdjacentElement('afterend', b);
    else {
      const close = profile.querySelector(':scope > :first-child');
      const wrap = document.createElement('div');
      wrap.className = 'dk-toggle-profile';
      wrap.appendChild(b);
      if (close) close.insertAdjacentElement('afterend', wrap); else profile.prepend(wrap);
    }
  }

  document.querySelectorAll('.fi-universal a.ficc, .fi-universal a.usrow').forEach(a => {
    if (a.dataset.deskAdapted === '1') return;
    const h = a.getAttribute('href') || '';
    let key = '';
    if (/^#\/(person|place|map)\//.test(h)) key = normalize(h);
    if (!key) return;
    a.dataset.deskAdapted = '1';
    const wrap = document.createElement('div');
    wrap.className = 'dk-toggle-row';
    a.insertAdjacentElement('beforebegin', wrap);
    wrap.appendChild(a);
    addAfter(a, key, { 'data-desk-label': (a.querySelector('b')?.textContent || '').trim(), 'data-desk-href': h });
  });

  // Journeys and reading plans.
  // One labeled Study Desk toggle for each journey or reading-plan card header.
  document.querySelectorAll('#view .jy .jy-refs, #view .jy-day').forEach(host => {
    const links = [...host.querySelectorAll('a.jy-ref')].filter(a => a.closest('.jy-dayref') || host.matches('.jy-refs'));
    if (!links.length) return;
    const header = host.matches('.jy-day') ? (links[0].closest('.jy-dayref') || links[0].parentElement) : host;
    if (host.querySelector('[data-dkadd],[data-desk-ref]')) return;
    const refs = [...new Set(links.map(a => a.getAttribute('data-desk-range') || a.getAttribute('href')).map(normalize).filter(Boolean))];
    if (!refs.length) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dk-toggle jy-card-desk';
    b.setAttribute('data-desk-ref', refs.join(';'));
    b.textContent = '+ Study Desk';
    header.appendChild(b);
    links.forEach(a => { a.dataset.deskAdapted = '1'; a.dataset.dkd = '1'; });
  });

  document.querySelectorAll('#view .jy .jy-refs a.jy-ref, #view .jy-day a.jy-ref').forEach(a => {
    if (a.dataset.deskAdapted === '1') return;
    const host = a.parentElement;
    if (host && host.matches('.jy-refs') && host.querySelector('[data-desk-ref]')) { a.dataset.deskAdapted = '1'; return; }
    const existing = a.nextElementSibling;
    if (existing && (existing.hasAttribute('data-dkadd') || existing.hasAttribute('data-desk-ref'))) return;
    a.dataset.deskAdapted = '1';
    a.dataset.deskAdapted = '1';
    const container = a.closest('.jy-day,.jy-refs');
    if (container && container.querySelector('[data-desk-ref]')) return;
    const range = a.getAttribute('data-desk-range');
    addAfter(a, range || a.getAttribute('href'));
      });
  // Generic link decorator only records the starting verse; preserve journey ranges.
  document.querySelectorAll('#view .jy a[data-desk-range] + [data-dkadd]').forEach(b => {
    setRef(b, b.previousElementSibling.getAttribute('data-desk-range'));
  });
}

function normalizeXref(ref) {
  const direct = normalize(ref);
  if (direct) return direct;
  const m = String(ref).match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)-([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/);
  return m && m[1] === m[4] ? m[1] + '.' + m[2] + '.' + m[3] + '-' + m[5] + '.' + m[6] : '';
}

/* Keep one toggle per action in each verse card, inside that card. */
const LW_TOGGLE = 'button[data-desk-ref],button[data-lw-bookmark],button[data-dkadd],button[data-ps-xref]';
const LW_CARD = '.xrrow,.lt-xref,.fiv:not(.fialtw),.feelv,.nvv,.jy-v,.jy-dayref,.dk-cardhead,.sitem,.dk-toggle-row,.lw-toggle-card,.thref,.jy-refs';

function toggleIdentity(e) {
  if (e.classList.contains('nvall') || e.closest('.dk2-editor')) return '';
  const bookmark = e.hasAttribute('data-lw-bookmark');
  const raw = bookmark ? e.getAttribute('data-lw-bookmark') :
    (e.getAttribute('data-desk-ref') || e.getAttribute('data-dkadd') || e.getAttribute('data-ps-xref') || '');
  if (!raw) return '';
  const key = multiple(raw) ? raw : (normalize(raw) || normalizeXref(raw) || raw);
  return (bookmark ? 'bookmark' : 'desk') + '|' + (bookmark ? '' : (e.getAttribute('data-desk-study') || '') + '|' + (e.getAttribute('data-desk-section') || '')) + '|' + key;
}
function automaticToggle(e) {
  return e.classList.contains('dk-toggle-added') || (e.classList.contains('dkadd') && e.hasAttribute('data-dkadd'));
}
function dedupeToggles(list) {
  const seen = new Map();
  for (const e of list) {
    if (!e.isConnected) continue;
    const id = toggleIdentity(e);
    if (!id) continue;
    const old = seen.get(id);
    if (!old) { seen.set(id, e); continue; }
    if (automaticToggle(old) && !automaticToggle(e)) {
      old.remove(); seen.set(id, e);
    } else e.remove();
  }
}
function toggleSurface(e) {
  if (!e) return false;
  const c = getComputedStyle(e);
  const border = ['Top','Right','Bottom','Left'].every(side =>
    parseFloat(c['border' + side + 'Width']) > 0 &&
    !['none','hidden'].includes(c['border' + side + 'Style']) &&
    !['transparent','rgba(0, 0, 0, 0)'].includes(c['border' + side + 'Color']));
  return border;
}
function arrangeCardToggles() {
  document.querySelectorAll(LW_CARD).forEach(card => {
    const list = [...card.children].filter(e => e.matches(LW_TOGGLE));
    if (list.length > 1) dedupeToggles(list);
  });

  // Adjacent toggles added to individual links, including links in a larger card.
  document.querySelectorAll('a[href^="#/read/"],a[href^="#/person/"],a[href^="#/place/"]').forEach(a => {
    const list = [];
    for (let n = a.nextElementSibling; n && n.matches(LW_TOGGLE); n = n.nextElementSibling) list.push(n);
    if (list.length > 1) dedupeToggles(list);
  });

  document.querySelectorAll('.xrrow').forEach(row => {
    if (!row.classList.contains('lw-toggle-card') && row.querySelector(':scope > a.xr')) {
      row.classList.add('lw-toggle-card','lw-toggle-verse');
    }
  });

  document.querySelectorAll(LW_TOGGLE).forEach(t => {
    const parent = t.parentElement;
    if (!parent || parent.closest('.sitem,.lw-toggle-card,.dk2-editor')) return;
    if (t.hasAttribute('data-lw-layout')) return;
    let link = t.previousElementSibling;
    while (link && link.matches(LW_TOGGLE)) link = link.previousElementSibling;
    if (!link || !link.matches('a[href]')) {
      t.setAttribute('data-lw-layout','');
      return;
    }
    const known = link.matches('a.xr,a.chip,.vlist > a,a.rk-chip,a.ficc,a.usrow');
    if (!known && !toggleSurface(link)) {
      // Hidden content may not have its final styles yet; check again when visible.
      if (link.getClientRects().length) t.setAttribute('data-lw-layout','');
      return;
    }
    const controls = [];
    for (let n = link.nextElementSibling; n && n.matches(LW_TOGGLE); n = n.nextElementSibling) controls.push(n);
    const chip = !link.matches('a.xr');
    let wrap = parent;
    if (!(parent.matches('.xrrow,.dk-toggle-row') && parent.firstElementChild === link &&
          [...parent.children].every(e => e === link || controls.includes(e)))) {
      wrap = document.createElement(parent.closest('p,span,cite,h1,h2,h3,h4,h5,h6,summary,a') ? 'span' : 'div');
      link.insertAdjacentElement('beforebegin',wrap);
      wrap.append(link,...controls);
    }
    wrap.classList.add('lw-toggle-card',chip ? 'lw-toggle-chip' : 'lw-toggle-verse');
    if (link.classList.contains('on')) wrap.classList.add('lw-toggle-current');
    controls.forEach(e => e.setAttribute('data-lw-layout',''));
  });

  // An inline note field is the only note entry point in its own section.
  document.querySelectorAll('[data-ps-note],[data-lw-note],[data-a="note"],[data-a="addnote"]').forEach(b => {
    const scope = b.closest('[data-panel],article,.jy-passage,li,.scard') || b.closest('#sheet,#modal');
    if (!scope) return;
    const field = [...scope.querySelectorAll('#note,.psnote textarea,textarea[data-note],textarea[data-lw-note-field]')].find(f => !f.hidden);
    if (field) b.remove();
  });
}

function refresh() {
  if (!C) return;
  adapt();
  const d = getState();
  const cache = new Map();
  document.querySelectorAll('[data-desk-ref]').forEach(el => {
    const raw = el.getAttribute('data-desk-ref');
    const isMulti = multiple(raw);
    const key = isMulti ? raw : normalize(raw);
    const s = studyFor(d, el.getAttribute('data-desk-study'));
    let set = s && cache.get(s.id);
    if (!set) {
      set = new Set();
      if (s) for (const it of s.items) {
        const k = itemKey(it);
        if (k) set.add(k);
        if (it.canonicalWhole) set.add(it.canonicalWhole);
      }
      if (s) cache.set(s.id, set);
    }
    const on = isMulti ? raw.split(';').every(r => set.has(normalize(r))) : !!key && set.has(key);
    const label = el.getAttribute('data-desk-label') || el.getAttribute('data-ps-xlbl') || key;
    const aria = (on ? 'Remove from Study Desk' : 'Add to Study Desk') + (label ? ': ' + label : '');
    const bulk = el.classList.contains('nvall') ? (on ? 'All in Study Desk' : 'Add all to Study Desk') : '';
    renderSavedToggle(el, 'desk', on, aria, bulk);
    if (!el.classList.contains('dk-toggle')) el.classList.add('dk-toggle');
    if (el.classList.contains('dk-on') !== on) el.classList.toggle('dk-on', on);
    if (el.classList.contains('on') !== on) el.classList.toggle('on', on);
  });
  refreshBookmarks();
  refreshNotes();
  refreshReaderActions();
  arrangeCardToggles();
  popupRefresh();
}

/* One visual component for Study Desk and bookmark toggles. */
function setAttr(el, name, value) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}
const SAVE_ACTIONS = {
 desk: {
   path:'<text class="lw-desk-letter" x="12" y="12" dominant-baseline="central" text-anchor="middle">S</text>',
   label:'Add to Study Desk'
 },
 bookmark: {
   path:'<path class="lw-bookmark-shape lw-action-shape" d="M6.5 3.5h11v17l-5.5-4-5.5 4Z"/>',
   label:'Bookmark'
 },
 note: {
   path:'<path class="lw-action-shape" d="m15.5 4.5 4 4L9 19l-5.5 1.5L5 15 15.5 4.5ZM13.5 6.5l4 4"/>',
   label:'Note'
 }
};
function renderSavedToggle(el, actionType, on, aria, bulk = '') {
 const action=SAVE_ACTIONS[actionType]||SAVE_ACTIONS.desk;
 const popup=el.matches('.psact')&&actionType!=='note';
 const visible=bulk||(popup?(actionType==='desk'?'Study Desk':'Bookmark'):(actionType==='note'&&el.matches('[data-a="savenote"]')?'':'')+(actionType==='note'&&el.matches('[data-ps-note],[data-lw-note],[data-lt="margin"]')?'Note':''));
 const readerDesk=actionType==='desk'&&el.matches('[data-desk-reader]');
 const shown=visible||(readerDesk?'Study Desk':'');
 const state=actionType+':'+(on?'on':'off')+':'+shown;
 const current=el.firstElementChild;
 if(!current||!current.classList.contains('lw-save-icon')||current.getAttribute('data-state')!==state||
    el.children.length!==1+(shown?1:0)||[...el.childNodes].some(n=>n.nodeType===3&&n.textContent)){
   el.innerHTML='<span class="lw-save-icon" aria-hidden="true" data-state="'+esc(state)+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+action.path+'</svg></span>'+
     (shown?'<span class="lw-save-label">'+esc(shown)+'</span>':'');
 }
 setAttr(el,'data-lw-action',actionType);
 if(el.tagName==='BUTTON')setAttr(el,'type','button');
 setAttr(el,'aria-pressed',String(!!on));
 const label=aria||action.label;
 setAttr(el,'aria-label',label);
 setAttr(el,'title',label);
 if(!el.classList.contains('lw-save-toggle'))el.classList.add('lw-save-toggle');
}
export function createSavedToggle(actionType,ref,on=false){
 const b=document.createElement('button');
 b.type='button';
 if(actionType==='bookmark')b.setAttribute('data-lw-bookmark',ref);
 else if(actionType==='note')b.setAttribute('data-lw-note',ref);
 else setRef(b,ref);
 renderSavedToggle(b,actionType,on,(SAVE_ACTIONS[actionType]||SAVE_ACTIONS.desk).label);
 return b;
}
function refreshNotes(){
 const sheet=document.querySelector('#sheet');
 const buttons=document.querySelectorAll('[data-ps-note],[data-lw-note],[data-a="savenote"],[data-a="note"]');
 if(!buttons.length)return;
 const notes=C.st&&C.st.get?C.st.get('notes',{})||{}:{};
 buttons.forEach(b=>{
   const key=b.getAttribute('data-lw-note')||(sheet&&sheet.contains(b)?sheet.dataset.key:'')||'';
   const value=notes[key];
   const on=Array.isArray(value)?value.length>0:!!value;
   if(b.matches('[data-a="savenote"]')&&!b.classList.contains('psok'))return;
   renderSavedToggle(b,'note',on,b.matches('[data-a="savenote"]')?'Save note':'Note');
 });
}
function refreshReaderActions(){
 document.querySelectorAll('button.lwsg-add[data-add]').forEach(b=>{
   const name=b.getAttribute('data-lw-suggest')||(b.getAttribute('aria-label')||'').replace(/^Add /,'').replace(/ to study$/,'');
   setAttr(b,'data-lw-suggest',name);
   renderSavedToggle(b,'desk',b.classList.contains('on'),'Add to Study Desk'+(name?': '+name:''));
 });
 document.querySelectorAll('i.ic-mark:empty,i.ic-note:empty').forEach(e=>{
   const action=e.classList.contains('ic-mark')?SAVE_ACTIONS.bookmark:SAVE_ACTIONS.note;
   e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+action.path+'</svg>';
   e.setAttribute('role','img');
   e.setAttribute('aria-label',action.label);
 });
 const field=document.querySelector('#lt-drawer #lt-margin-input');
 const open=!!field&&!document.body.classList.contains('lt-drawer-collapsed')&&field.getClientRects().length>0;
 document.querySelectorAll('#lt-bar [data-lt="margin"]').forEach(e=>{
   renderSavedToggle(e,'note',false,'Note');
   if(e.hidden!==open)e.hidden=open;
 });
}
function bookmarkKey(ref) {
  if (!ref || multiple(ref)) return '';
  const key = normalize(ref);
  const m = key.match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);
  return m ? m[1] + '.' + m[2] + '.' + (m[3] || 1) : '';
}
function refreshBookmarks() {
  document.querySelectorAll('.fiv:not(.fialtw), .feelv, .nvv, .jy-v, .jy-refs, .jy-dayref').forEach(host => {
    const dk = host.querySelector(':scope > [data-desk-ref]');
    if (!dk) return;
    const key = bookmarkKey(host.matches('.fiv[data-k]') ? host.dataset.k : dk.getAttribute('data-desk-ref'));
    if (!key) return;
    let bm = host.querySelector(':scope > [data-lw-bookmark]');
    if (!bm) {
      bm = document.createElement('button');
      bm.type = 'button';
      dk.insertAdjacentElement('afterend', bm);
    }
    setAttr(bm, 'data-lw-bookmark', key);
  });
  document.querySelectorAll('#sheet [data-a="mark"]').forEach(bm => {
    const key = bm.closest('#sheet').dataset.key;
    if (key) setAttr(bm, 'data-lw-bookmark', key);
  });
  const list = document.querySelectorAll('[data-lw-bookmark]');
  if (!list.length) return;
  const marks = C.st.get('marks', {}) || {};
  list.forEach(bm => {
    const key = bm.getAttribute('data-lw-bookmark');
    const [b, c, v] = key.split('.');
    const on = !!marks[key];
    let label = key;
    try { label = C.refLabel(b, +c, +v) || key; } catch (e) {}
    renderSavedToggle(bm, 'bookmark', on, on ? 'Remove bookmark: ' + label : 'Bookmark: ' + label);
  });
}
function toggleMessage(on, viewStudy) {
  document.querySelectorAll('.lt-toggle-toast,.dk2-undo').forEach(e => e.remove());
  if (!(C && C.toast)) return;
  C.toast(on ? 'Added to Study Desk' : 'Removed from Study Desk', viewStudy && on ? 4500 : undefined);
  if (on && viewStudy) {
    const t=document.getElementById('toast');
    if(t){
      const a=document.createElement('a');
      a.className='lw-toast-view';
      a.href='#/desk/study/'+encodeURIComponent(viewStudy);
      a.textContent='View';
      a.addEventListener('click',()=>{t.className='';});
      t.append(' · ',a);
    }
  }
}
function toggleBookmark(bm) {
  const key = bm.getAttribute('data-lw-bookmark');
  try {
    const marks = C.st.get('marks', {}) || {};
    const on = !marks[key];
    if (on) marks[key] = Date.now(); else delete marks[key];
    localStorage.setItem('lw.marks', JSON.stringify(marks));
    const [b, c, v] = key.split('.');
    const route = location.hash.match(/^#\/read\/([^/]+)\/(\d+)/);
    if (route && decodeURIComponent(route[1]) === b && +route[2] === +c) {
      document.querySelectorAll('.reader .v[data-v="' + (+v) + '"]').forEach(verse => {
        const mark = verse.querySelector('.ic-mark');
        if (!on && mark) mark.remove();
        if (on && !mark) {
          const i = document.createElement('i');
          i.className = 'ic ic-mark'; i.title = 'Bookmarked';
          const text = verse.querySelector(':scope > .t');
          if (text) text.insertAdjacentElement('afterend', i); else verse.appendChild(i);
        }
      });
    }
    refresh();
    document.querySelectorAll('.lt-toggle-toast,.dk2-undo').forEach(e => e.remove());
    C.toast(on ? 'Bookmarked' : 'Bookmark removed');
  } catch (e) {
    C.toast('This device could not save the change.');
  }
}
function scheduleRefresh() {
  if (observerTimer) return;
  observerTimer = setTimeout(() => { observerTimer = 0; refresh(); }, 30);
}

function onClick(e) {
  if (!(e.target instanceof Element)) return;
  const bm = e.target.closest('[data-lw-bookmark]');
  if (bm) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!bm.disabled) toggleBookmark(bm);
    return;
  }
  const el = e.target.closest('[data-desk-ref]');
  if (!el) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (el.disabled) return;
  const key = el.getAttribute('data-desk-ref');
  const options = { item: {} };
  if (el.hasAttribute('data-desk-study')) options.studyId = el.getAttribute('data-desk-study');
  if (el.hasAttribute('data-desk-section')) {
    options.sectionId = el.getAttribute('data-desk-section');
    options.rememberSection = true;
  }
  if (el.hasAttribute('data-desk-tr')) options.translation = el.getAttribute('data-desk-tr');
  if (el.hasAttribute('data-desk-label')) options.item.label = el.getAttribute('data-desk-label');
  if (el.hasAttribute('data-desk-text')) options.item.text = el.getAttribute('data-desk-text');
  if (el.hasAttribute('data-desk-excerpt')) options.item.excerpt = el.getAttribute('data-desk-excerpt');
  if (el.hasAttribute('data-desk-href')) options.item.href = el.getAttribute('data-desk-href');
  if (el._deskItem) Object.assign(options.item, el._deskItem);
  const readerUi = el.closest('.dk2-editor');
  if (readerUi && el.hasAttribute('data-sadd')) {
    const target = readerUi.querySelector('#dk2-target');
    if (target) {
      options.sectionId = target.value === '__end__' ? '' : target.value;
      options.rememberSection = true;
    }
  }
  if (el.hasAttribute('data-desk-from')) {
    options.item.kind = 'xref';
    options.item.fromRef = el.getAttribute('data-desk-from');
    options.item.fromLabel = el.getAttribute('data-desk-from-label') || '';
    const sid = studyFor(getState(), options.studyId);
    const from = options.item.fromRef;
    const parent = sid && sid.items.find(x => x.id === el.getAttribute('data-desk-parent') ||
      (['verse','fill-in'].includes(x.kind) && normalize(x.ref) === normalize(from)));
    if (parent) options.item.parentId = parent.id;
  }
  if (el.hasAttribute('data-desk-thread')) {
    options.item.refLabel = el.getAttribute('data-desk-thread');
  }

  // Preserve the translation shown by older controls where one is known.
  if (!options.translation && (el.matches('[data-ps-desk="verse"],[data-ps-xref],.dkadd,.xrdk'))) {
    options.translation = C.trans && C.trans() === 'bsb' ? 'BSB' : 'KJV';
  }
  if (el.matches('[data-ps-xref]')) {
    options.item.kind = 'xref';
    const sheet = document.querySelector('#sheet');
    if (sheet && sheet.dataset.key) {
      options.item.fromRef = sheet.dataset.key;
      const [b, c, v] = sheet.dataset.key.split('.');
      options.item.fromLabel = C.refLabel(b, +c, +v);
    }
  }
  delete options.item.id;

  if (el.hasAttribute('data-desk-reader')) {
    const bar = el.closest('#lt-bar');
    const target = bar && bar.querySelector('[data-lt-section]');
    if (target) { options.sectionId = target.value; options.rememberSection = true; }
  }
  if (el.getAttribute('data-desk-begin') === '1') options.beginning = true;
  if (el.closest('.player,#vprev') && el.hasAttribute('data-scene-desk')) {
    options.sceneView = true;
    options.translation = 'KJV';
  }
  const reader = el.hasAttribute('data-desk-reader') || el.hasAttribute('data-lt-addto');
  if (location.hash.startsWith('#/read/') && !el.closest('.dk2-editor,#lwfeel') &&
      (reader || el.closest('.reader,#sheet,.lt-drawer,#lt-drawer,[id^="lt-"]'))) {
    options.fromReader = true;
  }
  publicToggle(key, options).then(res => {
    if (res && res.ok) el.dispatchEvent(new CustomEvent('desk:toggled', { bubbles: true, detail: res }));
    if (reader && res && res.ok) document.dispatchEvent(new CustomEvent('lw-desk-reader-toggled', { detail: res }));
  });
}

export function initDeskToggle(ctx, api) {
  if (C) return;
  C = ctx; getState = api.getState; saveState = api.saveState;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = 'desk-toggle.css' + new URL(import.meta.url).search;
  document.head.appendChild(link);

  initPopupActions(C,{normalize,create:createSavedToggle,render:renderSavedToggle,refresh});
  window.addEventListener('click', onClick, true);
  const changed = e => {
    refresh();
    const editor = document.querySelector('.dk2-editor');
    if (!editor || !e.detail || !['toggle','storage'].includes(e.detail.source)) return;
    const s = getState().studies.find(x => x.id === editor.dataset.sid);
    const list = editor.querySelector('#dk2-list');
    if (s && list) {
      list.innerHTML = s.items.length ? deskUI.renderCards(s, C.esc)
        : '<div class="dk2-empty">No items yet. Search Scripture above, paste multiple references in Bulk add, or add a Section or Teaching note.</div>';
      const h = editor.querySelector('.dk2-list-hd h2');
      if (h) h.textContent = 'Study outline (' + s.items.length + ')';
    }
  };
  document.addEventListener('desk:change', changed);
  window.addEventListener('storage', e => { if (e.key === 'lw.marks') scheduleRefresh(); });
  window.addEventListener('storage', e => { if (e.key === 'lw_study_desk') document.dispatchEvent(new CustomEvent('desk:change', { bubbles: true, detail: { source:'storage' } })); });
  new MutationObserver(scheduleRefresh).observe(document.body, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['data-desk-ref','data-desk-study','data-dkadd','data-wl-desk']
  });
  window.addEventListener('hashchange', scheduleRefresh);

  window.lw = window.lw || {};
  window.lw.desk = Object.assign(window.lw.desk || {}, {
    has: publicHas, toggle: publicToggle, refresh
  });
  refresh();
}
let markToggle = false;

// A shared list can toggle several references together, separated by semicolons.
function multiple(ref) {
  return typeof ref === 'string' && !/^(person|place|topic|word):/.test(ref) && ref.includes(';');
}
function publicHas(ref, options = {}) {
  if (multiple(ref)) {
    const refs = ref.split(';').map(x => x.trim()).filter(Boolean);
    return refs.length > 0 && refs.every(r => has(r, options));
  }
  return has(ref, options);
}
async function publicToggle(ref, options = {}) {
  if (!multiple(ref)) return toggle(ref, options);
  const sid = studyFor(getState(), options.studyId)?.id;
  const refs = [...new Set(ref.split(';').map(normalize).filter(Boolean))];
  if (publicHas(ref, { studyId: sid })) {
    // Remove the group in one save so one Undo restores the whole group.
    return toggleGroupRemove(sid, refs);
  }
  let result = { ok: true, added: true, studyId: sid };
  for (const r of refs) {
    if (!has(r, { studyId: sid })) {
      const out = await toggle(r, { ...options, studyId: sid, silent: true });
      if (!out.ok) result = out;
    }
  }
  if (result.ok) toggleMessage(true, options.sceneView ? sid : undefined);
  return result;
}
function toggleGroupRemove(sid, refs) {
  try {
    const d = getState(), s = d.studies.find(x => x.id === sid);
    if (!s) throw new Error('This study no longer exists.');
    const removed = [];
    s.items = s.items.filter((it, index) => {
      if (refs.some(r => same(it, r))) { removed.push({ it, index }); return false; }
      return true;
    });
    s.updated = Date.now();
    persist(d);
    toggleMessage(false);
    refresh();
    return { ok: true, added: false, removed: true, studyId: sid, ref: refs.join(';') };
  } catch (e) {
    C.toast(e.message);
    return { ok: false, added: false, error: e.message };
  }
}
export function deskChangeSource() { return markToggle ? 'toggle' : 'save'; }
