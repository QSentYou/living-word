import {initPlacement} from './action-placement.js?v=0.1.136-c0b94db1';
import {initTranslucent,scheduleTranslucent} from './translucent.js?v=0.1.136-c0b94db1';
/* Living Word App-wide Theme System (THEMES-PREEM-3 + NATURE-THEMES-WIRE-3):
   7 themes: classic, grace-rose, radiant-crimson, campfire, stable, heavens, still-waters
   Persisted in localStorage 'lw.appTheme' & 'lw.colorMode' ('dark' | 'light').
   Campfire Fellowship adds painted backdrop, subtle animated ember canvas,
   and continuous looping Lo-Fi audio that pauses cleanly when a Living Scene plays. */

const KEY_THEME = 'lw.appTheme';
const KEY_MODE = 'lw.colorMode';
const KEY_CF_SCENE = 'lw.cfScene';
const KEY_CF_TRACK = 'lw.cfTrack';
const KEY_CF_MUSIC = 'lw.cfMusic';
const KEY_CF_VOL = 'lw.cfVol';
const KEY_BG_PIC = 'lw.bgPic';
const KEY_BG_SCROLL = 'lw.bgScroll';

export const APP_THEMES = [
  {
    id: 'classic',
    name: 'Classic',
    short: 'Classic',
    tagline: 'Original Living Word dark & antique gold',
    metaDark: '#0a0c12',
    metaLight: '#faf6ee',
    swatches: ['#0a0c12', '#1b1a22', '#d9b56a', '#f3dca6']
  },
  {
    id: 'grace-rose',
    name: 'Grace & Rose',
    short: 'Grace',
    tagline: 'Velvet plum & champagne rose-gold',
    metaDark: '#160d14',
    metaLight: '#fdf6f5',
    swatches: ['#160d14', '#21131e', '#e5b3a8', '#faf3ef']
  },
  {
    id: 'radiant-crimson',
    name: 'Radiant Crimson',
    short: 'Crimson',
    tagline: 'Obsidian, crisp white & ruby-crimson',
    metaDark: '#0a0a0c',
    metaLight: '#fafafa',
    swatches: ['#0a0a0c', '#18181f', '#d92638', '#f7f7f8']
  },
  {
    id: 'campfire',
    name: 'Campfire Fellowship',
    short: 'Campfire',
    tagline: 'Cozy lo-fi hearth, embers & warm music',
    metaDark: '#120d09',
    metaLight: '#faf3e8',
    swatches: ['#120d09', '#2b180c', '#f0a352', '#ffd08a']
  },
  {
    id: 'stable',
    name: 'Bethlehem Stable & Harvest',
    short: 'Stable',
    tagline: 'Warm cedar stable, lantern amber & harvest calm',
    metaDark: '#140e0a',
    metaLight: '#faf4ea',
    swatches: ['#140e0a', '#2a1c10', '#e8a852', '#f6d9a0']
  },
  {
    id: 'heavens',
    name: 'Heavens Declare',
    short: 'Heavens',
    tagline: 'Midnight indigo, silver-gold starlight',
    metaDark: '#090d18',
    metaLight: '#f4f6fb',
    swatches: ['#090d18', '#141c33', '#e8c97e', '#d8e2ff']
  },
  {
    id: 'still-waters',
    name: 'Still Waters & Wild',
    short: 'Waters',
    tagline: 'Cedar-forest slate, sage & wildflower gold',
    metaDark: '#0b1411',
    metaLight: '#f3f7f1',
    swatches: ['#0b1411', '#14241d', '#9ec4a3', '#e0c178']
  }
];


/* Bezalel campfire paintings in site/art/themes/campfire/.
   Falls back to warm hearth gradient + live ember canvas if a file is missing. */
export const CAMPFIRE_SCENES = [
  { id: 'david-ruth', name: 'David & Ruth', src: 'art/themes/campfire/campfire-david-ruth.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #59260b 0%, #2b1308 42%, #120d09 82%)' },
  { id: 'moses-elijah', name: 'Moses & Elijah', src: 'art/themes/campfire/campfire-moses-elijah.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #4d210e 0%, #241312 45%, #110c0a 84%)' },
  { id: 'paul-peter', name: 'Paul & Peter', src: 'art/themes/campfire/campfire-paul-peter.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 96%, #52290a 0%, #21180d 45%, #0f0d09 84%)' }
];

/* Asaph campfire lo-fi tracks in site/audio/campfire/. */
export const CAMPFIRE_TRACKS = [
  { id: 'campfire-lofi-1', name: 'Campfire Lo-Fi 1', src: 'audio/campfire/campfire-lofi-1.mp3' },
  { id: 'campfire-lofi-2', name: 'Campfire Lo-Fi 2', src: 'audio/campfire/campfire-lofi-2.mp3' }
];

/* Atmospheric themes share the Campfire architecture: painted full-bleed backdrop,
   animated canvas, and continuous looping Reader audio that pauses for Living Scenes. */
export const ATMOS = {
  campfire: {
    label: 'Campfire Fellowship', canvas: 'embers', music: 'Lo-Fi',
    scenes: CAMPFIRE_SCENES, tracks: CAMPFIRE_TRACKS, sceneKey: KEY_CF_SCENE, trackKey: KEY_CF_TRACK
  },
  stable: {
    label: 'Bethlehem Stable & Harvest', canvas: 'dust', music: 'Stable Music',
    scenes: [{ id: 'stable-bethlehem', name: 'Bethlehem Stable', src: 'art/themes/nature/stable-bethlehem.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' },
      { id: 'stable-harvest-fields', name: 'Harvest Fields', src: 'art/themes/nature/stable-harvest-fields.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' },
      { id: 'stable-shepherd-hillside', name: 'Shepherd Hillside', src: 'art/themes/nature/stable-shepherd-hillside.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 80%, #5a3a14 0%, #2a1c0e 45%, #140e0a 84%)' }],
    tracks: [{ id: 'stable-evening', name: 'Stable Evening', src: 'audio/nature/stable-evening.mp3' }]
  },
  heavens: {
    label: 'Heavens Declare', canvas: 'stars', music: 'Starlight Music',
    scenes: [{ id: 'stars-heavens', name: 'Starry Heavens', src: 'art/themes/nature/stars-heavens.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' },
      { id: 'stars-milky-way-sinai', name: 'Milky Way over Sinai', src: 'art/themes/nature/stars-milky-way-sinai.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' },
      { id: 'stars-sea-of-galilee', name: 'Sea of Galilee at Night', src: 'art/themes/nature/stars-sea-of-galilee.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 30%, #1b2547 0%, #0e1428 48%, #090d18 86%)' }],
    tracks: [{ id: 'stars-heavens', name: 'Heavens Declare', src: 'audio/nature/stars-heavens.mp3' }]
  },
  'still-waters': {
    label: 'Still Waters & Wild', canvas: 'mist', music: 'Waters Music',
    scenes: [{ id: 'wild-still-waters', name: 'Still Waters', src: 'art/themes/nature/wild-still-waters.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 70%, #1d3a2c 0%, #10201a 48%, #0b1411 86%)' },
      { id: 'wild-cedars-stream', name: 'Cedars by the Stream', src: 'art/themes/nature/wild-cedars-stream.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 70%, #1d3a2c 0%, #10201a 48%, #0b1411 86%)' }],
    tracks: [{ id: 'wild-still-waters', name: 'Still Waters', src: 'audio/nature/wild-still-waters.mp3' }]
  }
};
const isAtmos = id => Object.prototype.hasOwnProperty.call(ATMOS, id);

/* THEME-TOGGLES-AND-ROSE-CRIMSON-PREP: Grace & Rose / Radiant Crimson scenic paintings.
   Set ROSE_CRIMSON_SCENIC = true once site/art/themes/rose-crimson/grace-rose.jpg and
   radiant-crimson.jpg are in place. While false, no image request is made (no 404) and
   both themes keep their pure palette. */
const ROSE_CRIMSON_SCENIC = true;
const ROSE_CRIMSON = {
  'grace-rose': [{ id: 'grace-rose', name: 'Grace & Rose', src: 'art/themes/rose-crimson/grace-rose.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #4a2238 0%, #2a1422 46%, #160d14 86%)' },
    { id: 'grace-rose-garden', name: 'Rose Garden', src: 'art/themes/rose-crimson/grace-rose-garden.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #4a2238 0%, #2a1422 46%, #160d14 86%)' }],
  'radiant-crimson': [{ id: 'radiant-crimson', name: 'Radiant Crimson', src: 'art/themes/rose-crimson/radiant-crimson.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #3a0d14 0%, #1c0a0e 46%, #0a0a0c 86%)' },
    { id: 'radiant-crimson-jerusalem', name: 'Jerusalem at Dawn', src: 'art/themes/rose-crimson/radiant-crimson-jerusalem.jpg', tone: 'radial-gradient(ellipse 85% 65% at 50% 40%, #3a0d14 0%, #1c0a0e 46%, #0a0a0c 86%)' }]
};
/* Painted-art themes. Set one bgUrl to replace a theme's gradient placeholder. */
const NEW_THEME_BG = {
 'pillar-of-fire':{bgUrl:'art/themes/new/pillar-of-fire-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/pillar-of-fire-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/pillar-of-fire-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 18% 75% at 82% 85%,#f6b85ce6 0%,#c66c2788 35%,transparent 100%),radial-gradient(ellipse 55% 45% at 70% 100%,#8c431dcc,transparent 75%),linear-gradient(180deg,#090d19 0%,#171522 48%,#352016 100%)'},
 'galilee-dawn':{bgUrl:'art/themes/new/galilee-dawn-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/galilee-dawn-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/galilee-dawn-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 45% 25% at 75% 58%,#e9bd8ca6,transparent 72%),linear-gradient(180deg,#17283d 0%,#46566a 38%,#8a7770 60%,#243e49 62%,#102832 100%)'},
 'upper-room':{bgUrl:'art/themes/new/upper-room-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/upper-room-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/upper-room-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 45% 30% at 15% 65%,#d59b4c99,transparent 75%),radial-gradient(ellipse 30% 24% at 85% 55%,#b97b3b77,transparent 75%),linear-gradient(180deg,#17110e,#302117 55%,#17100c 100%)'},
 'treasures-of-the-snow':{bgUrl:'art/themes/new/treasures-of-the-snow-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/treasures-of-the-snow-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/treasures-of-the-snow-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 90% 35% at 15% 95%,#8199ac,transparent 75%),radial-gradient(ellipse 80% 30% at 90% 100%,#5d778e,transparent 75%),linear-gradient(180deg,#101c30,#243b53 55%,#40586d 100%)'},
 'bow-in-the-cloud':{bgUrl:'art/themes/new/bow-in-the-cloud-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/bow-in-the-cloud-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/bow-in-the-cloud-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 55% 25% at 10% 75%,#788b91aa,transparent 75%),radial-gradient(ellipse 60% 28% at 90% 65%,#687b91aa,transparent 75%),linear-gradient(180deg,#182735,#304650 60%,#182c2a 100%)'},
 'gethsemane-moonlight':{bgUrl:'art/themes/new/gethsemane-moonlight-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/gethsemane-moonlight-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/gethsemane-moonlight-portrait-1440x2560.webp',tone:'radial-gradient(circle at 78% 20%,#e0e5d8 0, #cbd4cc 3%,#82939b55 8%,transparent 23%),radial-gradient(ellipse 90% 40% at 0% 100%,#142d28,transparent 80%),linear-gradient(180deg,#08121e,#122637 55%,#0c1c19 100%)'}
};
const TOD_PHASES=['dawn','day','dusk','night'];
const TOD = {
 dawn:{bgUrl:'art/themes/new/evening-and-morning-dawn-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/evening-and-morning-dawn-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/evening-and-morning-dawn-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 60% 35% at 80% 75%,#e6ae86aa,transparent 75%),linear-gradient(180deg,#1c2945,#61536b 48%,#967368 80%,#30303b 100%)',light:'linear-gradient(180deg,#ece5f0,#f8e7dc 55%,#f5f0df)'},
 day:{bgUrl:'art/themes/new/evening-and-morning-day-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/evening-and-morning-day-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/evening-and-morning-day-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 55% 35% at 80% 15%,#c9a96188,transparent 75%),linear-gradient(180deg,#263e50,#40545a 55%,#354233 100%)',light:'linear-gradient(180deg,#dcecf1,#f7f1dc 60%,#edf0df)'},
 dusk:{bgUrl:'art/themes/new/evening-and-morning-dusk-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/evening-and-morning-dusk-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/evening-and-morning-dusk-portrait-1440x2560.webp',tone:'radial-gradient(ellipse 75% 35% at 20% 80%,#d58b3daa,transparent 75%),linear-gradient(180deg,#211d36,#4c3041 50%,#70462c 85%,#241b20 100%)',light:'linear-gradient(180deg,#e8dfeb,#f6dfc5 60%,#f3e5d4)'},
 night:{bgUrl:'art/themes/new/evening-and-morning-night-landscape-1920x1080.jpg',portraitUrl:'art/themes/new/evening-and-morning-night-portrait-1080x2400.webp',widePortraitUrl:'art/themes/new/evening-and-morning-night-portrait-1440x2560.webp',tone:'radial-gradient(circle at 80% 18%,#b6c0dc55,transparent 18%),linear-gradient(180deg,#070c1d,#101a35 55%,#0a1220 100%)',light:'linear-gradient(180deg,#dee3f2,#e9eaf4 55%,#f0eef5)'}
};
NEW_THEME_BG['evening-and-morning']={bgUrl:TOD.day.bgUrl,portraitUrl:TOD.day.portraitUrl,widePortraitUrl:TOD.day.widePortraitUrl,tone:TOD.day.tone};
const TOD_OVERRIDE=(()=>{try{const v=new URLSearchParams(location.search).get('tod');return TOD_PHASES.includes(v)?v:null;}catch(e){return null;}})();
function phaseAt(d=new Date()){
 if(TOD_OVERRIDE)return TOD_OVERRIDE;
 const h=d.getHours()+d.getMinutes()/60;
 return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<20?'dusk':'night';
}
let TOD_NOW=phaseAt();
const NEW_THEMES=[
 ['pillar-of-fire','Pillar of Fire','Fire','Warm rising sparks','Exodus 13:21','#100f17','#fbf4e9',['#071228','#50301c','#e99d3e','#ffe2aa'],['#e8dfd5','#ffe0a3','#f5d6b0'],['#281e16','#80501b','#664015']],
 ['galilee-dawn','Galilee Dawn','Galilee','Mist over still water','John 21:4','#0d1b23','#f1f7f5',['#161922','#365663','#bf8c40','#f5e5d1'],['#dce8eb','#e9d3bb','#f1e2d3'],['#152a30','#385d62','#294c50']],
 ['upper-room','Upper Room','Upper Room','Quiet golden lamplight','Acts 2:3','#17110e','#faf3e7',['#875d2a','#48301d','#b77e45','#f8e5bd'],['#f0e3d2','#f0ce93','#f5dfb7'],['#2c2118','#79511f','#604018']],
 ['treasures-of-the-snow','Treasures of the Snow','Snow','Slow, gentle snowfall','Job 38:22','#101c2b','#f3f7fb',['#0d3063','#3b536b','#d0d6de','#f2f7fb'],['#e1eaf3','#c5dcec','#e0edf5'],['#182838','#36566e','#29465c']],
 ['bow-in-the-cloud','Bow in the Cloud','Rainbow','Soft rain and promise','Genesis 9:13','#13232a','#f3f7f3',['#13232a','#496477','#a6bca9','#e2d5ab'],['#e0e9e5','#d9d7ad','#eee9cf'],['#1c2d2b','#455e50','#354e43']],
 ['gethsemane-moonlight','Gethsemane Moonlight','Gethsemane','Moonlit olive branches','Luke 22:39','#0a151b','#f1f5f0',['#0a1a2d','#223d3b','#e6e0d1','#e1e8dc'],['#e0e8e1','#c1d6c6','#dce8dd'],['#182b25','#3c5b4c','#2e4a3d']],
 ['evening-and-morning','Evening and Morning','Day & Night','Changes with local time','Genesis 1:5','#142330','#f6f2e9',['#142330','#66576e','#d6aa80','#f5eddb'],['#e5e5eb','#eed4b7','#f5e5d1'],['#252735','#4c506d','#3d415c']]
];
for(const [id,name,short,tagline,verse,metaDark,metaLight,swatches] of NEW_THEMES)
 APP_THEMES.push({id,name,short,tagline,verse,metaDark,metaLight,swatches});
