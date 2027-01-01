/* Living Word — Premium Study Desk UI (desk2.js)
 * Shelf, Study Editor, Bulk Ref Parser, Sections, Long-Press Drag Reorder,
 * Tap-to-Highlight Words, Cover Scene Picker, Export Sheet, and Slides Mode.
 */
import { createSpeakerView } from './speaker-view.js?v=0.1.141-22d6d5e2';
import { EXPORT_TEMPLATES, exportStudyPdf, exportStudyImages, ExportError } from './desk-export.js?v=0.1.141-22d6d5e2';
import { localDate, formatDate, notesFor, defaultNotes, loadPassage, joinPassage, identifyPassage, scriptureRef, validFill, fillTokens, fillHtml, prepareOutput, emitStudy, matchesPassage } from './desk-common.js?v=0.1.141-22d6d5e2';

const SCTH = {
  'gen-1-creation':'creation','gen-2-eden':'eden','gen-4-cain-abel':'cain','gen-6-noah':'noah',
  'gen-11-babel':'babel','gen-12-call-of-abram':'call-of-abram','gen-18-19-sodom':'sodom',
  'gen-28-jacobs-ladder':'jacobs-ladder','gen-32-jacob-wrestles':'jacob-wrestles',
  'exod-14-red-sea':'redsea','1sam-17-david-goliath':'goliath','gen-22-abraham-isaac':'isaac',
  'gen-37-45-joseph':'joseph','exod-3-burning-bush':'burning-bush',
  'exod-7-12-plagues-passover':'plagues-passover','exod-19-32-sinai-golden-calf':'sinai-golden-calf',
  'matt-26-27-crucifixion':'crucifixion','john-20-resurrection':'resurrection',
  'acts-19-ephesus':'ephesus','luke-2-nativity':'nativity','dan-6-daniel':'daniel',
  'jonah-1-jonah':'jonah','josh-6-jericho':'jericho','josh-7-8-ai':'ai',
  'judg-13-16-samson':'samson','ruth-1-4-ruth':'ruth','1sam-1-3-samuel-call':'samuel-call',
  '1sam-16-david-anointed':'david-anointed','1kgs-3-8-solomon':'solomon',
  '1kgs-18-elijah-carmel':'elijah-carmel','esth-2-8-esther':'esther',
  'dan-3-fiery-furnace':'fiery-furnace','matt-3-4-baptism-temptation':'baptism-temptation',
  'matt-14-feeding-walking-water':'feeding-walking-water','john-11-lazarus':'lazarus',
  'acts-2-pentecost':'pentecost','acts-9-damascus-road':'damascus-road',
  'rev-21-new-jerusalem':'new-jerusalem','acts-16-philippi-prison':'philippi-prison',
  'acts-27-paul-shipwreck':'paul-shipwreck','judg-4-5-deborah':'deborah','judg-6-7-gideon':'gideon'
};

const BOOK_ALIASES = {
  gen:'Gen',genesis:'Gen',ge:'Gen',gn:'Gen',
  exod:'Exod',exodus:'Exod',ex:'Exod',exo:'Exod',
  lev:'Lev',leviticus:'Lev',le:'Lev',lv:'Lev',
  num:'Num',numbers:'Num',nu:'Num',nm:'Num',nb:'Num',
  deut:'Deut',deuteronomy:'Deut',de:'Deut',dt:'Deut',
  josh:'Josh',joshua:'Josh',jos:'Josh',jsh:'Josh',
  judg:'Judg',judges:'Judg',jdg:'Judg',jg:'Judg',jdgs:'Judg',
  ruth:'Ruth',ru:'Ruth',rth:'Ruth',
  '1sam':'1Sam','1samuel':'1Sam','isam':'1Sam','isamuel':'1Sam','1sa':'1Sam',
  '2sam':'2Sam','2samuel':'2Sam','iisam':'2Sam','iisamuel':'2Sam','2sa':'2Sam',
  '1kgs':'1Kgs','1kings':'1Kgs','ikgs':'1Kgs','ikings':'1Kgs','1ki':'1Kgs','1k':'1Kgs',
  '2kgs':'2Kgs','2kings':'2Kgs','iikgs':'2Kgs','iikings':'2Kgs','2ki':'2Kgs','2k':'2Kgs',
  '1chr':'1Chr','1chronicles':'1Chr','ichr':'1Chr','ichronicles':'1Chr','1ch':'1Chr',
  '2chr':'2Chr','2chronicles':'2Chr','iichr':'2Chr','iichronicles':'2Chr','2ch':'2Chr',
  ezra:'Ezra',ezr:'Ezra',
  neh:'Neh',nehemiah:'Neh',ne:'Neh',
  esth:'Esth',esther:'Esth',est:'Esth',es:'Esth',
  job:'Job',jb:'Job',
  ps:'Ps',psa:'Ps',psalm:'Ps',psalms:'Ps',pss:'Ps',
  prov:'Prov',proverbs:'Prov',pro:'Prov',pr:'Prov',prv:'Prov',
  eccl:'Eccl',ecclesiastes:'Eccl',ecc:'Eccl',ec:'Eccl',qoh:'Eccl',
  song:'Song',songofsolomon:'Song',songofsongs:'Song',sos:'Song',ss:'Song',cant:'Song',canticles:'Song',
  isa:'Isa',isaiah:'Isa',is:'Isa',
  jer:'Jer',jeremiah:'Jer',je:'Jer',jr:'Jer',
  lam:'Lam',lamentations:'Lam',la:'Lam',
  ezek:'Ezek',ezekiel:'Ezek',eze:'Ezek',ezk:'Ezek',
  dan:'Dan',daniel:'Dan',da:'Dan',dn:'Dan',
  hos:'Hos',hosea:'Hos',ho:'Hos',
  joel:'Joel',jl:'Joel',
  amos:'Amos',am:'Amos',
  obad:'Obad',obadiah:'Obad',ob:'Obad',
  jonah:'Jonah',jon:'Jonah',jnh:'Jonah',
  mic:'Mic',micah:'Mic',mi:'Mic',
  nah:'Nah',nahum:'Nah',na:'Nah',
  hab:'Hab',habakkuk:'Hab',hb:'Hab',
  zeph:'Zeph',zephaniah:'Zeph',zep:'Zeph',zp:'Zeph',
  hag:'Hag',haggai:'Hag',hg:'Hag',
  zech:'Zech',zechariah:'Zech',zec:'Zech',zc:'Zech',
  mal:'Mal',malachi:'Mal',ml:'Mal',
  matt:'Matt',matthew:'Matt',mat:'Matt',mt:'Matt',
  mark:'Mark',mrk:'Mark',mk:'Mark',mr:'Mark',
  luke:'Luke',luk:'Luke',lk:'Luke',
  john:'John',joh:'John',jn:'John',jhn:'John',
  acts:'Acts',act:'Acts',ac:'Acts',
  rom:'Rom',romans:'Rom',ro:'Rom',rm:'Rom',
  '1cor':'1Cor','1corinthians':'1Cor','icor':'1Cor','icorinthians':'1Cor','1co':'1Cor',
  '2cor':'2Cor','2corinthians':'2Cor','iicor':'2Cor','iicorinthians':'2Cor','2co':'2Cor',
  gal:'Gal',galatians:'Gal',ga:'Gal',
  eph:'Eph',ephesians:'Eph',ep:'Eph',
  phil:'Phil',philippians:'Phil',php:'Phil',pp:'Phil',
  col:'Col',colossians:'Col',co:'Col',
  '1thess':'1Thess','1thessalonians':'1Thess','ithess':'1Thess','1th':'1Thess','1thes':'1Thess',
  '2thess':'2Thess','2thessalonians':'2Thess','iithess':'2Thess','2th':'2Thess','2thes':'2Thess',
  '1tim':'1Tim','1timothy':'1Tim','itim':'1Tim','1ti':'1Tim',
  '2tim':'2Tim','2timothy':'2Tim','iitim':'2Tim','2ti':'2Tim',
  titus:'Titus',tit:'Titus',ti:'Titus',
  phlm:'Phlm',philemon:'Phlm',phm:'Phlm',pm:'Phlm',
  heb:'Heb',hebrews:'Heb',he:'Heb',
  jas:'Jas',james:'Jas',jam:'Jas',jm:'Jas',
  '1pet':'1Pet','1peter':'1Pet','ipet':'1Pet','1pe':'1Pet','1pt':'1Pet',
  '2pet':'2Pet','2peter':'2Pet','iipet':'2Pet','2pe':'2Pet','2pt':'2Pet',
  '1john':'1John','1jn':'1John','1jo':'1John','ijohn':'1John','1jhn':'1John',
  '2john':'2John','2jn':'2John','2jo':'2John','iijohn':'2John','2jhn':'2John',
  '3john':'3John','3jn':'3John','3jo':'3John','iiijohn':'3John','3jhn':'3John',
  jude:'Jude',jud:'Jude',jd:'Jude',
  rev:'Rev',revelation:'Rev',revelations:'Rev',revelationofjohn:'Rev',re:'Rev',rv:'Rev'
};

const SINGLE_CH_BOOKS = new Set(['Obad', 'Phlm', '2John', '3John', 'Jude']);
const KIND_LABEL = {
  illustration: 'Illustration', application: 'Application',
  verse: 'Verse', word: 'Word', xref: 'Cross-ref', note: 'Note',
  'teaching-note': 'Teaching note', 'fill-in': 'Fill-in', section: 'Section',
  person: 'Person', place: 'Place', topic: 'Topic'
};

const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke-linecap="round"/></svg>';

const SCROLL_MEM = new Map();
let activeSeriesFilter = '__all__';
let activeAddTab = 'search';
let highlightItemId = null;
let openMenuItemId = null;
let editingNoteItemId = null;
let lastDeskRouteKey = '';
let slidesCleanup = null;
class LastSections extends Map {
  set(id, value) {
    super.set(id, value);
    persistLastSection(id, value);
    return this;
  }
  delete(id) {
    super.delete(id);
    persistLastSection(id, '');
    return true;
  }
}

function nextSunday(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const add = (7 - x.getDay()) % 7 || 7;
  x.setDate(x.getDate() + add);
  const m = String(x.getMonth() + 1).padStart(2, '0'), day = String(x.getDate()).padStart(2, '0');
  return x.getFullYear() + '-' + m + '-' + day;
}
function copyStudyName(name, studies) {
  const base = String(name || 'Study').replace(/(?: \(Copy(?: \d+)?\))+$/g, '').trim() || 'Study';
  const names = new Set((studies || []).map(s => s.name));
  if (!names.has(base + ' (Copy)')) return base + ' (Copy)';
  let n = 2;
  while (names.has(base + ' (Copy ' + n + ')')) n++;
  return base + ' (Copy ' + n + ')';
}

function persistLastSection(id, value) {
  try {
    const d = JSON.parse(localStorage.getItem('lw_study_desk') || 'null');
    const s = d && Array.isArray(d.studies) && d.studies.find(x => x.id === id);
    if (s && s.lastSection !== value) {
      s.lastSection = value;
      localStorage.setItem('lw_study_desk', JSON.stringify(d));
    }
  } catch (e) { /* Keep the in-memory choice if storage is unavailable. */ }
}
const addTargets = new LastSections();
const bulkDrafts = new Map();
const bulkBusy = new Set();

function sameRange(a, b) {
  const norm = x => String(x || '').replace(/-(\d+)$/, (m, end) => {
    const start = String(x || '').split('-')[0].split('.')[2];
    return start === end ? '' : m;
  });
  return norm(a) === norm(b);
}

function rememberBulk(sec, studyId) {
  const ta = sec.querySelector('#dk2-bulk-in');
  if (ta) {
    if (ta.value.trim()) bulkDrafts.set(studyId, ta.value);
    else bulkDrafts.delete(studyId);
  }
}

function uid(prefix = 'i') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function migrateDeskState(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.studies) || !d.studies.length) {
    return {
      v: 2,
      activeId: 'default',
      footerChurch: '',
      footerLogo: '',
      studies: [{
        id: 'default', name: 'Current Study', subtitle: '', date: nextSunday(),
        speaker: '', series: '', coverSceneId: '', updated: Date.now(), items: []
      }]
    };
  }
  const studies = d.studies.map(s => ({
    ...s,
    id: s.id || uid('s'),
    name: String(s.name || 'Untitled Study'),
    subtitle: String(s.subtitle || ''),
    date: String(s.date || (!(Array.isArray(s.items) && s.items.some(it => it && it.kind !== 'section')) && (s.id === 'default' || !s.id) ? nextSunday() : '')),
    speaker: String(s.speaker || ''),
    series: String(s.series || ''),
    coverSceneId: String(s.coverSceneId || ''),
    updated: Number(s.updated) || Date.now(),
    items: Array.isArray(s.items) ? s.items.map(it => ({
      ...it,
      id: it.id || uid('i'),
      note: typeof it.note === 'string' ? it.note : '',
      hl: Array.isArray(it.hl) ? it.hl : []
    })) : []
  }));
  const activeId = studies.some(s => s.id === d.activeId) ? d.activeId : studies[0].id;
  return {
    ...d,
    v: 2,
    activeId,
    footerChurch: String(d.footerChurch || ''),
    footerLogo: String(d.footerLogo || ''),
    studies
  };
}

const FULL_ART = {
  "gen-1-creation": "art/d1-light.jpg",
  "gen-2-eden": "art/eden/e2-garden.jpg",
  "gen-4-cain-abel": "art/cain/c1-p.jpg",
  "gen-6-noah": "art/noah/n10-rainbow-p.jpg",
  "gen-11-babel": "art/babel/k3-tower.jpg",
  "gen-12-call-of-abram": "art/abram/ab1-ur.jpg",
  "gen-18-19-sodom": "art/sodom/sd4-plead.jpg",
  "gen-28-jacobs-ladder": "art/ladder/jl3-stairway.jpg",
  "gen-32-jacob-wrestles": "art/peniel/pn3-hold.jpg",
  "exod-14-red-sea": "art/redsea/r3-standstill.jpg",
  "1sam-17-david-goliath": "art/goliath/dg1-elah.jpg",
  "gen-22-abraham-isaac": "art/isaac/ai1-lamb.jpg",
  "gen-37-45-joseph": "art/joseph/jo1-coat.jpg",
  "exod-3-burning-bush": "art/bush/bb2-burning.jpg",
  "exod-7-12-plagues-passover": "art/plagues/pp10-doorposts.jpg",
  "exod-19-32-sinai-golden-calf": "art/sinai/sg11-broken.jpg",
  "matt-26-27-crucifixion": "art/passion/cx6-centurion.jpg",
  "john-20-resurrection": "art/resurrection/rz1-dawn.jpg",
  "acts-19-ephesus": "art/ephesus/ep5-riot.jpg",
  "luke-2-nativity": "art/nativity/nat2-manger.jpg",
  "dan-6-daniel": "art/daniel/dan-6-daniel-b1.jpg",
  "jonah-1-jonah": "art/jonah/jonah-1-jonah-b1.jpg",
  "josh-6-jericho": "art/jericho/josh-6-jericho-b1.jpg",
  "josh-7-8-ai": "art/ai/josh-7-8-ai-b1.jpg",
  "judg-13-16-samson": "art/samson/judg-13-16-samson-b1.jpg",
  "ruth-1-4-ruth": "art/ruth/ruth-1-4-ruth-b1.jpg",
  "1sam-1-3-samuel-call": "art/samuel-call/1sam-1-3-samuel-call-b10.jpg",
  "1sam-16-david-anointed": "art/david-anointed/1sam-16-david-anointed-b6.jpg",
  "1kgs-3-8-solomon": "art/solomon/solomon-b10.jpg",
  "1kgs-18-elijah-carmel": "art/elijah-carmel/elijah-carmel-b10.jpg",
  "esth-2-8-esther": "art/esther/esther-b6.jpg",
  "dan-3-fiery-furnace": "art/fiery-furnace/fiery-furnace-b9.jpg",
  "matt-3-4-baptism-temptation": "art/baptism-temptation/baptism-temptation-b3.jpg",
  "matt-14-feeding-walking-water": "art/feeding-walking-water/feeding-walking-water-b6.jpg",
  "john-11-lazarus": "art/lazarus/lazarus-b10.jpg",
  "acts-2-pentecost": "art/pentecost/pentecost-b2.jpg",
  "acts-9-damascus-road": "art/damascus-road/damascus-road-b2.jpg",
  "rev-21-new-jerusalem": "art/new-jerusalem/new-jerusalem-b2.jpg",
  "acts-16-philippi-prison": "art/philippi-prison/philippi-prison-b4.jpg",
  "acts-27-paul-shipwreck": "art/paul-shipwreck/paul-shipwreck-b6.jpg",
  "judg-4-5-deborah": "art/deborah/judg-4-5-deborah-b2.jpg",
  "judg-6-7-gideon": "art/gideon/judg-6-7-gideon-b1.jpg"
};

