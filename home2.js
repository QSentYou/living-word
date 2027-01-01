/* Home epic redesign (feat/home-epic). Dresses the existing Home (.hh2) after app.js renders it.
   Reuses the shared living-scene FX engine (livingfx.js drawLoopFx) + the feelings Dawn-break reveal (LW_FEEL.REVEALS.dawn). Existing art only. */
import { drawLoopFx } from './livingfx.js?v=0.1.141-22d6d5e2';
const ls = { get(k){ try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v){ try { localStorage.setItem(k, v) } catch (e) {} } };
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cache = {};
const j = u => cache[u] || (cache[u] = fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json() }).catch(e => { delete cache[u]; throw e }));
const dayNum = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) };
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() };

/* Scene of the day: landscape scene paintings, rotated by date. fx = effect from the feelings engine. */
const ART = [
 ['art/d1-light.jpg', 'In the Beginning', 'rays'],
 ['art/eden/e2-garden.jpg', 'Eden and the Fall', 'dust'],
 ['art/cain/c7-dawn.jpg', 'Cain and Abel', 'dust'],
 ['art/noah/n10-rainbow-r32.jpg', 'Noah and the Flood', 'rays'],
 ['art/babel/k3-tower.jpg', 'The Tower of Babel', 'dust'],
 ['art/abram/ab8-altar-shechem.jpg', 'The Call of Abram', 'dust'],
 ['art/sodom/sd1-mamre.jpg', 'Sodom and Gomorrah', 'dust'],
 ['art/isaac/ai7-ram.jpg', 'Abraham and Isaac', 'rays'],
 ['art/ladder/jl3-stairway.jpg', "Jacob's Ladder", 'rays'],
 ['art/peniel/pn5-sunrise-limp.jpg', 'Peniel: Jacob Wrestles', 'rays'],
 ['art/joseph/jo1-coat.jpg', 'Joseph: Sold, then Revealed', 'dust'],
 ['art/bush/bb2-burning.jpg', 'The Burning Bush', 'embers'],
 ['art/plagues/pp10-doorposts.jpg', 'Plagues and Passover', 'embers'],
 ['art/redsea/r4-pillar.jpg', 'The Red Sea Crossing', 'rays'],
 ['art/sinai/sg3-smoke.jpg', 'Sinai and the Golden Calf', 'embers'],
 ['art/goliath/dg1-elah.jpg', 'David and Goliath', 'dust'],
 ['art/nativity/nat2-manger.jpg', 'The Birth of Jesus', 'rays'],
 ['art/passion/cx5-darkness.jpg', 'The Crucifixion', 'dust'],
 ['art/resurrection/rz1-dawn.jpg', 'The Resurrection', 'rays'],
 ['art/resurrection/rz7-ascension.jpg', 'The Ascension', 'rays'],
 ['art/ephesus/ep3-books.jpg', 'Paul at Ephesus', 'dust']
];
const FXMOOD = { rays: 'doubt-faith', dust: 'love', embers: 'strength' };

/* Continue thumbnail: scene painting from the same book, else nearest earlier book with a scene. */
const BOOK_ART = { Gen: 'art/eden/e2-garden.jpg', Exod: 'art/redsea/r4-pillar.jpg', Josh: 'art/jericho/josh-6-jericho-b1.jpg', Judg: 'art/thumbs/deborah.jpg', Ruth: 'art/thumbs/ruth.jpg', '1Sam': 'art/goliath/dg1-elah.jpg', '1Kgs': 'art/thumbs/solomon.jpg', Esth: 'art/thumbs/esther.jpg', Dan: 'art/thumbs/daniel.jpg', Jonah: 'art/thumbs/jonah.jpg', Matt: 'art/thumbs/nativity.jpg', Luke: 'art/nativity/nat2-manger.jpg', John: 'art/resurrection/rz1-dawn.jpg', Acts: 'art/ephesus/ep3-books.jpg', Rev: 'art/thumbs/new-jerusalem.jpg' };

