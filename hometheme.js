/* 0.1.68: Home themes. 0.1.72 (Fred, Dec 23): Living Scenes is the main theme; Classic, the original look, stays selectable.
   Living Scenes paints Living Word's own scene art behind Home with a slow drift and a soft crossfade.
   Add a future Bible theme by adding one entry to THEMES and its styles under html[data-home-theme="<id>"]. */
const KEY='lw.homeTheme2',HOLD=14000,FADE=2600;
export const THEMES=[
 {id:'scenes',name:'Living Scenes',note:'Scene paintings drift behind Home (default)'},
 {id:'classic',name:'Classic',note:'The original Living Word look'}
];
/* Curated landscape scene paintings (1920x1080), one per Bible scene, in story order. Checked on disk at build. */
const ART=[
 ['art/d1-light.jpg','In the Beginning'],
 ['art/eden/e2-garden.jpg','Eden and the Fall'],
 ['art/cain/c7-dawn.jpg','Cain and Abel'],
 ['art/noah/n10-rainbow-r32.jpg','Noah and the Flood'],
 ['art/babel/k3-tower.jpg','The Tower of Babel'],
 ['art/abram/ab8-altar-shechem.jpg','The Call of Abram'],
 ['art/sodom/sd1-mamre.jpg','Sodom and Gomorrah'],
 ['art/isaac/ai7-ram.jpg','Abraham and Isaac'],
 ['art/ladder/jl3-stairway.jpg',"Jacob's Ladder"],
 ['art/peniel/pn5-sunrise-limp.jpg','Peniel: Jacob Wrestles'],
 ['art/joseph/jo1-coat.jpg','Joseph: Sold, then Revealed'],
 ['art/bush/bb2-burning.jpg','The Burning Bush'],
 ['art/plagues/pp10-doorposts.jpg','Plagues and Passover'],
 ['art/redsea/r4-pillar.jpg','The Red Sea Crossing'],
 ['art/sinai/sg3-smoke.jpg','Sinai and the Golden Calf'],
 ['art/goliath/dg1-elah.jpg','David and Goliath'],
 ['art/nativity/nat2-manger.jpg','The Birth of Jesus'],
 ['art/passion/cx5-darkness.jpg','The Crucifixion'],
 ['art/resurrection/rz1-dawn.jpg','The Resurrection'],
 ['art/resurrection/rz7-ascension.jpg','The Ascension'],
 ['art/ephesus/ep3-books.jpg','Paul at Ephesus']
];
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const valid=id=>THEMES.some(t=>t.id===id);
export function current(){const v=ls.get(KEY);return valid(v)?v:'scenes'}
const reduced=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const S={bg:null,layers:[],front:0,order:[],pos:-1,timer:0,running:false,cur:null,next:null,cache:new Map(),started:false,shown:false};

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(){if(S.pos+1>=S.order.length){const last=S.order[S.order.length-1];shuffle(S.order);if(S.order.length>1&&S.order[0]===last)[S.order[0],S.order[1]]=[S.order[1],S.order[0]];S.pos=-1}return ART[S.order[++S.pos]]}
function load(src){if(S.cache.has(src))return S.cache.get(src);const p=new Promise(res=>{const im=new Image();im.decoding='async';im.onload=()=>res(im.naturalWidth>0);im.onerror=()=>res(false);im.src=src==='art/noah/n10-rainbow-r32.jpg'?src+'?v=02149ca8':src});S.cache.set(src,p);return p}
async function nextGood(){for(let n=0;n<ART.length;n++){const a=pick();if(await load(a[0]))return a}return null}

function build(){if(S.bg)return;const bg=document.createElement('div');bg.id='htbg';bg.setAttribute('aria-hidden','true');
 bg.innerHTML='<div class="htlay kba"></div><div class="htlay kbb"></div><div class="htscrim"></div>';
 document.body.insertBefore(bg,document.body.firstChild);S.bg=bg;S.layers=[...bg.querySelectorAll('.htlay')];S.order=shuffle(ART.map((_,i)=>i));if(S.order[0]===0&&S.order.length>1)[S.order[0],S.order[1]]=[S.order[1],S.order[0]]}
