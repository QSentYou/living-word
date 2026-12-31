/* Nave's Topical Bible redesign: list with search, A-Z rail, category filters; topic pages with collapsible subheads. */
/* addToDesk comes from app.js so this module shares the app's desk.js instance (same ?v= query) */

let C = null;
export function initNaves(ctx) { C = ctx; css(); }

/* Display-only wording map. Source data and KJV text are never changed. */
const TITLE_MAP = { 'Character': 'Moral Nature', 'Pastor': 'Shepherd (Church)', 'Preaching': 'Proclaiming the Word', 'Present': 'Gifts', 'Presents': 'Gifts' };
const TITLE_ALIASES = {
  'Character': ['characters'],
  'Pastor': ['pastors', 'shepherd'],
  'Preaching': ['preach', 'preaches', 'preached', 'preacher', 'preachers'],
  'Present': ['presents']
};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const displayTitle = t => has(TITLE_MAP, t) ? TITLE_MAP[t] : t;
const WORD_MAP = {
  pastor: 'shepherd', pastors: 'shepherds',
  preach: 'proclaim', preaches: 'proclaims', preached: 'proclaimed', preacher: 'proclaimer', preachers: 'proclaimers', preaching: 'proclaiming',
  character: 'nature', characters: 'natures'
};
/* Context-specific wording. */
const CONTEXT_MAP = {
  'Presents Jesus in the temple': 'Brings Jesus into the temple'
};
const CHARACTER_CONDUCT = /\b(?:debasement of character|uprightness of character)\b/gi;
function cased(src, out) {
  if (src.length > 1 && src === src.toUpperCase()) return out.toUpperCase();
  if (src[0] === src[0].toUpperCase()) return out[0].toUpperCase() + out.slice(1);
  return out;
}
function reword(text, topic) {
  text = String(text ?? '');
  for (const [a, b] of Object.entries(CONTEXT_MAP)) text = text.split(a).join(b);
  if (topic === 'Aholibah') text = text.replace(/\b(a)n imaginary character\b/i, (m, a) => a + 'n imaginary figure');
  if (topic === 'Jot') text = text.replace(/\bcharacter in written Hebrew\b/i, 'letter in written Hebrew');
  text = text.replace(CHARACTER_CONDUCT, m => m.replace(/character$/i, c => cased(c, 'conduct')));
  /* Cross-references to renamed topics */
  text = text.replace(/\b(See|see) (PREACHING|PREACH|CHARACTER|PASTORS?|PRESENTS?)\b/g, (m, a, b) => {
    const k = Object.keys(TITLE_MAP).find(x => x.toUpperCase() === b);
    return k ? a + ' ' + displayTitle(k).toUpperCase() : m;
  });
  text = text.replace(/\b(pastors?|preaches|preaching|preached|preachers?|preach|characters?)\b/gi, m => cased(m, WORD_MAP[m.toLowerCase()]));
  text = text.replace(/\bpresent(s?)\b/gi, (m, pl, off, whole) => {
    const before = whole.slice(0, off), after = whole.slice(off + m.length);
    if (pl) return cased(m, 'gifts');
    if (topic === 'Contentment' && /Jacob[’']s present\b/i.test(whole)) return cased(m, 'gift');
    if (topic === 'Bracelet' && /Present of/i.test(whole)) return cased(m, 'gift');
    if (/(?:\b(?:a|an|the|Jacob[’']s|as a|as)|[’']s)\s*$/i.test(before) && /^\s*(?:$|[;,.]|to\b|by\b|from\b|of\b)/i.test(after.replace(/\[\[[^\]]*\]\]/g, ''))) return cased(m, 'gift');
    return m;
  });
  return text;
}
/* Preserve verse reference tokens exactly. */
function displayLine(line, topic) {
  const parts = String(line).split(/(\[\[[^\]]*\]\])/g);
  if (!/character|pastor|preach|present/i.test(parts.filter((_, i) => i % 2 === 0).join(' '))) return line;
  let plain = '';
  const marks = [];
  parts.forEach((part, i) => { if (i % 2) { marks.push(part); plain += '\u0001' + (marks.length - 1) + '\u0002'; } else plain += part; });
  return reword(plain, topic).replace(/\u0001(\d+)\u0002/g, (_, i) => marks[+i]);
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const CATS = [['all', 'All'], ['people', 'People'], ['places', 'Places'], ['virtues', 'Virtues & Sins'], ['doctrine', 'Doctrine'], ['life', 'Life & Family'], ['worship', 'Worship'], ['events', 'Events']];

/* Deterministic keyword lists (exact Nave's topic titles). A title in more than one list stays under All only. */
const KW = {
  virtues: ['Abstemiousness', 'Abstinence, Total', 'Total Abstinence', 'Anger', 'Arrogance', 'Avarice', 'Backbiting', 'Backsliders', 'Beneficence', 'Benevolence', 'Bigotry', 'Blasphemy', 'Boasting', 'Boldness', 'Bravery', 'Bribery', 'Brotherly Kindness', 'Charity', 'Chastity', 'Cheerfulness', 'Compassion', 'Conceit', 'Contentment', 'Courage', 'Courtesy', 'Covetousness', 'Cowardice', 'Cruelty', 'Deceit', 'Diligence', 'Dishonesty', 'Drunkenness', 'Envy', 'Evil Speaking', 'Faithfulness', 'Falsehood', 'Flattery', 'Forgiveness', 'Fortitude', 'Friendship', 'Frugality', 'Generosity', 'Gentleness', 'Gluttony', 'Gratitude', 'Greed', 'Hatred', 'Honesty', 'Honor', 'Hope', 'Hospitality', 'Humility', 'Hypocrisy', 'Idleness', 'Impenitence', 'Industry', 'Ingratitude', 'Integrity', 'Jealousy', 'Joy', 'Justice', 'Kindness', 'Lasciviousness', 'Laziness', 'Liberality', 'Longsuffering', 'Love', 'Loyalty', 'Lukewarmness', 'Lust', 'Lying', 'Magnanimity', 'Malice', 'Meekness', 'Mercy', 'Miser', 'Modesty', 'Murder', 'Murmuring', 'Obedience', 'Patience', 'Patriotism', 'Peaceableness', 'Perjury', 'Perseverance', 'Piety', 'Pity', 'Pride', 'Procrastination', 'Profanity', 'Prudence', 'Purity', 'Rashness', 'Revenge', 'Righteousness', 'Self-Denial', 'Self-Righteousness', 'Selfishness', 'Sincerity', 'Slander', 'Slothfulness', 'Sobriety', 'Steadfastness', 'Strife', 'Stubbornness', 'Sympathy', 'Talebearer', 'Temperance', 'Thankfulness', 'Theft And Thieves', 'Tolerance', 'Treachery', 'Truth', 'Unbelief', 'Uncharitableness', 'Unfaithfulness', 'Unselfishness', 'Uprightness', 'Valor', 'Vanity', 'Vice', 'Vigilance', 'Virtue', 'Watchfulness', 'Willfulness', 'Wisdom', 'Worldliness', 'Zeal, Religious', 'Liars', 'Malefactors (Criminals)', 'Parsimony (Stinginess)', 'Penuriousness (Stinginess)', 'Perfidy (Treachery)', 'Prodigality (Waywardness)', 'Obduracy (Hardness)', 'Winebibber (A Wino)', 'Wicked (People)'],
  doctrine: ['Adoption', 'Agency, Free Moral', 'Moral Agency', 'Angel Of The Churches', 'Antichrist', 'Apostasy', 'Ascension', 'Assurance', 'Atheism', 'Atonement', 'Attributes Of God', 'Bible', 'Call', 'Calling', 'Christian', 'Church', 'Commandments', 'Confession', 'Conscience', 'Conversion', 'Covenant', 'Creation', 'Death', 'Decrees, Divine', 'Deity', 'Depravity', 'Election', 'Eschatology', 'Eternal Life', 'Eternal Punishment', 'Eternity', 'Faith', 'Fall Of Man', 'Foreknowledge', 'Foreordination', 'Free Will', 'God', 'Godlessness', 'Gospel', 'Grace Of God', 'Heaven', 'Hell', 'Holiness', 'Holy Spirit', 'Immortality', 'Incarnation', 'Inspiration', 'Intercession', 'Jesus, The Christ', 'Judgment', 'Judgments', 'Justification', 'Kingdom Of Heaven', 'Kingdom Of God', 'Lamb Of God', 'Law', 'Life', 'Logos', 'Lord', 'Mediator', 'Mediation', 'Messiah', 'Millennium', 'Moral Law', 'Mosaic Law', 'Names Of God', 'Names Of Jesus', 'Natural Religion', 'New Birth', 'New Creature', 'Omnipotence', 'Omniscience', 'Paradise', 'Pardon', 'Perfection', 'Plan Of Salvation', 'Predestination', 'Probation', 'Promises', 'Prophecy', 'Providence', 'Punishment', 'Redemption', 'Regeneration', 'Repentance', 'Resurrection', 'Retribution', 'Revelation', 'Reward', 'Salvation', 'Sanctification', 'Satan', 'Savior', 'Saviour (Savior)', 'Scriptures', 'Sin', 'Sinlessness', 'Soul', 'Sovereignty', 'Spirit', 'Substitution', 'Ten Commandments', 'Theology', 'Trinity', 'Unpardonable Sin', 'Vicarious', 'Word Of God', 'Works', 'Advocate', 'Ancient Of Days', 'Prince Of Peace', 'Wonderful', 'Holy Ghost', 'Decalogue', 'Materialism', 'Polytheism', 'Spirituality', 'Spiritual Blindness', 'Spiritual Diligence', 'Spiritual Peace', 'Spiritual Blessings', 'Lost, The', 'Personal Call', 'Prescience', 'Omnipresence', 'Ubiquity', 'Unity'],
  life: ['Abortion', 'Adultery', 'Age, Old', 'Aged', 'Old Age', 'Barrenness', 'Bereavement', 'Betrothal', 'Bigamy', 'Bill Of Divorce', 'Birth', 'Birthday', 'Birthright', 'Bride', 'Bridegroom', 'Brother', 'Burial', 'Celibacy', 'Child', 'Children', 'Concubinage', 'Daughter', 'Divorce', 'Education', 'Family', 'Father', 'Fatherhood', 'Father-In-Law', 'Fatherless', 'Funerals', 'Grandchildren', 'Home', 'Husband', 'Infanticide', 'Inheritance', 'Longevity', 'Marriage', 'Minors', 'Mother', 'Mother-In-Law', 'Mourning', 'Neighbor', 'Nurse', 'Orphan', 'Parents', 'Polygamy', 'Primogeniture', 'Servant', 'Sister', 'Son', 'Son-In-Law', 'Sterility', 'Twins', 'Wedding', 'Widow', 'Wife', 'Women', 'Young Men', 'Virgin', 'Virginity', 'Maiden', 'Midwifery', 'Obstetrics', 'Swaddle', 'Tutor', 'Bastard', 'Dowry', 'Genealogy'],
  worship: ['Ablution', 'Altar', 'Anointing', 'Anointing Oil', 'Ark', 'Baptism', 'Benedictions', 'Bishop', 'Brazen Sea', 'Burnt Offering', 'Circumcision', 'Dedication', 'Elder', 'Eucharist (The Lord’S Supper)', 'Fasting', 'Feasts', 'Festivals', 'First Fruits', 'High Priest', 'Holy Place', 'Hymn', 'Idolatry', 'Incense', 'Sweet Incense', 'Laver', 'Laying On Of Hands', 'Levites', 'Lord’S Day', 'Lord’S Prayer', 'Lord’S Supper', 'Lovefeasts', 'Meat Offering', 'Mercy-Seat', 'MINISTER, Christian', 'Minister', 'Music', 'New Moon', 'Oblation', 'Offerings', 'Ordination', 'Paschal Lamb', 'Peace Offerings', 'Praise', 'Prayer', 'Prayerfulness', 'Prayerlessness', 'Preaching', 'Priest', 'Propitiation', 'Psalm', 'Psalms', 'Sabbath', 'Sabbatical Year', 'Sacrifice', 'Sanctuary', 'Shewbread (Showbread)', 'Showbread', 'Singers', 'Singing', 'Song', 'Sprinkling', 'Synagogue', 'Tabernacle', 'Temple', 'Thank Offerings', 'Thanksgiving', 'Tithes', 'Unleavened Bread', 'Urim And Thummim', 'Vestments', 'Vows', 'Worship', 'Jubilee', 'Libation', 'Drink Offering', 'Frankincense', 'Holy Of Holies', 'Phylactery', 'Trumpets', 'Psaltery', 'Harp', 'Magnificat', 'Doxology', 'Amen', 'Benediction'],
  events: ['Advent', 'Ascension', 'Armageddon', 'Babel', 'Captivity', 'Creation', 'Crucifixion', 'Deluge', 'Dispersion', 'Exodus', 'Flood', 'Passover', 'Pentecost', 'Resurrection', 'Second Coming', 'Transfiguration', 'Millennium', 'Last Days', 'Judgment', 'Nativity', 'Plagues', 'Plague', 'Famine', 'Burning Bush', 'Bush, Burning', 'Brazen Serpent', 'Manna', 'Tabernacles, Feast Of', 'Ingathering, Feast Of', 'Purim', 'Day Of Atonement', 'Preparation Day', 'Siege', 'Battle', 'War']
};
const FEATURED = [['Faith', 'Faith', 'art/share-bg/doubt-faith/doubt-faith-01.jpg'], ['Prayer', 'Prayer', 'art/share-bg/peace/peace-01.jpg'], ['Love', 'Love', 'art/share-bg/love/love-01.jpg'], ['Forgiveness', 'Forgiveness', 'art/share-bg/guilt-forgiveness/guilt-forgiveness-01.jpg'], ['Grace', 'Grace Of God', 'art/share-bg/hope/hope-01.jpg'], ['Salvation', 'Salvation', 'art/share-bg/strength/strength-01.jpg']];

const S = { q: '', cat: 'all', open: {} };
let DATA = null;

function css() {
  if (document.getElementById('naves-css')) return;
  const l = document.createElement('link'); l.id = 'naves-css'; l.rel = 'stylesheet';
  l.href = 'naves.css';
  document.head.appendChild(l);
}

async function loadAll() {
  if (DATA) return DATA;
  const idx = await C.memo('naveidx', () => C.j('data/nave/index.json'));
  const letters = [...new Set(idx.map(t => (/[A-Z]/.test(t[0].toUpperCase()) ? t[0].toUpperCase() : 'A')))];
  const parts = await Promise.all(letters.map(L => C.memo('nave' + L, () => C.j('data/nave/' + L + '.json')).catch(() => ({}))));
  const D = Object.assign({}, ...parts);
  const [cat, more, pl, add] = await Promise.all([
    C.j('data/people/catalog.json').catch(() => []),
    Promise.all('ABCDEFGHIJKLMNOPQRSTUVWZ'.split('').map(L => C.j('data/people/more/' + L + '.json').catch(() => []))),
    C.j('data/places.json').catch(() => ({ places: [] })),
    C.j('data/people-places/places-additions.json').catch(() => ({ places: [] }))
  ]);
  const people = (Array.isArray(cat) ? cat : []).concat(...more.map(m => Array.isArray(m) ? m : (m && m.people) || []));
    /* Move renamed titles to the alphabetical place of their displayed name; keep every other topic in source order. */
  const moved = idx.filter(t => displayTitle(t) !== t);
  const ordered = idx.filter(t => displayTitle(t) === t);
  for (const t of moved) {
    const d = displayTitle(t).toLowerCase();
    const at = ordered.findIndex(x => displayTitle(x).toLowerCase() > d);
    if (at < 0) ordered.push(t); else ordered.splice(at, 0, t);
  }
  DATA = { idx: ordered, D, cls: classify(idx, D, people, (pl.places || pl || []).concat(add.places || [])) };
  window.LW_NAVES = { stats: navesStats, cls: DATA.cls };
  return DATA;
}

function variants(t) {
  const out = new Set([t]);
  const m = t.match(/^(.*?)\s*\((.*)\)\s*$/);
  if (m) { out.add(m[1].trim()); out.add(m[2].trim()); }
  if (t.includes(',')) { const i = t.indexOf(','); out.add(t.slice(i + 1).trim() + ' ' + t.slice(0, i).trim()); out.add(t.slice(0, i).trim()); }
  return [...out].map(norm).filter(Boolean);
}
const GEO = /\b(city|cities|town|village|land|country|mountain|mount|hill|river|region|wilderness|valley|district|plain|brook|island|well|fountain|cave|desert|province|station|encampment|camping place|pool|rock)\b/i;
const PER = /\b(son|sons|daughter|wife|father|mother|king|queen|priest|prophet|prophetess|brother|sister|apostle|disciple|levite|servant|nephew|grandson|governor|captain|ruler|scribe|surname|surnamed)\b/i;

function senseMix(lines) {
  const heads = lines.filter(x => /^–\d+\./.test(x));
  if (heads.length >= 2) {
    let g = false, p = false;
    for (const h of heads) { const geo = GEO.test(h), per = PER.test(h); if (geo && !per) g = true; else if (per) p = true; }
    return g && p ? 'mixed' : '';
  }
  const first = lines.find(x => !/^[–.]?\s*(see|also see)\b/i.test(x)) || '';
  if (GEO.test(first) && !PER.test(first)) return 'geo';
  if (PER.test(first) && !GEO.test(first)) return 'per';
  return '';
}

function classify(idx, D, people, places) {
  const pn = new Map(), pln = new Map();
  for (const p of people) {
    if (!p || !p.id) continue;
    for (const n of [p.name, p.id.replace(/-/g, ' ')].concat(p.aliases || [], p.names || [])) if (typeof n === 'string' && n && !pn.has(norm(n))) pn.set(norm(n), p.id);
  }
  for (const p of places) {
    if (!p || !p.id) continue;
    for (const n of [p.name, p.id.replace(/-/g, ' ')].concat(p.names || [])) {
      if (typeof n !== 'string' || !n) continue;
      if (!pln.has(norm(n))) pln.set(norm(n), p.id);
      const m = n.match(/^(.*?)\s*\((.*)\)\s*$/);
      if (m && !pln.has(norm(m[1]))) pln.set(norm(m[1]), p.id);
    }
  }
  const kw = {};
  for (const [c, list] of Object.entries(KW)) for (const t of list) (kw[t] ||= new Set()).add(c);
  const out = {};
  for (const t of idx) {
    const v = variants(t);
    const pid = v.map(x => pn.get(x)).find(Boolean), lid = v.map(x => pln.get(x)).find(Boolean);
    const mix = senseMix(D[t] || []);
    let cat = '', link = null;
    if (pid && lid) cat = '';
    else if (pid) { if (mix === 'mixed' || mix === 'geo') cat = ''; else { cat = 'people'; link = { kind: 'person', id: pid }; } }
    else if (lid) { if (mix === 'mixed' || mix === 'per') cat = ''; else { cat = 'places'; link = { kind: 'place', id: lid }; } }
    else { const ks = kw[t]; if (ks && ks.size === 1) cat = [...ks][0]; }
    out[t] = { cat, link };
  }
  return out;
}

/* ---------- parsing Nave's lines ---------- */
const REF = /\[\[([^.\]]+)\.(\d+)\.(\d+)\|([^\]]*)\]\]/g;
function refsIn(p) { const r = []; for (const m of p.matchAll(REF)) r.push({ b: m[1], c: +m[2], v: +m[3], label: m[4] }); return r; }
const deskRef = r => r.b + '.' + r.c + '.' + (r.v || 1);
const SEE = /^[–.]?\s*(?:\d+\.\s*)?(see also|also see|see,?|see)\s+(.+)$/i;