const OLD_THEME_VERSES={classic:'Psalm 119:105','grace-rose':'Ephesians 2:8','radiant-crimson':'Isaiah 1:18',campfire:'Psalm 133:1',stable:'Luke 2:7',heavens:'Psalm 19:1','still-waters':'Psalm 23:2'};
const OLD_THEME_SHORT={classic:'Gold and deep ink','grace-rose':'Plum and rose petals','radiant-crimson':'Obsidian and radiance',campfire:'Warmth of a hearth',stable:'Lanterns and harvest',heavens:'Silver and starlight','still-waters':'Forest mist and ripples'};
for(const t of APP_THEMES){if(OLD_THEME_VERSES[t.id]){t.verse=OLD_THEME_VERSES[t.id];t.tagline=OLD_THEME_SHORT[t.id];}}
function themeCardsHTML(){
 return APP_THEMES.map(t=>{
  const on=t.id===currentTheme();
  return '<button type="button" class="thcard'+(on?' on':'')+'" data-apptheme="'+t.id+'" aria-pressed="'+on+'">'
   +'<span class="thsws">'+t.swatches.map(c=>'<span class="thsw" style="background:'+c+'"></span>').join('')+'</span>'
   +'<span class="thmeta"><b>'+t.name+'</b><small class="thdesc">'+t.tagline+'</small><small class="thverse">'+t.verse+'</small></span></button>';
 }).join('');
}


const isScenic = id => Object.prototype.hasOwnProperty.call(NEW_THEME_BG,id) || isAtmos(id) || (ROSE_CRIMSON_SCENIC && Object.prototype.hasOwnProperty.call(ROSE_CRIMSON, id));
const bgPicOn = () => ls.get(KEY_BG_PIC) !== '0';
const bgScrollOn = () => ls.get(KEY_BG_SCROLL) !== '0';
const atmosOf = id => ATMOS[id] || ATMOS.campfire;

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

const validTheme = id => APP_THEMES.some(t => t.id === id);
export function currentTheme() { const v = ls.get(KEY_THEME); return validTheme(v) ? v : 'classic'; }
export function currentMode() { return ls.get(KEY_MODE) === 'light' ? 'light' : 'dark'; }
/* Scene/track for the active atmospheric theme (campfire keeps its saved picks). */
export function currentCfScene(theme) {
  const a = atmosOf(theme || currentTheme());
  const id = a.sceneKey ? ls.get(a.sceneKey) : null;
  return a.scenes.find(s => s.id === id) || a.scenes[0];
}
export function currentCfTrack(theme) {
  const a = atmosOf(theme || currentTheme());
  const id = a.trackKey ? ls.get(a.trackKey) : null;
  return a.tracks.find(t => t.id === id) || a.tracks[0];
}

const reducedMotion = () => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
};

let CTX = { toast: () => {}, I: { x: '✕' } };

/* ---- SVG icons ---- */
const IC_PALETTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a1.5 1.5 0 0 1 0-3h3.5A4.5 4.5 0 0 0 21 8.5C21 5.5 17 3 12 3z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>';
const IC_FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.5 3.2-2 4.8-2 7.5a3.5 3.5 0 0 0 7 0c0-2.5-1.3-4.6-2.8-6.2C16.8 6 19 9.2 19 13a7 7 0 1 1-14 0c0-3.6 2.5-6.7 7-10z"/></svg>';
const IC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/></svg>';
const IC_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/></svg>';
const IC_MUSIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
const IC_IMG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 15l-5-4-4 4-3-2-6 5"/></svg>';
const IC_SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const IC_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.2A8 8 0 1 1 8.8 4 6.5 6.5 0 0 0 20 15.2z"/></svg>';

/* ---- Campfire Backdrop & Ember Canvas ---- */
const CF = {
  bg: null,
  imgLayer: null,
  canvas: null,
  ctx: null,
  raf: 0,
  running: false,
  particles: [],
  w: 0,
  h: 0,
  imgCache: new Map(),
  lastTs: 0
};

function ensureCampfireDOM() {
  if (CF.bg) return;
  const bg = document.createElement('div');
  bg.id = 'cfbg';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="cf-img"></div><canvas id="cfembers"></canvas><div class="cf-vignette"></div>';
  document.body.insertBefore(bg, document.body.firstChild);
  CF.bg = bg;
  CF.imgLayer = bg.querySelector('.cf-img');
  CF.canvas = bg.querySelector('#cfembers');
  CF.ctx = CF.canvas.getContext('2d');
  addEventListener('resize', resizeEmbers, { passive: true });
}

function loadCampfireImage(src) {
  if (CF.imgCache.has(src)) return CF.imgCache.get(src);
  const p = new Promise(res => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im.naturalWidth > 0);
    im.onerror = () => res(false);
    im.src = src;
  });
  CF.imgCache.set(src, p);
  return p;
}

function widePortrait(){return innerWidth>=600||(innerWidth/innerHeight>=.55&&innerWidth>480);}
function selectedSrc(sc){
 if(!sc)return '';
 if(sc.portrait&&pxPortrait())return sc.widePortrait&&widePortrait()&&!lowEnd()?sc.widePortrait:sc.portrait;
 return sc.src;
}
async function applyCampfireScene() {
  const th=currentTheme();
  ensureCampfireDOM();
  if(!document.getElementById('theme-background-css')){
    const l=document.createElement('link');l.id='theme-background-css';l.rel='stylesheet';
    l.href='theme-background.css'+new URL(import.meta.url).search;document.head.appendChild(l);
  }
  const sc=activeScene(th),L=CF.imgLayer;
  CF.bg.dataset.theme=th;CF.bg.dataset.canvas=THEME_FX[th]||'';
  CF.bg.dataset.scene=sc?sc.id:th;
  const tone=sc?sc.tone:'radial-gradient(ellipse 100% 60% at 50% 0%,rgba(181,143,72,.32),transparent 70%),radial-gradient(ellipse 80% 55% at 100% 85%,rgba(120,100,70,.20),transparent 72%)';
  const src=sc&&bgPicOn()?selectedSrc(sc):'';
  if(src&&L.dataset.src===src&&L.classList.contains('has-art'))return;
  L.style.backgroundImage=bgPicOn()?tone:'none';L.classList.remove('has-art');delete L.dataset.src;
  pxSync();
  if(!src)return;
  const ok=await loadCampfireImage(src);
  if(currentTheme()!==th||selectedSrc(activeScene(th))!==src||!bgPicOn())return;
  if(ok){L.style.backgroundImage='url("'+src+'")';L.dataset.src=src;L.classList.add('has-art');}
}

