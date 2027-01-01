/* Creation page-turn picker + unlocks (QF-115). Effects render via Bezalel's pluggable pageturn-fx.js (window.lw.pageTurnFx), Ember stays in achievements.js. */
const ALL_UNLOCKED = true; /* testing flag until Fred says */
const KEY = 'lw.pageTurnFx';
const V = new URL(import.meta.url).search;
let FXU = null;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
async function loadFx() { if (!FXU) FXU = await fetch('data/reading-kit/fx-unlocks.json' + V).then(r => r.json()).catch(() => ({ effects: [] })); return FXU; }
function chaptersRead() {
  const set = new Set();
  try { const st = JSON.parse(localStorage.getItem('lw.ach.v1') || '{}'); (st.chapters || []).forEach(c => set.add(c)); } catch (e) {}
  try { const last = localStorage.getItem('lw.last'); if (last) { const [b, c] = last.split('/'); if (b && c) set.add(b + '.' + (+c)); } } catch (e) {}
  return set;
}
function unlocked(eff) {
  if (ALL_UNLOCKED || eff.defaultUnlocked) return true;
  const need = (eff.unlock && eff.unlock.chapters) || [];
  const have = chaptersRead();
  return need.length > 0 && need.every(c => have.has(c));
}
const fxId = s => s === 'turn-snow-ice' ? 'snow' : String(s).replace(/^turn-/, '');
function selected() { try { return localStorage.getItem(KEY) || 'ember'; } catch (e) { return 'ember'; } }
function applySelection() {
  const api = window.lw && window.lw.pageTurnFx;
  const sel = selected();
  if (!api) return;
  /* plain = no decorative creation effect; Ember keeps its own always-on rule */
  api.setSelected(sel === 'plain' ? 'off' : sel === 'ember' ? 'ember' : fxId(sel));
  api.install();
  /* unlock gating: a locked selection falls back to Ember */
  loadFx().then(d => {
    const e = (d.effects || []).find(x => fxId(x.id) === sel);
    if (e && !unlocked(e)) { try { localStorage.setItem(KEY, 'ember'); } catch (x) {} api.setSelected('ember'); }
  });
}
async function renderPicker() {
  const rw = document.querySelector('#ach-rewards');
  if (!rw || rw.querySelector('.pt-sec')) return;
  const d = await loadFx();
  if (!rw.isConnected || rw.querySelector('.pt-sec')) return;
  const saved = selected();
  const sel = saved === 'off' ? 'plain' : saved;
  const tiles = [{ id: 'ember', title: 'Ember', small: 'Always on' }].concat((d.effects || []).map(e => ({ id: fxId(e.id), title: e.title, small: unlocked(e) ? (e.verse || '') : e.desc, locked: !unlocked(e) })));
  tiles.push({ id: 'plain', title: 'Plain', small: 'No creation effect; Ember still plays' });
  const sec = document.createElement('div');
  sec.className = 'pt-sec';
  sec.innerHTML = '<div class="ach-rw-grp">Page-Turn Effects</div><p class="ach-rw-intro">Creation page-turn effects play along the edges of the reader when you turn to another chapter.</p>'
    + '<div class="pt-grid" role="radiogroup" aria-label="Page-turn effect">' + tiles.map(t => '<button type="button" class="pt-tile" role="radio" data-pt="' + esc(t.id) + '" aria-checked="' + (sel === t.id) + '"' + (t.locked ? ' disabled' : '') + '><b>' + esc(t.title) + '</b><small>' + esc(t.small || '') + '</small></button>').join('') + '</div>';
  rw.appendChild(sec);
}
/* BER-R1-005: replace the dead flame toggle with an "Always on" label */
function alwaysOnLabels() {
  const flameOn = !!(window.lw && window.lw.fx && window.lw.fx.emberAlwaysOn);
  if (!flameOn) return;
  document.querySelectorAll('[data-ach-rw="ambience-flame"], [data-ach-use="ambience-flame"]').forEach(b => {
    const s = document.createElement('span'); s.className = 'ach-rw-always'; s.textContent = 'Always on'; b.replaceWith(s);
  });
}
function tagAmbience() {
  const cv = document.getElementById('ach-ambience');
  if (cv && !cv.dataset.amb) cv.dataset.amb = '1';
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-pt]');
  if (!t || t.disabled) return;
  try { localStorage.setItem(KEY, t.dataset.pt); } catch (x) {}
  t.parentElement.querySelectorAll('[data-pt]').forEach(b => b.setAttribute('aria-checked', String(b === t)));
  applySelection();
  const api = window.lw && window.lw.pageTurnFx;
  if (api && t.dataset.pt !== 'ember' && api.ids.includes(t.dataset.pt)) api.play(t.dataset.pt);
});
let q = 0;
function tick() { clearTimeout(q); q = setTimeout(() => { renderPicker(); alwaysOnLabels(); applySelection(); }, 80); }
new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true });
addEventListener('hashchange', tick);
addEventListener('load', tick);
tick();
