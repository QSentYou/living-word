import {drawLoopFx,MOOD_FX,LOOP_S as FX_LOOP_S} from './livingfx.js?v=0.1.140-1bd7c1c8';
/* QF-91 Living Word: "What I'm feeling" verse finder + share image (still + Dawn Break / Living Scene animation). Offline. */
import { parseBulkRefTokens as parseSceneBeat } from './desk2.js?v=0.1.140-1bd7c1c8';
import { addToDesk, hasDeskItem } from './desk.js?v=0.1.140-1bd7c1c8';

const LS = { get(k){try{return localStorage.getItem(k)}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,v)}catch(e){}} };
const J = (k, d) => { try { const v = JSON.parse(LS.get(k)); return v == null ? d : v; } catch (e) { return d; } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const norm = s => String(s || '').toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").replace(/n't\b/g, " not").replace(/[^a-z0-9'\s]/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
function stem(w){ if (w.length <= 3) return w; if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + 'y'; if (/(sses|shes|ches|xes)$/.test(w)) return w.slice(0, -2); if (/s$/.test(w) && !/ss$/.test(w) && !/us$/.test(w)) w = w.slice(0, -1); if (/ing$/.test(w) && w.length > 5) w = w.slice(0, -3); else if (/ed$/.test(w) && w.length > 4) w = w.slice(0, -2); if (/([^aeiou])\1$/.test(w)) w = w.slice(0, -1); if (/i$/.test(w) && w.length > 3) w = w.slice(0, -1) + 'y'; return w; }
const STOP = new Set('a an the about of to in on for my me i and or with is am are was be it that this what does do did say says bible god when who why how can cant you your we our at by from as so if but not have has had will would should there their them they he she his her im its some any all up out into over been being get got very really just also than then because like feel feeling feels felt lately today now much too lot always keep keeps stop'.split(' '));
const words = s => norm(s).split(' ').filter(Boolean);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function hash(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

/* ---------- data ---------- */
let FEEL = null, BGM = null, TONES = null, BOOKS = null;
const bookCache = {};
async function j(u){ const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
async function feelings(){ if (!FEEL) { const d = await j('data/feelings.json'); FEEL = Array.isArray(d) ? { feelings: d, moods: [] } : d; FEEL.feelings = FEEL.feelings || []; } return FEEL; }
async function bgManifest(){ if (!BGM) { try { BGM = await j('art/share-bg/manifest.json'); } catch (e) { BGM = { moods: {} }; } } return BGM; }
async function tones(){ if (!TONES) { try { const r = await fetch('audio/share-tones/manifest.json'); TONES = r.ok ? await r.json() : {}; } catch (e) { TONES = {}; } } return TONES; }
async function books(){ if (!BOOKS) { const d = await j('data/books.json'); BOOKS = {}; for (const b of d.books) BOOKS[b.id] = b.name.replace(/^III\s+/, '3 ').replace(/^II\s+/, '2 ').replace(/^I\s+/, '1 '); } return BOOKS; }
async function kjv(b){ if (!bookCache[b]) bookCache[b] = j('data/kjv/' + b + '.json'); return bookCache[b]; }
function refLabel(ref){ const [b, c, v, v2] = ref.split('.'); const n = b === 'Ps' ? 'Psalm' : ((BOOKS && BOOKS[b]) || b); return n + ' ' + c + ':' + v + (v2 ? '\u2013' + v2 : ''); }
async function refText(ref){ const [b, c, v, v2] = ref.split('.'); try { const bk = await kjv(b); const ch = bk.ch[+c - 1] || []; const out = []; for (let k = +v; k <= +(v2 || v); k++) if (ch[k - 1]) out.push(String(ch[k - 1]).replace(/<[^>]*>/g, '')); return out.join(' '); } catch (e) { return ''; } }

/* ---------- matching ---------- */
function rank(q, F){
  const qn = norm(q), qt = words(q), content = qt.filter(w => !STOP.has(w));
  const qs = new Set(content.map(stem));
  const res = [];
  for (const f of F.feelings) {
    let s = 0;
    for (const p of f.phrases || []) { const pn = norm(p); if (pn && (' ' + qn + ' ').includes(' ' + pn + ' ')) s += 60 + 4 * pn.split(' ').length; }
    const syn = new Set(), synP = [];
    for (const x of [f.label, f.id.replace(/-/g, ' '), ...(f.synonyms || [])]) { const xn = norm(x); if (!xn) continue; if (xn.includes(' ')) synP.push(xn); else syn.add(stem(xn)); }
    for (const p of synP) if ((' ' + qn + ' ').includes(' ' + p + ' ')) s += 30;
    let hits = 0; for (const w of qs) if (syn.has(w)) { s += 20; hits++; }
    if (hits > 1) s += 5 * (hits - 1);
    if (s > 0) res.push({ f, s });
  }
  res.sort((a, b) => b.s - a.s);
  return res.slice(0, 3);
}
function keyStems(f){ const S = new Set(); for (const x of [f.label, ...(f.synonyms || [])]) for (const w of words(x)) if (w.length >= 4 && !STOP.has(w)) S.add(stem(w)); return S; }

/* ---------- backgrounds ---------- */
async function bgList(mood){ const m = await bgManifest(); const L = (m.moods && (m.moods[mood] || m.moods[mood.replace(/-.*$/, '')])) || []; return L.filter(x => x && x.file && x.kids !== false).concat(await extraBgs()); }
/* 0.1.139: reuse existing scene and People art, plus code-made gradients and textures. */
let EXTRA = null;
function genThumb(kind){
 const g = {
  'gen-night': '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2440"/><stop offset="1" stop-color="#05060a"/></linearGradient>',
  'gen-dawn': '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a3e"/><stop offset=".55" stop-color="#8a5a3a"/><stop offset="1" stop-color="#1a100a"/></linearGradient>',
  'gen-gold': '<radialGradient id="g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#6b5226"/><stop offset="1" stop-color="#0c0906"/></radialGradient>',
  'gen-parchment': '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a4630"/><stop offset="1" stop-color="#241a10"/></linearGradient>',
  'gen-linen': '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e3440"/><stop offset="1" stop-color="#0b0d12"/></linearGradient>',
  'gen-stone': '<radialGradient id="g" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#3c3a36"/><stop offset="1" stop-color="#0a0908"/></radialGradient>'
 }[kind];
 const tex = kind === 'gen-linen' ? '<path d="M0 0H64V80H0z" fill="url(#g)"/><g stroke="#ffffff" stroke-opacity=".07">' + Array.from({length: 16}, (_, i) => '<path d="M' + i * 4 + ' 0V80M0 ' + i * 5 + 'H64"/>').join('') + '</g>'
  : kind === 'gen-stone' ? '<rect width="64" height="80" fill="url(#g)"/><g fill="#ffffff" fill-opacity=".05">' + Array.from({length: 40}, (_, i) => '<circle cx="' + (i * 17 % 64) + '" cy="' + (i * 29 % 80) + '" r="' + (1 + i % 3) + '"/>').join('') + '</g>'
  : kind === 'gen-parchment' ? '<rect width="64" height="80" fill="url(#g)"/><g fill="#000" fill-opacity=".08">' + Array.from({length: 30}, (_, i) => '<ellipse cx="' + (i * 23 % 64) + '" cy="' + (i * 31 % 80) + '" rx="6" ry="3"/>').join('') + '</g>'
  : '<rect width="64" height="80" fill="url(#g)"/>';
 return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="80"><defs>' + g + '</defs>' + tex + '</svg>');
}
async function extraBgs(){
 if (EXTRA) return EXTRA;
 const out = [];
 try {
  const idx = await j('data/scenes/index.json');
  const seen = new Set();
  for (const s of idx) if (s && s.status === 'ready' && s.thumb && !seen.has(s.thumb)) { seen.add(s.thumb); out.push({ file: s.thumb, kind: 'scene', label: s.title || 'Scene' }); }
 } catch (e) {}
 try {
  const ppl = await j('data/people/index.json');
  for (const p of (Array.isArray(ppl) ? ppl : [])) {
   if (!p || !p.portrait || p.stub) continue;
   out.push({ file: p.portrait, kind: 'person', label: p.name || p.id });
  }
 } catch (e) {}
 for (const [k, label] of [['gen-night','Night gradient'],['gen-dawn','Dawn gradient'],['gen-gold','Gold glow'],['gen-parchment','Parchment'],['gen-linen','Linen'],['gen-stone','Stone']]) out.push({ file: genThumb(k), kind: 'gen', gen: k, label });
 EXTRA = out; return out;
}
function paintGenerated(c, W, H, kind){
 let g;
 if (kind === 'gen-gold' || kind === 'gen-stone') { g = c.createRadialGradient(W / 2, H * (kind === 'gen-gold' ? .35 : .5), 0, W / 2, H * .5, Math.max(W, H) * .8); }
 else g = c.createLinearGradient(0, 0, kind === 'gen-parchment' ? W : 0, H);
 const stops = { 'gen-night': ['#1c2440', '#05060a'], 'gen-dawn': ['#3a2a3e', '#1a100a'], 'gen-gold': ['#6b5226', '#0c0906'], 'gen-parchment': ['#5a4630', '#241a10'], 'gen-linen': ['#2e3440', '#0b0d12'], 'gen-stone': ['#3c3a36', '#0a0908'] }[kind] || ['#1a140c', '#070605'];
 g.addColorStop(0, stops[0]);
 if (kind === 'gen-dawn') g.addColorStop(.55, '#8a5a3a');
 g.addColorStop(1, stops[1]);
 c.fillStyle = g; c.fillRect(0, 0, W, H);
 let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
 if (kind === 'gen-linen') { c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = Math.max(1, W / 540); for (let x = 0; x < W; x += W / 90) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += W / 90) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }
 if (kind === 'gen-stone' || kind === 'gen-parchment') { for (let i = 0; i < 900; i++) { c.fillStyle = (kind === 'gen-stone' ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + (0.02 + rnd() * 0.05).toFixed(3) + ')'; c.beginPath(); c.arc(rnd() * W, rnd() * H, 1 + rnd() * W / 180, 0, Math.PI * 2); c.fill(); } }
}
function pickBg(fid, selKey, list, forceNext){
  if (!list.length) return null;
  const mem = J('lw.shareBg', {}); const m = mem[fid] || { last: -1, sel: {} };
  let idx;
  if (!forceNext && m.sel[selKey] != null && m.sel[selKey] < list.length) idx = m.sel[selKey];
  else { idx = ((m.last == null ? -1 : m.last) + 1) % list.length; m.last = idx; m.sel[selKey] = idx; const ks = Object.keys(m.sel); if (ks.length > 40) delete m.sel[ks[0]]; }
  mem[fid] = m; LS.set('lw.shareBg', JSON.stringify(mem));
  return idx;
}

/* ---------- reveal engine: intro plugin + living-scene loop ---------- */
const INTRO_S = 2.5, LOOP_S = 6;
const REVEALS = {};
function registerReveal(id, plugin){ REVEALS[id] = plugin; } /* hook: later variants register an intro plugin {dur, draw(ctx,S,p)} */
function revealId(){ const v = LS.get('lw.shareReveal'); return v && REVEALS[v] ? v : 'dawn'; }

registerReveal('dawn', { dur: INTRO_S, draw(c, S, p){
  const { W, H } = S; const e = ease(p);
  const edge = -0.35 + 1.7 * e; /* sweep position, fraction of W+H diagonal-ish */
  const img = c.createLinearGradient(0, H, W, 0); const L = W + H;
  /* darkness that lifts behind the band */
  const g = c.createLinearGradient(0, H, W, 0);
  const a0 = clamp(edge - 0.18, 0, 1), a1 = clamp(edge + 0.18, 0, 1);
  g.addColorStop(0, 'rgba(255,196,120,0)');
  if (a0 > 0) g.addColorStop(a0, 'rgba(10,6,4,0)');
  g.addColorStop(clamp(edge, 0.001, 0.999), 'rgba(20,10,6,' + (0.62 * (1 - e * 0.3)).toFixed(3) + ')');
  if (a1 < 1) g.addColorStop(a1, 'rgba(6,4,3,' + (0.74 * (1 - p)).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(6,4,3,' + (0.74 * (1 - p)).toFixed(3) + ')');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* warm sunrise band */
  const band = Math.sin(Math.PI * clamp(p, 0, 1));
  const b = c.createLinearGradient(0, H, W, 0);
  const c0 = clamp(edge - 0.22, 0, 1), c1 = clamp(edge, 0, 1), c2 = clamp(edge + 0.22, 0, 1);
  b.addColorStop(0, 'rgba(255,190,110,0)');
  if (c0 > 0 && c0 < 1) b.addColorStop(c0, 'rgba(255,176,90,0)');
  if (c1 > c0 && c1 < 1) b.addColorStop(c1, 'rgba(255,206,130,' + (0.34 * band).toFixed(3) + ')');
  if (c2 > c1 && c2 < 1) b.addColorStop(c2, 'rgba(255,170,90,0)');
  b.addColorStop(1, 'rgba(255,170,90,0)');
  c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = b; c.fillRect(0, 0, W, H); c.restore();
  S.sweepEdge = edge; S.sweepAmt = band;
}});


/* ---------- card drawing ---------- */
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';
const SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
function cover(c, img, W, H, S, raw){
  if (S && !raw) {
    if (S._zoom && S._zoom !== 1) { cover(c, img, W, H, S, true); return; }
    const k = W + 'x' + H + (S.bgGen || '') + (S.bgDark ? 'd' : '');
    if (!S._bg || S._bgK !== k || S._bgImg !== img) { const o = S._bg && S._bgK === k ? S._bg : document.createElement('canvas'); o.width = W; o.height = H; cover(o.getContext('2d'), img, W, H, S, true); S._bg = o; S._bgK = k; S._bgImg = img; }
    c.drawImage(S._bg, 0, 0); return;
  }
  if (S && S.bgGen) { paintGenerated(c, W, H, S.bgGen); }
  else if (!img) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a140c'); g.addColorStop(1, '#070605'); c.fillStyle = g; c.fillRect(0, 0, W, H); return; }
  else {
    const zoom = S && S._zoom || 1;
    const s = Math.max(W / img.width, H / img.height) * zoom, w = img.width * s, h = img.height * s; c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }
  if (S && S.bgDark) { c.fillStyle = 'rgba(4,3,2,0.38)'; c.fillRect(0, 0, W, H); const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = v; c.fillRect(0, 0, W, H); }
}
function wrap(c, text, maxW){ const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function layoutCard(c, S){
  const lk = S.W + 'x' + S.H; if (S._lay && S._layK === lk) return S._lay;
  const L0 = layoutCardRaw(c, S); S._lay = L0; S._layK = lk; return L0;
}
function layoutCardRaw(c, S){
  const { W, H } = S, story = H > 1500, maxW = W * 0.80;
  const n = S.verses.length; let fs = (story ? 60 : 56) - (n - 1) * 6;
  let lines;
  for (;;) {
    c.font = fs + 'px ' + SERIF; lines = S.verses.map(v => wrap(c, '\u201C' + v.text + '\u201D', maxW));
    const total = lines.reduce((a, l) => a + l.length * fs * 1.38 + fs * 1.5, 0);
    if (total < H * (story ? 0.56 : 0.62) || fs < 30) break; fs -= 2;
  }
  return { fs, lines, maxW };
}
const cleanPersonal = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const savedSignature = () => cleanPersonal(LS.get('lw.shareSignature'));
function personalGlyphs(t){ return typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t), x => x.segment) : Array.from(t); }
function personalRuns(t, caps){
  if (!caps) return [{ t, k: 1 }];
  const runs = [];
  for (const ch of personalGlyphs(t)) {
    let k = 1, out = ch;
    const up = ch.toUpperCase();
    if (ch !== up) { k = 0.78; out = up; }
    else if (ch === ch.toLowerCase() && runs.length) k = runs[runs.length - 1].k;
    const last = runs[runs.length - 1];
    if (last && last.k === k) last.t += out; else runs.push({ t: out, k });
  }
  return runs;
}
function personalFont(size, caps){ return (caps ? '' : 'italic ') + size.toFixed(2) + 'px ' + SERIF; }
function personalWidth(c, t, size, caps){
  let w = 0;
  for (const r of personalRuns(t, caps)) { c.font = personalFont(size * r.k, caps); w += c.measureText(r.t).width; }
  return w;
}
function personalWrap(c, t, size, caps, maxW){
  const fits = x => personalWidth(c, x, size, caps) <= maxW;
  if (fits(t)) return [t];
  const words = [];
  for (const w of t.split(' ')) {
    if (fits(w)) { words.push(w); continue; }
    let part = '';
    for (const ch of personalGlyphs(w)) { if (part && !fits(part + ch)) { words.push(part); part = ch; } else part += ch; }
    if (part) words.push(part);
  }
  const out = []; let line = '';
  for (const w of words) {
    const next = line ? line + ' ' + w : w;
    if (line && !fits(next)) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  if (out.length === 2) {
    const orig = t.split(' '); let best = null, score = Infinity;
    if (orig.join(' ') === words.join(' ')) for (let i = 1; i < orig.length; i++) {
      const a = orig.slice(0, i).join(' '), b = orig.slice(i).join(' ');
      const m = Math.max(personalWidth(c, a, size, caps), personalWidth(c, b, size, caps));
      if (m <= maxW && m < score) { best = [a, b]; score = m; }
    }
    if (best) return best;
  }
  return out;
}
function fitPersonal(c, text, S, caps, scale){
  if (!text) return null;
  const u = S.W / 1080, maxW = S.W * 0.80;
  const base = (caps ? 31 : 36) * u * scale, min = (caps ? 25 : 28) * u * scale;
  for (const f of [1, 0.94, 0.88]) {
    const size = base * f;
    if (personalWidth(c, text, size, caps) <= maxW) return { lines: [text], size, caps };
  }
  for (const f of [1, 0.92, 0.84, 0.76, 0.68, 0.6]) {
    const size = Math.max(min, base * f);
    const lines = personalWrap(c, text, size, caps, maxW);
    if (lines.length <= 2 && lines.every(l => personalWidth(c, l, size, caps) <= maxW)) return { lines, size, caps };
    if (size === min) break;
  }
  const lines = personalWrap(c, text, min, caps, maxW);
  const first = lines[0];
  let rest = personalGlyphs(lines.slice(1).join(' '));
  while (rest.length && personalWidth(c, rest.join('').trimEnd() + '\u2026', min, caps) > maxW) rest.pop();
  const cut = rest.join(''); const fullRest = lines.slice(1).join(' '); if (cut.length < fullRest.length && fullRest[cut.length] !== ' ' && cut.includes(' ')) rest = personalGlyphs(cut.slice(0, cut.lastIndexOf(' ')));
  return { lines: [first, rest.join('').trimEnd().replace(/[\s,;:.]+$/, '') + '\u2026'], size: min, caps };
}
function cardPlacement(c, S){
  const { W, H } = S, L = layoutCard(c, S), fs = L.fs;
  const total = L.lines.reduce((a, l) => a + l.length * fs * 1.38 + fs * 1.5, 0);
  const base = (H - total) / 2 + fs * 0.9;
  const ded = cleanPersonal(S.to), sig = cleanPersonal(S.from);
  if (!ded && !sig) return { y: base, ded: null, sig: null };
  const key = [W, H, ded, sig, fs, total, S.verses.length].join('\u0001');
  if (S._personal && S._personalKey === key) return S._personal;
  const u = W / 1080, margin = W * 0.035 + 28 * u;
  const refOffset = total + S.verses.length * fs * 0.15 - fs * 1.5 + fs * 0.2;
  let P;
  for (const scale of [1, 0.85, 0.72, 0.6, 0.48]) {
    const D = fitPersonal(c, ded, S, false, scale), G = fitPersonal(c, sig, S, true, scale);
    const dGap = 42 * u * scale, sGap = 34 * u * scale;
    const dTextH = D ? D.size + (D.lines.length - 1) * D.size * 1.22 : 0;
    const topH = D ? dTextH + 18 * u * scale + dGap : 0;
    const botH = G ? sGap + G.size + (G.lines.length - 1) * G.size * 1.22 : 0;
    let y = base;
    const verseTop = off => off - fs * 0.85;
    const low = margin + topH + fs * 0.85;
    const high = H - margin - botH - refOffset - (G ? fs * 0.12 : 0);
    if (low <= high) y = clamp(base, low, high);
    P = { y, ded: D, sig: G };
    if (D) {
      const top = verseTop(y) - topH;
      D.ys = D.lines.map((_, i) => top + D.size + i * D.size * 1.22);
      D.rule = top + dTextH + 18 * u * scale;
    }
    if (G) {
      const top = y + refOffset + (G ? fs * 0.12 : 0) + sGap;
      G.ys = G.lines.map((_, i) => top + G.size + i * G.size * 1.22);
    }
    if (low <= high) break;
  }
  S._personal = P; S._personalKey = key;
  return P;
}
function drawPersonal(c, P, S, alpha){
  c.save(); c.textBaseline = 'alphabetic'; c.globalAlpha = alpha;
  const u = S.W / 1080;
  if (P.ded) {
    const D = P.ded, top = D.ys[0] - D.size;
    const rx = Math.max(S.W * 0.30, ...D.lines.map(l => personalWidth(c, l, D.size, false) * 0.72));
    c.save(); c.translate(S.W / 2, (top + D.rule) / 2); c.scale(rx, (D.rule - top) / 2 + 65 * u);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(6,4,3,0.58)'); g.addColorStop(0.55, 'rgba(6,4,3,0.34)'); g.addColorStop(1, 'rgba(6,4,3,0)');
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 14 * u;
  if (P.ded) {
    const D = P.ded;
    c.textAlign = 'center'; c.fillStyle = '#f6ecd4'; c.font = personalFont(D.size, false);
    D.lines.forEach((l, i) => c.fillText(l, S.W / 2, D.ys[i]));
    c.shadowBlur = 0; c.strokeStyle = 'rgba(217,181,106,0.65)'; c.lineWidth = Math.max(1, S.W / 1080);
    c.beginPath(); c.moveTo(S.W / 2 - S.W * 0.09, D.rule); c.lineTo(S.W / 2 + S.W * 0.09, D.rule); c.stroke();
  }
  if (P.sig) {
    const G = P.sig, caps = true;
    c.shadowBlur = 10 * S.W / 1080; c.textAlign = 'left'; c.fillStyle = '#f3dca6';
    G.lines.forEach((l, i) => {
      let x = S.W * 0.90 - personalWidth(c, l, G.size, caps);
      for (const r of personalRuns(l, caps)) {
        c.font = personalFont(G.size * r.k, caps);
        c.fillText(r.t, x, G.ys[i]);
        x += c.measureText(r.t).width;
      }
    });
  }
  c.restore();
}
function drawCard(c, S, o){
  o = o || {};
  const { W, H } = S, L = layoutCard(c, S), fs = L.fs;
  const lh = fs * 1.38, refH = fs * 1.5;
  const total = L.lines.reduce((a, l) => a + l.length * lh + refH, 0);
  const P = cardPlacement(c, S);
  let y = P.y;
  S._lineNo = 0; S._lineCount = L.lines.reduce((a, l) => a + l.length, 0);
  /* soft veil behind text for legibility on any background */
  const vy0 = P.ded ? Math.min(y - fs * 1.6, P.ded.ys[0] - P.ded.size * 1.8) : y - fs * 1.6;
  const vy1 = P.sig ? Math.max(y + total + fs * 0.4, P.sig.ys[P.sig.ys.length - 1] + P.sig.size) : y + total + fs * 0.4;
  const vk = [vy0, vy1, H].join(); let vg; if (S._vg && S._vgK === vk) vg = S._vg; else { vg = c.createLinearGradient(0, vy0 - H * 0.08, 0, vy1 + H * 0.08); S._vg = vg; S._vgK = vk; }
  vg.addColorStop(0, 'rgba(6,4,3,0)'); vg.addColorStop(0.18, 'rgba(6,4,3,0.50)'); vg.addColorStop(0.82, 'rgba(6,4,3,0.50)'); vg.addColorStop(1, 'rgba(6,4,3,0)');
  c.fillStyle = vg; c.fillRect(0, vy0 - H * 0.08, W, vy1 - vy0 + H * 0.16);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (P.ded || P.sig) drawPersonal(c, P, S, o.textAlpha == null ? 1 : o.textAlpha);
  const keys = S.keys || new Set();
  const revealP = o.inkP == null ? 1 : o.inkP;
  S.verses.forEach((v, vi) => {
    const lines = L.lines[vi];
    c.font = fs + 'px ' + SERIF;
    for (const ln of lines) {
      const ws = ln.split(' '), widths = ws.map(w => c.measureText(w + ' ').width), tot = widths.reduce((a, b) => a + b, 0) - c.measureText(' ').width;
      let x = W / 2 - tot / 2;
      ws.forEach((w, wi) => {
        const st = stem(norm(w)), isKey = keys.has(st);
        let glow = 0;
        if (isKey) {
          if (o.sweepEdge != null) { const fx = (x + widths[wi] / 2) / W * 0.5 + (1 - y / H) * 0.5; glow = Math.max(0, 1 - Math.abs(fx - o.sweepEdge) / 0.16) * (o.sweepAmt || 0); glow = Math.max(glow, 0.35 * (o.sweepAmt || 0)); }
          if (o.loopT != null) glow = Math.max(glow, 0.22 + 0.22 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * o.loopT / LOOP_S + vi)));
          if (o.still) glow = 0.25;
        }
        c.save(); c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = fs * 0.22; c.shadowOffsetY = 2;
        c.fillStyle = '#fbf4e4'; c.textAlign = 'left';
        let alpha = o.textAlpha == null ? 1 : o.textAlpha;
        if (o.lineP != null && o.lineP < 1) { const li = S._lineNo || 0, n = Math.max(1, S._lineCount || 1); alpha *= Math.max(0, Math.min(1, o.lineP * (n + 1) - li)); }
        c.globalAlpha = alpha;
        c.fillText(w, x, y);
        if (glow > 0.01) { c.shadowColor = 'rgba(243,200,110,' + Math.min(1, glow * 1.4).toFixed(3) + ')'; c.shadowBlur = fs * (0.35 + 0.5 * glow); c.shadowOffsetY = 0; c.fillStyle = '#ffe6a8'; c.globalAlpha = alpha * Math.min(1, 0.35 + glow); c.fillText(w, x, y); c.fillText(w, x, y); }
        c.restore();
        x += widths[wi];
      });
      y += lh; S._lineNo = (S._lineNo || 0) + 1;
    }
    y += fs * 0.15;
    c.save(); c.textAlign = 'center'; c.font = '500 ' + Math.round(fs * 0.58) + 'px ' + SANS; c.fillStyle = '#d9b56a'; c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 10;
    c.globalAlpha = o.textAlpha == null ? 1 : o.textAlpha;
    c.fillText(v.label.toUpperCase() + '  \u00B7  KJV', W / 2, y + fs * 0.2); c.restore();
    y += refH;
  });
  /* thin gold frame */
  c.save(); c.strokeStyle = 'rgba(217,181,106,0.55)'; c.lineWidth = Math.max(2, W / 360); const m = W * 0.035; c.strokeRect(m, m, W - 2 * m, H - 2 * m); c.restore();
}

/* t in seconds. Returns nothing; draws full frame. */
const CARD_FX = [['none','None'],['rays','Light rays'],['dust','Dust & embers'],['kenburns','Slow zoom'],['candle','Candle glow'],['pageturn','Page turn'],['lines','Fade in by line']];
function fxTime(S, t, animated){ return animated ? t : 0; }
function drawCardFx(c, S, t, animated, phase){
  const fx = S.fx || 'none'; if (fx === 'none') return;
  const { W, H } = S; const tt = animated ? t : 0;
  c.save();
  if (fx === 'rays' && phase === 'over') {
    c.globalCompositeOperation = 'screen';
    const sway = Math.sin(tt * .25) * .08;
    for (let i = 0; i < 5; i++) {
      const a = -.55 + i * .2 + sway, w = W * (.05 + (i % 2) * .03);
      c.save(); c.translate(W * (.2 + i * .15), -H * .05); c.rotate(a);
      const g = c.createLinearGradient(0, 0, 0, H * 1.2); g.addColorStop(0, 'rgba(255,226,160,' + (.16 + .05 * Math.sin(tt * .7 + i)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(-w * .3, 0); c.lineTo(w * .3, 0); c.lineTo(w * 1.6, H * 1.2); c.lineTo(-w * 1.6, H * 1.2); c.closePath(); c.fill(); c.restore();
    }
  } else if (fx === 'dust' && phase === 'over') {
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 46; i++) {
      const sp = .015 + (i % 5) * .006, x = ((i * 97) % 100) / 100 * W + Math.sin(tt * .6 + i) * W * .02;
      const y = H - (((i * 53) % 100) / 100 * H + tt * sp * H) % H;
      const ember = i % 3 === 0, r = (ember ? 2.2 : 1.3) * W / 540;
      c.fillStyle = ember ? 'rgba(255,170,80,' + (.45 + .3 * Math.sin(tt * 3 + i)).toFixed(3) + ')' : 'rgba(255,240,210,.38)';
      c.beginPath(); c.arc(x, (y + H) % H, r, 0, Math.PI * 2); c.fill();
    }
  } else if (fx === 'candle' && phase === 'over') {
    const f = .5 + .25 * Math.sin(tt * 7.3) + .15 * Math.sin(tt * 13.1 + 1) + .1 * Math.sin(tt * 23.7);
    c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(W / 2, H * .92, 0, W / 2, H * .92, H * .7);
    g.addColorStop(0, 'rgba(255,190,100,' + (.22 + .16 * f).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  } else if (fx === 'pageturn' && phase === 'intro') {
    const p = Math.min(1, tt / 2.2);
    if (p < 1) {
      const x = W * (1 - p);
      c.fillStyle = 'rgba(232,220,196,.96)';
      c.beginPath(); c.moveTo(x, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(x, H); c.closePath(); c.fill();
      const sh = c.createLinearGradient(x - W * .08, 0, x, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)');
      c.fillStyle = sh; c.fillRect(Math.max(0, x - W * .08), 0, Math.min(x, W * .08), H);
      c.strokeStyle = 'rgba(120,96,60,.6)'; c.lineWidth = Math.max(1, W / 400); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
  }
  c.restore();
}
function renderFrame(c, S, t, animated){
  const { W, H } = S;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const fx = S.fx || 'none';
  S._zoom = fx === 'kenburns' && animated ? 1 + .08 * Math.min(1, t / (INTRO_S + LOOP_S)) : 1;
  cover(c, S.img, W, H, S);
  S._zoom = 1;
  const plugin = REVEALS[S.reveal] || REVEALS.dawn;
  const intro = animated ? plugin.dur : 0;
  if (animated && t < intro) {
    c.save(); c.fillStyle = 'rgba(4,3,2,0.55)'; c.fillRect(0, 0, W, H); c.restore();
    const p = t / intro;
    drawCard(c, S, { textAlpha: 0.35 + 0.65 * ease(p) });
    plugin.draw(c, S, p);
    /* key-word glow during the sweep, drawn over the darkness so it reads */
    if (S.sweepEdge != null) { c.save(); c.globalCompositeOperation = 'lighter'; drawKeyGlowOnly(c, S, S.sweepEdge, S.sweepAmt); c.restore(); }
  } else {
    const tl = animated ? (t - intro) % LOOP_S : 0;
    if (animated) { /* gentle breathing light */
      c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,210,140,' + (0.025 + 0.02 * Math.sin(Math.PI * 2 * tl / LOOP_S)).toFixed(3) + ')'; c.fillRect(0, 0, W, H); c.restore();
      drawLoopFx(c, S, tl);
    }
    const lineP = fx === 'lines' && animated ? Math.min(1, Math.max(0, (t - intro) / 3)) : 1;
    drawCard(c, S, animated ? { loopT: tl, lineP } : { still: false });
  }
  if (fx === 'pageturn' && animated) drawCardFx(c, S, t, true, 'intro');
  drawCardFx(c, S, t, animated, 'over');
}
/* redraw key words with glow on top (positions recomputed identically) */
function drawKeyGlowOnly(c, S, edge, amt){
  if (!amt) return;
  const { W, H } = S, L = layoutCard(c, S), fs = L.fs, lh = fs * 1.38, refH = fs * 1.5;
  const total = L.lines.reduce((a, l) => a + l.length * lh + refH, 0);
  let y = cardPlacement(c, S).y;
  const keys = S.keys || new Set();
  c.font = fs + 'px ' + SERIF;
  S.verses.forEach((v, vi) => {
    for (const ln of L.lines[vi]) {
      const ws = ln.split(' '), widths = ws.map(w => c.measureText(w + ' ').width), tot = widths.reduce((a, b) => a + b, 0) - c.measureText(' ').width;
      let x = W / 2 - tot / 2;
      ws.forEach((w, wi) => {
        if (keys.has(stem(norm(w)))) {
          const fx = (x + widths[wi] / 2) / W * 0.5 + (1 - y / H) * 0.5;
          const g = Math.max(Math.max(0, 1 - Math.abs(fx - edge) / 0.18), 0.3) * amt;
          c.save(); c.textAlign = 'left'; c.shadowColor = 'rgba(255,214,120,' + Math.min(1, g * 1.3).toFixed(3) + ')'; c.shadowBlur = fs * (0.4 + 0.6 * g); c.fillStyle = 'rgba(255,232,170,' + Math.min(1, g).toFixed(3) + ')'; c.fillText(w, x, y); c.restore();
        }
        x += widths[wi];
      });
      y += lh;
    }
    y += fs * 0.15 + refH;
  });
}
const imgCache = {};
function loadImg(src){ if (!src) return Promise.resolve(null); if (!imgCache[src]) imgCache[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); return imgCache[src]; }

/* ---------- audio ---------- */
let AC = null;
const muted = () => LS.get('lw.shareMute') === '1';
function actx(){ if (!AC) { const A = window.AudioContext || window.webkitAudioContext; if (A) AC = new A(); } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
const toneCache = {};
async function toneBuffer(mood){
  const T = await tones(); const M = (T && T.moods) || T || {};
  const ent = M[mood] || M[String(mood).split('-')[0]] || M.default;
  if (!ent) return null;
  const a = document.createElement('audio');
  const order = a.canPlayType('audio/mp4; codecs="mp4a.40.2"') || a.canPlayType('audio/aac') ? ['m4a', 'ogg', 'file'] : ['ogg', 'm4a', 'file'];
  const file = typeof ent === 'string' ? ent : order.map(k => ent[k]).find(Boolean);
  if (!file) return null;
  if (!toneCache[file]) toneCache[file] = (async () => { const r = await fetch('audio/share-tones/' + file.replace(/^.*share-tones\//, '')); if (!r.ok) throw new Error('tone'); return actx().decodeAudioData(await r.arrayBuffer()); })().catch(() => null);
  try { return await toneCache[file]; } catch (e) { return null; }
}
/* returns a node to connect; stub = tiny synthesized soft swell */
async function toneNode(ac, mood, dest){
  const buf = await toneBuffer(mood);
  if (buf) { const s = ac.createBufferSource(); s.buffer = buf; s.connect(dest); s.start(); window.LW_FEEL_TONE = { mood, dur: buf.duration, synth: false }; return; }
  window.LW_FEEL_TONE = { mood, synth: true };
  const t0 = ac.currentTime, g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.07, t0 + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.0);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  [220, 277.18, 329.63].forEach((f, i) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f; const og = ac.createGain(); og.gain.value = i ? 0.45 : 1; o.connect(og); og.connect(lp); o.start(t0); o.stop(t0 + 3.1); });
  lp.connect(g); g.connect(dest);
}

/* ---------- exports ---------- */
function canvasBlob(cv, type, q){ return new Promise(r => cv.toBlob(r, type, q)); }
function videoMime(){ if (!window.MediaRecorder) return null; for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} } return null; }
async function exportVideo(S, animated, withAudio){
  const mime = videoMime(); if (!mime) throw new Error('Video export is not supported here');
  const cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H; const c = cv.getContext('2d');
  renderFrame(c, S, 0, animated);
  const vs = cv.captureStream(30); const tracks = [...vs.getVideoTracks()];
  let dest = null, ac = null;
  if (withAudio && animated) { ac = actx(); dest = ac.createMediaStreamDestination(); await toneNode(ac, S.mood, dest); tracks.push(...dest.stream.getAudioTracks()); }
  const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 6000000 });
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; });
  const total = animated ? INTRO_S + LOOP_S : 1.0;
  rec.start(200);
  const t0 = performance.now();
  await new Promise(res => { const step = () => { const t = (performance.now() - t0) / 1000; renderFrame(c, S, Math.min(t, total), animated); if (t >= total) res(); else requestAnimationFrame(step); }; step(); });
  rec.stop(); await done; vs.getTracks().forEach(t => t.stop());
  const type = mime.split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type === 'video/mp4' ? 'mp4' : 'webm' };
}
async function exportGif(S, animated, small){
  const { GIFEncoder, quantize, applyPalette } = await import('./vendor/gifenc.js');
  const W = small ? 300 : 540, H = Math.round(S.H * W / S.W);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
  const SS = Object.assign({}, S, { W, H });
  const gif = GIFEncoder();
  const intro = animated ? INTRO_S : 0, total = animated ? INTRO_S + LOOP_S : 0.1, fps = small ? 6 : 10, n = Math.max(1, Math.round(total * fps));
  for (let i = 0; i < n; i++) {
    renderFrame(c, SS, i / fps, animated);
    const d = c.getImageData(0, 0, W, H).data;
    const pal = quantize(d, small ? 48 : 128); const idx = applyPalette(d, pal);
    gif.writeFrame(idx, W, H, { palette: pal, delay: Math.round(1000 / fps), repeat: 0 });
    if (i % 5 === 0) await new Promise(r => setTimeout(r, 0));
  }
  gif.finish();
  return { blob: new Blob([gif.bytes()], { type: 'image/gif' }), ext: 'gif' };
}
async function exportPng(S){
  const cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H; renderFrame(cv.getContext('2d'), S, 99, false);
  return { blob: await canvasBlob(cv, 'image/png'), ext: 'png' };
}
function download(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function copyText(t){ try { await navigator.clipboard.writeText(t); return true; } catch (e) { try { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (x) { return false; } } }
function includeLink(){ return LS.get('lw.shareIncludeLink') === '1'; }
function supportsFileShare(file){
  try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); }
  catch (e) { return false; }
}
function shareGestureActive(){
  return navigator.userActivation ? navigator.userActivation.isActive : true;
}
let pendingShare = null;
function clearPendingShare(){
  if (!pendingShare) return;
  const p = pendingShare; pendingShare = null;
  if (p.button) {
    p.button.removeAttribute('data-feelsharenow');
    p.button.setAttribute('aria-label', p.label);
    const label = p.button.querySelector('.feelex-label'); if (label) label.textContent = p.label;
  }
}
function markPendingShare(p){
  clearPendingShare();
  pendingShare = p;
  if (p.button && p.button.isConnected) {
    p.button.setAttribute('data-feelsharenow', '1');
    p.button.setAttribute('aria-label', 'Share now');
    const label = p.button.querySelector('.feelex-label'); if (label) label.textContent = 'Share now';
  }
  p.say('Ready to share. Tap Share now.');
}
async function sendCardShare(p, deferCheck){
  if (!supportsFileShare(p.file)) {
    download(p.file, p.file.name); toastFn('Saved ' + p.file.name);
    return 'downloaded';
  }
  if (deferCheck && !shareGestureActive()) { markPendingShare(p); return 'pending'; }
  /* Media file only. Short link added as text only when "Include link" is on. */
  const payload = { files: [p.file], title: p.title };
  if (includeLink() && p.link) payload.text = p.link;
  try {
    // Call synchronously so the native sheet opens within the user's tap.
    await navigator.share(payload);
    window.lw?.ach?.emit('verse:shared', { refs: p.refs, completed: true, action: 'share' });
    return 'shared';
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancel';
    if (e && e.name === 'NotAllowedError') { markPendingShare(p); return 'pending'; }
    throw e;
  }
}
async function shareNow(){
  if (exportBusy || !pendingShare) return;
  const p = pendingShare;
  clearPendingShare();
  exportBusy = true;
  try {
    const result = await sendCardShare(p, false);
    if (result !== 'pending') p.say(result === 'cancel' ? '' : (result === 'downloaded' ? 'Saved ' : 'Shared ') + p.file.name);
  } catch (e) {
    if (e && e.name === 'AbortError') p.say('');
    else { console.error(e); p.say('Could not share that file. Try again.'); }
  } finally { exportBusy = false; }
}
/* ---------- UI ---------- */
const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const DESK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-3.5L7 20z"/><path d="M12 8v5M9.5 10.5h5"/></svg>';
let toastFn = m => { const t = document.getElementById('toast'); if (t) { t.textContent = m; t.className = 'show'; setTimeout(() => t.className = '', 1800); } };
const F = { open: false, step: 'find', q: '', ranked: [], active: null, sel: [], data: {}, bgIdx: 0, bgs: [], size: 'post', anim: true, story: false, S: null, raf: 0, t0: 0, retY: 0, retFocus: null };

function el(){ let e = document.getElementById('lwfeel'); if (e) return e; e = document.createElement('div'); e.id = 'lwfeel'; e.hidden = true; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', "What I'm feeling"); document.body.appendChild(e); return e; }

function entryBtn(cls){ return '<button type="button" class="feelent ' + cls + '" data-feelopen aria-label="What I\'m feeling"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg><span>What I\'m feeling</span></button>'; }
function placeEntries(){}

async function openFinder(){
  if (F.open) return; F.direct = false;
  F.open = true; F.step = 'find'; F.retY = scrollY; F.retFocus = document.activeElement;
  history.pushState(Object.assign({}, history.state || {}, { lw: 'app', panel: 1, feel: 1 }), '');
  const e = el(); e.hidden = false; document.body.classList.add('feelon');
  await renderFind();
}
function closeAll(fromPop){
  const e = el(); stopPreview(); e.hidden = true; e.innerHTML = ''; document.body.classList.remove('feelon'); F.open = false;
  scrollTo(0, F.retY); try { if (F.retFocus && F.retFocus.focus) F.retFocus.focus({ preventScroll: true }); } catch (x) {}
}
function backOne(){ history.back(); }

async function renderFind(){
  const e = el();
  e.innerHTML = '<div class="feelwrap"><div class="feelhd"><button type="button" class="feelback" data-feelback aria-label="Back">\u2039</button><h2>What I\'m feeling</h2><button type="button" class="feelx" data-feelclose aria-label="Close">' + X_SVG + '</button></div>'
    + '<div class="feelbody"><form class="feelform" role="search"><label class="feellbl" for="feelq">Tell us in your own words</label><div class="feelrow"><input id="feelq" type="search" autocomplete="off" enterkeyhint="search" placeholder="For example: I can\'t stop worrying about bills" value="' + esc(F.q) + '"><button class="btn gold" type="submit">Find verses</button></div></form>'
    + '<div class="feelmoods" aria-label="Feelings"></div><p class="dim feelinfo">' + (F.q ? '' : 'Write a sentence or tap a feeling. Everything works offline.') + '</p><div class="feelres"></div></div>'
    + '<div class="feelbar" hidden><span class="feelcnt"></span><button type="button" class="btn gold feelmake" data-feelmake>Make share image</button></div></div>';
  const D = await feelings();
  const chips = D.feelings.map(f => '<button type="button" class="fichip feelchip" data-feelid="' + esc(f.id) + '">' + esc(f.label) + '</button>').join('');
  e.querySelector('.feelmoods').innerHTML = chips;
  if (F.q) await runFind(F.q, true); else if (F.active) await showFeeling(F.active, true);
  const inp = e.querySelector('#feelq'); if (inp && !F.q) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (x) {} }, 30);
}
async function versesFor(f){
  if (F.data[f.id]) return F.data[f.id];
  const out = [];
  for (const r of f.refs || []) { const t = await refText(r); if (t) out.push({ ref: r, label: refLabel(r), text: t }); }
  F.data[f.id] = out; return out;
}
async function runFind(q, keep){
  F.q = q; const D = await feelings(); await books();
  F.ranked = rank(q, D);
  const e = el(), info = e.querySelector('.feelinfo'), out = e.querySelector('.feelres');
  if (!F.ranked.length) { info.textContent = 'We could not match that yet. Try a few different words, or tap a feeling above.'; out.innerHTML = ''; F.active = null; updateBar(); return; }
  F.active = F.ranked[0].f.id; if (!keep) F.sel = [];
  info.textContent = 'Closest feelings for \u201C' + q + '\u201D';
  await paintResults();
}
async function showFeeling(id, keep){ F.active = id; window.lw?.ach?.emit('feeling:explored', { id }); if (!keep) F.sel = []; F.ranked = []; const e = el(); e.querySelector('.feelinfo').textContent = ''; await paintResults(); }
async function paintResults(){
  const D = await feelings(), e = el(), out = e.querySelector('.feelres');
  const ids = F.ranked.length ? F.ranked.map(r => r.f.id) : [F.active];
  const tabs = ids.length > 1 ? '<div class="feeltabs" role="tablist">' + ids.map(id => { const f = D.feelings.find(x => x.id === id); return '<button type="button" role="tab" class="fichip' + (id === F.active ? ' on' : '') + '" data-feeltab="' + esc(id) + '" aria-selected="' + (id === F.active) + '">' + esc(f.label) + '</button>'; }).join('') + '</div>' : '';
  const f = D.feelings.find(x => x.id === F.active); if (!f) return;
  const vs = await versesFor(f);
  const mood = (D.moods || []).find(m => m.id === f.mood);
  out.innerHTML = tabs + '<section class="feelcard" data-feel="' + esc(f.id) + '" data-mood="' + esc(f.mood) + '"><p class="eyebrow">' + esc(mood ? mood.label : f.mood.replace(/-/g, ' ')) + '</p><h3 class="feelname">' + esc(f.label) + '</h3><p class="dim tiny">Tap up to 3 verses to make a share image.</p><div class="feelvs">'
    + vs.map(v => '<div class="feelv' + (F.sel.includes(v.ref) ? ' on' : '') + '"><button type="button" class="feelpick" data-feelpick="' + esc(v.ref) + '" aria-pressed="' + F.sel.includes(v.ref) + '"><span class="feelck" aria-hidden="true"></span><span class="feelvt"><b>' + esc(v.label) + '</b><span>' + esc(v.text) + '</span></span></button><button type="button" class="dkadd" data-dkadd="' + esc(v.ref) + '" aria-label="Add ' + esc(v.label) + ' to Study Desk" title="Add to Study Desk">' + DESK_SVG + '</button></div>').join('')
    + '</div>' + (vs.length ? '<p class="feel-read"><a class="btn sm" data-tgo data-ach-feel-read="' + esc(f.id) + '" href="#/read/' + esc(vs[0].ref.split('.').slice(0, 3).join('/')) + '" style="display:inline-flex;align-items:center;min-height:44px">Read ' + esc(vs[0].label) + ' in context</a></p>' : '') + '</section>';
  const heading=e.querySelector('.feelhd h2'),inner=out.querySelector('.feelname');
  if(heading&&inner){
    if(heading.textContent.trim()!=="What I'm feeling"){heading.textContent=f.label;inner.remove();}
  }
  updateBar();
}
function updateBar(){ const e = el(), bar = e.querySelector('.feelbar'); if (!bar) return; bar.hidden = !F.sel.length; bar.querySelector('.feelcnt').textContent = F.sel.length + ' of 3 chosen'; }

async function openShare(){
  F.direct = false;
  const D = await feelings(); const f = D.feelings.find(x => x.id === F.active); if (!f || !F.sel.length) return;
  F.step = 'share';
  history.pushState(Object.assign({}, history.state || {}, { lw: 'app', panel: 1, feel: 2 }), '');
  const vs = (await versesFor(f)).filter(v => F.sel.includes(v.ref));
  F.bgs = await bgList(f.mood);
  const selKey = hash(F.sel.slice().sort().join('|'));
  F.bgIdx = pickBg(f.id, selKey, F.bgs, false) || 0; F.selKey = selKey;
  const bgSel = F.bgs[F.bgIdx]; const img = bgSel && !bgSel.gen ? await loadImg(bgSel.file) : null;
  F.anim = LS.get('lw.shareAnim') !== '0';
  F.S = { W: 1080, H: F.size === 'story' ? 1920 : 1350, verses: vs, img, mood: f.mood, keys: keyStems(f), to: '', from: savedSignature(), reveal: revealId(), feeling: f, fx: LS.get('lw.shareFx') || 'none', bgGen: bgSel && bgSel.gen || '', bgDark: !!bgSel && (bgSel.kind === 'scene' || bgSel.kind === 'person') };
  renderShareUI();
}
function renderShareUI(){
  const e = el(), S = F.S;
  try { if (localStorage.getItem('lw.shareTo') !== null) localStorage.removeItem('lw.shareTo'); } catch (e) {}
  e.innerHTML = '<div class="feelwrap feelshare"><div class="feelhd"><button type="button" class="feelback" data-feelback aria-label="Back">\u2039</button><h2>Share image</h2><button type="button" class="feelx" data-feelclose aria-label="Close">' + X_SVG + '</button></div>'
    + '<div class="feelbody"><div class="feelprev"><canvas class="feelcv" width="' + S.W + '" height="' + S.H + '" aria-label="Preview"></canvas><button type="button" class="feelreplay" data-feelreplay aria-label="Replay preview" title="Replay">\u21bb</button></div>'
    + '<div class="feelopts"><div class="feelseg" role="group" aria-label="Size"><button type="button" class="fichip' + (F.size === 'post' ? ' on' : '') + '" data-feelsize="post">Post 4:5</button><button type="button" class="fichip' + (F.size === 'story' ? ' on' : '') + '" data-feelsize="story">Story 9:16</button></div>'
    + '<button type="button" class="fichip feeltog' + (F.anim ? ' on' : '') + '" data-feelanim aria-pressed="' + F.anim + '">Animated</button>'
    + '<button type="button" class="fichip feeltog' + (muted() ? '' : ' on') + '" data-feelmute aria-pressed="' + (!muted()) + '">' + (muted() ? 'Sound off' : 'Sound on') + '</button></div>'
    + '<p class="feellbl">Background</p><div class="feelbgrow"><div class="feelbgs">' + F.bgs.map((b, i) => '<button type="button" class="feelbg' + (i === F.bgIdx ? ' on' : '') + '" data-feelbg="' + i + '" aria-label="' + esc(b.label ? 'Background: ' + b.label : 'Background ' + (i + 1)) + '" data-bgkind="' + (b.kind || 'mood') + '"><img src="' + esc(b.thumb || b.file) + '" alt="" loading="lazy" decoding="async"' + (b.optional ? ' data-optional="1"' : '') + '></button>').join('') + '</div><button type="button" class="fichip" data-feelshuffle>Shuffle</button></div>'
    + '<p class="feellbl">Effect</p><div class="feelfxrow feelbgrow" role="group" aria-label="Effect">' + CARD_FX.map(([k, l]) => '<button type="button" class="fichip' + ((S.fx || 'none') === k ? ' on' : '') + '" data-feelfx="' + k + '" aria-pressed="' + ((S.fx || 'none') === k) + '">' + l + '</button>').join('') + '</div>'
    + '<div class="feelpersonal"><label class="feellbl" for="feelto">Dedication</label><input id="feelto" type="text" autocomplete="off" placeholder="Add a dedication (optional)" value="' + esc(S.to) + '">'
    + '<label class="feellbl" for="feelfrom">Signature</label><input id="feelfrom" type="text" autocomplete="off" placeholder="Add a closing line (optional)" value="' + esc(S.from) + '"></div>'
    + '<button type="button" class="feellinktog" data-feellink aria-pressed="' + includeLink() + '">' + (includeLink() ? 'Include link: on' : 'Include link: off') + '</button>'
    + '<div class="feelexp feel-export-grid"><button type="button" class="btn gold" aria-label="Share" data-feelshare="auto"><span class="feelex-label">Share</span></button><button type="button" class="btn" aria-label="Share picture" data-feelexport="png"><span class="feelex-label">Share picture</span></button><button type="button" class="btn feelexanim" aria-label="Share video" data-feelexport="video"><span class="feelex-label">Share video</span></button><button type="button" class="btn feelexanim" aria-label="Share GIF" data-feelexport="gif"><span class="feelex-label">Share GIF</span></button></div>'
    + '<p class="dim tiny feelstat" aria-live="polite"></p></div></div>';
  syncAnimUI(); startPreview(true); e.scrollTop = 0;
}
function syncAnimUI(){ const e = el(); e.querySelectorAll('.feelexanim').forEach(b => { b.hidden = false; b.disabled = !F.anim; b.title = F.anim ? '' : 'Turn on Animated to use this export'; }); const m = e.querySelector('[data-feelmute]'); if (m) m.hidden = !F.anim; const rp = e.querySelector('.feelreplay'); if (rp) rp.hidden = !F.anim; }
function stopPreview(){ if (F.raf) cancelAnimationFrame(F.raf); F.raf = 0; }
function dropMissingThumbs(){ el().querySelectorAll('.feelbg img[data-optional]').forEach(im => { if (!im.dataset.bound) { im.dataset.bound = '1'; im.addEventListener('error', () => { im.parentElement.hidden = true; }); if (im.complete && !im.naturalWidth) im.parentElement.hidden = true; } }); }
function startPreview(playTone){ dropMissingThumbs();
  stopPreview(); const cv = el().querySelector('.feelcv'); if (!cv || !F.S) return;
  const S = F.S; cv.width = S.W; cv.height = S.H; const c = cv.getContext('2d');
  if (!F.anim || matchMedia('(prefers-reduced-motion: reduce)').matches) { renderFrame(c, S, 99, false); F.lastT = 99; return; }
  if (playTone && !muted()) { const ac = actx(); if (ac) toneNode(ac, S.mood, ac.destination).catch(() => {}); }
  F.t0 = performance.now();
  const step = () => { const t = (performance.now() - F.t0) / 1000; F.lastT = t; renderFrame(c, S, t, true); F.raf = requestAnimationFrame(step); };
  step();
}
async function applyBg(b){
  if (!b || !F.S) return;
  F.S.bgGen = b.gen || ''; F.S.bgDark = b.kind === 'scene' || b.kind === 'person';
  F.S._bg = null;
  if (b.gen) { F.S.img = null; return; }
  const im = await loadImg(b.file);
  if (!im && b.optional) return;
  F.S.img = im;
}
function setBg(i){ F.bgIdx = i; const mem = J('lw.shareBg', {}); const fid = F.S.feeling.id; const m = mem[fid] || { last: -1, sel: {} }; m.sel[F.selKey] = i; m.last = i; mem[fid] = m; LS.set('lw.shareBg', JSON.stringify(mem));
  applyBg(F.bgs[i]).then(() => startPreview(false));
  el().querySelectorAll('.feelbg').forEach((b, k) => b.classList.toggle('on', k === i)); }
function rememberSignature(){ LS.set('lw.shareSignature', cleanPersonal(F.S.from)); }

let exportBusy = false;
async function doExport(kind, share){
 if(exportBusy)return;
 if(!share&&!F.anim&&(kind==='video'||kind==='gif'))return;
 exportBusy=true;
 clearPendingShare();
 const selector=share?'[data-feelshare]':'[data-feelexport="'+kind+'"]';
 const button=el().querySelector('.feel-export-grid '+selector);
 if(button)button.setAttribute('aria-busy','true');
 try{return await runExport(kind,share,button);}
 finally{
   exportBusy=false;
   if(button)button.removeAttribute('aria-busy');
 }
}
async function runExport(kind, share, button){
  const S = F.S, stat = el().querySelector('.feelstat');
  const say = m => { if (stat) stat.textContent = m; };
  rememberSignature();
  const sharedBg = F.bgs[F.bgIdx];
  const cardLink = shareLink(S.verses.map(v => v.ref), S.feeling.verse ? '' : S.feeling.id, sharedBg ? String(sharedBg.file).split('/').pop().replace(/\.jpg$/i, '') : (document.documentElement.dataset.appTheme || 'classic'));
  try {
    say('');
    let out;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (share) {
      if (!F.anim || reduce) out = await exportPng(S);
      else {
        try { out = await exportGif(S, true, true); } catch (e) { out = null; }
        if (!out || out.blob.size > 2 * 1024 * 1024) {
          try { out = await exportVideo(S, true, false); } catch (e) { out = null; }
        }
        if (!out) out = await exportPng(S);
      }
    }
    else if (kind === 'png' || !F.anim) out = await exportPng(S);
    else if (kind === 'gif') out = await exportGif(S, true);
    else out = await exportVideo(S, true, !muted());
    const name = 'verses-' + S.feeling.id + '-' + (S.H > 1500 ? 'story' : 'post') + '.' + out.ext;
    window.LW_FEEL_LAST = { name, type: out.blob.type, size: out.blob.size };
    if(button)button.removeAttribute('aria-busy');
    const type = out.blob.type.split(';')[0];
    const p = {
      file: new File([out.blob], name, { type }),
      title: (S.verses || []).map(v => v.label).filter(Boolean).join('; ') || 'Bible verse',
      link: cardLink, refs: (S.verses || []).map(v => v.ref),
      button, label: button ? button.getAttribute('aria-label') : '', say
    };
    let result;
    if (button && (!button.isConnected || !F.open || el().hidden)) return;
    result = await sendCardShare(p, true);
    if (result === 'downloaded') window.lw?.ach?.emit('verse:shared', { refs: p.refs, completed: true, action: 'save' });
    if (result === 'cancel') say('');
    else if (result !== 'pending') say('Ready: ' + name + ' (' + Math.round(out.blob.size / 1024) + ' KB)');
  } catch (err) {
    if (err && err.name === 'AbortError') { say(''); return; }
    console.error(err); say('Could not share that file. Try again.');
  }
}


/* ---------- QF-103: verse share composer opened from a verse (sheet, VOTD, hero, search, Study Desk) ---------- */
const MOOD_WORDS = {
  'love': 'love loved loveth charity beloved lovest loveth',
  'joy-gratitude': 'joy rejoice rejoiced glad gladness thanks thanksgiving praise sing singing blessed happiness shout joyful merry',
  'peace': 'peace quiet still stillness resteth calm',
  'strength': 'strength strong strengthen strengthened power mighty might refuge fortress rock shield',
  'hope': 'hope hoped wait everlasting eternal life promise promises inheritance glory',
  'grief-comfort': 'comfort comforted mourn mourneth weep wept tears sorrow sorrowful grief brokenhearted afflicted affliction heal healed',
  'fear-courage': 'fear afraid courage courageous dismay dread bold boldly terror',
  'anxiety-worry': 'anxious care careful worry troubled trouble cares cast',
  'anger': 'anger angry wrath furious rage slow wrathful',
  'loneliness': 'alone forsake forsaken lonely desolate forsake lonely orphan fatherless widow',
  'guilt-forgiveness': 'forgive forgiven forgiveness pardon iniquity transgression transgressions sin sins guilt mercy merciful cleanse repent',
  'doubt-faith': 'faith believe believed believeth trust trusted doubt doubting faithful',
  'weariness-rest': 'weary weariness rest rested labour laden faint fainteth sleep heavy burden burdens',
  'temptation': 'temptation tempted tempt flee lust lusts escape'
};
function suggestMood(text){
  const ws = norm(text).split(' ').filter(Boolean), score = {};
  for (const [m, list] of Object.entries(MOOD_WORDS)) { const set = new Set(list.split(' ')); let n = 0; for (const w of ws) if (set.has(w)) n += (m === 'hope' && /^(life|everlasting|eternal|glory)$/.test(w)) ? 0.5 : 1; if (n) score[m] = n; }
  let best = 'hope', bn = 0; for (const [m, n] of Object.entries(score)) if (n > bn) { best = m; bn = n; }
  return best;
}
async function moodFeeling(mood){
  const D = await feelings(); const m = (D.moods || []).find(x => x.id === mood);
  return { id: 'verse-' + mood, mood, label: m ? m.label : mood.replace(/-/g, ' '), verse: true };
}
async function verseObjs(refs){
  await books(); const out = [];
  for (const r of refs) { if (out.length >= 3) break; const t = await refText(r); if (t && !out.some(v => v.ref === r)) out.push({ ref: r, label: refLabel(r), text: t }); }
  return out;
}
async function applyMood(mood, keepBg){
  const f = await moodFeeling(mood); F.active = f.id; F.mood = mood;
  F.bgs = await bgList(mood);
  const selKey = hash(F.sel.slice().sort().join('|')); F.selKey = selKey;
  F.bgIdx = keepBg ? 0 : (pickBg(f.id, selKey, F.bgs, false) || 0);
  const bgSel = F.bgs[F.bgIdx]; const img = bgSel && !bgSel.gen ? await loadImg(bgSel.file) : null;
  const old = F.S || {};
  F.S = { W: 1080, H: F.size === 'story' ? 1920 : 1350, verses: F.vv, img, mood, keys: new Set(), to: old.to || '', from: F.S ? (old.from || '') : savedSignature(), reveal: revealId(), feeling: f, fx: LS.get('lw.shareFx') || 'none', bgGen: bgSel && bgSel.gen || '', bgDark: !!bgSel && (bgSel.kind === 'scene' || bgSel.kind === 'person') };
}
async function openVerseShare(refs){
  refs = (Array.isArray(refs) ? refs : String(refs || '').split(',')).map(x => String(x).trim()).filter(Boolean);
  const vv = await verseObjs(refs); if (!vv.length) { toastFn('That verse could not be loaded'); return false; }
  if (!F.open) { F.open = true; F.retY = scrollY; F.retFocus = document.activeElement; }
  F.step = 'share'; F.direct = true; F.adding = false; F.vv = vv; F.sel = vv.map(v => v.ref); F.S = null;
  history.pushState(Object.assign({}, history.state || {}, { lw: 'app', panel: 1, feel: 3 }), '');
  const e = el(); e.hidden = false; document.body.classList.add('feelon');
  F.anim = LS.get('lw.shareAnim') !== '0';
  F.moods = (await feelings()).moods || [];
  await applyMood(suggestMood(vv.map(v => v.text).join(' ')), false);
  F.suggested = F.mood;
  renderVerseShareUI();
  return true;
}
function renderVerseShareUI(){
  renderShareUI();
  const e = el(), body = e.querySelector('.feelbody'); if (!body) return;
  const D = F.moods || [];
  const vlist = '<div class="vsverses"><p class="feellbl">Verses <small class="dim">' + F.vv.length + ' of 3</small></p><ul class="vslist">'
    + F.vv.map((v, i) => '<li><b>' + esc(v.label) + '</b>' + (F.vv.length > 1 ? '<button type="button" class="vsrm" data-vsrm="' + i + '" aria-label="Remove ' + esc(v.label) + '">Remove</button>' : '') + '</li>').join('')
    + '</ul>' + (F.vv.length < 3 ? (F.adding
      ? '<form class="vsaddf"><input id="vsaddq" type="text" autocomplete="off" enterkeyhint="done" placeholder="John 3:17 or Psalm 23:1-3" aria-label="Verse to add"><button type="submit" class="vschip">Add</button></form>'
      : '<button type="button" class="vschip vsadd" data-vsadd>Add verse</button>') : '') + '</div>';
  const moods = '<p class="feellbl">Mood' + (F.mood === F.suggested ? ' <small class="dim">suggested from this verse</small>' : '') + '</p><div class="vsmoods" role="group" aria-label="Mood">'
    + D.map(m => '<button type="button" class="vschip' + (m.id === F.mood ? ' on' : '') + '" data-vsmood="' + esc(m.id) + '" aria-pressed="' + (m.id === F.mood) + '">' + esc(m.label) + '</button>').join('') + '</div>';
  const prev = body.querySelector('.feelprev'); prev.insertAdjacentHTML('afterend', vlist + '<button type="button" class="lw-link vs-copy-text" data-vscopy>Copy verse text</button>');
  const copy=body.querySelector('[data-vscopy]');
  copy.addEventListener('click',async()=>{
    const value=F.vv.filter(v=>!F.sel||F.sel.includes(v.ref)).map(v=>v.label+' — '+v.text).join('\n');
    toastFn(await copyText(value)?'Copied':'Copy not allowed here');
  });
  const bg = body.querySelector('.feelbgrow'); const bl = bg.previousElementSibling; (bl && bl.classList.contains('feellbl') ? bl : bg).insertAdjacentHTML('beforebegin', moods);
  if (F.adding) { const i = e.querySelector('#vsaddq'); if (i) setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (x) {} }, 30); }
}
async function refreshVerseShare(mood, keepBg){
  F.sel = F.vv.map(v => v.ref);
  const keep = { to: F.S && F.S.to, from: F.S && F.S.from };
  await applyMood(mood, keepBg); Object.assign(F.S, keep);
  renderVerseShareUI();
}
async function addVerseFromInput(){
  const i = el().querySelector('#vsaddq'); const q = i ? i.value.trim() : ''; if (!q) return;
  if (F.vv.length >= 3) { toastFn('You can share up to 3 verses'); return; }
  const ref = await parseTypedRef(q);
  if (!ref) { toastFn('Could not read that reference'); return; }
  if (F.vv.some(v => v.ref === ref)) { toastFn('That verse is already added'); return; }
  const o = await verseObjs([ref]); if (!o.length) { toastFn('Could not read that reference'); return; }
  F.vv.push(o[0]); F.adding = false;
  await refreshVerseShare(F.mood, true);
}
let BIDX = null;
async function parseTypedRef(q){
  await books();
  if (!BIDX) { const d = await j('data/books.json'); BIDX = d.books.map(b => ({ id: b.id, names: [b.name, b.id, ...(b.aliases || [])].map(x => String(x).toLowerCase().replace(/\s+/g, '')) })); }
  let s = q.toLowerCase().replace(/\u2013/g, '-').trim();
  const m = /^(.+?)\s*(\d+)\s*[:.]\s*(\d+)(?:\s*-\s*(?:\d+\s*[:.]\s*)?(\d+))?$/.exec(s);
  if (!m) { const direct = /^[1-3]?[a-z]+\.\d+\.\d+(?:\.\d+)?$/.test(s) ? s : null; return direct; }
  const bn = m[1].replace(/\s+/g, '').replace(/\.$/, '');
  const bk = BIDX.find(b => b.names.includes(bn)) || BIDX.find(b => b.names.some(n => n.startsWith(bn)));
  if (!bk) return null;
  return bk.id + '.' + (+m[2]) + '.' + (+m[3]) + (m[4] && +m[4] > +m[3] ? '.' + (+m[4]) : '');
}
const SHARE_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>';
function decorateShare(root){
  const scope = root && root.querySelectorAll ? root : document;
  /* 0.1.139: search/feelings list rows carry no share icon; share lives in the verse pop-up. */
  scope.querySelectorAll('.dkitem').forEach(x => {
    if (x.dataset.vsh) return; const a = x.querySelector('a.dklink[href^="#/read/"]'); if (!a) return;
    const m = REF_HREF.exec(a.getAttribute('href') || ''); if (!m) return; x.dataset.vsh = '1';
    const acts = x.querySelector('.dkacts'); if (!acts) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dkmv vshare'; b.dataset.vshare = m[1] + '.' + m[2] + '.' + m[3]; b.setAttribute('aria-label', 'Share ' + (a.querySelector('b') ? a.querySelector('b').textContent.trim() : 'verse')); b.title = 'Share'; b.innerHTML = SHARE_ICO;
    acts.insertBefore(b, acts.firstChild);
  });
}

