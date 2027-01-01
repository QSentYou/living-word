/* 0.1.139 Study progressive disclosure + Study background. */
const GROUPS = ['Build', 'Present', 'Share', 'Manage'];

function studyRoute(){
  const h = (location.hash || '').split('?')[0];
  return /^#\/(study|desk|study-desk|hub-study)/.test(h);
}

function ensureBg(){
  if (!document.body) return;
  let box = document.getElementById('lwstudybg');
  if (!box) {
    box = document.createElement('div');
    box.id = 'lwstudybg';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="lw-study-port"></div>';
  }
  const cf = document.getElementById('cfbg');
  if (cf && cf.parentElement === document.body) {
    if (box.parentElement !== document.body || !(box.compareDocumentPosition(cf) & Node.DOCUMENT_POSITION_FOLLOWING)) cf.before(box);
  } else if (box.parentElement !== document.body) document.body.insertBefore(box, document.body.firstChild);
}

function syncBg(){
  ensureBg();
  document.documentElement.classList.toggle('lw-study-bg', studyRoute());
}

function visible(el){
  if (!el || el.hidden || el.closest('[hidden]')) return false;
  const s = getComputedStyle(el);
  return s.display !== 'none' && s.visibility !== 'hidden';
}

function labelOf(el){
  return (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
}

function hide(el){ if (el && !el.classList.contains('lw-sd-hide')) el.classList.add('lw-sd-hide'); }

function moreButton(){
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'dk2-btn lw-sd-more';
  b.setAttribute('data-lw-sd-more', '');
  b.setAttribute('aria-haspopup', 'dialog');
  b.textContent = '⋯ More';
  return b;
}

function placeMore(host, before){
  if (!host || host.querySelector(':scope > [data-lw-sd-more]')) return;
  const b = moreButton();
  if (before && before.parentElement === host) host.insertBefore(b, before);
  else host.appendChild(b);
}

function collectEditor(editor){
  const items = [];
  const add = (el, group, label) => { if (el) items.push({ el, group, label: label || labelOf(el) }); };
  add(editor.querySelector('[data-dk-dup]'), 'Manage', 'Duplicate');
  add(editor.querySelector('a[href^="#/desk/slides/"]'), 'Present', 'Slides');
  add(editor.querySelector('[data-dk-cover]'), 'Build', 'Pick cover scene');
  add(editor.querySelector('[data-dk-settings]'), 'Manage', 'Settings');
  add(editor.querySelector('[data-dk-clear]'), 'Manage', 'Clear Study');
  editor.querySelectorAll('[data-lt-desk]').forEach(b => {
    const k = b.dataset.ltDesk;
    const g = k === 'reader' || k === 'clock' || k === 'ready' ? 'Present' : k === 'export' || k === 'handoff' ? 'Share' : k === 'duplicate' ? 'Manage' : 'Build';
    add(b, g);
  });
  editor.querySelectorAll('.dk2-add-tabs [data-lt-slot]').forEach(hide);
  editor.querySelectorAll('[data-add-tab="bulk"], [data-add-block]').forEach(b => add(b, 'Build'));
  editor.querySelectorAll('.dk2-add-tabs [data-lt-slot]').forEach(b => {
    if (editor.querySelector('#dk2-list > article[data-id]') && [...document.querySelectorAll('#dk2-list [data-lt-point-slot]')].length) hide(b);
    else add(b, 'Build');
  });
  return items;
}

function collectShelf(shelf){
  const items = [];
  const add = (el, group, label) => { if (el) items.push({ el, group, label: label || labelOf(el) }); };
  add(shelf.querySelector('[data-lt="shelf-sun"]'), 'Build', 'Sunday study');
  add(shelf.querySelector('[data-lt="shelf-wed"]'), 'Build', 'Wednesday study');
  add(shelf.querySelector('[data-lt="shelf-import"]'), 'Build', 'Import study');
  add(shelf.querySelector('[data-lt-pairs]'), 'Present');
  shelf.querySelectorAll('.dk2-scard').forEach(card => {
    const name = (card.querySelector('.dk2-scard-title') || {}).textContent || 'Study';
    const n = name.trim();
    add(card.querySelector('[data-lt-share]'), 'Share', 'Share · ' + n);
    add(card.querySelector('a[href^="#/desk/slides/"]'), 'Present', 'Slides · ' + n);
    add(card.querySelector('[data-dup]'), 'Manage', 'Duplicate · ' + n);
    add(card.querySelector('[data-lt-organize]'), 'Manage', 'Series and day · ' + n);
    add(card.querySelector('[data-del]'), 'Manage', 'Delete · ' + n);
  });
  return items;
}

function collectStudy(page){
  const items = [];
  page.querySelectorAll('[data-a="expnotes"]').forEach(b => items.push({ el: b, group: 'Share', label: labelOf(b) }));
  page.querySelectorAll('.sitem .srm-link').forEach(b => {
    const row = b.closest('.sitem');
    const name = row && row.querySelector('b') ? row.querySelector('b').textContent.trim() : 'item';
    items.push({ el: b, group: 'Manage', label: 'Remove · ' + name });
  });
  return items;
}

function collectSlides(root){
  const items = [];
  const speaker = root.querySelector('[data-slide-speaker]');
  if (speaker) items.push({ el: speaker, group: 'Present', label: 'Speaker view' });
  const full = root.querySelector('[data-slide-full]');
  if (full) items.push({ el: full, group: 'Present', label: 'Fullscreen' });
  return items;
}

const bags = new WeakMap();

function apply(){
  syncBg();
  const view = document.getElementById('view');
  if (!view) return;
  const editor = view.querySelector('.dk2-editor');
  const shelf = view.querySelector('.dk2-shelf');
  const study = view.querySelector('.mystudy-page');
  const slides = document.querySelector('.dk2-slides');

  if (editor) {
    const items = collectEditor(editor);
    items.forEach(it => hide(it.el));
    editor.querySelectorAll('.dk2-add-tabs').forEach(t => t.classList.add('lw-sd-tabs'));
    const top = editor.querySelector('.dk2-top-acts');
    if (top) placeMore(top, top.querySelector('[data-dk-export]'));
    bags.set(editor, items);
    const sid = editor.dataset.sid;
    let last = '';
    try {
      const raw = JSON.parse(localStorage.getItem('lw.desk') || localStorage.getItem('lw.desk2') || 'null');
    } catch (e) {}
    const cards = [...editor.querySelectorAll('#dk2-list > article[data-id]')];
    cards.forEach(c => c.removeAttribute('data-lw-current-sec'));
    const secs = cards.filter(c => c.querySelector('.lt-sec-slots, .dk2-sec-extra'));
    (secs[0] || null)?.setAttribute('data-lw-current-sec', '');
    editor.dataset.lwSd = 'editor';
  }
  if (shelf) {
    const items = collectShelf(shelf);
    items.forEach(it => hide(it.el));
    shelf.querySelectorAll('.dk2-scard-acts, .lt-actions').forEach(x => x.classList.add('lw-sd-hide'));
    const head = shelf.querySelector('.dk2-head-row');
    if (head) placeMore(head, head.querySelector('[data-dk-close]'));
    bags.set(shelf, items);
  }
  if (study) {
    const items = collectStudy(study);
    items.forEach(it => hide(it.el));
    const head = study.querySelector('.study-tabs');
    if (head && items.length && !study.querySelector('[data-lw-sd-more]')) head.insertAdjacentElement('afterend', moreButton());
    bags.set(study, items);
  }
  if (slides) {
    const items = collectSlides(slides);
    items.forEach(it => hide(it.el));
    const tools = slides.querySelector('.dk2-slide-tools');
    if (tools) placeMore(tools, null);
    bags.set(slides, items);
  }
}

function openSheet(source){
  closeSheet();
  const items = (bags.get(source) || []).filter(it => it.el && it.el.isConnected);
  const sheet = document.createElement('div');
  sheet.id = 'lw-sd-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'More study actions');
  let html = '<div class="lw-sd-panel"><div class="lw-sd-head"><h2>More</h2><button type="button" class="lw-sd-x" data-lw-sd-close aria-label="Close">✕</button></div>';
  for (const g of GROUPS) {
    const rows = items.filter(it => it.group === g);
    if (!rows.length) continue;
    html += '<h3>' + g + '</h3><div class="lw-sd-group">';
    rows.forEach((it, i) => {
      const idx = items.indexOf(it);
      html += '<button type="button" class="lw-sd-row" data-lw-sd-i="' + idx + '">' + it.label.replace(/</g, '') + '</button>';
    });
    html += '</div>';
  }
  html += '</div>';
  sheet.innerHTML = html;
  sheet._items = items;
  window.LWOverlay?.mount(sheet);
  document.body.appendChild(sheet);
  sheet.querySelector('[data-lw-sd-close]').focus();
}

function closeSheet(){ document.getElementById('lw-sd-sheet')?.remove(); }

document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null;
  const toggle = t && t.closest('[data-dk-details]');
  if (!toggle) return;
  e.preventDefault(); e.stopPropagation();
  const box = document.getElementById('dk2-details');
  if (!box) return;
  box.hidden = !box.hidden;
  toggle.setAttribute('aria-expanded', String(!box.hidden));
  const editor = toggle.closest('.dk2-editor');
  document.dispatchEvent(new CustomEvent('lw-study-details', { detail: { id: editor && editor.dataset.sid, open: !box.hidden } }));
}, true);
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null;
  if (!t) return;
  const more = t.closest('[data-lw-sd-more]');
  if (more) {
    e.preventDefault();
    const source = more.closest('.dk2-editor, .dk2-shelf, .mystudy-page, .dk2-slides');
    if (source) openSheet(source);
    return;
  }
  const sheet = t.closest('#lw-sd-sheet');
  if (!sheet) return;
  if (t === sheet || t.closest('[data-lw-sd-close]')) { closeSheet(); return; }
  const row = t.closest('[data-lw-sd-i]');
  if (row) {
    const it = sheet._items[+row.dataset.lwSdI];
    closeSheet();
    if (it && it.el) {
      if (it.el.matches('label')) { const inp = it.el.querySelector('input'); if (inp) inp.click(); }
      else it.el.click();
    }
  }
}, true);

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

let queued = false;
function schedule(){
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; apply(); });
}
new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener('hashchange', () => { closeSheet(); syncBg(); schedule(); });
for (const ev of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(ev, () => {
  document.documentElement.classList.toggle('lw-study-projecting', !!(document.fullscreenElement || document.webkitFullscreenElement));
  window.lwTranslucent?.apply?.(true);
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
else schedule();
