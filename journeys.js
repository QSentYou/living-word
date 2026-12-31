/* Living Word — Journeys hub (journeys.js)
 * Routes: #/journeys (hub) · #/journeys/j/<id>[/<step>] · #/journeys/theme/<id> · #/journeys/plan/<id>
 *         #/fear-not and #/fear-not/<entry> open the converted Fear Not journey.
 * Data: site/data/journeys/index.json; only entries marked reviewed (or converted app content) load.
 */
const SCTH={'gen-1-creation':'creation','gen-2-eden':'eden','gen-4-cain-abel':'cain','gen-6-noah':'noah','gen-11-babel':'babel','gen-12-call-of-abram':'call-of-abram','gen-18-19-sodom':'sodom','gen-28-jacobs-ladder':'jacobs-ladder','gen-32-jacob-wrestles':'jacob-wrestles','exod-14-red-sea':'redsea','1sam-17-david-goliath':'goliath','gen-22-abraham-isaac':'isaac','gen-37-45-joseph':'joseph','exod-3-burning-bush':'burning-bush','exod-7-12-plagues-passover':'plagues-passover','exod-19-32-sinai-golden-calf':'sinai-golden-calf','matt-26-27-crucifixion':'crucifixion','john-20-resurrection':'resurrection','acts-19-ephesus':'ephesus','luke-2-nativity':'nativity','dan-6-daniel':'daniel','jonah-1-jonah':'jonah','josh-6-jericho':'jericho','josh-7-8-ai':'ai','judg-13-16-samson':'samson','ruth-1-4-ruth':'ruth','1sam-1-3-samuel-call':'samuel-call','1sam-16-david-anointed':'david-anointed','1kgs-3-8-solomon':'solomon','1kgs-18-elijah-carmel':'elijah-carmel','esth-2-8-esther':'esther','dan-3-fiery-furnace':'fiery-furnace','matt-3-4-baptism-temptation':'baptism-temptation','matt-14-feeding-walking-water':'feeding-walking-water','john-11-lazarus':'lazarus','acts-2-pentecost':'pentecost','acts-9-damascus-road':'damascus-road','rev-21-new-jerusalem':'new-jerusalem','acts-16-philippi-prison':'philippi-prison','acts-27-paul-shipwreck':'paul-shipwreck','judg-4-5-deborah':'deborah','judg-6-7-gideon':'gideon'};
import {dedupeCommentary} from './reading-dedupe.js';
const KEY='lw.journeys';
const OT=new Set('Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal'.split(' '));
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const cache={};
async function j(u){if(cache[u])return cache[u];const r=await fetch(u);if(!r.ok)throw new Error('Could not load '+u);return cache[u]=await r.json()}
async function opt(u){try{return await j(u)}catch(e){return null}}

const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function state(){try{const s=JSON.parse(lsGet(KEY)||'{}')||{};s.j=s.j||{};s.p=s.p||{};return s}catch(e){return {j:{},p:{}}}}
function save(s){lsSet(KEY,JSON.stringify(s))}
function planProg(){try{return JSON.parse(lsGet('lw.plans.prog')||'{}')||{}}catch(e){return {}}}

const art=id=>id&&SCTH[id]?'art/thumbs/'+SCTH[id]+'.jpg':'';
const bg=id=>{const a=art(id);return a?' style="background-image:url(\''+a+'\')"':''};

let BOOKS=null,BNAME={};
async function books(){if(BOOKS)return;BOOKS=await opt('data/books.json')||[];BOOKS=BOOKS.books||BOOKS;for(const b of BOOKS)BNAME[b.id]=String(b.name||b.id).replace(/^III /,'3 ').replace(/^II /,'2 ').replace(/^I /,'1 ')}
/* Ref forms: 'Book.ch.v' / 'Book.ch.v1-v2' / 'Book.ch' strings, or plans array r = [b,c] | [b,c,v] | [b,c,v1,v2]. Both normalize to {b,c,v1,v2}. */
function normRef(x){
 if(Array.isArray(x)){const [b,c,a,z]=x;if(!b||!c)return null;if(a==null)return {b,c:+c,v1:null,v2:null};return {b,c:+c,v1:+a,v2:z==null?+a:+z}}
 if(x&&typeof x==='object'&&x.b&&x.c&&('v1' in x))return {b:x.b,c:+x.c,v1:x.v1==null?null:+x.v1,v2:x.v2==null?(x.v1==null?null:+x.v1):+x.v2};
 if(x&&typeof x==='object'){if(Array.isArray(x.r))return normRef(x.r);if(x.ref)return normRef(x.ref);return null}
 const m=/^([1-3]?[A-Za-z]+).(d+)(?:.(d+)(?:-(d+))?)?$/.exec(String(x||'').trim());if(!m)return null;
 return {b:m[1],c:+m[2],v1:m[3]?+m[3]:null,v2:m[3]?+(m[4]||m[3]):null};
}
function pickRef(o){if(!o)return null;if(Array.isArray(o.r)&&o.r.length)return normRef(o.r);return normRef(o.ref)}
const rHash=r=>'#/read/'+r.b+'/'+r.c+(r.v1?'/'+r.v1+(r.v2>r.v1?'-'+r.v2:''):'');
function rLabel(r){const base=(r.b==='Ps'?'Psalm':BNAME[r.b]||r.b)+' '+r.c;if(!r.v1)return base;return base+':'+r.v1+(r.v2>r.v1?'–'+r.v2:'')}
const KJV={};
async function kjvBook(b){if(!(b in KJV))KJV[b]=await opt('data/kjv/'+b+'.json');return KJV[b]}
async function rVerses(r){
 const out=[];const B=await kjvBook(r.b);if(!B)return out;const ch=B.ch[r.c-1]||[];
 const a=r.v1||1,z=r.v1?(r.v2||r.v1):ch.length;
 for(let v=a;v<=Math.min(z,ch.length);v++)out.push({b:r.b,c:r.c,v,text:String(ch[v-1]||'')});
 return out;
}
function refLabel(b,c,v){return (b==='Ps'&&c?'Psalm':BNAME[b]||b)+' '+c+(v?':'+String(v).replace('-','\u2013'):'')}
function refHash(r){const [b,c,v]=String(r).split('.');return '#/read/'+b+'/'+c+(v?'/'+v:'')}
function refText(r){const [b,c,v]=String(r).split('.');return refLabel(b,+c,v)}
function prose(s){const t=String(s||'');let o='',i=0;for(const m of t.matchAll(/\b([1-3]?[A-Z][a-z]+\.\d+\.\d+(?:-\d+)?)\b/g)){const r=m[1];if(!BNAME[r.split('.')[0]])continue;o+=esc(t.slice(i,m.index))+'<a class="jy-ref" href="'+refHash(r)+'">'+esc(refText(r))+'</a>';i=m.index+m[0].length}return o+esc(t.slice(i))}

