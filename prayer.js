/* Prayer & Hymns hub. Content lives in data/prayer-hymns and is replaced by copying build outputs. */
const BASE = 'data/prayer-hymns/';
const LIST_KEY = 'lw.prayer.list.v1';
const NOTE_KEY = 'lw.prayer.notes.v1';
const DONE_KEY = 'lw.prayer.guidedDone.v1';
const HOOK_KEY = 'lw.prayer.achhooks.v1';
const XSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const TABS = [['prayer','Prayer'],['scripture','Hymns of Scripture'],['hymns','Hymns'],['worship','Worship']];
const GENERIC = ['Read it slowly once more.', 'Thank God for what this verse says about Him.', 'Ask God to help you live it today.', 'Pray it for someone you love.'];

let prayers = null, scripture = null, catalog = null, books = null, feelings = null;
let listScroll = 0;
let guidedStep = {};
let deleted = null;
let prayerRouteSeq = 0;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const view = () => document.getElementById('view');

function localDate(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function loadJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; }
}
function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function listItems() { const v = loadJSON(LIST_KEY, []); return Array.isArray(v) ? v : []; }
function saveList(v) { saveJSON(LIST_KEY, v); }

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.json();
}
async function loadContent() {
  if (!prayers) prayers = await getJSON(BASE + 'prayers.json');
  if (!scripture) scripture = await getJSON(BASE + 'songs-in-scripture.json');
  if (!books) books = (await getJSON('data/books.json')).books;
  if (!feelings) feelings = await getJSON('data/feelings.json');
  if (!catalog) {
    try {
      const r = await fetch(BASE + 'song-catalog.json', { cache: 'no-store' });
      catalog = r.ok ? await r.json() : await getJSON(BASE + 'song-catalog.sample.json');
    } catch (e) {
      catalog = await getJSON(BASE + 'song-catalog.sample.json');
    }
    if (!catalog || !Array.isArray(catalog.songs)) catalog = { songs: [] };
  }
}

function bookName(id) {
  const b = (books || []).find(x => x.id === id);
  return b ? b.name : id;
}
function refLabel(r) {
  if (!r) return '';
  const [b, c, v1, v2] = r;
  const name = bookName(b);
  if (v2 && v2 !== v1) return name + ' ' + c + ':' + v1 + '–' + v2;
  return name + ' ' + c + ':' + v1;
}
function readHref(r) {
  if (!r) return '#/read/Ps/120';
  return '#/read/' + encodeURIComponent(r[0]) + '/' + r[1] + '/' + r[2];
}
function deskBtn(ref, label) {
  if (!ref) return '';
  return '<button type="button" class="dkadd" data-dkadd="' + esc(ref) + '" data-desk-ref="' + esc(ref) + '" aria-label="Add ' + esc(label || ref) + ' to Study Desk" title="Add to Study Desk">+</button>';
}
async function kjvRange(r) {
  if (!r) return '';
  const bk = await getJSON('data/kjv/' + r[0] + '.json');
  const ch = bk.ch[r[1] - 1] || [];
  const end = r[3] || r[2];
  const out = [];
  for (let v = r[2]; v <= end; v++) {
    const t = ch[v - 1];
    if (t) out.push(String(t).replace(/<[^>]*>/g, ''));
  }
  return out.join(' ');
}

function hook(event, data) {
  const st = loadJSON(HOOK_KEY, { guided: [], scripture: [], answered: false, votd: false, pending: true });
  st.pending = true;
  if (event === 'prayer:guided-completed' && data && data.id && !st.guided.includes(data.id)) st.guided.push(data.id);
  if (event === 'hymns:scripture-opened' && data && data.id && !st.scripture.includes(data.id)) st.scripture.push(data.id);
  if (event === 'prayer:answered-recorded') st.answered = true;
  if (event === 'prayer:votd-completed') st.votd = true;
  saveJSON(HOOK_KEY, st);
  try { window.lw && window.lw.ach && window.lw.ach.emit && window.lw.ach.emit(event, data || {}); } catch (e) {}
}

function closeBtn(href) {
  return '<a class="phx" href="' + href + '" aria-label="Close" data-ph-close>' + XSVG + '</a>';
}
function tabsHTML(active) {
  return '<nav class="phtabs" aria-label="Prayer and Hymns">' + TABS.map(([id, label]) =>
    '<a class="phtab' + (id === active ? ' on' : '') + '" href="#/prayer-hymns/' + id + '"' + (id === active ? ' aria-current="page"' : '') + '>' + label + '</a>'
  ).join('') + '</nav>';
}
function shell(active, body, closeHref) {
  return '<section class="page phpage">' + closeBtn(closeHref || '#/') +
    '<p class="eyebrow">Living Word</p><h1 class="display sm">Prayer &amp; Hymns</h1>' +
    tabsHTML(active) + body + '</section>';
}

function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const p = path.split('/').filter(Boolean);
  const q = new URLSearchParams(qs || '');
  return { p, q };
}