function seeTarget(p) {
  const s = p.trim();
  const m = s.match(SEE);
  if (!m || s.includes('[[')) return null;
  return m[2].split(/\s+and\s+|;/).map(x => x.trim()).filter(Boolean);
}
function resolveTopic(s, D) {
  let x = s.trim().replace(/[.;:]+$/, '').trim().replace(/\s+(above|below)$/i, '').replace(/,?\s*numbers?\s+[\w\s]+$/i, '').replace(/\s+under\s+.*$/i, '').trim();
  const low = resolveTopic.low || (resolveTopic.low = new Map(Object.keys(D).map(k => [k.toLowerCase(), k])));
  const cands = [x];
  if (x.includes(',')) { const i = x.indexOf(','); cands.push(x.slice(i + 1).trim() + ' ' + x.slice(0, i).trim(), x.slice(0, i).trim()); }
  for (const c of cands) if (low.has(c.toLowerCase())) return low.get(c.toLowerCase());
  const base = k => k.replace(/\s*\(.*\)\s*/, ' ').trim().toLowerCase();
  const keys = Object.keys(D);
  for (const c of cands) {
    const cl = c.toLowerCase();
    let hits = keys.filter(k => base(k) === cl || base(k).startsWith(cl + ','));
    if (hits.length === 1) return hits[0];
    for (const suf of ['s', 'es']) if (cl.endsWith(suf)) { const st = cl.slice(0, -suf.length); hits = keys.filter(k => base(k) === st); if (hits.length === 1) return hits[0]; }
  }
  if (/^jesus\b/i.test(x) && D['Jesus, The Christ']) return 'Jesus, The Christ';
  return null;
}