/* ---------- data ---------- */
let DATA=null;
function reviewed(e){if(e.reviewed===true)return true;const r=e.review;if(!r)return false;if(r===true)return true;const s=String(r.status||'').toLowerCase();return s==='reviewed'||s==='approved'}
const PREVIEW=(()=>{try{return localStorage.getItem('lw.journeys.preview')==='1'}catch(e){return false}})();
function gateOk(idx,kind,id){
 const t=idx&&idx.timothy;if(!t)return false;
 if(PREVIEW)return true;
 if(reviewed(t))return true;
 const ap=t.approved&&t.approved[kind];
 return Array.isArray(ap)&&ap.includes(id);
}
async function timothyPack(idx){
 const t=idx&&idx.timothy;if(!t)return null;
 const [J,T]=await Promise.all([opt(t.journeys),opt(t.themes)]);const P=null;
 return {J,T,P};
}
function coverFor(steps){const sc=steps.find(s=>s.sceneId);return sc?{scene:sc.sceneId}:null}
async function adaptJourney(j){
 const steps=[];
 for(const st of (j.steps||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0))){
  const r=pickRef(st);if(!r)continue;
  const stops=[];
  if(st.sceneId)stops.push({kind:'scene',id:st.sceneId});
  for(const id of st.personIds||[])stops.push({kind:'person',id});
  for(const id of st.placeIds||[])stops.push({kind:'map',id});
  steps.push({id:j.id+'-'+(st.order||steps.length+1),type:'passage',title:st.title||'',refs:[r],framing:st.framing||'',stops,existingContent:st.existingContent||null,sceneId:st.sceneId||null});
 }
 return {id:j.id,title:j.title,summary:j.summary||'',subtitle:j.summary||'',cover:j.cover||coverFor(j.steps||[]),steps,timothy:true};
}
function adaptTheme(t){
 const stops=(t.keyVerses||[]).map(k=>{const r=pickRef(k);return r?{r,ref:r.b+'.'+r.c+(r.v1?'.'+r.v1+(r.v2>r.v1?'-'+r.v2:''):''),note:k.label||''}:null}).filter(Boolean);
 return {id:t.id,title:t.title,summary:'',connects:t.connects||'',people:t.people||[],stops,timothy:true};
}
function adaptPlan(p){
 const days=(p.days||[]).map(d=>{
  const rs=(Array.isArray(d.r)&&d.r.length?d.r:(d.refs||[])).map(normRef).filter(Boolean);
  const ot=(d.ot||[]).map(normRef).filter(Boolean), nt=(d.nt||[]).map(normRef).filter(Boolean);
  return {day:d.day,r:rs,ot,nt,disputed:d.disputed===true,note:d.note||''};
 });
 return {id:p.id,title:p.title,blurb:p.blurb||'',tag:p.tag||'',days,timothy:true};
}
let JIDX=null,LOADP=null,PLANSP=null;
async function load(){
 if(DATA)return DATA;
 if(!LOADP)LOADP=loadBase().catch(e=>{LOADP=null;throw e});
 return LOADP;
}
async function loadPlans(){
 const D=await load();
 if(!PLANSP)PLANSP=(async()=>{const t=JIDX&&JIDX.timothy;if(t&&t.plans){const P=await opt(t.plans);const pp=((P&&P.plans)||[]).filter(p=>gateOk(JIDX,'plans',p.id)).map(adaptPlan);if(pp.length)D.plans=D.plans.concat(pp);}return D;})().catch(e=>{PLANSP=null;throw e});
 return PLANSP;
}
async function loadBase(){
 if(DATA)return DATA;
 await books();
 const idx=JIDX=await opt('data/journeys/index.json');
 const journeys=[];
 for(const e of (idx&&idx.journeys)||[]){
  const ok=reviewed(e)||(e.source==='converted-fear-not');
  if(!ok)continue;
  const J=await opt(e.file);if(!J||!Array.isArray(J.steps))continue;
  if(!(reviewed(J)||(J.source&&J.source.type==='converted')))continue;
  journeys.push(J);
 }
 const ft=await opt('data/threads/follow-the-thread.json');
 const sets=await opt('data/study/sets.json');
 let themes=(ft&&ft.chains)||[], plans=(sets&&sets.plans)||[];
 const pack=await timothyPack(idx);
 if(pack){
  for(const j of (pack.J&&pack.J.journeys)||[]){
   if(!gateOk(idx,'journeys',j.id))continue;
   const A=await adaptJourney(j);
   const k=journeys.findIndex(x=>x.id===A.id);
   if(k>=0)journeys[k]=A;else journeys.push(A);
  }
  const tt=((pack.T&&pack.T.themes)||[]).filter(t=>gateOk(idx,'themes',t.id)).map(adaptTheme);
  if(tt.length)themes=tt;
  const pp=((pack.P&&pack.P.plans)||[]).filter(p=>gateOk(idx,'plans',p.id)).map(adaptPlan);
  if(pp.length)plans=plans.concat(pp);
 }
 DATA={journeys,themes,plans,preview:PREVIEW};
 return DATA;
}