function sceneThumbUrl(sceneId) {
  if (!sceneId) return '';
  const slug = SCTH[sceneId];
  return slug ? 'art/thumbs/' + slug + '.jpg' : '';
}

function sceneArtUrl(sceneId) {
  if (!sceneId) return '';
  const art = FULL_ART[sceneId];
  if (art === 'art/feeding-walking-water/feeding-walking-water-b6.jpg') return art + '?v=629584e1';
  return art || sceneThumbUrl(sceneId);
}

function getReadyScenes(C) {
  const list = (typeof C.SCENES === 'function' ? C.SCENES() : []) || [];
  return list.filter(sc => sc && sc.status === 'ready' && SCTH[sc.id]);
}

function suggestScenesForStudy(study, scenes) {
  const bookHits = new Set();
  const textBag = [study.name, study.subtitle, study.series];
  for (const it of study.items || []) {
    if (it.ref) bookHits.add(String(it.ref).split('.')[0]);
    if (it.title) textBag.push(it.title);
    if (it.text) textBag.push(it.text.slice(0, 120));
    if (it.note) textBag.push(it.note);
  }
  const tokens = new Set(
    textBag.join(' ').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2)
  );
  const scored = scenes.map(sc => {
    let score = 0;
    for (const r of sc.ranges || []) {
      if (bookHits.has(r[0])) score += 10;
    }
    const scWords = String(sc.title || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
    for (const w of scWords) {
      if (w.length > 2 && tokens.has(w)) score += 4;
    }
    if (study.coverSceneId === sc.id) score += 2;
    return { sc, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.filter(x => x.score > 0).slice(0, 6).map(x => x.sc);
}

/* ==================== Bulk Reference Parser ==================== */
function normalizeBookKey(raw) {
  return String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function parseBulkRefTokens(input) {
  const results = [];
  const invalid = [];
  const raw = String(input || '').trim();
  if (!raw) return { results, invalid };

  // Split by semicolons or newlines first; within each segment, commas may separate continuation refs
  const chunks = raw.split(/[;\n]+/).map(s => s.trim()).filter(Boolean);
  let lastBook = null;
  let lastChapter = null;

  for (const chunk of chunks) {
    const parts = chunk.split(',').map(s => s.trim()).filter(Boolean);
    for (const part of parts) {
      // Match full ref: [Book] [ch]:[v1](-[v2])? OR single-chapter [Book] [v1](-[v2])?
      const fullM = part.match(/^([1-3]?\s*[A-Za-z][A-Za-z.\s]*?)\s+(\d+)(?:\s*:\s*(\d+)(?:\s*[–—-]\s*(\d+))?)?$/);
      if (fullM) {
        const bkRaw = fullM[1].trim();
        const bkId = BOOK_ALIASES[normalizeBookKey(bkRaw)];
        if (!bkId) {
          invalid.push({ raw: part, reason: 'Unknown book "' + bkRaw + '"' });
          continue;
        }
        let ch = parseInt(fullM[2], 10);
        let v1 = fullM[3] ? parseInt(fullM[3], 10) : null;
        let v2 = fullM[4] ? parseInt(fullM[4], 10) : v1;
        if (v1 === null) {
          if (SINGLE_CH_BOOKS.has(bkId)) {
            v1 = ch; v2 = ch; ch = 1;
          } else {
            lastBook = bkId;
            lastChapter = ch;
            results.push({ b: bkId, c: ch, v1: 1, v2: 1, whole: true, raw: part });
            continue;
          }
        }
        if (v2 < v1) {
          invalid.push({ raw: part, reason: 'End verse before start verse' });
          continue;
        }
        lastBook = bkId;
        lastChapter = ch;
        results.push({ b: bkId, c: ch, v1, v2, raw: part });
        continue;
      }

      // Match continuation chapter:verse(-verse) e.g. "5:14" or "5:14-16"
      const chvM = part.match(/^(\d+)\s*:\s*(\d+)(?:\s*[–—-]\s*(\d+))?$/);
      if (chvM && lastBook) {
        const ch = parseInt(chvM[1], 10);
        const v1 = parseInt(chvM[2], 10);
        const v2 = chvM[3] ? parseInt(chvM[3], 10) : v1;
        if (v2 < v1) { invalid.push({ raw: part, reason: 'End verse before start verse' }); continue; }
        lastChapter = ch;
        results.push({ b: lastBook, c: ch, v1, v2, raw: part });
        continue;
      }

      // Match continuation verse(-verse) e.g. "14" or "14-16"
      const vOnlyM = part.match(/^(\d+)(?:\s*[–—-]\s*(\d+))?$/);
      if (vOnlyM && lastBook && lastChapter) {
        const v1 = parseInt(vOnlyM[1], 10);
        const v2 = vOnlyM[2] ? parseInt(vOnlyM[2], 10) : v1;
        if (v2 < v1) { invalid.push({ raw: part, reason: 'End verse before start verse' }); continue; }
        results.push({ b: lastBook, c: lastChapter, v1, v2, raw: part });
        continue;
      }

      invalid.push({ raw: part, reason: 'Could not read reference' });
    }
  }
  return { results, invalid };
}

async function resolveBulkRefs(C, input) {
  const { results, invalid } = parseBulkRefTokens(input);
  const validItems = [];
  const errors = [...invalid];

  for (const r of results) {
    if (/^\d/.test(r.raw) && (r.raw.includes(':') ? /^\d+\s*:/.test(r.raw) : /^\d+\s*(?:[–—-]|$)/.test(r.raw))) {
      r.raw = r.b + ' ' + (r.raw.includes(':') ? r.raw : (SINGLE_CH_BOOKS.has(r.b) && r.c === 1 ? r.raw : r.c + ':' + r.raw));
    }
    try {
      const book = await C.loadBook('kjv', r.b);
      const chArr = book && book.ch && book.ch[r.c - 1];
      if (!chArr) {
        errors.push({ raw: r.raw, reason: 'Chapter ' + r.c + ' not found' });
        continue;
      }
      if (r.whole) { r.v1 = 1; r.v2 = chArr.length; }
      if (r.v1 < 1 || r.v2 > chArr.length) {
        errors.push({ raw: r.raw, reason: 'Verse out of range (1–' + chArr.length + ')' });
        continue;
      }
      const parts = [];
      for (let v = r.v1; v <= r.v2; v++) {
        const txt = String(chArr[v - 1] || '').trim();
        parts.push(r.v2 > r.v1 ? v + ' ' + txt : txt);
      }
      const refKey = r.b + '.' + r.c + '.' + r.v1 + (r.v2 > r.v1 ? '-' + r.v2 : '');
      const label = r.whole
        ? C.refLabel(r.b, r.c, 1).replace(/:1$/, '')
        : C.refLabel(r.b, r.c, r.v1) + (r.v2 > r.v1 ? '–' + r.v2 : '');
      validItems.push({
        kind: 'verse',
        ref: refKey,
        label,
        text: parts.join(' '),
        translation: 'KJV',
        rangeEnd: r.v2 > r.v1 ? r.v2 : undefined
      });
    } catch (e) {
      errors.push({ raw: r.raw, reason: 'Could not load book' });
    }
  }
  return { validItems, errors };
}

function renderHighlightedWordsHtml(text, hlArr, esc) {
  const hlSet = new Set(Array.isArray(hlArr) ? hlArr : []);
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  return words.map((w, i) => '<span class="dk2-w' + (hlSet.has(i) ? ' on' : '') + '" data-wi="' + i + '">' + esc(w) + '</span>').join(' ');
}

function copyToClipboard(C, text, msg = 'Copied') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => C.toast(msg)).catch(() => C.toast('Could not copy'));
  } else {
    C.toast('Clipboard unavailable');
  }
}

function rememberScroll() {
  if (lastDeskRouteKey) SCROLL_MEM.set(lastDeskRouteKey, window.scrollY || 0);
}

function restoreScroll(key) {
  const y = SCROLL_MEM.get(key) || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}

/* ---------- Navigation, dialogs, and hydration ---------- */
function previousDeskHash() {
  const st = history.state || {};
  return st.deskPrev || null;
}

function navigateReplace(hash) {
  if ((location.hash || '#/') === hash) return;
  window.__lwDeskReplace = previousDeskHash();
  location.replace(hash);
}

function backToShelf() {
  const prev = previousDeskHash();
  if (prev === '#/desk' || prev === '#/study-desk') history.back();
  else navigateReplace('#/desk');
}

function openDialog(title, body, cls = '') {
  const bg = document.createElement('div');
  bg.className = 'dk2-modal-bg';
  bg.innerHTML = '<div class="dk2-modal ' + cls + '" role="dialog" aria-modal="true" aria-label="' + String(title).replace(/"/g, '&quot;') + '">'
    + '<button type="button" class="dk2-modal-x" data-mclose aria-label="Close">' + X_SVG + '</button>'
    + '<div class="dk2-modal-hd"><h3>' + title + '</h3></div>' + body + '</div>';
  window.LWOverlay?.mount(bg);
  document.body.appendChild(bg);
  bg.addEventListener('click', e => {
    if (e.target === bg || e.target.closest('[data-mclose]')) bg.remove();
  });
  return bg;
}

let undoTimer = 0;
function undoToast(message, undo) {
  document.querySelector('.dk2-undo')?.remove();
  clearTimeout(undoTimer);
  const el = document.createElement('div');
  el.className = 'dk2-undo';
  el.setAttribute('role', 'status');
  const span = document.createElement('span');
  span.textContent = message;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dk2-btn gold'; b.textContent = 'Undo';
  b.addEventListener('click', () => { el.remove(); clearTimeout(undoTimer); undo(); });
  el.append(span, b);
  document.body.appendChild(el);
  undoTimer = setTimeout(() => el.remove(), 8000);
}

let studyTemplatesPromise = null;
function loadStudyTemplates() {
  if (!studyTemplatesPromise) {
    studyTemplatesPromise = fetch('data/study-desk-templates.json').then(r => {
      if (!r.ok) throw new Error('Could not load study templates');
      return r.json();
    }).catch(e => { studyTemplatesPromise = null; throw e; });
  }
  return studyTemplatesPromise;
}

let hydrationPromise = null;
async function hydrateDesk(C, api) {
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    const d = api.getState();
    const changes = [];
    for (const s of d.studies) {
      for (const it of s.items) {
        if (!['verse', 'xref'].includes(it.kind) || (it.translation && String(it.text || '').trim())) continue;
        try {
          const change = await identifyPassage(C, it);
          if (change) changes.push({ sid: s.id, id: it.id, ref: it.ref, text: it.text, change });
        } catch (e) { /* keep the saved item */ }
      }
    }
    if (!changes.length) return false;
    const cur = api.getState();
    let changed = false;
    for (const c of changes) {
      const it = cur.studies.find(s => s.id === c.sid)?.items.find(x => x.id === c.id);
      if (it && it.ref === c.ref && it.text === c.text) { Object.assign(it, c.change); changed = true; }
    }
    if (changed) api.saveState(cur);
    return changed;
  })().finally(() => { hydrationPromise = null; });
  return hydrationPromise;
}

function sectionEnd(items, sectionId) {
  if (!sectionId) return items.length;
  const i = items.findIndex(x => x.id === sectionId && x.kind === 'section');
  if (i < 0) return items.length;
  let j = i + 1;
  while (j < items.length && items[j].kind !== 'section') j++;
  return j;
}

window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const mods = document.querySelectorAll('.dk2-modal-bg');
  if (mods.length) {
    e.preventDefault(); e.stopImmediatePropagation();
    mods[mods.length - 1].remove();
    return;
  }
  const menu = document.querySelector('.dk2-editor .dk2-menu');
  if (menu) {
    e.preventDefault(); e.stopImmediatePropagation();
    openMenuItemId = null;
    menu.remove();
  }
}, true);

window.addEventListener('hashchange', () => {
  if (slidesCleanup && !/^#\/(?:study-)?desk\/slides\//.test(location.hash)) {
    slidesCleanup(); slidesCleanup = null;
  }
  document.querySelectorAll('.dk2-modal-bg').forEach(m => m.remove());
});

let deskReplacing = undefined;
function recordDeskEntry() {
  // app.js records the previous screen on each history entry.
}

function goBackOneStep(fallbackHash) {
  if (history.length > 1) {
    history.back();
  } else {
    location.hash = fallbackHash;
  }
}

/* ==================== Main Entry Point ==================== */
export function renderDesk2(C, api) {
  if (slidesCleanup) { slidesCleanup(); slidesCleanup = null; }
  rememberScroll();
  recordDeskEntry();

  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const sub = parts[1] || '';
  const arg = decodeURIComponent(parts[2] || '');

  let result;
  if (sub === 'slides' && arg) {
    lastDeskRouteKey = 'slides:' + arg;
    result = renderSlidesMode(C, api, arg);
  } else if (sub === 'study' && arg) {
    lastDeskRouteKey = 'study:' + arg;
    result = renderStudyEditor(C, api, arg);
  } else {
    lastDeskRouteKey = 'shelf';
    result = renderShelf(C, api);
  }
  const here = location.hash;
  hydrateDesk(C, api).then(changed => {
    if (!changed || location.hash !== here) return;
    if (sub === 'slides' && arg) {
      document.dispatchEvent(new CustomEvent('lw-desk-hydrated'));
    } else if (sub === 'study' && arg) {
      const list = C.view.querySelector('#dk2-list');
      const st = api.getState().studies.find(x => x.id === arg);
      if (list && st) {
        // Refresh only verse labels and empty text; preserve anything being edited.
        st.items.forEach((it, idx) => {
          if (it.kind !== 'verse' && it.kind !== 'xref') return;
          const card = [...list.children].find(el => el.dataset.id === it.id);
          if (card && !card.contains(document.activeElement)) card.outerHTML = renderCardHtml(it, idx, st.items.length, C.esc);
        });
      }
    }
  }).catch(e => console.error(e));
  return result;
}