function sections(lines, D, topic) {
  const secs = []; let cur = null;
  const mk = text => { const sees = seeTarget(text); return { text: text.replace(/^[–.]\s*/, ''), sees: sees ? sees.map(s => ({ s, t: resolveTopic(s, D) })) : null, refs: refsIn(text) }; };
  for (const p of lines) {
    const top = p.startsWith('–') || (!p.startsWith('.') && !cur);
    const item = mk(p);
    if (item.sees) {
      item.sees = item.sees.map(x => {
        if (x.t && displayTitle(x.t) !== x.t && /^[A-Z]/.test(x.s)) {
          const head = x.t.toUpperCase();
          const shown = displayTitle(x.t);
          if (x.s.toUpperCase().startsWith(head)) {
            const rest = x.s.slice(head.length);
            return { ...x, s: (x.s === x.s.toUpperCase() ? shown.toUpperCase() : shown) + reword(rest, topic) };
          }
        }
        return { ...x, s: reword(x.s, topic) };
      });
    }
    item.text = displayLine(item.text, topic);
    if (top) { cur = { head: p.startsWith('–') || !p.startsWith('.') ? item : item, items: [] }; secs.push(cur); }
    else cur.items.push(item);
  }
  return secs;
}

function renderText(text) {
  let h = '', last = 0;
  for (const m of text.matchAll(REF)) {
    h += esc(text.slice(last, m.index));
    h += '<button type="button" class="nvref" data-b="' + m[1] + '" data-c="' + (+m[2]) + '" data-v="' + (+m[3] || 1) + '">' + esc(m[4]) + '</button>';
    last = m.index + m[0].length;
  }
  return h + esc(text.slice(last));
}

