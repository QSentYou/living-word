import {settingsRow as homeThemeRow} from './hometheme.js?v=0.1.141-22d6d5e2';
import {themeSettingsSection} from './themes.js?v=0.1.141-22d6d5e2';
import {ensureAchievementsData,rewardsSettingsSection,handleRewardsClick} from './achievements.js?v=0.1.141-22d6d5e2';
let C=null;
const E=s=>C.esc(s);
const XC=back=>'<a class="xclose" href="'+back+'" aria-label="Close">'+C.I.x+'</a>';
const trOf=()=>C.trans==='bsb'?'bsb':'kjv';

/* ---- Standard verse pop-up routing and sheet sub-steps ---- */
let vp=null;
const SST=[];let sskip=false;
window.lwSheetPreview=1;
window.lwSheetSub=()=>{const sh=document.getElementById('sheet');if(sh.hidden)return false;SST.push({nodes:[...sh.childNodes],top:sh.querySelector('.scard')?sh.querySelector('.scard').scrollTop:0,data:{...sh.dataset}});history.pushState({lw:'app',panel:1,sub:SST.length},'');return true};
function sheetRestore(){const s=SST.pop();const sh=document.getElementById('sheet');if(!s)return;sh.replaceChildren(...s.nodes);for(const k of Object.keys(sh.dataset))delete sh.dataset[k];Object.assign(sh.dataset,s.data);sh.hidden=false;document.body.classList.add('shon');const sc=sh.querySelector('.scard');if(sc)sc.scrollTop=s.top}
addEventListener('popstate',e=>{if(sskip){sskip=false;return}const st=e.state||{};if(SST.length&&(st.sub||0)<SST.length&&!sh_hidden())sheetRestore()});
addEventListener('hashchange',()=>{SST.length=0;});
const sh_hidden=()=>document.getElementById('sheet').hidden;
document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-sback]');if(k){e.preventDefault();history.back()}},true);

/* Non-verse details (people and places) retain their detail card. */
function closePrev(){if(vp&&!vp.hidden){vp.hidden=true;vp._lwNested=false;C.dropPanel()}}
window.lwQuickHost=()=>{if(!vp){vp=document.createElement('div');vp.id='vprev';vp.hidden=true;vp.setAttribute('role','dialog');vp.setAttribute('aria-modal','true');document.body.appendChild(vp)}const was=vp.hidden;vp.hidden=false;if(was){if(history.state&&history.state.panel)history.pushState({lw:'app',panel:1,sub:(history.state.sub||0)+0.5,lwQuick:1},'');else C.pushPanel();}return vp};
window.addEventListener('popstate',e=>{if(vp&&!vp.hidden&&vp.querySelector('.lw-quick')&&(vp._lwNested)&&!(e.state&&e.state.lwQuick)){vp.hidden=true;vp._lwNested=false;e.stopImmediatePropagation();}});
window.lwQuickClose=closePrev;
window.lwSheetDepth=()=>SST.length;
function hookPreview(){document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  if(e.target.closest('[data-vpx]')){closePrev();return}
  {const sh=document.getElementById('sheet');const xa=e.target.closest('#sheet a[href^="#/read/"]');if(xa&&sh&&!sh.hidden&&!xa.hasAttribute('data-vsb')&&!xa.hasAttribute('data-verse-reader')&&!xa.classList.contains('bsgo')){const mm=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(xa.getAttribute('href'));if(mm&&C.bm(mm[1])){e.preventDefault();e.stopPropagation();window.lwOpenVerse(mm[1]+'.'+mm[2]+'.'+mm[3]);return}}}
  if(e.target.closest('[data-a="close"]')&&SST.length&&e.target.closest('#sheet')){e.preventDefault();e.stopPropagation();sskip=true;const n=SST.length+((history.state&&history.state.panel)?1:0);SST.length=0;const sh=document.getElementById('sheet');sh.hidden=true;sh.innerHTML='';document.body.classList.remove('shon');if(n)history.go(-n);return}
  if(e.target.closest('[data-vpgo]')){if(vp)vp.hidden=true;return}
  if(vp&&!vp.hidden&&e.target===vp){closePrev();return}
  const a=e.target.closest('a[href^="#/read/"]');if(!a)return;
  if(a.closest('.rbar,.chnav,.tools,.hcont,.ftpage .ftorigin')||a.classList.contains('home')||a.hasAttribute('data-vsb')||a.hasAttribute('data-tgo')||a.closest('#vprev')||a.classList.contains('bsgo'))return;
  const m=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(a.getAttribute('href'));if(!m||!C.bm(m[1]))return;
  if(document.body.classList.contains('playing'))return;
  e.preventDefault();e.stopPropagation();window.lwOpenVerse(m[1]+'.'+m[2]+'.'+m[3])},true)}