function glow(c, x, y, r, rgb, a) {
  if (a <= 0.003 || r <= 1) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
  g.addColorStop(0.42, 'rgba(' + rgb + ',' + (a * 0.42).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(' + rgb + ',0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
/* 1 at the flanking edges, ~0.22 through the center reading column */
function flank(x, w) {
  const d = Math.min(1, Math.abs(x / w - 0.5) / 0.42);
  return 0.22 + 0.78 * d * d * (3 - 2 * d);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const sideX = (w, lo, hi) => (Math.random() < 0.5 ? rnd(lo, hi) : 1 - rnd(lo, hi)) * w;

function pxActive(){return false;}
function pxSync(){
  if(!CF.imgLayer)return;
  const orientation=pxPortrait()+':'+(widePortrait()&&!lowEnd());
  if(NEW_THEME_BG[currentTheme()]&&CF.orientation!==undefined&&CF.orientation!==orientation)queueMicrotask(applyCampfireScene);
  CF.orientation=orientation;
  CF.imgLayer.style.transform='none';
  CF.imgLayer.style.backgroundPosition=CF.bg&&CF.bg.dataset.scene==='stable-bethlehem'?'6% 64%':pxPortrait()?'50% 68%':'50% 50%';
}
function pxPortrait(){return innerHeight>innerWidth||innerWidth<=720;}
const PX={on:false};
function initParallax(){
  if(PX.on)return;PX.on=true;
  addEventListener('resize',pxSync,{passive:true});
  try{matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>syncAll());}catch(e){}
  try{const c=navigator.connection;if(c&&c.addEventListener)c.addEventListener('change',()=>syncAll());}catch(e){}
}

/* Fixed theme backgrounds and lightweight ambient effects */
const THEME_FX = {
  classic:'motes', 'grace-rose':'petals', 'radiant-crimson':'rays',
  campfire:'embers', stable:'harvest', heavens:'stars', 'still-waters':'waters',
  'pillar-of-fire':'sparks','galilee-dawn':'mist','upper-room':'lamp',
  'treasures-of-the-snow':'snow','bow-in-the-cloud':'drops','gethsemane-moonlight':'branches',
  'evening-and-morning':'time-of-day'
};
function lowEnd() {
  const c=navigator.connection;
  return (navigator.deviceMemory>0&&navigator.deviceMemory<=4)||
    (navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4)||!!(c&&c.saveData);
}
const frac=x=>x-Math.floor(x);
const rgba=(rgb,a)=>'rgba('+rgb+','+Math.max(0,Math.min(1,a)).toFixed(3)+')';
const SPRITES={};
function soft(c,x,y,rx,ry,rgb,a) {
  if(a<=.003)return;
  let sp=SPRITES[rgb];
  if(!sp){
    sp=SPRITES[rgb]=document.createElement('canvas');sp.width=sp.height=64;
    const k=sp.getContext('2d'),g=k.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,rgba(rgb,1));g.addColorStop(.35,rgba(rgb,.38));g.addColorStop(1,rgba(rgb,0));
    k.fillStyle=g;k.fillRect(0,0,64,64);
  }
  c.globalAlpha=Math.min(1,a);c.drawImage(sp,x-rx,y-ry,rx*2,ry*2);c.globalAlpha=1;
}
function ray(c,w,h,x,width,rgb,a) {
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,rgba(rgb,a));g.addColorStop(1,rgba(rgb,0));
  c.fillStyle=g;c.beginPath();c.moveTo(x,0);c.lineTo(x+width,0);
  c.lineTo(x+width+w*.30,h);c.lineTo(x+w*.10,h);c.closePath();c.fill();
}
function resizeEmbers() {
  if(!CF.canvas)return;
  const dpr=Math.min(window.devicePixelRatio||1,lowEnd()?1:1.5);
  const w=window.innerWidth||360,h=window.innerHeight||640;
  CF.w=w;CF.h=h;
  if(CF.canvas.width!==Math.round(w*dpr))CF.canvas.width=Math.round(w*dpr);
  if(CF.canvas.height!==Math.round(h*dpr))CF.canvas.height=Math.round(h*dpr);
  if(CF.ctx)CF.ctx.setTransform(dpr,0,0,dpr,0,0);
}
function makeThemeParticles(th) {
  const low=lowEnd(),n=low?6:(innerWidth>=840?30:20);
  CF.particles=Array.from({length:n},(_,i)=>({
    x:i%4===3?rnd(.32,.68):(i%2?rnd(.68,.99):rnd(.01,.32)),
    y:Math.random(),r:rnd(.8,1.8),ph:rnd(0,6.283),sp:rnd(.6,1.4),a:rnd(.35,.75)
  }));
  CF.key=th+':'+low;
}
function drawElement(c,w,h,t,L,m) {
  const low=lowEnd();
  if(m==='rays'){
    for(let i=0;i<(low?1:3);i++)
      ray(c,w,h,w*(-.05+i*.42)+Math.sin(t*.3+i*2)*w*.04,w*.10,L?'117,92,57':'255,222,185',.12+.05*Math.sin(t*.6+i));
  }else if(m==='embers'){
    soft(c,w*.08,h,w*.55,h*.3,L?'160,90,30':'255,145,55',.17*(.85+.15*Math.sin(t*1.7)));
  }else if(m==='harvest'){
    soft(c,0,h*.35,w*.5,h*.35,L?'150,110,45':'255,200,120',.10+.025*Math.sin(t*.7));
  }else if(m==='waters'){
    for(let i=0;i<(low?2:4);i++)
      soft(c,w*frac(i/4+t*.008),h*(.58+i*.11),w*.38,h*.055,L?'255,255,255':'180,210,195',L?.30:.16);
    for(let i=0;i<(low?2:5);i++){
      const p=frac(t*.1+i/5);
      c.strokeStyle=rgba(L?'45,100,88':'180,218,200',.32*Math.sin(Math.PI*p));c.lineWidth=1;
      c.beginPath();c.ellipse(w*(i%2?.86:.14),h*(.62+(i%4)*.1),8+p*65,2+p*12,0,0,6.283);c.stroke();
    }
  }
  for(const p of CF.particles){
    let x=p.x*w+Math.sin(t*.45+p.ph)*9,y=h*frac(p.y-t*.008*p.sp);
    const pulse=.5+.5*Math.sin(t*1.2*p.sp+p.ph);
    let col=L?'120,88,32':'239,211,151',a=p.a*(.55+.45*pulse);
    if(m==='embers'){
      y=h*(1.03-frac(p.y+t*.035*p.sp)*1.06);
      col=L?'150,72,20':'255,174,82';
      soft(c,x,y,p.r*4,p.r*4,col,a*.35);
    }else if(m==='stars'){
      y=h*p.y*.85;col=L?'65,75,125':'232,232,255';a=p.a*(.2+.8*pulse);
    }else if(m==='petals'||m==='harvest'){
      y=h*(frac(p.y+t*(m==='petals'?.022:.009)*p.sp)*1.08-.04);
      c.save();c.translate(x,y);c.rotate(p.ph+t*(m==='petals'?.35:.05)*p.sp);
      c.fillStyle=rgba(m==='petals'?(L?'159,76,105':'235,174,181'):(L?'132,91,30':'239,194,115'),p.a*.7);
      c.beginPath();
      if(m==='petals')c.ellipse(0,0,2+p.r*1.7,1.2+p.r*(.5+.5*pulse),0,0,6.283);
      else c.ellipse(0,0,p.r*2,.65,0,0,6.283);
      c.fill();c.restore();continue;
    }else if(m==='waters'){
      col=L?'50,110,80':'213,226,145';a*=pulse;
      soft(c,x,y,p.r*4,p.r*4,col,a*.4);
    }else if(m==='rays')col=L?'125,95,65':'255,224,193';
    c.fillStyle=rgba(col,a*.8);c.beginPath();c.arc(x,y,p.r,0,6.283);c.fill();
  }
}
function clearThemeCanvas(){if(CF.ctx)CF.ctx.clearRect(0,0,CF.w,CF.h);}
function startEmbers(){
  const th=currentTheme(),root=document.documentElement,low=lowEnd();
  root.dataset.themeFx=reducedMotion()?'reduced':low?'low':'full';
  ensureCampfireDOM();
  if(reducedMotion()||!bgPicOn()||fxChoice()!=='auto'){stopEmbers();clearThemeCanvas();return;}
  if(document.hidden||document.body.classList.contains('playing')){stopEmbers();return;}
  const changed=CF.key!==th+':'+low;
  if(changed){makeThemeParticles(th);clearThemeCanvas();}
  CF.mode=th;
  if(changed||CF.w!==innerWidth||CF.h!==innerHeight||CF.low!==low){resizeEmbers();CF.low=low;}
  CF.bg.classList.add('live');CF.bg.classList.remove('pan-paused');
  if(CF.running)return;
  CF.running=true;CF.lastTs=performance.now();
  const tick=ts=>{
    if(!CF.running)return;
    CF.raf=requestAnimationFrame(tick);
    if(ts-CF.lastTs<(lowEnd()?66:32))return;
    const dt=Math.min(.1,Math.max(0,(ts-CF.lastTs)/1000));
    CF.lastTs=ts;CF.time=(CF.time||0)+dt;
    const c=CF.ctx;if(!c)return;
    c.clearRect(0,0,CF.w,CF.h);
    drawThemeAmbient(c,CF.w,CF.h,CF.time,currentMode()==='light',currentTheme());
    CF.frames=(CF.frames||0)+1;
  };
  CF.raf=requestAnimationFrame(tick);
}

const SIG={theme:'',next:0,start:0,active:false,count:0,lastScroll:-10000};
const sigDelay=()=>45000+Math.random()*45000;
const scrollBusy=()=>performance.now()-SIG.lastScroll<1200;
function signatureAllowed(){return !reducedMotion()&&!lowEnd()&&bgPicOn()&&fxChoice()==='auto'&&!document.hidden&&!document.body.classList.contains('playing');}
for(const ev of ['scroll','wheel','touchmove'])addEventListener(ev,()=>{
 SIG.lastScroll=performance.now();
 if(SIG.active){SIG.active=false;SIG.next=performance.now()+sigDelay();}
},{passive:true,capture:true});

function drawNewAmbient(c,w,h,t,L,th){
 const low=lowEnd();
 let m={
  'pillar-of-fire':'embers','galilee-dawn':'mist','upper-room':'lamp',
  'treasures-of-the-snow':'snow','bow-in-the-cloud':'drops','gethsemane-moonlight':'branches'
 }[th];
 if(th==='evening-and-morning'){
  if(TOD_NOW==='dawn')m='dawn';
  else if(TOD_NOW==='day')m='motes';
  else if(TOD_NOW==='dusk')m='dusk';
  else m='stars';
 }
 if(m==='embers'){drawElement(c,w,h,t*1.35,L,'embers');return;}
 if(m==='stars'){
  if(th!=='evening-and-morning'||!CF.imgLayer.classList.contains('has-art')){drawElement(c,w,h,t,L,'stars');return;}
  // Keep the Evening and Morning stars within the clean painted sky.
  for(const p of CF.particles){
   const z=eveningSkyPoint(w,h,.08+p.x*.84,.02+p.y*(pxPortrait()?.60:.52));
   if(!eveningSkyClear(w,h,z.x+Math.sin(t*.45+p.ph)*3,z.y))continue;
   const pulse=.5+.5*Math.sin(t*1.2*p.sp+p.ph);
   c.fillStyle=rgba(L?'65,75,125':'232,232,255',p.a*(.2+.8*pulse)*.8);
   c.beginPath();c.arc(z.x+Math.sin(t*.45+p.ph)*3,z.y,p.r,0,6.283);c.fill();
  }
  return;
 }
 if(m==='motes'){drawElement(c,w,h,t*.65,L,'motes');return;}
 if(m==='dawn'){drawElement(c,w,h,t*.55,L,'rays');return;}
 if(m==='mist'){
  for(let i=0;i<(low?2:5);i++){
   const x=w*(frac(i/5+t*.012*(1+i*.1))*1.5-.25);
   soft(c,x,h*(.55+i*.085),w*.38,h*(.035+i*.006),L?'255,255,255':'221,218,204',L?.34:.20);
  }
 }else if(m==='lamp'){
  const f=.82+.10*Math.sin(t*5.1)+.05*Math.sin(t*8.3+1)+.03*Math.sin(t*2.2);
  soft(c,w*.08,h*.68,w*.48,h*.28,L?'151,95,30':'255,182,86',(L?.14:.24)*f);
  if(!low)soft(c,w*.94,h*.60,w*.36,h*.22,L?'151,95,30':'255,182,86',(L?.09:.14)*(1.8-f));
 }else if(m==='snow'||m==='drops'){
  for(const p of CF.particles){
   const ph=frac(p.y+t*(m==='snow'?.018:.065)*p.sp);
   const x=p.x*w+(m==='snow'?Math.sin(t*.5+p.ph)*14:0),y=h*(ph*1.08-.04);
   if(m==='snow'){
    c.fillStyle=rgba(L?'87,116,143':'231,241,250',p.a*.85);
    c.beginPath();c.arc(x,y,p.r*1.35,0,6.283);c.fill();
   }else{
    c.strokeStyle=rgba(L?'65,105,119':'188,216,222',p.a*.5);c.lineWidth=1;
    c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y+5+p.r*2);c.stroke();
    if(ph>.94&&!low){
     const q=(ph-.94)/.06;
     c.strokeStyle=rgba(L?'65,105,119':'188,216,222',.2*(1-q));
     c.beginPath();c.ellipse(x,h*.96,3+q*10,1+q*3,0,0,6.283);c.stroke();
    }
   }
  }
 }else if(m==='branches'){
  const n=low?2:4;
  for(let i=0;i<n;i++){
   c.save();
   const side=i%2;
   c.translate(side?w:0,h*(.04+Math.floor(i/2)*.65));
   c.scale(side?-1:1,1);
   c.rotate(.20+Math.sin(t*.48+i*1.4)*.055);
   const len=Math.min(w*.42,240)*(i<2?1:.72);
   const col=L?'44,73,58':'151,175,148';
   c.strokeStyle=rgba(col,L?.25:.28);c.lineWidth=2;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.55,len*.13,len,len*.52);c.stroke();
   for(let j=1;j<=(low?4:7);j++){
    const q=j/8,x=len*q,y=len*(.13*q+.39*q*q);
    for(const side2 of [-1,1]){
     c.fillStyle=rgba(col,L?.19:.20);
     c.beginPath();c.ellipse(x+4,y+side2*7,11,3.6,side2*.7+.3,0,6.283);c.fill();
    }
   }
   c.restore();
  }
 }else if(m==='dusk'){
  soft(c,w*.15,h*.85,w*.85,h*.38,L?'190,119,43':'245,160,73',.16+.04*Math.sin(t*.45));
  soft(c,w*.9,h*.70,w*.5,h*.28,L?'190,119,43':'231,143,75',.10+.025*Math.sin(t*.35+1));
 }
}
function flame(c,x,y,width,height,col,a){
 c.fillStyle=rgba(col,a);c.beginPath();c.moveTo(x,y-height);
 c.bezierCurveTo(x+width*.2,y-height*.55,x+width,y-height*.32,x+width*.55,y);
 c.bezierCurveTo(x+width*.25,y+height*.2,x-width*.7,y+height*.12,x-width*.6,y-height*.18);
 c.bezierCurveTo(x-width*.5,y-height*.45,x-width*.05,y-height*.6,x,y-height);c.fill();
}
function drawSignature(c,w,h,th,p,L){
 const a=Math.sin(Math.PI*Math.max(0,Math.min(1,p)));
 c.save();
 if(th==='pillar-of-fire'){
  const pt=paintedPoint(w,h,[.848,.86],[.775,.79]);
  const x=pt?pt.x:w*.84,bottom=pt?pt.y:h*.94,height=pt?h*(pxPortrait()?.32:.40):h*.75;
  const breath=1+.20*Math.sin(p*Math.PI*4);
  soft(c,x,bottom-height*.5,w*.25*breath,height*.7,L?'165,97,30':'255,166,65',.40*a);
  flame(c,x,bottom,w*(pt?.07:.13)*breath,height*breath,L?'161,91,25':'255,184,88',.30*a);
  flame(c,x,bottom,w*(pt?.035:.06)*breath,height*.76*breath,L?'184,117,35':'255,230,166',.30*a);
 }else if(th==='galilee-dawn'){
  const x=w*(-.5+1.5*p);
  ray(c,w,h,x,w*.16,L?'133,106,65':'255,232,181',.42*a);
  ray(c,w,h,x+w*.19,w*.07,L?'133,106,65':'255,232,181',.25*a);
  c.strokeStyle=rgba(L?'48,99,111':'207,231,230',.5*a);c.lineWidth=1.5;
  c.beginPath();c.ellipse(w*.72,h*.76,12+p*w*.36,4+p*w*.10,0,0,6.283);c.stroke();
 }else if(th==='upper-room'){
  const x=w*(-.1+1.2*p),y=54+Math.sin(p*Math.PI*2)*6;
  soft(c,x,y-16,48,48,'255,187,91',.38*a);
  flame(c,x,y,17,48,L?'160,91,24':'255,184,86',.78*a);
  flame(c,x,y,8,27,L?'190,126,35':'255,233,170',.85*a);
 }else if(th==='treasures-of-the-snow'){
  const x=w-38,y=h*.79,R=Math.min(25,w*.07);
  soft(c,x,y,52,52,L?'70,120,165':'180,224,255',.32*a);
  c.strokeStyle=rgba(L?'43,91,130':'225,244,255',.85*a);c.lineWidth=1.5;
  c.beginPath();
  for(let i=0;i<6;i++){
   const ang=i*Math.PI/3;
   c.moveTo(x,y);c.lineTo(x+Math.cos(ang)*R,y+Math.sin(ang)*R);
   for(const d of [-1,1]){
    const bx=x+Math.cos(ang)*R*.58,by=y+Math.sin(ang)*R*.58;
    c.moveTo(bx,by);c.lineTo(bx+Math.cos(ang+d*.65)*R*.32,by+Math.sin(ang+d*.65)*R*.32);
   }
  }
  c.stroke();
 }else if(th==='bow-in-the-cloud'&&CF.imgLayer.classList.contains('has-art')){
  // Shimmer along the rainbow already painted in the released artwork.
  const wide=CF.imgLayer.dataset.src&&CF.imgLayer.dataset.src.includes('1440x2560');
  const pts=pxPortrait()?(wide?[[.31,.782],[.52,.752],[.74,.782]]:[[.26,.782],[.52,.752],[.79,.782]]):[[.56,.90],[.68,.775],[.81,.73]];
  for(let i=0;i<7;i++){
   const q=i/6,lead=Math.max(0,1-Math.abs(q-p)*2.2);
   let x,y;
   if(q<=.5){const u=q*2;x=pts[0][0]+(pts[1][0]-pts[0][0])*u;y=pts[0][1]+(pts[1][1]-pts[0][1])*Math.sin(u*Math.PI/2);}
   else{const u=(q-.5)*2;x=pts[1][0]+(pts[2][0]-pts[1][0])*u;y=pts[1][1]+(pts[2][1]-pts[1][1])*(1-Math.cos(u*Math.PI/2));}
   const pt=paintedPoint(w,h,[x,y],[x,y],true);
   soft(c,pt.x,pt.y,Math.max(18,w*.10),Math.max(12,h*.018),L?'117,102,143':'255,246,222',.25*a*(.35+.65*lead));
  }
 }else if(th==='bow-in-the-cloud'){
  const colors=L?['178,104,42','163,137,38','49,122,85','44,105,153','104,76,151']:['243,169,104','239,218,137','151,211,157','133,184,228','181,155,222'];
  const R=Math.min(w*.65,420),cx=w*.5,cy=h*(.83-.04*p);
  c.lineWidth=5;
  colors.forEach((col,i)=>{
   c.strokeStyle=rgba(col,.35*a);c.beginPath();
   c.arc(cx,cy,R-i*5,Math.PI,Math.PI+Math.PI*Math.min(1,.15+p*1.8));c.stroke();
  });
 }else if(th==='gethsemane-moonlight'){
  const moon=gethsemaneMoon(w,h);
  const x=moon.x+w*(-.45+.9*p),y=moon.y;
  if(!CF.imgLayer.classList.contains('has-art'))soft(c,moon.x,moon.y,55,55,L?'255,255,255':'222,229,211',.5*a);
  for(let i=0;i<4;i++)soft(c,x+(i-1.5)*32,y+(i%2?8:-5),65,31,L?'105,120,126':'32,43,55',.62*a);
 }else if(th==='evening-and-morning'&&TOD_NOW==='night'){
  const painted=CF.imgLayer.classList.contains('has-art');
  const start=painted?eveningSkyPoint(w,h,.66-.30*p,.08+.22*p):{x:w*(.12+.72*p),y:h*(.10+.22*p)};
  const x=start.x,y=start.y;
  const col=L?'57,70,122':'239,240,255';
  const tx=painted?x+70:x-90,ty=painted?y-24:y-32;
  const g=c.createLinearGradient(tx,ty,x,y);
  g.addColorStop(0,rgba(col,0));g.addColorStop(1,rgba(col,.85*a));
  c.strokeStyle=g;c.lineWidth=2;c.beginPath();c.moveTo(tx,ty);c.lineTo(x,y);c.stroke();
  soft(c,x,y,7,7,col,.8*a);
 }
 c.restore();
}
function eveningSkyPoint(w,h,x,y){
 const p=pxPortrait(),wide=p&&(CF.imgLayer.dataset.src||'').includes('1440x2560');
 const iw=p?(wide?1440:1080):1920,ih=p?(wide?2560:2400):1080;
 const scale=Math.max(w/iw,h/ih),dw=iw*scale,dh=ih*scale;
 return {x:(w-dw)*.5+x*dw,y:(h-dh)*(p?.68:.5)+y*dh};
}
function eveningSkyClear(w,h,x,y){
 const origin=eveningSkyPoint(w,h,0,0),end=eveningSkyPoint(w,h,1,1);
 const ix=(x-origin.x)/(end.x-origin.x),iy=(y-origin.y)/(end.y-origin.y);
 if(pxPortrait())return iy<.62&&!((iy>.39&&ix<.31)||(iy>.39&&ix>.76));
 return iy<.55&&!((iy>.23&&ix<.32)||(iy>.19&&ix>.82));
}
function paintedPoint(w,h,portrait,landscape,exact){
 if(!CF.imgLayer.classList.contains('has-art'))return null;
 const p=pxPortrait(),wide=p&&CF.imgLayer.dataset.src&&CF.imgLayer.dataset.src.includes('1440x2560');
 const widePoints={'gethsemane-moonlight':[.719,.094],'pillar-of-fire':[.80,.862]};
 const f=!exact&&wide&&widePoints[currentTheme()]?widePoints[currentTheme()]:p?portrait:landscape;
 const iw=p?(wide?1440:1080):1920,ih=p?(wide?2560:2400):1080;
 const scale=Math.max(w/iw,h/ih),dw=iw*scale,dh=ih*scale;
 return {x:(w-dw)*.5+f[0]*dw,y:(h-dh)*(p?.68:.5)+f[1]*dh};
}
function gethsemaneMoon(w,h){return paintedPoint(w,h,[.638,.092],[.719,.136])||{x:w*.78,y:h*.20};}

