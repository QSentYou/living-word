/* Wave 2 Theology UI & Data loaders: Typology/Prophecy (103 chains), Rich Book Intros (Batch 1), Gospel Harmony (186) & OT Parallels (112). */
let C = null;
const CACHE = {};

export function initWave2(ctx) { C = ctx; }

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

/* Parse Book.ch.v, Book.ch.v-v2, Book.ch.v-ch2.v2, or Book.ch.v-Book.ch2.v2 */
export function parseRange(ref) {
  const raw = String(ref || '').trim();
  const dash = raw.indexOf('-');
  const left = (dash >= 0 ? raw.slice(0, dash) : raw).split('.');
  const b = left[0] || '';
  const c1 = parseInt(left[1], 10) || 1;
  const v1 = parseInt(left[2], 10) || 1;
  let c2 = c1, v2 = v1;
  if (dash >= 0) {
    const right = raw.slice(dash + 1).split('.');
    if (right.length === 1) {
      v2 = parseInt(right[0], 10) || v1;
    } else if (right.length === 2) {
      c2 = parseInt(right[0], 10) || c1;
      v2 = parseInt(right[1], 10) || v1;
    } else if (right.length >= 3) {
      c2 = parseInt(right[1], 10) || c1;
      v2 = parseInt(right[2], 10) || v1;
    }
  }
  return { b, c1, v1, c2, v2 };
}

export function rangeContains(ref, b, c, v) {
  const r = parseRange(ref);
  if (r.b !== b) return false;
  const cur = c * 1000 + v;
  const lo = r.c1 * 1000 + r.v1;
  const hi = r.c2 * 1000 + r.v2;
  return cur >= lo && cur <= hi;
}

export function rangeLabel(ref) {
  const r = parseRange(ref);
  const base = C && C.refLabel ? C.refLabel(r.b, r.c1, r.v1) : (r.b + ' ' + r.c1 + ':' + r.v1);
  if (r.c2 !== r.c1) return base + '–' + r.c2 + ':' + r.v2;
  if (r.v2 !== r.v1) return base + '–' + r.v2;
  return base;
}

export function rangeHref(ref) {
  const r = parseRange(ref);
  return '#/read/' + r.b + '/' + r.c1 + '/' + r.v1 + (r.c2 === r.c1 && r.v2 > r.v1 ? '-' + r.v2 : '');
}

async function fetchJson(key, url) {
  if (CACHE[key]) return CACHE[key];
  CACHE[key] = fetch(url)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  return CACHE[key];
}

/* 1. Typology, Prophecy & Covenant Chains (103 chains) */
export async function loadTypologyProphecy() {
  if (CACHE.tpParsed) return CACHE.tpParsed;
  const raw = await fetchJson('tp', 'data/theology/typology-prophecy.json');
  if (!raw || !Array.isArray(raw.chains)) return null;
  const byId = new Map();
  const byBookRanges = new Map();
  for (const ch of raw.chains) {
    byId.set(ch.id, ch);
    const refs = new Set();
    for (const a of (ch.ot_anchors || [])) if (a && a.ref) refs.add(a.ref);
    for (const f of (ch.nt_fulfillments || [])) if (f && f.ref) refs.add(f.ref);
    for (const l of (ch.links || [])) if (l && l.ref) refs.add(l.ref);
    for (const ref of refs) {
      const pr = parseRange(ref);
      if (!pr.b) continue;
      if (!byBookRanges.has(pr.b)) byBookRanges.set(pr.b, []);
      byBookRanges.get(pr.b).push({ ref, pr, chain: ch });
    }
  }
  const parsed = { raw, chains: raw.chains, byId, byRef: (raw.indexes && raw.indexes.byRef) || {}, byBookRanges };
  CACHE.tpParsed = parsed;
  return parsed;
}

export async function findChainsForVerse(b, c, v) {
  const tp = await loadTypologyProphecy();
  if (!tp) return [];
  const key = b + '.' + c + '.' + v;
  const out = [];
  const seen = new Set();
  for (const id of (tp.byRef[key] || [])) {
    const ch = tp.byId.get(id);
    if (ch && !seen.has(ch.id)) { seen.add(ch.id); out.push(ch); }
  }
  const cur = c * 1000 + v;
  for (const entry of (tp.byBookRanges.get(b) || [])) {
    if (seen.has(entry.chain.id)) continue;
    const r = entry.pr;
    if (cur >= r.c1 * 1000 + r.v1 && cur <= r.c2 * 1000 + r.v2) {
      seen.add(entry.chain.id);
      out.push(entry.chain);
    }
  }
  return out;
}

