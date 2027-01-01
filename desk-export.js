import { formatDate, prepareOutput, scriptureRef, fillTokens, validFill, emitStudy } from './desk-common.js?v=0.1.141-22d6d5e2';
/* Living Word — Study Desk Client-Side Export Engine (PDF 1.4 + 1080x1350 Images)
 * Zero app branding/watermarks/URLs/ads in exported artifacts.
 */

export const EXPORT_TEMPLATES = [
  { id: 'scripture-scene', name: 'Scripture Scene', desc: 'Painted cover page + warm parchment pages' },
  { id: 'classic-bulletin', name: 'Classic Bulletin', desc: 'Cream serif, gold rules, scene vignette per section' },
  { id: 'dark-gold', name: 'Dark Gold', desc: 'Dark ink & gold accents matching the app' },
  { id: 'fill-in-notes', name: 'Fill-in Notes', desc: 'Scripture with fill-in blanks and an optional answer key' }
];

const THEMES = {
  'scripture-scene': {
    bg: '#f5edd8', cardBg: 'rgba(130, 98, 42, 0.06)', cardBorder: 'rgba(164, 125, 52, 0.34)',
    ink: '#241b10', dim: '#665640', gold: '#9a7024', goldRule: '#c79e4a',
    hlBg: 'rgba(217, 181, 106, 0.46)', hlLine: '#b8892d', lineRule: 'rgba(130, 98, 42, 0.32)',
    serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, sans-serif',
    hasCoverPage: true, vignettePerSection: false, fillInLines: false
  },
  'classic-bulletin': {
    bg: '#faf6ec', cardBg: 'transparent', cardBorder: 'rgba(176, 138, 60, 0.38)',
    ink: '#1f1a14', dim: '#5e5344', gold: '#8f6820', goldRule: '#c9a04e',
    hlBg: 'rgba(217, 181, 106, 0.42)', hlLine: '#a97d2a', lineRule: 'rgba(140, 112, 62, 0.28)',
    serif: 'Georgia, "Times New Roman", serif', sans: 'Georgia, serif',
    hasCoverPage: false, vignettePerSection: true, fillInLines: false
  },
  'dark-gold': {
    bg: '#0e111a', cardBg: 'rgba(255, 255, 255, 0.035)', cardBorder: 'rgba(217, 181, 106, 0.32)',
    ink: '#f2eadc', dim: '#b4a995', gold: '#e5c478', goldRule: '#d9b56a',
    hlBg: 'rgba(217, 181, 106, 0.36)', hlLine: '#e8cb84', lineRule: 'rgba(217, 181, 106, 0.26)',
    serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, sans-serif',
    hasCoverPage: false, vignettePerSection: false, fillInLines: false
  },
  'fill-in-notes': {
    bg: '#fcfbf7', cardBg: 'rgba(164, 125, 52, 0.04)', cardBorder: 'rgba(164, 125, 52, 0.28)',
    ink: '#1d1a16', dim: '#61584c', gold: '#8e6720', goldRule: '#c49b49',
    hlBg: 'rgba(217, 181, 106, 0.40)', hlLine: '#b0832a', lineRule: 'rgba(90, 78, 60, 0.30)',
    serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, sans-serif',
    hasCoverPage: false, vignettePerSection: false, fillInLines: true
  }
};

function slugify(s) {
  return String(s || 'study').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'study';
}

function loadImg(src) {
  if (!src) return Promise.resolve(null);
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h, radius = 0) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  ctx.save();
  if (radius > 0) {
    roundRect(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let dw = w, dh = h, dx = x, dy = y;
  if (ir > br) {
    dw = h * ir;
    dx = x - (dw - w) / 2;
  } else {
    dh = w / ir;
    dy = y - (dh - h) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function tokenizeWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}

function layoutHighlightedLines(ctx, text, maxW, hlSet) {
  const words = tokenizeWords(text);
  const lines = [];
  let line = [];
  let lineW = 0;
  const spaceW = ctx.measureText(' ').width;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const ww = ctx.measureText(w).width;
    const addW = line.length ? spaceW + ww : ww;
    if (line.length && lineW + addW > maxW) {
      lines.push(line);
      line = [{ text: w, w: ww, hl: hlSet && hlSet.has(i) }];
      lineW = ww;
    } else {
      line.push({ text: w, w: ww, hl: hlSet && hlSet.has(i) });
      lineW += addW;
    }
  }
  if (line.length) lines.push(line);
  return { lines, spaceW };
}

function drawHighlightedLines(ctx, layout, x, y, lineH, theme) {
  let cy = y;
  for (const line of layout.lines) {
    let cx = x;
    for (let i = 0; i < line.length; i++) {
      const tok = line[i];
      if (tok.hl) {
        ctx.fillStyle = theme.hlBg;
        roundRect(ctx, cx - 3, cy - lineH * 0.78, tok.w + 6, lineH * 0.96, 4);
        ctx.fill();
        ctx.fillStyle = theme.hlLine;
        ctx.fillRect(cx - 2, cy + 3, tok.w + 4, 2);
      }
      ctx.fillStyle = theme.ink;
      ctx.fillText(tok.text, cx, cy);
      cx += tok.w + layout.spaceW;
    }
    cy += lineH;
  }
  return cy;
}

function wrapPlain(ctx, text, maxW) {
  const paras = String(text || '').split(/\r?\n/);
  const out = [];
  for (const p of paras) {
    const words = p.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + ' ' + words[i];
      if (ctx.measureText(test).width > maxW) {
        out.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    out.push(cur);
  }
  return out;
}

function createPageCanvas(W, H, theme) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  // Subtle frame border
  const m = Math.round(W * 0.032);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m, m, W - m * 2, H - m * 2);
  return { canvas: c, ctx };
}

