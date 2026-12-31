/* Living Word serverless short links. Version 1 tables are append-only: never reorder or remove entries. */
(function (root) {
  'use strict';
  var A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var BOOKS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
  var CHAPTERS = '50,40,27,36,34,24,21,4,31,24,22,25,29,36,10,13,10,42,150,31,12,8,66,52,5,48,12,14,3,9,1,4,7,3,3,3,2,14,4,28,16,24,21,28,16,16,13,6,6,4,4,5,3,6,4,3,1,13,5,5,3,5,1,1,1,22'.split(',').map(Number);
  var FEELINGS = 'need-peace restless conflict-with-others need-strength weak sick hopeless discouraged waiting-on-god grieving-loved-one heartbroken sad afraid afraid-of-death need-courage anxious worried-about-money panicking overwhelmed angry bitter wanting-revenge lonely rejected forgotten thankful joyful guilty ashamed need-to-forgive unloved loving-difficult-person wanting-to-love doubting-god need-faith confused weary cant-sleep wanting-to-give-up tempted lust addiction envious'.split(' ');
  var THEMES = 'classic grace-rose radiant-crimson campfire stable heavens still-waters'.split(' ');
  var BGS = [];
  'peace strength hope grief-comfort fear-courage anxiety anger loneliness joy-gratitude guilt-forgiveness love doubt-faith weariness-rest temptation'.split(' ').forEach(function (m) {
    for (var i = 1; i <= 4; i++) BGS.push(m + '-0' + i);
  });
  BGS = BGS.concat(THEMES);

  function parseRef(ref) {
    var b, c, v, e;
    if (ref && typeof ref === 'object') {
      b = typeof ref.book === 'number' ? ref.book : BOOKS.indexOf(ref.book);
      c = ref.chapter; v = ref.verse; e = ref.endVerse == null ? v : ref.endVerse;
    } else {
      var m = /^([1-3]?[A-Za-z]+)\.(\d{1,3})\.(\d{1,3})(?:[-.](\d{1,3}))?$/.exec(String(ref == null ? '' : ref));
      if (!m) throw new Error('Invalid verse reference');
      b = BOOKS.indexOf(m[1]); c = +m[2]; v = +m[3]; e = m[4] == null ? v : +m[4];
    }
    if (![b, c, v, e].every(Number.isInteger) || b < 0 || b > 65 || c < 1 || c > CHAPTERS[b] || v < 1 || v > 176 || e < v || e > 176)
      throw new Error('Invalid verse reference');
    return [b, c, v, e];
  }
  function encode(data) {
    if (!data || !Array.isArray(data.refs)) throw new Error('Missing verse references');
    var refs = [].concat.apply([], data.refs).map(parseRef);
    if (!refs.length || refs.length > 12) throw new Error('Expected 1 to 12 verse references');
    var f = data.feeling || '', bg = data.bg || '';
    var fi = FEELINGS.indexOf(f), bi = BGS.indexOf(bg);
    if (f && fi < 0) throw new Error('Unknown feeling');
    if (bg && bi < 0) throw new Error('Unknown background');
    var n = 0n, mul = 1n;
    function put(v, radix) { n += BigInt(v) * mul; mul *= BigInt(radix); }
    put(refs.length <= 3 ? refs.length - 1 : 3, 4);
    if (refs.length > 3) put(refs.length - 4, 9);
    put((f ? 1 : 0) + (bg ? 2 : 0), 4);
    if (f) put(fi, 64);
    if (bg) put(bi, 128);
    refs.forEach(function (r, i) {
      var same = i > 0 && refs[i - 1][0] === r[0] && refs[i - 1][1] === r[1];
      if (same) put(66, 67);
      else {
        put(r[0], i ? 67 : 66);
        put(r[1] - 1, CHAPTERS[r[0]]);
      }
      if (r[3] > r[2]) {
        put(41, 42); put(r[2] - 1, 175); put(r[3] - r[2] - 1, 176 - r[2]);
      } else if (r[2] <= 40) put(r[2] - 1, 42);
      else { put(40, 42); put(r[2] - 41, 136); }
    });
    var s = '';
    do { s = A.charAt(Number(n % 62n)) + s; n = n / 62n; } while (n > 0n);
    return '1' + s;
  }
  function decode(code) {
    try {
      if (typeof code !== 'string' || code.length < 2 || code.length > 128 || !/^1[0-9A-Za-z]+$/.test(code)) return null;
      if (code.length > 2 && code.charAt(1) === '0') return null;
      var n = 0n;
      for (var j = 1; j < code.length; j++) n = n * 62n + BigInt(A.indexOf(code.charAt(j)));
      function get(radix) { var r = BigInt(radix), v = Number(n % r); n = n / r; return v; }
      var count = get(4);
      count = count < 3 ? count + 1 : 4 + get(9);
      var flags = get(4), feeling = '', bg = '';
      if (flags & 1) { feeling = FEELINGS[get(64)]; if (!feeling) return null; }
      if (flags & 2) { bg = BGS[get(128)]; if (!bg) return null; }
      var refs = [], passages = [], prev = null;
      for (var i = 0; i < count; i++) {
        var b, c, v, e;
        b = get(i ? 67 : 66);
        if (b === 66) { b = prev[0]; c = prev[1]; }
        else c = get(CHAPTERS[b]) + 1;
        var x = get(42);
        if (x < 40) v = e = x + 1;
        else if (x === 40) v = e = get(136) + 41;
        else { v = get(175) + 1; e = v + 1 + get(176 - v); }
        refs.push(BOOKS[b] + '.' + c + '.' + v + (e > v ? '-' + e : ''));
        passages.push({ book: b, bookId: BOOKS[b], chapter: c, verse: v, endVerse: e });
        prev = [b, c];
      }
      if (n !== 0n) return null;
      return { version: 1, refs: refs, passages: passages, feeling: feeling, bg: bg };
    } catch (err) { return null; }
  }
  function query(d) {
    return '?r=' + d.refs.join(',') + (d.feeling ? '&f=' + encodeURIComponent(d.feeling) : '') + (d.bg ? '&bg=' + encodeURIComponent(d.bg) : '');
  }
  function appHash(code) {
    var d = decode(code);
    if (!d) return '#/';
    var extra = [];
    if (d.feeling) extra.push('f=' + encodeURIComponent(d.feeling));
    if (d.bg) extra.push('bg=' + encodeURIComponent(d.bg));
    return '#/v/' + d.refs.join(',') + (extra.length ? '?' + extra.join('&') : '');
  }
  function rootTarget(path, search) {
    var m = /^\/v\/([^/]+)\/?$/.exec(path || '');
    var code = m ? m[1] : '';
    if (path === '/v' || path === '/v/' || path === '/v/index.html') code = new URLSearchParams(search || '').get('c') || '';
    var d = decode(code);
    return 'https://qsentyou.github.io/living-word/' + (d ? 'v/' + query(d) : '');
  }
  function shortUrl(data) { return 'https://qsentyou.github.io/v/' + encode(data); }
  function shareText(verses, url) {
    function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
    var out = [];
    var text = verses.map(function (v) { return clean(v.text); }).filter(Boolean).join('\n');
    var labels = verses.map(function (v) { return clean(v.label); }).filter(Boolean).join('; ');
    if (text) out.push(text);
    if (labels) out.push(labels);
    out.push(url);
    return out.join('\n');
  }
  function fromUrl(url) {
    try {
      var u = new URL(url);
      if (u.protocol !== 'https:' || u.hostname !== 'qsentyou.github.io' || u.port || u.username || u.password) return null;
      if (u.pathname === '/v' || u.pathname.indexOf('/v/') === 0) {
        var code = u.pathname.slice(3).replace(/\/$/, '');
        return appHash(code);
      }
      return null;
    } catch (e) { return null; }
  }
  /* Normalize short links opened inside the web or bundled app before routing. */
  function normalizeLocation() {
    if (!root || !root.location || !root.history) return false;
    try {
      var loc = root.location, p = loc.pathname, h = loc.hash || '', target = null, path = p;
      var direct = /^(\/living-word)?\/v(?:\/(.*))?$/.exec(p);
      if (direct) {
        var rest = (direct[2] || '').replace(/\/$/, '');
        if (!direct[1]) {
          target = appHash(rest);
          path = '/';
        } else if (rest && rest !== 'index.html' && !/[.,%]/.test(rest)) {
          target = appHash(rest);
          path = '/living-word/';
        }
      }
      if (target === null) {
        if (h === '#/v' || h === '#/v/') return false;
        var hm = /^#\/v\/([^?]*)/.exec(h);
        if (hm) {
          var decoded = hm[1];
          try { decoded = decodeURIComponent(decoded); } catch (e) {}
          if (decoded && !/[.,]/.test(decoded)) target = appHash(hm[1]);
        }
      }
      if (target === null) return false;
      root.history.replaceState(root.history.state, '', path + (path !== p ? '' : loc.search) + target);
      return true;
    } catch (e) { return false; }
  }
  function openUrl(url) {
    var target = fromUrl(url);
    if (target === null || !root || !root.location) return false;
    root.location.hash = target;
    return true;
  }
  var api = { BOOKS: BOOKS, FEELINGS: FEELINGS, BACKGROUNDS: BGS, THEMES: THEMES, encode: encode, decode: decode, shortUrl: shortUrl, appHash: appHash, rootTarget: rootTarget, shareText: shareText, fromUrl: fromUrl, openUrl: openUrl, normalizeLocation: normalizeLocation };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.LWShortLink = api;
})(typeof window !== 'undefined' ? window : null);