/* ==================== Study Shelf ==================== */
function renderShelf(C, api) {
  const esc = C.esc;
  const d = api.getState();
  const lastRead = C.Store.get('lw.last') || 'Gen/1';

  const seriesNames = [...new Set(d.studies.map(s => (s.series || '').trim()).filter(Boolean))].sort();
  const hasStandalone = d.studies.some(s => !(s.series || '').trim());
  if (activeSeriesFilter !== '__all__' && activeSeriesFilter !== '__standalone__' && !seriesNames.includes(activeSeriesFilter)) {
    activeSeriesFilter = '__all__';
  }

  const filtered = d.studies.filter(s => {
    const ser = (s.series || '').trim();
    if (activeSeriesFilter === '__all__') return true;
    if (activeSeriesFilter === '__standalone__') return !ser;
    return ser === activeSeriesFilter;
  });

  // Group by series if viewing all and any series exist
  const groups = [];
  if (activeSeriesFilter === '__all__' && seriesNames.length) {
    for (const ser of seriesNames) {
      const list = filtered.filter(s => (s.series || '').trim() === ser);
      if (list.length) groups.push({ title: ser, studies: list });
    }
    const solo = filtered.filter(s => !(s.series || '').trim());
    if (solo.length) groups.push({ title: 'Individual Studies', studies: solo });
  } else {
    groups.push({ title: activeSeriesFilter === '__all__' ? 'Your Studies' : (activeSeriesFilter === '__standalone__' ? 'Individual Studies' : activeSeriesFilter), studies: filtered });
  }

  const pillsHtml = seriesNames.length ? (
    '<div class="dk2-series-bar" role="tablist" aria-label="Filter by series">'
    + '<button type="button" class="dk2-pill' + (activeSeriesFilter === '__all__' ? ' on' : '') + '" data-ser="__all__">All (' + d.studies.length + ')</button>'
    + seriesNames.map(ser => '<button type="button" class="dk2-pill' + (activeSeriesFilter === ser ? ' on' : '') + '" data-ser="' + esc(ser) + '">' + esc(ser) + '</button>').join('')
    + (hasStandalone ? '<button type="button" class="dk2-pill' + (activeSeriesFilter === '__standalone__' ? ' on' : '') + '" data-ser="__standalone__">Individual</button>' : '')
    + '</div>'
  ) : '';

  const cardHtml = st => {
    const art = sceneArtUrl(st.coverSceneId);
    const bgStyle = art ? ' style="background-image:url(' + esc(art) + ')"' : '';
    const count = (st.items || []).filter(i => i.kind !== 'section').length;
    const shareRefs = (st.items || []).filter(i => (i.kind === 'verse' || i.kind === 'xref') && i.ref).slice(0, 3).map(i => String(i.ref));
    const dateStr = formatDate(st.date || Number(st.updated) || Date.now(), true);
    return '<article class="dk2-scard" data-sid="' + esc(st.id) + '">'
      + '<a class="dk2-scard-cover" href="#/desk/study/' + encodeURIComponent(st.id) + '"' + bgStyle + '>'
      + '<div class="dk2-scard-cover-in">'
      + (st.series ? '<span class="dk2-scard-series">' + esc(st.series) + '</span>' : '')
      + '<h3 class="dk2-scard-title">' + esc(st.name) + '</h3>'
      + (st.subtitle ? '<p class="dk2-scard-sub">' + esc(st.subtitle) + '</p>' : '')
      + '</div></a>'
      + '<div class="dk2-scard-foot">'
      + '<span class="dk2-scard-meta">' + count + (count === 1 ? ' item' : ' items') + ' · ' + esc(dateStr) + '</span>'
      + '<div class="dk2-scard-acts">'
      + '<button type="button" class="dk2-btn desk-share" data-lt-share="' + esc(JSON.stringify(shareRefs)) + '" aria-label="Share ' + esc(st.name) + ' scriptures" title="Share">' + '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>' + '</button>'
      + '<a class="dk2-btn" href="#/desk/slides/' + encodeURIComponent(st.id) + '" aria-label="Open Slides">Slides</a>'
      + '<button type="button" class="dk2-btn" data-dup="' + esc(st.id) + '">Duplicate</button>'
      + (d.studies.length > 1 ? '<button type="button" class="dk2-btn danger" data-del="' + esc(st.id) + '" aria-label="Delete study">Delete</button>' : '')
      + '</div></div></article>';
  };

  const groupsHtml = groups.map(g =>
    '<section class="dk2-series-group">'
    + '<div class="dk2-series-hd"><h2>' + esc(g.title) + '</h2><span>' + g.studies.length + '</span></div>'
    + '<div class="dk2-shelf-grid">' + g.studies.map(cardHtml).join('') + '</div>'
    + '</section>'
  ).join('');

  C.view.innerHTML = '<section class="dk2-page dk2-shelf">'
    + '<div class="dk2-head-row dk2-sticky">'
    + '<div><p class="dk2-eyebrow">Study Shelf</p><h1 class="dk2-title">Study Desk</h1></div>'
    + '<button type="button" class="dk2-btn gold" data-new-study>+ New study</button>'
    + '<button type="button" class="dk2-xclose" data-dk-close aria-label="Close">' + X_SVG + '</button>'
    + '</div>'
    + pillsHtml
    + groupsHtml
    + '</section>';

  document.title = 'Study Desk · Living Word';
  restoreScroll('shelf');

  const sec = C.view.querySelector('.dk2-shelf');
  sec.addEventListener('click', e => {
    if (e.target.closest('[data-dk-close]')) {
      goBackOneStep('#/read/' + lastRead);
      return;
    }
    const serBtn = e.target.closest('[data-ser]');
    if (serBtn) {
      activeSeriesFilter = serBtn.dataset.ser;
      renderShelf(C, api);
      return;
    }
    if (e.target.closest('[data-new-study]')) {
      openNewStudy(C, api);
      return;
    }
    const dupBtn = e.target.closest('[data-dup]');
    if (dupBtn) {
      const state = api.getState();
      const orig = state.studies.find(x => x.id === dupBtn.dataset.dup);
      if (!orig) return;
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = uid('s');
      copy.name = copyStudyName(orig.name, state.studies);
      copy.updated = Date.now();
      const copiedIds = new Map();
      copy.items = (copy.items || []).map(it => {
        const id = uid('i');
        copiedIds.set(it.id, id);
        return { ...it, id };
      });
      copy.items.forEach(it => { if (it.parentId && copiedIds.has(it.parentId)) it.parentId = copiedIds.get(it.parentId); });
      delete copy.planKey;
      state.studies.unshift(copy);
      state.activeId = copy.id;
      api.saveState(state);
      emitStudy('study:created', { id: copy.id });
      C.toast('Duplicated study');
      renderShelf(C, api);
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const state = api.getState();
      if (state.studies.length <= 1) return;
      const index = state.studies.findIndex(x => x.id === delBtn.dataset.del);
      if (index < 0) return;
      const [removed] = state.studies.splice(index, 1);
      const wasActive = state.activeId === removed.id;
      if (!state.studies.some(x => x.id === state.activeId)) state.activeId = state.studies[0].id;
      api.saveState(state);
      renderShelf(C, api);
      undoToast('Deleted “' + removed.name + '”', () => {
        const cur = api.getState();
        if (!cur.studies.some(x => x.id === removed.id)) cur.studies.splice(Math.min(index, cur.studies.length), 0, removed);
        if (wasActive) cur.activeId = removed.id;
        api.saveState(cur);
        if (/^#\/(?:study-)?desk\/?$/.test(location.hash)) renderShelf(C, api);
      });
    }
  });
}

async function openNewStudy(C, api) {
  const esc = C.esc;
  const bg = openDialog('New study', '<div class="dk2-new-choices"><p class="dim">Loading templates…</p></div>');
  let data;
  try { data = await loadStudyTemplates(); }
  catch (e) { data = { templates: [], defaultTemplate: '' }; }
  if (!bg.isConnected) return;
  let selected = data.defaultTemplate || '';
  const draw = () => {
    bg.querySelector('.dk2-new-choices').innerHTML =
      '<div class="dk2-tpl-grid dk2-study-tpl">'
      + data.templates.map(t => '<button type="button" class="dk2-tpl' + (selected === t.id ? ' on' : '') + '" data-study-tpl="' + esc(t.id) + '" aria-pressed="' + (selected === t.id) + '"><b>' + esc(t.name) + '</b><small>' + esc(t.description) + '</small><small>' + esc(t.sections.map(s => s.title).join(' · ')) + '</small></button>').join('')
      + '<button type="button" class="dk2-tpl' + (!selected ? ' on' : '') + '" data-study-tpl="" aria-pressed="' + !selected + '"><b>Blank study</b><small>Start with no sections.</small></button>'
      + '</div><div class="dk2-exp-acts"><button type="button" class="dk2-btn gold" data-create-study>Create study</button></div>';
  };
  draw();
  bg.addEventListener('click', e => {
    const choice = e.target.closest('[data-study-tpl]');
    if (choice) { selected = choice.dataset.studyTpl; draw(); return; }
    if (!e.target.closest('[data-create-study]')) return;
    e.stopPropagation();
    const state = api.getState();
    const t = data.templates.find(x => x.id === selected);
    const date = nextSunday();
    const now = Date.now();
    const ns = {
      id: uid('s'),
      name: '',
      subtitle: '', date, speaker: '',
      series: activeSeriesFilter !== '__all__' && activeSeriesFilter !== '__standalone__' ? activeSeriesFilter : '',
      coverSceneId: '', updated: now, items: []
    };
    if (t) {
      ns.studyTemplate = t.id;
      ns.items = t.sections.map(sec => ({
        id: uid('sec'), kind: 'section', title: sec.title, hint: sec.hint || '',
        suggestedBlocks: [...(sec.suggestedBlocks || [])], numberedPoints: !!sec.numberedPoints,
        ...(sec.pointGrouping ? { pointGrouping: sec.pointGrouping } : {}),
        templateSection: true, sceneId: '', added: now, note: '', hl: []
      }));
    }
    state.studies.unshift(ns);
    state.activeId = ns.id;
    api.saveState(state);
    emitStudy('study:created', { id: ns.id });
    bg.remove();
    location.hash = '#/desk/study/' + encodeURIComponent(ns.id);
  });
}

/* ==================== Study Editor ==================== */
const studyDetailsOpen = new Set();
document.addEventListener('lw-study-details', e => {
  const { id, open } = e.detail || {};
  if (!id) return;
  if (open) studyDetailsOpen.add(id); else studyDetailsOpen.delete(id);
});
let studyEditorContext = null;
document.addEventListener('click', e => {
  const t = e.target instanceof Element ? e.target : null;
  const settings = t && t.closest('[data-dk-settings]');
  const clear = t && t.closest('[data-dk-clear]');
  if (!settings && !clear) return;
  const ctx = studyEditorContext;
  if (!ctx) return;
  const { C, api, id } = ctx;
  const current = () => { const d = api.getState(); return { d, s: d.studies.find(x => x.id === id) }; };
  const { s } = current();
  if (!s) return;
  const esc = window.LWOverlay.esc;
  if (settings) {
    window.LWOverlay.open('Study settings',
      '<div class="lw-shared-fields">'
      + '<label>Title<input class="dk2-input" data-setting="name" value="' + esc(s.name) + '"></label>'
      + '<label>Date<input class="dk2-input" type="date" data-setting="date" value="' + esc(s.date || '') + '"></label>'
      + '<label>Speaker<input class="dk2-input" data-setting="speaker" value="' + esc(s.speaker || '') + '"></label>'
      + '<label>Series<input class="dk2-input" data-setting="series" value="' + esc(s.series || '') + '"></label>'
      + '</div>',
      [{ label: 'Save', primary: true, id: 'save', run: bg => {
        const cur = current();
        if (cur.s) {
          bg.querySelectorAll('[data-setting]').forEach(f => {
            const k = f.dataset.setting;
            if (k === 'name' && !f.value.trim()) return;
            cur.s[k] = f.value.trim();
          });
          api.saveState(cur.d);
          renderStudyEditor(C, api, id);
        }
      } }]);
    return;
  }
  window.LWOverlay.open('Clear Study',
    '<p>Remove all items from “' + esc(s.name) + '”? You can undo this afterward.</p>',
    [{ label: 'Cancel', id: 'cancel' },
     { label: 'Clear Study', danger: true, id: 'confirm-clear', run: () => {
       const cur = current();
       if (!cur.s) return;
       const before = cur.s.items;
       cur.s.items = [];
       if (!cur.s.date) cur.s.date = nextSunday();
       api.saveState(cur.d);
       renderStudyEditor(C, api, id);
       undoToast('Study cleared', () => {
         const back = current();
         if (!back.s) return;
         back.s.items = before;
         api.saveState(back.d);
         if (document.querySelector('.dk2-editor')?.dataset.sid === id) renderStudyEditor(C, api, id);
       });
     } }]);
});

function renderStudyEditor(C, api, studyId) {
  const wantHl = sessionStorage.getItem('lw.hlWords');
  if (wantHl) {
    sessionStorage.removeItem('lw.hlWords');
    const st = api.getState().studies.find(x => x.id === studyId);
    const hit = st && (st.items || []).find(it => String(it.ref || '').split('-')[0] === wantHl || String(it.ref || '') === wantHl);
    if (hit) highlightItemId = hit.id;
  }
  if (sessionStorage.getItem('lw.openExport') === studyId) {
    sessionStorage.removeItem('lw.openExport');
    setTimeout(() => openExportModal(C, api, studyId), 0);
  }
  const esc = C.esc;
  const d = api.getState();
  const s = d.studies.find(x => x.id === studyId) || d.studies[0];
  if (!s) { location.hash = '#/desk'; return; }
  if (!s.name) setTimeout(() => C.view.querySelector('.dk2-in-title')?.focus(), 0);
  if (d.activeId !== s.id) {
    d.activeId = s.id;
    api.saveState(d);
  }

  studyEditorContext = { C, api, id: s.id };
  const emptyStudy = !(s.items || []).some(it => it.kind !== 'section');
  if (emptyStudy && !s.date) {
    s.date = nextSunday();
    api.saveState(d);
  }
  const detailsOpen = studyDetailsOpen.has(s.id);
  const art = sceneArtUrl(s.coverSceneId);
  const heroBg = art ? ' style="background-image:url(' + esc(art) + ')"' : '';

  const cardsHtml = s.items.length ? renderCards(s, esc)
    : '<div class="dk2-empty">No items yet. Search Scripture above, paste multiple references in Bulk add, or add a Section or Teaching note.</div>';

  C.view.innerHTML = '<section class="dk2-page dk2-editor" data-sid="' + esc(s.id) + '">'
    + '<div class="dk2-nav-top dk2-sticky">'
    + '<button type="button" class="dk2-back-btn" data-dk-shelf>← Shelf</button>'
    + '<div class="dk2-top-acts">'
    + '<a class="dk2-btn" href="#/desk/slides/' + encodeURIComponent(s.id) + '">Slides</a>'
    + '<button type="button" class="dk2-btn gold" data-dk-export>Export</button>'
    + '<button type="button" class="dk2-btn" data-dk-dup>Duplicate</button>'
    + '<button type="button" class="dk2-btn lw-sd-hide" data-dk-settings>Settings</button>'
    + '<button type="button" class="dk2-btn lw-sd-hide" data-dk-clear>Clear Study</button>'
    + '</div>'
    + '<button type="button" class="dk2-xclose" data-dk-close aria-label="Close">' + X_SVG + '</button>'
    + '</div>'
    + '<div class="dk2-hero' + (emptyStudy ? ' dk2-hero-compact' : '') + '">'
    + (emptyStudy && !art ? '' : '<div class="dk2-hero-art"' + heroBg + '>'
    + '<span class="dk2-eyebrow" style="margin:0">' + (s.series ? esc(s.series) : 'Study') + '</span>'
    + '<button type="button" class="dk2-cover-btn" data-dk-cover>' + (art ? 'Change cover' : 'Pick cover scene') + '</button>'
    + '</div>')
    + '<div class="dk2-meta-box">'
    + (emptyStudy ? '<div class="dk2-compact-row">' : '')
    + '<input class="dk2-in-title" data-meta="name" value="' + esc(s.name) + '" placeholder="Study title" aria-label="Study title">'
    + (emptyStudy ? '<button type="button" class="dk2-details-toggle" data-dk-details aria-expanded="' + detailsOpen + '" aria-controls="dk2-details">Details</button></div>' : '')
    + (emptyStudy ? '<div id="dk2-details" class="dk2-details"' + (detailsOpen ? '' : ' hidden') + '>' : '')
    + '<input class="dk2-in-sub" data-meta="subtitle" value="' + esc(s.subtitle || '') + '" placeholder="Subtitle (optional)" aria-label="Subtitle">'
    + '<div class="dk2-meta-grid">'
    + '<div class="dk2-field"><label for="dk2-date">Date</label><input id="dk2-date" class="dk2-input" type="date" data-meta="date" value="' + esc(s.date || '') + '"><small class="dk2-date-read" id="dk2-date-read">' + esc(formatDate(s.date)) + '</small></div>'
    + '<div class="dk2-field"><label for="dk2-speaker">Speaker</label><input id="dk2-speaker" class="dk2-input" data-meta="speaker" value="' + esc(s.speaker || '') + '" placeholder="Optional"></div>'
    + '<div class="dk2-field"><label for="dk2-series">Series</label><input id="dk2-series" class="dk2-input" data-meta="series" value="' + esc(s.series || '') + '" placeholder="Optional"></div>'
    + '</div>' + (emptyStudy ? '</div>' : '') + '</div></div>'
    + '<div class="dk2-add-wrap">'
    + '<div class="dk2-add-tabs">'
    + '<button type="button" class="dk2-tab' + (activeAddTab === 'search' ? ' on' : '') + '" data-add-tab="search">Search &amp; Add</button>'
    + '<button type="button" class="dk2-tab' + (activeAddTab === 'bulk' ? ' on' : '') + '" data-add-tab="bulk">Bulk Add Refs</button>'
    + '<button type="button" class="dk2-tab" data-add-block="section">+ Section</button>'
    + '<button type="button" class="dk2-tab" data-add-block="teaching-note">+ Teaching note</button>'
    + '<button type="button" class="dk2-tab" data-add-block="fill-in">+ Fill-in</button>'
    + '</div>'
    + (s.items.some(x => x.kind === 'section') ? '<label class="dk2-target"><span>Add to</span><select id="dk2-target" class="dk2-input">'
      + '<option value="__end__"' + (!targetSection(s) ? ' selected' : '') + '>End of study</option>'
      + s.items.filter(x => x.kind === 'section').map(x => '<option value="' + esc(x.id) + '"' + (targetSection(s) === x.id ? ' selected' : '') + '>' + esc(x.title || 'Section') + '</option>').join('')
      + '</select></label>' : '')
    + '<div class="dk2-search-panel"' + (activeAddTab === 'search' ? '' : ' hidden') + '>'
    + '<div class="dk2-search-row">'
    + '<input id="dk2-search" class="dk2-input" type="search" autocomplete="off" enterkeyhint="search" placeholder="Search verses, people, places, topics…">'
    + '</div>'
    + '<div id="dk2-sres" class="dk2-sres" aria-live="polite" hidden></div>'
    + '</div>'
    + '<div class="dk2-bulk-box"' + (activeAddTab === 'bulk' ? '' : ' hidden') + '>'
    + '<textarea id="dk2-bulk-in" placeholder="Paste references: Ps 37:16; Est 5:2, 5:14; Rom 8:28-30" aria-label="Bulk references"></textarea>'
    + '<div class="dk2-bulk-foot">'
    + '<span class="dk2-bulk-hint">Ranges &amp; commas supported · invalid refs flagged inline</span>'
    + '<button type="button" class="dk2-btn gold" data-dk-bulk-go>Add all</button>'
    + '</div>'
    + '<div id="dk2-bulk-fb" class="dk2-bulk-feedback" aria-live="polite"></div>'
    + '</div>'
    + '</div>'
    + '<div class="dk2-list-hd"><h2>Study outline (' + s.items.length + ')</h2><span>Hold card or drag ⋮⋮ to reorder</span></div>'
    + '<div class="dk2-list" id="dk2-list">' + cardsHtml + '</div>'
    + '</section>';

  document.title = (s.name || 'Study Desk') + ' · Living Word';
  restoreScroll('study:' + s.id);

  wireEditorEvents(C, api, s.id);
}

function renderCardHtml(it, idx, total, esc) {
  const isMenuOpen = openMenuItemId === it.id;
  const isHlMode = highlightItemId === it.id;
  const isNoteEdit = editingNoteItemId === it.id;

  if (it.kind === 'fill-in') {
    return '<article class="dk2-card dk2-fill-card" data-ps-desk="1" data-id="' + esc(it.id) + '" data-idx="' + idx + '">'
      + '<div class="dk2-ctop"><span class="dk2-grip" data-grip aria-label="Drag to reorder">⋮⋮</span>'
      + '<span class="dk2-badge">Fill-in</span><span class="dk2-ref">' + esc(scriptureRef(it)) + '</span>'
      + '<button type="button" class="dk2-more" data-more="' + esc(it.id) + '" aria-label="Card actions">⋯</button></div>'
      + '<p class="dk2-text">' + (validFill(it) ? fillHtml(fillTokens(it), true) : 'This fill-in needs KJV text.') + '</p>'
      + '<button type="button" class="dk2-btn" data-edit-fill="' + esc(it.id) + '">Edit blanks</button>'
      + (it.note ? '<div class="dk2-cnote" data-cnote-tap="' + esc(it.id) + '"><span>Note: ' + esc(it.note) + '</span></div>' : '')
      + (isNoteEdit ? '<div class="dk2-cnote"><input class="dk2-cnote-in" data-cnote-in="' + esc(it.id) + '" value="' + esc(it.note || '') + '" aria-label="Card note"></div>' : '')
      + (isMenuOpen ? renderCardMenuHtml(it, idx, total, esc) : '') + '</article>';
  }

  if (it.kind === 'section') {
    const vigArt = it.sceneId ? ' · Vignette set' : '';
    return '<article class="dk2-card dk2-sec" data-ps-desk="1" data-id="' + esc(it.id) + '" data-idx="' + idx + '">'
      + '<div class="dk2-sec-row">'
      + '<span class="dk2-grip" data-grip aria-label="Drag to reorder">⋮⋮</span>'
      + '<input class="dk2-sec-in" data-sec-title="' + esc(it.id) + '" value="' + esc(it.title || 'Section') + '" placeholder="Section heading" aria-label="Section heading">'
      + (vigArt ? '<span class="dk2-sec-vig">' + vigArt + '</span>' : '')
      + '<button type="button" class="dk2-more" data-more="' + esc(it.id) + '" aria-label="Section actions">⋯</button>'
      + '</div>'
      + (isMenuOpen ? renderCardMenuHtml(it, idx, total, esc) : '')
      + '</article>';
  }

  if (it.kind === 'teaching-note') {
    return '<article class="dk2-card dk2-tnote" data-ps-desk="1" data-id="' + esc(it.id) + '" data-idx="' + idx + '">'
      + '<div class="dk2-ctop">'
      + '<span class="dk2-grip" data-grip aria-label="Drag to reorder">⋮⋮</span>'
      + '<span class="dk2-badge dk2-b-tnote">Teaching note</span>'
      + '<span class="dk2-ref" style="color:#c7e2b9;font-size:13px">' + (it.margin ? esc(it.label || it.ref || '') : '') + '</span>'
      + '<button type="button" class="dk2-more" data-more="' + esc(it.id) + '" aria-label="Note actions">⋯</button>'
      + '</div>'
      + '<textarea class="dk2-tnote-ta" data-tnote-text="' + esc(it.id) + '" rows="2" placeholder="Write a teaching note…">' + esc(it.text || '') + '</textarea>'
      + (isMenuOpen ? renderCardMenuHtml(it, idx, total, esc) : '')
      + '</article>';
  }

  const badgeText = KIND_LABEL[it.kind] || 'Item';
  const badgeCls = it.kind === 'word' ? ' dk2-b-word' : '';
  let refHtml = '';
  if (it.kind === 'verse' || it.kind === 'xref') {
    const [b, c, vRaw] = String(it.ref || '').split('.');
    const v = String(vRaw || '1').split('-')[0];
    refHtml = '<a class="dk2-ref" href="#/read/' + esc(b) + '/' + esc(c) + '/' + esc(v) + '">' + esc(scriptureRef(it)) + '</a>';
  } else if (it.kind === 'word') {
    refHtml = '<span class="dk2-ref">' + esc(it.code || '') + (it.lemma ? ' · ' + esc(it.lemma) : '') + '</span>';
  } else if (it.href && String(it.href).startsWith('#/')) {
    refHtml = '<a class="dk2-ref" href="' + esc(it.href) + '">' + esc(it.label || badgeText) + '</a>';
  } else {
    refHtml = '<span class="dk2-ref">' + esc(it.label || (it.kind === 'note' ? 'Study note' : badgeText)) + '</span>';
  }

  const bodyStr = it.kind === 'word' ? (it.gloss || it.text || '') : (it.text || '');
  const bodyHtml = bodyStr
    ? '<p class="dk2-text' + (isHlMode ? ' hl-mode' : '') + '" data-card-text="' + esc(it.id) + '">' + renderHighlightedWordsHtml(bodyStr, it.hl, esc) + '</p>'
    : '';

  const hlBarHtml = isHlMode
    ? '<div class="dk2-hl-bar"><span>Tap words to highlight in gold</span><button type="button" data-hl-done="' + esc(it.id) + '">Done</button></div>'
    : '';

  const noteHtml = isNoteEdit
    ? '<div class="dk2-cnote"><input class="dk2-cnote-in" data-cnote-in="' + esc(it.id) + '" value="' + esc(it.note || '') + '" placeholder="Add a short note line…" aria-label="Card note"></div>'
    : (it.note ? '<div class="dk2-cnote" data-cnote-tap="' + esc(it.id) + '" style="cursor:pointer"><span>Note: ' + esc(it.note) + '</span></div>' : '');

  return '<article class="dk2-card" data-ps-desk="1" data-id="' + esc(it.id) + '" data-idx="' + idx + '">'
    + '<div class="dk2-ctop">'
    + '<span class="dk2-grip" data-grip aria-label="Drag to reorder">⋮⋮</span>'
    + '<span class="dk2-badge' + badgeCls + '">' + esc(badgeText) + '</span>'
    + refHtml
    + ((it.kind === 'verse' || it.kind === 'xref') && it.ref ? '<button type="button" class="desk-share desk-card-share" data-lt-share="' + esc(JSON.stringify([String(it.ref)])) + '" aria-label="Share ' + esc(scriptureRef(it)) + '" title="Share">' + '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>' + '</button>' : '')
    + '<button type="button" class="dk2-more" data-more="' + esc(it.id) + '" aria-label="Card actions">⋯</button>'
    + '</div>'
    + bodyHtml
    + hlBarHtml
    + noteHtml
    + (isMenuOpen ? renderCardMenuHtml(it, idx, total, esc) : '')
    + '</article>';
}

function targetKey(s) { return 'study:' + s.id; }
function targetSection(s) {
  const v = typeof s.lastSection === 'string' ? s.lastSection : addTargets.get(s.id);
  if (v && s.items.some(x => x.id === v && x.kind === 'section')) return v;
  const first = s.items.find(x => x.kind === 'section');
  return first ? first.id : '';
}
function insertInto(s, item, sectionId = targetSection(s)) {
  if (sectionId) s.items.splice(sectionEnd(s.items, sectionId), 0, item);
  else s.items.push(item);
}

function renderCards(s, esc) {
  return s.items.map((it, idx) => {
    let html = renderCardHtml(it, idx, s.items.length, esc);
    if (it.kind !== 'section') return html;
    const next = s.items[idx + 1];
    const empty = !next || next.kind === 'section';
    const labels = { verse: 'Scripture', 'teaching-note': 'Teaching note', 'fill-in': 'Fill-in' };
    const suggested = empty && Array.isArray(it.suggestedBlocks) ? it.suggestedBlocks : [];
    const extra = '<div class="dk2-sec-extra">'
      + (empty && it.hint ? '<p class="dk2-hint">' + esc(it.hint) + '</p>' : '')
      + '<div class="dk2-sec-buttons">'
      + (suggested.length
        ? suggested.map(k => '<button type="button" class="dk2-btn" data-sec-add="' + esc(k) + '" data-section="' + esc(it.id) + '">+ ' + esc(labels[k] || k) + '</button>').join('')
        : '<button type="button" class="dk2-addhere" data-sec-target="' + esc(it.id) + '">+ Add here</button>')
      + '</div></div>';
    return html.slice(0, html.lastIndexOf('</article>')) + extra + '</article>';
  }).join('');
}

function renderCardMenuHtml(it, idx, total, esc) {
  const id = esc(it.id);
  const canHighlight = it.kind !== 'section' && it.kind !== 'teaching-note' && it.kind !== 'fill-in';
  const canNote = it.kind !== 'section' && it.kind !== 'teaching-note';
  return '<div class="dk2-menu" role="menu" data-menu="' + id + '">'
    + (canNote ? '<button type="button" role="menuitem" data-mact="note" data-id="' + id + '">' + (it.note ? 'Edit note' : 'Add note') + '</button>' : '')
    + (it.kind === 'section' ? '<button type="button" role="menuitem" data-mact="sec-scene" data-id="' + id + '">Scene vignette</button>' : '')
    + (idx > 0 ? '<button type="button" role="menuitem" data-mact="up" data-id="' + id + '">Move up</button>' : '')
    + (it.kind === 'verse' ? '<button type="button" role="menuitem" data-mact="fill" data-id="' + id + '">Make fill-in</button>' : '')
    + (idx < total - 1 ? '<button type="button" role="menuitem" data-mact="dn" data-id="' + id + '">Move down</button>' : '')
    + (it.kind !== 'section' ? '<button type="button" role="menuitem" data-mact="copy" data-id="' + id + '">Copy text</button>' : '')
    + '<button type="button" role="menuitem" class="danger" data-mact="rm" data-id="' + id + '">Remove</button>'
    + '</div>';
}

function wireEditorEvents(C, api, studyId) {
  const sec = C.view.querySelector('.dk2-editor');
  if (!sec) return;
  const esc = C.esc;

  function mutateStudy(fn, rerender = false) {
    const state = api.getState();
    const s = state.studies.find(x => x.id === studyId);
    if (!s) return null;
    fn(s, state);
    s.updated = Date.now();
    api.saveState(state);
    if (rerender) {
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
    }
    return s;
  }

  // Inline metadata edits
  sec.addEventListener('focusout', e => {
    const tn = e.target.closest && e.target.closest('[data-tnote-text]');
    if (!tn || String(tn.value || '').trim()) return;
    const id = tn.dataset.tnoteText;
    mutateStudy(s => { s.items = s.items.filter(x => x.id !== id); }, true);
  });
  sec.addEventListener('input', e => {
    const meta = e.target.closest('[data-meta]');
    if (meta) {
      const k = meta.dataset.meta;
      mutateStudy(s => { s[k] = meta.value; }, false);
      if (k === 'name') document.title = (meta.value || 'Study Desk') + ' · Living Word';
      if (k === 'date') { const el = sec.querySelector('#dk2-date-read'); if (el) el.textContent = formatDate(meta.value); }
      return;
    }
    const secIn = e.target.closest('[data-sec-title]');
    if (secIn) {
      const id = secIn.dataset.secTitle;
      mutateStudy(s => { const it = s.items.find(x => x.id === id); if (it) it.title = secIn.value; }, false);
      return;
    }
    const tn = e.target.closest('[data-tnote-text]');
    if (tn) {
      const id = tn.dataset.tnoteText;
      tn.style.height = 'auto';
      tn.style.height = Math.min(260, Math.max(44, tn.scrollHeight + 2)) + 'px';
      mutateStudy(s => { const it = s.items.find(x => x.id === id); if (it) it.text = tn.value; }, false);
      return;
    }
    const cn = e.target.closest('[data-cnote-in]');
    if (cn) {
      const id = cn.dataset.cnoteIn;
      mutateStudy(s => { const it = s.items.find(x => x.id === id); if (it) it.note = cn.value; }, false);
    }
  });

  // Commit note edit on Enter or blur
  sec.addEventListener('keydown', e => {
    const cn = e.target.closest('[data-cnote-in]');
    if (cn && (e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      editingNoteItemId = null;
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
    }
  });

  // Focus note input if open
  if (editingNoteItemId) {
    const inp = sec.querySelector('[data-cnote-in="' + editingNoteItemId + '"]');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }

  // Universal Search-and-Add (uses existing C.universalSearch API)
  const searchInp = sec.querySelector('#dk2-search');
  const searchOut = sec.querySelector('#dk2-sres');
  let sTimer = 0, sSeq = 0, sRes = [];

  async function runSearch() {
    clearTimeout(sTimer);
    const q = searchInp.value.trim();
    const n = ++sSeq;
    if (!q) { searchOut.hidden = true; searchOut.innerHTML = ''; sRes = []; return; }
    searchOut.hidden = false;
    searchOut.innerHTML = '<p class="dim tiny" style="margin:4px 2px">Searching…</p>';
    try {
      const found = await C.universalSearch(q);
      if (n !== sSeq || !sec.isConnected) return;
      sRes = found || [];
      searchOut.innerHTML = sRes.length ? sRes.map((it, i) => {
        const lbl = KIND_LABEL[it.kind] || it.kind;
        const snippet = it.text ? (it.text.length > 130 ? it.text.slice(0, 129) + '…' : it.text) : '';
        return '<div class="dk2-srow"><div class="dk2-srow-body">'
          + '<span class="dk2-badge">' + esc(lbl) + '</span>'
          + '<b>' + esc(it.label || '') + '</b>'
          + (snippet ? '<small>' + esc(snippet) + '</small>' : '')
          + '</div><button type="button" class="dk2-btn" data-sadd="' + i + '" data-desk-ref="' + esc((it.kind === 'verse' || it.kind === 'xref' ? it.ref : it.kind === 'word' ? 'word:' + it.code : it.kind + ':' + (it.sourceId || it.id))) + '" data-desk-study="' + esc(studyId) + '" data-desk-label="' + esc(it.kind === 'verse' || it.kind === 'xref' ? '' : (it.label || '')) + '" data-desk-text="' + esc(it.kind === 'verse' || it.kind === 'xref' ? '' : (it.text || '')) + '" data-desk-href="' + esc(it.href || '') + '">+ Add</button></div>';
      }).join('') : '<p class="dim tiny" style="margin:4px 2px">No matches found.</p>';
    } catch (err) {
      if (n === sSeq && sec.isConnected) searchOut.innerHTML = '<p class="dim tiny">Search could not finish.</p>';
    }
  }

  if (searchInp) {
    searchInp.addEventListener('input', () => {
      clearTimeout(sTimer);
      if (!searchInp.value.trim()) { ++sSeq; searchOut.hidden = true; searchOut.innerHTML = ''; sRes = []; return; }
      sTimer = setTimeout(runSearch, 180);
    });
    searchInp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); runSearch(); }
    });
  }

  // Click handler
  sec.addEventListener('click', async e => {
    // Close open ⋯ menu when clicking elsewhere, and let that click do its job.
    if (openMenuItemId && !e.target.closest('[data-menu]') && !e.target.closest('[data-more]')) {
      openMenuItemId = null;
      sec.querySelectorAll('.dk2-menu').forEach(m => m.remove());
    }

    if (e.target.closest('[data-dk-close]') || e.target.closest('[data-dk-shelf]')) {
      openMenuItemId = null; highlightItemId = null; editingNoteItemId = null;
      const prev = previousDeskHash();
      // Shelf is the editor's parent. Close undoes one step back to wherever the editor was opened.
      if (e.target.closest('[data-dk-close]') && prev && /^#\/(?:study-)?desk/.test(prev) === false && !prev.startsWith('#/desk')) {
        history.back();
      } else backToShelf();
      return;
    }

    if (e.target.closest('[data-dk-cover]')) {
      openScenePickerModal(C, api, studyId, null);
      return;
    }

    if (e.target.closest('[data-dk-export]')) {
      openExportModal(C, api, studyId);
      return;
    }

    if (e.target.closest('[data-dk-dup]')) {
      const state = api.getState();
      const orig = state.studies.find(x => x.id === studyId);
      if (!orig) return;
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = uid('s');
      copy.name = copyStudyName(orig.name, state.studies);
      copy.updated = Date.now();
      const copiedIds = new Map();
      copy.items = (copy.items || []).map(it => {
        const id = uid('i');
        copiedIds.set(it.id, id);
        return { ...it, id };
      });
      copy.items.forEach(it => { if (it.parentId && copiedIds.has(it.parentId)) it.parentId = copiedIds.get(it.parentId); });
      delete copy.planKey;
      state.studies.unshift(copy);
      state.activeId = copy.id;
      api.saveState(state);
      emitStudy('study:created', { id: copy.id });
      C.toast('Duplicated study');
      // The copy takes the original editor's place, so one Back returns to the shelf.
      navigateReplace('#/desk/study/' + encodeURIComponent(copy.id));
      return;
    }

    const tabBtn = e.target.closest('[data-add-tab]');
    if (tabBtn) {
      activeAddTab = tabBtn.dataset.addTab;
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
      return;
    }

    const secTarget = e.target.closest('[data-sec-target]');
    if (secTarget) {
      addTargets.set(studyId, secTarget.dataset.sectionTarget || secTarget.dataset.secTarget);
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      rememberBulk(sec, studyId);
      renderStudyEditor(C, api, studyId);
      const nextTarget = C.view.querySelector('.dk2-add-wrap');
      if (nextTarget) requestAnimationFrame(() => { nextTarget.scrollIntoView({ block: 'start' }); nextTarget.querySelector(activeAddTab === 'bulk' ? '#dk2-bulk-in' : '#dk2-search')?.focus({ preventScroll: true }); });
      return;
    }

    const editFill = e.target.closest('[data-edit-fill]');
    if (editFill) { openFillDialog(C, api, studyId, { editId: editFill.dataset.editFill }); return; }

    const secAdd = e.target.closest('[data-sec-add]');
    if (secAdd) {
      const kind = secAdd.dataset.secAdd, sectionId = secAdd.dataset.section;
      addTargets.set(studyId, sectionId);
      if (kind === 'fill-in') { openFillDialog(C, api, studyId, { sectionId }); return; }
      if (kind === 'verse') {
        rememberBulk(sec, studyId);
        activeAddTab = 'bulk';
        SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
        renderStudyEditor(C, api, studyId);
        requestAnimationFrame(() => {
          const box = C.view.querySelector('.dk2-add-wrap');
          if (box) { box.scrollIntoView({ block: 'start' }); C.view.querySelector('#dk2-bulk-in')?.focus({ preventScroll: true }); }
        });
        return;
      }
      const id = uid('tn');
      mutateStudy(s => insertInto(s, { id, kind: 'teaching-note', title: 'Teaching note', text: '', added: Date.now(), note: '', hl: [] }, sectionId), true);
      C.view.querySelector('[data-tnote-text="' + id + '"]')?.focus();
      return;
    }

    const blkBtn = e.target.closest('[data-add-block]');
    if (blkBtn) {
      const kind = blkBtn.dataset.addBlock;
      if (kind === 'fill-in') { openFillDialog(C, api, studyId, {}); return; }
      mutateStudy(s => {
        if (kind === 'section') {
          s.items.push({ id: uid('sec'), kind: 'section', title: 'New Section', sceneId: '', added: Date.now(), note: '', hl: [] });
        } else {
          insertInto(s, { id: uid('tn'), kind: 'teaching-note', title: 'Teaching note', text: '', added: Date.now(), note: '', hl: [] });
        }
      }, true);
      C.toast(kind === 'section' ? 'Added section' : 'Added Teaching note');
      if (kind !== 'section') {
        const ta = [...C.view.querySelectorAll('[data-tnote-text]')].pop();
        ta?.focus();
      }
      return;
    }

    const sadd = e.target.closest('[data-sadd]');
    if (sadd) {
      const picked = { ...sRes[+sadd.dataset.sadd] };
      if (!sRes[+sadd.dataset.sadd]) return;
      sadd.disabled = true;
      try {
        if (picked.kind === 'verse' || picked.kind === 'xref') {
          const change = await identifyPassage(C, picked);
          if (change) Object.assign(picked, change);
          if (picked.kind === 'verse' && !String(picked.text || '').trim()) {
            C.toast('Could not load this passage.');
            sadd.disabled = false;
            return;
          }
        }
      } catch (err) {
        C.toast('Could not load this passage.');
        sadd.disabled = false;
        return;
      }
      mutateStudy(s => {
        insertInto(s, { id: uid('i'), added: Date.now(), note: '', hl: [], ...picked });
      }, true);
      C.toast('Added ' + (picked.label || 'item'));
      return;
    }

    if (e.target.closest('[data-dk-bulk-go]')) {
      const ta = sec.querySelector('#dk2-bulk-in');
      const fb = sec.querySelector('#dk2-bulk-fb');
      if (!ta || !fb) return;
      if (bulkBusy.has(studyId)) return;
      const raw = ta.value.trim();
      if (!raw) { fb.innerHTML = '<div class="dk2-bulk-err">Paste one or more references first.</div>'; return; }
      bulkBusy.add(studyId);
      fb.innerHTML = '<span class="dim">Parsing references…</span>';
      try {
        const { validItems, errors } = await resolveBulkRefs(C, raw);
        let added = 0, skipped = 0;
        if (validItems.length) {
          mutateStudy(s => {
            const target = targetSection(s);
            let scope = s.items;
            if (target) {
              const start = s.items.findIndex(x => x.id === target);
              scope = s.items.slice(start + 1, sectionEnd(s.items, target));
            }
            for (const it of validItems) {
              if (scope.some(x => x.kind === 'verse' && sameRange(x.ref, it.ref))) { skipped++; continue; }
              const entry = { id: uid('i'), added: Date.now(), note: '', hl: [], ...it };
              insertInto(s, entry, target);
              if (target) scope = [...scope, entry];
            }
            added = validItems.length - skipped;
          }, false);
        }
        const remaining = errors.map(er => er.raw).join('; ');
        ta.value = remaining;
        if (remaining) bulkDrafts.set(studyId, remaining); else bulkDrafts.delete(studyId);
        const st = api.getState().studies.find(x => x.id === studyId);
        const listEl = sec.querySelector('#dk2-list');
        if (listEl && st) listEl.innerHTML = renderCards(st, esc);
        const hd = sec.querySelector('.dk2-list-hd h2');
        if (hd && st) hd.textContent = 'Study outline (' + st.items.length + ')';
        let msg = '';
        if (added) msg += '<div class="dk2-bulk-ok">Added ' + added + (added === 1 ? ' passage.' : ' passages.') + '</div>';
        if (skipped) msg += '<div class="dim">' + skipped + (skipped === 1 ? ' passage was' : ' passages were') + ' already here; not added again.</div>';
        if (errors.length) msg += '<div class="dk2-bulk-err">Still to fix: ' + errors.map(er => esc(er.raw) + ' (' + esc(er.reason) + ')').join(' · ') + '</div>';
        fb.innerHTML = msg;
      } finally {
        bulkBusy.delete(studyId);
      }
      return;
    }

    // Tap-to-highlight words
    const wSpan = e.target.closest('.dk2-w');
    if (wSpan) {
      const pEl = wSpan.closest('[data-card-text]');
      if (pEl && pEl.dataset.cardText === highlightItemId) {
        const wi = parseInt(wSpan.dataset.wi, 10);
        const id = pEl.dataset.cardText;
        mutateStudy(s => {
          const it = s.items.find(x => x.id === id);
          if (!it) return;
          const set = new Set(Array.isArray(it.hl) ? it.hl : []);
          if (set.has(wi)) set.delete(wi); else set.add(wi);
          it.hl = [...set].sort((a, b) => a - b);
        }, false);
        wSpan.classList.toggle('on');
        return;
      }
    }

    const hlDone = e.target.closest('[data-hl-done]');
    if (hlDone) {
      highlightItemId = null;
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
      return;
    }

    const cnoteTap = e.target.closest('[data-cnote-tap]');
    if (cnoteTap) {
      editingNoteItemId = cnoteTap.dataset.cnoteTap;
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
      return;
    }

    // ⋯ Menu button
    const moreBtn = e.target.closest('[data-more]');
    if (moreBtn) {
      const id = moreBtn.dataset.more;
      openMenuItemId = openMenuItemId === id ? null : id;
      SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
      renderStudyEditor(C, api, studyId);
      return;
    }

    // ⋯ Menu actions
    const mact = e.target.closest('[data-mact]');
    if (mact) {
      const act = mact.dataset.mact;
      const id = mact.dataset.id;
      openMenuItemId = null;
      if (act === 'hl') {
        highlightItemId = highlightItemId === id ? null : id;
        SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
        renderStudyEditor(C, api, studyId);
      } else if (act === 'note') {
        editingNoteItemId = id;
        SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
        renderStudyEditor(C, api, studyId);
      } else if (act === 'fill') {
        const st = api.getState().studies.find(x => x.id === studyId);
        const it = st && st.items.find(x => x.id === id);
        mutateStudy(() => {}, true);
        if (it) openFillDialog(C, api, studyId, { source: it });
      } else if (act === 'sec-scene') {
        openScenePickerModal(C, api, studyId, id);
      } else if (act === 'up' || act === 'dn') {
        mutateStudy(s => {
          const i = s.items.findIndex(x => x.id === id);
          if (i < 0) return;
          const j = act === 'up' ? i - 1 : i + 1;
          if (j < 0 || j >= s.items.length) return;
          const [m] = s.items.splice(i, 1);
          s.items.splice(j, 0, m);
        }, true);
      } else if (act === 'copy') {
        const st = api.getState().studies.find(x => x.id === studyId);
        const it = st && st.items.find(x => x.id === id);
        if (it) {
          const txt = [it.label || it.title || '', it.text || it.gloss || '', it.note ? 'Note: ' + it.note : ''].filter(Boolean).join('\n');
          copyToClipboard(C, txt, 'Copied text');
        }
        SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
        renderStudyEditor(C, api, studyId);
      } else if (act === 'rm') {
        let removed = null, index = -1;
        mutateStudy(s => {
          index = s.items.findIndex(x => x.id === id);
          if (index >= 0) [removed] = s.items.splice(index, 1);
        }, true);
        if (removed) undoToast('Removed from study', () => {
          const st = api.getState();
          const s = st.studies.find(x => x.id === studyId);
          if (!s || s.items.some(x => x.id === removed.id)) return;
          s.items.splice(Math.min(index, s.items.length), 0, removed);
          s.updated = Date.now();
          api.saveState(st);
          if (location.hash === '#/desk/study/' + encodeURIComponent(studyId)) {
            SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
            renderStudyEditor(C, api, studyId);
          }
        });
      }
      return;
    }
  });

  const targetSel = sec.querySelector('#dk2-target');
  if (targetSel) targetSel.addEventListener('change', () => {
    if (targetSel.value === '__end__') addTargets.delete(studyId);
    else addTargets.set(studyId, targetSel.value);
  });
  const bulkTa = sec.querySelector('#dk2-bulk-in');
  if (bulkTa) {
    bulkTa.value = bulkDrafts.get(studyId) || '';
    bulkTa.addEventListener('input', () => rememberBulk(sec, studyId));
  }
  if (openMenuItemId) {
    const placeMenu = () => positionCardMenu(sec);
    placeMenu();
    requestAnimationFrame(() => requestAnimationFrame(placeMenu));
  }

  // Long-press drag reorder (pointer events on list)
  wireDragReorder(sec, studyId, mutateStudy);
}