/* 2. Rich Book Introductions (Batch 1: 9 Law & Gospels books) */
export async function loadRichBookIntros() {
  if (CACHE.rbiParsed) return CACHE.rbiParsed;
  const raw = await fetchJson('rbi', 'data/theology/book-intros-rich.json');
  const byBook = new Map();
  if (raw && Array.isArray(raw.books)) {
    for (const b of raw.books) {
      if (b && b.book_id) byBook.set(b.book_id, b);
    }
  }
  const parsed = { raw, byBook };
  CACHE.rbiParsed = parsed;
  return parsed;
}

export function getOutlineForChapter(richBook, ch) {
  if (!richBook || !Array.isArray(richBook.structure_outline)) return [];
  const c = parseInt(ch, 10) || 1;
  return richBook.structure_outline.filter(sec => c >= sec.chapter_start && c <= sec.chapter_end);
}

/* 3. Gospel Harmony (186 pericopes) & OT Parallels (112 groups) */
export async function loadGospelHarmony() {
  if (CACHE.ghParsed) return CACHE.ghParsed;
  const raw = await fetchJson('gh', 'data/theology/gospel-harmony.json');
  if (!raw || !Array.isArray(raw.pericopes)) return null;
  const byBook = { Matt: [], Mark: [], Luke: [], John: [] };
  const secMap = new Map((raw.sections || []).map(s => [s.id, s]));
  for (const p of raw.pericopes) {
    const passages = [];
    for (const bk of ['Matt', 'Mark', 'Luke', 'John']) {
      const arr = p.parallels && p.parallels[bk];
      if (!Array.isArray(arr)) continue;
      for (const ref of arr) {
        const pr = parseRange(ref);
        passages.push({ book: bk, ref, pr });
        byBook[bk].push({ pericope: p, ref, pr });
      }
    }
    p._passages = passages;
    p._secTitle = (secMap.get(p.section) && secMap.get(p.section).title) || p.section || '';
  }
  const parsed = { raw, sections: raw.sections || [], pericopes: raw.pericopes, byBook };
  CACHE.ghParsed = parsed;
  return parsed;
}

export async function loadOtParallels() {
  if (CACHE.otParsed) return CACHE.otParsed;
  const raw = await fetchJson('ot', 'data/theology/ot-parallels.json');
  if (!raw || !Array.isArray(raw.parallels)) return null;
  const byBook = new Map();
  const catMap = new Map((raw.categories || []).map(c => [c.id, c]));
  for (const g of raw.parallels) {
    g._catTitle = (catMap.get(g.category) && catMap.get(g.category).title) || g.category || '';
    for (const ps of (g.passages || [])) {
      const pr = parseRange(ps.ref);
      ps._pr = pr;
      const bk = ps.book || pr.b;
      if (!byBook.has(bk)) byBook.set(bk, []);
      byBook.get(bk).push({ group: g, passage: ps, pr });
    }
  }
  const parsed = { raw, categories: raw.categories || [], parallels: raw.parallels, byBook };
  CACHE.otParsed = parsed;
  return parsed;
}