function drawFooter(ctx, W, H, pageNum, totalPages, theme, footerChurch, logoImg) {
  const padX = Math.round(W * 0.072);
  const footY = H - Math.round(H * 0.048);
  ctx.save();
  ctx.strokeStyle = theme.goldRule;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padX, footY - 26);
  ctx.lineTo(W - padX, footY - 26);
  ctx.stroke();
  ctx.globalAlpha = 1;

  let leftX = padX;
  if (logoImg && logoImg.naturalWidth) {
    const lh = 26;
    const lw = Math.min(72, Math.round((logoImg.naturalWidth / logoImg.naturalHeight) * lh));
    ctx.drawImage(logoImg, leftX, footY - 19, lw, lh);
    leftX += lw + 10;
  }
  if (footerChurch) {
    ctx.fillStyle = theme.dim;
    ctx.font = `500 ${Math.round(W * 0.017)}px ${theme.sans}`;
    ctx.textAlign = 'left';
    ctx.fillText(footerChurch, leftX, footY);
  }
  ctx.fillStyle = theme.dim;
  ctx.font = `500 ${Math.round(W * 0.017)}px ${theme.sans}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Page ${pageNum} of ${totalPages}`, W - padX, footY);
  ctx.restore();
}

function drawPaintedCoverPage(W, H, study, theme, coverImg, footerChurch, logoImg) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d1018';
  ctx.fillRect(0, 0, W, H);

  if (coverImg) {
    drawCoverImage(ctx, coverImg, 0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(10,12,18,0.30)');
    g.addColorStop(0.45, 'rgba(10,12,18,0.52)');
    g.addColorStop(1, 'rgba(10,12,18,0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#191d2b');
    g.addColorStop(0.55, '#2b2214');
    g.addColorStop(1, '#0d1018');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Gold double border
  const m = Math.round(W * 0.055);
  ctx.strokeStyle = 'rgba(217, 181, 106, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(m, m, W - m * 2, H - m * 2);
  ctx.strokeStyle = 'rgba(217, 181, 106, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(m + 10, m + 10, W - (m + 10) * 2, H - (m + 10) * 2);

  const padX = Math.round(W * 0.11);
  const maxW = W - padX * 2;
  let y = Math.round(H * 0.56);

  if (study.series) {
    ctx.fillStyle = '#e7c980';
    ctx.font = `600 ${Math.round(W * 0.020)}px ${theme.sans}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(study.series).toUpperCase(), W / 2, y);
    y += Math.round(H * 0.036);
  }

  ctx.fillStyle = '#fff6e0';
  ctx.font = `600 ${Math.round(W * 0.054)}px ${theme.serif}`;
  ctx.textAlign = 'center';
  const titleLines = wrapPlain(ctx, study.name || 'Bible Study', maxW);
  const titleLH = Math.round(W * 0.066);
  for (const l of titleLines) {
    ctx.fillText(l, W / 2, y);
    y += titleLH;
  }

  // Gold rule
  y += 10;
  ctx.strokeStyle = '#d9b56a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.38, y);
  ctx.lineTo(W * 0.62, y);
  ctx.stroke();
  y += Math.round(H * 0.038);

  if (study.subtitle) {
    ctx.fillStyle = '#e5dac4';
    ctx.font = `italic ${Math.round(W * 0.028)}px ${theme.serif}`;
    const subLines = wrapPlain(ctx, study.subtitle, maxW);
    for (const l of subLines) {
      ctx.fillText(l, W / 2, y);
      y += Math.round(W * 0.038);
    }
    y += 10;
  }

  const metaParts = [study.speaker, formatDate(study.date)].filter(Boolean);
  if (metaParts.length) {
    ctx.fillStyle = '#d9b56a';
    ctx.font = `500 ${Math.round(W * 0.022)}px ${theme.sans}`;
    ctx.fillText(metaParts.join('  ·  '), W / 2, y);
  }

  // Optional user church name/logo at bottom center
  if (footerChurch || (logoImg && logoImg.naturalWidth)) {
    const fy = H - Math.round(H * 0.088);
    if (logoImg && logoImg.naturalWidth) {
      const lh = 34;
      const lw = Math.min(96, Math.round((logoImg.naturalWidth / logoImg.naturalHeight) * lh));
      ctx.drawImage(logoImg, W / 2 - lw / 2, fy - 42, lw, lh);
    }
    if (footerChurch) {
      ctx.fillStyle = '#d6c9b0';
      ctx.font = `500 ${Math.round(W * 0.019)}px ${theme.sans}`;
      ctx.textAlign = 'center';
      ctx.fillText(footerChurch, W / 2, fy + 10);
    }
  }
  return c;
}

export function validateExport(study, opts = {}) {
  for (const it of study.items || []) {
    if (it.kind === 'verse') {
      if (!it.ref || !(it.label || it.ref)) throw new ExportError('A Scripture block needs a reference. Add the reference or remove the block.');
      if (!String(it.text || '').trim() && !it.note) continue;
      if (opts.template === 'fill-in-notes' && it.translation && String(it.translation).toUpperCase() !== 'KJV') {
        throw new ExportError((it.label || it.ref) + ' is not KJV. Replace it with KJV text or remove it before exporting Fill-in Notes.');
      }
    }
    if (it.kind === 'fill-in' && !validFill(it)) {
      throw new ExportError('A fill-in needs KJV text and at least one blank before exporting.');
    }
  }
}

export class ExportError extends Error {}

export async function renderStudyPages(study, opts = {}) {
  validateExport(study, opts);
  const templateId = THEMES[opts.template] ? opts.template : 'scripture-scene';
  const theme = THEMES[templateId];
  const W = opts.width || 1224;
  const H = opts.height || 1584;
  const footerChurch = String(opts.footerChurch || '').trim();
  const resolveSceneArt = typeof opts.resolveSceneArt === 'function' ? opts.resolveSceneArt : () => '';

  const coverSrc = study.coverSceneId ? resolveSceneArt(study.coverSceneId) : '';
  const [coverImg, logoImg] = await Promise.all([
    loadImg(coverSrc),
    loadImg(opts.footerLogo || '')
  ]);

  // Preload any section vignette images
  const secImgMap = new Map();
  if (theme.vignettePerSection) {
    const ids = [...new Set((study.items || []).filter(i => i.kind === 'section' && i.sceneId).map(i => i.sceneId))];
    await Promise.all(ids.map(async id => {
      const im = await loadImg(resolveSceneArt(id));
      if (im) secImgMap.set(id, im);
    }));
  }

  const canvases = [];
  if (theme.hasCoverPage) {
    canvases.push({ canvas: drawPaintedCoverPage(W, H, study, theme, coverImg, footerChurch, logoImg), isCover: true });
  }

  const padX = Math.round(W * 0.072);
  const contentW = W - padX * 2;
  const topY = Math.round(H * 0.072);
  const bottomLimit = H - Math.round(H * 0.088);

  const fTitle = Math.round(W * 0.036);
  const fSub = Math.round(W * 0.021);
  const fSec = Math.round(W * 0.025);
  const fRef = Math.round(W * 0.022);
  const fBody = Math.round(W * 0.021);
  const fNote = Math.round(W * 0.018);
  const bodyLH = Math.round(fBody * 1.48);
  const noteLH = Math.round(fNote * 1.42);

  let page = createPageCanvas(W, H, theme);
  canvases.push({ canvas: page.canvas, isCover: false });
  let ctx = page.ctx;
  let y = topY;

  function nextPage() {
    page = createPageCanvas(W, H, theme);
    canvases.push({ canvas: page.canvas, isCover: false });
    ctx = page.ctx;
    y = topY;
  }

  function ensureSpace(needH) {
    if (y + needH > bottomLimit && y > topY + 20) {
      nextPage();
    }
  }

  // Draw inline study header on first content page (if not dedicated painted cover)
  if (!theme.hasCoverPage) {
    if (coverImg && templateId === 'classic-bulletin') {
      const banH = Math.round(H * 0.11);
      drawCoverImage(ctx, coverImg, padX, y, contentW, banH, 10);
      y += banH + 18;
    } else if (coverImg && templateId === 'dark-gold') {
      const banH = Math.round(H * 0.12);
      drawCoverImage(ctx, coverImg, padX, y, contentW, banH, 12);
      const g = ctx.createLinearGradient(0, y, 0, y + banH);
      g.addColorStop(0, 'rgba(14,17,26,0.15)');
      g.addColorStop(1, 'rgba(14,17,26,0.88)');
      ctx.fillStyle = g;
      roundRect(ctx, padX, y, contentW, banH, 12);
      ctx.fill();
      y += banH + 16;
    }

    if (study.series) {
      ctx.fillStyle = theme.gold;
      ctx.font = `600 ${Math.round(W * 0.015)}px ${theme.sans}`;
      ctx.textAlign = 'left';
      ctx.fillText(String(study.series).toUpperCase(), padX, y);
      y += Math.round(W * 0.024);
    }

    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${fTitle}px ${theme.serif}`;
    ctx.textAlign = 'left';
    for (const l of wrapPlain(ctx, study.name || 'Bible Study', contentW)) {
      ctx.fillText(l, padX, y + fTitle * 0.8);
      y += Math.round(fTitle * 1.18);
    }

    if (study.subtitle) {
      ctx.fillStyle = theme.dim;
      ctx.font = `italic ${fSub}px ${theme.serif}`;
      for (const l of wrapPlain(ctx, study.subtitle, contentW)) {
        ctx.fillText(l, padX, y + fSub * 0.8);
        y += Math.round(fSub * 1.32);
      }
    }

    const meta = [study.speaker, formatDate(study.date)].filter(Boolean).join('  ·  ');
    if (meta) {
      ctx.fillStyle = theme.gold;
      ctx.font = `500 ${Math.round(W * 0.017)}px ${theme.sans}`;
      ctx.fillText(meta, padX, y + Math.round(W * 0.018));
      y += Math.round(W * 0.032);
    }

    // Gold decorative rule(s)
    y += 8;
    ctx.strokeStyle = theme.goldRule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(W - padX, y);
    ctx.stroke();
    if (templateId === 'classic-bulletin') {
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(padX, y + 5);
      ctx.lineTo(W - padX, y + 5);
      ctx.stroke();
      y += 6;
    }
    y += 22;
  } else {
    // Running header on first parchment page after cover
    ctx.fillStyle = theme.gold;
    ctx.font = `600 ${Math.round(W * 0.018)}px ${theme.serif}`;
    ctx.textAlign = 'left';
    ctx.fillText(study.name || 'Bible Study', padX, y + 10);
    ctx.strokeStyle = theme.goldRule;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, y + 22);
    ctx.lineTo(W - padX, y + 22);
    ctx.stroke();
    y += 44;
  }

  const items = prepareOutput(study, opts.output || 'handout', opts);
  const inch = W / 8.5;
  const isFill = !!theme.fillInLines;
  const fullBottom = bottomLimit;
  let limit = bottomLimit;
  let currentSection = null;
  let answerMode = false;
  const filled = v => typeof v === 'string' && v.trim() !== '';
  const hasUserNotes = (study.items || []).some(it => it && (filled(it.note) || (['teaching-note', 'note'].includes(it.kind) && filled(it.text))))
    || (Array.isArray(study.margins) && study.margins.some(m => m && filled(m.text)));
  const showNotes = isFill && hasUserNotes;
  const notesSpace = showNotes ? Math.round(fNote * 1.4 + 3 * 0.35 * inch + 18) : 0;
  if (showNotes) limit -= notesSpace;
  let notesDrawn = new Set();
  let currentPageHadContent = false;

  function drawPersonalNotes() {
    if (!showNotes || answerMode || !currentPageHadContent) return;
    if (canvases.some(c => c.canvas === page.canvas && c.notesDone)) return;
    const rec = canvases.find(c => c.canvas === page.canvas);
    if (rec) rec.notesDone = true;
    const pc = page.ctx;
    let ny = limit + 8;
    pc.save();
    pc.textAlign = 'left';
    pc.fillStyle = theme.ink;
    pc.font = '600 ' + fNote + 'px ' + theme.sans;
    pc.fillText('My notes', padX, ny + fNote);
    ny += fNote * 1.4;
    pc.strokeStyle = '#666666';
    pc.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      ny += 0.35 * inch;
      pc.beginPath(); pc.moveTo(padX, ny); pc.lineTo(W - padX, ny); pc.stroke();
    }
    pc.restore();
  }

  function drawSection(it, continued = false) {
    const vigImg = !continued && theme.vignettePerSection ? (secImgMap.get(it.sceneId) || coverImg) : null;
    const title = (it.title || 'Section') + (continued ? ' (continued)' : '');
    ctx.font = '600 ' + fSec + 'px ' + theme.serif;
    const vw = 128, vh = 78;
    const lines = wrapPlain(ctx, title, vigImg ? contentW - vw - 18 : contentW);
    const lh = Math.round(fSec * 1.28);
    y += 10;
    if (vigImg) {
      drawCoverImage(ctx, vigImg, padX, y, vw, vh, 8);
      ctx.strokeStyle = theme.goldRule;
      ctx.lineWidth = 1.5;
      roundRect(ctx, padX, y, vw, vh, 8);
      ctx.stroke();
    }
    ctx.fillStyle = theme.gold;
    ctx.textAlign = 'left';
    let ty = y;
    for (const l of lines) { ctx.fillText(l, padX + (vigImg ? vw + 18 : 0), ty + fSec); ty += lh; }
    if (vigImg) y += Math.max(vh, ty - y) + 18;
    else {
      y = ty + 4;
      ctx.strokeStyle = theme.goldRule;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke();
      y += 18;
    }
  }

  function sectionHeight(it) {
    const vigImg = theme.vignettePerSection ? (secImgMap.get(it.sceneId) || coverImg) : null;
    ctx.font = '600 ' + fSec + 'px ' + theme.serif;
    const lines = wrapPlain(ctx, it.title || 'Section', vigImg ? contentW - 146 : contentW);
    const h = lines.length * Math.round(fSec * 1.28);
    return 10 + (vigImg ? Math.max(78, h) + 18 : h + 22);
  }

  // Replace the basic page break so later pages carry a running header.
  const hasContentHeader = theme.hasCoverPage;
  function newPage(continuedSection = false) {
    drawPersonalNotes();
    page = createPageCanvas(W, H, theme);
    canvases.push({ canvas: page.canvas, isCover: false });
    ctx = page.ctx;
    y = topY;
    currentPageHadContent = false;
    ctx.fillStyle = theme.gold;
    ctx.font = '600 ' + Math.round(W * 0.018) + 'px ' + theme.serif;
    ctx.textAlign = 'left';
    let header = String(study.name || 'Bible Study');
    while (header.length > 1 && ctx.measureText(header).width > contentW) header = header.slice(0, -2) + '…';
    ctx.fillText(header, padX, y + 10);
    ctx.strokeStyle = theme.goldRule;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padX, y + 22); ctx.lineTo(W - padX, y + 22); ctx.stroke();
    y += 44;
    if (continuedSection && currentSection && isFill && !answerMode) drawSection(currentSection, true);
  }

  function makeTokensFromText(text, hl) {
    const set = new Set(Array.isArray(hl) ? hl : []);
    return tokenizeWords(text).map((w, i) => ({ text: w, hl: set.has(i) }));
  }

  // Break a single overlong word so nothing runs past the right margin.
  function splitWide(tokens, maxW, font) {
    ctx.font = font;
    const result = [];
    for (const t of tokens) {
      if (t.blank || ctx.measureText(t.text).width <= maxW) { result.push(t); continue; }
      let part = '';
      for (const ch of Array.from(t.text)) {
        if (part && ctx.measureText(part + ch).width > maxW) {
          result.push({ ...t, text: part });
          part = ch;
        } else part += ch;
      }
      if (part) result.push({ ...t, text: part });
    }
    return result;
  }

  function linesFor(tokens, maxW, font, lh) {
    ctx.font = font;
    const spaceW = ctx.measureText(' ').width;
    const queued = [];
    for (const t of splitWide(tokens, maxW, font)) {
      if (!t.blank) {
        queued.push({ ...t, w: ctx.measureText(t.text).width });
        continue;
      }
      const numW = ctx.measureText(String(t.n)).width * 0.7 + 6;
      const punctW = t.punct ? ctx.measureText(t.punct).width : 0;
      let bw = Math.max(0.75 * inch, (Array.from(t.answer).length * 0.11 + 0.2) * inch);
      let first = true;
      while (bw > 0) {
        const avail = maxW - (first ? numW : 0) - punctW;
        if (bw <= avail + 0.5) {
          queued.push({ ...t, first, numW: first ? numW : 0, bw, w: bw + (first ? numW : 0) + punctW });
          break;
        }
        // Long answers continue on the next line.
        queued.push({ ...t, first, numW: first ? numW : 0, bw: avail, w: avail + (first ? numW : 0), punct: '' });
        bw -= avail;
        first = false;
        if (bw < 0.3 * inch && bw > 0) bw = 0.3 * inch;
      }
    }
    const lines = [];
    let line = [], lineW = 0;
    for (const t of queued) {
      const add = line.length ? spaceW + t.w : t.w;
      if (line.length && lineW + add > maxW + 0.5) {
        lines.push(line); line = [t]; lineW = t.w;
      } else { line.push(t); lineW += add; }
    }
    if (line.length) lines.push(line);
    return lines.map(line => ({
      h: line.some(t => t.blank) ? Math.max(lh, Math.round(fBody * 1.9)) : lh,
      draw(x, top, h) {
        let cx = x;
        ctx.font = font;
        ctx.textAlign = 'left';
        const fs = parseInt((font.match(/(\d+)px/) || [0, fBody])[1], 10);
        const base = top + Math.min(h - 4, fs + (h - fs) * 0.35);
        for (const t of line) {
          ctx.font = font;
          if (t.blank) {
            if (t.first) {
              ctx.font = font.replace(/\d+px/, Math.max(18, Math.round(fs * 0.72)) + 'px');
              // Footer-sized minimum for the smallest text is maintained below.
              ctx.font = '500 ' + Math.max(Math.ceil(W / 8.5 / 72 * 9), Math.round(fs * 0.75)) + 'px ' + theme.sans;
              ctx.fillStyle = theme.dim;
              ctx.fillText(String(t.n), cx, base - fs * 0.35);
            }
            const bx = cx + t.numW;
            ctx.strokeStyle = isFill || theme.bg !== '#0e111a' ? '#444444' : '#d9b56a';
            if (theme === THEMES['dark-gold']) ctx.strokeStyle = '#d9b56a';
            ctx.lineWidth = Math.max(1, 0.75 * inch / 72);
            ctx.beginPath(); ctx.moveTo(bx, base + 4); ctx.lineTo(bx + t.bw, base + 4); ctx.stroke();
            if (t.punct) {
              ctx.font = font; ctx.fillStyle = theme.ink;
              ctx.fillText(t.punct, bx + t.bw + 1, base);
            }
          } else {
            if (t.hl) {
              ctx.fillStyle = theme.hlBg;
              roundRect(ctx, cx - 3, base - fs * 0.85, t.w + 6, fs * 1.15, 4);
              ctx.fill();
              ctx.fillStyle = theme.hlLine;
              ctx.fillRect(cx - 2, base + 3, t.w + 4, 2);
            }
            ctx.fillStyle = t.dim ? theme.dim : theme.ink;
            ctx.fillText(t.text, cx, base);
          }
          cx += t.w + spaceW;
        }
      }
    }));
  }

  function paragraphLines(text, maxW, font, lh, style = {}) {
    const result = [];
    const paras = String(text || '').split(/\r?\n/);
    for (const p of paras) {
      const words = tokenizeWords(p).map(w => ({ text: w, ...style }));
      if (!words.length) { result.push({ h: Math.round(lh * 0.65), draw() {} }); continue; }
      result.push(...linesFor(words, maxW, font, lh));
    }
    return result;
  }

  const bodyFontNote = '400 ' + fBody + 'px ' + theme.sans;
  const bodyFont = '400 ' + fBody + 'px ' + theme.serif;
  const noteFont = 'italic ' + fNote + 'px ' + theme.sans;

  function buildBlock(it) {
    const inset = 18;
    const iw = contentW - inset * 2;
    const isNote = it.kind === 'teaching-note' || it.kind === 'note';
    let heading = '';
    let lines = [];
    let pre = [];

    if (it.pointHeading) {
      const pf = '600 ' + Math.round(W * (isFill ? 14 / 612 : 0.023)) + 'px ' + theme.serif;
      const indent = Math.round(fBody * 1.3);
      const m = it.pointHeading.match(/^(\d+\.)\s+(.*)$/);
      const num = m ? m[1] : '';
      const txt = m ? m[2] : it.pointHeading;
      const pl = paragraphLines(txt, contentW - indent - 8, pf, Math.round(fBody * 1.4));
      pre = pl.map((l, i) => ({
        h: l.h + (i === pl.length - 1 ? 8 : 0),
        draw(x, top, h) {
          if (i === 0) {
            ctx.font = pf; ctx.fillStyle = theme.gold; ctx.textAlign = 'left';
            ctx.fillText(num, x, top + fBody * 1.1);
          }
          l.draw(x + indent, top, h);
        }
      }));
    }

    if (isNote) {
      if (it.pointHeading) heading = it.text ? 'Teaching Note' : '';
      else heading = it.kind === 'teaching-note' ? (it.title || 'Teaching Note') : 'Study Note';
      if (String(it.text || '').trim()) lines.push(...paragraphLines(it.text, iw, bodyFontNote, bodyLH));
    } else if (it.kind === 'fill-in') {
      heading = it.label || it.ref ? 'Fill-in · ' + (it.label || it.ref) + ' (KJV)' : 'Fill-in';
      const ft = it.fillTokens || fillTokens(it);
      lines.push(...linesFor(ft, iw, bodyFont, Math.round(fBody * 1.9)));
    } else {
      heading = it.kind === 'word'
        ? [it.code, it.lemma, it.translit ? '(' + it.translit + ')' : ''].filter(Boolean).join(' · ')
        : (['verse', 'xref'].includes(it.kind) ? scriptureRef(it) : (it.label || it.ref || 'Item'));
      const body = it.kind === 'word' ? (it.gloss || it.text || '') : (it.text || '');
      const useNumbers = false;
      lines.push(...linesFor(makeTokensFromText(body, it.hl), iw, bodyFont, bodyLH));
    }

    if (it.note) {
      if (lines.length) lines.push({ h: 10, draw() {} });
      lines.push(...paragraphLines('Note: ' + it.note, iw, noteFont, noteLH, { dim: true }));
    }

    let headLines = [];
    let contHeadLines = [];
    const hf = isNote ? '600 ' + Math.round(W * 0.015) + 'px ' + theme.sans : '600 ' + fRef + 'px ' + theme.serif;
    const hfs = isNote ? Math.round(W * 0.015) : fRef;
    const makeHead = text => paragraphLines(isNote ? text.toUpperCase() : text, iw, hf, Math.round(hfs * 1.3))
      .map(l => ({ ...l, draw(x, top, h) {
        // Heading uses the theme's gold ink.
        l.draw(x, top, h);
      }}));
    function goldenHead(text) {
      const paras = splitWide(tokenizeWords(isNote ? text.toUpperCase() : text).map(w => ({ text: w })), iw, hf);
      const ls = [];
      ctx.font = hf;
      let cur = '';
      for (const t of paras) {
        const test = cur ? cur + ' ' + t.text : t.text;
        if (cur && ctx.measureText(test).width > iw) { ls.push(cur); cur = t.text; }
        else cur = test;
      }
      if (cur) ls.push(cur);
      const lh = Math.round(hfs * 1.35);
      return ls.map((l, i) => ({
        h: lh + (i === ls.length - 1 ? 8 : 0),
        draw(x, top) {
          ctx.font = hf; ctx.fillStyle = theme.gold; ctx.textAlign = 'left';
          ctx.fillText(l, x, top + hfs);
        }
      }));
    }
    if (heading) {
      headLines = goldenHead(heading);
      contHeadLines = goldenHead(heading + ' (continued)');
    } else if (it.pointHeading && lines.length) {
      contHeadLines = goldenHead(it.pointHeading + ' (continued)');
    }

    const tail = [];
    // Legacy studies without fill-in blocks keep writing lines in this template.
    if (isFill && !hasFillBlocks && !isNote && !answerMode) {
      for (let i = 0; i < 3; i++) tail.push({
        h: Math.round(0.35 * inch),
        draw(x, top, h) {
          ctx.strokeStyle = '#666666'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(x, top + h - 8); ctx.lineTo(x + iw, top + h - 8); ctx.stroke();
        }
      });
    }
    const sum = a => a.reduce((n, l) => n + l.h, 0);
    const padding = 32;
    const firstCount = Math.min(lines.length, 2);
    const total = sum(pre) + (lines.length || headLines.length ? padding + sum(headLines) + sum(lines) + sum(tail) : 0);
    const startNeed = sum(pre) + (lines.length || headLines.length
      ? padding + sum(headLines) + sum(lines.slice(0, firstCount)) : 0);
    return { it, isNote, pre, lines, headLines, contHeadLines, tail, total, startNeed, sum };
  }

  let hasFillBlocks = items.some(i => i.kind === 'fill-in');

  function renderBlock(b, keepHere = false) {
    const { lines, sum } = b;
    const capacity = limit - topY - 44;
    // Move an ordinary block wholly to the next page when it fits on a fresh page.
    if (y + b.total + 14 > limit && y > topY + 46) {
      if (!keepHere && b.total + 14 <= capacity) newPage(true);
      else if (y + b.startNeed + 14 > limit) newPage(true);
    }

    for (const p of b.pre) {
      if (y + p.h > limit) newPage(true);
      p.draw(padX, y, p.h); y += p.h;
    }
    if (!lines.length && !b.headLines.length) {
      y += 4; currentPageHadContent = true; return;
    }

    let index = 0;
    let continued = false;
    const all = lines.concat(b.tail);
    do {
      const head = continued ? b.contHeadLines : b.headLines;
      const headH = sum(head);
      const remaining = all.slice(index);
      const whole = 32 + headH + sum(remaining);
      let chunk = [];
      let h = 32 + headH;
      for (const l of remaining) {
        if (y + h + l.h > limit) break;
        chunk.push(l); h += l.h;
      }
      if (!chunk.length && remaining.length) {
        newPage(true);
        continue;
      }
      if (whole <= limit - y) { /* all lines fit */ }
      ctx.fillStyle = theme.cardBg === 'transparent' ? (b.isNote ? 'rgba(176,138,60,0.06)' : 'transparent') : theme.cardBg;
      if (ctx.fillStyle !== 'transparent') {
        roundRect(ctx, padX, y, contentW, h, 10); ctx.fill();
      }
      if (b.isNote) {
        ctx.fillStyle = theme.goldRule; ctx.fillRect(padX, y, 5, h);
      } else {
        ctx.strokeStyle = theme.cardBorder; ctx.lineWidth = 1.2;
        roundRect(ctx, padX, y, contentW, h, 10); ctx.stroke();
      }
      let cy = y + 14;
      for (const l of head.concat(chunk)) { l.draw(padX + 18, cy, l.h); cy += l.h; }
      y += h + 14;
      currentPageHadContent = true;
      index += chunk.length;
      if (index < all.length) {
        continued = true;
        newPage(true);
      }
    } while (index < all.length);
  }

  let renderedAny = false;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind === 'section') {
      // Keep consecutive headings together with the block that follows them.
      let j = i;
      while (j < items.length && items[j].kind === 'section') j++;
      const heads = items.slice(i, j);
      const next = j < items.length ? buildBlock(items[j]) : null;
      let need = heads.reduce((n, h) => n + sectionHeight(h), 0);
      if (next) {
        const capacity = limit - topY - 44;
        need += next.total + 14 <= capacity - need ? next.total + 14 : next.startNeed + 14;
      }
      if (isFill && !next) { i = j - 1; continue; }
      if (isFill && !opts.savePaper && renderedAny) newPage(false);
      else if (y + need > limit && y > topY + 46) newPage(false);
      else if (isFill && opts.savePaper && renderedAny) {
        // Continue flowing when Save paper is selected.
      }
      for (const h of heads) drawSection(h);
      currentSection = heads[heads.length - 1];
      currentPageHadContent = true;
      renderedAny = true;
      if (next) {
        renderBlock(next, true);
        j++;
      }
      i = j - 1;
      continue;
    }
    renderBlock(buildBlock(it));
    renderedAny = true;
  }
  drawPersonalNotes();

  if (showNotes && opts.notesPage) {
    newPage(false);
    answerMode = true;
    canvases[canvases.length - 1].notesDone = true;
    ctx.fillStyle = theme.ink; ctx.font = '600 ' + fSec + 'px ' + theme.serif; ctx.textAlign = 'left';
    ctx.fillText('My notes', padX, y + fSec);
    y += fSec + 12;
    const spacing = Math.min(0.44 * inch, (fullBottom - y) / 20);
    ctx.strokeStyle = '#666666'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 20; i++) {
      y += spacing;
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke();
    }
  }

  const wantKey = hasFillBlocks && (opts.answerOnly || opts.includeAnswers);
  if (wantKey) {
    if (opts.answerOnly) {
      canvases.length = 0;
      page = createPageCanvas(W, H, answerThemeSafe());
      canvases.push({ canvas: page.canvas, isCover: false });
      ctx = page.ctx; y = topY;
    } else {
      newPage(false);
    }
    answerMode = true;
    limit = fullBottom;
    currentSection = null;
    let keySection = null;
    ctx.fillStyle = theme.ink; ctx.font = '600 ' + fTitle + 'px ' + theme.serif; ctx.textAlign = 'left';
    ctx.fillText('Answer Key (KJV)', padX, y + fTitle);
    y += Math.round(fTitle * 1.7);

    const entries = [];
    for (const it of items) {
      if (it.kind === 'section') { keySection = it; continue; }
      if (it.kind !== 'fill-in') continue;
      for (const t of it.fillTokens || []) {
        if (t.blank) entries.push({ section: keySection, text: t.n + '. ' + t.answer + (it.label || it.ref ? ' — ' + (it.label || it.ref) + ' (KJV)' : '') });
      }
    }
    let shown = undefined;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const ls = paragraphLines(e.text, contentW, bodyFont, bodyLH);
      const secl = e.section && e.section !== shown ? [{ h: 0 }] : [];
      if (secl.length) {
        const need = sectionHeight(e.section) + sumHeights(ls.slice(0, 1));
        if (y + need > limit) newPage(false);
        drawSection(e.section);
        shown = e.section;
      }
      if (y + sumHeights(ls) > limit && sumHeights(ls) < limit - topY - 50) newPage(false);
      for (const l of ls) {
        if (y + l.h > limit) newPage(false);
        l.draw(padX, y, l.h); y += l.h;
      }
      y += 8;
    }
    for (const c of canvases.slice(opts.answerOnly ? 0 : -1)) c.notesDone = true;
  }

  function answerThemeSafe() { return theme; }
  function sumHeights(a) { return a.reduce((n, l) => n + l.h, 0); }

  // Stamp page numbers & optional user church footer on every content page (and cover page count)
  const totalPages = canvases.length;
  for (let i = 0; i < totalPages; i++) {
    if (!canvases[i].isCover) {
      drawFooter(canvases[i].canvas.getContext('2d'), W, H, i + 1, totalPages, theme, footerChurch, logoImg);
    }
  }

  return canvases.map(x => x.canvas);
}