function drawThemeAmbient(c,w,h,t,L,th){
 if(!NEW_THEME_BG[th]){drawElement(c,w,h,t,L,THEME_FX[th]);return;}
 drawNewAmbient(c,w,h,t,L,th);
 const now=performance.now(),key=th+(th==='evening-and-morning'?':'+TOD_NOW:'');
 const has=th!=='evening-and-morning'||TOD_NOW==='night';
 if(SIG.theme!==key){SIG.theme=key;SIG.active=false;SIG.next=now+sigDelay();}
 if(!signatureAllowed()||!has){SIG.active=false;return;}
 if(!SIG.active&&now>=SIG.next&&!scrollBusy()){
  SIG.active=true;SIG.start=now;SIG.count++;
 }
 if(SIG.active){
  const dur=th==='evening-and-morning'?1.8:th==='bow-in-the-cloud'?7:4.5;
  const p=(now-SIG.start)/(1000*dur);
  if(p>=1||scrollBusy()){SIG.active=false;SIG.next=now+sigDelay();}
  else drawSignature(c,w,h,th,p,L);
 }
}

function stopEmbers(){
  if(SIG.active){SIG.active=false;SIG.next=performance.now()+sigDelay();}
  CF.running=false;
  if(CF.raf){cancelAnimationFrame(CF.raf);CF.raf=0;}
  if(CF.bg){CF.bg.classList.add('pan-paused');CF.bg.classList.remove('live');}
}

/* ---- Campfire Lo-Fi Audio Player (continuous across chapters, pauses for Living Scenes) ---- */
const AUD = {
  el: null,
  playing: false,
  pausedByScene: false,
  trackId: null,
  themeId: null,
  gen: 0
};