function votdRef() {
  if (window.LW && typeof window.LW.votdRef === 'function') return window.LW.votdRef();
  const refs = (prayers && prayers.votd && prayers.votd.refs) || [];
  const dn = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  return refs[dn % refs.length] || 'John.3.16';
}

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function feelingLabel(id) {
  const f = (feelings.feelings || []).find(x => x.id === id);
  return f ? f.label : id;
}
function feelingWords(id) {
  const f = (feelings.feelings || []).find(x => x.id === id);
  if (!f) return [id];
  return [f.label, f.id, f.mood].concat(f.synonyms || []).filter(Boolean);
}

function parseVerseQuery(q) {
  const m = /^(.+?)\s+(\d+)(?::(\d+))?$/.exec(String(q || '').trim());
  if (!m) return null;
  const name = norm(m[1]);
  const b = (books || []).find(x => {
    const n = norm(x.name), id = norm(x.id);
    return n === name || id === name || n.startsWith(name) || id.startsWith(name);
  });
  if (!b) return null;
  return { b: b.id, c: +m[2], v: m[3] ? +m[3] : null };
}

function songWriters(s) {
  return (s.writers || []).map(w => w.name).filter(Boolean);
}
function ytQuery(s) {
  if (s.ytMusicQuery) return s.ytMusicQuery;
  const w = songWriters(s)[0] || s.artist || '';
  return (s.title + (w ? ' ' + w : '')).trim();
}
function ytUrl(q) {
  return 'https://music.youtube.com/search?q=' + encodeURIComponent(q);
}
function openYt(q) {
  const url = ytUrl(q);
  const android = /Android/i.test(navigator.userAgent || '');
  if (android) {
    const intent = 'intent://music.youtube.com/search?q=' + encodeURIComponent(q) +
      '#Intent;scheme=https;package=com.google.android.apps.youtube.music;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
    location.href = intent;
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

function scoreSong(s, q) {
  const nq = norm(q);
  if (!nq) return null;
  const title = norm(s.title);
  const alts = (s.altTitles || []).map(norm);
  if (title.startsWith(nq) || alts.some(a => a.startsWith(nq))) return { rank: 0, why: 'Title' };
  if (title.includes(nq) || alts.some(a => a.includes(nq))) return { rank: 1, why: 'Title' };
  const writers = songWriters(s).map(norm);
  if (writers.some(w => w.includes(nq))) return { rank: 2, why: 'Writer: ' + songWriters(s).find(w => norm(w).includes(nq)) };
  for (const fid of s.feelings || []) {
    if (feelingWords(fid).some(w => norm(w).includes(nq) || nq.includes(norm(w)))) return { rank: 3, why: 'Feeling: ' + feelingLabel(fid) };
  }
  if ((s.themes || []).some(t => norm(t).includes(nq))) return { rank: 3, why: 'Theme: ' + (s.themes || []).find(t => norm(t).includes(nq)) };
  const vr = parseVerseQuery(q);
  if (vr) {
    const hit = (s.scriptureBasis || []).find(sb => {
      const r = sb.r || [];
      if (r[0] !== vr.b || +r[1] !== vr.c) return false;
      if (!vr.v) return true;
      const a = +r[2], b = +(r[3] || r[2]);
      return vr.v >= a && vr.v <= b;
    });
    if (hit) return { rank: 4, why: refLabel(hit.r) };
  }
  return null;
}

function suggestions(q, kind) {
  const songs = (catalog.songs || []).filter(s => !kind || s.kind === kind);
  const hits = [];
  for (const s of songs) {
    const sc = scoreSong(s, q);
    if (sc) hits.push({ s, ...sc });
  }
  hits.sort((a, b) => a.rank - b.rank || a.s.title.localeCompare(b.s.title));
  return hits.slice(0, 8);
}

function searchBlock(kind, q) {
  const ph = kind === 'worship' ? 'Search worship songs by title, writer, feeling or verse' : 'Search hymns by title, writer, feeling or verse';
  return '<form class="feelform phsearch" role="search">' +
    '<label class="feellbl" for="phq">' + (kind === 'worship' ? 'Find a worship song' : 'Find a hymn') + '</label>' +
    '<div class="feelrow"><input id="phq" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + ph + '" value="' + esc(q || '') + '">' +
    '<button class="btn gold" type="submit">Search</button></div></form>' +
    '<div id="ph-suggest" class="lwsg phsug" role="listbox" aria-label="Song suggestions" hidden></div>';
}

function renderSuggest(q, kind) {
  const box = document.getElementById('ph-suggest');
  if (!box) return;
  const query = (q || '').trim();
  if (!query) { box.hidden = true; box.innerHTML = ''; return; }
  const hits = suggestions(query, kind);
  const base = kind === 'worship' ? '#/prayer-hymns/worship/' : '#/prayer-hymns/hymns/';
  let h = '';
  if (!hits.length) h += '<p class="phnone">No songs in the catalog match.</p>';
  h += hits.map((hit, i) => '<a class="lwsg-row phsg" role="option" id="phsg-' + i + '" href="' + base + encodeURIComponent(hit.s.id) + '">' +
    '<b>' + esc(hit.s.title) + '</b><small>' + esc(songWriters(hit.s).join(', ')) + (hit.why ? ' · ' + esc(hit.why) : '') + '</small></a>').join('');
  h += '<button type="button" class="lwsg-row phsg phyt" role="option" data-ytq="' + esc(query) + '">Search YouTube Music for \'' + esc(query) + '\'</button>';
  box.innerHTML = h;
  box.hidden = false;
}

function chips(songKind, feeling, theme) {
  const moods = feelings.moods || [];
  const songs = (catalog.songs || []).filter(s => s.kind === songKind);
  const themes = [...new Set(songs.flatMap(s => s.themes || []))].sort();
  const moodIds = new Set();
  const feelingChips = (feelings.feelings || []).filter(f => {
    if (moodIds.has(f.mood)) return false;
    moodIds.add(f.mood);
    return true;
  });
  const moodLabel = id => ((moods.find(m => m.id === id) || {}).label) || id;
  return '<div class="phchips" aria-label="Feelings">' + feelingChips.slice(0, 14).map(f =>
    '<button type="button" class="phchip' + (feeling === f.id || feeling === f.mood ? ' on' : '') + '" data-ph-feel="' + esc(f.id) + '">' + esc(moodLabel(f.mood)) + '</button>'
  ).join('') + '</div>' +
  '<div class="phchips" aria-label="Themes">' + themes.map(t =>
    '<button type="button" class="phchip' + (theme === t ? ' on' : '') + '" data-ph-theme="' + esc(t) + '">' + esc(t) + '</button>'
  ).join('') + '</div>';
}

function songRows(songKind, feeling, theme, verse) {
  let songs = (catalog.songs || []).filter(s => s.kind === songKind);
  if (feeling) {
    const f = (feelings.feelings || []).find(x => x.id === feeling);
    const mood = f ? f.mood : feeling;
    const ids = new Set((feelings.feelings || []).filter(x => x.id === feeling || x.mood === mood).map(x => x.id));
    songs = songs.filter(s => (s.feelings || []).some(id => ids.has(id)));
  }
  if (theme) songs = songs.filter(s => (s.themes || []).includes(theme));
  if (verse) {
    const [b, c, v] = verse;
    songs = songs.filter(s => (s.scriptureBasis || []).some(sb => {
      const r = sb.r || [];
      return r[0] === b && +r[1] === +c && +v >= +r[2] && +v <= +(r[3] || r[2]);
    }));
  }
  const base = songKind === 'worship' ? '#/prayer-hymns/worship/' : '#/prayer-hymns/hymns/';
  if (!songs.length) return '<p class="dim">No songs in the catalog match.</p>';
  return '<div class="phlist">' + songs.map(s => '<a class="phrow" href="' + base + encodeURIComponent(s.id) + '"><b>' + esc(s.title) + '</b><small>' + esc(songWriters(s).join(', ')) + '</small></a>').join('') + '</div>';
}

async function renderSongs(kind, q) {
  const songKind = kind === 'worship' ? 'worship' : 'hymn';
  const feeling = q.get('feeling') || '';
  const theme = q.get('theme') || '';
  const verse = q.get('verse') ? q.get('verse').split('.') : null;
  const sample = catalog.sample ? '<p class="dim tiny">Sample catalog until the verified song list is added.</p>' : '';
  const body = searchBlock(kind, '') + sample + chips(songKind, feeling, theme) + '<div id="ph-songs">' + songRows(songKind, feeling, theme, verse) + '</div>';
  view().innerHTML = shell(kind, body, '#/');
  const input = document.getElementById('phq');
  input.addEventListener('input', () => renderSuggest(input.value, songKind));
  input.form.addEventListener('submit', e => { e.preventDefault(); renderSuggest(input.value, songKind); });
}

function songDetail(kind, id) {
  const s = (catalog.songs || []).find(x => x.id === id && x.kind === (kind === 'worship' ? 'worship' : 'hymn'));
  const back = '#/prayer-hymns/' + kind;
  if (!s) {
    location.replace(back);
    return;
  }
  const writers = (s.writers || []).map(w => esc(w.name) + ' <small>(' + esc(String(w.role || '').replace(/-/g, ' ')) + ')</small>').join(', ');
  const basis = (s.scriptureBasis || []).map(sb => {
    const ref = sb.ref || (sb.r ? sb.r[0] + '.' + sb.r[1] + '.' + sb.r[2] : '');
    return '<div class="phbasis"><a href="' + readHref(sb.r) + '">' + esc(refLabel(sb.r)) + '</a>' + deskBtn(ref, refLabel(sb.r)) +
      (sb.connects ? '<p>' + esc(sb.connects) + '</p>' : '') + '</div>';
  }).join('');
  const tags = (s.feelings || []).map(f => '<span class="phtag">' + esc(feelingLabel(f)) + '</span>').join('') +
    (s.themes || []).map(t => '<span class="phtag">' + esc(t) + '</span>').join('');
  const lyrics = (s.publicDomain && s.lyricsPD) ? '<div class="phlyrics">' + esc(s.lyricsPD).replace(/\n/g, '<br>') + '</div>' : '';
  const q = ytQuery(s);
  view().innerHTML = '<section class="page phpage">' + closeBtn(back) +
    '<p class="eyebrow">' + (kind === 'worship' ? 'Worship' : 'Hymns') + '</p>' +
    '<h1 class="display sm">' + esc(s.title) + '</h1>' +
    '<p class="phwriters">' + writers + (s.year ? ' · ' + esc(s.year) : '') + '</p>' +
    '<h2 class="h2">Scripture basis</h2>' + basis +
    '<div class="phchips">' + tags + '</div>' + lyrics +
    '<p><button type="button" class="btn gold" data-ytq="' + esc(q) + '">Listen on YouTube Music</button></p>' +
    '<p><button type="button" class="btn" data-ytq="' + esc(q) + '">Search YouTube Music for \'' + esc(q) + '\'</button></p>' +
    '</section>';
}

async function renderPrayer(feeling, current = () => true) {
  const ref = votdRef();
  const [b, c, v] = ref.split('.');
  let text = '';
  try { text = await kjvRange([b, +c, +v, +v]); } catch (e) {}
  if (!current()) return;
  const guided = (prayers.guided || []).filter(g => !feeling || (g.feelings || []).includes(feeling));
  const lib = prayers.library || [];
  const group = t => lib.filter(x => x.testament === t).map(x => {
    const people = (x.personIds || []).map(id => '<span class="phwho" data-person="' + esc(id) + '">' + esc(x.who || '') + '</span>').join('');
    return '<div class="phrowline"><a class="phrow" href="' + readHref(x.r) + '"><b>' + esc(x.title) + '</b><small>' + esc(x.who || '') + ' · ' + esc(refLabel(x.r)) + '</small><span>' + esc(x.occasion || '') + '</span></a>' + deskBtn(x.ref, refLabel(x.r)) + '</div>';
  }).join('');
  const body = '<section class="phcard"><p class="eyebrow">Pray today\'s verse · ' + esc(bookName(b) + ' ' + c + ':' + v) + '</p>' +
    '<q class="phverse">' + esc(text) + '</q>' +
    '<div class="phacts"><a class="btn gold" href="#/prayer-hymns/prayer/votd">Pray this verse</a>' + deskBtn(ref, ref) + '</div></section>' +
    (feeling ? '<p class="dim">Guided prayers for this feeling.</p>' : '') +
    '<h2 class="h2">Pray through Scripture</h2><div class="phlist">' +
    guided.map(g => '<a class="phrow" href="#/prayer-hymns/prayer/guided/' + encodeURIComponent(g.id) + '"><b>' + esc(g.title) + '</b><small>' + esc(refLabel(g.r && g.r[0])) + ' · ' + (g.sections || []).length + ' sections</small></a>').join('') +
    '</div>' +
    '<h2 class="h2">Prayers of the Bible</h2><h3 class="phsub">Old Testament</h3>' + group('OT') +
    '<h3 class="phsub">New Testament</h3>' + group('NT') +
    '<h2 class="h2">My prayer list</h2><p><a class="btn" href="#/prayer-hymns/prayer/list">Open my prayer list</a></p>' +
    '<h2 class="h2">He answered</h2><p><a class="btn" href="#/prayer-hymns/prayer/answered">Open He answered</a></p>';
  view().innerHTML = shell('prayer', body, '#/');
  linkPeople();
}

function linkPeople() {
  const base = window.LW && window.LW.entHasBase;
  // Person pages are Base. Leave names as plain text unless Base is available.
}

async function renderGuided(id, votdMode, current = () => true) {
  let sections, title, noteId, back = '#/prayer-hymns/prayer';
  if (votdMode) {
    const ref = votdRef();
    const [b, c, v] = ref.split('.');
    const custom = prayers.votd && prayers.votd.votdPrompts && prayers.votd.votdPrompts[ref];
    const prompts = (custom && custom.length) ? custom : ((prayers.votd && prayers.votd.genericPrompts) || GENERIC);
    sections = prompts.map(p => ({ r: [b, +c, +v, +v], ref, prompt: p }));
    title = 'Pray today\'s verse';
    noteId = 'votd';
  } else {
    const g = (prayers.guided || []).find(x => x.id === id);
    if (!g) { location.replace('#/prayer-hymns/prayer'); return; }
    sections = g.sections || [];
    title = g.title;
    noteId = g.id;
  }
  const key = votdMode ? 'votd' : id;
  let i = guidedStep[key] || 0;
  if (i >= sections.length) i = 0;
  const sec = sections[i];
  let text = '';
  try { text = await kjvRange(sec.r); } catch (e) {}
  if (!current()) return;
  const last = i === sections.length - 1;
  const notes = loadJSON(NOTE_KEY, {});
  view().innerHTML = '<section class="page phpage">' + closeBtn(back) +
    '<p class="eyebrow">' + esc(title) + '</p>' +
    '<h1 class="display sm">' + esc(refLabel(sec.r)) + '</h1>' +
    '<q class="phverse">' + esc(text) + '</q>' +
    deskBtn(sec.ref || (sec.r[0] + '.' + sec.r[1] + '.' + sec.r[2]), refLabel(sec.r)) +
    '<p class="phprompt">' + esc(sec.prompt) + '</p>' +
    '<p class="phprog">' + (i + 1) + ' of ' + sections.length + '</p>' +
    '<div class="phacts">' +
    '<button type="button" class="btn" data-ph-prev' + (i === 0 ? ' disabled' : '') + '>Previous</button>' +
    (last ? '<button type="button" class="btn gold" data-ph-amen>Amen</button>' : '<button type="button" class="btn gold" data-ph-next>Next</button>') +
    '</div>' +
    (last ? '<p><button type="button" class="btn" data-ph-again>Pray again</button></p>' : '') +
    '<label class="phnote">Write a line (kept on this device)<textarea data-ph-note="' + esc(noteId) + '" rows="2">' + esc(notes[noteId] || '') + '</textarea></label>' +
    '<p><a class="btn" href="#/prayer-hymns/prayer/list?attach=' + encodeURIComponent(sec.ref || '') + '">Add to my prayer list</a></p>' +
    '</section>';
  view().dataset.phKey = key;
  view().dataset.phVotd = votdMode ? '1' : '';
  view().dataset.phId = id || '';
}

function renderList(answeredOnly, attach) {
  const items = listItems();
  const open = items.filter(x => !x.answered);
  const done = items.filter(x => x.answered).slice().sort((a, b) => String(b.answered.date).localeCompare(String(a.answered.date)));
  const rows = (answeredOnly ? done : open).map(x => {
    const verses = (x.verses || []).map(r => '<a href="' + readHref(r) + '">' + esc(refLabel(r)) + '</a>').join(' ');
    const desk = (x.verses || []).map(r => r[0] + '.' + r[1] + '.' + r[2]).join(';');
    return '<article class="phitem" data-id="' + esc(x.id) + '"><b>' + esc(x.title) + '</b>' +
      '<small> · ' + esc(answeredOnly ? (x.answered.date || '') : (x.created || '')) + '</small>' +
      (x.note ? '<p>' + esc(x.note) + '</p>' : '') +
      (answeredOnly && x.answered.note ? '<p>' + esc(x.answered.note) + '</p>' : '') +
      '<div class="phverses">' + verses + (desk ? deskBtn(desk, 'attached verses') : '') + '</div>' +
      '<div class="phacts">' +
      (answeredOnly
        ? '<button type="button" class="btn" data-ph-unanswer="' + esc(x.id) + '">Move back to my list</button>'
        : '<button type="button" class="btn" data-ph-answer="' + esc(x.id) + '">Mark answered</button>') +
      '<button type="button" class="btn" data-ph-del="' + esc(x.id) + '">Delete</button>' +
      '</div><div class="phanswer" hidden></div></article>';
  }).join('') || '<p class="dim">' + (answeredOnly ? 'No answered prayers yet.' : 'No prayers on your list yet.') + '</p>';
  const tools = '<div class="phacts"><button type="button" class="btn" data-ph-backup>Back up</button>' +
    '<button type="button" class="btn" data-ph-restore>Restore</button>' +
    '<button type="button" class="btn" data-ph-print>Print list</button>' +
    '<input type="file" id="phfile" accept="application/json,.json" hidden></div>' +
    '<p class="phmsg" id="phmsg" role="status"></p>';
  const form = answeredOnly ? '' : '<form class="phform" id="phadd">' +
    '<label>Title<input name="title" required maxlength="120"></label>' +
    '<label>Note (optional)<textarea name="note" rows="2"></textarea></label>' +
    '<label>Attach verses<input name="verses" placeholder="Psalm 23:1-3" value="' + esc(attach || '') + '"></label>' +
    '<button class="btn gold" type="submit">Add prayer</button></form>';
  view().innerHTML = '<section class="page phpage">' + closeBtn('#/prayer-hymns/prayer') +
    '<p class="eyebrow">Prayer</p><h1 class="display sm">' + (answeredOnly ? 'He answered' : 'My prayer list') + '</h1>' +
    '<p class="dim">Kept only on this device.</p>' + tools + form + '<div class="phlist">' + rows + '</div></section>';
}

function parseVerseInput(text) {
  const out = [];
  String(text || '').split(/;|,| and /i).map(s => s.trim()).filter(Boolean).forEach(part => {
    const m = /^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?$/.exec(part);
    if (!m) return;
    const name = norm(m[1]);
    const b = (books || []).find(x => norm(x.name) === name || norm(x.id) === name || norm(x.name).startsWith(name));
    if (!b) return;
    const c = +m[2], v1 = m[3] ? +m[3] : 1, v2 = m[4] ? +m[4] : v1;
    out.push([b.id, c, v1, v2]);
  });
  return out;
}

function backup() {
  const payload = { schema: 'lw-prayer-list/1', version: 1, exported: localDate(), items: listItems() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'prayer-list-' + localDate() + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function validItem(x) {
  if (!x || typeof x !== 'object') return false;
  if (typeof x.id !== 'string' || !x.id) return false;
  if (typeof x.title !== 'string' || !x.title.trim()) return false;
  if (x.note != null && typeof x.note !== 'string') return false;
  if (x.verses != null && !Array.isArray(x.verses)) return false;
  if (x.answered != null && (typeof x.answered !== 'object' || typeof x.answered.date !== 'string')) return false;
  return true;
}

async function restoreFile(file) {
  const msg = document.getElementById('phmsg');
  const fail = t => { if (msg) msg.textContent = t; };
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { fail('That file could not be read. Nothing was changed.'); return; }
  if (!data || typeof data !== 'object' || data.version !== 1 || !Array.isArray(data.items)) {
    fail('That file is not a prayer list backup. Nothing was changed.');
    return;
  }
  if (data.items.some(x => !validItem(x))) {
    fail('That backup has entries that could not be read. Nothing was changed.');
    return;
  }
  const cur = listItems();
  const ids = new Set(cur.map(x => x.id));
  let added = 0;
  for (const item of data.items) {
    if (ids.has(item.id)) continue;
    cur.push(item);
    ids.add(item.id);
    added++;
  }
  saveList(cur);
  const answered = (location.hash || '').includes('/answered');
  renderList(answered);
  const m = document.getElementById('phmsg');
  if (m) m.textContent = added ? ('Added ' + added + (added === 1 ? ' prayer.' : ' prayers.')) : 'No new prayers were added.';
}

function printList() {
  const items = listItems();
  const open = items.filter(x => !x.answered);
  const done = items.filter(x => x.answered);
  const block = (title, arr, ans) => '<h2>' + title + '</h2>' + (arr.map(x => '<p><b>' + esc(x.title) + '</b> ' + esc(ans ? x.answered.date : x.created) +
    (x.note ? '<br>' + esc(x.note) : '') + (ans && x.answered.note ? '<br>' + esc(x.answered.note) : '') +
    '<br>' + (x.verses || []).map(r => esc(refLabel(r))).join(', ') + '</p>').join('') || '<p>None.</p>');
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write('<!doctype html><title>Prayer list</title><body>' + block('My prayer list', open, false) + block('He answered', done, true) + '</body>');
  w.document.close();
  w.focus();
  w.print();
}

async function renderScripture() {
  const groups = ['Songs of Moses and Israel', 'Songs of Hannah and David', 'Songs of the prophets', 'Songs of Luke', 'Songs of Revelation', 'Psalms'];
  const songs = scripture.songs || [];
  let body = '';
  for (const g of groups) {
    const rows = songs.filter(s => s.group === g);
    if (!rows.length) continue;
    body += '<h2 class="h2">' + esc(g) + '</h2>';
    for (const s of rows) {
      if (s.entries || s.superscriptions) {
        body += '<h3 class="phsub">' + esc(s.title) + '</h3><p class="dim">' + esc(s.occasion || '') + '</p>';
        const entries = s.entries || (s.superscriptions || []).map(x => ({ psalm: x.psalm, superscription: x.superscription, r: ['Ps', x.psalm, 1, 1] }));
        body += entries.map(e => '<div class="phrowline"><a class="phrow" href="#/read/Ps/' + e.psalm + '/1" data-hsong="' + esc(s.id) + '"><b>Psalm ' + e.psalm + '</b><small>“' + esc(e.superscription || '') + '”</small></a>' + deskBtn('Ps.' + e.psalm + '.1', 'Psalm ' + e.psalm) + '</div>').join('');
      } else {
        const singers = (s.singers || []).join(', ');
        body += '<div class="phrowline"><a class="phrow" href="' + readHref(s.r) + '" data-hsong="' + esc(s.id) + '"><b>' + esc(s.title) + '</b><small>' + esc(singers) + ' · ' + esc(s.refLabel || refLabel(s.r)) + '</small><span>' + esc(s.occasion || '') + '</span></a>' + deskBtn(s.ref, s.title) + '</div>';
      }
    }
  }
  view().innerHTML = shell('scripture', body, '#/');
}

export async function prayerRoute() {
  const { p, q } = parseRoute();
  if (p[0] !== 'prayer-hymns') return false;
  const startHash = location.hash;
  const seq = ++prayerRouteSeq;
  const current = () => seq === prayerRouteSeq && location.hash === startHash;
  await loadContent();
  if (!current()) return true;
  const tab = p[1] || 'prayer';
  if (tab === 'prayer' && p[2] === 'guided') { await renderGuided(decodeURIComponent(p[3] || ''), false, current); return true; }
  if (tab === 'prayer' && p[2] === 'votd') { await renderGuided('', true, current); return true; }
  if (tab === 'prayer' && p[2] === 'list') { renderList(false, q.get('attach') || ''); return true; }
  if (tab === 'prayer' && p[2] === 'answered') { renderList(true); return true; }
  if (tab === 'prayer' && p[2]) { location.replace('#/prayer-hymns/prayer'); return true; }
  if ((tab === 'hymns' || tab === 'worship') && p[2]) { songDetail(tab, decodeURIComponent(p[2])); return true; }
  if (tab === 'scripture') { await renderScripture(); return true; }
  if (tab === 'hymns' || tab === 'worship') { await renderSongs(tab, q); return true; }
  if (tab === 'prayer' || !p[1]) { await renderPrayer(q.get('feeling') || '', current); const y = current() ? sessionStorage.getItem('lw.prayer.scroll') : null; if (y != null) { sessionStorage.removeItem('lw.prayer.scroll'); requestAnimationFrame(() => scrollTo(0, +y || 0)); } return true; }
  location.replace('#/prayer-hymns/prayer');
  return true;
}

function toast(text, undo) {
  let t = document.getElementById('ph-toast');
  if (!t) { t = document.createElement('div'); t.id = 'ph-toast'; document.body.appendChild(t); }
  t.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button type="button" data-ph-undo>Undo</button>' : '');
  t.hidden = false;
  clearTimeout(toast.tid);
  toast.tid = setTimeout(() => { t.hidden = true; deleted = null; }, 5000);
}

document.addEventListener('click', e => {
  const yt = e.target.closest && e.target.closest('[data-ytq]');
  if (yt) { e.preventDefault(); openYt(yt.dataset.ytq); return; }
  const song = e.target.closest && e.target.closest('[data-hsong]');
  if (song) hook('hymns:scripture-opened', { id: song.dataset.hsong });
  const prev = e.target.closest && e.target.closest('[data-ph-prev]');
  if (prev) {
    const key = view().dataset.phKey;
    guidedStep[key] = Math.max(0, (guidedStep[key] || 0) - 1);
    renderGuided(view().dataset.phId, view().dataset.phVotd === '1');
    return;
  }
  const next = e.target.closest && e.target.closest('[data-ph-next]');
  if (next) {
    const key = view().dataset.phKey;
    guidedStep[key] = (guidedStep[key] || 0) + 1;
    renderGuided(view().dataset.phId, view().dataset.phVotd === '1');
    return;
  }
  const amen = e.target.closest && e.target.closest('[data-ph-amen]');
  if (amen) {
    if (view().dataset.phVotd === '1') hook('prayer:votd-completed', {});
    else hook('prayer:guided-completed', { id: view().dataset.phId });
    amen.textContent = 'Amen';
    amen.disabled = true;
    return;
  }
  const again = e.target.closest && e.target.closest('[data-ph-again]');
  if (again) {
    guidedStep[view().dataset.phKey] = 0;
    renderGuided(view().dataset.phId, view().dataset.phVotd === '1');
    return;
  }
  const feel = e.target.closest && e.target.closest('[data-ph-feel]');
  if (feel) {
    const kind = (location.hash || '').includes('/worship') ? 'worship' : 'hymns';
    location.hash = '#/prayer-hymns/' + kind + '?feeling=' + encodeURIComponent(feel.dataset.phFeel);
    return;
  }
  const theme = e.target.closest && e.target.closest('[data-ph-theme]');
  if (theme) {
    const kind = (location.hash || '').includes('/worship') ? 'worship' : 'hymns';
    location.hash = '#/prayer-hymns/' + kind + '?theme=' + encodeURIComponent(theme.dataset.phTheme);
    return;
  }
  const ans = e.target.closest && e.target.closest('[data-ph-answer]');
  if (ans) {
    const box = ans.closest('.phitem').querySelector('.phanswer');
    box.hidden = false;
    box.innerHTML = '<label>Date<input type="date" data-ph-date value="' + localDate() + '"></label>' +
      '<label>Note (optional)<input type="text" data-ph-anote></label>' +
      '<button type="button" class="btn gold" data-ph-answer-ok="' + esc(ans.dataset.phAnswer) + '">Save</button>';
    return;
  }
  const ok = e.target.closest && e.target.closest('[data-ph-answer-ok]');
  if (ok) {
    const box = ok.closest('.phanswer');
    const date = (box.querySelector('[data-ph-date]') || {}).value || localDate();
    const note = (box.querySelector('[data-ph-anote]') || {}).value || '';
    const items = listItems();
    const it = items.find(x => x.id === ok.dataset.phAnswerOk);
    if (it) {
      it.answered = { date, note: note || undefined };
      saveList(items);
      hook('prayer:answered-recorded', {});
    }
    renderList(false);
    return;
  }
  const un = e.target.closest && e.target.closest('[data-ph-unanswer]');
  if (un) {
    const items = listItems();
    const it = items.find(x => x.id === un.dataset.phUnanswer);
    if (it) { it.answered = null; saveList(items); }
    renderList(true);
    return;
  }
  const del = e.target.closest && e.target.closest('[data-ph-del]');
  if (del) {
    const items = listItems();
    const i = items.findIndex(x => x.id === del.dataset.phDel);
    if (i >= 0) {
      deleted = { item: items[i], index: i };
      items.splice(i, 1);
      saveList(items);
      renderList((location.hash || '').includes('/answered'));
      toast('Prayer deleted.', true);
    }
    return;
  }
  const undo = e.target.closest && e.target.closest('[data-ph-undo]');
  if (undo && deleted) {
    const items = listItems();
    items.splice(Math.min(deleted.index, items.length), 0, deleted.item);
    saveList(items);
    deleted = null;
    renderList((location.hash || '').includes('/answered'));
    return;
  }
  if (e.target.closest && e.target.closest('[data-ph-backup]')) { backup(); return; }
  if (e.target.closest && e.target.closest('[data-ph-restore]')) { document.getElementById('phfile').click(); return; }
  if (e.target.closest && e.target.closest('[data-ph-print]')) { printList(); return; }
  const attach = e.target.closest && e.target.closest('[data-ph-attach]');
  if (attach) {
    location.hash = '#/prayer-hymns/prayer/list?attach=' + encodeURIComponent(attach.dataset.phAttach);
    return;
  }
  const hymns = e.target.closest && e.target.closest('[data-ph-hymns]');
  if (hymns) {
    location.hash = '#/prayer-hymns/hymns?verse=' + encodeURIComponent(hymns.dataset.phHymns);
  }
});

document.addEventListener('change', e => {
  if (e.target && e.target.id === 'phfile' && e.target.files && e.target.files[0]) {
    restoreFile(e.target.files[0]);
    e.target.value = '';
  }
});

document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('#phadd');
  if (!f) return;
  e.preventDefault();
  const title = f.title.value.trim();
  if (!title) return;
  const items = listItems();
  items.push({
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title,
    note: f.note.value.trim() || undefined,
    verses: parseVerseInput(f.verses.value),
    created: localDate(),
    answered: null
  });
  saveList(items);
  renderList(false);
});

document.addEventListener('input', e => {
  const ta = e.target.closest && e.target.closest('[data-ph-note]');
  if (!ta) return;
  const notes = loadJSON(NOTE_KEY, {});
  notes[ta.dataset.phNote] = ta.value;
  saveJSON(NOTE_KEY, notes);
});

function injectVerseActions() {
  document.querySelectorAll('[data-vshare]').forEach(btn => {
    if (btn.parentElement.querySelector('[data-ph-attach]')) return;
    const key = btn.dataset.vshare;
    const label = key.split('.').slice(0, 3).join('.');
    const a = document.createElement('button');
    a.type = 'button';
    a.className = btn.className;
    a.dataset.phAttach = label;
    a.textContent = 'Attach this verse';
    btn.insertAdjacentElement('afterend', a);
    const h = document.createElement('button');
    h.type = 'button';
    h.className = btn.className;
    h.dataset.phHymns = label;
    h.textContent = 'Hymns on this verse';
    a.insertAdjacentElement('afterend', h);
  });
}
function injectFeelings() {
  document.querySelectorAll('.feelcard[data-feel]').forEach(card => {
    if (card.querySelector('.phfeel-links')) return;
    const id = card.dataset.feel;
    const box = document.createElement('div');
    box.className = 'phfeel-links';
    box.innerHTML = '<a class="btn" href="#/prayer-hymns/prayer?feeling=' + encodeURIComponent(id) + '">Pray about this</a>' +
      '<a class="btn" href="#/prayer-hymns/hymns?feeling=' + encodeURIComponent(id) + '">Songs for this feeling</a>';
    card.appendChild(box);
  });
}
const obs = new MutationObserver(() => { injectVerseActions(); injectFeelings(); });
obs.observe(document.documentElement, { childList: true, subtree: true });

addEventListener('hashchange', () => {
  if ((location.hash || '').startsWith('#/prayer-hymns/prayer/guided') || (location.hash || '').includes('/prayer/list')) return;
});

document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#/prayer-hymns/prayer/guided/"]');
  if (a) { try { sessionStorage.setItem('lw.prayer.scroll', String(scrollY)); } catch (err) {} }
}, true);