/* ==================== Minimal Pure-JS PDF 1.4 Writer ==================== */
function concatBytes(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

function asciiBytes(s) {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0x7f;
  return b;
}

function pdfEsc(s) {
  return String(s || '').replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7e]/g, ' ');
}

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function buildPdfBytes(jpegPages, title = 'Bible Study') {
  // Objects: 1=Catalog, 2=Pages, 3=Info, then per page (i=0..n-1):
  //   imgObj = 4 + i*3, contentObj = 5 + i*3, pageObj = 6 + i*3
  const n = jpegPages.length;
  const pageW = 612, pageH = 792; // US Letter in pt
  const objs = [];
  const kids = [];
  for (let i = 0; i < n; i++) kids.push((6 + i * 3) + ' 0 R');

  objs.push(asciiBytes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  objs.push(asciiBytes(`2 0 obj\n<< /Type /Pages /Count ${n} /Kids [${kids.join(' ')}] >>\nendobj\n`));
  objs.push(asciiBytes(`3 0 obj\n<< /Title (${pdfEsc(title)}) >>\nendobj\n`));

  for (let i = 0; i < n; i++) {
    const { bytes, width, height } = jpegPages[i];
    const imgId = 4 + i * 3;
    const cntId = 5 + i * 3;
    const pgId = 6 + i * 3;
    const imgHead = asciiBytes(`${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
    const imgTail = asciiBytes('\nendstream\nendobj\n');
    objs.push(concatBytes([imgHead, bytes, imgTail]));

    const streamStr = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;
    objs.push(asciiBytes(`${cntId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`));
    objs.push(asciiBytes(`${pgId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${cntId} 0 R >>\nendobj\n`));
  }

  const header = asciiBytes('%PDF-1.4\n%\x80\x81\x82\x83\n');
  const offsets = [0];
  let pos = header.length;
  for (const o of objs) {
    offsets.push(pos);
    pos += o.length;
  }

  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  const trailer = `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  return concatBytes([header, ...objs, asciiBytes(xref), asciiBytes(trailer)]);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

function exportDetails(study, opts, format) {
  return {
    format,
    studyId: study.id || null,
    template: opts.template || null,
    hasFillIn: prepareOutput(study, opts.output || 'handout', opts).some(validFill),
    output: opts.output || 'handout',
    answerOnly: !!opts.answerOnly,
    skipped: !!opts.skipTrigger,
    completed: !opts.skipTrigger
  };
}

export async function exportStudyPdf(study, opts = {}) {
  const canvases = await renderStudyPages(study, { ...opts, width: 1224, height: 1584 });
  const jpegPages = canvases.map(c => ({
    bytes: dataUrlToBytes(c.toDataURL('image/jpeg', 0.90)),
    width: c.width,
    height: c.height
  }));
  const pdfBytes = buildPdfBytes(jpegPages, study.name || 'Bible Study');
  const filename = slugify(study.name) + (opts.answerOnly ? '-answer-key' : opts.output === 'leader' ? '-leader-sheet' : '') + '.pdf';
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });

  if (!opts.skipTrigger) {
    const file = typeof File === 'function' ? new File([blob], filename, { type: 'application/pdf' }) : null;
    if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: study.name || 'Bible Study' });
        emitStudy('study:exported', exportDetails(study, opts, 'pdf'));
        return { blob, filename, pageCount: canvases.length, shared: true };
      } catch (e) {
        if (e && e.name === 'AbortError') return { blob, filename, pageCount: canvases.length, shared: false, cancelled: true };
      }
    }
    triggerDownload(blob, filename);
  }
  emitStudy('study:exported', exportDetails(study, opts, 'pdf'));
  return { blob, filename, pageCount: canvases.length, shared: false };
}

