/* Living Word: one component for every sheet, modal and action sheet. */
(function () {
  const WRAPPERS = {
    sheet: ':scope > .scard',
    modal: ':scope > .card',
    vprev: ':scope > .vpc',
    thpop: ':scope > .thpop-card',
    tsheet: ':scope > .tcard',
    'ach-modal': ':scope > :not(.scrim):not([class*="scrim"])',
    bugpanel: ':scope > .bugcard',
    'lw-sd-sheet': ':scope > .lw-sd-panel'
  };
  const WRAPPER_CLASSES = [
    ['.p-pop', ':scope > .ppc'],
    ['.dk2-modal-bg', ':scope > .dk2-modal'],
    ['.ach-modal', ':scope > :not(.scrim):not([class*="scrim"])'],
    ['.tagcard', ':scope > .tcard'],
    ['.lw-shared-modal', ':scope > .lw-shared-panel']
  ];
  const DIRECT = '#sheet > .scard,#modal > .card,#vprev > .vpc,.p-pop > .ppc,.thpop-card,.thsheet .thcard,#tsheet .tcard,.dk2-modal,.dk2-menu,.lw-sd-panel,#bugpanel .bugcard,#ach-modal > :not(.scrim):not([class*="scrim"]),.tagcard > .tcard,#lwfeel,.ftpeek,.spsheet,.pssheet,.rtsheet,dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"],[role="menu"]';
  const ALL = DIRECT + ',#sheet,#modal,#vprev,#thpop,#tsheet,#ach-modal,#bugpanel,#lw-sd-sheet,.p-pop,.dk2-modal-bg,.ach-modal,.tagcard,.lw-shared-modal';

  function target(e) {
    if (!(e instanceof HTMLElement)) return null;
    let sel = WRAPPERS[e.id];
    if (!sel) for (const [w, s] of WRAPPER_CLASSES) if (e.matches(w)) { sel = s; break; }
    if (sel) {
      const children = [...e.querySelectorAll(sel)].filter(c => !c.matches('.scrim,.x,.xclose,button'));
      return children.length ? children : null;
    }
    if (!e.matches(DIRECT)) return null;
    // Inline verse-sheet content inherits the surface of its enclosing sheet.
    if (e.matches('.pssheet,.rtsheet') && e.closest('#sheet .scard,#modal .card,.dk2-modal')) return null;
    if (e.id === 'lwfeel' || e.matches('.dk2-modal,#sheet .scard,#modal .card')) return [e];
    // A dialog wrapper that fills the screen contains the actual panel.
    const inner = [...e.children].find(c => c.matches('.card,.scard,.modal,.lw-sd-panel,.lw-shared-panel,.dk2-modal,.bugcard,[role="dialog"]'));
    if (inner) {
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      if ((c.position === 'fixed' || c.position === 'absolute') && (r.width >= innerWidth * .92 && r.height >= innerHeight * .92)) return [inner];
    }
    return [e];
  }

  function mount(e) {
    const targets = target(e);
    if (targets) for (const t of targets) {
      if (!t.hasAttribute('data-lw-shared-overlay')) t.setAttribute('data-lw-shared-overlay', '');
      if (!t.hasAttribute('data-lw-overlay')) {
        const c = getComputedStyle(t);
        t.setAttribute('data-lw-overlay', c.position === 'static' ? 'static' : '');
      }
    }
    return e;
  }
  function scan(root) {
    if (!(root instanceof HTMLElement)) return;
    if (root.matches(ALL)) mount(root);
    for (const e of root.querySelectorAll(ALL)) mount(e);
    // Newly inserted content inside an existing wrapper.
    const p = root.parentElement;
    if (p && p !== document.body && p.matches(ALL)) mount(p);
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function open(title, body, actions = []) {
    document.querySelectorAll('.lw-shared-modal').forEach(e => e.remove());
    const previous = document.activeElement;
    const bg = document.createElement('div');
    bg.className = 'lw-shared-modal';
    bg.innerHTML = '<div class="lw-shared-panel" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">'
      + '<div class="lw-shared-head"><h2>' + esc(title) + '</h2><button type="button" class="lw-shared-close" data-lw-shared-close aria-label="Close">✕</button></div>'
      + '<div class="lw-shared-body">' + body + '</div><div class="lw-shared-actions"></div></div>';
    const close = () => {
      bg.remove();
      document.removeEventListener('keydown', key, true);
      if (previous && previous.isConnected) previous.focus({preventScroll:true});
    };
    const key = e => { if (e.key === 'Escape' && bg.isConnected) { e.preventDefault(); e.stopPropagation(); close(); } };
    actions.forEach(a => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dk2-btn' + (a.danger ? ' danger' : a.primary ? ' gold' : '');
      b.textContent = a.label;
      if (a.id) b.setAttribute('data-lw-shared-action', a.id);
      b.addEventListener('click', () => { if (a.run && a.run(bg) === false) return; close(); });
      bg.querySelector('.lw-shared-actions').appendChild(b);
    });
    bg.addEventListener('click', e => {
      if (e.target === bg || e.target.closest('[data-lw-shared-close]')) close();
    });
    document.addEventListener('keydown', key, true);
    mount(bg);
    document.body.appendChild(bg);
    bg.querySelector('[data-lw-shared-close]').focus({preventScroll:true});
    return bg;
  }

  window.LWOverlay = {mount, scan, open, esc};
  const start = () => {
    scan(document.body);
    new MutationObserver(records => {
      for (const r of records) {
        if (r.type === 'attributes') scan(r.target);
        else for (const n of r.addedNodes) if (n.nodeType === 1) scan(n);
      }
    }).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['role','aria-modal','open']});
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.addEventListener('hashchange', () => document.querySelectorAll('.lw-shared-modal').forEach(e => e.remove()));
})();