function verseCount(lines) { let n = 0; for (const p of lines) for (const _ of p.matchAll(REF)) n++; return n; }

const ICON = {
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  places: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  virtues: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  doctrine: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5v13"/></svg>',
  life: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-6.5 8 6.5"/><path d="M6 10v10h12V10"/></svg>',
  worship: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v6M9 6h6"/><path d="M6 21V12a6 6 0 0 1 12 0v9z"/></svg>',
  events: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
  '': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>'
};
const XBTN = href => '<a class="xclose nvx" href="' + href + '" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>';

function ed(a, b) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
function fuzzy(q, t) {
  const a = norm(q), b = norm(t);
  if (!a) return 0;
  if (b.startsWith(a)) return 100 - b.length * 0.01;
  if (b.includes(a)) return 80 - b.indexOf(a) * 0.1;
  const words = t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(norm);
  if (words.some(w => w.startsWith(a))) return 70;
  if (a.length >= 4) { for (const w of [b.slice(0, a.length + 1), ...words]) { const d = ed(a, w); if (d <= (a.length >= 7 ? 2 : 1)) return 30 - d; } }
  let i = 0; for (const ch of b) { if (ch === a[i]) i++; if (i === a.length) break; }
  if (i === a.length && a.length >= 3) return 20 - (b.length - a.length) * 0.05;
  return -1;
}
function rank(q, idx) {
  return idx.map(t => [t, has(TITLE_MAP, t) ? Math.max(fuzzy(q, t), fuzzy(q, displayTitle(t)), ...(TITLE_ALIASES[t] || []).map(a => fuzzy(q, a))) : fuzzy(q, t)]).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(x => x[0]);
}
const topicHref = t => '#/library/nave/' + encodeURIComponent(t);

