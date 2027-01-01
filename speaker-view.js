/* 0.1.140: private presenter window. Nothing here is rendered on the projected slide. */
export function createSpeakerView(opts) {
  let win = null, timer = 0;
  let minutes = Math.max(1, Number(opts.study().minutes) || 30);
  let elapsed = 0, started = 0, running = false;

  function close() {
    clearInterval(timer); timer = 0;
    try { if (win && !win.closed) win.close(); } catch (e) {}
    win = null;
  }
  function used() { return elapsed + (running ? Date.now() - started : 0); }
  function fmt(ms) {
    const total = Math.ceil(Math.abs(ms) / 1000);
    const h = Math.floor(total / 3600), m = Math.floor(total % 3600 / 60), s = total % 60;
    const tail = String(s).padStart(2, '0');
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + tail;
  }
  function collectNotes(s, sl) {
    if (!sl) return [];
    const items = s.items || [];
    const key = String(sl.key || '');
    const out = [];
    if (sl.type === 'cover') {
      for (const it of items) {
        if (it.kind === 'section') break;
        if (['teaching-note', 'note'].includes(it.kind) && it.text) out.push(it.text);
      }
      return out;
    }
    const i = items.findIndex(x => x.id === key);
    if (i < 0) return out;
    const it = items[i];
    if (it.kind === 'section') {
      if (it.note) out.push(it.note);
    } else {
      if (['teaching-note', 'note'].includes(it.kind) && it.text) out.push(it.text);
      if (it.note) out.push(it.note);
      for (let j = i + 1; j < items.length; j++) {
        const x = items[j];
        if (x.kind === 'xref' && x.parentId === it.id) continue;
        if (['teaching-note', 'note'].includes(x.kind)) {
          if (x.text) out.push(x.text);
          if (x.note) out.push(x.note);
        } else break;
      }
      const refs = [it.ref].filter(Boolean).map(String);
      for (const m of (Array.isArray(s.margins) ? s.margins : [])) {
        if (refs.some(r => r === m.ref || r.split('-')[0] === m.ref)) out.push(m.text);
      }
    }
    if (i > 0) {
      // Notes attached to the containing section are shown with its first item.
      if (items[i - 1].kind === 'section' && items[i - 1].note) out.unshift(items[i - 1].note);
    }
    // Show section-leading notes that have no projected slide of their own.
    if (sl.type !== 'section' && i > 0) {
      let j = i - 1;
      const before = [];
      while (j >= 0 && ['teaching-note', 'note'].includes(items[j].kind)) {
        if (items[j].text) before.unshift(items[j].text);
        if (items[j].note) before.push(items[j].note);
        j--;
      }
      if (j >= 0 && items[j].kind === 'section') out.unshift(...before);
    }
    return [...new Set(out.map(x => String(x || '').trim()).filter(Boolean))];
  }

  function sync() {
    if (!win) return;
    if (win.closed) { clearInterval(timer); timer = 0; win = null; return; }
    const doc = win.document;
    const { slides, idx, blank } = opts.state();
    let fx = doc.getElementById('lw-speaker-fx');
    if (!fx) {
      fx = doc.createElement('canvas');
      fx.id = 'lw-speaker-fx';
      fx.setAttribute('aria-hidden', 'true');
      fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
      doc.getElementById('lwstudybg')?.after(fx);
    }
    const source = [document.getElementById('lwfx'), document.getElementById('cfembers')].find(c => {
      if (!c || !c.width || !c.height) return false;
      const cs = getComputedStyle(c);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0;
    });
    if (fx.width !== win.innerWidth || fx.height !== win.innerHeight) {
      fx.width = win.innerWidth; fx.height = win.innerHeight;
    }
    const ctx = fx.getContext('2d');
    ctx.clearRect(0, 0, fx.width, fx.height);
    if (source) ctx.drawImage(source, 0, 0, fx.width, fx.height);
    const sl = slides[idx], next = slides[idx + 1];
    const set = (id, text) => { const el = doc.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
    set('sp-count', (idx + 1) + ' / ' + slides.length + (blank ? ' · Projection blanked' : ''));
    set('sp-current', sl ? [sl.ref, sl.body].filter(Boolean).join('\n\n') : '');
    set('sp-next', next ? [next.ref, next.body].filter(Boolean).join('\n\n') : 'End of slides');
    const notes = collectNotes(opts.study(), sl);
    set('sp-notes', notes.join('\n\n') || 'No notes for this slide.');
    const u = used(), remaining = minutes * 60000 - u;
    set('sp-time', remaining >= 0 ? fmt(remaining) : '+' + fmt(Math.floor(-remaining / 1000) * 1000));
    set('sp-status', remaining < 0 ? 'Over time' : running ? 'Time remaining' : u ? 'Paused' : 'Ready');
    set('sp-toggle', running ? 'Pause' : u ? 'Resume' : 'Start');
    doc.getElementById('sp-prev').disabled = idx === 0;
    doc.getElementById('sp-next-btn').disabled = idx >= slides.length - 1;
  }

  function open() {
    if (win && !win.closed) { win.focus(); sync(); return; }
    let w = null;
    try { w = window.open('', 'lw-speaker-view', 'popup,width=1000,height=740'); } catch (e) {}
    if (!w) { opts.toast('Allow pop-ups to open the speaker view.'); return; }
    const doc = w.document;
    doc.open();
    doc.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Speaker view</title></head><body></body></html>');
    doc.close();
    const style = doc.createElement('style');
    style.textContent = 'html,body{margin:0;background:#100e0b;color:#f4ead8;font-family:system-ui,sans-serif}body{padding:20px;box-sizing:border-box}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}h1{font-size:20px;margin:0}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d9b56a;margin:0 0 8px}.grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px;margin-top:16px}section{background:#211c15;border:1px solid #51432d;border-radius:12px;padding:16px}.stack{display:grid;gap:14px;align-content:start}#sp-time{font-size:56px;font-variant-numeric:tabular-nums;text-align:center;line-height:1.1}#sp-status{text-align:center;margin:6px 0 12px;color:#d8ccb6}.text{white-space:pre-wrap;line-height:1.45}#sp-notes{font-size:19px}#sp-current,#sp-next{max-height:20vh;overflow:auto}button,input{font:inherit;color:#f4ead8;background:#332a1e;border:1px solid #796343;border-radius:8px;min-height:44px;padding:6px 12px}button{cursor:pointer}button:disabled{opacity:.4}.acts{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}input{width:72px}#lw-speaker{max-width:1400px;margin:auto}@media(max-width:650px){.grid{grid-template-columns:1fr}}';
    doc.head.appendChild(style);
    doc.body.innerHTML = '<main id="lw-speaker"><header><h1>Speaker view</h1><span id="sp-count"></span><div class="acts"><button type="button" id="sp-prev">← Prev</button><button type="button" id="sp-next-btn">Next →</button><button type="button" id="sp-close" aria-label="Close speaker view">Close</button></div></header><div class="grid"><div class="stack"><section><h2>Notes</h2><div class="text" id="sp-notes"></div></section></div><div class="stack"><section><h2>Message clock</h2><div id="sp-time" role="timer"></div><div id="sp-status"></div><div class="acts"><button type="button" id="sp-toggle">Start</button><button type="button" id="sp-reset">Reset</button><label><input id="sp-min" type="number" min="1" max="600" aria-label="Message length in minutes"> min</label></div></section><section><h2>Current slide</h2><div class="text" id="sp-current"></div></section><section><h2>Next slide</h2><div class="text" id="sp-next"></div></section></div></div></main>';
    const bg = doc.createElement('div');
    bg.id = 'lwstudybg';
    bg.setAttribute('aria-hidden', 'true');
    const bgStyle = doc.createElement('style');
    const portrait = new URL('./art/study-bg-portrait.webp', import.meta.url);
    const landscape = new URL('./art/study-bg-landscape.webp', import.meta.url);
    portrait.search = landscape.search = new URL(import.meta.url).search;
    bgStyle.textContent = '#lwstudybg{position:fixed;inset:0;z-index:0;pointer-events:none;background:#100e0b url("' + portrait.href + '") center bottom/cover no-repeat}#lw-speaker{position:relative;z-index:1}#lw-speaker h1{display:inline-block;background:rgba(16,14,11,.85);padding:4px 10px;border-radius:6px}@media(min-aspect-ratio:1/1){#lwstudybg{background-image:url("' + landscape.href + '")}}';
    doc.head.appendChild(bgStyle);
    doc.body.prepend(bg);
    win = w;
    const on = (id, fn) => { doc.getElementById(id).onclick = () => { fn(); sync(); }; };
    on('sp-prev', () => opts.step(-1));
    on('sp-next-btn', () => opts.step(1));
    on('sp-toggle', () => { if (running) { elapsed = used(); running = false; } else { started = Date.now(); running = true; } });
    on('sp-reset', () => { elapsed = 0; started = Date.now(); running = false; });
    doc.getElementById('sp-close').onclick = close;
    const min = doc.getElementById('sp-min');
    min.value = String(minutes);
    min.onchange = () => { minutes = Math.min(600, Math.max(1, Math.round(Number(min.value) || 30))); min.value = String(minutes); opts.saveMinutes(minutes); sync(); };
    doc.addEventListener('keydown', e => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
      if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); opts.step(1); sync(); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); opts.step(-1); sync(); }
    });
    clearInterval(timer);
    timer = setInterval(sync, 250);
    sync();
    w.focus();
  }
  return { open, sync, close };
}