export async function findParallelsForVerse(b, c, v) {
  const cur = c * 1000 + v;
  const out = [];
  if (b === 'Matt' || b === 'Mark' || b === 'Luke' || b === 'John') {
    const gh = await loadGospelHarmony();
    if (gh && gh.byBook[b]) {
      const seen = new Set();
      for (const item of gh.byBook[b]) {
        if (seen.has(item.pericope.id)) continue;
        const r = item.pr;
        if (cur >= r.c1 * 1000 + r.v1 && cur <= r.c2 * 1000 + r.v2) {
          seen.add(item.pericope.id);
          out.push({
            kind: 'gospel',
            id: item.pericope.id,
            title: item.pericope.title,
            subtitle: item.pericope._secTitle,
            setting: item.pericope.setting,
            note: item.pericope.note,
            passages: item.pericope._passages.map(ps => ({
              book: ps.book,
              ref: ps.ref,
              label: rangeLabel(ps.ref)
            }))
          });
        }
      }
    }
  }
  const ot = await loadOtParallels();
  if (ot && ot.byBook.has(b)) {
    const seen = new Set();
    for (const item of ot.byBook.get(b)) {
      if (seen.has(item.group.id)) continue;
      const r = item.pr;
      if (cur >= r.c1 * 1000 + r.v1 && cur <= r.c2 * 1000 + r.v2) {
        seen.add(item.group.id);
        out.push({
          kind: 'ot',
          id: item.group.id,
          title: item.group.title,
          subtitle: item.group._catTitle,
          setting: item.group.setting,
          note: item.group.note,
          passages: (item.group.passages || []).map(ps => ({
            book: ps.book || parseRange(ps.ref).b,
            ref: ps.ref,
            label: ps.label || rangeLabel(ps.ref)
          }))
        });
      }
    }
  }
  return out;
}

/* Load verses for a ref range (capped for fast rendering) */
async function loadPassageVerses(ref, maxVerses = 24, forceKjv = false) {
  const r = parseRange(ref);
  const out = [];
  let truncated = false;
  try {
    const tr = forceKjv ? 'kjv' : (C && C.trans ? (C.trans() === 'bsb' ? 'bsb' : 'kjv') : 'kjv');
    const bk = await C.loadBook(tr, r.b);
    let ch = r.c1, vs = r.v1;
    while (ch <= r.c2) {
      const chArr = bk.ch && bk.ch[ch - 1];
      if (!chArr) break;
      const endV = (ch === r.c2) ? Math.min(r.v2, chArr.length) : chArr.length;
      for (let v = vs; v <= endV; v++) {
        if (out.length >= maxVerses) { truncated = true; break; }
        const txt = chArr[v - 1];
        if (txt) out.push({ c: ch, v, txt });
      }
      if (truncated) break;
      ch++;
      vs = 1;
    }
  } catch (e) {}
  return { verses: out, truncated, r };
}

/* Open side-by-side (or stacked on 344px) Compare sheet */
export async function openCompareSheet(title, passages, opts) {
  if (!C || !C.openSheet) return;
  const fromVerse = opts && opts.fromVerse;
  const note = opts && opts.note;
  const setting = opts && opts.setting;
  const forceKjv = !!(opts && opts.forceKjv);
  const tr = forceKjv ? 'KJV' : (C.trans && C.trans() === 'bsb' ? 'BSB' : 'KJV');
  const eyebrow = (opts && opts.eyebrow) ? opts.eyebrow : ('Parallel comparison · ' + tr);

  const loadingHtml = '<div class="cmpwrap">'
    + '<p class="eyebrow">' + esc(eyebrow) + '</p>'
    + '<h2 class="h2">' + esc(title) + '</h2>'
    + (setting ? '<p class="dim tiny">' + esc(setting) + '</p>' : '')
    + (fromVerse ? '<div class="wlback"><button type="button" class="btn sm" data-cmp-back="1">← Back to ' + esc(C.refLabel(fromVerse.b, fromVerse.c, fromVerse.v)) + '</button></div>' : '')
    + '<div class="cmpgrid"><p class="dim">Loading passages…</p></div>'
    + '</div>';

  const cmpKey = 'cmp:' + title;
  C.openSheet(loadingHtml);
  C.sheet.dataset.key = cmpKey;

  const loaded = await Promise.all(passages.map(async ps => ({
    ps,
    data: await loadPassageVerses(ps.ref, 28, forceKjv)
  })));

  if (C.sheet.dataset.key !== cmpKey) return;
  const grid = C.sheet.querySelector('.cmpgrid');
  if (!grid) return;

  grid.innerHTML = loaded.map(({ ps, data }) => {
    const lbl = ps.label || rangeLabel(ps.ref);
    const body = data.verses.length
      ? data.verses.map(x => '<p class="cmpv"><sup class="cmpvn">' + (data.r.c1 !== data.r.c2 ? x.c + ':' : '') + x.v + '</sup>' + esc(x.txt) + '</p>').join('')
      : '<p class="dim tiny">Text unavailable for this passage.</p>';
    return '<article class="cmpcol">'
      + '<div class="cmpcol-hd">'
      + '<a class="cmplink bsgo" href="' + rangeHref(ps.ref) + '">' + esc(lbl) + '</a>'
      + '<a class="btn sm bsgo" href="' + rangeHref(ps.ref) + '">Read</a>'
      + '</div>'
      + '<div class="cmpcol-body">' + body
      + (data.truncated ? '<p class="dim tiny"><a href="' + rangeHref(ps.ref) + '">Open full passage in Reader →</a></p>' : '')
      + '</div>'
      + '</article>';
  }).join('');

  if (note) {
    grid.insertAdjacentHTML('afterend', '<p class="dim tiny cmpnote">' + esc(note) + '</p>');
  }

  const backBtn = C.sheet.querySelector('[data-cmp-back]');
  if (backBtn && fromVerse && C.openVerse) {
    backBtn.addEventListener('click', () => {
      C.openVerse(fromVerse.b, fromVerse.c, fromVerse.v, 'context');
    });
  }
}