const TILES = [
 ['#/hub-read', 'Read', 'Bible, plans, library', 'art/d1-light.jpg'],
 ['#/scenes', 'Scenes', 'Watch the Scriptures', 'art/redsea/r4-pillar.jpg'],
 ['#/map', 'Map', 'Places of the Bible', 'art/map/ane.webp'],
 ['#/people', 'People', 'People of the Bible', 'collage'],
 ['#/hub-study', 'Study', 'Timeline, tree, threads, topics', 'art/ephesus/ep3-books.jpg'],
 ['#/prayer-hymns', 'Prayer & Hymns', 'Pray through Scripture, hymns and songs', 'art/prayer-hymns/prayer-hymns-tile.jpg']
];
const COLLAGE = ['art/stages/abraham-main.webp', 'art/stages/moses-main.webp', 'art/stages/david-main.webp', 'art/stages/ruth-bethlehem.webp', 'art/stages/esther-queen.webp', 'art/stages/paul-main.webp'];
const SHARE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>';

let BOOKS = null, FULLP = null;
async function books(){ if (!BOOKS) BOOKS = (await j('data/books.json')).books; return BOOKS }
const bookName = b => { const x = BOOKS && BOOKS.find(y => y.id === b); return x ? x.name.replace(/^III\s+/, '3 ').replace(/^II\s+/, '2 ').replace(/^I\s+/, '1 ') : b };
const refLabel = (b, c, v) => (b === 'Ps' ? 'Psalm' : bookName(b)) + ' ' + c + (v ? ':' + v : '');
function toast(msg){ const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200) }

/* ---------- living FX (feelings engine) ---------- */
const X = { hero: null, cv: null, amb: null, raf: 0, t0: 0, fx: 'dust', vis: true, dawn: false, d0: 0, last: 0 };
const lowHome = () => (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) || !!(navigator.connection && navigator.connection.saveData);
const DPR = () => Math.min(window.devicePixelRatio || 1, lowHome() ? 1 : 1.5);
function fit(cv){ const r = cv.getBoundingClientRect(), d = DPR(), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } }
function feel(){ const F = window.LW_FEEL; return F && F.REVEALS && F.REVEALS.dawn ? { drawLoopFx, REVEALS: F.REVEALS, LOOP_S: 6, INTRO_S: F.REVEALS.dawn.dur || 2.5 } : null }
const HERO_FX = { 'golden-hour': 'embers', 'starlit-watch': 'stars', 'living-waters': 'ripples' };
function applyHeroFx(){
 const fx=window.lw?.ach?.activeHomeHeroFx?.();
 X.variant=fx ? (HERO_FX[fx.id] || fx.fx || null) : null;
 X.mood=fx?.mood || null;
 if(X.hero){
  if(fx)X.hero.dataset.heroFx=fx.id;else delete X.hero.dataset.heroFx;
 }
 if(X.cv?.isConnected && !running())still();
}
function heroDraw(){
 return X.variant ? {fx:X.variant,mood:X.mood||FXMOOD[X.fx]||'love'} : {mood:FXMOOD[X.fx]||'love'};
}
window.addEventListener('lw:hero-fx-change',()=>applyHeroFx());
function frame(now){
 X.raf = 0;
 const F = feel(); if (!F || !X.cv || !X.cv.isConnected) return;
 if (now - X.last < (lowHome() ? 66 : 32)) { X.raf = requestAnimationFrame(frame); return } /* ~30fps cap for ambient FX: cheap, still smooth */
 X.last = now;
 const t = (now - X.t0) / 1000, loop = F.LOOP_S || 6;
 fit(X.cv); const c = X.cv.getContext('2d'), W = X.cv.width, H = X.cv.height;
 c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
 F.drawLoopFx(c, { W, H, ...heroDraw(), ...(lowHome() ? { fxScale: W / 1080, fxDensity: .5 } : {}) }, t % loop);
 if (X.dawn) {
  const p = Math.min(1, (now - X.d0) / ((F.INTRO_S || 2.5) * 1000));
  (F.REVEALS.dawn).draw(c, { W, H }, p);
  if (p >= 1) { X.dawn = false; X.hero && X.hero.classList.add('h2lit') }
 }
 X.raf = requestAnimationFrame(frame);
}
function still(){ /* reduced motion / paused: one static FX frame, verse fully lit */
 const F = feel(); if (!F || !X.cv) return;
 fit(X.cv); const c = X.cv.getContext('2d'); c.clearRect(0, 0, X.cv.width, X.cv.height);
 if (!reduced()) F.drawLoopFx(c, { W: X.cv.width, H: X.cv.height, ...heroDraw() }, 1.5);
 if (X.amb) { fit(X.amb); X.amb.getContext('2d').clearRect(0, 0, X.amb.width, X.amb.height) }
 X.dawn = false; X.hero && X.hero.classList.add('h2lit');
}
function running(){ return X.raf !== 0 }
function sync(){
 const live = X.hero && X.hero.isConnected && X.vis && !document.hidden && !reduced();
 if (live && !running()) { if (!X.t0) X.t0 = performance.now(); X.raf = requestAnimationFrame(frame) }
 if (!live && running()) { cancelAnimationFrame(X.raf); X.raf = 0 }
 if (!live && X.cv && X.cv.isConnected && reduced()) still();
}
let io = null;
function watchHero(hero){
 if (io) io.disconnect();
 io = new IntersectionObserver(es => { X.vis = es.some(e => e.isIntersecting); sync() }, { threshold: 0.02 });
 io.observe(hero);
}