function positionCardMenu(sec) {
  const menu = sec.querySelector('.dk2-menu');
  if (!menu || !sec.isConnected) return;
  const card = menu.closest('.dk2-card');
  const nav = document.getElementById('bnav');
  const navRect = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null;
  const bottom = (navRect && navRect.height ? navRect.top : window.innerHeight) - 8;
  const topBar = sec.querySelector('.dk2-sticky');
  const top = (topBar ? topBar.getBoundingClientRect().bottom : 0) + 8;
  menu.classList.remove('up');
  menu.style.maxHeight = '';
  let m = menu.getBoundingClientRect();
  if (m.bottom > bottom) {
    const c = card.getBoundingClientRect();
    if (c.bottom - 40 - m.height >= top && c.bottom - 40 < bottom) {
      menu.classList.add('up');
      m = menu.getBoundingClientRect();
    }
  }
  if (m.bottom > bottom) {
    window.scrollBy(0, m.bottom - bottom);
  } else if (m.top < top) {
    window.scrollBy(0, m.top - top);
  }
  m = menu.getBoundingClientRect();
  if (m.bottom > bottom || m.top < top) {
    menu.style.maxHeight = Math.max(120, bottom - top) + 'px';
    menu.style.overflowY = 'auto';
  }
}

function wireDragReorder(sec, studyId, mutateStudy) {
  const listEl = sec.querySelector('#dk2-list');
  if (!listEl) return;

  let dragId = null;
  let dragCard = null;
  let holdTimer = 0;
  let startY = 0;
  let targetIdx = -1;
  let dropAfter = false;

  function clearDropHints() {
    listEl.querySelectorAll('.dk2-drop-before,.dk2-drop-after').forEach(el => {
      el.classList.remove('dk2-drop-before', 'dk2-drop-after');
    });
  }

  function startDrag(card) {
    dragCard = card;
    dragId = card.dataset.id;
    card.classList.add('dk2-dragging');
    if (navigator.vibrate) navigator.vibrate(15);
  }

  function finishDrag() {
    clearTimeout(holdTimer);
    if (!dragCard) return;
    const fromIdx = parseInt(dragCard.dataset.idx, 10);
    dragCard.classList.remove('dk2-dragging');
    clearDropHints();
    const toIdx = targetIdx;
    const after = dropAfter;
    dragCard = null;
    dragId = null;
    targetIdx = -1;
    if (toIdx >= 0 && toIdx !== fromIdx) {
      mutateStudy(s => {
        const [moved] = s.items.splice(fromIdx, 1);
        let ins = toIdx;
        if (fromIdx < toIdx) ins = after ? toIdx : toIdx - 1;
        else ins = after ? toIdx + 1 : toIdx;
        ins = Math.max(0, Math.min(s.items.length, ins));
        s.items.splice(ins, 0, moved);
      }, true);
    }
  }

  listEl.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('input,textarea,button,a')) return;
    const card = e.target.closest('.dk2-card');
    if (!card) return;
    startY = e.clientY;
    const isGrip = !!e.target.closest('[data-grip]');
    if (isGrip) {
      e.preventDefault();
      startDrag(card);
    } else {
      holdTimer = setTimeout(() => startDrag(card), 260);
    }
  });

  window.addEventListener('pointermove', e => {
    if (!dragCard) {
      if (holdTimer && Math.abs(e.clientY - startY) > 10) {
        clearTimeout(holdTimer);
        holdTimer = 0;
      }
      return;
    }
    const cards = [...listEl.querySelectorAll('.dk2-card')];
    clearDropHints();
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c === dragCard) continue;
      const r = c.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) {
        targetIdx = parseInt(c.dataset.idx, 10);
        dropAfter = e.clientY > r.top + r.height / 2;
        c.classList.add(dropAfter ? 'dk2-drop-after' : 'dk2-drop-before');
        break;
      }
    }
  }, { passive: true });

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
}