/* ---------- progress ---------- */
function jprog(id){const s=state();return s.j[id]||{done:[],step:0,updated:0}}
function jsave(id,p){const s=state();p.updated=Date.now();s.j[id]=p;s.last={kind:'journey',id,at:p.updated};save(s)}
function planDays(id){const a=planProg()[id];return Array.isArray(a)?a:[]}
function planTouch(id){const s=state();const p=s.p[id]||{};p.updated=Date.now();s.p[id]=p;s.last={kind:'plan',id,at:p.updated};save(s)}
function planMark(id,n){const PG=planProg();const a=new Set(Array.isArray(PG[id])?PG[id]:[]);a.has(n)?a.delete(n):a.add(n);PG[id]=[...a].sort((x,y)=>x-y);lsSet('lw.plans.prog',JSON.stringify(PG));planTouch(id);emit('plan:day-changed',{id,day:n,done:a.has(n)})}

function emit(ev,detail){try{if(window.lw&&lw.ach&&typeof lw.ach.emit==='function')lw.ach.emit(ev,detail)}catch(e){}}

function current(){
 const s=state();const D=DATA;
 const cands=[];
 for(const [id,p] of Object.entries(s.j)){
  const J=D&&D.journeys.find(x=>x.id===id);if(!J)continue;
  const total=J.steps.length,done=(p.done||[]).length;
  if(!done&&!p.step)continue;
  const complete=done>=total;
  const nx=Math.min(total,Math.max(1,(p.step||0)+ (complete?0:1)));
  cands.push({kind:'journey',id,title:J.title,href:'#/journeys/j/'+id+(complete?'':'/'+Math.min(total,(p.step||0)+1)),done,total,pct:Math.round(done*100/total),complete,updated:p.updated||0,label:J.title+' · '+(complete?'Complete':done+' of '+total+' steps')});
 }
 const PG=planProg();
 for(const P of (D&&D.plans)||[]){
  const d=Array.isArray(PG[P.id])?PG[P.id]:[];const t=s.p[P.id];
  if(!d.length&&!t)continue;
  const total=P.days.length,done=d.length,complete=done>=total;
  let nx=1;while(nx<=total&&d.includes(nx))nx++;
  cands.push({kind:'plan',id:P.id,title:P.title,href:'#/journeys/plan/'+P.id,done,total,pct:Math.round(done*100/total),complete,nextDay:Math.min(nx,total),updated:Math.max((t&&t.updated)||0,0),label:P.title+' · '+(complete?'Complete':'Day '+Math.min(nx,total)+' of '+total)});
 }
 cands.sort((a,b)=>(a.complete-b.complete)||(b.updated-a.updated));
 return cands[0]||null;
}
window.lw=window.lw||{};
window.lw.journeys={current:()=>{if(DATA)return current();return null},ready:()=>{const st=state(),pg=planProg();const needs=Object.keys(st.p||{}).length||Object.keys(pg||{}).length;return (needs?loadPlans():load()).then(()=>current())},emit};
window.dispatchEvent(new CustomEvent('lw:journeys-ready'));

/* ---------- navigation ---------- */
function back(fallback){if(history.state&&history.state.lw==='app'&&(history.state.d||0)>1)history.back();else location.hash=fallback}
const xbtn=(fb,label)=>'<button type="button" class="xclose jy-x" data-jy-back="'+fb+'" aria-label="'+label+'">'+X+'</button>';

/* ---------- hub ---------- */
function bar(pct){return '<span class="jy-bar" aria-hidden="true"><i style="width:'+pct+'%"></i></span>'}

// One deduplicated list of reading plans on #/plans.
async function unifiedPlans(){
 const D=await loadPlans(),seen=new Set(),out=[];
 for(const P of D.plans){
  const title=String(P.title||'').trim().toLowerCase().replace(/^advent:\s*/,'');
  const key=title==='the coming of the king'?'advent':title;
  if(seen.has(P.id)||seen.has(key))continue;
  seen.add(P.id);seen.add(key);out.push(P);
 }
 return out;
}
window.LW_JOURNEYS_PLANS=async()=>{
 const list=await unifiedPlans(),PG=planProg();
 return list.map(P=>{
  const d=Array.isArray(PG[P.id])?PG[P.id]:[];
  return {id:P.id,title:P.title,tag:P.tag||P.days.length+' days',blurb:P.blurb||'',timothy:!!P.timothy,done:d.length,days:Array(P.days.length).fill(null)};
 });
};

