/* 0.1.49 editions and trial layer (tier-manifest 1.2.0 + theology tier-manifest v2).
   Gating is active only when data/edition.json web.previewMode is true, or in the Android app when
   android.gating is true, or in QA mode (?lwqa=free|trial|base|theology|pastor|owner, ?lwqa=off to leave).
   When gating is off, every feature is open exactly as before (teaching tools stay behind the code in teach.js). */
const ORDER=['free','base','theology','pastor'];
const DAY=864e5,TRIAL_DAYS=7;
const NAMES={free:'Free',base:'Base',theology:'Theology',pastor:'Pastor',complete:'Complete'};
/* route -> lowest tier. Hubs are never locked; items inside them are. */
const ROUTE={'':'free',read:'free',search:'free',guide:'free',settings:'free',follow:'free',study:'free',
 'hub-read':'free',explore:'free','hub-study':'free',teach:'free',library:'free',theology:'free',
 scene:'base',scenes:'base',coverage:'base',people:'base',person:'base',characters:'base',angels:'base',angel:'base',map:'base',places:'base',
 timeline:'base',tree:'base',battles:'base','dug-up':'base',prophecy:'base','follow-thread':'base',plans:'base',plan:'base',
 split:'base',outlines:'base',outline:'base',glossary:'base',
 walk:'theology','about-book':'theology',words:'theology',paths:'theology',
 present:'pastor',watch:'free'};/* 0.1.57: Watch hub, shelves and player are Free (tier-manifest 1.3.2) */
const LIB={mhcc:'base',easton:'base',nave:'base',doctrines:'base',creeds:'base',words:'base'};
const FEAT={scene:'Scenes',scenes:'Scenes',coverage:'Scenes',people:'People',person:'People',angels:'Angels',angel:'Angels',map:'Places and maps',places:'Places and maps',
 timeline:'Living Timeline',tree:'Family Tree',battles:'Battles','dug-up':'Dug Up',prophecy:'Prophecy Threads','follow-thread':'Follow the Thread',plans:'Reading plans and devotionals',plan:'Reading plans and devotionals',
 split:'Split view',outlines:'Study Builder',outline:'Study Builder',glossary:'Study glossary',walk:'Guided passage walkthroughs','about-book':'Book introductions',words:'Key word studies',paths:'Study paths',present:'Present',watch:'Watch',
 mhcc:"Matthew Henry's Concise commentary",easton:"Easton's Bible Dictionary",nave:"Nave's Topical Bible",doctrines:'Doctrines',creeds:'Creeds'};
/* in-page actions (buttons) -> tier */
const ACT={hl:'base',savenote:'base',delnote:'base',expnotes:'base',wstog:'base',redtog:'base'};
const LS=window.localStorage;const g=(k,d)=>{try{const v=LS.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s=(k,v)=>{try{LS.setItem(k,JSON.stringify(v))}catch(e){}};
let CFG={previewMode:false,android:false},ready=false,C=null;
const native=()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}};
/* QA mode from the URL */
(()=>{try{const q=new URLSearchParams(location.search).get('lwqa');if(q==='off')LS.removeItem('lw.qa');else if(q&&/^(free|trial|base|theology|pastor|owner)$/.test(q))s('lw.qa',q)}catch(e){}})();
const qa=()=>g('lw.qa',null);
if(g('lw.first',null)==null)s('lw.first',Date.now());
export const active=()=>!!qa()||CFG.previewMode||(CFG.android&&native());
/* purchase interface: the Android app may provide window.LWBilling.owned() -> ['base','theology',...] */
const owned=()=>{let o=[];try{if(window.LWBilling&&typeof LWBilling.owned==='function')o=LWBilling.owned()||[]}catch(e){}return Array.isArray(o)?o.filter(t=>ORDER.includes(t)||t==='complete'):[]};
export const ownerOn=()=>!!(C&&C.st&&C.st.get('teachUnlock',false)===true);
export function trialLeft(){const f=+g('lw.first',Date.now())||Date.now();return Math.max(0,TRIAL_DAYS-Math.floor((Date.now()-f)/DAY))}
/* highest tier the user has; 'all' = owner code or Complete */
export function level(){const q=qa();if(q==='owner')return 'all';if(q==='free')return 'free';if(q==='trial')return 'base';if(q)return q;
 if(ownerOn())return 'all';const o=owned();if(o.includes('complete'))return 'all';let L=trialLeft()>0?'base':'free';for(const t of o)if(ORDER.indexOf(t)>ORDER.indexOf(L))L=t;return L}
export const inTrial=()=>{const q=qa();if(q==='trial')return true;if(q)return false;return level()==='base'&&!ownerOn()&&!owned().length&&trialLeft()>0};
export function has(tier){if(!active())return true;const L=level();if(L==='all')return true;if(tier==='free')return true;
 /* tier includes: pastor > theology > base; Base does not include Theology */
 const inc={free:['free'],base:['free','base'],theology:['free','base','theology'],pastor:['free','base','theology','pastor']}[L]||['free'];return inc.includes(tier)}