/* Theme music volume: 0..100, persisted in lw.cfVol, default 42 */
function readCfVol() {
  const raw = ls.get(KEY_CF_VOL);
  if (raw === null || raw === undefined || String(raw).trim() === '') return 42;
  const n = Number(raw);
  if (!Number.isFinite(n)) return 42;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function applyCfVol() {
  if (AUD.el) AUD.el.volume = readCfVol() / 100;
}

function setCfVol(v, source) {
  const n = Number(v);
  const vol = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 42;
  ls.set(KEY_CF_VOL, String(vol));
  if (AUD.el) AUD.el.volume = vol / 100;
  syncCfVolUI(source);
  return vol;
}

function volSliderHTML(where) {
  const v = readCfVol();
  return '<label class="cfvol' + (where === 'pop' ? ' cfvol-pop' : '') + '" title="Volume">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z"/><path d="M15.5 8.8a4.2 4.2 0 0 1 0 6.4"/></svg>'
    + '<input type="range" class="cfvolr" min="0" max="100" step="1" value="' + v + '" data-cfvol="1" aria-label="Theme music volume">'
    + '</label>';
}

function syncCfVolUI(source) {
  const v = readCfVol();
  document.querySelectorAll('input[data-cfvol]').forEach(inp => {
    if (inp !== source && inp.value !== String(v)) inp.value = String(v);
    inp.setAttribute('aria-valuetext', v + '%');
  });
}

function ensureAudio() {
  if (AUD.el) { applyCfVol(); return AUD.el; }
  const a = new Audio();
  a.loop = true;
  a.preload = 'none';
  a.volume = readCfVol() / 100;
  a.addEventListener('error', () => {
    if (AUD.playing) {
      AUD.playing = false;
      ls.set(KEY_CF_MUSIC, 'off');
      syncCampfireUI();
    }
  });
  a.addEventListener('ended', () => {
    if (AUD.playing) {
      a.currentTime = 0;
      a.play().catch(() => {});
    }
  });
  AUD.el = a;
  return a;
}

async function playCampfireMusic(userInitiated) {
  const th = currentTheme();
  if (!isAtmos(th)) return false;
  if (document.body.classList.contains('playing')) return false;
  const tr = currentCfTrack(th);
  const a = ensureAudio();
  const gen = ++AUD.gen;
  if (AUD.trackId !== tr.id || AUD.themeId !== th) {
    try { a.pause(); } catch (e) {}
    AUD.trackId = tr.id;
    AUD.themeId = th;
    a.src = tr.src;
    applyCfVol();
  }
  try {
    await a.play();
    if (gen !== AUD.gen || currentTheme() !== th) {
      /* A newer request (theme switch / pause) superseded this one */
      if (gen === AUD.gen) { try { a.pause(); } catch (e) {} }
      return false;
    }
    AUD.playing = true;
    AUD.pausedByScene = false;
    ls.set(KEY_CF_MUSIC, 'on');
    syncCampfireUI();
    return true;
  } catch (e) {
    if (gen !== AUD.gen) return false; /* superseded by a theme switch or pause */
    AUD.playing = false;
    ls.set(KEY_CF_MUSIC, 'off');
    syncCampfireUI();
    if (gen !== AUD.gen) return false;
    if (userInitiated && CTX.toast) {
      CTX.toast(th === 'campfire' ? 'Campfire Lo-Fi audio pack not loaded yet' : atmosOf(th).label + ' audio is not available yet');
    }
    return false;
  }
}

function pauseCampfireMusic(byScene) {
  AUD.gen++;
  if (byScene) {
    if (AUD.playing) AUD.pausedByScene = true;
  } else {
    AUD.pausedByScene = false;
    ls.set(KEY_CF_MUSIC, 'off');
  }
  if (AUD.el && !AUD.el.paused) {
    try { AUD.el.pause(); } catch (e) {}
  }
  AUD.playing = false;
  syncCampfireUI();
}

export function onSceneStart() {
  pauseCampfireMusic(true);
  stopEmbers();
  fxStop(false);
}

export function onSceneEnd() {
  syncAmbientFx();
  if (!document.hidden) startEmbers();
  if (isAtmos(currentTheme()) && !document.hidden) {
    if (AUD.pausedByScene && ls.get(KEY_CF_MUSIC) === 'on') {
      AUD.pausedByScene = false;
      playCampfireMusic(false);
    }
  }
}

function toggleCampfireMusic() {
  if (AUD.playing) pauseCampfireMusic(false);
  else playCampfireMusic(true);
}

function cycleCampfireTrack(nextId) {
  const th = currentTheme();
  const a = atmosOf(th);
  if (!isAtmos(th) || !a.trackKey || a.tracks.length < 2) return;
  const cur = currentCfTrack(th);
  let nx;
  if (nextId) nx = a.tracks.find(t => t.id === nextId) || a.tracks[0];
  else {
    const idx = a.tracks.findIndex(t => t.id === cur.id);
    nx = a.tracks[(idx + 1) % a.tracks.length];
  }
  ls.set(a.trackKey, nx.id);
  const wasPlaying = AUD.playing;
  AUD.trackId = null;
  if (wasPlaying) playCampfireMusic(true);
  syncCampfireUI();
  if (CTX.toast) CTX.toast('Track: ' + nx.name);
}

function cycleCampfireScene(nextId) {
  const th = currentTheme();
  const a = atmosOf(th);
  if (!isAtmos(th) || !a.sceneKey || a.scenes.length < 2) return;
  const cur = currentCfScene(th);
  let nx;
  if (nextId) nx = a.scenes.find(s => s.id === nextId) || a.scenes[0];
  else {
    const idx = a.scenes.findIndex(s => s.id === cur.id);
    nx = a.scenes[(idx + 1) % a.scenes.length];
  }
  ls.set(a.sceneKey, nx.id);
  SCENE_NOW[th] = nx.id;
  applyCampfireScene();
  syncCampfireUI();
  if (CTX.toast) CTX.toast('Campfire scene: ' + nx.name);
}


/* ---- SEARCH-BAR-THEME-AND-READER-FX: optional Ambient FX (lw.fx) ---- */
const KEY_FX = 'lw.fx';
const FX_OPTS = [['auto', 'Theme default'], ['off', 'Off'], ['embers', 'Embers'], ['starlight', 'Starlight'], ['candlelight', 'Candlelight'], ['rain', 'Soft Rain'], ['motes', 'Golden Dust Motes'], ['snow', 'Gentle Snow'], ['petals', 'Rose Petals']];
const fxChoice = () => { const v = ls.get(KEY_FX); return FX_OPTS.some(o => o[0] === v) ? v : 'auto'; };
const AFX = { cv: null, ctx: null, raf: 0, running: false, mode: '', parts: [], extra: [], w: 0, h: 0, last: 0, t: 0, frames: 0, shoot: null };
function fxEnsure() {
  if (AFX.cv) return;
  const cv = document.createElement('canvas');
  cv.id = 'lwfx';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  AFX.cv = cv; AFX.ctx = cv.getContext('2d');
  addEventListener('resize', () => { if (AFX.mode) { fxResize(); if (!AFX.running) fxDraw(0); } }, { passive: true });
}
function fxInit(mode, w, h) {
  const wide = w >= 840, arr = [], ex = [];
  const N = (a, b) => wide ? b : a;
  if (mode === 'embers') {
    for (let i = 0; i < N(30, 48); i++) arr.push({ x: Math.random() * w, y: h * rnd(0.3, 1.05), r: rnd(0.8, 2.1), vy: rnd(12, 26), vx: rnd(-4, 6), ph: rnd(0, 6.28), a: rnd(0.35, 0.8), curl: rnd(0.6, 1.6) });
  } else if (mode === 'starlight') {
    for (let i = 0; i < N(80, 150); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.5, 1.5), ph: rnd(0, 6.28), sp: rnd(0.6, 2.2), a: rnd(0.35, 0.85) });
    AFX.shoot = { on: false, next: rnd(3, 7) };
  } else if (mode === 'rain') {
    for (let i = 0; i < N(46, 80); i++) arr.push({ x: Math.random() * w * 1.1, y: Math.random() * h, len: rnd(9, 20), vy: rnd(260, 420), a: rnd(0.10, 0.24) });
  } else if (mode === 'motes') {
    for (let i = 0; i < N(26, 44); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.7, 2.0), vx: rnd(-4, 6), vy: rnd(-7, -2), ph: rnd(0, 6.28), a: rnd(0.25, 0.6) });
  } else if (mode === 'snow') {
    for (let i = 0; i < N(40, 70); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.9, 2.6), vy: rnd(14, 34), ph: rnd(0, 6.28), sw: rnd(6, 18), a: rnd(0.35, 0.75) });
  } else if (mode === 'petals') {
    for (let i = 0; i < N(16, 26); i++) arr.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(3.5, 6.5), vy: rnd(16, 30), ph: rnd(0, 6.28), sw: rnd(14, 30), rot: rnd(0, 6.28), vr: rnd(-0.8, 0.8), a: rnd(0.35, 0.62), tone: Math.random() });
  }
  AFX.parts = lowEnd()?arr.slice(0,6):arr; AFX.extra = ex; AFX.mode = mode; AFX.pw = w; AFX.ph = h;
}
function fxResize() {
  const dpr = Math.min(devicePixelRatio || 1, lowEnd()?1:1.5), w = innerWidth || 360, h = innerHeight || 640;
  AFX.w = w; AFX.h = h;
  AFX.cv.width = Math.round(w * dpr); AFX.cv.height = Math.round(h * dpr);
  AFX.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (AFX.pw !== w || AFX.ph !== h || !AFX.parts.length || AFX.low!==lowEnd()) {AFX.low=lowEnd();fxInit(AFX.mode,w,h);}
}
function fxDraw(dt) {
  const c = AFX.ctx, w = AFX.w, h = AFX.h, m = AFX.mode, L = currentMode() === 'light';
  if (!c || !m) return;
  AFX.t += dt;
  const t = AFX.t;
  c.clearRect(0, 0, w, h);
  const P = AFX.parts;
  if (m === 'candlelight') {
    const b = 0.5 + 0.5 * Math.sin(t * 0.9) * 0.7 + 0.15 * Math.sin(t * 2.3);
    const a = (L ? 0.16 : 0.24) * (0.6 + 0.4 * b);
    glow(c, 0, h, w * 0.7, '255,176,84', a);
    glow(c, w, h, w * 0.7, '255,176,84', a);
    glow(c, 0, 0, w * 0.45, '255,190,110', a * 0.45);
    glow(c, w, 0, w * 0.45, '255,190,110', a * 0.45);
  } else if (m === 'embers') {
    const a = (L ? 0.12 : 0.2) * (0.8 + 0.2 * Math.sin(t * 1.3));
    glow(c, w * 0.08, h, w * 0.6, '255,120,40', a);
    glow(c, w * 0.92, h, w * 0.6, '255,120,40', a);
    for (const p of P) {
      p.y -= p.vy * dt; p.x += (p.vx + Math.sin(t * p.curl + p.ph) * 8) * dt;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      const fl = 0.65 + 0.35 * Math.sin(t * 3 + p.ph);
      const al = p.a * fl * flank(p.x, w) * (L ? 0.8 : 1);
      glow(c, p.x, p.y, p.r * 4, '255,140,50', al * 0.5);
      c.fillStyle = (L ? 'rgba(196,84,16,' : 'rgba(255,186,96,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'starlight') {
    for (const p of P) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.sp + p.ph));
      const al = p.a * tw * (0.35 + 0.65 * flank(p.x, w)) * (L ? 0.7 : 1);
      c.fillStyle = (L ? 'rgba(92,74,30,' : 'rgba(236,232,214,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
    const s = AFX.shoot;
    if (s) {
      if (!s.on) { s.next -= dt; if (s.next <= 0 && dt > 0) { s.on = true; s.p = 0; s.x = rnd(0.1, 0.7) * w; s.y = rnd(0.04, 0.3) * h; } }
      else {
        s.p += dt / 0.9;
        const sx = s.x + s.p * w * 0.35, sy = s.y + s.p * h * 0.12, fade = Math.sin(Math.min(1, s.p) * Math.PI) * (L ? 0.45 : 0.7);
        const g = c.createLinearGradient(sx, sy, sx - 70, sy - 24);
        g.addColorStop(0, (L ? 'rgba(120,96,40,' : 'rgba(255,250,230,') + fade.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,250,230,0)');
        c.strokeStyle = g; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 70, sy - 24); c.stroke();
        if (s.p >= 1) { s.on = false; s.next = rnd(6, 12); }
      }
    }
  } else if (m === 'rain') {
    c.lineWidth = 1; c.lineCap = 'round';
    for (const p of P) {
      p.y += p.vy * dt; p.x -= p.vy * 0.18 * dt;
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w * 1.15; }
      c.strokeStyle = (L ? 'rgba(60,80,110,' : 'rgba(190,210,235,') + (p.a * (L ? 1.1 : 1)).toFixed(3) + ')';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.len * 0.18, p.y - p.len); c.stroke();
    }
  } else if (m === 'motes') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 0.6 + p.ph) * 5) * dt;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      if (p.x > w + 6) p.x = -6; else if (p.x < -6) p.x = w + 6;
      const al = p.a * (0.6 + 0.4 * Math.sin(t * 1.1 + p.ph)) * (L ? 0.75 : 1);
      glow(c, p.x, p.y, p.r * 3.5, L ? '190,140,40' : '255,214,130', al * 0.45);
      c.fillStyle = (L ? 'rgba(170,120,30,' : 'rgba(255,226,160,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'snow') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += Math.sin(t * 0.5 + p.ph) * p.sw * dt;
      if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w; }
      const al = p.a * (L ? 0.7 : 0.85);
      c.fillStyle = (L ? 'rgba(120,140,170,' : 'rgba(240,246,255,') + al.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill();
    }
  } else if (m === 'petals') {
    for (const p of P) {
      p.y += p.vy * dt; p.x += Math.sin(t * 0.7 + p.ph) * p.sw * dt; p.rot += p.vr * dt;
      if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 1.2 + p.ph)));
      const al = p.a * (L ? 0.85 : 0.9);
      c.fillStyle = (p.tone < 0.5 ? 'rgba(226,130,150,' : 'rgba(240,170,180,') + al.toFixed(3) + ')';
      c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.8, 0, 0, 6.2832); c.fill();
      c.restore();
    }
  }
  AFX.frames++;
}
function fxStop(hide) {
  AFX.running = false;
  if (AFX.raf) { cancelAnimationFrame(AFX.raf); AFX.raf = 0; }
  if (hide && AFX.cv) { AFX.cv.classList.remove('on'); AFX.ctx && AFX.ctx.clearRect(0, 0, AFX.w, AFX.h); }
}
function syncAmbientFx() {
  const root = document.documentElement, fx = fxChoice();
  root.dataset.fx = fx;
  const custom = fx !== 'auto' && fx !== 'off';
  root.dataset.fxc = custom ? 'on' : 'off';
  if (!custom) { fxStop(true); AFX.mode = ''; return; }
  fxEnsure();
  if (AFX.mode !== fx) { AFX.mode = fx; AFX.parts = []; }
  fxResize();
  AFX.cv.classList.add('on');
  if (reducedMotion()) { fxStop(true); return; }
  if (document.hidden || document.body.classList.contains('playing')) { fxStop(false); return; }
  if (AFX.running) return;
  AFX.running = true; AFX.last = performance.now();
  const tick = ts => {
    if (!AFX.running) return;
    if(ts-AFX.last<(lowEnd()?66:32)){AFX.raf=requestAnimationFrame(tick);return;}
    const dt = Math.min(0.1, Math.max(0.001, (ts - AFX.last) / 1000));
    AFX.last = ts;
    fxDraw(dt);
    AFX.raf = requestAnimationFrame(tick);
  };
  AFX.raf = requestAnimationFrame(tick);
}
function setFx(v) {
  if (!FX_OPTS.some(o => o[0] === v)) return;
  ls.set(KEY_FX, v);
  syncAll();
}
function fxSelectHTML() {
  const cur = fxChoice();
  return '<label class="thfxrow"><span class="thfxlbl">Ambient FX</span><select class="thfxsel" data-fxsel="1" aria-label="Ambient FX">'
    + FX_OPTS.map(o => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>').join('')
    + '</select></label>';
}


/* ---- CHAPTER-CHANGE-RANDOM-SCENE-CROSSFADE ---- */
function scenesOf(th) {
 if(NEW_THEME_BG[th]){
  const tod=th==='evening-and-morning';
  const d=tod?TOD[TOD_NOW]:NEW_THEME_BG[th];
  const tone=tod&&currentMode()==='light'?d.light:d.tone;
  const id=tod?'evening-and-morning-'+TOD_NOW:th;
  return [{id,name:th,src:d.bgUrl||'',portrait:d.portraitUrl||'',widePortrait:d.widePortraitUrl||'',tone}];
 }
  if (ATMOS[th]) return ATMOS[th].scenes || [];
  const r = ROSE_CRIMSON[th];
  if (!r) return [];
  return Array.isArray(r) ? r : (Array.isArray(r.scenes) ? r.scenes : [r]);
}
const SCENE_NOW = {};
function activeScene(th) {
  const list = scenesOf(th);
  const id = SCENE_NOW[th];
  return list.find(s => s.id === id) || (ATMOS[th] ? currentCfScene(th) : list[0]) || list[0];
}
function freezePx(){}
function ensurePrevLayer() {
  if (CF.prev || !CF.imgLayer) return;
  const prev = document.createElement('div');
  prev.className = 'cf-img cf-img-prev';
  prev.setAttribute('aria-hidden', 'true');
  CF.imgLayer.after(prev);
  CF.prev = prev;
}
let XF_GEN = 0;
async function crossfadeChapterScene() {
  const th = currentTheme();
  if (!isScenic(th) || !bgPicOn() || NEW_THEME_BG[th]) return;
  ensureCampfireDOM(); ensurePrevLayer();
  const list = scenesOf(th);
  const cur = activeScene(th);
  let nx = cur;
  if (list.length > 1) { const o = list.filter(s => s.id !== (cur && cur.id)); nx = o[Math.floor(Math.random() * o.length)]; }
  if (!nx) return;
  const gen = ++XF_GEN, L = CF.imgLayer, prev = CF.prev;
  /* outgoing layer: freeze the prior painting at its prior parallax position */
  prev.style.transition = 'none';
  prev.style.backgroundImage = L.style.backgroundImage;
  prev.style.transform = 'none';
  prev.style.backgroundPositionX = L.style.backgroundPositionX;
  prev.style.backgroundPositionY = L.style.backgroundPositionY;
  prev.style.opacity = '1';
  L.style.transition = 'none';
  L.style.opacity = '0';
  SCENE_NOW[th] = nx.id;
  CF.lastPick = { theme: th, from: cur && cur.id, to: nx.id };
  /* incoming layer starts parallax cleanly from the top of the new chapter */
  L.style.transform = 'none'; L.style.backgroundPosition = '';
  await loadCampfireImage(nx.src);
  if (gen !== XF_GEN) return;
  await applyCampfireScene();
  if (gen !== XF_GEN) return;
  pxSync();
  if (reducedMotion()) { L.style.opacity = ''; prev.style.opacity = '0'; return; }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (gen !== XF_GEN) return;
    L.style.transition = 'opacity .72s ease-in-out';
    prev.style.transition = 'opacity .72s ease-in-out';
    L.style.opacity = '1';
    prev.style.opacity = '0';
    setTimeout(() => { if (gen !== XF_GEN) return; L.style.transition = ''; L.style.opacity = ''; prev.style.transition = ''; }, 800);
  }));
}
let LAST_READ = null;
const readKey = h => { const m = /^#\/read\/([^\/?#]+)\/(\d+)/.exec(h || ''); return m ? m[1] + '/' + (+m[2]) : null; };
function initChapterCrossfade() {
  LAST_READ = readKey(location.hash);
  document.addEventListener('click', freezePx, true);
  document.addEventListener('pointerdown', freezePx, true);
  addEventListener('popstate', freezePx, true);
  addEventListener('hashchange', () => {
    const k = readKey(location.hash);
    if (k && LAST_READ && k !== LAST_READ) crossfadeChapterScene();
    if (k) LAST_READ = k;
  });
}


let TOD_FADE_GEN=0;
async function updateTimeOfDay(){
 const next=phaseAt();
 if(next===TOD_NOW)return;
 if(currentTheme()!=='evening-and-morning'||!CF.bg){TOD_NOW=next;return;}
 ensureCampfireDOM();
 const gen=++TOD_FADE_GEN;
 let fade=CF.todFade;
 if(!fade){
  fade=CF.todFade=document.createElement('div');
  fade.className='cf-tod-fade';fade.setAttribute('aria-hidden','true');
  CF.imgLayer.after(fade);
 }
 const oldImage=CF.imgLayer.style.backgroundImage;
 const oldPosition=CF.imgLayer.style.backgroundPosition;
 const nextData=TOD[next];
 const nextUrl=selectedSrc({src:nextData.bgUrl,portrait:nextData.portraitUrl,widePortrait:nextData.widePortraitUrl});
 if(nextUrl&&bgPicOn())await loadCampfireImage(nextUrl);
 if(gen!==TOD_FADE_GEN)return;
 if(currentTheme()!=='evening-and-morning'){TOD_NOW=phaseAt();applyCampfireScene();return;}
 fade.style.transition='none';
 fade.style.backgroundImage=oldImage;
 fade.style.backgroundPosition=oldPosition||'50% 50%';
 fade.style.opacity=reducedMotion()?'0':'1';
 void fade.offsetWidth;
 TOD_NOW=next;
 document.documentElement.dataset.tod=next;
 SIG.active=false;
 scheduleThemeScrims();
 scheduleThemeSurfaces();
 await applyCampfireScene();
 if(gen!==TOD_FADE_GEN)return;
 if(reducedMotion()){fade.style.opacity='0';return;}
 fade.style.transition='opacity 1.5s ease-in-out';
 fade.style.opacity='0';
}
setInterval(()=>updateTimeOfDay(),60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTimeOfDay();});
try{
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{
  if(reducedMotion()&&CF.todFade){CF.todFade.style.transition='none';CF.todFade.style.opacity='0';}
 });
}catch(e){}