export async function exportStudyImages(study, opts = {}) {
  // Answer key images are separate files and are never included in the audience share.
  const split = !!opts.includeAnswers && !opts.answerOnly;
  const canvases = await renderStudyPages(study, { ...opts, includeAnswers: split ? false : opts.includeAnswers, width: 1080, height: 1350 });
  const base = slugify(study.name) + (opts.output === 'leader' ? '-leader-sheet' : '');
  const results = [];
  const files = [];
  const entries = canvases.map((c, i) => ({ c, answer: !!opts.answerOnly, n: i + 1 }));
  if (split) {
    const hasFill = (study.items || []).some(validFill);
    if (hasFill) {
      const keys = await renderStudyPages(study, { ...opts, answerOnly: true, width: 1080, height: 1350 });
      keys.forEach((c, i) => entries.push({ c, answer: true, n: i + 1 }));
    }
  }
  for (const e of entries) {
    const c = e.c;
    const filename = e.answer ? base + '-answer-key-p' + e.n + '.png' : base + '-p' + e.n + '.png';
    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    const url = URL.createObjectURL(blob);
    results.push({ blob, url, filename, width: c.width, height: c.height, answer: e.answer });
    if (!e.answer || opts.answerOnly) {
      if (typeof File === 'function') files.push(new File([blob], filename, { type: 'image/png' }));
    }
  }

  let shared = false;
  if (!opts.skipTrigger && files.length && navigator.canShare && navigator.share && navigator.canShare({ files })) {
    try {
      await navigator.share({ files, title: study.name || 'Bible Study' });
      shared = true;
    } catch (e) {
      if (e && e.name === 'AbortError') return { images: results, shared: false, cancelled: true };
    }
  }
  const details = exportDetails(study, opts, 'image');
  if (shared) emitStudy('study:exported', details);
  return { images: results, shared, details };
}