/* ---------- data ---------- */
async function continueInfo(){
 await books();
 const last = ls.get('lw.last'), L = last || 'Gen/1', [b, c] = L.split('/'), B = BOOKS.find(x => x.id === b) || BOOKS[0], ch = Math.min(Math.max(+c || 1, 1), B.chapters);
 const pct = Math.round(ch * 100 / B.chapters);
 let art = BOOK_ART[B.id];
 if (!art) { const i = BOOKS.indexOf(B); for (let k = i; k >= 0 && !art; k--) art = BOOK_ART[BOOKS[k].id]; art = art || BOOK_ART.Gen }
 return { href: '#/read/' + B.id + '/' + ch, label: (last ? 'Continue' : 'Begin') + ' · ' + bookName(B.id) + ' ' + ch + ' · ' + pct + '%', pct, art, name: bookName(B.id) };
}
async function personOfDay(){
 const cat = await j('data/people/catalog.json');
 const pool = cat.filter(p => p.card && p.id !== 'jesus');
 if (!pool.length) return null;
 const p = pool[(dayNum() * 7) % pool.length];
 let d = null;
 const full = FULLP || (FULLP = new Set((await j('data/people/index.json')).map(x => x.id)));
 try { if (full.has(p.id)) d = await j('data/people/' + p.id + '.json') } catch (e) {}
 if (!d) { try { const L = /[A-Z]/.test(p.name[0].toUpperCase()) ? p.name[0].toUpperCase() : 'A'; d = (await j('data/people/more/' + L + '.json'))[p.id] } catch (e2) {} }
 d = d || {};
 const line = p.title || p.role || d.title || '';
 let ref = (d.quoteRef) || (d.keyVerses || [])[0] || (d.keyRefs || []).find(r => r.split('.').length >= 3) || '';
 let text = '';
 if (ref) { const [b, c, v] = ref.split('.'); try { const bk = await j('data/kjv/' + b + '.json'); text = String((bk.ch[+c - 1] || [])[+v - 1] || '').replace(/<[^>]*>/g, '') } catch (e) {} }
 await books();
 return { id: p.id, name: p.name, art: p.card, line, ref, refLabel: ref ? refLabel(...ref.split('.').slice(0, 3)) : '', text };
}

/* ---------- share (Web Share, clipboard fallback) ---------- */
async function shareVotd(a){
 const q = a.querySelector('.votdt'), ref = (a.querySelector('small') || {}).textContent || '';
 const txt = q ? q.textContent.trim() : '';
 const label = ref.replace(/^Verse of the Day\s*·\s*/, '');
 let text = (txt && txt !== '…' ? '“' + txt + '” ' : '') + label + ' (KJV)';
 let url = '';
 try {
   url = window.LWShortLink.shortUrl({ refs: [a.dataset.votd], bg: document.documentElement.dataset.appTheme || 'classic' });
   text = window.LWShortLink.shareText([{ text: txt && txt !== '…' ? txt : '', label }], url);
 } catch (e) { url = ''; }
 try { if (navigator.share) { await navigator.share(url ? { title: label, text, url } : { title: label, text }); return } } catch (e) { if (e && e.name === 'AbortError') return }
 try { await navigator.clipboard.writeText(text); toast('Verse copied'); return } catch (e) {}
 try { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'Verse copied' : 'Sharing is not available here') } catch (e) { toast('Sharing is not available here') }
}