/* ---- Core Theme Sync ---- */
function updateMetaThemeColor(themeId, mode) {
  const def = APP_THEMES.find(t => t.id === themeId) || APP_THEMES[0];
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', mode === 'light' ? def.metaLight : def.metaDark);
}

let LAST_THEME = null;

/* Translucent page-level surfaces; overlays and nested cards are left unchanged. */
const SURFACE_OVERLAY='#sheet,#modal,#lwfeel,#thpop,#tsheet,#ach-modal,#bugpanel,#lw-suggestions,#toast,#bnav,#lt-bar,dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"],.thpop-card,.thsheet,.pssheet,.tagcard,.tour,.gtour,.rtsheet,.spsheet,.dk2-modal-bg,.dk2-modal,.lt-dialog,.ach-modal,.overlay,.modal,.popover';
const SURFACE_KNOWN='.lw-toggle-card,.sitem,.h2cont,.h2pod,.h2sod,a.h2votd,.hubs>a,.hubs>button,.pcard:not(.minor),.pcard.minor,.setrow,.ghint,.thgrid>.thcard,.ficc,a.pli,a:has(> .plct),.plans :has(> .plct),.tl2card,.tl2side,.tl2mini,.ftstage,.ftrib,details.mlgen,details.mldiff,.dk2-scard,.scard2,.plc,.pass,.phero,.pcstill,.penr-section,.pcsurf,.pcrels a.rel,.pcgrp,.pcquote,.jy-card,.jy-theme,.jy-tcard,.jy-step,.sp2-tcard';
const SURFACE_ART='.h2tile';
const SURFACE_CONTROL='button,a[href],[role="button"],[role="tab"],[role="switch"],summary,select,.btn,.chip,.fchip,.fichip,.ficc,.gq,.cog,[class*="chip"],[class*="tile"]';
const SURFACE_PLAIN_TEXT='h1,h2,h3,h4,h5,h6,p,label,legend,figcaption,.eyebrow,.h2caption';
const SURFACE_REAL_CONTROL='button,a[href],[role="button"],[role="tab"],[role="switch"],summary,select';
function plainThemeText(e){
 return e.matches(SURFACE_PLAIN_TEXT)&&!e.matches(SURFACE_REAL_CONTROL);
}
let SURFACE_OBS=null,SURFACE_TIMER=0;

function markThemeSurfaces(){
 SURFACE_TIMER=0;
 const view=document.getElementById('view');
 if(!view)return;
 const root=document.documentElement;
 const styles=new Map();
 function styleOf(e){let c=styles.get(e);if(!c){c=getComputedStyle(e);styles.set(e,c);}return c;}
 const blockedSet=new Set();
 const cv=document.createElement('canvas');cv.width=cv.height=1;
 const cx=cv.getContext('2d',{willReadFrequently:true}),cache=new Map();
 function parse(color){
  if(cache.has(color))return cache.get(color);
  let out;
  const m=/^rgba?\(([^)]+)\)$/.exec(color);
  if(color==='transparent')out=[0,0,0,0];
  else if(m&&!m[1].includes('/')){
   const a=m[1].split(/[\s,]+/).filter(Boolean).map(Number);
   out=[a[0],a[1],a[2],a.length>3?a[3]:1];
  }else{
   cx.clearRect(0,0,1,1);cx.fillStyle='transparent';cx.fillStyle=color;cx.fillRect(0,0,1,1);
   const d=cx.getImageData(0,0,1,1).data;out=[d[0],d[1],d[2],d[3]/255];
  }
  cache.set(color,out);return out;
 }
 const targets=new Map();
 view.querySelectorAll('.h2tile').forEach(tile=>{
  if(tile.closest(SURFACE_OVERLAY)||tile.querySelector(':scope > .theme-tile-art'))return;
  const wrap=document.createElement('span');
  wrap.className='theme-tile-art';wrap.setAttribute('aria-hidden','true');
  tile.prepend(wrap);
  for(const layer of [...tile.children])if(layer!==wrap&&layer.matches('img,.h2col,.h2tg'))wrap.appendChild(layer);
 });
 root.setAttribute('data-surface-original','');
 try{
  const themeBg=parse(getComputedStyle(root).backgroundColor);
  const walk=document.createTreeWalker(view,NodeFilter.SHOW_ELEMENT,{
   acceptNode(e){
    if(e.matches(SURFACE_OVERLAY)||e.matches('svg,script,style,canvas,img,video,option,.plmap,.h2art,.theme-tile-art'))return NodeFilter.FILTER_REJECT;
    if(e.matches('div,section,aside,header,nav,main')){
     const c=styleOf(e);
     if(c.position==='fixed'||c.position==='sticky')return NodeFilter.FILTER_REJECT;
    }
    return NodeFilter.FILTER_ACCEPT;
   }
  });
  let e;
  while((e=walk.nextNode())){
   const art=e.matches(SURFACE_ART),known=e.matches(SURFACE_KNOWN);
   const activeTheme=root.classList.contains('theme-background-active');
   const plainCard=art||known||(e.matches('div,a,article,section,details,aside,li,blockquote,ol,ul')&&
     !e.matches('.h2hero,.h2scrim,.h2fx,.h2in:not(.h2cont),.h2tg,.h2tt'));
   if(activeTheme&&plainThemeText(e))continue;
   if(activeTheme&&!art&&e.matches('.sitem > .xr,.sitem > [data-a="srm"],.lw-toggle-card > a'))continue;
   const control=activeTheme&&!art&&e.matches(SURFACE_CONTROL)&&!e.matches('.pin,.sw,.x,.xclose');
   if(control){
    const cc=styleOf(e);
    if(cc.display!=='none'&&cc.position!=='fixed'){
     let blockedByFixed=false,parentSurface=false;
     for(let x=e.parentElement;x&&x!==view;x=x.parentElement){
      if(blockedSet.has(x))blockedByFixed=true;
      if(targets.has(x)&&targets.get(x).kind!=='control-transparent')parentSurface=true;
     }
     const bg0=parse(cc.backgroundColor);
     let g0=[];
     if(cc.backgroundImage.includes('gradient'))g0=(cc.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse).filter(v=>v[3]>(e.matches('button,[role="button"],.btn,.chip,.fchip,.fichip')?.04:.05));
     const opacity0=Math.max(bg0[3],...g0.map(v=>v[3]),0);
     // Preserve ordinary cards already handled below; process controls inside cards
     // and smaller controls that the card detector does not cover.
     const smallOrNested=parentSurface||!plainCard||!e.textContent.trim()||parseFloat(cc.borderTopLeftRadius)<6||e.offsetWidth<100||e.offsetHeight<40;
     if(!blockedByFixed&&(smallOrNested||(!known&&e.matches('button,[role="button"],select,summary,[class*="chip"]')))&&
        opacity0>.04&&!cc.backgroundImage.includes('url(')&&cc.backgroundClip!=='text'&&e.offsetWidth>0){
      let col=bg0[3]>0?bg0:null;
      const gs=g0.length?(cc.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse):[];
      if(gs.length){
       const avg=[0,1,2,3].map(i=>gs.reduce((n,v)=>n+v[i],0)/gs.length);
       if(avg[3]>=.25)col=avg;
      }
      const faintButton=(bg0[3]>.04||g0.length)&&e.matches('button,[role="button"],.btn,.chip,.fchip,.fichip');
      if(!col&&faintButton)col=[...themeBg.slice(0,3),.05];
      if(col&&(col[3]>=.25||faintButton)){
       const a=col[3]<.25?0:col[3];
       const solid=[0,1,2].map(i=>Math.round(col[i]*a+themeBg[i]*(1-a)));
       targets.set(e,{kind:'control',color:'rgb('+solid.join(',')+')'});
       continue;
      }
    }
    }
   }
   // Nested content panels otherwise hide the theme behind an opaque second layer.
   if(activeTheme&&!art&&e.matches('div,article,section,details,aside,li,blockquote,ol,ul')&&
      e.textContent.trim()&&e.offsetWidth>=80&&e.offsetHeight>=28){
    let parent=null,blockedPanel=false;
    for(let x=e.parentElement;x&&x!==view;x=x.parentElement){
     if(!parent&&targets.has(x))parent=x;
     if(blockedSet.has(x))blockedPanel=true;
    }
    if(parent&&!blockedPanel&&targets.get(parent).kind!=='art'){
     const c=styleOf(e),bg=parse(c.backgroundColor);
     let col=bg;
     if(c.backgroundImage.includes('gradient')){
      const gs=(c.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse);
      if(gs.length){
       const avg=[0,1,2,3].map(i=>gs.reduce((n,v)=>n+v[i],0)/gs.length);
       if(avg[3]>col[3])col=avg;
      }
     }
     if(c.display!=='none'&&c.position!=='fixed'&&!c.backgroundImage.includes('url(')&&
        c.backgroundClip!=='text'&&col[3]>=.5){
      const a=col[3],solid=[0,1,2].map(i=>Math.round(col[i]*a+themeBg[i]*(1-a)));
      targets.set(e,{kind:'inset',color:'rgb('+solid.join(',')+')'});
      continue;
     }
    }
   }
   if(!art&&!known){
    if(!e.matches('div,a,article,section,details,aside,li,blockquote,ol,ul'))continue;
    if(e.matches('.h2hero,.h2scrim,.h2fx,.h2in:not(.h2cont),.h2tg,.h2tt'))continue;
   }
   if(!e.textContent.trim())continue;
   const c=styleOf(e);
   if(c.position==='fixed'||c.position==='sticky'){blockedSet.add(e);continue;}
   if(c.display==='none')continue;
   const nestedPicker=e.matches('.setrow .thgrid>.thcard');
   let blocked=false;
   for(let x=e.parentElement;x&&x!==view;x=x.parentElement){
    if(targets.has(x)&&!(nestedPicker&&x.matches('.setrow'))){blocked=true;break;}
    if(blockedSet.has(x)){blocked=true;break;}
    if(!known&&!art&&(parse(styleOf(x).backgroundColor)[3]>=.85)){blocked=true;break;}
   }
   if(blocked)continue;
   if(!known&&!art){
    if(e.parentElement===view&&e.matches('section,.hh,.hh2,.reader,.page,.dk2-page,.jy,.plans'))continue;
    if(e.matches('.reader,.page,.dk2-page'))continue;
    if(parseFloat(c.borderTopLeftRadius)<6||e.offsetWidth<100||e.offsetHeight<40)continue;
   }
   let color=null;
   if(art){targets.set(e,{kind:'art',color:'rgb(13,10,7)'});continue;}
   if(activeTheme&&e.matches('.sitem,.lw-toggle-card')){
    const existing=parse(c.backgroundColor);
    const value=existing[3]>.1?existing:themeBg;
    targets.set(e,{kind:'card',color:'rgb('+value.slice(0,3).map(Math.round).join(',')+')'});
    continue;
   }
   const bg=parse(c.backgroundColor);
   if(c.backgroundImage.includes('url('))continue;
   if(c.backgroundImage.includes('gradient')){
    const stops=(c.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse).filter(v=>v[3]>=.15);
    if(stops.length){
     const avg=[0,1,2,3].map(i=>stops.reduce((n,v)=>n+v[i],0)/stops.length);
     if(avg[3]>=.5||!bg[3])color=avg;
    }
   }
   if(!color&&bg[3]>0)color=bg;
   if(!color||(!known&&color[3]<.65))continue;
   if(c.backgroundClip==='text'||c.webkitBackgroundClip==='text')continue;
   if(color[3]<.5){
    if(e.matches('.pass'))continue;
    const themeInk=parse(getComputedStyle(e).color);
    color=[...themeBg.slice(0,3).map((v,i)=>v*.9+themeInk[i]*.1),1];
   }
   const a=color[3];
   const solid=[0,1,2].map(i=>Math.round(color[i]*a+themeBg[i]*(1-a)));
   targets.set(e,{kind:nestedPicker?'nested':'card',color:'rgb('+solid.join(',')+')'});
  }
 }finally{root.removeAttribute('data-surface-original');}
 const clear=e=>{e.removeAttribute('data-theme-surface');e.style.removeProperty('--surface-color');};
 view.querySelectorAll('[data-theme-surface]').forEach(e=>{if(!targets.has(e))clear(e);});
 document.querySelectorAll('[data-theme-surface]').forEach(e=>{if(!view.contains(e))clear(e);});
 for(const [e,{kind,color}] of targets){
  if(e.style.getPropertyValue('--surface-color')!==color)e.style.setProperty('--surface-color',color);
  if(e.getAttribute('data-theme-surface')!==kind)e.setAttribute('data-theme-surface',kind);
 }
 markSurfaceTextScrims(parse);
}
function markSurfaceTextScrims(parse){
 const view=document.getElementById('view'),root=document.documentElement;
 const targets=new Set();
 const blend=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
 const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const bg=parse(getComputedStyle(root).backgroundColor);
 const veil=parseFloat(getComputedStyle(root).getPropertyValue('--theme-veil'))||.62;
 const previous=new Set(view.querySelectorAll('[data-surface-text-scrim]'));
 const inkPrevious=new Set(view.querySelectorAll('[data-control-ink]'));
 const inkTargets=new Map();
 inkPrevious.forEach(e=>{e.removeAttribute('data-control-ink');e.style.removeProperty('--control-ink');});
 // Read text styles without the local scrim backgrounds.
 root.setAttribute('data-surface-text-original','');
 try{
 const seen=new Set();
 const walk=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
 let n;
 while((n=walk.nextNode())){
  if(!n.textContent.trim())continue;
  const e=n.parentElement;
  if(!e||seen.has(e))continue;seen.add(e);
  const surf=e.closest('[data-theme-surface]');
  if(!surf||surf.getAttribute('data-theme-surface')==='art')continue;
  if(surf===e&&surf.getAttribute('data-theme-surface')!=='control'&&!root.classList.contains('theme-background-active'))continue;
  if(e.closest('svg,script,style,[hidden],button:disabled,option,.hh2 a.votd'))continue;
  if(root.classList.contains('theme-background-active')&&surf.matches('a.votd.rk-votdcard')&&surf.querySelector(':scope > .rk-votdbg'))continue;
  const c=getComputedStyle(e);
  if(c.display==='none'||c.visibility==='hidden')continue;
  let chain=[],op=1,skip=false;
  for(let x=e;x&&x!==view;x=x.parentElement){
   const cs=getComputedStyle(x);
   // Entrance animations fade the whole card; evaluate its final contrast.
   if(!(+cs.opacity<1&&x.getAnimations&&x.getAnimations().some(a=>a instanceof CSSAnimation||a instanceof CSSTransition)))op*=+cs.opacity;
   if(!previous.has(x))chain.push(cs);
   else{
    // The local scrim itself had no original background.
   }
   if(!previous.has(x)&&parse(cs.backgroundColor)[3]>=.999)break;
   if(cs.backgroundImage!=='none'){
    const gradient=root.classList.contains('theme-background-active')&&!cs.backgroundImage.includes('url(')&&cs.backgroundImage.includes('gradient')&&cs.backgroundClip!=='text';
    const stops=gradient?(cs.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse):[];
    if(stops.length&&previous.has(x)===false){
     const base=parse(cs.backgroundColor);
     // Check the least favorable stop by recording both the base and overlay below.
     const overlay=stops.reduce((a,b)=>a[3]>=b[3]?a:b,stops[0]);
     let combined;
     const alpha=overlay[3]+base[3]*(1-overlay[3]);
     if(alpha>0){
      const rgb=[0,1,2].map(i=>Math.round((overlay[i]*overlay[3]+base[i]*base[3]*(1-overlay[3]))/alpha));
      combined='rgba('+rgb.join(',')+','+alpha.toFixed(3)+')';
     }else combined='transparent';
     chain[chain.length-1]={backgroundColor:combined};
    }else{skip=true;break;}
   }
  }
  if(skip||op<.1)continue;
  const hero=!!surf.closest('.h2hero');
  const extremes=[[0,0,0,1],[255,255,255,1]].map(px=>hero?px:blend([...bg.slice(0,3),veil],px));
  let ok=true;
  const size=parseFloat(c.fontSize),need=size>=24||(size>=18.66&&+c.fontWeight>=700)?3:4.5;
  for(const start of extremes){
   let back=start;
   for(let i=chain.length-1;i>=0;i--)back=blend(parse(chain[i].backgroundColor),back);
   const fg=[...parse(c.webkitTextFillColor||c.color)];
   fg[3]*=op;
   if(ratio(blend(fg,back),back)<need){ok=false;break;}
  }
  if(!ok&&root.classList.contains('theme-background-active')){
   // Keep surfaces translucent: prefer higher-contrast text before adding a scrim.
   const fg=[...parse(c.webkitTextFillColor||c.color)];
   const scoreOf=candidate=>{
    let score=99;
    for(const start of extremes){
     let back=start;
     for(let i=chain.length-1;i>=0;i--)back=blend(parse(chain[i].backgroundColor),back);
     score=Math.min(score,ratio(blend([...candidate.slice(0,3),fg[3]*op],back),back));
    }
    return score;
   };
   let chosen=null,best=null,bestScore=scoreOf(fg);
   for(const end of [[255,255,255,1],[13,11,9,1]]){
    for(const mix of [.5,.75,1]){
     const candidate=[0,1,2].map(i=>Math.round(fg[i]*(1-mix)+end[i]*mix)).concat(1);
     const score=scoreOf(candidate);
     if(score>bestScore){bestScore=score;best=candidate;}
     if(score>=need&&(!chosen||mix<chosen.mix||(mix===chosen.mix&&score>chosen.score)))chosen={candidate,mix,score};
    }
   }
   // Preserve red Jesus words with a contrasting local background instead.
   const red=fg[0]>fg[1]+55&&fg[0]>fg[2]+55&&e.closest('.rl,.rw,.wj,.red,.words-red');
   if(chosen&&!red){
    inkTargets.set(e,'rgb('+chosen.candidate.slice(0,3).join(',')+')');
    continue;
   }
   if(surf===e&&surf.getAttribute('data-theme-surface')!=='control')continue;
   if(surf===e&&!red&&best){
    inkTargets.set(e,'rgb('+best.slice(0,3).map(Math.round).join(',')+')');
    continue;
   }
  }else if(surf===e&&surf.getAttribute('data-theme-surface')!=='control')continue;
  if(!ok&&root.classList.contains('theme-background-active')){
   inkTargets.set(e,'var(--ink)');
   const surface=parse(surf.style.getPropertyValue('--surface-color')||'transparent');
   const lumSurface=(.2126*surface[0]+.7152*surface[1]+.0722*surface[2]);
   const value=lumSurface>145?'rgb(13,11,9)':'rgb(255,255,255)';
   const fg=[...parse(c.webkitTextFillColor||c.color)];
   const red=fg[0]>fg[1]+55&&fg[0]>fg[2]+55&&e.closest('.rl,.rw,.wj,.red,.words-red');
   if(red){inkTargets.delete(e);}
   else inkTargets.set(e,value);
   continue;
  }
  if(!ok){
   let nested=false;
   for(let x=e.parentElement;x&&x!==surf;x=x.parentElement)if(targets.has(x)){nested=true;break;}
   if(!nested)targets.add(e);
  }
 }
 }finally{root.removeAttribute('data-surface-text-original');}
 inkTargets.forEach((color,e)=>{e.style.setProperty('--control-ink',color);e.setAttribute('data-control-ink','');});
 previous.forEach(e=>{if(!targets.has(e)){e.removeAttribute('data-surface-text-scrim');e.style.removeProperty('--surface-local-scrim');}});
 targets.forEach(e=>{
  const surf=e.closest('[data-theme-surface]');
  const surface=parse((surf&&surf.style.getPropertyValue('--surface-color'))||'transparent');
  const fg=parse(getComputedStyle(e).webkitTextFillColor||getComputedStyle(e).color);
  const lightText=lum(fg)>.35;
  let color;
  if(surface[3]>0&&ratio(fg.slice(0,3).concat(1),surface.slice(0,3).concat(1))>=4.5)color=surface;
  else color=lightText?[13,11,9,1]:[255,253,247,1];
  // Darken/light text needs a strong separation; pure fallback also preserves red Jesus words.
  if(ratio(fg.slice(0,3).concat(1),color.slice(0,3).concat(1))<7){
   const fallback=lightText?[8,7,6,1]:[255,255,255,1];
   if(ratio(fg.slice(0,3).concat(1),fallback)>ratio(fg.slice(0,3).concat(1),color.slice(0,3).concat(1)))color=fallback;
  }
  const value='rgb('+color.slice(0,3).map(Math.round).join(',')+')';
  if(e.style.getPropertyValue('--surface-local-scrim')!==value)e.style.setProperty('--surface-local-scrim',value);
  if(!e.hasAttribute('data-surface-text-scrim'))e.setAttribute('data-surface-text-scrim','');
 });
}