function rowsHtml(list, D, cls) {
  if (!list.length) return '<p class="dim nvempty">No topics match.</p>';
  let h = '', cur = '';
  for (const t of list) {
    const dt = displayTitle(t);
    const L = /[A-Z]/i.test(dt[0]) ? dt[0].toUpperCase() : '#';
    if (L !== cur) { cur = L; h += '<h2 class="nvletter" id="nvL-' + L + '">' + L + '</h2>'; }
    const c = cls[t] || { cat: '' };
    const n = verseCount(D[t] || []);
    h += '<a class="nvrow" href="' + topicHref(t) + '"><span class="nvico nv-' + (c.cat || 'none') + '">' + ICON[c.cat || ''] + '</span><span class="nvname">' + esc(displayTitle(t)) + '</span><span class="nvcount">' + (n ? n + (n === 1 ? ' verse' : ' verses') : 'See also') + '</span></a>';
  }
  return h;
}

export async function navesList() {
  const { idx, D, cls } = await loadAll();
  const v = C.view;
  v.innerHTML = '<section class="page nvpage">' + C.top() + XBTN('#/library') + '<h1 class="display sm nvtitle">Nave\'s Topical Bible</h1>'
    + '<div class="nvsearch"><input id="nvq" type="search" placeholder="Search topics" autocomplete="off" aria-label="Search topics" value="' + esc(S.q) + '"><div class="nvsug" id="nvsug" role="listbox" aria-label="Suggestions" hidden></div></div>'
    + '<div class="nvfeatured" id="nvfeat"></div>'
    + '<div class="nvcats" role="tablist" aria-label="Topic categories">' + CATS.map(([k, l]) => '<button type="button" role="tab" class="nvcat' + (S.cat === k ? ' on' : '') + '" data-cat="' + k + '" aria-selected="' + (S.cat === k) + '">' + l + '</button>').join('') + '</div>'
    + '<p class="nvinfo dim" id="nvinfo" aria-live="polite"></p>'
    + '<div class="nvlist" id="nvlist"></div>'
    + '<nav class="nvrail" id="nvrail" aria-label="Jump to letter">' + LETTERS.map(L => '<span data-l="' + L + '">' + L + '</span>').join('') + '</nav>'
    + '<p class="dim tiny nvfoot">Nave\'s Topical Bible (Orville J. Nave, 1896), public domain, via CCEL.</p></section>';
  const inp = v.querySelector('#nvq'), sug = v.querySelector('#nvsug'), list = v.querySelector('#nvlist'), feat = v.querySelector('#nvfeat'), info = v.querySelector('#nvinfo');
  const draw = () => {
    const q = S.q.trim();
    let pool = idx;
    if (S.cat !== 'all') pool = pool.filter(t => cls[t] && cls[t].cat === S.cat);
    const shown = q ? rank(q, pool) : pool;
    list.innerHTML = rowsHtml(shown, D, cls);
    info.textContent = shown.length + (shown.length === 1 ? ' topic' : ' topics') + (S.cat !== 'all' ? ' · ' + CATS.find(c => c[0] === S.cat)[1] : '');
    feat.hidden = !!q;
    if (!q) feat.innerHTML = '<p class="nvflabel">Featured topics</p><div class="nvfcards">' + FEATURED.filter(f => D[f[1]]).map(([label, t, art]) => '<a class="nvfcard" href="' + topicHref(t) + '" style="background-image:linear-gradient(180deg,#0000 20%,#0b0906e6),url(' + art + ')"><span>' + esc(label) + '</span></a>').join('') + '</div>';
    const available = new Set(shown.map(t => displayTitle(t)[0].toUpperCase()));
    v.querySelectorAll('#nvrail span').forEach(s => s.classList.toggle('off', !available.has(s.dataset.l)));
  };
  const drawSug = () => {
    const q = S.q.trim();
    if (!q) { sug.hidden = true; sug.innerHTML = ''; return; }
    const r = rank(q, idx).slice(0, 8);
    sug.innerHTML = r.map(t => '<a role="option" class="nvsugitem" href="' + topicHref(t) + '">' + esc(displayTitle(t)) + '</a>').join('');
    sug.hidden = !r.length;
  };
  inp.addEventListener('input', () => { S.q = inp.value; draw(); drawSug(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sug.hidden = true; inp.blur(); } if (e.key === 'Escape') sug.hidden = true; });
  inp.addEventListener('focus', drawSug);
  v.querySelector('.nvcats').addEventListener('click', e => {
    const b = e.target.closest('.nvcat'); if (!b) return;
    S.cat = b.dataset.cat;
    v.querySelectorAll('.nvcat').forEach(x => { const on = x.dataset.cat === S.cat; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    draw();
  });
  const rail = v.querySelector('#nvrail');
  let lastL = '';
  const nextLetter = L => { for (let i = LETTERS.indexOf(L) + 1; i < LETTERS.length; i++) { const el = list.querySelector('#nvL-' + LETTERS[i]); if (el) return el; } return null; };
  const jump = L => {
    if (!L || L === lastL) return; lastL = L;
    const el = list.querySelector('#nvL-' + L) || nextLetter(L);
    if (!el) return;
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
    scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - 8));
    rail.dataset.cur = L;
  };
  const atPoint = (x, y) => { const el = document.elementFromPoint(x, y); const s = el && el.closest && el.closest('#nvrail span'); return s && s.dataset.l; };
  rail.addEventListener('pointerdown', e => { e.preventDefault(); lastL = ''; try { rail.setPointerCapture(e.pointerId); } catch (z) {} rail.classList.add('drag'); jump(atPoint(e.clientX, e.clientY)); });
  rail.addEventListener('pointermove', e => { if (rail.classList.contains('drag')) jump(atPoint(e.clientX, e.clientY)); });
  const end = () => { rail.classList.remove('drag'); lastL = ''; };
  rail.addEventListener('pointerup', end); rail.addEventListener('pointercancel', end);
  draw(); drawSug();
  document.title = 'Nave\'s Topical Bible · Living Word';
}