export function need(h){const p=String(h||'').replace(/^#\/?/,'').split('?')[0].split('/');let t=ROUTE[p[0]];
 if(p[0]==='library'&&p[1])t=LIB[p[1]]||'free';if(p[0]==='paths'&&(!p[1]||p[1]==='start-here'))t='base';if(p[0]==='present')return null;/* Present keeps the teaching-code gate in teach.js */
 return t||'free'}
export const allow=h=>{const t=need(h);return !t||has(t)};
const featName=h=>{const p=String(h).replace(/^#\/?/,'').split('/');return FEAT[p[0]==='library'?p[1]:p[0]]||'This feature'};
const E=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LOCK='<svg class="lkic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const refL=r=>{try{const [b,c,v]=String(r).split(/[.\/]/);return C&&C.refLabel?C.refLabel(b,+c,+v||0):String(r)}catch(e){return String(r)}};
/* one line + verse refs for the mini preview */
async function info(h,txt){const p=h.replace(/^#\/?/,'').split('/');let name=txt||featName(h),line='',refs=[];
 try{if(p[0]==='person'&&p[1]){const d=await (await fetch('data/people/'+p[1]+'.json')).json();name=d.name||name;line=d.summary||'';refs=(d.verses||[]).slice(0,3)}
  else if(p[0]==='scene'&&p[1]){const ix=await (await fetch('data/scenes/index.json')).json();const sc=ix.find(x=>x.id===p[1]);if(sc){name=sc.title;const r=(sc.ranges||[])[0];if(r)refs=[r[0]+'.'+r[1]+'.'+r[2]]}line='A scene from Scripture with painted art and narration.'}
  else if(p[0]==='map'&&p[1]==='place'&&p[2]){const d=await (await fetch('data/places.json')).json();const pl=(d.places||[]).find(x=>x.id===p[2]);if(pl){name=pl.name;line=pl.desc||'';refs=(pl.events||[]).slice(0,3).map(e=>e.r)}}
 }catch(e){}
 if(line.length>160)line=line.slice(0,157).replace(/\s+\S*$/,'')+'…';
 return {name,line:line||('Part of '+NAMES[need(h)]+': '+featName(h)+'.'),refs}}
function sheetHTML(i,t){return '<div class="lkc"><p class="eyebrow">'+LOCK+' '+E(NAMES[t])+'</p><h2 class="h2">'+E(i.name)+'</h2><p>'+E(i.line)+'</p>'+(i.refs.length?'<p class="lkrefs">'+i.refs.map(r=>'<a class="xlink" href="#/read/'+String(r).replace(/\./g,'/')+'">'+E(refL(r))+'</a>').join(' · ')+'</p>':'')+'<div class="row"><button class="btn gold" type="button" data-lkup="'+t+'">'+LOCK+' Upgrade</button></div></div>'}
export function upgradeHTML(first){const T=[['base','Base','One-time unlock. Study tools beyond plain reading: scenes, people, places, timeline, family tree, commentary, dictionaries, topics, plans, notes and highlights.'],
 ['theology','Theology','Add-on (needs Base). Learn to study: walkthroughs, book introductions, word studies and study paths.'],
 ['pastor','Pastor','Add-on (needs Base, includes Theology). Present, Preach, follow-along QR and teaching templates.'],
 ['complete','Complete','Base, Theology and Pastor together.']];
 const L=level(),bill=!!(window.LWBilling&&typeof LWBilling.buy==='function');
 return '<div class="lkc lkup"><p class="eyebrow">Upgrade</p><h2 class="h2">Living Word editions</h2>'+(inTrial()?'<p class="dim">Your Base trial has '+trialLeft()+' day'+(trialLeft()===1?'':'s')+' left.</p>':'')+'<p class="dim">Reading, verse previews and anything shared with you by your church stay free.</p>'
  +T.map(([k,n,d])=>'<div class="lktier'+(k===first?' on':'')+'"><b>'+E(n)+'</b><p>'+E(d)+'</p>'+((L==='all'||(k!=='complete'&&has(k)&&!inTrial()))?'<p class="dim">Unlocked</p>':(bill?'<button class="btn'+(k==='base'?' gold':'')+'" type="button" data-lkbuy="'+k+'">Get '+E(n)+'</button>':''))+'</div>').join('')
  +(bill?'':'<p class="dim">Purchases open in the Android app.</p>')+'<div class="row"><a class="btn" href="#/settings/code">Enter owner code</a></div></div>'}
let lastFocus=null;
async function showLocked(h,txt,t,inSheet){lastFocus=document.activeElement;const i=await info(h,txt);
 /* 0.1.51: inside an open sheet, show the card in that sheet as one sub-step instead of replacing the sheet */
 if(inSheet&&window.lwSheetSub&&window.lwSheetSub()){const sh=document.getElementById('sheet'),body=sh.querySelector('.sbody');if(body){const w=document.createElement('div');w.innerHTML='<button class="btn sm sback" type="button" data-sback="1">Back</button>'+sheetHTML(i,t);body.replaceChildren(...w.childNodes);const sc=sh.querySelector('.scard');if(sc)sc.scrollTop=0;return}}
 if(C&&C.openSheet)C.openSheet(sheetHTML(i,t))}
export function openUpgrade(first){if(C&&C.openSheet){const sh=document.getElementById('sheet');if(sh&&!sh.hidden&&sh.querySelector('.sbody'))sh.querySelector('.sbody').innerHTML=upgradeHTML(first||'base');else C.openSheet(upgradeHTML(first||'base'))}}
/* locked page for a typed or restored link */
export function lockedPage(view,h){const t=need(h);view.innerHTML='<section class="page pset lkpage">'+(C&&C.top?C.top():'')+'<p class="eyebrow">'+LOCK+' '+E(NAMES[t])+'</p><h1 class="display sm">'+E(featName(h))+'</h1><p class="dim">This is part of '+E(NAMES[t])+'.</p><div class="row"><button class="btn gold" type="button" data-lkup="'+t+'">'+LOCK+' Upgrade</button><a class="btn" href="#/">Home</a></div></section>';
 info(h,'').then(i=>{const s2=view.querySelector('.lkpage');if(s2&&view.contains(s2)){s2.querySelector('h1').textContent=i.name;s2.querySelector('p.dim').textContent=i.line}})}
/* decorate locked links and actions with a gold lock */
function deco(){if(!active()){document.querySelectorAll('a.lk,[data-a].lk').forEach(e=>e.classList.remove('lk'))/* 0.1.51: leave other .lk uses (family tree legend crown) alone */;return}
 document.querySelectorAll('a[href^="#/"]').forEach(a=>{const lk=!allow(a.getAttribute('href'));if(lk!==a.classList.contains('lk'))a.classList.toggle('lk',lk)});
 document.querySelectorAll('[data-a]').forEach(b=>{const t=ACT[b.dataset.a]||(b.dataset.a==='ptr'&&b.dataset.t==='side'?'base':null);const lk=!!t&&!has(t);if(lk!==b.classList.contains('lk'))b.classList.toggle('lk',lk)});
 cog()}
let dq=0;const sched=()=>{if(dq)return;dq=requestAnimationFrame(()=>{dq=0;deco()})};
/* trial countdown on the cog, and one gentle banner on days 6-7 */
function cog(){const on=active()&&inTrial();document.querySelectorAll('a.cog').forEach(c=>{let b=c.querySelector('.trb');if(!on){if(b)b.remove();return}const n=Math.max(1,trialLeft());if(!b){b=document.createElement('span');b.className='trb';c.appendChild(b)}if(b.textContent!==String(n))b.textContent=n;c.setAttribute('aria-label','Settings. Base trial: '+n+' day'+(n===1?'':'s')+' left')});
 if(on&&trialLeft()<=2&&!g('lw.trialBanner',false)&&!document.getElementById('trban')&&(location.hash||'#/')==='#/'){const d=document.createElement('div');d.id='trban';d.setAttribute('role','status');d.innerHTML='<span>Your Base trial ends in '+trialLeft()+' day'+(trialLeft()===1?'':'s')+'.</span><button class="btn sm gold" type="button" data-lkup="base">See editions</button><button class="lkx" type="button" aria-label="Dismiss">'+(C&&C.I?C.I.x:'×')+'</button>';document.body.appendChild(d);s('lw.trialBanner',true)}}
export function initEnt(ctx){C=ctx;
 /* capture on window runs before the app's own document handlers */
 window.addEventListener('click',e=>{if(!active())return;
  const up=e.target.closest('[data-lkup]');if(up){e.preventDefault();e.stopPropagation();openUpgrade(up.dataset.lkup);return}
  const bx=e.target.closest('#trban .lkx');if(bx){bx.parentElement.remove();return}
  const buy=e.target.closest('[data-lkbuy]');if(buy){e.preventDefault();e.stopPropagation();try{window.LWBilling.buy(buy.dataset.lkbuy)}catch(x){}return}
  const a=e.target.closest('a[href^="#/"]');if(a){const h=a.getAttribute('href'),t=need(h);if(t&&!has(t)){e.preventDefault();e.stopImmediatePropagation();showLocked(h,(a.querySelector('b')||a).textContent.trim().slice(0,80),t,!!a.closest('#sheet'))}return}
  const b=e.target.closest('[data-a]');if(b){const t=ACT[b.dataset.a]||(b.dataset.a==='ptr'&&b.dataset.t==='side'?'base':null);if(t&&!has(t)){e.preventDefault();e.stopImmediatePropagation();openUpgrade(t)}}},true);
 new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
 fetch('data/edition.json',{cache:'no-store'}).then(r=>r.json()).then(d=>{CFG={previewMode:!!(d&&d.web&&d.web.previewMode===true),android:!!(d&&d.android&&d.android.gating===true)};ready=true;
  if(active()){document.body.classList.add('lwgate');if(qa()){const q=document.createElement('div');q.id='lwqa';q.textContent='QA: '+qa();document.body.appendChild(q)}if(ctx.reroute)ctx.reroute()}sched()}).catch(()=>{ready=true});
 window.LWENT={active,level,has,need,allow,trialLeft,inTrial,openUpgrade,qa}}