function scheduleThemeSurfaces(){
 if(!SURFACE_TIMER)SURFACE_TIMER=setTimeout(()=>{
  markThemeSurfaces();
  if(themeScrimsOn())scheduleThemeScrims();
  if(window.lwTranslucent)scheduleTranslucent();
 },60);
}
function initThemeSurfaces(){
 const view=document.getElementById('view');
 if(!view||SURFACE_OBS)return;
 SURFACE_OBS=new MutationObserver(records=>{
  if(records.some(r=>r.type==='childList'||(r.type==='attributes'&&r.target instanceof Element&&!r.target.matches('#cfbg'))))scheduleThemeSurfaces();
 });
 SURFACE_OBS.observe(view,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 view.addEventListener('click',()=>setTimeout(scheduleThemeSurfaces,0));
 view.addEventListener('change',scheduleThemeSurfaces);
 const link=document.getElementById('theme-background-css');
 if(link)link.addEventListener('load',scheduleThemeSurfaces,{once:true});
 view.addEventListener('animationend',e=>{if(e.target instanceof Element&&(e.target.matches('.h2in,[data-theme-surface]')||e.target.querySelector('[data-theme-surface]')))scheduleThemeSurfaces();});
}

/* Soft scrims only behind bare text on the two brightest painted themes. */
let SCRIM_OBS=null,SCRIM_TIMER=0;
function themeScrimsOn(){
 const t=currentTheme();
 return (t==='galilee-dawn'||t==='upper-room'||(t==='evening-and-morning'&&TOD_NOW!=='night'))&&bgPicOn();
}
function markThemeScrims(){
 SCRIM_TIMER=0;
 const previous=[...document.querySelectorAll('[data-theme-scrim]')];
 if(!themeScrimsOn()){previous.forEach(e=>e.removeAttribute('data-theme-scrim'));return;}
 const targets=new Set(),cache=new Map();
 const cv=document.createElement('canvas');cv.width=cv.height=1;
 const cx=cv.getContext('2d',{willReadFrequently:true}),alphas=new Map();
 function alpha(color){
  if(color==='transparent'||!color)return 0;
  if(alphas.has(color))return alphas.get(color);
  cx.clearRect(0,0,1,1);cx.fillStyle=color;cx.fillRect(0,0,1,1);
  const a=cx.getImageData(0,0,1,1).data[3]/255;alphas.set(color,a);return a;
 }
 function covered(e){
  if(!e||e===document.body||e===document.documentElement)return false;
  if(cache.has(e))return cache.get(e);
  const c=getComputedStyle(e);
  let yes=false;
  if(e.id!=='view'&&!e.hasAttribute('data-theme-scrim')){
    yes=e.hasAttribute('data-theme-surface')||alpha(c.backgroundColor)>=.85||(c.backgroundImage!=='none'&&c.backgroundClip!=='text'&&c.webkitBackgroundClip!=='text'&&!c.backgroundImage.includes('transparent'));
  }else if(e.hasAttribute('data-theme-scrim'))yes=false;
  yes=yes||covered(e.parentElement);cache.set(e,yes);return yes;
 }
 for(const host of [document.getElementById('view'),...document.querySelectorAll('body>.foot,body>main,body>header')].filter(Boolean)){
  const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  let n;
  while((n=walk.nextNode())){
   if(!n.textContent.trim())continue;
   let e=n.parentElement;
   if(!e||e.closest('script,style,noscript,svg,option,textarea,.plmap,.ftrib,[hidden],.h2hide,.hh2 a.votd'))continue;
   if(e.closest('.h2hero')&&!(currentTheme()==='evening-and-morning'&&TOD_NOW!=='night'&&e.closest('.h2brand')))continue;
   if(covered(e))continue;
   const block=e.closest('h1,h2,h3,h4,h5,h6,p,label,button,a,summary,li,legend,figcaption,select,td,th');
   if(block&&host.contains(block)&&block!==host&&!covered(block))e=block;
   // Only actual buttons, chips and breadcrumb links receive a control background.
   if(!e.matches('button,[role="button"],[role="tab"],select,.btn,.chip,.fchip,.fichip,.rbar a.home'))continue;
   if(plainThemeText(e))continue;
   targets.add(e);
  }
 }
 for(const e of [...targets]){
  for(let x=e.parentElement;x;x=x.parentElement)if(targets.has(x)){targets.delete(e);break;}
 }
 previous.forEach(e=>{if(!targets.has(e))e.removeAttribute('data-theme-scrim');});
 targets.forEach(e=>{if(!e.hasAttribute('data-theme-scrim'))e.setAttribute('data-theme-scrim','');});
 if(window.lwTranslucent)scheduleTranslucent();
}
function scheduleThemeScrims(){
 if(!themeScrimsOn()&&!SCRIM_OBS)return;
 if(themeScrimsOn()&&!SCRIM_OBS){
  SCRIM_OBS=new MutationObserver(records=>{
   if(records.some(r=>r.type==='childList'||r.type==='characterData'||(r.target&&r.target.nodeType===1&&r.target.id==='view'))){
    if(!SCRIM_TIMER)SCRIM_TIMER=setTimeout(markThemeScrims,100);
   }
  });
  const v=document.getElementById('view');
  if(v)SCRIM_OBS.observe(v,{childList:true,subtree:true,characterData:true});
 }
 if(!themeScrimsOn()&&SCRIM_OBS){SCRIM_OBS.disconnect();SCRIM_OBS=null;}
 clearTimeout(SCRIM_TIMER);
 SCRIM_TIMER=setTimeout(markThemeScrims,0);
}

function syncAll() { initParallax(); pxSync();
  const t = currentTheme();
  const mode = currentMode();
  const root = document.documentElement;
  root.dataset.appTheme = t;
  root.classList.toggle('theme-background-active',t!=='classic');
  root.dataset.colorMode = mode;
  if(lowEnd())root.dataset.surfaceLow='on';else delete root.dataset.surfaceLow;
  updateMetaThemeColor(t, mode);

  if(t==='evening-and-morning')root.dataset.tod=TOD_NOW;
  else delete root.dataset.tod;
  const atmos = isAtmos(t);
  const scenic = isScenic(t);
  root.dataset.scenic = scenic ? 'on' : 'off';
  root.dataset.bgPic = bgPicOn() ? 'on' : 'off';
  root.dataset.bgScroll = bgScrollOn() ? 'on' : 'off';
  const switched = LAST_THEME !== null && LAST_THEME !== t;
  if(switched&&CF.todFade){CF.todFade.style.transition='none';CF.todFade.style.opacity='0';}
  if(switched&&CF.prev){CF.prev.style.backgroundImage='none';CF.prev.style.opacity='0';}
  applyCampfireScene();
  initThemeSurfaces();
  if(document.body)initPlacement();
  else document.addEventListener('DOMContentLoaded',initPlacement,{once:true});
  if(document.body)initTranslucent();
  else document.addEventListener('DOMContentLoaded',initTranslucent,{once:true});
  scheduleThemeSurfaces();
  if(switched||themeScrimsOn()||SCRIM_OBS)scheduleThemeScrims();
  startEmbers();
  if (atmos) {
    /* Switching between atmospheric themes while music plays: swap to the new track, no overlap */
    if (switched && isAtmos(LAST_THEME) && (AUD.playing || AUD.pausedByScene)) {
      if (AUD.el && !AUD.el.paused) { try { AUD.el.pause(); } catch (e) {} }
      AUD.trackId = null;
      if (AUD.pausedByScene || document.body.classList.contains('playing')) {
        AUD.pausedByScene = true;
        AUD.playing = false;
        AUD.themeId = null;
      } else {
        playCampfireMusic(false);
      }
    }
  } else {
    pauseCampfireMusic(false);
  }
  LAST_THEME = t;

  /* Keep Living Scenes Home background synced */
  if (window.LW_homeTheme && typeof window.LW_homeTheme.sync === 'function') {
    window.LW_homeTheme.sync();
  }
  syncAmbientFx();
  syncThemeControls();
  syncCampfireUI();
}

export function setAppTheme(id) {
  if (!validTheme(id)) return;
  ls.set(KEY_THEME, id);
  syncAll();
}

export function setColorMode(mode) {
  const m = mode === 'light' ? 'light' : 'dark';
  ls.set(KEY_MODE, m);
  syncAll();
}

/* ---- UI Builders ---- */
function scenicTogglesHTML() {
  if (!isScenic(currentTheme())) return '';
  const pic = bgPicOn();
  const row = (k, label, on, dis) => '<button type="button" class="thbgtog' + (on && !dis ? ' on' : '') + '" data-bgtog="' + k + '" role="switch" aria-checked="' + (on && !dis) + '"' + (dis ? ' disabled aria-disabled="true"' : '') + '><span>' + label + '</span><i class="thbgsw" aria-hidden="true"></i></button>';
  return '<div class="thbgtogs" role="group" aria-label="Background options">'
    + row('pic', 'Background picture', pic, false)
    + '</div>';
}
function setBgToggle(k) {
  const key = k === 'pic' ? KEY_BG_PIC : KEY_BG_SCROLL;
  if (k === 'scroll' && !bgPicOn()) return;
  ls.set(key, ls.get(key) === '0' ? '1' : '0');
  syncAll();
}
function atmosControlsHTML(where) {
  const cur = currentTheme();
  if (!isAtmos(cur)) return '';
  const sc = currentCfScene(cur);
  const tr = currentCfTrack(cur);
  const a = atmosOf(cur);
  const on = AUD.playing;
  return '<div class="thcfbox" data-cfwhere="' + where + '">'
    + '<p class="eyebrow">' + a.label + '</p>'
    + '<div class="thcfrow">'
    + '<button type="button" class="cfbtn cfplay' + (on ? ' on' : '') + '" data-cf="toggle" aria-pressed="' + on + '" aria-label="' + (on ? 'Pause ' : 'Play ') + a.music + '">' + (on ? IC_PAUSE : IC_PLAY) + '<span>' + (on ? 'Pause ' : 'Play ') + a.music + '</span></button>'
    + volSliderHTML('pop')
    + '<button type="button" class="cfbtn cftrack" data-cf="track" aria-label="' + (a.tracks.length > 1 ? 'Switch music track' : 'Music track') + '"' + (a.tracks.length > 1 ? '' : ' disabled') + '>' + IC_MUSIC + '<span class="cflbl">' + tr.name + '</span></button>'
    + (a.scenes.length > 1 ? '<button type="button" class="cfbtn cfscene" data-cf="scene" aria-label="Switch campfire scene" title="Switch backdrop">' + IC_IMG + '<span class="cflbl">' + sc.name + '</span></button>' : '')
    + '</div></div>';
}

export function themeSettingsSection() {
  const cur = currentTheme();
  const mode = currentMode();
  const cards = themeCardsHTML();

  return '<div class="setrow thsetrow">'
    + '<div class="thsethead"><div><b>App Theme</b><p class="dim">Choose your reading atmosphere across the whole app.</p></div>'
    + '<div class="seg thmseg" role="group" aria-label="Appearance mode">'
    + '<button type="button" data-cmode="dark" class="' + (mode === 'dark' ? 'on' : '') + '" aria-pressed="' + (mode === 'dark') + '">' + IC_MOON + 'Dark</button>'
    + '<button type="button" data-cmode="light" class="' + (mode === 'light' ? 'on' : '') + '" aria-pressed="' + (mode === 'light') + '">' + IC_SUN + 'Light</button>'
    + '</div></div>'
    + '<div class="thgrid" role="group" aria-label="App theme">' + cards + '</div>'
    + '<div class="thbgslot">' + scenicTogglesHTML() + '</div>'
    + fxSelectHTML()
    + '<div class="thcfslot">' + atmosControlsHTML('settings') + '</div>'
    + '</div>';
}

export function readerThemePill() {
  const cur = APP_THEMES.find(t => t.id === currentTheme()) || APP_THEMES[0];
  return '<button type="button" class="thpill" data-thopen="1" aria-label="Theme: ' + cur.name + '" title="Change theme">'
    + (cur.id === 'campfire' ? IC_FLAME : IC_PALETTE)
    + '<span class="thpillt">' + cur.short + '</span></button>';
}

/* THEMES-VISIBILITY-CLEANUP: atmospheric controls moved out of the Reader (now in Settings > App Theme and the quick Theme sheet) */
export function campfireBarHTML() {
  return '';
}

function syncThemeControls() {
  const cur = currentTheme();
  const mode = currentMode();
  const def = APP_THEMES.find(t => t.id === cur) || APP_THEMES[0];
  document.querySelectorAll('[data-apptheme]').forEach(b => {
    const on = b.dataset.apptheme === cur;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-cmode]').forEach(b => {
    const on = b.dataset.cmode === mode;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('.thpill').forEach(b => {
    b.setAttribute('aria-label', 'Theme: ' + def.name);
    b.innerHTML = (def.id === 'campfire' ? IC_FLAME : IC_PALETTE) + '<span class="thpillt">' + def.short + '</span>';
  });
}

function syncCampfireUI() {
  document.querySelectorAll('.thcfslot').forEach(slot => {
    const html = atmosControlsHTML('settings');
    if (slot.innerHTML !== html) slot.innerHTML = html;
  });
  document.querySelectorAll('.thbgslot').forEach(slot => {
    const html = scenicTogglesHTML();
    if (slot.innerHTML !== html) slot.innerHTML = html;
  });
  const pop = document.getElementById('thpop');
  if (pop && !pop.hidden) renderPopoverBody(pop);
  syncCfVolUI();
}

/* ---- Quick Theme Popover / Sheet ---- */
let POP = null;
function ensurePopover() {
  if (POP) return POP;
  const el = document.createElement('div');
  el.id = 'thpop';
  el.hidden = true;
  el.innerHTML = '<div class="thscrim" data-thclose="1"></div><div class="thpop-card" role="dialog" aria-label="Choose theme"></div>';
  document.body.appendChild(el);
  POP = el;
  return el;
}

function renderPopoverBody(el) {
  const cur = currentTheme();
  const mode = currentMode();
  const sc = currentCfScene(cur);
  const tr = currentCfTrack(cur);
  const a = atmosOf(cur);
  const cards = themeCardsHTML();

  const cfExtra = atmosControlsHTML('pop');

  el.querySelector('.thpop-card').innerHTML =
    '<button type="button" class="x thclose" data-thclose="1" aria-label="Close theme picker">' + (CTX.I && CTX.I.x ? CTX.I.x : '✕') + '</button>'
    + '<p class="eyebrow">Atmosphere</p>'
    + '<h2 class="thpopt">Choose Theme</h2>'
    + '<div class="seg thmseg thmseg-pop" role="group" aria-label="Appearance mode">'
    + '<button type="button" data-cmode="dark" class="' + (mode === 'dark' ? 'on' : '') + '" aria-pressed="' + (mode === 'dark') + '">' + IC_MOON + 'Dark</button>'
    + '<button type="button" data-cmode="light" class="' + (mode === 'light' ? 'on' : '') + '" aria-pressed="' + (mode === 'light') + '">' + IC_SUN + 'Light</button>'
    + '</div>'
    + '<div class="thgrid" role="group" aria-label="App theme">' + cards + '</div>'
    + scenicTogglesHTML()
    + fxSelectHTML()
    + cfExtra;
}

export function openThemePopover() {
  const el = ensurePopover();
  renderPopoverBody(el);
  el.hidden = false;
  if (CTX.pushPanel) CTX.pushPanel();
}

export function closeThemePopover(noback) {
  if (!POP || POP.hidden) return;
  POP.hidden = true;
  if (!noback && CTX.dropPanel) CTX.dropPanel();
}

/* ---- Init ---- */
export function initThemes(ctx) {
  if (ctx) CTX = Object.assign(CTX, ctx);

  document.addEventListener('click', e => {
    const openB = e.target.closest && e.target.closest('[data-thopen]');
    if (openB) { e.preventDefault(); openThemePopover(); return; }

    const closeB = e.target.closest && e.target.closest('[data-thclose]');
    if (closeB) { e.preventDefault(); closeThemePopover(); return; }

    const thB = e.target.closest && e.target.closest('[data-apptheme]');
    if (thB) {
      e.preventDefault();
      const id = thB.dataset.apptheme;
      setAppTheme(id);
      const def = APP_THEMES.find(x => x.id === id);
      if (def && CTX.toast) CTX.toast('Theme: ' + def.name);
      return;
    }

    const cmB = e.target.closest && e.target.closest('[data-cmode]');
    if (cmB) {
      e.preventDefault();
      setColorMode(cmB.dataset.cmode);
      return;
    }

    const fxB = e.target.closest && e.target.closest('[data-fxsel]');
    if (fxB) return;

    const bgB = e.target.closest && e.target.closest('[data-bgtog]');
    if (bgB) { e.preventDefault(); if (!bgB.disabled) setBgToggle(bgB.dataset.bgtog); return; }

    const cfB = e.target.closest && e.target.closest('[data-cf]');
    if (cfB) {
      e.preventDefault();
      const act = cfB.dataset.cf;
      if (act === 'toggle') toggleCampfireMusic();
      else if (act === 'track') cycleCampfireTrack();
      else if (act === 'scene') cycleCampfireScene();
    }
  });

  document.addEventListener('input', e => {
    const r = e.target;
    if (r && r.matches && r.matches('input[data-cfvol]')) setCfVol(r.value, r);
  });
  document.addEventListener('change', e => {
    const r = e.target;
    if (r && r.matches && r.matches('input[data-cfvol]')) setCfVol(r.value, r);
    if (r && r.matches && r.matches('select[data-fxsel]')) setFx(r.value);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && POP && !POP.hidden) closeThemePopover();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopEmbers(); fxStop(false); }
    else { syncAmbientFx(); if (!document.body.classList.contains('playing')) startEmbers(); }
  });

  /* Watch body.playing class as a belt-and-suspenders guard for Living Scenes */
  const bmo = new MutationObserver(() => {
    if (document.body.classList.contains('playing')) onSceneStart();
    else onSceneEnd();
  });
  bmo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  addEventListener('storage', e => {
    if (e.key === KEY_THEME || e.key === KEY_MODE || e.key === KEY_CF_SCENE || e.key === KEY_CF_TRACK) syncAll();
    if (e.key === KEY_CF_VOL) { applyCfVol(); syncCfVolUI(); }
    if (e.key === KEY_BG_PIC || e.key === KEY_BG_SCROLL || e.key === KEY_FX) syncAll();
  });

  window.LW_themes = {
    sceneNow: () => { const t = currentTheme(); const s = activeScene(t); return s ? s.id : null; }, lastPick: () => CF.lastPick || null, scenesOf,
    fx: fxChoice,
    fxState: () => ({ choice: fxChoice(), custom: AFX.mode || null, running: AFX.running, frames: AFX.frames, visible: !!(AFX.cv && AFX.cv.classList.contains('on')), native: CF.running, mode: document.documentElement.dataset.themeFx, particles: CF.particles.length, themeFx: CF.bg ? CF.bg.dataset.canvas : null, nativeFrames: CF.frames || 0 }),
    timeOfDay:()=>({phase:TOD_NOW,override:TOD_OVERRIDE}),
    signatureState:()=>({theme:SIG.theme,active:SIG.active,count:SIG.count,remaining:Math.max(0,SIG.next-performance.now())}),
    current: currentTheme,
    mode: currentMode,
    set: setAppTheme,
    setMode: setColorMode,
    open: openThemePopover,
    close: closeThemePopover,
    onSceneStart,
    onSceneEnd,
    themes: APP_THEMES.map(t => t.id),
    campfire: {
      scenes: CAMPFIRE_SCENES,
      tracks: CAMPFIRE_TRACKS,
      scene: currentCfScene,
      track: currentCfTrack,
      setScene: id => cycleCampfireScene(id),
      setTrack: id => cycleCampfireTrack(id),
      toggleMusic: toggleCampfireMusic,
      volume: () => readCfVol(), setVolume: v => setCfVol(v), state: () => ({ volume: AUD.el ? AUD.el.volume : null, vol: readCfVol(), playing: AUD.playing, pausedByScene: AUD.pausedByScene, embers: CF.running, theme: AUD.themeId, canvas: CF.mode || null, src: AUD.el ? AUD.el.currentSrc || AUD.el.src : '', paused: AUD.el ? AUD.el.paused : true, loop: AUD.el ? AUD.el.loop : false, time: AUD.el ? AUD.el.currentTime : 0, backdrop: CF.imgLayer ? CF.imgLayer.style.backgroundImage : '' })
    }
  };

  initChapterCrossfade();
  syncAll();
}