async function hub(){
 const D=await loadPlans();const v=document.getElementById('view');
 const cards=D.journeys.map(J=>{
  const p=jprog(J.id),total=J.steps.length,done=(p.done||[]).length,pct=Math.round(done*100/total);
  const complete=done>=total&&total>0;
  return '<a class="jy-card" href="#/journeys/j/'+esc(J.id)+'"><span class="jy-cover"'+bg(J.cover&&J.cover.scene)+'>'
   +(complete?'<span class="jy-seal" title="Journey complete">✓</span>':'')
   +'<span class="jy-cin"><small>'+total+' steps</small><b>'+esc(J.title)+'</b>'+(J.summary?'<em>'+esc(J.summary)+'</em>':'')+'</span></span>'
   +'<span class="jy-cfoot">'+bar(pct)+'<span>'+(complete?'Complete':done?done+' of '+total:'Start')+'</span></span></a>';
 }).join('');
 const themes=D.themes.map(t=>{
  const bs=t.stops.map(s=>s.ref.split('.')[0]);const ot=bs.filter(b=>OT.has(b)).length;
  return '<a class="jy-theme" href="#/journeys/theme/'+esc(t.id)+'"><b>'+esc(t.title)+'</b><small>'+ot+' OT · '+(bs.length-ot)+' NT '+(t.timothy?'verses':'stops')+'</small></a>';
 }).join('');
 const plans=D.plans.length;
 v.innerHTML='<section class="page jy jy-hub">'+xbtn('#/explore','Close')
  +'<p class="eyebrow">Explore</p><h1 class="display sm">Journeys</h1><p class="jy-lede">Guided paths through Scripture</p>'
  +'<h2 class="jy-h2" id="jy-journeys">Journeys</h2><div class="jy-cards">'+(cards||'<p class="jy-empty">No journeys yet.</p>')+'</div>'
  +(D.journeys.length===1?'<p class="jy-note">More journeys are on the way.</p>':'')
  +(themes?'<h2 class="jy-h2" id="jy-themes">Themes</h2><p class="jy-sub">Follow a theme from the Old Testament to the New.</p><div class="jy-themes">'+themes+'</div>':'')
  +(plans?'<div class="jy-acts"><a class="jy-btn" id="jy-plans" href="#/plans">Reading plans ›</a></div>':'')
  +'</section>';
 document.title='Journeys · Living Word';
}

/* ---------- journey overview ---------- */
async function journey(id,entry){
 const D=await load();const J=D.journeys.find(x=>x.id===id);
 const v=document.getElementById('view');
 if(!J){location.replace('#/journeys');return}
 if(entry){let i=J.steps.findIndex(s=>s.id===entry);if(i<0)i=J.steps.findIndex(s=>s.existingContent&&(s.existingContent.entryIds||[]).includes(entry));if(i>=0){location.replace('#/journeys/j/'+id+'/'+(i+1)+(J.steps[i].id!==entry?'/'+encodeURIComponent(entry):''));return}}
 const p=jprog(J.id),done=new Set(p.done||[]),total=J.steps.length,complete=done.size>=total;
 const nx=J.steps.findIndex(s=>!done.has(s.id));
 let group='';
 const rows=J.steps.map((s,i)=>{
  let h='';
  if(s.group&&s.group!==group){group=s.group;h+='<p class="jy-group">'+esc(group)+'</p>'}
  return h+'<a class="jy-step'+(done.has(s.id)?' done':'')+'" href="#/journeys/j/'+esc(id)+'/'+(i+1)+'"><span class="jy-num">'+(done.has(s.id)?'✓':i+1)+'</span><span class="jy-st"><b>'+esc(s.title)+'</b><small>'+esc(s.displayRef||s.refs.map(x=>typeof x==='string'?refText(x):rLabel(x)).join('; '))+'</small></span></a>';
 }).join('');
 v.innerHTML='<section class="page jy jy-over">'+xbtn('#/journeys','Close')
  +'<div class="jy-hero"'+bg(J.cover&&J.cover.scene)+'><div class="jy-hin"><p class="eyebrow">Journey</p><h1 class="display sm">'+esc(J.title)+'</h1>'+(J.subtitle?'<p>'+esc(J.subtitle)+'</p>':'')+'</div></div>'
  +'<div class="jy-prog">'+bar(Math.round(done.size*100/total))+'<span>'+done.size+' of '+total+' steps</span></div>'
  +(complete?'<div class="jy-sealbox"><span class="jy-seal big">✓</span><b>Journey complete</b></div>':'')
  +'<div class="jy-acts"><a class="jy-btn gold" href="#/journeys/j/'+esc(id)+'/'+((nx<0?0:nx)+1)+'">'+(complete?'Read again':done.size?'Continue':'Start journey')+'</a></div>'
  +'<div class="jy-steps">'+rows+'</div></section>';
 document.title=J.title+' · Journeys';
}