/* ---------- topic page ---------- */
function verseRows(refs) {
  if (!refs.length) return '';
  return '<ul class="nvvlist">' + refs.map(r => '<li class="nvv"><button type="button" class="nvref" data-b="' + r.b + '" data-c="' + r.c + '" data-v="' + (r.v || 1) + '">' + esc(r.label) + '</button><button type="button" class="nvadd" data-desk-ref="' + deskRef(r) + '" aria-label="Add ' + esc(r.label) + ' to Study Desk" title="Add to Study Desk">+</button><button type="button" class="nvshare" data-share="' + deskRef(r) + '" aria-label="Share ' + esc(r.label) + '" title="Share">Share</button></li>').join('') + '</ul>';
}
function proseHtml(text) {
  /* the line's own words, with the inline refs removed (they are listed as rows below) */
  return esc(text.replace(REF, '').replace(/[\s;,.:]+$/, '').replace(/^[\s;,.]+/, '').replace(/\s{2,}/g, ' ')).trim();
}
function itemHtml(item) {
  if (item.sees) {
    const m = item.text.match(/^(.*?)(see also|also see|see,?)s+/i);
    const label = m ? m[1].trim() : '';
    const verb = m ? m[2].replace(',', '') : 'See';
    const links = item.sees.map(({ s, t }) => t ? '<a class="nvlink" href="' + topicHref(t) + '">' + esc(s) + '</a>' : esc(s)).join(', ');
    return '<p class="nvitem nvsee">' + (label ? esc(label) + ' ' : '') + esc(verb) + ' ' + links + '</p>';
  }
  const prose = proseHtml(item.text);
  return '<div class="nvitem">' + (prose ? '<span class="nvtext">' + prose + '</span>' : '') + verseRows(item.refs) + '</div>';
}