/* ---- settings ---- */
async function settings(){await ensureAchievementsData();const sa=!!(C.standaloneOn&&C.standaloneOn()),sr=!!(C.startInReaderOn&&C.startInReaderOn());
 const saRow='<div class="setrow'+(sa?' setrow-hi':'')+'"><div><b>Standalone Bible Mode</b><p class="dim">Distraction-free Bible reader with KJV &amp; BSB, search, notes, and tappable people and place names. Hides Home, Scenes, and the study sections.</p></div><button class="btn'+(sa?' gold':'')+'" data-tt="standalone" role="switch" aria-checked="'+(sa?'true':'false')+'">'+(sa?'On':'Off')+'</button></div>';
 const srRow='<div class="setrow"><div><b>Always open to Bible Reader</b><p class="dim">Open straight to your last-read Bible chapter on launch instead of Home. Home stays reachable anytime.</p></div><button class="btn'+(sr?' gold':'')+'" data-tt="startreader" role="switch" aria-checked="'+(sr?'true':'false')+'">'+(sr?'On':'Off')+'</button></div>';
 const closeHref=sa?'#/read/'+(window.LW_LS&&window.LW_LS.get('lw.last')||'Gen/1'):'#/' ;
 C.view.innerHTML='<section class="page pset">'+XC(closeHref)+C.top()+'<p class="eyebrow">Settings</p><h1 class="display sm">Settings</h1>'
 +themeSettingsSection()+(sa?(saRow+srRow):(srRow+saRow
 +'<div class="setrow"><div><b>Guide</b><p class="dim">Short help for each part of Living Word, and the welcome tour.</p></div><a class="btn" href="#/guide">Open the Guide</a></div>'
 + '<div class="setrow"><div><b>Scene effects</b><p class="dim">Subtle light, weather, and movement at the edges of scenes. Turned off automatically when Reduce Motion is on.</p></div><button class="btn" data-tt="scenefx" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.sceneFx')!=='off'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.sceneFx')!=='off'}catch(e){return true}})()?'On':'Off')+'</button></div>'+ '<div class="setrow"><div><b>Show landscape hint</b><p class="dim">In portrait, scenes suggest turning the phone sideways, the first 3 times only.</p></div><button class="btn" data-tt="landhint" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'On':'Off')+'</button></div>'
 +'<div class="setrow"><div><b>Kids mode</b><p class="dim">On: scenes leave out the paintings of violent moments, and the sounds of those moments are muted. Scripture stays the full KJV. Off: the full adult experience.</p></div><button class="btn" data-tt="kids" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.audience')!=='adult'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.audience')!=='adult'}catch(e){return true}})()?'On':'Off')+'</button></div>'
 +homeThemeRow()))+rewardsSettingsSection()+'<p class="dim tiny">About: Hebrew letters in Strong\'s Hebrew entries are from the Open Scriptures Hebrew Bible Project (HebrewLexicon, HebrewStrong.xml), CC BY 4.0. Verse previews: tap any verse reference to see its text.</p><details class="credl" id="credl"><summary>Credits &amp; Licenses</summary><div class="credbody"></div></details></section>';
 if(/^#\/settings\/rewards/.test(location.hash||'')){const el=C.view.querySelector('#ach-rewards');if(el){requestAnimationFrame(()=>{el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});el.classList.add('ach-rw-flash');setTimeout(()=>el.classList.remove('ach-rw-flash'),1800);});}}
}

function act(b){const a=b.dataset.tt;if(a==='scenefx'){try{if(localStorage.getItem('lw.sceneFx')==='off')localStorage.removeItem('lw.sceneFx');else localStorage.setItem('lw.sceneFx','off')}catch(e){}return settings()}
 if(a==='startreader'){const nx=!(C.startInReaderOn&&C.startInReaderOn());if(C.setStartInReader)C.setStartInReader(nx);C.toast(nx?'Opens to Bible Reader on launch':'Opens to Home on launch');return settings()}
 if(a==='standalone'){const nx=!(C.standaloneOn&&C.standaloneOn());if(C.setStandalone)C.setStandalone(nx);if(nx){C.toast('Standalone Bible Mode on');if(C.onModeChange)C.onModeChange(true);return}C.toast('Full Mode restored');if(C.onModeChange)C.onModeChange(false);return settings()}
 if(a==='kids'){try{if(localStorage.getItem('lw.audience')!=='adult')localStorage.setItem('lw.audience','adult');else localStorage.setItem('lw.audience','kids')}catch(e){}return settings()}
 if(a==='landhint'){try{if(localStorage.getItem('lw.landHint')==='off')localStorage.removeItem('lw.landHint');else localStorage.setItem('lw.landHint','off')}catch(e){}return settings()}}

export function initTeach(ctx){C=ctx;hookPreview();
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tt]');if(b){act(b);return}const rw=e.target.closest('[data-ach-rw]');if(rw&&handleRewardsClick(rw))settings()})}
export async function teachRoute(p){if(p[0]==='settings'){await settings();return true}return false}
export function settingsLink(){return '<a class="setlink" href="#/settings" aria-label="Settings">Settings</a>'}