function showLayer(a){const idx=S.shown?1-S.front:S.front,nx=S.layers[idx],old=S.layers[S.front];
 nx.style.backgroundImage='url("'+(a[0]==='art/noah/n10-rainbow-r32.jpg'?a[0]+'?v=02149ca8':a[0])+')';nx.dataset.art=a[0];nx.classList.remove('kb');void nx.offsetWidth;nx.classList.add('kb');
 nx.classList.add('on');if(S.shown&&nx!==old)old.classList.remove('on');S.front=idx;S.shown=true;S.cur=a;S.bg.dataset.art=a[0]}
async function step(){S.timer=0;if(!S.running)return;const a=S.next||await nextGood();S.next=null;if(!S.running)return;if(a&&(!S.cur||a[0]!==S.cur[0]))showLayer(a);schedule()}
function schedule(){clearTimeout(S.timer);S.timer=0;if(!S.running||reduced())return;S.timer=setTimeout(step,HOLD)}
async function preloadNext(){if(S.next||reduced())return;const a=await nextGood();if(!S.next)S.next=a}
async function start(){build();if(S.running)return;S.running=true;S.bg.classList.add('live');
 if(!S.started){S.started=true;const a=await nextGood();if(!S.running){S.next=a;return}if(a)showLayer(a)}
 else if(!S.shown&&S.next){showLayer(S.next);S.next=null}
 preloadNext();schedule()}
function stop(){if(!S.bg)return;S.running=false;clearTimeout(S.timer);S.timer=0;S.bg.classList.remove('live')}

const onHome=()=>!!document.querySelector('#view > .hh2');
function sync(){const t=current(),home=onHome(),cf=/^(campfire|stable|heavens|still-waters)$/.test(document.documentElement.dataset.appTheme||'');document.documentElement.dataset.homeTheme=t;
 document.documentElement.classList.toggle('ht-scenes',!cf&&t==='scenes'&&home);
 stop();
 paintSwitchers()}
export function setTheme(id){if(!valid(id))return;ls.set(KEY,id);sync()}

const brush='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c2.5 0 3.5-1 3.5-2.6 0-1-.6-1.6-1.5-1.6C4.6 15.8 4 17.6 4 20z"/><path d="M9 15.5 18.2 5.2a1.8 1.8 0 0 1 2.6 2.5L11.4 17.6"/><path d="M15.6 8.1l2.3 2.1"/></svg>';
function switcherHTML(where){const t=current();return '<div class="htsw htsw-'+where+'" role="group" aria-label="Home theme"><span class="htswl">'+brush+'<span>Home theme</span></span><span class="htswb">'+THEMES.map(x=>'<button type="button" data-htheme="'+x.id+'" aria-pressed="'+(x.id===t)+'"'+(x.id===t?' class="on"':'')+' title="'+x.note+'">'+x.name+'</button>').join('')+'</span></div>'}
function paintSwitchers(){document.querySelectorAll('.htsw [data-htheme]').forEach(b=>{const on=b.dataset.htheme===current();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
function mountHome(){const hh=document.querySelector('#view > .hh2');if(hh&&!hh.querySelector('.htsw'))hh.insertAdjacentHTML('beforeend',switcherHTML('home'))}
export function settingsRow(){return '<div class="setrow htsrow"><div><b>Home theme</b><p class="dim">Living Scenes is the default. Classic, the original look, stays available.</p></div>'+switcherHTML('set')+'</div>'}

export function initHomeThemes(){document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-htheme]');if(!b)return;e.preventDefault();setTheme(b.dataset.htheme)});
 const mo=new MutationObserver(()=>{mountHome();sync()});mo.observe(document.getElementById('view'),{childList:true});
 addEventListener('hashchange',()=>setTimeout(sync,0));addEventListener('popstate',()=>setTimeout(sync,0));
 document.addEventListener('visibilitychange',sync);
 try{matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(S.running){schedule()}})}catch(e){}
 addEventListener('storage',e=>{if(e.key===KEY)sync()});
 window.LW_homeTheme={current,set:setTheme,sync,themes:THEMES.map(t=>t.id),art:ART.map(a=>a[0]),state:()=>({running:S.running,timer:!!S.timer,art:S.cur&&S.cur[0],shown:S.shown})};
 mountHome();sync()}