/* ==================== Cover / Vignette Scene Picker Modal ==================== */
function openScenePickerModal(C, api, studyId, sectionItemId) {
  const esc = C.esc;
  const state = api.getState();
  const s = state.studies.find(x => x.id === studyId);
  if (!s) return;
  const scenes = getReadyScenes(C);
  const suggested = suggestScenesForStudy(s, scenes);
  const curId = sectionItemId
    ? ((s.items.find(x => x.id === sectionItemId) || {}).sceneId || '')
    : (s.coverSceneId || '');

  const optHtml = sc => '<button type="button" class="dk2-scene-opt' + (curId === sc.id ? ' on' : '') + '" data-pick-scene="' + esc(sc.id) + '" style="background-image:url(' + esc(sceneArtUrl(sc.id)) + ')"><span>' + esc(sc.title) + '</span></button>';

  const bg = document.createElement('div');
  bg.className = 'dk2-modal-bg';
  bg.innerHTML = '<div class="dk2-modal" role="dialog" aria-label="Pick cover scene">'
    + '<button type="button" class="dk2-modal-x" data-mclose aria-label="Close">' + X_SVG + '</button>'
    + '<div class="dk2-modal-hd"><h3>' + (sectionItemId ? 'Section Scene Vignette' : 'Cover Scene Art') + '</h3></div>'
    + (suggested.length ? '<p class="dk2-eyebrow">Suggested for this study</p><div class="dk2-scene-grid">' + suggested.map(optHtml).join('') + '</div>' : '')
    + '<p class="dk2-eyebrow">All scenes</p>'
    + '<div class="dk2-scene-grid">' + scenes.map(optHtml).join('') + '</div>'
    + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">'
    + '<button type="button" class="dk2-btn" data-pick-scene="">No cover art</button>'
    + '</div></div>';

  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.addEventListener('click', e => {
    if (e.target === bg || e.target.closest('[data-mclose]')) { close(); return; }
    const pick = e.target.closest('[data-pick-scene]');
    if (pick) {
      const val = pick.dataset.pickScene;
      const st = api.getState();
      const target = st.studies.find(x => x.id === studyId);
      if (target) {
        if (sectionItemId) {
          const secIt = target.items.find(x => x.id === sectionItemId);
          if (secIt) secIt.sceneId = val;
        } else {
          target.coverSceneId = val;
        }
        target.updated = Date.now();
        api.saveState(st);
      }
      close();
      renderStudyEditor(C, api, studyId);
    }
  });
}