/* ---------- step player ---------- */
let SCENES=null,PLACES=null;
function sceneTitle(id){const x=SCENES&&SCENES.find(s=>s.id===id);return x?x.title:id}
async function placeName(id){if(!PLACES){PLACES={};const d=await opt('data/places.json');for(const p of (d&&(d.places||d))||[])PLACES[p.id]=p.name;const a=await opt('data/people-places/places-additions.json');for(const p of (a&&a.places)||[])if(p&&p.id&&!PLACES[p.id])PLACES[p.id]=p.name}return PLACES[id]||id}
const deskToggle=keys=>{keys=[...new Set(keys.filter(Boolean).map(String))];return keys.length?'<button type="button" class="dk-toggle jy-card-desk" data-desk-ref="'+esc(keys.join(';'))+'">+ Study Desk</button>':''};
const normText=t=>String(t||'').replace(/\s+/g,' ').trim();
function singleVerse(p,labels){
 if(!p)return p;
 const links=[...p.querySelectorAll(':scope > a.jy-vn')];
 if(links.length!==1)return p;
 const label=normText(links[0].textContent);
 if(labels.some(x=>normText(x)===label)){links[0].remove();p.classList.add('jy-v-single')}
 return p;
}
async function existingHTML(ec,shown=[]){
 if(!ec||!ec.data)return '';
 const D=await opt(String(ec.data).replace(/^site\//,''));if(!D)return '';
 const list=(D[ec.section]||[]).filter(e=>(ec.entryIds||[]).includes(e.id));
 if(!list.length)return '';
 const seen=new Set(shown.map(normText));
 const card=e=>{const context=dedupeCommentary(e.context,(e.verses||[]).map(v=>v.kjv));
  const vv=(e.verses||[]).filter(v=>{const t=normText(v.kjv);if(seen.has(t))return false;seen.add(t);return true});
  const refs=(e.refs||[]).length?(e.refs||[]):(e.verses||[]).map(v=>v.ref);
  let body=vv.map(v=>'<p class="jy-v"><a class="jy-vn" href="'+refHash(v.ref)+'" data-dkd="1">'+esc(refText(v.ref))+'</a> <span>'+esc(v.kjv)+'</span></p>').join('');
  if(vv.length===1&&refs.length===1&&refText(vv[0].ref)===refText(refs[0]))body='<p class="jy-v jy-v-single"><span>'+esc(vv[0].kjv)+'</span></p>';
  return '<article class="jy-exist" id="fn-'+esc(e.id)+'"><h3>'+esc(e.title)+'</h3>'
  +'<p class="jy-refs">'+(e.refs||[]).map(r=>'<a class="jy-ref" href="'+refHash(r)+'" data-dkd="1" data-desk-range="'+esc(r)+'">'+esc(refText(r))+'</a>').join('')+deskToggle(refs)+'</p>'
  +body+(context?'<p class="jy-p">'+prose(context)+'</p>':'')+'</article>'};
 return '<section class="jy-existing"><h2 class="jy-h2">The story of Timothy</h2>'+list.map(card).join('')+'</section>';
}

let PEOPLE=null;
async function personName(id){
 if(!PEOPLE){PEOPLE={};const cat=await opt('data/people/catalog.json')||[];for(const c of cat)PEOPLE[c.id]=c.name;const idx=await opt('data/people/index.json')||[];for(const p of idx)if(p&&p.id&&p.name)PEOPLE[p.id]=p.name}
 return PEOPLE[id]||id.replace(/-/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
}
async function step(id,n){
 if(!SCENES)SCENES=await opt('data/scenes/index.json')||[];
 const D=await load();const J=D.journeys.find(x=>x.id===id);const v=document.getElementById('view');
 if(!J){location.replace('#/journeys');return}
 const total=J.steps.length;
 if(!Number.isInteger(n)||n<1||n>total||!J.steps[n-1]){location.replace('#/journeys/j/'+encodeURIComponent(id));return}
 const s=J.steps[n-1];
 const p=jprog(id);p.step=n-1;jsave(id,p);
 const done=new Set(p.done||[]);
 let verses;
 if(Array.isArray(s.verses))verses=s.verses.map(x=>'<p class="jy-v"><a class="jy-vn" href="'+refHash(x.ref)+'">'+esc(refText(x.ref))+'</a> <span>'+esc(x.kjv)+'</span></p>').join('');
 else{const vs=[];for(const r of s.refs)vs.push(...await rVerses(r));verses=vs.map(x=>'<p class="jy-v"><a class="jy-vn" href="#/read/'+x.b+'/'+x.c+'/'+x.v+'">'+esc(refLabel(x.b,x.c,x.v))+'</a> <span>'+esc(x.text)+'</span></p>').join('')}
 const template=document.createElement('template');template.innerHTML=verses;
 const passageTexts=[...template.content.querySelectorAll('.jy-v > span')].map(e=>e.textContent);
 const commentary={};
 const mainRefs=s.refs.map(r=>typeof r==='string'?r:r.b+'.'+r.c+(r.v1?'.'+r.v1+(r.v2>r.v1?'-'+r.v2:''):''));
 const mainLabels=s.refs.map(r=>typeof r==='string'?refText(r):rLabel(r));
 const mainVerses=[...template.content.querySelectorAll('.jy-v')];
 if(mainVerses.length===1){singleVerse(mainVerses[0],mainLabels);verses=template.innerHTML;}
 for(const k of ['framing','intro','fearMoment','godsAnswer','note','context'])commentary[k]=dedupeCommentary(typeof s[k]==='string'?s[k]:'',passageTexts);
 const existing=s.existingContent?await existingHTML(s.existingContent,passageTexts):'';
 const stops=[];
 for(const st of s.stops||[]){
  if(st.kind==='scene')stops.push('<a class="jy-stop scene" href="#/scene/'+esc(st.id)+'"'+bg(st.id)+'><span><small>Scene</small><b>'+esc(st.title||sceneTitle(st.id))+'</b></span><i>▶</i></a>');
  else if(st.kind==='person')stops.push('<a class="jy-stop" href="#/person/'+esc(st.id)+'"><span><small>Person</small><b>'+esc(await personName(st.id))+'</b></span><i>›</i></a>');
  else if(st.kind==='map')stops.push('<a class="jy-stop" href="#/map/'+esc(st.id)+'"><span><small>Map</small><b>'+esc(st.title||await placeName(st.id))+'</b></span><i>›</i></a>');
 }
 const isDone=done.has(s.id);
 v.innerHTML='<section class="page jy jy-player">'+xbtn('#/journeys/j/'+esc(id),'Close')
  +'<div class="jy-ptop"><a class="jy-back" href="#/journeys/j/'+esc(id)+'">← '+esc(J.title)+'</a><span class="jy-count">Step '+n+' of '+total+'</span></div>'
  +bar(Math.round(done.size*100/total))
  +'<article class="jy-passage"><p class="jy-group">'+esc(s.group||'Passage')+(s.testament?' · '+(s.testament==='OT'?'Old Testament':'New Testament'):'')+'</p>'
  +'<h1 class="jy-title">'+esc(s.title)+'</h1>'
  +'<p class="jy-refs">'+mainRefs.map((r,i)=>'<a class="jy-ref" href="'+(typeof s.refs[i]==='string'?refHash(r):rHash(s.refs[i])) +'" data-dkd="1" data-desk-range="'+esc(r)+'">'+esc(mainLabels[i])+'</a>').join('')+deskToggle(mainRefs)+'</p>'
  +'<div class="jy-vs">'+verses+'</div>'
  +(commentary.framing?'<p class="jy-p">'+prose(commentary.framing)+'</p>':'')
  +(commentary.intro?'<p class="jy-p">'+prose(commentary.intro)+'</p>':'')
  +(commentary.fearMoment?'<p class="jy-p"><b>Their fear</b> '+prose(commentary.fearMoment)+'</p>':'')
  +(commentary.godsAnswer?'<p class="jy-p"><b>God\u2019s answer</b> '+prose(commentary.godsAnswer)+'</p>':'')
  +(commentary.note?'<p class="jy-p">'+prose(commentary.note)+'</p>':'')
  +(commentary.context?'<p class="jy-p">'+prose(commentary.context)+'</p>':'')
  +'</article>'
  +(stops.length?'<div class="jy-stops">'+stops.join('')+'</div>':'')
  +existing
  +'<div class="jy-pnav">'
  +(n>1?'<a class="jy-btn" href="#/journeys/j/'+esc(id)+'/'+(n-1)+'">← Previous</a>':'<span></span>')
  +'<button type="button" class="jy-btn'+(isDone?'':' gold')+'" data-jy-done="'+esc(s.id)+'" data-n="'+n+'">'+(isDone?(n<total?'Next →':'Back to journey'):(n<total?'Done · Next →':'Done · Finish'))+'</button>'
  +'</div>'
  +(done.size>=total?'<div class="jy-sealbox"><span class="jy-seal big">✓</span><b>Journey complete</b></div>':'')
  +'</section>';
 document.title=s.title+' · '+J.title;
}

function markDone(id,sid,n){
 const J=DATA.journeys.find(x=>x.id===id);if(!J)return;
 const p=jprog(id);const done=new Set(p.done||[]);
 const was=done.size>=J.steps.length;
 if(done.has(sid)&&done.size<J.steps.length){ /* already done: just advance */ }
 else done.add(sid);
 p.done=[...done];jsave(id,p);
 const now=done.size>=J.steps.length;
 if(now&&!was&&!p.sealed){p.sealed=Date.now();jsave(id,p);emit('journey-complete',{id})}
 if(now&&!was){location.hash='#/journeys/j/'+id;return}
 if(n<J.steps.length)location.hash='#/journeys/j/'+id+'/'+(n+1);else location.hash='#/journeys/j/'+id;
}

/* ---------- theme (OT → NT thread) ---------- */
async function theme(id){
 const D=await load();const t=D.themes.find(x=>x.id===id);const v=document.getElementById('view');
 if(!t){location.replace('#/journeys');return}
 const kjv={};
 const R=s=>s.r||normRef(s.ref);
 await Promise.all([...new Set(t.stops.map(s=>R(s).b))].map(async b=>{kjv[b]=await kjvBook(b)}));
 const row=s=>{const r=R(s);const v1=r.v1||1;const ch=kjv[r.b]&&kjv[r.b].ch[r.c-1]||[];let txt='';
  if(r.v1&&r.v2>r.v1)txt=ch.slice(v1-1,r.v2).join(' ');else txt=ch[v1-1]||'';
  const key=r.b+'.'+r.c+(r.v1?'.'+r.v1+(r.v2>r.v1?'-'+r.v2:''):'');
  const attrs=' data-ach-theme="'+esc(t.id)+'" href="'+rHash(r)+'" data-dkd="1"';
  return '<article class="jy-tcard"><header class="jy-cardhead"><a class="jy-tstop jy-thead"'+attrs+'><b>'+esc(rLabel(r))+(s.typological?' <small>Typology</small>':'')+'</b></a>'+deskToggle([key])+'</header>'
   +(txt||s.note?'<a class="jy-tstop jy-tbody"'+attrs+'>'+(txt?'<span>'+esc(txt)+'</span>':'')+(s.note?'<em>'+esc(s.note)+'</em>':'')+'</a>':'')+'</article>'};
 const ot=t.stops.filter(s=>OT.has(R(s).b)),nt=t.stops.filter(s=>!OT.has(R(s).b));
 const q=t.title.replace(/^The /i,'');
 v.innerHTML='<section class="page jy jy-themeview">'+xbtn('#/journeys','Close')
  +'<p class="eyebrow">Theme · Old Testament → New Testament</p><h1 class="display sm">'+esc(t.title)+'</h1>'+(t.summary?'<p class="jy-lede">'+esc(t.summary)+'</p>':'')+(t.connects?'<p class="jy-lede">'+prose(t.connects)+'</p>':'')
  +'<div class="jy-thread"><div class="jy-col"><h2 class="jy-h2">Old Testament</h2>'+ot.map(row).join('')+'</div><div class="jy-arrow" aria-hidden="true">↓</div><div class="jy-col"><h2 class="jy-h2">New Testament</h2>'+nt.map(row).join('')+'</div></div>'
  +(t.people&&t.people.length?'<div class="jy-people">'+t.people.map(pn=>'<a class="jy-btn" href="#/person/'+esc(pn.id)+'">'+esc(pn.name||pn.id)+'</a>').join('')+'</div>':'')
  +'<div class="jy-acts"><a class="jy-btn" href="#/search/'+encodeURIComponent(q)+'">Search “'+esc(q)+'” in feelings and topics</a>'+(t.timothy?'':'<a class="jy-btn" href="#/follow-thread/'+esc(t.id)+'">Open full thread</a>')+'</div>'
  +'</section>';
 document.title=t.title+' · Themes';
}

/* ---------- plan ---------- */
/* Merge consecutive refs that continue across a chapter boundary into one span. */
function spans(list){
 const out=[];
 for(const r of list){
  const prev=out[out.length-1];
  if(prev&&prev.b===r.b){
   const prevEndCh=prev.c2;
   const prevWhole=prev.v2==null;
   const startsNext=r.c===prevEndCh+1&&(r.v1==null||r.v1===1);
   const prevEndsAtChapterEnd=prevWhole||prev.endsChapter;
   if(startsNext&&prevEndsAtChapterEnd){
    prev.c2=r.c;prev.v2=r.v2;prev.endsChapter=r.v1==null||(CHLEN[r.b]&&CHLEN[r.b][r.c-1]===r.v2);
    continue;
   }
  }
  out.push({b:r.b,c:r.c,v1:r.v1,c2:r.c,v2:r.v2,endsChapter:r.v1==null||(CHLEN[r.b]&&CHLEN[r.b][r.c-1]===r.v2)});
 }
 return out;
}
const CHLEN={};
async function chapterLens(list){
 for(const r of list){if(CHLEN[r.b])continue;const B=await kjvBook(r.b);CHLEN[r.b]=B?B.ch.map(c=>c.length):[]}
}
function spanLabel(x){
 const nm=c=>(x.b==='Ps'?'Psalm':BNAME[x.b]||x.b)+' '+c;
 if(x.c2===x.c){if(x.v1==null)return nm(x.c);return nm(x.c)+':'+x.v1+(x.v2>x.v1?'\u2013'+x.v2:'')}
 const left=nm(x.c)+(x.v1!=null&&x.v1>1?':'+x.v1:'');
 const right=x.v2==null||(CHLEN[x.b]&&x.v2>=CHLEN[x.b][x.c2-1])?String(x.c2):x.c2+':'+x.v2;
 return left+'\u2013'+right;
}
function spanDeskRef(x){
 if(x.c2!==x.c){const end=x.v2||(CHLEN[x.b]&&CHLEN[x.b][x.c2-1])||1;return x.b+'.'+x.c+'.'+(x.v1||1)+'-'+x.c2+'.'+end;}
 if(x.v1==null)return x.b+'.'+x.c;
 return x.b+'.'+x.c+'.'+x.v1+(x.v2>x.v1?'-'+x.v2:'');
}
function spanLinks(list){return spans(list).map(x=>'<span class="jy-dayref"><a class="jy-ref" data-desk-range="'+esc(spanDeskRef(x))+'" href="#/read/'+x.b+'/'+x.c+(x.v1?'/'+x.v1:'')+'">'+esc(spanLabel(x))+'</a></span>').join('')}

async function plan(id){
 const D=await loadPlans();const P=D.plans.find(x=>x.id===id);const v=document.getElementById('view');
 if(!P){location.replace('#/journeys');return}
 const d=new Set(planDays(id)),total=P.days.length;
 const all=[];for(const day of P.days){for(const r of day.r||[]){const n=normRef(r);if(n)all.push(n)}}
 await chapterLens(all);
 const dayNotes=new Map();
 await Promise.all(P.days.map(async(day,i)=>{
  if(!day.note||!day.disputed)return;
  const refs=(day.r&&day.r.length?day.r:[...(day.ot||[]),...(day.nt||[])]).map(normRef).filter(Boolean);
  const vs=[];for(const r of refs)vs.push(...(await rVerses(r)).map(v=>v.text));
  dayNotes.set(i,dedupeCommentary(day.note,vs));
 }));
 const rows=P.days.map((day,i)=>{const n=day.day||i+1;
  const norm=a=>(a||[]).map(normRef).filter(Boolean);
  let refs;
  if(day.ot&&day.ot.length||day.nt&&day.nt.length){
   refs='<span class="jy-part"><i>OT</i>'+spanLinks(norm(day.ot))+'</span><span class="jy-part"><i>NT</i>'+spanLinks(norm(day.nt))+'</span>';
  }else refs=spanLinks(norm(day.r));
  const disp=day.disputed?'<span class="jy-disp" title="'+esc(day.note||'')+'">approx./disputed</span>':'';
  return '<div class="jy-day'+(d.has(n)?' done':'')+'"><button type="button" class="jy-check" data-jy-day="'+n+'" aria-pressed="'+d.has(n)+'" aria-label="Day '+n+(d.has(n)?' done':'')+'">'+(d.has(n)?'✓':n)+'</button><span class="jy-st"><b>Day '+n+(day.t?' · '+esc(day.t):'')+disp+'</b><small>'+refs+'</small>'
   +(day.disputed&&dayNotes.get(i)?'<small class="jy-dispnote">'+esc(dayNotes.get(i))+'</small>':'')+'</span></div>';
 }).join('');
 v.innerHTML='<section class="page jy jy-planview">'+xbtn('#/plans','Close')
  +'<p class="eyebrow">Reading plan</p><h1 class="display sm">'+esc(P.title)+'</h1>'+(P.blurb?'<p class="jy-lede">'+esc(P.blurb)+'</p>':'')
  +'<div class="jy-prog">'+bar(Math.round(d.size*100/total))+'<span>'+d.size+' of '+total+' days</span></div>'
  +(d.size>=total?'<div class="jy-sealbox"><span class="jy-seal big">✓</span><b>Plan complete</b></div>':'')
  +'<div class="jy-days">'+rows+'</div>'
  +(P.timothy?'':'<div class="jy-acts"><a class="jy-btn" href="#/plans/plan/'+esc(id)+'">Open in Plans</a></div>')+'</section>';
 const container=v.querySelector('.jy-planview .jy-days');
 const mountDesk=()=>{
  if(!container||!container.isConnected||!window.lw?.desk?.planButton)return;
  [...container.children].forEach((el,i)=>{
   const day=P.days[i];if(!day||el.querySelector('[data-lt-plan]'))return;
   const refs=(day.r&&day.r.length?day.r:[...(day.ot||[]),...(day.nt||[])]).map(normRef).filter(Boolean);
   if(!refs.length)return;
   const n=day.day||i+1;
   const b=window.lw.desk.planButton({planId:P.id,day:n,title:P.title+' · Day '+n,refs:refs.map(r=>r.v1==null?[r.b,r.c]:[r.b,r.c,r.v1,r.v2]),planTitle:P.title},{planTitle:P.title});
   b.classList.add('plan-desk-btn');
   b.setAttribute('aria-label','Teach this: Day '+n);
   el.querySelector('.jy-st').appendChild(b);
  });
 };
 mountDesk();
 document.addEventListener('lw-desk-ready',mountDesk,{once:true});
 document.title=P.title+' · Plans';
}

/* ---------- router ---------- */
async function route(){
 const h=location.hash||'#/';const p=h.replace(/^#\/?/,'').split('/');
 if(p[0]!=='journeys'&&p[0]!=='fear-not')return;
 try{
  if(p[0]==='fear-not'){await load();const J=DATA.journeys.find(x=>x.id==='fear-not');if(!J){await hub();return}if(p[1])await journey('fear-not',decodeURIComponent(p[1]));else await journey('fear-not');return}
  if(p[1]==='j'&&p[2]){const id=decodeURIComponent(p[2]);if(p[3]){await step(id,/^\d+$/.test(p[3])?+p[3]:NaN);if(p[4]){const el=document.getElementById('fn-'+decodeURIComponent(p[4]));if(el)el.scrollIntoView({block:'start'})}}else await journey(id);return}
  if(p[1]==='theme'&&p[2]){await theme(decodeURIComponent(p[2]));return}
  if(p[1]==='plan'&&p[2]){await plan(decodeURIComponent(p[2]));return}
  await hub();
 }catch(e){console.error(e)}
}
addEventListener('hashchange',()=>setTimeout(route,0));
addEventListener('DOMContentLoaded',()=>setTimeout(route,0));
if(document.readyState!=='loading')setTimeout(route,0);

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-jy-back]');
 if(b){e.preventDefault();back(b.dataset.jyBack);return}
 const dn=e.target.closest('[data-jy-done]');
 if(dn){const id=decodeURIComponent((location.hash.split('/')[3])||'');markDone(id,dn.dataset.jyDone,+dn.dataset.n);return}
 const dy=e.target.closest('[data-jy-day]');
 if(dy){const id=decodeURIComponent(location.hash.split('/')[3]||'');const y=scrollY;const before=planDays(id).length;planMark(id,+dy.dataset.jyDay);const D=DATA.plans.find(x=>x.id===id);if(D&&before<D.days.length&&planDays(id).length>=D.days.length)emit('plan-complete',{id});plan(id).then(()=>scrollTo(0,y));return}
 const pl=e.target.closest('a[href^="#/journeys/plan/"]');
 if(pl){planTouch(decodeURIComponent(pl.getAttribute('href').split('/')[3]||''))}
});