/* Keep the key subject between the Home title and the Verse of the Day. */
let focalData = {};
const portraitHero = () => matchMedia('(orientation: portrait)').matches;
function heroImage(art) {
 const f = focalData[art[0]];
 if (f && f.portrait && portraitHero()) return { src: f.portrait.src, ...f.portrait };
 return f ? { src: art[0], ...f } : null;
}
function heroImageSrc(src) {
 return src + (src === 'art/noah/n10-rainbow-r32.jpg' ? '?v=02149ca8' : '');
}
function heroZone(hero) {
 const h = hero.getBoundingClientRect(), title = hero.querySelector('.h2brand'), card = hero.querySelector('a.h2votd');
 const top = title ? title.getBoundingClientRect().bottom - h.top + 6 : 0;
 const bottom = card ? card.getBoundingClientRect().top - h.top - 6 : h.height;
 return { left: 8, top, right: h.width - 8, bottom };
}
function fitHero(hero, f) {
 const img = hero.querySelector('.h2art img'), W = img.offsetWidth, H = img.offsetHeight;
 if (!f || !W || !H) return null;
 const h = hero.getBoundingClientRect();
 // Account for the art layer's offset without including animated transforms.
 const art = img.parentElement;
 const ox = art.offsetLeft - hero.clientLeft, oy = art.offsetTop - hero.clientTop;
 const scale = Math.max(W / f.width, H / f.height), dw = f.width * scale, dh = f.height * scale;
 const [x, y, w, ht] = f.face, z = heroZone(hero);
 function axis(size, disp, start, extent, lo, hi, offset) {
  const rendered = extent * disp;
  if (hi - lo < rendered) return null;
  const center = (lo + hi) / 2;
  const desired = center - (start + extent / 2) * disp - offset;
  if (Math.abs(size - disp) < .5) {
   const actual = offset + start * disp;
   return actual >= lo - .1 && actual + rendered <= hi + .1 ? 50 : null;
  }
  const positions = [];
  // object-position percentage: offset = (container - rendered image) * position.
  const min = lo - offset - start * disp, max = hi - offset - (start + extent) * disp;
  const limit = size - disp;
  const a = Math.min(0, limit), b = Math.max(0, limit);
  const low = Math.max(min, a), high = Math.min(max, b);
  if (low > high + .1) return null;
  const chosen = Math.max(low, Math.min(high, desired));
  return Math.max(0, Math.min(100, chosen / limit * 100));
 }
 const px = axis(W, dw, x, w, z.left, z.right, ox);
 const py = axis(H, dh, y, ht, z.top, z.bottom, oy);
 return px == null || py == null ? null : px.toFixed(2) + '% ' + py.toFixed(2) + '%';
}