/* Full-page Gospel Harmony & OT Parallels view (#/parallels or #/harmony) */
let parState = { tab: 'gospel', filter: 'all', q: '' };

export async function parallelsRoute(p) {
  if (!C) return false;
  if (p[1] === 'ot') parState.tab = 'ot';
  else if (p[1] === 'gospel') parState.tab = 'gospel';

  const [gh, ot] = await Promise.all([loadGospelHarmony(), loadOtParallels()]);
  const ghCount = gh ? gh.pericopes.length : 0;
  const otCount = ot ? ot.parallels.length : 0;

  const s = document.createElement('section');
  s.className = 'page pset thpage parpage';
  s.innerHTML = '<a class="xclose" href="#/hub-study" aria-label="Close">' + C.I.x + '</a>'
    + C.top()
    + '<p class="eyebrow">Study</p>'
    + '<h1 class="display sm">Parallels &amp; Harmony</h1>'
    + '<p class="dim">Compare parallel accounts across the four Gospels and the Old Testament side by side.</p>'
    + '<div class="pstabs par-tabs" role="tablist" aria-label="Parallel collections">'
    + '<button type="button" class="pstab' + (parState.tab === 'gospel' ? ' on' : '') + '" data-partab="gospel" role="tab" aria-selected="' + (parState.tab === 'gospel') + '">Gospel Harmony (' + ghCount + ')</button>'
    + '<button type="button" class="pstab' + (parState.tab === 'ot' ? ' on' : '') + '" data-partab="ot" role="tab" aria-selected="' + (parState.tab === 'ot') + '">OT Parallels (' + otCount + ')</button>'
    + '</div>'
    + '<div class="par-ctrl">'
    + '<input type="search" class="par-q" placeholder="Filter by title, book, or topic…" value="' + esc(parState.q) + '" aria-label="Filter parallels">'
    + '<div class="thcats par-cats"></div>'
    + '</div>'
    + '<p class="dim tiny par-cnt"></p>'
    + '<div class="par-list"></div>';

  C.view.replaceChildren(s);
  document.title = 'Parallels & Harmony · Living Word';

  const catsEl = s.querySelector('.par-cats');
  const listEl = s.querySelector('.par-list');
  const cntEl = s.querySelector('.par-cnt');
  const qEl = s.querySelector('.par-q');

  function renderCats() {
    const items = parState.tab === 'gospel'
      ? [{ id: 'all', title: 'All' }, { id: 'multi', title: '2+ Gospels' }, { id: 'all4', title: 'All 4 Gospels' }, ...((gh && gh.sections) || [])]
      : [{ id: 'all', title: 'All' }, ...((ot && ot.categories) || [])];
    catsEl.innerHTML = items.map(it =>
      '<button type="button" class="thcat' + (parState.filter === it.id ? ' on' : '') + '" data-parf="' + esc(it.id) + '">' + esc(it.title) + '</button>'
    ).join('');
  }

  function renderList() {
    const q = (parState.q || '').trim().toLowerCase();
    const rows = [];
    if (parState.tab === 'gospel' && gh) {
      for (const per of gh.pericopes) {
        const ps = per._passages || [];
        if (parState.filter === 'multi' && ps.length < 2) continue;
        if (parState.filter === 'all4' && new Set(ps.map(x => x.book)).size < 4) continue;
        if (parState.filter !== 'all' && parState.filter !== 'multi' && parState.filter !== 'all4' && per.section !== parState.filter) continue;
        if (q) {
          const hay = (per.title + ' ' + per._secTitle + ' ' + (per.setting || '') + ' ' + (per.tags || []).join(' ') + ' ' + ps.map(x => x.book + ' ' + x.ref).join(' ')).toLowerCase();
          if (!hay.includes(q)) continue;
        }
        rows.push({
          id: per.id,
          order: per.order,
          title: per.title,
          sub: per._secTitle,
          setting: per.setting,
          note: per.note,
          passages: ps.map(x => ({ book: x.book, ref: x.ref, label: rangeLabel(x.ref) }))
        });
      }
    } else if (parState.tab === 'ot' && ot) {
      for (const g of ot.parallels) {
        if (parState.filter !== 'all' && g.category !== parState.filter) continue;
        const ps = (g.passages || []).map(x => ({ book: x.book, ref: x.ref, label: x.label || rangeLabel(x.ref) }));
        if (q) {
          const hay = (g.title + ' ' + g._catTitle + ' ' + (g.tags || []).join(' ') + ' ' + ps.map(x => x.label + ' ' + x.ref).join(' ')).toLowerCase();
          if (!hay.includes(q)) continue;
        }
        rows.push({
          id: g.id,
          order: g.order,
          title: g.title,
          sub: g._catTitle,
          setting: g.setting,
          note: g.note,
          passages: ps
        });
      }
    }

    cntEl.textContent = rows.length + (rows.length === 1 ? ' entry' : ' entries');
    if (!rows.length) {
      listEl.innerHTML = '<p class="dim">No matching parallel passages.</p>';
      return;
    }

    const rowMap = new Map(rows.map(r => [r.id, r]));
    listEl.innerHTML = rows.map(r => {
      const pills = r.passages.map(ps =>
        '<a class="chip conn" href="' + rangeHref(ps.ref) + '">' + esc(ps.label) + '</a>'
      ).join('');
      const cmpBtn = r.passages.length >= 2
        ? '<button type="button" class="btn sm gold" data-parcmp="' + esc(r.id) + '">Compare (' + r.passages.length + ')</button>'
        : '';
      return '<article class="parcard">'
        + '<div class="parcard-hd">'
        + '<div class="parcard-t"><span class="parnum">#' + r.order + '</span><b>' + esc(r.title) + '</b></div>'
        + cmpBtn
        + '</div>'
        + '<p class="dim tiny parsub">' + esc(r.sub) + (r.setting ? ' · ' + esc(r.setting) : '') + '</p>'
        + '<div class="chips conns">' + pills + '</div>'
        + (r.note ? '<p class="dim tiny parnote">' + esc(r.note) + '</p>' : '')
        + '</article>';
    }).join('');

    listEl._rowMap = rowMap;
  }

  s.addEventListener('click', e => {
    const tb = e.target.closest('[data-partab]');
    if (tb) {
      parState.tab = tb.dataset.partab;
      parState.filter = 'all';
      s.querySelectorAll('[data-partab]').forEach(b => {
        const on = b.dataset.partab === parState.tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      renderCats();
      renderList();
      return;
    }
    const fb = e.target.closest('[data-parf]');
    if (fb) {
      parState.filter = fb.dataset.parf;
      renderCats();
      renderList();
      return;
    }
    const cb = e.target.closest('[data-parcmp]');
    if (cb && listEl._rowMap) {
      const r = listEl._rowMap.get(cb.dataset.parcmp);
      if (r) openCompareSheet(r.title, r.passages, { note: r.note, setting: r.setting });
    }
  });

  qEl.addEventListener('input', () => {
    parState.q = qEl.value;
    renderList();
  });

  renderCats();
  renderList();
  return true;
}


/* ============================================================
   4. WAVE 3A: OT-in-NT QUOTATIONS & ALLUSIONS (350 entries)
   ============================================================ */
const NT_BOOK_ORDER = ['Matt','Mark','Luke','John','Acts','Rom','1Cor','2Cor','Gal','Eph','Phil','Col','1Thess','2Thess','1Tim','2Tim','Titus','Phlm','Heb','Jas','1Pet','2Pet','1John','2John','3John','Jude','Rev'];
const OT_BOOK_ORDER = ['Gen','Exod','Lev','Num','Deut','Josh','Judg','Ruth','1Sam','2Sam','1Kgs','2Kgs','1Chr','2Chr','Ezra','Neh','Esth','Job','Ps','Prov','Eccl','Song','Isa','Jer','Lam','Ezek','Dan','Hos','Joel','Amos','Obad','Jonah','Mic','Nah','Hab','Zeph','Hag','Zech','Mal'];

function bookNameOf(id) {
  if (!C || !C.refLabel) return id;
  return String(C.refLabel(id, 1, 1)).replace(/\s+1:1$/, '').trim() || id;
}

export async function loadOtNtQuotations() {
  if (CACHE.quot) return CACHE.quot;
  CACHE.quot = fetchJson('quot_raw', 'data/theology/ot-nt-quotations.json').then(d => {
    const quotations = (d && Array.isArray(d.quotations)) ? d.quotations : [];
    const byId = new Map();
    for (const q of quotations) {
      if (q && q.id) byId.set(q.id, q);
    }
    return {
      meta: (d && d.meta) || {},
      quotations,
      byId,
      byNt: (d && d.by_nt) || {},
      byOt: (d && d.by_ot) || {}
    };
  });
  return CACHE.quot;
}

export async function findQuotationsForVerse(b, c, v) {
  const data = await loadOtNtQuotations();
  if (!data || !data.quotations.length) return { quotesOt: [], quotedInNt: [] };
  const key = b + '.' + c + '.' + v;
  const pick = (ids) => {
    if (!Array.isArray(ids) || !ids.length) return [];
    const seen = new Set();
    const out = [];
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const q = data.byId.get(id);
      if (q) out.push(q);
    }
    return out;
  };
  return {
    quotesOt: pick(data.byNt[key]),
    quotedInNt: pick(data.byOt[key])
  };
}

export async function loadKjvPreview(ref, maxChars = 260) {
  const { verses } = await loadPassageVerses(ref, 4, true);
  if (!verses.length) return '';
  const joined = verses.map(x => x.txt).join(' ').replace(/\s+/g, ' ').trim();
  return joined.length > maxChars ? joined.slice(0, maxChars).replace(/\s+\S*$/, '') + '…' : joined;
}

export function openQuotationCompare(q, fromVerse) {
  if (!q) return;
  const ntLbl = rangeLabel(q.nt_ref);
  const otLbl = rangeLabel(q.ot_ref);
  const typeLbl = q.type === 'direct_quote' ? 'Direct OT quotation' : 'OT allusion';
  const setting = [q.speaker, q.formula ? '“' + q.formula + '”' : ''].filter(Boolean).join(' · ');
  openCompareSheet(
    ntLbl + ' · ' + otLbl,
    [
      { ref: q.nt_ref, label: 'NT · ' + ntLbl },
      { ref: q.ot_ref, label: 'OT · ' + otLbl }
    ],
    {
      fromVerse: fromVerse || null,
      eyebrow: typeLbl + ' · KJV',
      setting,
      note: q.note || '',
      forceKjv: true
    }
  );
}

let quotState = { type: 'all', nt: 'all', ot: 'all', q: '', limit: 40 };

export async function quotationsRoute(p) {
  if (!C) return false;
  if (p && p[1]) {
    const arg = decodeURIComponent(p[1]);
    if (NT_BOOK_ORDER.includes(arg)) { quotState.nt = arg; quotState.ot = 'all'; }
    else if (OT_BOOK_ORDER.includes(arg)) { quotState.ot = arg; quotState.nt = 'all'; }
    else if (arg === 'direct' || arg === 'direct_quote') quotState.type = 'direct_quote';
    else if (arg === 'allusion' || arg === 'clear_allusion') quotState.type = 'clear_allusion';
    quotState.limit = 40;
  }

  const data = await loadOtNtQuotations();
  const list = data.quotations || [];
  const total = list.length;
  const directCnt = list.filter(x => x.type === 'direct_quote').length;
  const allusionCnt = list.filter(x => x.type === 'clear_allusion').length;

  const ntCounts = new Map();
  const otCounts = new Map();
  for (const q of list) {
    const nb = String(q.nt_ref || '').split('.')[0];
    const ob = String(q.ot_ref || '').split('.')[0];
    if (nb) ntCounts.set(nb, (ntCounts.get(nb) || 0) + 1);
    if (ob) otCounts.set(ob, (otCounts.get(ob) || 0) + 1);
  }
  const ntBooks = [...ntCounts.keys()].sort((a, b) => {
    const ia = NT_BOOK_ORDER.indexOf(a), ib = NT_BOOK_ORDER.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
  const otBooks = [...otCounts.keys()].sort((a, b) => {
    const ia = OT_BOOK_ORDER.indexOf(a), ib = OT_BOOK_ORDER.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });

  const s = document.createElement('section');
  s.className = 'page pset thpage';
  s.innerHTML = '<a class="xclose" href="#/theology" aria-label="Close">' + C.I.x + '</a>'
    + C.top()
    + '<p class="eyebrow">Theology · ' + total + ' quotations</p>'
    + '<h1 class="display sm">OT in the NT</h1>'
    + '<p class="dim">Old Testament quotations and clear allusions in the New Testament, verified against the KJV.</p>'
    + '<div class="pstabs" role="tablist" aria-label="Quotation type">'
    + '<button type="button" class="pstab' + (quotState.type === 'all' ? ' on' : '') + '" role="tab" aria-selected="' + (quotState.type === 'all') + '" data-qtype="all">All (' + total + ')</button>'
    + '<button type="button" class="pstab' + (quotState.type === 'direct_quote' ? ' on' : '') + '" role="tab" aria-selected="' + (quotState.type === 'direct_quote') + '" data-qtype="direct_quote">Direct quote (' + directCnt + ')</button>'
    + '<button type="button" class="pstab' + (quotState.type === 'clear_allusion' ? ' on' : '') + '" role="tab" aria-selected="' + (quotState.type === 'clear_allusion') + '" data-qtype="clear_allusion">Allusion (' + allusionCnt + ')</button>'
    + '</div>'
    + '<div class="par-ctrl">'
    + '<div class="qsel-row">'
    + '<select class="qsel" id="qNtSel" aria-label="Filter by New Testament book">'
    + '<option value="all">All NT books (' + ntBooks.length + ')</option>'
    + ntBooks.map(id => '<option value="' + esc(id) + '"' + (quotState.nt === id ? ' selected' : '') + '>' + esc(bookNameOf(id)) + ' (' + ntCounts.get(id) + ')</option>').join('')
    + '</select>'
    + '<select class="qsel" id="qOtSel" aria-label="Filter by Old Testament book">'
    + '<option value="all">All OT books (' + otBooks.length + ')</option>'
    + otBooks.map(id => '<option value="' + esc(id) + '"' + (quotState.ot === id ? ' selected' : '') + '>' + esc(bookNameOf(id)) + ' (' + otCounts.get(id) + ')</option>').join('')
    + '</select>'
    + '</div>'
    + '<input type="search" class="par-q" id="qSearch" placeholder="Search ref, speaker, formula, theme, or note…" value="' + esc(quotState.q) + '" aria-label="Search OT-in-NT quotations">'
    + '</div>'
    + '<p class="dim tiny par-cnt" id="qCnt"></p>'
    + '<div class="par-list" id="qList"></div>'
    + '<div class="ssmore" id="qMore"></div>';

  C.view.textContent = '';
  C.view.appendChild(s);
  document.title = 'OT in the NT · Living Word';

  const ntSel = s.querySelector('#qNtSel');
  const otSel = s.querySelector('#qOtSel');
  const qEl = s.querySelector('#qSearch');
  const cntEl = s.querySelector('#qCnt');
  const listEl = s.querySelector('#qList');
  const moreEl = s.querySelector('#qMore');

  function renderList() {
    const q = (quotState.q || '').trim().toLowerCase();
    const rows = list.filter(item => {
      if (quotState.type !== 'all' && item.type !== quotState.type) return false;
      const nb = String(item.nt_ref || '').split('.')[0];
      const ob = String(item.ot_ref || '').split('.')[0];
      if (quotState.nt !== 'all' && nb !== quotState.nt) return false;
      if (quotState.ot !== 'all' && ob !== quotState.ot) return false;
      if (q) {
        const hay = (
          rangeLabel(item.nt_ref) + ' ' + rangeLabel(item.ot_ref) + ' '
          + (item.nt_ref || '') + ' ' + (item.ot_ref || '') + ' '
          + (item.speaker || '') + ' ' + (item.formula || '') + ' '
          + (item.note || '') + ' ' + ((item.theme || []).join(' '))
        ).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const shown = rows.slice(0, quotState.limit);
    cntEl.textContent = 'Showing ' + shown.length + ' of ' + rows.length + ' matching (' + total + ' total)';

    if (!rows.length) {
      listEl.innerHTML = '<p class="dim">No matching quotations.</p>';
      moreEl.innerHTML = '';
      return;
    }

    listEl.innerHTML = shown.map(item => {
      const isDirect = item.type === 'direct_quote';
      const badge = '<span class="thtag ' + (isDirect ? 'q-direct' : 'q-allusion') + '">' + (isDirect ? 'Direct quote' : 'Allusion') + '</span>';
      const ntLbl = rangeLabel(item.nt_ref);
      const otLbl = rangeLabel(item.ot_ref);
      const metaParts = [];
      if (item.speaker) metaParts.push(item.speaker);
      if (item.formula) metaParts.push('“' + item.formula + '”');
      const themes = Array.isArray(item.theme) && item.theme.length
        ? '<div class="qthemes">' + item.theme.slice(0, 4).map(t => '<span class="qtheme">' + esc(String(t).replace(/_/g, ' ')) + '</span>').join('') + '</div>'
        : '';
      return '<article class="parcard qcard">'
        + '<div class="qcard-hd">'
        + '<div class="qcard-refs">'
        + '<a class="chip conn" data-ach-quote="' + esc(item.id) + '" data-ach-side="nt" href="' + rangeHref(item.nt_ref) + '">' + esc(ntLbl) + '</a>'
        + '<span class="dim tiny qarr" aria-hidden="true">←</span>'
        + '<a class="chip conn" data-ach-quote="' + esc(item.id) + '" data-ach-side="ot" href="' + rangeHref(item.ot_ref) + '">' + esc(otLbl) + '</a>'
        + badge
        + '</div>'
        + '<button type="button" class="btn sm gold" data-qcmp="' + esc(item.id) + '">Compare</button>'
        + '</div>'
        + (metaParts.length ? '<p class="dim tiny parsub">' + esc(metaParts.join(' · ')) + '</p>' : '')
        + (item.note ? '<p class="dim tiny parnote">' + esc(item.note) + '</p>' : '')
        + themes
        + '</article>';
    }).join('');

    const rem = rows.length - shown.length;
    moreEl.innerHTML = rem > 0
      ? '<button type="button" class="btn sm" id="qMoreBtn">Show more (' + rem + ' remaining)</button>'
      : '';
  }

  s.addEventListener('click', e => {
    const tb = e.target.closest('[data-qtype]');
    if (tb) {
      quotState.type = tb.dataset.qtype;
      quotState.limit = 40;
      s.querySelectorAll('[data-qtype]').forEach(b => {
        const on = b.dataset.qtype === quotState.type;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      renderList();
      return;
    }
    const cb = e.target.closest('[data-qcmp]');
    if (cb) {
      const item = data.byId.get(cb.dataset.qcmp);
      if (item) openQuotationCompare(item, null);
      return;
    }
    if (e.target.closest('#qMoreBtn')) {
      quotState.limit += 60;
      renderList();
    }
  });

  ntSel.addEventListener('change', () => {
    quotState.nt = ntSel.value;
    quotState.limit = 40;
    renderList();
  });
  otSel.addEventListener('change', () => {
    quotState.ot = otSel.value;
    quotState.limit = 40;
    renderList();
  });
  qEl.addEventListener('input', () => {
    quotState.q = qEl.value;
    quotState.limit = 40;
    renderList();
  });

  renderList();
  return true;
}