export async function navesTopic(id) {
  const { D, cls } = await loadAll();
  let term = decodeURIComponent(id);
  if (!D[term]) { const low = new Map(Object.keys(D).map(k => [k.toLowerCase(), k])); term = low.get(term.toLowerCase()) || term; }
  const lines = D[term];
  const v = C.view;
  if (!lines) { v.innerHTML = '<section class="page pset nvpage">' + XBTN('#/library/nave') + '<p class="eyebrow">Nave\'s Topical Bible</p><h1 class="display sm">Topic not found</h1></section>'; return; }
  const c = cls[term] || { cat: '', link: null };
  const secs = sections(lines, D, term);
  const all = []; for (const p of lines) for (const r of refsIn(p)) { const k = deskRef(r); if (!all.includes(k)) all.push(k); }
  const related = [];
  for (const s of secs) for (const it of [s.head].concat(s.items)) if (it && it.sees) for (const { t } of it.sees) if (t && t !== term && !related.includes(t)) related.push(t);
  const catLabel = (CATS.find(x => x[0] === c.cat) || [])[1];
  let link = '';
  if (c.link && c.link.kind === 'person') link = '<a class="nvlink nvprof" href="#/person/' + esc(c.link.id) + '">People profile</a>';
  if (c.link && c.link.kind === 'place') link = '<a class="nvlink nvprof" href="#/map/' + esc(c.link.id) + '">Map pin</a>';
  const openState = S.open[term] || {};
  {
    let prev = '';
    const dropAdj = refs => {
      const out = [];
      for (const r of refs) {
        const k = r.b + '.' + r.c + '.' + (r.v || 1);
        if (k === prev) continue;
        out.push(r); prev = k;
      }
      return out;
    };
    for (const sec of secs) {
      if (sec.head && sec.head.refs) sec.head.refs = dropAdj(sec.head.refs);
      for (const it of sec.items) if (it && it.refs) it.refs = dropAdj(it.refs);
    }
  }
  
  const body = secs.map((s, i) => {
    const items = s.items.map(itemHtml).join('');
    if (secs.length === 1 && !s.items.length) return '<div class="nvsec nvflat">' + itemHtml(s.head) + '</div>';
    const n = s.head.refs.length + s.items.reduce((a, it) => a + it.refs.length, 0);
    const open = openState[i] != null ? openState[i] : (secs.length <= 3 || i === 0);
    const headSee = !!s.head.sees;
    return '<details class="nvsec" data-i="' + i + '"' + (open ? ' open' : '') + '><summary><span class="nvhead">' + (headSee ? esc(s.head.text) : (proseHtml(s.head.text) || 'References')) + '</span>' + (n ? '<small class="nvcount">' + n + '</small>' : '') + '</summary>'
      + (headSee ? itemHtml(s.head) : verseRows(s.head.refs) ? '<div class="nvitem nvheadacts">' + verseRows(s.head.refs) + '</div>' : '') + items + '</details>';
  }).join('');
  v.innerHTML = '<section class="page pset nvpage nvtopic">' + XBTN('#/library/nave') + '<p class="eyebrow">Nave\'s Topical Bible' + (catLabel ? ' · ' + esc(catLabel) : '') + '</p><h1 class="display sm">' + esc(displayTitle(term)) + '</h1>'
    + '<div class="nvtoolbar">' + (all.length ? '<button type="button" class="nvall" data-desk-ref="' + esc(all.join(';')) + '">Add all to Study Desk</button>' : '') + link + '<span class="dim nvcount">' + (all.length ? all.length + (all.length === 1 ? ' reference' : ' references') : 'See also') + '</span></div>'
    + ((all.length || secs.some(s => [s.head].concat(s.items).some(it => it && (it.sees || !/^(see( also)?)?$/i.test((it.text || '').trim()))))) ? '<div class="nvsecs">' + body + '</div>' : '')
    + (related.length ? '<h2 class="h2 nvrelh">Related topics</h2><div class="nvrelated">' + related.map(t => '<a class="nvlink nvrel" href="' + topicHref(t) + '">' + esc(displayTitle(t)) + '</a>').join('') + '</div>' : '')
    + '<p class="dim tiny nvfoot">Nave\'s Topical Bible (Orville J. Nave, 1896), public domain, via CCEL.</p></section>';
  v.querySelectorAll('details.nvsec').forEach(d => d.addEventListener('toggle', () => { (S.open[term] ||= {})[d.dataset.i] = d.open; }));
  document.title = displayTitle(term) + ' · Living Word';
  scrollTo(0, 0);
}