/* 0.1.42 Credits & Licenses: one collapsed row; grouped sections, each collapsed with a count; filled with textContent when opened */
const CREDG=[['Data',[['King James Version','Public domain'],['Map labels and place coordinates: Wikidata','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],['River label positions: Natural Earth','Public domain'],['Map coastlines and rivers: Natural Earth','Public domain'],['Map terrain: Terrain Tiles on AWS Open Data (SRTM/NASA, GMTED2010/USGS, ETOPO1/NOAA)','Public domain / open data'],['Berean Standard Bible','Public domain'],["Strong's Concordance (1890)",'Public domain'],["Hebrew letters in Strong's Hebrew entries: Open Scriptures Hebrew Bible Project (HebrewLexicon, HebrewStrong.xml)",'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'],["Easton's Bible Dictionary (1897)",'Public domain'],["Nave's Topical Bible",'Public domain'],["Matthew Henry's Concise Commentary",'Public domain'],['People and places, routes, battles, Dug Up','Original to Living Word, with sources cited in each entry'],['Study glossary, walkthroughs, study paths, book introductions, word studies','Original to Living Word; sources listed in CREDITS'],['Book introductions: authorship views paraphrase Wikipedia, "Authorship of the Bible"','CC BY-SA, paraphrased','https://creativecommons.org/licenses/by-sa/4.0/']]],['Sound effects',[['"Gentle breeze and birds singing" by ezwa (birds.mp3)','Public domain',null,'https://commons.wikimedia.org/wiki/File:Gentle_breeze_and_birds_singing.ogg']]],['Art',[['Scene paintings, portraits and life stages','Original, painted for Living Word'],['Maps and icons','Original to Living Word']]]];
document.addEventListener('toggle',async e=>{const d=e.target;if(!(d instanceof HTMLElement)||d.id!=='credl'||!d.open||d.dataset.done)return;d.dataset.done='1';const body=d.querySelector('.credbody');const mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
 const link=(txt,url)=>{if(!url)return mk('span',null,txt);const a=mk('a',null,txt);a.href=url;a.target='_blank';a.rel='noopener';return a};
 const group=(name,rows,note)=>{const g=mk('details','credg');g.appendChild(mk('summary',null,name+' ('+rows.length+')'));if(note)g.appendChild(mk('p','dim tiny',note));const ul=mk('ul','credlist');rows.forEach(r=>{const li=mk('li');li.append(r[3]?link(r[0],r[3]):mk('span',null,r[0]),document.createTextNode(' · '),link(r[1],r[2]));ul.appendChild(li)});g.appendChild(ul);body.appendChild(g)};
 const ld=async f=>{try{return (await (await fetch('data/credits/'+f)).json()).filter(x=>x.attribution_required)}catch(z){return []}};const row=x=>['"'+x.title+'" by '+x.author,x.license,x.license_url||'',x.url];
 for(const [n,f] of [['Red Sea / Audio','redsea-audio.json'],['Creation / Audio','creation-audio.json'],['Eden / Audio','eden-audio.json'],['Cain & Abel / Audio','cain-abel-audio.json'],['Noah / Audio','noah-audio.json'],['Babel / Audio','babel-audio.json'],['Joseph / Audio','joseph-audio.json'],['Burning Bush / Audio','burning-bush-audio.json'],['Plagues & Passover / Audio','plagues-passover-audio.json'],['Sinai & Golden Calf / Audio','sinai-golden-calf-audio.json'],['Call of Abram / Audio','call-of-abram-audio.json'],['Sodom & Gomorrah / Audio','sodom-audio.json'],['Jacob\'s Ladder / Audio','jacobs-ladder-audio.json'],['Peniel: Jacob Wrestles / Audio','jacob-wrestles-audio.json'],['Crucifixion / Audio','crucifixion-audio.json'],['22 Scene Scores / Audio','scores-22-audio.json']]){const L=await ld(f);group(n,L.map(row),'Score: original, composed for Living Word. Recorded sounds are CC0 or CC BY; every CC BY sound is listed here.')}/* NATURE-THEMES-WIRE-3: theme music credits, grouped and collapsed (Campfire Fellowship + Nature themes) */for(const [n,f] of [['Campfire Fellowship / Theme Music','campfire-audio.json'],['Nature Themes / Theme Music','nature-audio.json']]){let L=[];try{L=await (await fetch('data/credits/'+f)).json()}catch(z){}group(n,L.map(x=>['"'+x.title+'" by '+x.author+(x.used_in&&x.used_in.length?' ('+x.used_in.join('; ')+')':''),String(x.license).split(' (')[0],x.license_url||(/CC BY/.test(x.license)?'https://creativecommons.org/licenses/by/4.0/':/CC0/.test(x.license)?'https://creativecommons.org/publicdomain/zero/1.0/':''),x.url]),'Theme music and ambience by Asaph for Living Word. Recorded sources are CC0, public domain or CC BY; the CC BY source is listed here.')}
 CREDG.forEach(([n,r])=>group(n,r));/* 0.1.61 anon: creator credit only here, low-key */{const ab=mk('div','credabout dim tiny');ab.appendChild(mk('p',null,'© 2026 FRED. All Rights Reserved.'));ab.appendChild(mk('p',null,'Anon. Patriot. Miles Christi.'));const tp=mk('p');tp.appendChild(link('Tip with X Money: x.com/OldSchoolGrit','https://x.com/OldSchoolGrit'));ab.appendChild(tp);body.appendChild(ab)}},true);
