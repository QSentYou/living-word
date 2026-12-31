/* Living Word — Study Desk shared content, dates, and output rules. */

export function localDate(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function formatDate(value, short = false) {
  if (!value) return '';
  let d;
  if (typeof value === 'number') d = new Date(value);
  else {
    const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(value);
    if (!m && Number.isNaN(d.getTime())) return String(value);
  }
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', short
    ? { month: 'short', day: 'numeric', year: 'numeric' }
    : { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function defaultNotes() {
  return { slides: false, handout: false, leader: true };
}

export function notesFor(study, output) {
  const def = defaultNotes();
  const n = study && study.outputNotes;
  return n && typeof n[output] === 'boolean' ? n[output] : def[output === 'leader' ? 'leader' : output] ?? false;
}

export async function loadPassage(C, ref, translation = 'kjv') {
  const raw = String(ref || '');
  const [left, right] = raw.split('-');
  const [b, cs, vs] = left.split('.');
  const c1 = parseInt(cs, 10), v1 = parseInt(vs, 10) || 1;
  let c2 = c1, v2 = v1;
  if (right) {
    const p = right.split('.');
    if (p.length === 1) v2 = parseInt(p[0], 10);
    else if (p.length === 2) { c2 = parseInt(p[0], 10); v2 = parseInt(p[1], 10); }
    else { c2 = parseInt(p[1], 10); v2 = parseInt(p[2], 10); }
  }
  if (!b || !c1) return [];
  const book = await C.loadBook(String(translation).toLowerCase() === 'bsb' ? 'bsb' : 'kjv', b);
  const verses = [];
  for (let c = c1; c <= c2; c++) {
    const ch = book && book.ch && book.ch[c - 1];
    if (!ch) return [];
    const start = c === c1 ? v1 : 1;
    const end = c === c2 ? Math.min(v2, ch.length) : ch.length;
    for (let v = start; v <= end; v++) {
      const text = String(ch[v - 1] || '').replace(/<[^>]*>/g, '').trim();
      if (text) verses.push({ c, v, text });
    }
  }
  return verses;
}

export function joinPassage(verses) {
  if (verses.length === 1) return verses[0].text;
  const cross = verses.length > 1 && verses[0].c !== verses[verses.length - 1].c;
  return verses.map(x => (cross ? x.c + ':' + x.v : x.v) + ' ' + x.text).join(' ');
}

const bare = (s, verses) => String(s || '').trim().split(/\s+/).join(' ');

export function matchesPassage(text, verses) {
  if (!verses || !verses.length) return false;
  const t = bare(text);
  return t === bare(joinPassage(verses)) || t === bare(verses.map(v => v.text).join(' '))
    || t === bare(verses.map(v => v.v + ' ' + v.text).join(' '));
}

/* Fill empty saved Scripture and record which translation its text came from. */
export async function identifyPassage(C, it) {
  if (!it || !['verse', 'xref'].includes(it.kind) || !it.ref) return null;
  if (it.translation && String(it.text || '').trim()) return null;
  let kjv = [];
  try { kjv = await loadPassage(C, it.ref, 'kjv'); } catch (e) { kjv = []; }
  if (!String(it.text || '').trim()) {
    const tr = String(it.translation || 'KJV').toUpperCase() === 'BSB' ? 'BSB' : 'KJV';
    const verses = tr === 'KJV' ? kjv : await loadPassage(C, it.ref, 'bsb');
    return verses.length ? { text: joinPassage(verses), translation: tr } : null;
  }
  if (matchesPassage(it.text, kjv)) return { translation: 'KJV' };
  if (it.kind === 'xref') {
    try {
      if (!it.ref.includes('.')) return null;
    } catch (e) { return null; }
  }
  try {
    const bsb = await loadPassage(C, it.ref, 'bsb');
    if (matchesPassage(it.text, bsb)) return { translation: 'BSB' };
  } catch (e) { /* leave existing text unchanged */ }
  return null;
}

export function scriptureRef(it) {
  const label = it.label || it.ref || '';
  if (!label) return '';
  if (it.kind === 'verse' || it.kind === 'xref') {
    const tr = String(it.translation || '').toUpperCase();
    return tr ? label + ' (' + tr + ')' : (it.text ? label : label + ' (KJV)');
  }
  if (it.kind === 'fill-in') return label + ' (KJV)';
  return label;
}

export function validFill(it) {
  if (!it || it.kind !== 'fill-in' || !Array.isArray(it.segments) || !it.segments.length) return false;
  let blanks = 0;
  for (const seg of it.segments) {
    if (seg && seg.blank) {
      if (typeof seg.blank.KJV !== 'string' || !seg.blank.KJV.trim()) return false;
      blanks++;
    } else if (!seg || typeof seg.KJV !== 'string') return false;
  }
  return blanks > 0;
}

export function fillTokens(it, start = 1) {
  const tokens = [];
  let n = start;
  for (const seg of (it && it.segments) || []) {
    if (seg && seg.blank && seg.blank.KJV) {
      const answer = String(seg.blank.KJV);
        tokens.push({ blank: true, n: n++, answer, text: answer, punct: '' });
    } else if (seg && typeof seg.KJV === 'string') {
      const s = seg.KJV;
      if (!s) continue;
      const m = s.match(/^([.,;:!?]+)(?=\s|$)/);
      if (m && tokens.length && tokens[tokens.length - 1].blank) tokens[tokens.length - 1].punct = m[1];
      const rest = m && tokens.length && tokens[tokens.length - 1].blank ? s.slice(m[1].length) : s;
      for (const w of rest.trim().split(/\s+/).filter(Boolean)) tokens.push({ text: w });
    }
  }
  return tokens;
}

const escHtml = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fillHtml(tokens, reveal = false) {
  return tokens.map(t => {
    if (!t.blank) return escHtml(t.text);
    if (reveal) return '<sup>' + t.n + '</sup><mark class="dk2-fill-answer">' + escHtml(t.answer) + '</mark>' + escHtml(t.punct);
    return '<span class="dk2-fill-blank"><sup>' + t.n + '</sup><span style="min-width:' + Math.max(4, t.answer.length + 1) + 'ch"></span></span>' + escHtml(t.punct);
  }).join(' ');
}

function isPointText(it) { return it.kind === 'teaching-note'; }

/* Prepare a copy for one output. Never mutate the saved study. */
export function prepareOutput(study, output = 'handout', opts = {}) {
  const include = typeof opts.includeNotes === 'boolean' ? opts.includeNotes : notesFor(study, output);
  const items = Array.isArray(study.items) ? study.items : [];
  const result = [];
  let section = null;
  let point = 0;
  let blank = 1;
  const excludeSectionIds = new Set();

  for (const src of items) {
    const it = { ...src };
    if (it.kind === 'section') {
      section = src;
      result.push(it);
      if (!include) it.note = '';
      continue;
    }

    let numbered = false;
    if (section && section.numberedPoints && !it.margin) {
      if (section.pointGrouping ? (it.kind === 'verse' || (it.kind === 'fill-in' && it.generatedFill)) : isPointText(it)) {
        point++;
        numbered = true;
      }
    }

    if (it.kind === 'teaching-note') {
      const text = String(it.text || '').trim();
      if (!text) continue;
      if (numbered) {
        const nl = text.search(/\r?\n/);
        const head = (nl < 0 ? text : text.slice(0, nl)).trim();
        const rest = nl < 0 ? '' : text.slice(nl).trim();
        it.pointHeading = point + '. ' + (head || 'Point ' + point);
        it.text = include ? rest : '';
      } else if (!include) continue;
      if (!include) it.note = '';
      result.push(it);
      continue;
    }

    if (it.kind === 'fill-in') {
      if (!validFill(it)) continue;
      const toks = fillTokens(it, blank);
      it.fillTokens = toks;
      blank = toks.reduce((n, t) => t.blank ? t.n + 1 : n, blank);
      if (!include) it.note = '';
      result.push(it);
      continue;
    }

    const body = it.kind === 'word' ? (it.gloss || it.text || '') : (it.text || '');
    const meaningful = String(body).trim() || it.label || it.ref || it.code;
    if (!meaningful || ((it.kind === 'note' || it.kind === 'verse') && !String(body).trim())) continue;

    if (it.kind === 'note' && !include) continue;
    if ((it.kind === 'illustration' || it.kind === 'application') && !String(it.text || '').trim()) continue;
    if (numbered) it.pointHeading = point + '. ' + (it.label || it.ref || 'Point ' + point);
    if (!include) it.note = '';
    result.push(it);
  }

  if (output === 'leader' && include && Array.isArray(study.margins) && study.margins.length) {
    result.push({ id: '__margins__', kind: 'section', title: 'Margin thoughts', note: '', hl: [] });
    for (const m of study.margins) {
      const owner = items.find(x => x.ref && (x.ref === m.ref || x.ref.startsWith(m.ref + '-')));
      let label = owner ? String(owner.label || owner.ref).split(/[–—-]/)[0] : '';
      if (!label) {
        const [b, c, v] = String(m.ref || '').split('.');
        const names = { Gen:'Genesis',Exod:'Exodus',Lev:'Leviticus',Num:'Numbers',Deut:'Deuteronomy',Josh:'Joshua',Judg:'Judges',Ruth:'Ruth',
          '1Sam':'1 Samuel','2Sam':'2 Samuel','1Kgs':'1 Kings','2Kgs':'2 Kings','1Chr':'1 Chronicles','2Chr':'2 Chronicles',Ezra:'Ezra',Neh:'Nehemiah',
          Esth:'Esther',Job:'Job',Ps:'Psalm',Prov:'Proverbs',Eccl:'Ecclesiastes',Song:'Song of Solomon',Isa:'Isaiah',Jer:'Jeremiah',Lam:'Lamentations',
          Ezek:'Ezekiel',Dan:'Daniel',Hos:'Hosea',Joel:'Joel',Amos:'Amos',Obad:'Obadiah',Jonah:'Jonah',Mic:'Micah',Nah:'Nahum',Hab:'Habakkuk',
          Zeph:'Zephaniah',Hag:'Haggai',Zech:'Zechariah',Mal:'Malachi',Matt:'Matthew',Mark:'Mark',Luke:'Luke',John:'John',Acts:'Acts',Rom:'Romans',
          '1Cor':'1 Corinthians','2Cor':'2 Corinthians',Gal:'Galatians',Eph:'Ephesians',Phil:'Philippians',Col:'Colossians','1Thess':'1 Thessalonians',
          '2Thess':'2 Thessalonians','1Tim':'1 Timothy','2Tim':'2 Timothy',Titus:'Titus',Phlm:'Philemon',Heb:'Hebrews',Jas:'James','1Pet':'1 Peter',
          '2Pet':'2 Peter','1John':'1 John','2John':'2 John','3John':'3 John',Jude:'Jude',Rev:'Revelation' };
        label = (names[b] || b) + ' ' + c + ':' + v;
      }
      result.push({ id: m.id, kind: 'teaching-note', title: 'Margin thought · ' + label, text: m.text, note: '', hl: [] });
    }
  }

  // Omit unused template sections from every output.
  return result.filter((it, i) => {
    if (it.kind !== 'section' || !it.templateSection) return true;
    let j = i + 1;
    return j < result.length && result[j].kind !== 'section';
  });
}

export function emitStudy(type, detail) {
  try { if (typeof window !== 'undefined') window.lw?.ach?.emit?.(type, detail); }
  catch (e) { /* Achievements must never interrupt Study Desk. */ }
}