async function verseText(ref) {
  const [b, c, v] = ref.split('.');
  try { const bk = await C.loadBook('kjv', b); return (bk.ch[+c - 1] || [])[+v - 1] || ''; } catch (e) { return ''; }
}
async function deskAdd(refs) {
  const d = window.lw && window.lw.desk;
  if (d && typeof d.toggle === 'function') { await d.toggle(refs.join(';')); return; }
  let added = 0, name = '';
  for (const r of refs) {
    const [b, c, v] = r.split('.');
    const res = C.addToDesk({ kind: 'verse', ref: r, label: C.refLabel(b, +c, +v), text: await verseText(r) });
    if (res.added) added++;
    name = res.studyName;
  }
  C.toast(added ? 'Added ' + added + (added === 1 ? ' verse' : ' verses') + ' to ' + name : 'Already in ' + name);
}

let bound = false;
function bind() {
  if (bound) return; bound = true;
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest || !t.closest('.nvpage')) return;
    const ref = t.closest('.nvref');
    if (ref) { e.preventDefault(); C.openPassageStudy(ref.dataset.b, +ref.dataset.c, +ref.dataset.v); return; }
    const add = t.closest('.nvadd,.nvall');
    if (add) { e.preventDefault(); const refs = (add.dataset.deskRef || '').split(';').filter(Boolean); if (refs.length) deskAdd(refs); return; }
    const sh = t.closest('.nvshare');
    if (sh) { e.preventDefault(); const f = window.LW_FEEL; if (f && f.openVerseShare) f.openVerseShare(sh.dataset.share); else C.toast('Share is not available'); return; }
  });
  /* refs inside a <summary> should open the verse, not toggle the section */
  document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('summary .nvref'); if (r) e.preventDefault(); }, true);
}

export async function navesRoute(id) { bind(); if (id) await navesTopic(id); else await navesList(); }
export function navesStats() { if (!DATA) return null; const o = { all: DATA.idx.length, unclassified: 0 }; for (const [k] of CATS) if (k !== 'all') o[k] = 0; for (const t of DATA.idx) { const c = DATA.cls[t].cat; if (c) o[c]++; else o.unclassified++; } return o; }