/* ---------- Fill-in editor (always KJV) ---------- */
const FILL_STOP = new Set('the and that this with from unto shall have into their there what which when they them then were will your thou thee thy thine hath for are was not but his her him she you our who all'.split(' '));

async function openFillDialog(C, api, studyId, opts = {}) {
  const esc = C.esc;
  const initial = api.getState().studies.find(x => x.id === studyId);
  if (!initial) return;
  const editing = opts.editId ? initial.items.find(x => x.id === opts.editId) : null;
  const bg = openDialog(editing ? 'Edit fill-in' : 'Add fill-in',
    '<div class="dk2-field"><label for="dk2-fill-ref">KJV passage</label>'
    + '<div class="dk2-fill-row"><input id="dk2-fill-ref" class="dk2-input" placeholder="e.g. John 3:16" autocomplete="off">'
    + '<button type="button" class="dk2-btn" data-fill-load>Load</button></div></div>'
    + '<div class="dk2-fill-status" aria-live="polite"></div>'
    + '<div class="dk2-fill-work" hidden>'
    + '<p class="dk2-hint">Tap the words to hide. Tap again to show them.</p>'
    + '<div class="dk2-fill-words" id="dk2-fill-words"></div>'
    + '<div class="dk2-exp-acts"><button type="button" class="dk2-btn" data-fill-auto>Suggest blanks</button></div>'
    + '<p class="dk2-eyebrow" style="margin-top:12px">Handout preview</p>'
    + '<p class="dk2-text dk2-fill-preview" id="dk2-fill-preview"></p>'
    + (opts.source && !opts.fromReader ? '<label class="dk2-check"><input type="checkbox" id="dk2-fill-replace" checked> Use this fill-in in place of the full Scripture block, so the answers stay hidden</label>' : '')
    + '</div>'
    + '<div class="dk2-exp-acts" style="margin-top:12px"><button type="button" class="dk2-btn gold" data-fill-save disabled>Save fill-in</button></div>');
  const input = bg.querySelector('#dk2-fill-ref');
  const status = bg.querySelector('.dk2-fill-status');
  const work = bg.querySelector('.dk2-fill-work');
  const wordsEl = bg.querySelector('#dk2-fill-words');
  const preview = bg.querySelector('#dk2-fill-preview');
  const save = bg.querySelector('[data-fill-save]');
  let passage = null, words = [], selected = new Set(), loadSeq = 0;

  function segments() {
    const result = [];
    let i = 0;
    const appendPlain = text => {
      if (!text) return;
      const last = result[result.length - 1];
      if (last && typeof last.KJV === 'string') last.KJV += text;
      else result.push({ KJV: text });
    };
    while (i < words.length) {
      if (i > 0) appendPlain(' ');
      if (!selected.has(i)) { appendPlain(words[i]); i++; continue; }
      let j = i;
      while (j + 1 < words.length && selected.has(j + 1)) j++;
      // Keep surrounding punctuation visible outside the blank.
      const phrase = words.slice(i, j + 1).join(' ');
      const m = phrase.match(/^([“‘"'(]*)(.*?)([.,;:!?…”’"')]*)$/);
      appendPlain(m[1]);
      result.push({ blank: { KJV: m[2] || phrase } });
      appendPlain(m[2] ? m[3] : '');
      i = j + 1;
    }
    return result;
  }

  function draw() {
    work.hidden = !passage;
    if (!passage) { save.disabled = true; return; }
    wordsEl.innerHTML = words.map((w, i) => '<button type="button" class="dk2-fill-word' + (selected.has(i) ? ' on' : '') + '" data-fill-word="' + i + '" aria-pressed="' + selected.has(i) + '">' + esc(w) + '</button>').join(' ');
    preview.innerHTML = '<b>' + esc(passage.label) + ' (KJV)</b><br>' + fillHtml(fillTokens({ segments: segments() }), false);
    save.disabled = selected.size === 0;
  }

  async function setPassage(ref, label, preserve = false) {
    const seq = ++loadSeq;
    passage = null; selected = new Set(); words = []; draw();
    status.textContent = 'Loading KJV…';
    try {
      const verses = await loadPassage(C, ref, 'kjv');
      if (seq !== loadSeq || !bg.isConnected) return;
      if (!verses.length) throw new Error('missing');
      passage = { ref, label, text: verses.map(v => v.text).join(' ') };
      words = passage.text.trim().split(/\s+/).filter(Boolean);
      if (preserve && editing) {
        // Recover selected words from the stored segments.
        let cursor = 0;
        for (const seg of editing.segments || []) {
          const text = seg.blank ? seg.blank.KJV : seg.KJV;
          if (!text) continue;
          const clean = String(text).trim();
          if (!clean) continue;
          if (seg.blank) cursor = markBlank(clean, cursor);
        }
      }
      input.value = label;
      status.textContent = passage.label + ' (KJV)';
      draw();
    } catch (e) {
      if (seq === loadSeq) status.textContent = 'This fill-in needs KJV text. Check the passage and try again.';
    }
  }

  function markBlank(answer, cursor) {
    const parts = answer.trim().split(/\s+/);
    for (let i = cursor; i <= words.length - parts.length; i++) {
      let ok = true;
      for (let j = 0; j < parts.length; j++) {
        const w = words[i + j];
        if (parts.length === 1 ? !w.includes(parts[j]) :
          j === 0 ? !w.endsWith(parts[j]) :
          j === parts.length - 1 ? !w.startsWith(parts[j]) : w !== parts[j]) { ok = false; break; }
      }
      if (ok) {
        for (let j = 0; j < parts.length; j++) selected.add(i + j);
        return i + parts.length;
      }
    }
    return cursor;
  }

  async function loadInput() {
    const raw = input.value.trim();
    if (!raw) { status.textContent = 'Enter a passage, such as John 3:16.'; return; }
    const { validItems, errors } = await resolveBulkRefs(C, raw);
    if (errors.length || validItems.length !== 1) {
      status.textContent = errors.length ? errors[0].reason : 'Enter one passage.';
      passage = null; draw(); return;
    }
    await setPassage(validItems[0].ref, validItems[0].label);
  }

  bg.addEventListener('click', e => {
    const w = e.target.closest('[data-fill-word]');
    if (w) {
      const i = +w.dataset.fillWord;
      if (selected.has(i)) selected.delete(i); else selected.add(i);
      draw();
      wordsEl.querySelector('[data-fill-word="' + i + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('[data-fill-load]')) { loadInput(); return; }
    if (e.target.closest('[data-fill-auto]')) {
      selected = new Set(autoBlankIndices(words));
      draw(); return;
    }
    if (e.target.closest('[data-fill-save]') && passage && selected.size) {
      const segs = segments();
      mutateFill(C, api, studyId, s => {
        if (editing) {
          const it = s.items.find(x => x.id === editing.id);
          if (it) Object.assign(it, { ref: passage.ref, label: passage.label, translation: 'KJV', segments: segs, text: passage.text });
          return;
        }
        const it = {
          id: uid('fi'), kind: 'fill-in', ref: passage.ref, label: passage.label,
          translation: 'KJV', segments: segs, text: passage.text, added: Date.now(), note: '', hl: []
        };
        if (opts.source) {
          const i = s.items.findIndex(x => x.id === opts.source.id);
          if (i >= 0) {
            if (bg.querySelector('#dk2-fill-replace')?.checked) {
              it.note = s.items[i].note || '';
              s.items.splice(i, 1, it);
            } else s.items.splice(i + 1, 0, it);
            return;
          }
        }
        insertInto(s, it, opts.sectionId || targetSection(s));
      });
      bg.remove();
      C.toast('Saved fill-in');
    }
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); loadInput(); }
  });
  input.addEventListener('change', () => {
    if (passage && input.value.trim() !== passage.label) loadInput();
  });

  if (editing) await setPassage(editing.ref, editing.label || editing.ref, true);
  else if (opts.source) {
    const src = opts.source;
    await setPassage(src.ref, src.label || src.ref);
    if (passage && src.translation && src.translation !== 'KJV') {
      status.textContent = 'Using the KJV for this fill-in. The saved Scripture itself remains ' + src.translation + '.';
    }
  } else input.focus();
}

export function autoBlankIndices(words) {
  // Hide up to three meaningful words, spread across the passage.
  const candidates = words.map((w, i) => ({ i, w: w.replace(/[^\p{L}’'-]/gu, '') }))
    .filter(x => x.w.length >= 4 && !FILL_STOP.has(x.w.toLowerCase()));
  if (!candidates.length) return words.length ? [0] : [];
  const count = Math.min(3, candidates.length);
  const chosen = new Set();
  for (let k = 0; k < count; k++) {
    const from = Math.floor(k * candidates.length / count);
    const to = Math.floor((k + 1) * candidates.length / count);
    const group = candidates.slice(from, Math.max(from + 1, to));
    group.sort((a, b) => b.w.length - a.w.length || a.i - b.i);
    chosen.add(group[0].i);
  }
  return [...chosen].sort((a, b) => a - b);
}

function mutateFill(C, api, studyId, fn) {
  const state = api.getState();
  const s = state.studies.find(x => x.id === studyId);
  if (!s) return;
  fn(s);
  s.updated = Date.now();
  api.saveState(state);
  if (!/^#\/(?:study-)?desk\/study\//.test(location.hash)) {
    document.dispatchEvent(new CustomEvent('lw-fill-saved'));
    return;
  }
  SCROLL_MEM.set('study:' + studyId, window.scrollY || 0);
  renderStudyEditor(C, api, studyId);
}

/* ==================== Export Sheet Modal ==================== */
function openExportModal(C, api, studyId) {
  const esc = C.esc;
  const state = api.getState();
  const s = state.studies.find(x => x.id === studyId);
  if (!s) return;
  let selectedTpl = s.studyTemplate && (s.items || []).some(x => x.kind === 'fill-in') ? 'fill-in-notes' : 'scripture-scene';
  let output = 'handout';

  const bg = document.createElement('div');
  bg.className = 'dk2-modal-bg';
  bg.innerHTML = '<div class="dk2-modal" role="dialog" aria-label="Export study">'
    + '<button type="button" class="dk2-modal-x" data-mclose aria-label="Close">' + X_SVG + '</button>'
    + '<div class="dk2-modal-hd"><h3>Export Study</h3></div>'
    + '<p class="dk2-eyebrow" style="margin-bottom:6px">Choose template</p>'
    + '<div class="dk2-tpl-grid">'
    + EXPORT_TEMPLATES.map(t => '<button type="button" class="dk2-tpl' + (t.id === selectedTpl ? ' on' : '') + '" data-tpl="' + esc(t.id) + '"><b>' + esc(t.name) + '</b><small>' + esc(t.desc) + '</small></button>').join('')
    + '</div>'
    + '<div class="dk2-exp-opts">'
    + '<div class="dk2-seg" role="group" aria-label="Output"><button type="button" class="dk2-btn" data-output="slides" aria-pressed="false">Slides</button><button type="button" class="dk2-btn on" data-output="handout" aria-pressed="true">Handout</button><button type="button" class="dk2-btn" data-output="leader" aria-pressed="false">Leader sheet</button></div>'
    + '<fieldset class="dk2-notes-opts"><legend>Include teaching notes</legend>'
    + [['slides','Slides'],['handout','Handout'],['leader','Leader sheet']].map(([k,l]) => '<label class="dk2-check"><input type="checkbox" data-notes-output="' + k + '"' + (notesFor(s,k) ? ' checked' : '') + '> ' + l + '</label>').join('')
    + '</fieldset>'
    + '<label class="dk2-check"><input type="checkbox" id="dk2-answers"> Include answer key</label>'
    + '<div id="dk2-fill-opts" class="dk2-fill-opts">'
    + '<label class="dk2-check"><input type="checkbox" id="dk2-save-paper"> Save paper</label>'
    + '<label class="dk2-check"><input type="checkbox" id="dk2-notes-page"> Add a notes page</label>'
    + '</div>'
    + '<div class="dk2-field"><label for="dk2-fchurch">Optional church or group footer line</label><input id="dk2-fchurch" class="dk2-input" value="' + esc(state.footerChurch || '') + '" placeholder="Leave blank for none"></div>'
    + '<div class="dk2-field"><label for="dk2-flogo">Optional footer logo image</label>'
    + '<div style="display:flex;gap:8px;align-items:center"><input id="dk2-flogo" type="file" accept="image/*" style="flex:1;font-size:12px;color:#cbbda6">'
    + '<button type="button" class="dk2-btn" data-clear-logo' + (state.footerLogo ? '' : ' hidden') + '>Clear</button></div></div>'
    + '</div>'
    + '<div class="dk2-exp-acts">'
    + '<a class="dk2-btn gold" id="dk2-go-slides" hidden href="#/desk/slides/' + encodeURIComponent(studyId) + '">Open Slides</a><button type="button" class="dk2-btn gold" data-go-pdf>Export PDF</button>'
    + '<button type="button" class="dk2-btn" data-go-imgs>Share as images (1080×1350)</button>'
    + '<button type="button" class="dk2-btn" data-go-key>Export answer key only</button>'
    + '<button type="button" class="dk2-btn" data-go-text>Export text</button>'
    + '</div>'
    + '<div class="dk2-exp-status" id="dk2-exp-status" aria-live="polite"></div>'
    + '<div class="dk2-img-gallery" id="dk2-img-gallery" hidden></div>'
    + '</div>';

  document.body.appendChild(bg);
  const statusEl = bg.querySelector('#dk2-exp-status');
  const galEl = bg.querySelector('#dk2-img-gallery');
  const churchIn = bg.querySelector('#dk2-fchurch');
  const logoIn = bg.querySelector('#dk2-flogo');
  const clearLogoBtn = bg.querySelector('[data-clear-logo]');
  const answerCount = (s.items || []).some(validFill);
  const syncOptions = () => {
    bg.querySelector('#dk2-fill-opts').hidden = selectedTpl !== 'fill-in-notes';
    const possible = answerCount || (selectedTpl === 'fill-in-notes' && (s.items || []).some(x => x.kind === 'verse'));
    bg.querySelector('#dk2-answers').closest('label').hidden = !possible;
    bg.querySelector('[data-go-key]').hidden = !possible;
  };
  syncOptions();

  bg.addEventListener('change', e => {
    const cb = e.target.closest('[data-notes-output]');
    if (!cb) return;
    const st = api.getState();
    const target = st.studies.find(x => x.id === studyId);
    if (!target) return;
    target.outputNotes = { ...defaultNotes(), ...(target.outputNotes || {}), [cb.dataset.notesOutput]: cb.checked };
    api.saveState(st);
  });

  async function exportOptions() {
    await hydrateDesk(C, api);
    const st = api.getState();
    const original = st.studies.find(x => x.id === studyId) || s;
    const curStudy = selectedTpl === 'fill-in-notes' ? await autoFillStudy(C, original) : original;
    const options = {
      template: selectedTpl,
      output,
      includeNotes: notesFor(original, output),
      includeAnswers: bg.querySelector('#dk2-answers').checked,
      savePaper: bg.querySelector('#dk2-save-paper').checked,
      notesPage: bg.querySelector('#dk2-notes-page').checked,
      footerChurch: st.footerChurch,
      footerLogo: st.footerLogo,
      resolveSceneArt: sceneArtUrl
    };
    return { curStudy, options };
  }

  churchIn.addEventListener('input', () => {
    const st = api.getState();
    st.footerChurch = churchIn.value;
    api.saveState(st);
  });

  logoIn.addEventListener('change', () => {
    const file = logoIn.files && logoIn.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const st = api.getState();
      st.footerLogo = String(reader.result || '');
      api.saveState(st);
      clearLogoBtn.hidden = false;
      statusEl.textContent = 'Footer logo saved.';
    };
    reader.readAsDataURL(file);
  });

  bg.addEventListener('click', async e => {
    if (e.target === bg || e.target.closest('[data-mclose]')) { bg.remove(); return; }
    if (e.target.closest('#dk2-go-slides')) { bg.remove(); return; }
    const tplBtn = e.target.closest('[data-tpl]');
    if (tplBtn) {
      selectedTpl = tplBtn.dataset.tpl;
      syncOptions();
      bg.querySelectorAll('[data-tpl]').forEach(b => b.classList.toggle('on', b.dataset.tpl === selectedTpl));
      return;
    }
    if (e.target.closest('[data-clear-logo]')) {
      const st = api.getState();
      st.footerLogo = '';
      api.saveState(st);
      logoIn.value = '';
      clearLogoBtn.hidden = true;
      statusEl.textContent = 'Footer logo cleared.';
      return;
    }
    const outputBtn = e.target.closest('[data-output]');
    if (outputBtn) {
      output = outputBtn.dataset.output;
      bg.querySelectorAll('[data-output]').forEach(b => {
        const on = b.dataset.output === output;
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      });
      // Answers are useful to the leader, and stay out of the audience handout unless requested.
      bg.querySelector('#dk2-answers').checked = output === 'leader';
      const slides = output === 'slides';
      bg.querySelector('#dk2-go-slides').hidden = !slides;
      bg.querySelectorAll('[data-go-pdf],[data-go-imgs],[data-go-text]').forEach(b => { b.hidden = slides; });
      if (slides) bg.querySelectorAll('[data-go-key]').forEach(b => { b.hidden = true; });
      else syncOptions();
      return;
    }

    const goPdf = e.target.closest('[data-go-pdf]');
    const goImgs = e.target.closest('[data-go-imgs]');
    const goKey = e.target.closest('[data-go-key]');
    const goText = e.target.closest('[data-go-text]');
    if (!goPdf && !goImgs && !goKey && !goText) return;
    if (bg.dataset.busy) return;
    bg.dataset.busy = '1';
    try {
      statusEl.textContent = goImgs ? 'Rendering 1080×1350 images…' : 'Building export…';
      const { curStudy, options } = await exportOptions();
      if (goPdf || goKey) {
        const res = await exportStudyPdf(curStudy, goKey ? { ...options, answerOnly: true, includeAnswers: true } : options);
        statusEl.textContent = res.cancelled ? 'Share cancelled.' : ('Ready: ' + res.filename + ' (' + res.pageCount + (res.pageCount === 1 ? ' page)' : ' pages)'));
      } else if (goImgs) {
        galEl.hidden = true;
        galEl.innerHTML = '';
        const res = await exportStudyImages(curStudy, options);
        statusEl.textContent = 'Rendered ' + res.images.length + (res.images.length === 1 ? ' image (1080×1350).' : ' images (1080×1350).');
        galEl.hidden = false;
        galEl.innerHTML = res.images.map((im, idx) =>
          '<div class="dk2-img-thumb' + (im.answer ? ' dk2-answer-thumb' : '') + '"><img src="' + im.url + '" alt="' + (im.answer ? 'Answer key' : 'Page ' + (idx + 1)) + '"><a href="' + im.url + '" data-ach-image="' + idx + '" download="' + esc(im.filename) + '">' + (im.answer ? 'Save answer key' : 'Save p' + (idx + 1)) + '</a></div>'
        ).join('');
        let imageRecorded = false;
        galEl.querySelectorAll('[data-ach-image]').forEach(link => link.addEventListener('click', () => {
          if (imageRecorded || !res.details) return;
          imageRecorded = true;
          const im = res.images[+link.dataset.achImage];
          emitStudy('study:exported', { ...res.details, answerOnly: !!(res.details.answerOnly || (im && im.answer)) });
        }));
      } else if (goText) {
        exportStudyText(curStudy, options);
        statusEl.textContent = 'Text export ready.';
      }
    } catch (err) {
      if (!(err instanceof ExportError)) console.error(err);
      statusEl.textContent = err instanceof ExportError ? err.message : 'Could not build the export.';
    } finally {
      delete bg.dataset.busy;
    }
  });
}

function autoFillSegments(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const chosen = new Set(autoBlankIndices(words));
  const result = [];
  const plain = t => {
    if (!t) return;
    const last = result[result.length - 1];
    if (last && typeof last.KJV === 'string') last.KJV += t;
    else result.push({ KJV: t });
  };
  words.forEach((w, i) => {
    if (i) plain(' ');
    if (chosen.has(i)) {
      const m = w.match(/^([“‘"'(]*)(.*?)([.,;:!?…”’"')]*)$/);
      plain(m[1]); result.push({ blank: { KJV: m[2] || w } }); plain(m[2] ? m[3] : '');
    } else plain(w);
  });
  return result;
}

/* Studies without saved fill-in blocks still get KJV blanks in the Fill-in Notes template. */
async function autoFillStudy(C, study) {
  if ((study.items || []).some(x => x.kind === 'fill-in')) return study;
  const items = [];
  for (const it of study.items || []) {
    if (it.kind !== 'verse' || !it.ref) { items.push(it); continue; }
    if (it.translation && String(it.translation).toUpperCase() !== 'KJV') { items.push(it); continue; }
    const verses = await loadPassage(C, it.ref, 'kjv');
    if (!verses.length) throw new ExportError((it.label || it.ref) + ' needs KJV text before exporting.');
    // Generate blanks from the original KJV, without verse-number tokens.
    const segments = [];
    verses.forEach((v, vi) => {
      if (vi) segments.push({ KJV: ' ' });
      if (verses.length > 1) segments.push({ KJV: (verses[0].c !== verses[verses.length - 1].c ? v.c + ':' + v.v : String(v.v)) + ' ' });
      segments.push(...autoFillSegments(v.text));
    });
    if (!it.translation && it.text && !matchesPassage(it.text, verses)) {
      throw new ExportError((it.label || it.ref) + ' could not be matched to KJV. Replace it with KJV text or remove it before exporting Fill-in Notes.');
    }
    items.push({
      ...it, kind: 'fill-in', translation: 'KJV', segments,
      text: joinPassage(verses), hl: [],
      ...(it.kind === 'verse' ? { generatedFill: true } : {})
    });
  }
  return { ...study, items };
}

function exportStudyText(study, options) {
  const lines = [study.name || 'Bible Study'];
  if (study.subtitle) lines.push(study.subtitle);
  const meta = [study.speaker, formatDate(study.date), study.series].filter(Boolean).join(' · ');
  if (meta) lines.push(meta);
  const validate = study.items || [];
  for (const it of validate) {
    if (it.kind === 'verse' && !it.ref) throw new ExportError('A Scripture block needs a reference. Add the reference or remove the block.');
  }
  const items = prepareOutput(study, options.output, options);
  for (const it of items) {
    lines.push('');
    if (it.kind === 'section') { lines.push(it.title || 'Section'); continue; }
    if (it.pointHeading) lines.push(it.pointHeading);
    if (it.kind === 'fill-in') {
      lines.push(scriptureRef(it) || 'Fill-in');
      lines.push((it.fillTokens || []).map(t => t.blank ? t.n + '. ________' + t.punct : t.text).join(' '));
    } else {
      if (['verse','xref'].includes(it.kind)) lines.push(scriptureRef(it));
      else if (it.label) lines.push(it.label);
      const body = it.kind === 'word' ? (it.gloss || it.text || '') : (it.text || '');
      if (body) lines.push(body);
    }
    if (it.note) lines.push('Note: ' + it.note);
  }
  if (options.includeAnswers) {
    const answers = [];
    for (const it of items) if (it.kind === 'fill-in') for (const t of it.fillTokens || []) {
      if (t.blank) answers.push(t.n + '. ' + t.answer + (it.label || it.ref ? ' — ' + (it.label || it.ref) + ' (KJV)' : ''));
    }
    if (answers.length) lines.push('', 'Answer Key (KJV)', ...answers);
  }
  if (options.footerChurch) lines.push('', options.footerChurch);
  const url = URL.createObjectURL(new Blob([lines.join('\n').trim() + '\n'], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = (String(study.name || 'study').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'study') + (options.output === 'leader' ? '-leader-sheet' : '') + '.txt';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
  emitStudy('study:exported', { format: 'text', studyId: study.id || null, template: options.template || null, hasFillIn: items.some(it => it.kind === 'fill-in'), output: options.output || 'handout', answerOnly: false, skipped: false, completed: true });
}

/* ==================== Slides Mode (Full-screen) ==================== */
let fullscreenRequestedAt = 0;

function requestSlideFullscreen(el) {
  try {
    const target = el || document.documentElement;
    const req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
    const p = req.call(target);
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) { /* The fixed overlay remains available as a fallback. */ }
}

// Request fullscreen during the original tap, while the browser still grants user activation.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#/desk/slides/"], a[href^="#/study-desk/slides/"]');
  if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  fullscreenRequestedAt = Date.now();
  slideFullscreenPending = true;
  // Fullscreen the document so the slide element can be moved without losing fullscreen.
  requestSlideFullscreen(document.documentElement);
});
let slideFullscreenPending = false;

function renderSlidesMode(C, api, studyId) {
  const esc = C.esc;
  const d = api.getState();
  let s = d.studies.find(x => x.id === studyId) || d.studies[0];
  if (!s) { location.hash = '#/desk'; return; }

  const coverArt = sceneArtUrl(s.coverSceneId);
  let base = [];
  let slides = [];
  let idx = 0;
  let blank = false;
  const viewedSlides = new Set();
  let slidesRecorded = false;

  function buildBase() {
    base = [{
      key: 'cover', type: 'cover',
      eyebrow: s.series || 'Bible Study',
      ref: s.name || 'Study',
      body: s.subtitle || '',
      note: [s.speaker, formatDate(s.date)].filter(Boolean).join(' · '),
      art: coverArt
    }];
    let curArt = coverArt;
    for (const it of prepareOutput(s, 'slides', { includeNotes: false })) {
      if (it.kind === 'section') {
        if (it.sceneId) curArt = sceneArtUrl(it.sceneId) || curArt;
        const items = prepareOutput(s, 'slides', { includeNotes: false });
        const at = items.indexOf(it);
        let has = false;
        for (let k = at + 1; k < items.length; k++) {
          if (items[k].kind === 'section') break;
          if (items[k].kind === 'teaching-note' && !String(items[k].text || '').trim()) continue;
          has = true; break;
        }
        if (has) base.push({ key: it.id, type: 'section', eyebrow: 'Section', ref: it.title || 'Section', body: '', note: '', art: curArt });
        continue;
      }
      if (it.kind === 'teaching-note' && !String(it.text || '').trim()) continue;
      if (it.kind === 'teaching-note') {
        base.push({
          key: it.id, type: 'tnote',
          eyebrow: it.pointHeading ? '' : 'Teaching note',
          ref: it.pointHeading || '',
          body: it.text || '', note: '', art: curArt
        });
        continue;
      }
      const refTitle = it.kind === 'word'
        ? [it.code, it.lemma, it.translit ? '(' + it.translit + ')' : ''].filter(Boolean).join(' · ')
        : (['verse','xref','fill-in'].includes(it.kind) ? scriptureRef(it) : (it.label || it.ref || ''));
      const sl = {
        key: it.id, type: it.kind,
        eyebrow: it.pointHeading && it.kind === 'verse' ? '' : (KIND_LABEL[it.kind] || 'Study'),
        ref: it.pointHeading || refTitle,
        body: it.kind === 'word' ? (it.gloss || it.text || '') : (it.text || ''),
        hl: it.hl || [], note: '', art: curArt, item: it
      };
      if (it.kind === 'fill-in') sl.tokens = it.fillTokens || fillTokens(it);
      base.push(sl);
      if (it.note) base.push({ key: it.id + ':note', type: 'tnote', eyebrow: 'Note', ref: refTitle, body: it.note, note: '', art: curArt });
    }
  }

  C.view.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'dk2-slides';
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Study Slides');
  root.innerHTML = '<div class="dk2-slide-bg" id="dk2-sbg"></div>'
    + '<div class="dk2-slide-scrim"></div>'
    + '<div class="dk2-slide-top">'
    + '<span class="dk2-slide-count" id="dk2-scnt"></span>'
    + '<div class="dk2-slide-tools">'
    + '<button type="button" class="dk2-btn" data-slide-speaker>Speaker view</button>'
    + '<button type="button" class="dk2-btn" data-slide-full>Fullscreen</button>'
    + '</div>'
    + '<button type="button" class="dk2-xclose" style="position:static" data-slide-close aria-label="Close Slides">' + X_SVG + '</button>'
    + '</div>'
    + '<div class="dk2-slide-main" id="dk2-smain"></div>'
    + '<div class="dk2-slide-bot">'
    + '<button type="button" class="dk2-btn" data-slide-prev>← Prev</button>'
    + '<div class="dk2-slide-dots" id="dk2-sdots"></div>'
    + '<button type="button" class="dk2-btn gold" data-slide-next>Next →</button>'
    + '</div>'
    + '<div class="dk2-slide-blank" hidden aria-hidden="true"></div>';
  document.body.appendChild(root);
  document.body.classList.add('dk2-slides-on');
  document.querySelector('#lt-clock')?.remove();
  slideFullscreenPending = false;

  document.title = (s.name || 'Study') + ' · Slides';
  const bgEl = root.querySelector('#dk2-sbg');
  const cntEl = root.querySelector('#dk2-scnt');
  const mainEl = root.querySelector('#dk2-smain');
  const dotsEl = root.querySelector('#dk2-sdots');
  const prevBtn = root.querySelector('[data-slide-prev]');
  const nextBtn = root.querySelector('[data-slide-next]');
  const blankEl = root.querySelector('.dk2-slide-blank');
  const openSpeakerEvent = () => speaker.open();
  const speaker = createSpeakerView({
    study: () => api.getState().studies.find(x => x.id === s.id) || s,
    state: () => ({ slides, idx, blank }),
    step: delta => step(delta),
    toast: msg => C.toast(msg),
    saveMinutes: n => { const st = api.getState(); const target = st.studies.find(x => x.id === s.id); if (target) { target.minutes = n; api.saveState(st); } }
  });
  document.addEventListener('lw-open-speaker', openSpeakerEvent);

  function sizes() {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    if (w < 600) return { max: 36, min: 22, split: 22 };
    if (w < 1200) return { max: 44, min: 26, split: 26 };
    return { max: Math.min(76, Math.max(52, Math.round(h * 0.056))), min: 36, split: Math.min(44, Math.max(36, Math.round(h * 0.038))) };
  }

  function markup(sl) {
    let bodyHtml = '';
    if (sl.tokens && sl.tokens.length) {
      bodyHtml = '<p class="dk2-slide-body">' + fillHtml(sl.tokens, false) + '</p>';
    } else if (sl.body) {
      bodyHtml = '<p class="dk2-slide-body">' + (sl.hl && sl.hl.length
        ? highlightedOffset(sl.body, sl.hl, sl.offset || 0, esc) : esc(sl.body)) + '</p>';
    }
    return '<div class="dk2-slide-content">'
      + (sl.eyebrow ? '<p class="dk2-slide-eyebrow">' + esc(sl.eyebrow) + '</p>' : '')
      + (sl.ref ? '<h2 class="dk2-slide-ref">' + esc(sl.ref + (sl.continued ? ' (continued)' : '')) + '</h2>' : '')
      + bodyHtml
      + (sl.note ? '<div class="dk2-slide-note">' + esc(sl.note) + '</div>' : '')
      + '</div>';
  }

  function fits(sl, size) {
    mainEl.innerHTML = markup(sl);
    mainEl.style.setProperty('--slide-size', size + 'px');
    const c = mainEl.firstElementChild;
    const cs = getComputedStyle(mainEl);
    const availH = mainEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const availW = mainEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return c.scrollHeight <= availH + 1 && c.scrollWidth <= availW + 1;
  }

  // Prefer verse boundaries for numbered multi-verse Scripture.
  function unitsFor(sl) {
    const units = [];
    if (sl.tokens) {
      // Group fill-in tokens by verse when numbered.
      const numbered = sl.tokens.length && /^\d+(?::\d+)?$/.test(sl.tokens[0].text || '') && !sl.tokens[0].blank;
      let cur = [];
      sl.tokens.forEach((t, i) => {
        if (numbered && i > 0 && !t.blank && isVerseMarker(sl, t, i)) { units.push(cur); cur = []; }
        cur.push(t);
      });
      if (cur.length) units.push(cur);
      return units;
    }
    const words = String(sl.body || '').trim().split(/\s+/).filter(Boolean);
    const numberedVerse = sl.type === 'verse' && sl.item && String(sl.item.ref || '').includes('-');
    const starts = new Set();
    if (numberedVerse) {
      const ref = String(sl.item.ref);
      const first = (ref.split('-')[0].split('.')[2]) || '1';
      if (words[0] === first || (ref.includes('-') && words[0] && words[0].endsWith(':' + first))) {
        const [left, right] = ref.split('-');
        const start = parseInt(first, 10);
        const rp = right.split('.');
        if (rp.length === 1) {
          let expected = start;
          words.forEach((w, i) => {
            if ((i === 0 || /[.,;:!?…”’"')\]]$/.test(words[i - 1])) && w === String(expected)) {
              starts.add(i); expected++;
            }
          });
        } else {
          words.forEach((w, i) => { if (/^\d+:\d+$/.test(w)) starts.add(i); });
        }
      }
    }
    if (starts.size > 1) {
      let cur = [];
      words.forEach((w, i) => {
        if (i && starts.has(i)) { units.push(cur); cur = []; }
        cur.push(w);
      });
      if (cur.length) units.push(cur);
    } else {
      // Keep paragraph breaks in notes where possible.
      const paras = String(sl.body || '').split(/\n+/).map(p => p.trim().split(/\s+/).filter(Boolean)).filter(p => p.length);
      if (sl.type === 'tnote' && paras.length) {
        for (const p of paras) {
          // Use sentences so a long paragraph can still split naturally.
          let cur = [];
          p.forEach((w, i) => {
            cur.push(w);
            if (/[.!?;:]["'”’)]?$/.test(w) || i === p.length - 1) { cur.push({ end: true }); units.push(cur); cur = []; }
          });
        }
      } else if (words.length) units.push(words);
    }
    return units;
  }

  function isVerseMarker(sl, t, i) {
    if (!sl.item || !String(sl.item.ref || '').includes('-')) return false;
    const prev = sl.tokens[i - 1];
    return /^\d+(?::\d+)?$/.test(t.text) && (!!prev.blank || /[.,;:!?…”’"')\]]$/.test(prev.text || ''));
  }

  function makePart(sl, units, offset, continued) {
    const part = { ...sl, continued, offset };
    if (sl.tokens) part.tokens = units.flat();
    else {
      let text = '';
      for (const u of units) {
        const words = u.filter(w => typeof w === 'string');
        if (!words.length) continue;
        text += (text ? (/[.!?;:]["'”’)]?$/.test(text) && sl.type === 'tnote' ? '\n' : ' ') : '') + words.join(' ');
      }
      part.body = text;
    }
    return part;
  }

  function unitLength(sl, u) {
    return sl.tokens ? u.length : u.filter(w => typeof w === 'string').length;
  }

  function paginate(sl) {
    const z = sizes();
    if (fits(sl, z.split)) return [sl];
    const units = unitsFor(sl);
    // Split very long individual units into words only when necessary.
    const refined = [];
    for (const u of units) {
      const single = makePart(sl, [u], 0, false);
      if (fits(single, z.split)) { refined.push(u); continue; }
      for (const w of u) {
        if (sl.tokens) refined.push([w]);
        else if (typeof w === 'string') refined.push([w]);
      }
    }
    const result = [];
    let at = 0, offset = 0;
    while (at < refined.length) {
      let lo = 1, hi = refined.length - at, best = 1;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const candidate = makePart(sl, refined.slice(at, at + mid), offset, result.length > 0);
        if (fits(candidate, z.split)) { best = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      const chosen = refined.slice(at, at + best);
      const part = makePart(sl, chosen, offset, result.length > 0);
      part.anchor = offset;
      result.push(part);
      offset += chosen.reduce((n, u) => n + unitLength(sl, u), 0);
      at += best;
    }
    return result.length ? result : [sl];
  }

  function rebuild(keep = true) {
    const old = keep ? slides[idx] : null;
    buildBase();
    slides = [];
    for (const sl of base) slides.push(...paginate(sl));
    idx = 0;
    if (old) {
      let match = -1;
      slides.forEach((sl, i) => {
        if (sl.key === old.key && (sl.offset || 0) <= (old.offset || 0)) match = i;
      });
      if (match < 0) {
        const oldOrder = base.findIndex(b => b.key === old.key);
        match = oldOrder >= 0 ? slides.findIndex(sl => sl.key === old.key) : 0;
      }
      idx = Math.max(0, match);
    }
    draw();
  }

  function draw() {
    const sl = slides[idx];
    if (!sl) return;
    bgEl.style.backgroundImage = sl.art ? 'url("' + sl.art + '")' : 'none';
    cntEl.textContent = (idx + 1) + ' / ' + slides.length;
    const z = sizes();
    let lo = 12, hi = z.max, best = 12;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (fits(sl, mid)) { best = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    mainEl.innerHTML = markup(sl);
    mainEl.style.setProperty('--slide-size', best + 'px');
    dotsEl.innerHTML = slides.length <= 16
      ? slides.map((_, i) => '<span class="dk2-slide-dot' + (i === idx ? ' on' : '') + '"></span>').join('')
      : '';
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === slides.length - 1;
    blankEl.hidden = !blank;
    speaker.sync();
    viewedSlides.add(idx);
    if (!slidesRecorded && slides.length >= 2 && idx === slides.length - 1 && slides.every((_, i) => viewedSlides.has(i))) {
      slidesRecorded = true;
      emitStudy('study:slides-completed', { studyId: s.id, slideCount: slides.length });
    }
  }

  function step(delta) {
    if (blank) { blank = false; blankEl.hidden = true; }
    const next = Math.max(0, Math.min(slides.length - 1, idx + delta));
    if (next !== idx) { idx = next; draw(); }
  }

  function close() {
    const studyHash = '#/desk/study/' + encodeURIComponent(s.id);
    if (previousDeskHash()) history.back();
    else navigateReplace(studyHash);
  }

  function onKey(e) {
    if (!root.isConnected) return;
    if (document.querySelector('.dk2-modal-bg')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !['checkbox','radio','button'].includes(t.type)))) return;
    const k = e.key;
    if (['ArrowRight','ArrowDown','PageDown',' ','Spacebar'].includes(k)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!(k === ' ' && e.target && e.target.matches && e.target.matches('input[type=checkbox]'))) {
        step(k === ' ' && e.shiftKey ? -1 : 1);
      } else return;
    } else if (['ArrowLeft','ArrowUp','PageUp'].includes(k)) {
      e.preventDefault(); e.stopImmediatePropagation(); step(-1);
    } else if (k === 'b' || k === 'B' || k === '.') {
      e.preventDefault(); e.stopImmediatePropagation();
      blank = !blank; blankEl.hidden = !blank;
    } else if (k === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation(); close();
    }
  }

  function onKeyUp(e) {
    if (e.key === ' ' && root.isConnected && !(e.target && e.target.matches && e.target.matches('input[type=checkbox]'))) e.preventDefault();
  }

  let touchX = null;
  root.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  root.addEventListener('click', e => {
    if (e.target.closest('[data-slide-close]')) { close(); return; }
    if (e.target.closest('[data-slide-prev]')) { step(-1); return; }
    if (e.target.closest('[data-slide-next]')) { step(1); return; }
    if (e.target.closest('[data-slide-full]')) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else requestSlideFullscreen(document.documentElement);
      return;
    }
    if (e.target.closest('[data-slide-speaker]')) speaker.open();
  });


  let resizeTimer = 0;
  let lastSize = root.clientWidth + 'x' + root.clientHeight;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!root.isConnected) return;
      const size = root.clientWidth + 'x' + root.clientHeight;
      if (size === lastSize) return;
      lastSize = size;
      rebuild(true);
    }, 80);
  };
  const updateFull = () => {
    const b = root.querySelector('[data-slide-full]');
    const supported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    b.hidden = !supported;
    b.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    onResize();
  };
  const onHydrated = () => {
    const fresh = api.getState().studies.find(x => x.id === s.id);
    if (fresh) { s = fresh; rebuild(true); }
  };

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('resize', onResize);
  document.addEventListener('fullscreenchange', updateFull);
  document.addEventListener('lw-desk-hydrated', onHydrated);
  slidesCleanup = () => {
    speaker.close();
    document.removeEventListener('lw-open-speaker', openSpeakerEvent);
    clearTimeout(resizeTimer);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('fullscreenchange', updateFull);
    document.removeEventListener('lw-desk-hydrated', onHydrated);
    root.remove();
    document.body.classList.remove('dk2-slides-on');
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen && document.webkitFullscreenElement) document.webkitExitFullscreen();
    } catch (e) { /* already exited */ }
  };
  updateFull();
  rebuild(false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
    if (root.isConnected && !root.dataset.fontsReady) { root.dataset.fontsReady = '1'; rebuild(true); }
  });
}

function highlightedOffset(text, hlArr, offset, esc) {
  const set = new Set(hlArr || []);
  return String(text || '').trim().split(/\s+/).filter(Boolean)
    .map((w, i) => set.has(i + offset) ? '<span class="dk2-w on">' + esc(w) + '</span>' : esc(w)).join(' ');
}

export const deskUI = { renderCards, openDialog, undoToast, openExportModal, openFillDialog, renderDesk2, navigateReplace, parseBulkRefTokens };

window.lwOpenStudyExport = function(id) {
  const b = document.querySelector('[data-dk-export]');
  if (b && location.hash.includes(id)) { b.click(); return; }
  sessionStorage.setItem('lw.openExport', id);
  location.hash = '#/desk/study/' + encodeURIComponent(id);
};