/* ---------- Study Desk buttons everywhere a verse appears ---------- */
const REF_HREF = /^#\/read\/([1-3]?[A-Za-z]+)\/(\d+)\/(\d+)/;
function deskBtn(ref, label){ const b = document.createElement('button'); b.type = 'button'; b.className = 'dkadd'; b.dataset.dkadd = ref; b.dataset.deskRef = ref; b.setAttribute('aria-label', 'Add ' + (label || 'verse') + ' to Study Desk'); b.title = 'Add to Study Desk'; b.innerHTML = DESK_SVG; return b; }
const DESK_ANY = '.xrdk,[data-dkadd],[data-ps-desk],[data-desk-ref]';
function deskCard(a){
 return a.closest('.jy-passage,.jy-exist,.jy-tcard,.jy-day,.pass,article,li,blockquote,details,.pcquote');
}
function labeledDesk(btn){
 btn.classList.remove('dkadd','dk-toggle-compact');
 btn.classList.add('dk-toggle');
 btn.textContent='+ Study Desk';
 btn.querySelectorAll('svg').forEach(x=>x.remove());
 return btn;
}
function proseHost(a){
 const p=a.parentElement;
 if(!p)return false;
 if(a.closest('.thref-hd,.xr,.fiv,.jy-dayref,.jy-refs,.pref,.dklinks') || p.matches('h1,h2,h3,h4,h5,h6'))return false;
 if(p.matches('p,cite,blockquote,figcaption,li,dd,td,span,em,i,small,q')){
   const own=[...p.childNodes].filter(n=>n!==a);
   return own.some(n=>(n.textContent||'').trim().length>0);
 }
 return [...p.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>0);
}
function headerDesk(a,btn){
 const card=deskCard(a);
 if(card){
   if(card.querySelector(DESK_ANY))return;
   // Keep the control with the card's heading or citation reference.
   const existingHeader=card.querySelector(':scope > .dk-cardhead,:scope > .jy-refs,:scope > .jy-cardhead');
   labeledDesk(btn);
   if(existingHeader){existingHeader.appendChild(btn);return;}
   const heading=card.querySelector(':scope > h2,:scope > h3,:scope > h4,:scope > h5');
   const head=document.createElement(card.matches('p,cite,span')?'span':'div');
   head.className='dk-cardhead';
   if(heading){
     heading.insertAdjacentElement('beforebegin',head);
     head.append(heading,btn);
   }else{
     // Create a separate card header containing the first reference and its toggle.
     const ref=document.createElement('a');
     ref.href=a.getAttribute('href') || ('#/read/' + String(btn.dataset.deskRef||'').split('.').join('/'));
     ref.dataset.dkd='1';
     ref.className='dk-cardref';
     ref.textContent=refLabelForDesk(btn.dataset.deskRef)||a.textContent.trim();
     head.append(ref,btn);
     card.prepend(head);
   }
   return;
 }
 // Theme journeys already provide one toggle on every verse card.
 if(a.closest('.jy-themeview,.jy-player'))return;
 // Citations outside a card belong to the nearest section or page heading.
 const section=a.closest('#view .page,#view > *,#sheet .sbody,#modal > *,#sheet');
 if(section){
   let head=[...section.children].find(x=>x.classList.contains('dk-cardhead'));
   if(head || section.querySelector(':scope > h1 [data-desk-ref]'))return;
   labeledDesk(btn);
   head=document.createElement('div');head.className='dk-cardhead';
   const ref=document.createElement('a');ref.href=a.getAttribute('href') || ('#/read/' + String(btn.dataset.deskRef||'').split('.').join('/'));ref.dataset.dkd='1';ref.className='dk-cardref';
   ref.textContent=refLabelForDesk(btn.dataset.deskRef)||a.textContent.trim();
   head.append(ref,btn);
   const h=section.querySelector(':scope > h1');
   if(h)h.insertAdjacentElement('afterend',head);
   else a.parentElement.insertAdjacentElement('beforebegin',head);
 }
}
function refLabelForDesk(ref){
 const [b,c,v]=String(ref||'').split('.');
 let name=b;
 try{const x=BOOKS && BOOKS[b];if(typeof x==='string')name=x;else if(x&&x.name)name=x.name;}catch(e){}
 if(b==='Ps')name='Psalm';
 return name?name+' '+c+(v?':'+v.replace('-', '–'):''):'';
}
function placeAutoDesk(a,btn){
 // Existing journey cards own one toggle in their header.
 const journey=a.closest('.jy');
 if(journey){
   const card=a.closest('article,.jy-passage,.jy-exist,.jy-tcard,.jy-day,.pass,li');
   if(card&&card.querySelector(DESK_ANY))return;
 }
 if(a.closest('.thref-hd,.xr,.fiv')){a.insertAdjacentElement('afterend',btn);return;}
 const reading=a.closest('.jy-dayref');
 if(reading){
   const day=reading.closest('.jy-day');
   if(day&&day.querySelector(DESK_ANY))return;
   reading.appendChild(btn);return;
 }
 if(proseHost(a)){
   // Don't duplicate the same passage in a second header on the same page.
   headerDesk(a,btn);return;
 }
 const display=getComputedStyle(a).display;
 if(['block','flex','grid','list-item'].includes(display) && a.parentElement){
   const parent=a.parentElement;
   const ps=getComputedStyle(parent);
   // A parent that is already a horizontal row keeps its existing arrangement.
   const horizontal=(ps.display.includes('flex')&&!ps.flexDirection.startsWith('column'));
   if(horizontal){a.insertAdjacentElement('afterend',btn);return;}
   const row=document.createElement(parent.matches('p,span,cite')?'span':'div');
   row.className='dk-toggle-row dk-auto-row';
   a.insertAdjacentElement('beforebegin',row);
   labeledDesk(btn);
   row.append(a,btn);
   return;
 }
 a.insertAdjacentElement('afterend',btn);
}
function decorateDesk(root){
  if (document.body.classList.contains('standalone')) return;
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll('a[href^="#/read/"]').forEach(a => {
    if (a.dataset.dkd || a.closest('.ftpage .ftorigin') || a.closest('#lwfeel') || a.classList.contains('usrow') || a.closest('.reader .v') || a.classList.contains('home') || a.classList.contains('votd') || a.closest('#bnav')) return;
    const m = REF_HREF.exec(a.getAttribute('href') || ''); if (!m) return;
    a.dataset.dkd = '1';
    const host = a.closest('.xrrow,.lt-xref,.lw-toggle-card,.thref-hd,.xr,.fiv') || a.parentElement;
    if (host && host.querySelector(DESK_ANY)) return;
    const owner = a.closest('.xrrow,.lt-xref');
    if (owner) return;
    const journeyCard=a.closest('.jy article,.jy .jy-day,.jy .pass,.page.pset > .pass');
    if(journeyCard&&journeyCard.querySelector(DESK_ANY))return;
    const hm=a.getAttribute('href').match(/^#\/read\/[^/]+\/\d+\/(\d+)-(\d+)/);
    const ref=a.getAttribute('data-desk-range') || (m[1]+'.'+m[2]+'.'+m[3]+(hm&&+hm[2]>+hm[1]?'-'+hm[2]:''));
    const btn=deskBtn(ref,a.textContent.trim());
    placeAutoDesk(a,btn);
  });
  scope.querySelectorAll('button.cref[data-b]').forEach(bt => {
    if (bt.dataset.dkd) return; bt.dataset.dkd = '1';
    const ref = bt.dataset.b + '.' + bt.dataset.c + '.' + bt.dataset.v;
    if(bt.dataset.sceneBeat){
      const parsed=parseSceneBeat(bt.dataset.sceneBeat);
      const refs=parsed.invalid.length?[]:parsed.results.map(r=>r.b+'.'+r.c+'.'+r.v1+(r.v2>r.v1?'-'+r.v2:''));
      const button=deskBtn(refs.length?refs.join(';'):ref,bt.dataset.sceneBeat);
      button.dataset.sceneDesk='';
      bt.insertAdjacentElement('afterend',button);
      return;
    }
    const card=deskCard(bt);
    if(card&&card.querySelector(DESK_ANY))return;
    if(proseHost(bt)){headerDesk(bt,deskBtn(ref,bt.textContent.trim()));return;}
    bt.insertAdjacentElement('afterend', deskBtn(ref, bt.textContent.trim()));
  });
  scope.querySelectorAll('.scard .sbody').forEach(sb => {
    const sh = sb.closest('.scard'); const key = document.getElementById('sheet') && document.getElementById('sheet').dataset.key;
    if (!key || sb.querySelector('[data-dkadd]') || sb.querySelector('[data-ps-desk]')) return;
    const ps = sb.querySelector('.pstabs'); if (!ps) return;
    const tabs = sb.querySelector('.pstabs');
    tabs.insertAdjacentElement('afterend', deskBtn(key, ''));
  });
}
async function deskAdd(ref, btn){
  const [b, c, v] = ref.split('.'); await books();
  const text = await refText(ref);
  const key = b + '.' + c + '.' + v; const had = hasDeskItem('verse', 'v:' + key);
  if (!had) addToDesk({ kind: 'verse', ref: key, label: refLabel(key), text });
  if (btn) btn.classList.add('on');
  toastFn(had ? 'Already in Study Desk' : 'Added to Study Desk');
}


/* ---------- share links: https://qsentyou.github.io/v/<code>; legacy /living-word/v/?r=<ids>[&f=<feelingId>] remain readable ---------- */
const SHARE_BASE = 'https://qsentyou.github.io/living-word/v/';
const linkId = ref => { const [b, c, v, v2] = ref.split('.'); return b + '.' + c + '.' + v + (v2 ? '-' + v2 : ''); };
function shareLink(refs, fid, bg){
  try { return window.LWShortLink.shortUrl({ refs: refs.map(linkId), feeling: fid || '', bg: bg || '' }); }
  catch (e) { return SHARE_BASE + '?r=' + refs.map(linkId).join(',') + (fid ? '&f=' + encodeURIComponent(fid) : '') + (bg ? '&bg=' + encodeURIComponent(bg) : ''); }
}
const ALIAS = { GEN:'Gen', EXO:'Exod', LEV:'Lev', NUM:'Num', DEU:'Deut', JOS:'Josh', JDG:'Judg', RUT:'Ruth', '1SA':'1Sam', '2SA':'2Sam', '1KI':'1Kgs', '2KI':'2Kgs', '1CH':'1Chr', '2CH':'2Chr', EZR:'Ezra', NEH:'Neh', EST:'Esth', JOB:'Job', PSA:'Ps', PRO:'Prov', ECC:'Eccl', SNG:'Song', ISA:'Isa', JER:'Jer', LAM:'Lam', EZK:'Ezek', DAN:'Dan', HOS:'Hos', JOL:'Joel', AMO:'Amos', OBA:'Obad', JON:'Jonah', MIC:'Mic', NAM:'Nah', HAB:'Hab', ZEP:'Zeph', HAG:'Hag', ZEC:'Zech', MAL:'Mal', MAT:'Matt', MRK:'Mark', LUK:'Luke', JHN:'John', ACT:'Acts', ROM:'Rom', '1CO':'1Cor', '2CO':'2Cor', GAL:'Gal', EPH:'Eph', PHP:'Phil', COL:'Col', '1TH':'1Thess', '2TH':'2Thess', '1TI':'1Tim', '2TI':'2Tim', TIT:'Titus', PHM:'Phlm', HEB:'Heb', JAS:'Jas', '1PE':'1Pet', '2PE':'2Pet', '1JN':'1John', '2JN':'2John', '3JN':'3John', JUD:'Jude', REV:'Rev' };
async function parseIds(r){
  await books(); const ok = [], bad = [];
  const parts = String(r || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 12);
  for (const p of parts) {
    const m = /^([1-3]?[A-Za-z]+)\.(\d{1,3})\.(\d{1,3})(?:-(\d{1,3}))?$/.exec(p);
    if (!m) { bad.push(p); continue; }
    let b = m[1]; if (!BOOKS[b]) { const k = Object.keys(BOOKS).find(x => x.toLowerCase() === b.toLowerCase()); b = k || ALIAS[b.toUpperCase()] || b; }
    if (!BOOKS[b]) { bad.push(p); continue; }
    const ref = b + '.' + (+m[2]) + '.' + (+m[3]) + (m[4] && +m[4] > +m[3] ? '.' + (+m[4]) : '');
    const t = await refText(ref); if (!t) { bad.push(p); continue; }
    ok.push({ ref, label: refLabel(ref), text: t });
  }
  return { ok, bad };
}
const V = { open: false, retY: 0, refs: [] };
async function openShared(r, fid, bg){
  const e = el();
  if (!V.open && !F.open) V.retY = scrollY;
  if (!V.open) history.pushState(Object.assign({}, history.state || {}, { lw: 'app', panel: 1, shared: 1 }), '');
  V.open = true;
  const { ok, bad } = await parseIds(r);
  let fl = null; if (fid) { try { const D = await feelings(); fl = D.feelings.find(f => f.id === fid) || null; } catch (x) {} }
  const first = ok[0];
  e.hidden = false; document.body.classList.add('feelon'); e.scrollTop = 0;
  e.innerHTML = '<div class="feelwrap feelshared"><div class="feelhd"><span class="feelback" aria-hidden="true"></span><h2>Shared with you</h2><button type="button" class="feelx" data-sharedclose aria-label="Close">' + X_SVG + '</button></div>'
    + '<div class="feelbody"><section class="feelcard sharedcard">' + (fl ? '<p class="eyebrow">' + esc(fl.label) + '</p>' : '')
    + (ok.length ? ok.map(v => '<div class="feelv sharedv"><div class="feelvt"><b>' + esc(v.label) + ' <small>KJV</small></b><span>' + esc(v.text) + '</span></div></div>').join('')
      : '<p class="sharedmiss">This shared link does not point to a verse we can show.</p>')
    + (bad.length && ok.length ? '<p class="dim tiny">Some parts of this link could not be read.</p>' : '')
    + '<div class="feelexp">' + (first ? '<a class="btn gold" data-sharedread href="#/read/' + first.ref.split('.').slice(0, 3).join('/') + '">Open in Reader</a><button type="button" class="btn" data-shareddesk data-desk-tr="KJV" data-desk-ref="' + esc(ok.map(v => v.ref.split('.').slice(0, 3).join('.')).join(';')) + '">+ Study Desk</button>' : '<a class="btn gold" data-sharedread href="#/">Go to Living Word</a>') + '</div></section></div></div>';
  const api = window.LWShortLink;
  if (bg && api && api.BACKGROUNDS.includes(bg)) {
    const card = e.querySelector('.sharedcard');
    card.dataset.sharedBg = bg;
    const themes = { classic: ['#0a0c12', '#24283a'], 'grace-rose': ['#160d14', '#211d13'], 'radiant-crimson': ['#0a0a0c', '#3c2f11'], campfire: ['#120d09', '#4e3d16'], stable: ['#140e0a', '#2a1c10'], heavens: ['#090d18', '#141c33'], 'still-waters': ['#0b1411', '#14241d'] };
    if (themes[bg]) card.style.background = 'linear-gradient(135deg,' + themes[bg][0] + ',' + themes[bg][1] + ')';
    else {
      const mood = bg.replace(/-\d+$/, '');
      card.style.background = 'linear-gradient(rgba(10,12,18,.72),rgba(10,12,18,.72)),url("art/share-bg/' + mood + '/' + bg + '.jpg") center/cover no-repeat #0a0c12';
    }
    card.style.color = '#fff8e8';
    card.style.padding = '16px';
    card.style.borderRadius = '12px';
    card.querySelectorAll('.feelvt b').forEach(x => x.style.color = '#f0d399');
    card.querySelectorAll('.feelvt small').forEach(x => x.style.color = '#e5dfd2');
    card.querySelectorAll('.eyebrow').forEach(x => x.style.color = '#f0d399');
    card.querySelectorAll('.dim').forEach(x => x.style.color = '#e5dfd2');
  }
  V.refs = ok.map(v => v.ref);
  getAppVisit();
}
function closeShared(){ const e = el(); V.open = false; if (F.open) { F.step = 'find'; renderFind(); return; } e.hidden = true; e.innerHTML = ''; document.body.classList.remove('feelon'); scrollTo(0, V.retY); }
function sharedFromHash(){
  if (window.LWShortLink) window.LWShortLink.normalizeLocation();
  const h = location.hash || '';
  const m = /^#\/v\/([^?]*)(?:\?(.*))?$/.exec(h);
  if (m) {
    const q = new URLSearchParams(m[2] || ''); let r = m[1] || ''; try { r = decodeURIComponent(r); } catch (x) {}
    let f = q.get('f') || '';
    const rf = /^(.*?)&f=([^&]*)$/.exec(r); if (rf) { r = rf[1]; f = f || rf[2]; }
    return { r, f, bg: q.get('bg') || '' };
  }
  return null;
}
let lastShared = '';
function checkShared(){ const x = sharedFromHash(); if (!x) { lastShared = ''; return; } const k = x.r + '|' + x.f + '|' + (x.bg || ''); if (k === lastShared && V.open) return; lastShared = k; openShared(x.r, x.f, x.bg); }

/* ---------- GET-THE-APP prompt (flags in store.js, both OFF by default) ---------- */
let STORE = { android: { enabled: false, url: '' }, ios: { enabled: false, url: '' } };
async function loadStore(){ try { const m = await import('./store.js?v=0.1.140-1bd7c1c8'); if (m.STORE) STORE = Object.assign(STORE, m.STORE); } catch (e) {} if (window.LW_STORE_TEST) STORE = window.LW_STORE_TEST; }
function platform(){ const ua = navigator.userAgent || ''; if (/android/i.test(ua)) return 'android'; if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'; return ''; }
function inApp(){ try { if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) return true; } catch (e) {} return !!(window.LW_APP || window.LWNative || window.AndroidBridge || /LivingWordApp/i.test(navigator.userAgent || '')); }
const GA_WEEK = 7 * 864e5;
let GA_T0 = 0, gaTimer = 0, gaScreens = 0, gaFromLink = false;
function gaState(){ const s = J('lw.getApp', {}); return { visits: s.visits || 0, lastShown: s.lastShown || 0 }; }
function getAppVisit(){
  if (gaFromLink) return; gaFromLink = true; GA_T0 = Date.now();
  const s = gaState(); s.visits++; LS.set('lw.getApp', JSON.stringify(s));
  gaScreens = 0;
  addEventListener('hashchange', () => { if (!/^#\/v\//.test(location.hash)) { gaScreens++; maybeGetApp(); } });
  clearTimeout(gaTimer); gaTimer = setTimeout(maybeGetApp, 180000);
  maybeGetApp();
}
async function maybeGetApp(){
  if (!gaFromLink || document.getElementById('lwgetapp')) return;
  await loadStore();
  const p = platform(); const cfg = p && STORE[p];
  if (!cfg || !cfg.enabled || !cfg.url || inApp()) return;
  const s = gaState();
  if (s.lastShown && Date.now() - s.lastShown < GA_WEEK) return;
  if (!(s.visits >= 2 || gaScreens >= 2 || (GA_T0 && Date.now() - maybeGetApp.t0 >= 180000))) return;
  s.lastShown = Date.now(); LS.set('lw.getApp', JSON.stringify(s));
  const d = document.createElement('div'); d.id = 'lwgetapp'; d.setAttribute('role', 'complementary'); d.setAttribute('aria-label', 'Get the Living Word app');
  d.innerHTML = '<div class="gacopy"><b>Get the Living Word app</b><span>' + (p === 'android' ? 'Free on Google Play' : 'On the App Store') + '</span></div><a class="btn gold" href="' + esc(cfg.url) + '" target="_blank" rel="noopener">Get the app</a><button type="button" class="feelx" data-gaclose aria-label="Dismiss">' + X_SVG + '</button>';
  document.body.appendChild(d);
}
document.addEventListener('click', ev => { const x = ev.target.closest && ev.target.closest('[data-gaclose]'); if (x) { const d = document.getElementById('lwgetapp'); if (d) d.remove(); } }, true);

/* ---------- events ---------- */
document.addEventListener('click', async ev => {
  const b = ev.target.closest && ev.target.closest('[data-lt-share]');
  if (!b) return;
  const card = b.closest('.dk2-scard');
  if (card && card.dataset.sid && window.lwOpenStudyExport) { ev.preventDefault(); ev.stopPropagation(); window.lwOpenStudyExport(card.dataset.sid); return; }
  ev.preventDefault(); ev.stopPropagation();
  try {
    const source = JSON.parse(b.dataset.ltShare || '[]');
    if (!source.length) {
      // A study without Scripture can still share a verse chosen in the composer.
      const finder = document.createElement('button');
      finder.hidden = true;
      finder.dataset.feelopen = '';
      document.body.appendChild(finder);
      finder.click();
      finder.remove();
      return;
    }
    const refs = [];
    for (const raw of source) {
      const m = /^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?(?:-(?:(\d+)\.)?(\d+))?$/.exec(String(raw));
      if (!m) continue;
      const book = m[1], c = +m[2];
      const start = +(m[3] || 1);
      const endChapter = m[4] ? +m[4] : c;
      const data = await kjv(book);
      for (let ch = c; ch <= endChapter && refs.length < 3; ch++) {
        const verses = data.ch[ch - 1] || [];
        if (!verses.length) continue;
        const a = ch === c ? start : 1;
        let z = verses.length;
        if (ch === endChapter) {
          if (m[5]) z = +m[5];
          else if (m[3]) z = start;
        }
        refs.push(book + '.' + ch + '.' + a + (z > a ? '.' + z : ''));
      }
      if (refs.length >= 3) break;
    }
    if (!refs.length) { toastFn('That verse could not be loaded'); return; }
    await openVerseShare(refs);
  } catch (e) {
    console.error(e); toastFn('That verse could not be loaded');
  }
});

document.addEventListener('click', async ev => {
  const t = ev.target;
  if (V.open && t.closest('[data-sharedclose]')) { ev.preventDefault(); history.back(); return; }
  if (V.open && t.closest('[data-sharedread]')) { closeShared(); return; }
  if (V.open && t.closest('[data-shareddesk]')) { ev.preventDefault(); (async () => { let added = 0; for (const r of V.refs || []) { const k = r.split('.').slice(0, 3).join('.'); if (!hasDeskItem('verse', 'v:' + k)) { const [b, c, v] = k.split('.'); addToDesk({ kind: 'verse', ref: k, label: refLabel(k), text: await refText(k) }); added++; } } toastFn(added ? 'Added to Study Desk' : 'Already in Study Desk'); })(); return; }
  const vsb = t.closest('[data-vshare]'); if (vsb) { ev.preventDefault(); ev.stopPropagation(); openVerseShare(vsb.dataset.vshare); return; }
  const op = t.closest('[data-feelopen]'); if (op) { ev.preventDefault(); openFinder(); return; }
  const dk = t.closest('[data-dkadd]'); if (dk) { ev.preventDefault(); ev.stopPropagation(); deskAdd(dk.dataset.dkadd, dk); return; }
  if (!F.open || !t.closest('#lwfeel')) return;
  if (pendingShare && t.closest('[data-feelsize],[data-feelanim],[data-feelmute],[data-feelbg],[data-feelshuffle],[data-vsmood],[data-vsrm],[data-feelpick]')) clearPendingShare();
  if (F.direct && F.step === 'share') {
    const md = t.closest('[data-vsmood]'); if (md) { if (md.dataset.vsmood !== F.mood) await refreshVerseShare(md.dataset.vsmood, false); return; }
    if (t.closest('[data-vsadd]')) { F.adding = true; renderVerseShareUI(); return; }
    const rm = t.closest('[data-vsrm]'); if (rm) { F.vv.splice(+rm.dataset.vsrm, 1); await refreshVerseShare(F.mood, true); return; }
    if (t.closest('.vsaddf button')) return;
  }
  const feelRead = t.closest('[data-ach-feel-read]');
  if (feelRead) {
    ev.preventDefault();
    const href = feelRead.getAttribute('href');
    window.lw?.ach?.emit('feeling:passage-opened', { id: feelRead.dataset.achFeelRead, ref: href });
    if (history.state && history.state.feel) {
      addEventListener('popstate', () => setTimeout(() => { if (location.hash !== href) location.hash = href; }, 0), { once: true });
      closeAll();
      history.back();
    } else {
      closeAll();
      location.hash = href;
    }
    return;
  }
  if (t.closest('[data-feelclose]') || t.closest('[data-feelback]')) { backOne(); return; }
  const sub = t.closest('.feelform button'); if (sub) return;
  const chip = t.closest('[data-feelid]'); if (chip) { const i = el().querySelector('#feelq'); if (i) i.value = ''; F.q = ''; await showFeeling(chip.dataset.feelid); return; }
  const tab = t.closest('[data-feeltab]'); if (tab) { F.active = tab.dataset.feeltab; F.sel = []; await paintResults(); return; }
  const pk = t.closest('[data-feelpick]'); if (pk) { const r = pk.dataset.feelpick; if (F.sel.includes(r)) F.sel = F.sel.filter(x => x !== r); else { if (F.sel.length >= 3) { toastFn('You can choose up to 3 verses'); return; } F.sel.push(r); } await paintResults(); return; }
  if (t.closest('[data-feelmake]')) { openShare(); return; }
  const sz = t.closest('[data-feelsize]'); if (sz) { F.size = sz.dataset.feelsize; F.S.H = F.size === 'story' ? 1920 : 1350; el().querySelectorAll('[data-feelsize]').forEach(b => b.classList.toggle('on', b === sz)); startPreview(false); return; }
  const lt = t.closest('[data-feellink]'); if (lt) { const on = !includeLink(); LS.set('lw.shareIncludeLink', on ? '1' : '0'); lt.setAttribute('aria-pressed', String(on)); lt.textContent = on ? 'Include link: on' : 'Include link: off'; return; }
  if (t.closest('[data-feelanim]')) { F.anim = !F.anim; LS.set('lw.shareAnim', F.anim ? '1' : '0'); const b = t.closest('[data-feelanim]'); b.classList.toggle('on', F.anim); b.setAttribute('aria-pressed', F.anim); syncAnimUI(); startPreview(false); return; }
  if (t.closest('[data-feelmute]')) { const m = !muted(); LS.set('lw.shareMute', m ? '1' : '0'); const b = t.closest('[data-feelmute]'); b.classList.toggle('on', !m); b.textContent = m ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !m); return; }
  if (t.closest('[data-feelreplay]')) { startPreview(true); return; }
  const fxb = t.closest('[data-feelfx]'); if (fxb) { F.S.fx = fxb.dataset.feelfx; LS.set('lw.shareFx', F.S.fx); el().querySelectorAll('[data-feelfx]').forEach(b => { b.classList.toggle('on', b === fxb); b.setAttribute('aria-pressed', String(b === fxb)); }); startPreview(false); return; }
  const bg = t.closest('[data-feelbg]'); if (bg) { setBg(+bg.dataset.feelbg); return; }
  if (t.closest('[data-feelshuffle]')) { if (F.bgs.length > 1) { let i = F.bgIdx; while (i === F.bgIdx) i = Math.floor(Math.random() * F.bgs.length); setBg(i); } return; }
  if (t.closest('[data-feelsharenow]')) { shareNow(); return; }
  const ex = t.closest('[data-feelexport]'); if (ex) { doExport(ex.dataset.feelexport, false); return; }
  const sh = t.closest('[data-feelshare]'); if (sh) { doExport(F.anim ? 'video' : 'png', true); return; }
}, true);
document.addEventListener('submit', ev => { if (ev.target.closest('.vsaddf')) { ev.preventDefault(); addVerseFromInput(); return; } const f = ev.target.closest('.feelform'); if (!f || f.classList.contains('phsearch')) return; const fi = f.querySelector('#feelq'); if (!fi) return; ev.preventDefault(); const q = fi.value.trim(); if (q) runFind(q); }, true);
document.addEventListener('input', ev => {
  const t = ev.target; if (!F.S || !F.open) return;
  if (t.id === 'feelto') F.S.to = t.value.trim(); else if (t.id === 'feelfrom') { F.S.from = t.value.trim(); rememberSignature(); } else return;
  clearPendingShare();
  if (!F.anim) startPreview(false);
});
document.addEventListener('keydown', ev => { if (F.open && ev.key === 'Escape') { ev.preventDefault(); backOne(); } });
addEventListener('popstate', ev => {
  if (V.open && !(ev.state && ev.state.shared)) { closeShared(); if (!F.open) return; }
  if (!F.open) return;
  const f = ev.state && ev.state.feel;
  if (f === 3) return;
  if (f === 2) return;
  if (f === 1) { if (F.step === 'share') { F.step = 'find'; stopPreview(); renderFind(); } return; }
  if (F.step === 'share') { /* closed from share in one go only if history jumped */ }
  closeAll(true);
}, true);

async function openFeelingFromSearch(id, share){
  if (F.open) return;
  const D = await feelings(); const f = D.feelings.find(x => x.id === id); if (!f) return;
  await books();
  F.open = true; F.step = 'find'; F.retY = scrollY; F.retFocus = document.activeElement;
  history.pushState(Object.assign({}, history.state || {}, { lw: 'app', panel: 1, feel: 1 }), '');
  const e = el(); e.hidden = false; document.body.classList.add('feelon');
  F.q = ''; F.active = id; F.ranked = []; F.sel = [];
  e.innerHTML = '<div class="feelwrap"><div class="feelhd"><button type="button" class="feelback" data-feelback aria-label="Back">\u2039</button><h2>' + esc(f.label) + '</h2><button type="button" class="feelx" data-feelclose aria-label="Close">' + X_SVG + '</button></div>'
    + '<div class="feelbody"><p class="dim feelinfo"></p><div class="feelres"></div></div>'
    + '<div class="feelbar" hidden><span class="feelcnt"></span><button type="button" class="btn gold feelmake" data-feelmake>Make share image</button></div></div>';
  await paintResults();
  if (share) { const vs = await versesFor(f); if (vs.length) { F.sel = [vs[0].ref]; await openShare(); } }
}

export function initFeelings(opts){
  if (opts && opts.toast) toastFn = opts.toast;
  books().catch(() => {});
  addEventListener('hashchange', () => setTimeout(checkShared, 0));
  setTimeout(checkShared, 0);
  const mo = new MutationObserver(() => { placeEntries(); decorateDesk(document); decorateShare(document); });
  mo.observe(document.body, { childList: true, subtree: true });
  placeEntries(); decorateDesk(document); decorateShare(document);
  window.LW_FEEL = { openVerseShare, suggestMood, list: async () => (await feelings()).feelings, openFeeling: openFeelingFromSearch, shareLink, openShared, rank: async q => rank(q, await feelings()), renderFrame, state: F, REVEALS, registerReveal, exportPng, exportGif, exportVideo };
  window.lw = window.lw || {};
  window.lw.shareReveal = { register: registerReveal, list: () => Object.keys(REVEALS), get: revealId, set: id => { if (REVEALS[id]) LS.set('lw.shareReveal', id); } };
  window.lw.fxEngine = { drawLoopFx, MOOD_FX, LOOP_S: FX_LOOP_S };
  window.lw.playShareTone = async mood => { if (muted()) return; const ac = actx(); if (ac) await toneNode(ac, mood || 'peace', ac.destination); };
}

/* QF-103: tiny haptic on premium verse-sheet buttons */
document.addEventListener('pointerdown', ev => { const b = ev.target.closest && ev.target.closest('.pssheet .psact,.pssheet .psok,.pssheet .sw,.vshare'); if (b && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} } }, true);
