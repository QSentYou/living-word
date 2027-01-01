/* Living Word Search page redesign (feat/search-page). Decorates the universal search rendered by findit.js; reuses findit results, suggest.js live suggestions and LW_FEEL. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = () => document.getElementById('view');
const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
const getJSON = p => fetch(p).then(r => { if (!r.ok) throw Error(p); return r.json() });
const memo = {};
const load = p => memo[p] || (memo[p] = getJSON(p).catch(e => { delete memo[p]; throw e }));

/* ---------- 7 mood families, all 43 feeling ids ---------- */
const FAMILIES = [
 { id: 'heavy', name: 'Heavy', tint: '#5b8fd6', ids: ['sad', 'grieving-loved-one', 'hopeless', 'heartbroken', 'discouraged', 'wanting-to-give-up'],
   icon: '<path d="M7 15a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18 8.5 3.5 3.5 0 0 1 17.5 15z"/><path d="M9 18v2M12 18v2M15 18v2"/>' },
 { id: 'anxious', name: 'Anxious', tint: '#e0a93b', ids: ['afraid', 'anxious', 'panicking', 'overwhelmed', 'worried-about-money', 'afraid-of-death', 'restless', 'cant-sleep'],
   icon: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>' },
 { id: 'hurt', name: 'Hurt', tint: '#d9bc78', ids: ['rejected', 'lonely', 'forgotten', 'unloved'],
   icon: '<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20z"/><path d="M12 8l-1.5 3 3 2-1.5 3"/>' },
 { id: 'angry', name: 'Angry', tint: '#d9a52b', ids: ['angry', 'bitter', 'wanting-revenge', 'loving-difficult-person', 'conflict-with-others', 'envious'],
   icon: '<path d="M12 3c.5 3.5 4 4.5 4 9a4 4 0 0 1-8 0c0-2 .8-3 1.5-4 .3 1.2 1 1.8 1.7 2C11 7.5 11 5.5 12 3z"/>' },
 { id: 'weak', name: 'Weak', tint: '#8a94a6', ids: ['doubting-god', 'weak', 'sick', 'need-faith', 'confused', 'need-strength', 'weary', 'waiting-on-god', 'need-courage'],
   icon: '<path d="M12 21c0-5 0-8 0-10"/><path d="M12 12c-4 0-6-2-6-5 3 0 5 1.5 6 5z"/><path d="M12 14c3.5 0 5.5-1.8 5.5-4.5-2.8 0-4.7 1.4-5.5 4.5z"/>' },
 { id: 'guilty', name: 'Guilty', tint: '#9a7bd1', ids: ['guilty', 'ashamed', 'need-to-forgive', 'tempted', 'lust', 'addiction'],
   icon: '<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-2.5 5h5zM19 8l-2.5 5h5z"/>' },
 { id: 'grateful', name: 'Grateful', tint: '#d9b56a', ids: ['thankful', 'joyful', 'wanting-to-love', 'need-peace'],
   icon: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>' }
];
const FAM_OF = {}; FAMILIES.forEach(f => f.ids.forEach(i => FAM_OF[i] = f.id));

/* feeling id -> find-it concept ids whose personIds / sceneIds are existing data links */
const CONCEPTS = {
 'sad': ['depression'], 'discouraged': ['depression'], 'grieving-loved-one': ['grief'], 'hopeless': ['hopelessness'], 'wanting-to-give-up': ['suicidal-thoughts'],
 'heartbroken': ['heartbreak'], 'afraid': ['fear-worry'], 'anxious': ['anxiety'], 'panicking': ['panic'], 'overwhelmed': ['stress-overwhelm'],
 'worried-about-money': ['money-stress'], 'afraid-of-death': ['fear-of-death'], 'need-courage': ['courage'], 'restless': ['insomnia'], 'cant-sleep': ['insomnia'],
 'need-peace': ['peace'], 'lonely': ['loneliness'], 'rejected': ['rejection', 'betrayal'], 'forgotten': ['feeling-unseen'], 'angry': ['anger'], 'bitter': ['bitterness'],
 'envious': ['jealousy-envy'], 'conflict-with-others': ['family-conflict'], 'doubting-god': ['doubt'], 'need-faith': ['doubt'], 'sick': ['chronic-illness'],
 'weary': ['burnout'], 'waiting-on-god': ['waiting-on-god'], 'guilty': ['guilt'], 'ashamed': ['shame'], 'need-to-forgive': ['forgiveness'], 'tempted': ['temptation'],
 'lust': ['lust'], 'thankful': ['gratitude'], 'joyful': ['joy']
};
const FEARNOT = new Set(['afraid', 'need-courage', 'anxious', 'panicking', 'afraid-of-death', 'overwhelmed']);

const DOORS = [
 ['verses', 'Verses', '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20"/>'],
 ['people', 'People', '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'],
 ['places', 'Places', '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'],
 ['scenes', 'Scenes', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>'],
 ['topics', 'Topics', '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8" cy="8" r="1.3"/>'],
 ['feelings', 'Feelings', '<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>']
];
const svg = (p, cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SHARE_SVG = svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v7h14v-7"/>');
const CLOCK_SVG = svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>');

const isSearch = () => /^#\/search(\/|$|\?)/.test(location.hash || '#/search') && (location.hash || '').startsWith('#/search');
const routeQ = () => { const h = location.hash || ''; if (!h.startsWith('#/search')) return null; const q = h.slice(8).replace(/^\//, ''); try { return decodeURIComponent(q) } catch (e) { return q } };
const root = () => { const v = view(); return v && v.querySelector(':scope > .fi-universal') };
let FILTER = null, DOOR = false, FEELINGS = null, LASTQ = '';
let savedResults = null;
function restoreResults(r) {
 const saved = savedResults; savedResults = null;
 const o = r && r.querySelector('.fires');
 if (saved && o && saved.out === o && saved.q === routeQ()) {
  o.replaceChildren(...saved.nodes); delete o.dataset.sp2dirty; return true;
 }
 return false;
}

async function feelings() { if (FEELINGS) return FEELINGS; FEELINGS = (await load('data/feelings.json')).feelings; return FEELINGS }
const recent = () => { const a = J('lw.recentSearches', []); return Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.trim()) : [] };
function remember(q) { q = String(q || '').trim(); if (!q) return; try { const a = [q, ...recent().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8); localStorage.setItem('lw.recentSearches', JSON.stringify(a)) } catch (e) {} }
const go = q => { remember(q); const h = '#/search/' + encodeURIComponent(q); if (location.hash === h) { location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')) } else location.hash = h };

/* ---------- empty state ---------- */
function doorsHTML() {
 return '<nav class="sp2-doors" aria-label="Filter by">' + DOORS.map(([k, t, p]) => '<button type="button" class="sp2-door' + (FILTER === k ? ' on' : '') + '" data-sp2door="' + k + '" aria-pressed="' + (FILTER === k) + '">' + svg(p) + '<span>' + t + '</span></button>').join('') + '</nav>';
}
function recentHTML() {
 const r = recent().slice(0, 5);
 if (!r.length) return '';
 return '<section class="sp2-recent" aria-label="Recent searches"><div class="sp2-rh"><h2>Recent</h2><button type="button" class="sp2-clear" data-usclear>Clear</button></div>'
  + r.map(q => '<button type="button" class="sp2-rrow" data-sp2rq="' + esc(q) + '">' + CLOCK_SVG + '<span>' + esc(q) + '</span></button>').join('') + '</section>';
}
async function todayHTML() {
 const VOTD = ['John.3.16', 'Prov.3.5', 'Isa.40.31', 'Rom.8.28', 'Phil.4.13', 'Josh.1.9', 'Jer.29.11', 'Matt.11.28', 'Rom.12.2', 'Gal.2.20', 'Eph.2.8', 'Heb.11.1', '1John.4.19', 'Isa.41.10', 'Matt.6.33', '2Tim.1.7', 'Lam.3.22', 'Ps.37.4', 'John.14.6', 'Rom.5.8', '1Cor.13.13', 'Mic.6.8', 'John.1.1', 'Rev.21.4', 'Deut.31.6', 'Gen.1.1'];
 const dn = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5), vk = VOTD[dn % VOTD.length].split('.');
 let books = []; try { books = await load('data/books.json'); books = books.books || books } catch (e) {}
 const bname = id => (Array.isArray(books) && (books.find(b => b.id === id) || {}).name) || id;
 const vlabel = (vk[0] === 'Ps' ? 'Psalm' : bname(vk[0])) + ' ' + vk[1] + ':' + vk[2];
 let vt = ''; try { const bk = await load('data/' + (localStorage.getItem('lw.trans') === 'bsb' ? 'bsb' : 'kjv') + '/' + vk[0] + '.json'); vt = String(bk.ch[+vk[1] - 1][+vk[2] - 1] || '').replace(/<[^>]*>/g, '') } catch (e) {}
 let pod = null;
 try {
  const cat = await load('data/people/catalog.json'), pool = cat.filter(p => p.card && p.id !== 'jesus');
  const d = new Date(), dayN = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  if (pool.length) pod = pool[(dayN * 7) % pool.length];
 } catch (e) {}
 let ser = null;
 try {
  const fl = await load('data/flags.json'); let qa = false; try { qa = JSON.parse(localStorage.getItem('lw.watchQA')) === true } catch (e) {}
  if ((fl.on && fl.on['feature.watch']) || qa) {
   const w = await load('data/watch/index.json'), D = (w.videos || []).filter(v => v && /^[A-Za-z0-9_-]{11}$/.test(v.id || '') && v.title);
   if (D.length) ser = D[Math.floor(Date.now() / 864e5) % D.length];
  }
 } catch (e) {}
 return '<section class="sp2-today" aria-label="Today"><h2>Today</h2><div class="sp2-trow">'
  + '<a class="sp2-tcard" href="#/read/' + vk[0] + '/' + vk[1] + '/' + vk[2] + '"><small>Verse of the Day</small><b>' + esc(vlabel) + '</b>' + (vt ? '<q>' + esc(vt) + '</q>' : '') + '</a>'
  + (pod ? '<a class="sp2-tcard sp2-tpod" href="#/person/' + esc(pod.id) + '"><img src="' + esc(pod.card) + '" alt="" loading="lazy" decoding="async"><span><small>Person of the Day</small><b>' + esc(pod.name) + '</b></span></a>' : '')
  + (ser ? '<a class="sp2-tcard" href="#/watch/' + esc(ser.id) + '"><small>Sermon of the day</small><b>' + esc(ser.title) + '</b></a>' : '')
  + '</div></section>';
}

/* Previous Search moods, now sub-moods and search aliases of the single Feelings page. */
const OLD_MOODS = [
 ['anxious','Anxious'],['sad','Sad'],['overwhelmed','Overwhelmed'],['lonely','Lonely'],['afraid','Afraid'],['discouraged','Discouraged'],
 ['confused','Seeking wisdom'],['tempted','Tempted'],['weak','Feeling weak'],['guilty','Need forgiveness'],['grieving-loved-one','Grieving'],['restless','Restless'],
 ['thankful','Grateful'],['joyful','Joyful'],['joyful','Hopeful'],['need-peace','Peaceful']
];
function moodBtn(f, tint) {
 const aliases = OLD_MOODS.filter(([id, l]) => id === f.id && l !== 'Hopeful' && !f.label.toLowerCase().includes(l.toLowerCase())).map(([, l]) => l);
 return feelBtn(Object.assign({}, f, { label: aliases.length ? f.label + ' / ' + aliases.join(' / ') : f.label }), tint);
}
function moodBtnAlias() { return feelBtn({ id: 'joyful', label: 'Hopeful' }, famById('grateful').tint) }
function moodTile(f) {
 const inner = svg(f.icon) + '<span>' + esc(f.name) + '</span>';
 return f.direct
  ? '<button type="button" class="lw-tile sp2-fam" data-sp2feel="' + f.direct + '">' + inner + '</button>'
  : '<button type="button" class="lw-tile sp2-fam" data-sp2fam="' + f.id + '" aria-expanded="false">' + inner + '</button>';
}
const directMood = (id, name, icon) => ({ name, direct: id, icon });
const famById = id => FAMILIES.find(f => f.id === id);
const MOOD_TILES = [
 famById('heavy'), famById('anxious'), famById('hurt'), famById('angry'),
 famById('weak'),
 directMood('lonely', 'Lonely', '<circle cx="12" cy="8" r="3"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/>'),
 directMood('afraid', 'Afraid', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
 famById('guilty'),
 famById('grateful'),
 directMood('sad', 'Sad', '<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/>'),
 directMood('tempted', 'Tempted', '<path d="M12 21v-7M12 14L5 5M12 14l7-9M5 10V5h5M14 5h5v5"/>'),
 directMood('joyful', 'Hopeful', '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v3M4 8l2 2M20 8l-2 2"/>')
];

async function emptyHTML() {
 return '<div class="sp2-empty">' + recentHTML() + doorsHTML()
  + (FILTER && FILTER !== 'feelings' ? '<p class="sp2-fnote">Showing ' + esc(FILTER) + ' only. <button type="button" data-sp2clearf>Show all</button></p>' : '')
  + await todayHTML() + '</div>';
}

/* ---------- feelings door ---------- */
async function doorHTML() {
 const F = await feelings(), by = new Map(F.map(f => [f.id, f]));
 const mapped = new Set(FAMILIES.flatMap(f => f.ids));
 const missing = F.filter(f => !mapped.has(f.id));
 if (missing.length) console.warn('search feelings unmapped', missing.map(f => f.id));
 return '<div class="sp2-doorview"><div class="sp2-dh"><button type="button" class="sp2-back" data-sp2doorclose aria-label="Back">\u2039</button><h2>How are you feeling?</h2><button type="button" class="sp2-x" data-sp2doorclose aria-label="Close">' + X_SVG + '</button></div>'
  + '<form class="sp2-tell" role="search"><label class="sp2-sr" for="sp2tell">Tell me how you feel</label><input id="sp2tell" type="search" placeholder="Tell me how you feel\u2026" autocomplete="off" enterkeyhint="search"></form>'
  + '<div class="sp2-tellres" aria-live="polite"></div>'
  + '<div class="sp2-fams">' + MOOD_TILES.map(moodTile).join('') + '</div>'
  + '<div class="sp2-fan" hidden></div></div>';
}
function feelBtn(f, tint) { return '<button type="button" class="sp2-feel" data-sp2feel="' + esc(f.id) + '"' + (tint ? ' style="--tint:' + tint + '"' : '') + '>' + esc(f.label) + '</button>' }

/* ---------- results ---------- */
const GROUPS = { verses: ['verses'], people: ['people'], places: ['places'], scenes: ['scenes'], topics: ['topics', 'words'] };
async function matchedFeeling(q) {
 if (!window.LW_FEEL || !q) return null;
 try { const r = await window.LW_FEEL.rank(q); return r && r.length ? r[0].f : null } catch (e) { return null }
}
async function fearNotExists() { try { const r = await fetch('data/fear-not/fear-not.json', { method: 'HEAD' }); return r.ok } catch (e) { return false } }
async function journeyExists() { try { const r = await fetch('data/journeys/index.json', { method: 'HEAD' }); return r.ok } catch (e) { return false } }

async function decorateResults(r, q) {
 const out = r.querySelector('.fires'); if (!out) return;
 const feel = await matchedFeeling(q);
 const groups = [...out.querySelectorAll(':scope > .fig')];
 groups.forEach(g => g.classList.add('sp2-card'));
 // People who felt this + journey (feeling searches only, existing links only)
 out.querySelectorAll('[data-sp2extra]').forEach(x => x.remove());
 if (feel) {
  const cids = CONCEPTS[feel.id] || [];
  let ppl = [], scn = [];
  if (cids.length) {
   try {
    const ix = await load('data/find-it-index.json'), cat = await load('data/people/catalog.json'), scenes = await load('data/scenes/index.json');
    const SL = Array.isArray(scenes) ? scenes : scenes.scenes || [];
    for (const cid of cids) {
     const c = (ix.concepts || []).find(x => x.id === cid); if (!c) continue;
     for (const id of c.personIds || []) { const p = cat.find(x => x.id === id); if (p && !ppl.some(x => x.id === id)) ppl.push(p) }
     for (const id of c.sceneIds || []) { const s = SL.find(x => x.id === id); if (s && s.status === 'ready' && !scn.some(x => x.id === id)) scn.push(s) }
    }
   } catch (e) {}
  }
  const anchor = out.querySelector(':scope > .fig[data-g="verses"]') || out.querySelector(':scope > .fig[data-g="feelings"]');
  let html = '';
  if (ppl.length) html += '<section class="fig sp2-card sp2-pfelt" data-g="people-felt" data-sp2extra="1"><h2 class="h2 fih">People who felt this</h2><div class="sp2-ppl">' + ppl.map(p => '<a class="sp2-pcard" href="#/person/' + esc(p.id) + '">' + (p.card ? '<img src="' + esc(p.card) + '" alt="" loading="lazy" decoding="async">' : '<span class="sp2-pinit" aria-hidden="true">' + esc(p.name[0]) + '</span>') + '<b>' + esc(p.name) + '</b>' + (p.title || p.role ? '<small>' + esc(p.title || p.role) + '</small>' : '') + '</a>').join('') + '</div></section>';
  const haveScenes = out.querySelector(':scope > .fig[data-g="scenes"]');
  if (scn.length && !haveScenes) html += '<section class="fig sp2-card" data-g="scenes" data-sp2extra="1"><h2 class="h2 fih">Scenes</h2>' + scn.map(s => '<a class="usrow" href="#/scene/' + esc(s.id) + '"><b>' + esc(s.title) + '</b><small>Living Scene</small></a>').join('') + '</section>';
  else if (scn.length && haveScenes) scn.forEach(s => { if (!haveScenes.querySelector('a[href="#/scene/' + s.id + '"]')) haveScenes.insertAdjacentHTML('beforeend', '<a class="usrow" href="#/scene/' + esc(s.id) + '"><b>' + esc(s.title) + '</b><small>Living Scene</small></a>') });
  if (FEARNOT.has(feel.id)) {
   const jy = await journeyExists();
   if (jy || await fearNotExists()) html += '<section class="fig sp2-card sp2-jy" data-g="journey" data-sp2extra="1"><h2 class="h2 fih">Journey</h2><a class="usrow" href="' + (jy ? '#/journeys/j/fear-not' : '#/fear-not') + '"><b>Fear Not</b><small>Courage from Scripture</small></a></section>';
  }
  if (html) { const tmp = document.createElement('div'); tmp.innerHTML = html; const nodes = [...tmp.children]; if (anchor) { let a = anchor; nodes.forEach(n => { a.after(n); a = n }) } else out.append(...nodes) }
  // order: feelings, verses, people-felt, scenes, journey
  const ord = ['verses', 'feelings', 'people-felt', 'scenes', 'journey'];
  const all = [...out.querySelectorAll(':scope > .fig')];
  const sorted = [...all.filter(g => ord.includes(g.dataset.g)).sort((a, b) => ord.indexOf(a.dataset.g) - ord.indexOf(b.dataset.g)), ...all.filter(g => !ord.includes(g.dataset.g))];
  sorted.forEach(g => out.appendChild(g));
 }
 applyFilter(r);
}
function applyFilter(r) {
 const out = r.querySelector('.fires'); if (!out) return;
 const bar = r.querySelector('.sp2-rdoors');
 if (routeQ()) { if (!bar) { const f = r.querySelector('.sform'); if (f) f.insertAdjacentHTML('afterend', '<div class="sp2-rdoors" data-f="' + String(FILTER) + '">' + doorsHTML() + '</div>') } else { const k = String(FILTER); if (bar.dataset.f !== k) { bar.innerHTML = doorsHTML(); bar.dataset.f = k } } }
 const allow = FILTER && FILTER !== 'feelings' ? GROUPS[FILTER] : null;
 out.querySelectorAll(':scope > .fig').forEach(g => { g.hidden = !!allow && !allow.includes(g.dataset.g) });
 let none = out.querySelector('.sp2-none');
 const vis = [...out.querySelectorAll(':scope > .fig')].some(g => !g.hidden);
 if (allow && !vis && out.querySelector('.fig')) { if (!none) { none = document.createElement('p'); none.className = 'dim sp2-none'; out.appendChild(none) } none.textContent = 'No ' + FILTER + ' found for this search.'; }
 else if (none) none.remove();
}

/* ---------- main decorate ---------- */
function stampDesk(r) {
 r.querySelectorAll('[data-dkadd]').forEach(b => { const ref = b.dataset.dkadd; if (ref && b.getAttribute('data-desk-ref') !== ref) b.setAttribute('data-desk-ref', ref) });
}
let busy = false;
async function decorate() {
 if (busy) return; const r = root(); if (!r) return;
 busy = true;
 try {
  const q = routeQ();
  stampDesk(r);
  r.querySelectorAll('.sp2-tcard [data-desk-ref],.sp2-tcard [data-dkadd],.sp2-tcard [data-lw-bookmark]').forEach(b=>b.remove());
  const form = r.querySelector('.sform');
  if (form && !form.dataset.sp2) {
   form.dataset.sp2 = '1'; r.classList.add('sp2');
   form.querySelector('.lwfind')?.remove();
   const inp = form.querySelector('#sq'); if (inp) { inp.placeholder = 'Search the Bible'; inp.setAttribute('aria-label', 'Search the Bible') }
  }
  const out = r.querySelector('.fires'); if (!out) return;
  if (!q) {
   DOOR = DOOR && !LASTQ;
   const current = (r.querySelector('#sq')?.value || '').trim();
   if (!DOOR && current.length === 1 && r.querySelector('#sq')?.dataset.shortSearch === '1') {
    if (!out.querySelector('[data-short-search]')) out.innerHTML = '<div class="sp2-empty" data-short-search="1"><p class="dim" role="status">Type at least two letters to search for Bible verses.</p></div>';
   } else if (DOOR) { if (!out.querySelector('.sp2-doorview')) out.innerHTML = await doorHTML(); }
   else if (!out.querySelector('.sp2-empty') || out.dataset.sp2dirty) { out.innerHTML = await emptyHTML(); delete out.dataset.sp2dirty }
   r.querySelector('.sp2-rdoors')?.remove();
   const info = r.querySelector('.sinfo'); if (info && info.textContent) info.textContent = '';
  } else if (DOOR && savedResults && savedResults.out === out && savedResults.q === q) {
   // The Feelings page temporarily replaces these Bible search results.
  } else {
   LASTQ = q; DOOR = false; savedResults = null;
   const info = r.querySelector('.sinfo');
   if (info && /Searching/.test(info.textContent)) return;
   if (out.dataset.sp2q !== q + '|' + out.querySelectorAll('.fig').length || !out.querySelector('.sp2-card')) { await decorateResults(r, q); out.dataset.sp2q = q + '|' + out.querySelectorAll('.fig').length }
   else applyFilter(r);
  }
 } catch (e) { console.error(e) } finally { busy = false }
}
let t = 0;
const schedule = () => { clearTimeout(t); t = setTimeout(decorate, 30) };
new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
addEventListener('hashchange', () => { if (!isSearch()) { DOOR = false } schedule() });
addEventListener('popstate', () => { if (DOOR && !(history.state && history.state.sp2door)) { DOOR = false; const r = root(); const o = r && r.querySelector('.fires'); if (o && !restoreResults(r)) { o.dataset.sp2dirty = '1'; o.innerHTML = '' } const y = DOORY; decorate().then(() => scrollTo(0, y)) } });
let DOORY = 0;
schedule();

/* findit re-renders the empty state on input clear; mark dirty so ours replaces it */
document.addEventListener('input', e => { if (e.target.id === 'sq' && !e.target.value.trim()) { const r = root(); const o = r && r.querySelector('.fires'); if (o) o.dataset.sp2dirty = '1'; setTimeout(decorate, 60) } });

window.addEventListener('click', e => {
 const dk = e.target.closest && e.target.closest('[data-dkadd]');
 if (!dk || !dk.closest('.fi-universal')) return;
 const ref = dk.getAttribute('data-desk-ref') || dk.dataset.dkadd;
 if (ref && dk.getAttribute('data-desk-ref') !== ref) dk.setAttribute('data-desk-ref', ref);
 const t = window.lw && window.lw.desk && window.lw.desk.toggle;
 if (typeof t === 'function') { e.preventDefault(); e.stopImmediatePropagation(); try { t.call(window.lw.desk, ref) } catch (x) { console.error(x) } }
}, true);
document.addEventListener('click', async e => {
 const r = root(); if (!r) return;
 const d = e.target.closest('[data-sp2door]');
 if (d) {
  const k = d.dataset.sp2door;
  if (k === 'feelings') {
   const o = r.querySelector('.fires'); if (!o || DOOR) return;
   const q = routeQ(), html = await doorHTML();
   if (!r.isConnected || q !== routeQ() || DOOR) return;
   DOOR = true; LASTQ = ''; DOORY = scrollY;
   history.pushState(Object.assign({}, history.state || {}, { sp2door: 1 }), '');
   if (q) savedResults = { out: o, q, nodes: [...o.childNodes] };
   o.innerHTML = html; scrollTo(0, 0); return;
  }
  FILTER = FILTER === k ? null : k;
  const o = r.querySelector('.fires'); if (o) o.dataset.sp2dirty = '1';
  if (!routeQ()) { r.querySelectorAll('.sp2-door').forEach(b => { const on = FILTER === b.dataset.sp2door; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)) }); const em = r.querySelector('.sp2-empty'); if (em) { em.querySelector('.sp2-fnote')?.remove(); if (FILTER) em.querySelector('.sp2-doors').insertAdjacentHTML('afterend', '<p class="sp2-fnote">Showing ' + esc(FILTER) + ' only. <button type="button" data-sp2clearf>Show all</button></p>') } r.querySelector('#sq')?.focus() }
  else applyFilter(r);
  return;
 }
 if (e.target.closest('[data-sp2clearf]')) { FILTER = null; const o = r.querySelector('.fires'); if (o) o.dataset.sp2dirty = '1'; decorate(); return }
 if (e.target.closest('[data-usclear]')) { setTimeout(() => { const o = r.querySelector('.fires'); if (o) o.dataset.sp2dirty = '1'; decorate() }, 40); return }
 const rr = e.target.closest('[data-sp2rq]'); if (rr) { go(rr.dataset.sp2rq); return }
 if (e.target.closest('[data-sp2doorclose]')) { if (history.state && history.state.sp2door) { history.back(); return } DOOR = false; const o = r.querySelector('.fires'); if (o && !restoreResults(r)) { o.dataset.sp2dirty = '1'; o.innerHTML = '' } decorate(); return }
 const fm = e.target.closest('[data-sp2fam]');
 if (fm) {
  const fam = FAMILIES.find(f => f.id === fm.dataset.sp2fam), fan = r.querySelector('.sp2-fan');
  const open = fm.getAttribute('aria-expanded') === 'true';
  r.querySelectorAll('.sp2-fam').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.classList.remove('on') });
  if (open) { fan.hidden = true; fan.innerHTML = ''; return }
  fm.setAttribute('aria-expanded', 'true'); fm.classList.add('on');
  const F = await feelings(), by = new Map(F.map(f => [f.id, f]));
  fan.style.setProperty('--tint', fam.tint);
  fan.innerHTML = '<p class="sp2-fanlbl">' + esc(fam.name) + '</p><div class="sp2-feels">' + fam.ids.map(i => by.get(i)).filter(Boolean).map(f => moodBtn(f, fam.tint)).join('') + (fam.id === 'grateful' ? moodBtnAlias() : '') + '</div>';
  fan.hidden = false; fan.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return;
 }
 const fl = e.target.closest('[data-sp2feel]');
 if (fl) { if (window.LW_FEEL) await window.LW_FEEL.openFeeling(fl.dataset.sp2feel, false); return }
 const sh = e.target.closest('[data-sp2share]');
 if (sh) {
  e.preventDefault(); e.stopPropagation();
  const ref = sh.dataset.sp2share, q = routeQ() || '';
  if (window.LW_FEEL && window.LW_FEEL.openVerseShare) { await window.LW_FEEL.openVerseShare([ref]); return }
  const F = await feelings();
  const has = f => (f.refs || []).some(x => { const a = x.split('.'); if (a[0] + '.' + a[1] + '.' + a[2] === ref) return true; if (a[3] && a[0] + '.' + a[1] === ref.split('.').slice(0, 2).join('.')) { const v = +ref.split('.')[2]; return v >= +a[2] && v <= +a[3] } return false });
  let f = null; const m = await matchedFeeling(q); if (m && has(m)) f = m;
  if (!f) f = F.find(has) || m;
  if (f && window.LW_FEEL) await window.LW_FEEL.openFeeling(f.id, true);
  return;
 }
}, true);

let moodSearchSeq = 0;
async function searchMoods(input) {
 const q = input.value.trim(), box = input.closest('.sp2-doorview')?.querySelector('.sp2-tellres'); if (!box) return;
 const seq = ++moodSearchSeq;
 if (!q) { box.innerHTML = ''; return }
 let res = []; try { res = window.LW_FEEL ? await window.LW_FEEL.rank(q) : [] } catch (x) {}
 const F = await feelings(), by = new Map(F.map(f => [f.id, f]));
 if (seq !== moodSearchSeq || !box.isConnected) return;
 const nq = q.toLowerCase();
 const aliases = OLD_MOODS.filter(([, l]) => {
  const lq = l.toLowerCase();
  return lq === nq || (nq.length >= 2 && lq.includes(nq)) || (' ' + nq + ' ').includes(' ' + lq + ' ');
 }).sort((a, b) => Number(b[1].toLowerCase() === nq) - Number(a[1].toLowerCase() === nq));
 const merged = [], seen = new Set();
 for (const [id, l] of aliases) if (by.has(id) && !seen.has(id)) {
  seen.add(id); merged.push(Object.assign({}, by.get(id), { label: l }));
 }
 for (const x of res) if (!seen.has(x.f.id)) { seen.add(x.f.id); merged.push(x.f) }
 box.innerHTML = merged.length
  ? '<p class="sp2-fanlbl">Closest feelings</p><div class="sp2-feels">' + merged.map(f => (aliases.some(([id]) => id === f.id) ? feelBtn(f, (famById(FAM_OF[f.id]) || {}).tint) : moodBtn(f, (famById(FAM_OF[f.id]) || {}).tint))).join('') + '</div>'
  : '<p class="dim tiny">No close match yet. Try one of the moods below, or different words.</p>';
}
document.addEventListener('submit', e => {
 if (!e.target.classList.contains('sp2-tell')) return;
 e.preventDefault();
 searchMoods(e.target.querySelector('#sp2tell'));
}, true);
document.addEventListener('input', e => { if (e.target.id === 'sp2tell') searchMoods(e.target) });

window.LW_SEARCH2 = { families: FAMILIES, check: async () => { const F = await feelings(); const ids = F.map(f => f.id); const all = FAMILIES.flatMap(f => f.ids); return { total: ids.length, mapped: all.length, unique: new Set(all).size, missing: ids.filter(i => !all.includes(i)), unknown: all.filter(i => !ids.includes(i)), sizes: Object.fromEntries(FAMILIES.map(f => [f.id, f.ids.length])) } } };