/* ---------- build ---------- */
let building = null;
async function dress(hh){
 if (hh.dataset.h2) return; hh.dataset.h2 = '1';
 const votd = hh.querySelector('a.votd'), hcont = hh.querySelector('.hcont'), hubs = hh.querySelector('nav.hubs'), hmode = hh.querySelector('.hmode');
 if (!votd || !hubs) return;
 const fd = await j('data/hero-focal.json' + new URL(import.meta.url).search);
 if (!hh.isConnected || !votd.isConnected) { delete hh.dataset.h2; return }
 focalData = fd && fd.images || {};
 let art = ART[dayNum() % ART.length];
 const hero = document.createElement('div'); hero.className = 'h2hero';
 hero.innerHTML = '<div class="h2art" aria-hidden="true"><img src="' + heroImageSrc((heroImage(art) || {src:art[0]}).src) + '" alt="" decoding="async" fetchpriority="high"></div><canvas class="h2fx" aria-hidden="true"></canvas><div class="h2scrim" aria-hidden="true"></div>'
  + '<div class="h2brand"><p class="eyebrow">The Holy Bible</p><h1 class="display">Living Word</h1></div><small class="h2caption">' + esc(art[1]) + '</small>';
 votd.classList.add('h2votd');
 votd.dataset.h2votd='1';
 votd.addEventListener('click',()=>window.lw?.ach?.emit('votd:opened',{ref:votd.dataset.votd||votd.getAttribute('href')}));
 const vw = document.createElement('div'); vw.className = 'hcont h2vw'; hero.appendChild(vw); vw.appendChild(votd); /* .hcont wrapper: teach.js opens verse links as a preview, this lets the tap go straight to the Reader */
 const share = document.createElement('button'); share.type = 'button'; share.className = 'h2share'; share.setAttribute('aria-label', 'Share verse of the day'); share.title = 'Share'; share.innerHTML = SHARE_SVG;
 share.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const r = votd.dataset.votd; if (r && window.LW_FEEL && window.LW_FEEL.openVerseShare) window.LW_FEEL.openVerseShare(r); else shareVotd(votd) });
 const actions = document.createElement('div'); actions.className = 'h2vactions'; hero.appendChild(actions);
 const pray = document.createElement('a'); pray.className = 'h2pray'; pray.href = '#/prayer-hymns/prayer/votd'; pray.setAttribute('aria-label', 'Pray today\'s verse'); pray.title = 'Pray';
 pray.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M8 21h8M9 11c0-2 1.2-4 3-4s3 2 3 4v6H9z"/></svg><span>Pray</span>';
 actions.append(pray, share);
 hh.insertBefore(hero, hh.firstChild.nextSibling && hh.querySelector('.hht') ? hh.querySelector('.eyebrow') || hh.querySelector('.hht') : hh.firstChild);
 const heroCaption = hero.querySelector('.h2caption');
 let heroPick = null;
 function selectHero() {
  hero.querySelector('.h2art').hidden = false;
  const fits = ART.filter(a => !!fitHero(hero, heroImage(a)));
  if (!fits.length) {
   // Do not show an unverified crop.
   hero.querySelector('.h2art').hidden = true;
   return;
  }
  hero.querySelector('.h2art').hidden = false;
  art = fits.find(a => a[0] === heroPick) || fits[dayNum() % fits.length];
  hero.dataset.heroRotation = JSON.stringify(fits.map(a => a[0]));
  const f = heroImage(art), img = hero.querySelector('.h2art img');
  const src = heroImageSrc(f.src);
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  img.style.objectPosition = fitHero(hero, f);
  hero.dataset.heroArt = art[0];
  heroCaption.textContent = art[1];
  X.fx = art[2];
  if (X.hero === hero) {
   ART.forEach(a => hero.classList.remove('h2-' + a[2]));
   hero.classList.add('h2-' + art[2]);
  }
 }
 window.lwHomeHero = {
  list: () => ART.map(a => ({src:a[0],title:a[1]})),
  show: src => { heroPick = src; selectHero(); },
  reset: () => { heroPick = null; selectHero(); }
 };
 let heroFrame = 0;
 const heroObserver = new ResizeObserver(() => {
  if (!hero.isConnected) { heroObserver.disconnect(); return }
  cancelAnimationFrame(heroFrame);
  heroFrame = requestAnimationFrame(selectHero);
 });
 heroObserver.observe(hero);
 heroObserver.observe(votd);
 heroObserver.observe(hero.querySelector('.h2brand'));
 selectHero();

 /* hide the old title block (moved into hero) */
 hh.querySelectorAll(':scope > .eyebrow, :scope > .hht').forEach(e => e.classList.add('h2hide'));

 const cont = document.createElement('a'); cont.className = 'h2cont h2in'; cont.style.setProperty('--i', 1);
 if (hcont) hcont.replaceWith(cont); else hero.after(cont);
 continueInfo().then(ci => { if(cont.dataset.journey)return; cont.href = ci.href; cont.innerHTML = '<img src="' + ci.art + '" alt="" loading="lazy" decoding="async"><span class="h2cb"><small>' + esc(ci.label.split(' · ')[0]) + '</small><b>' + esc(ci.label.split(' · ').slice(1).join(' · ')) + '</b><span class="h2bar" aria-hidden="true"><i style="transform:scaleX(' + (ci.pct / 100) + ')"></i></span></span><span class="h2go" aria-hidden="true">›</span>' }).catch(() => {});
 if (!cont.href) cont.href = hcont && hcont.querySelector('a') ? hcont.querySelector('a').getAttribute('href') : '#/read/Gen/1';

 const updateJourney=()=>Promise.resolve(window.lw?.journeys?.ready?.() ?? window.lw?.journeys?.current?.()).then(()=>{
  const c=window.lw?.journeys?.current?.();
  if(!c||!c.href||!cont.isConnected)return;
  cont.dataset.journey='1';
  cont.href=c.href;
  const pct=Math.max(0,Math.min(100,Number(c.pct)||0));
  cont.innerHTML='<img src="'+ART[dayNum()%ART.length][0]+'" alt="" loading="lazy" decoding="async"><span class="h2cb"><small>'+(c.complete?'Review':'Continue')+'</small><b>'+esc(c.title)+' · '+esc(c.kind==='plan'?(c.complete?'Complete':'Day '+c.nextDay+' of '+c.total):c.done+' of '+c.total+' steps')+'</b><span class="h2bar" aria-hidden="true"><i style="transform:scaleX('+(pct/100)+')"></i></span></span><span class="h2go" aria-hidden="true">›</span>';
 }).catch(()=>{});
 window.addEventListener('lw:journeys-ready',updateJourney,{once:true});updateJourney();

 const tiles = document.createElement('nav'); tiles.className = 'h2tiles h2in'; tiles.style.setProperty('--i', 2); tiles.setAttribute('aria-label', 'Sections');
 tiles.innerHTML = TILES.map(([u, t, s, a]) => '<a href="' + u + '" class="h2tile">' + (a === 'collage' ? '<span class="h2col" aria-hidden="true">' + COLLAGE.map(p => '<img src="' + p + '" alt="" loading="lazy" decoding="async">').join('') + '</span>' : '<img src="' + a + '" alt="" loading="lazy" decoding="async">') + '<span class="h2tg" aria-hidden="true"></span><span class="h2tt"><b>' + t + '</b><small>' + s + '</small></span></a>').join('');
 hubs.replaceWith(tiles);

 const pod = document.createElement('a'); pod.className = 'h2pod h2in'; pod.style.setProperty('--i', 3); pod.hidden = true;
 tiles.after(pod);
 personOfDay().then(p => { if (!p) return; pod.href = '#/person/' + p.id; pod.innerHTML = '<span class="h2med"><img src="' + esc(p.art) + '" alt="" loading="lazy" decoding="async"></span><span class="h2pb"><small>Person of the Day</small><b>' + esc(p.name) + '</b>' + (p.line ? '<em>' + esc(p.line) + '</em>' : '') + (p.text ? '<q>' + esc(p.text) + '</q><cite>' + esc(p.refLabel) + '</cite>' : '') + '</span>'; pod.hidden = false }).catch(() => {});

 const bottom = document.createElement('div'); bottom.className = 'h2bottom h2in'; bottom.style.setProperty('--i', 5);
 if (hmode) bottom.appendChild(hmode);
 hh.appendChild(bottom);
 hh.classList.add('h2e');
 if (!reduced()) hh.classList.add('h2anim');

 /* Dawn-break: first open each day only */
 const today = dayKey(), first = ls.get('lw.home2Dawn') !== today;
 X.hero = hero; X.cv = hero.querySelector('.h2fx'); X.amb = null; X.fx = art[2]; X.dawn = first && !reduced(); X.d0 = performance.now() + 150; X.t0 = 0;
 if (first) ls.set('lw.home2Dawn', today);
 if (!X.dawn) hero.classList.add('h2lit');
 hero.classList.add('h2-' + art[2]);
 placeSermon(hh); placeTheme(hh);
 selectHero();
 applyHeroFx(); watchHero(hero); sync();
}
function placeSermon(hh){
 const s = hh.querySelector('.whomesod'); if (!s) return;
 const pod = hh.querySelector('.h2pod'); if (s.previousElementSibling === pod || (!pod && s.previousElementSibling && s.previousElementSibling.classList.contains('h2tiles'))) { s.classList.add('h2sod', 'h2in'); return }
 s.classList.add('h2sod', 'h2in'); s.style.setProperty('--i', 4);
 if (pod) pod.after(s);
}
function placeTheme(hh){
 const sw = hh.querySelector(':scope > .htsw-home'), b = hh.querySelector('.h2bottom');
 if (sw && b && sw.parentElement !== b) b.appendChild(sw);
}

function scan(){
 const hh = document.querySelector('#view > .hh2');
 if (!hh) { if (X.raf) { cancelAnimationFrame(X.raf); X.raf = 0 } return }
 if (!hh.dataset.h2) { if (!building) building = dress(hh).catch(e => console.error(e)).finally(() => building = null) }
 else { placeSermon(hh); placeTheme(hh); X.hero = hh.querySelector('.h2hero'); sync() }
}
function boot(){
 if (!document.getElementById('home2css')) { const l = document.createElement('link'); l.id = 'home2css'; l.rel = 'stylesheet'; l.href = 'home2.css' + new URL(import.meta.url).search; document.head.appendChild(l) }
 const view = document.getElementById('view');
 new MutationObserver(() => scan()).observe(view, { childList: true, subtree: true });
 addEventListener('hashchange', () => setTimeout(scan, 0));
 document.addEventListener('visibilitychange', sync);
 addEventListener('resize', () => { if (X.cv) { fit(X.cv); if (!running()) still() } });
 try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync) } catch (e) {}
 scan();
 window.LW_HOME2 = { state: () => ({ raf: running(), dawn: X.dawn, fx: X.fx, vis: X.vis }) };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
