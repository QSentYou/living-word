/* Timeline redesign (focus view). Uses only data/timeline-events.json, data/chrono.json, existing cited data and existing art. */
import {loadRoles,roleOfPerson,roleBadge,roleText} from './familytree.js?v=0.1.139-77d32295';
let C=null,D=null,EV=[],ERAS=[],THB={},PLACES={},TREE={},CAT={},PE={},BATTLES=[],NOTES=[],OUTLINES={},BOOKS={},KJV={};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const j=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()});
const opt=(u,d)=>j(u).catch(()=>d);
const yr=y=>y>0?y+' BC':(1-y)+' AD';
const X0=4030,X1=-110;
const ERA_SHORT={primeval:'Creation','patriarchs':'Patriarchs','egypt-exodus':'Exodus',judges:'Judges','united-kingdom':'Kingdom','divided-kingdom':'Divided Kingdom',exile:'Exile','return':'Return',intertestamental:'Intertestamental','life-of-christ':'Christ','early-church':'Early Church'};
const ERA_TINT={primeval:'#6b552b',patriarchs:'#3f604b','egypt-exodus':'#78502f',judges:'#655d4b','united-kingdom':'#765d2c','divided-kingdom':'#70613d',exile:'#3c5270',return:'#376466',intertestamental:'#53516c','life-of-christ':'#7b6034','early-church':'#45604a'};
const BANNED=/\b(characters?|pastor|preach\w*|present)\b/i;
function parseRef(r){const m=String(r||'').match(/^([1-3]?[A-Za-z]+)[.\/](\d+)(?:[.\/:](\d+))?(?:[-–](\d+))?/);if(!m)return null;const v=+(m[3]||1);return{b:m[1],c:+m[2],v,w:+(m[4]||m[3]||200)}}
function overlap(a,b){const p=parseRef(a),q=parseRef(b);return !!(p&&q&&p.b===q.b&&p.c===q.c&&p.v<=q.w&&p.w>=q.v)}
const matches=(e,r)=>(e.refs||[]).some(x=>overlap(x,r));

async function load(){if(D)return;
 const [d,x,th,pl,bt,ft,bi,bk,cat,pt,pa]=await Promise.all([j('data/chrono.json'),opt('data/timeline-events.json',null),opt('data/ui/thumbs.json',[]),opt('data/places.json',null),opt('data/battles/battles.json',null),opt('data/threads/follow-the-thread.json',null),opt('data/theology/book-intros-rich.json',null),opt('data/books.json',null),loadRoles(),opt('data/prophecy/prophecy-threads.json',null),opt('data/people-places/places-additions.json',null)]);
 CAT=cat||{};THB={};(th||[]).forEach(t=>{if(t.timelineEvent)THB[t.timelineEvent]=t.id});
 ERAS=(d.eras||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
 const P=(pl&&(pl.places||pl))||[];P.forEach(p=>PLACES[p.id]=p);
 ((pa&&pa.places)||[]).forEach(p=>{if(!PLACES[p.id])PLACES[p.id]={...p,lat:p.coordinates?p.coordinates.lat:null,lon:p.coordinates?p.coordinates.lon:null,events:p.events||[],extra:1}});
 d.tree.nodes.forEach(n=>{if(n.p&&!TREE[n.p])TREE[n.p]=n.id});
 BATTLES=(bt&&bt.battles)||[];
 ((ft&&ft.chains)||[]).forEach(c=>(c.stops||[]).forEach((s,k)=>{if(s.note&&s.ref&&!s.disputed)NOTES.push({text:s.note,ref:s.ref,source:'data/threads/follow-the-thread.json#chains/'+c.id+'/stops/'+k,kind:'thread'})}));
 ((pt&&pt.threads)||[]).forEach(t=>{if(t.summary&&!t.disputed)NOTES.push({text:t.summary,refs:[...(t.prophecy||[]),...(t.fulfillment||[])],source:'data/prophecy/prophecy-threads.json#'+t.id,kind:'prophecy'})});
 ((bi&&bi.books)||[]).forEach(b=>OUTLINES[b.book_id]=b.structure_outline||[]);
 ((bk&&bk.books)||[]).forEach(b=>BOOKS[b.id]=b.name);
 if(x&&x.events)EV=x.events.slice().sort((a,b)=>a.seq-b.seq);
 else EV=d.events.map((e,i)=>({...e,id:'ev'+i,seq:i+1,era:null}));
 EV.forEach((e,i)=>{e._i=i;if(!e.era){const er=ERAS.find(r=>e.y!=null&&((r.from>=r.to)?(e.y<=r.from&&e.y>r.to):(e.y>=r.from&&e.y<r.to)));e.era=er?er.id:null}});
 const ids=[...new Set(EV.flatMap(e=>e.people||[]))];
 const available=(C.people&&C.people())||[];
 await Promise.all(ids.map(async id=>{
  let p=available.find(q=>q.id===id);
  if(!p){const c=CAT[id];if(!c)return;const L=String(c.name||'A')[0].toUpperCase();
   if(/[A-Z]/.test(L)){const all=await opt('data/people/more/'+L+'.json',{});p=all[id]} }
  if(p)PE[id]=p;
 }));
 await Promise.all([...new Set(EV.filter(e=>e.scene&&!(C.thumb&&C.thumb(e.scene))).map(e=>e.scene))].map(async id=>{
  const s=await opt('data/scenes/'+encodeURIComponent(id)+'.json',null);const shot=s&&(s.shots||[]).find(q=>q.art);
  if(shot)SCENE_ART[id]=shot.art;
 }));
 D=d;
}
const SCENE_ART={};
const FLAGGED=new Set();
let loading=null;

const eraName=id=>{const e=ERAS.find(r=>r.id===id);return e?e.name:''};
const eraShort=id=>ERA_SHORT[id]||eraName(id);
const tint=e=>ERA_TINT[e.era]||'#5c4b30';
function artChoices(e){const out=[];
 if('thumb_type' in e){
  if(e.thumb_type==='scene'&&e.thumbImage){
   const src=e.thumbImage;
   out.push({source:'scene',id:src.split('?')[0],src});
  }else if(e.thumb_type==='portrait'&&(e.thumbImage||e.thumb)){
   const src=e.thumbImage||e.thumb;out.push({source:'portrait',id:src,src});
  }
  out.push({source:'glyph',id:e.era||'timeline',src:null});return out;
 }
 if(e.scene){const th=THB[e.name];const src=th?'art/events/'+th+'-640x360.jpg'+(th==='flood'?'?v=452514d3':''):((C.thumb&&C.thumb(e.scene))||SCENE_ART[e.scene]);
  if(src)out.push({source:'scene',id:src.split('?')[0],src});}
 const id=(e.people||[])[0];
 if(id){const p=PE[id]||{},c=CAT[id]||{};const stages=p.lifeStages||[];const tl=p.timeline||[];
  let entry=(e.refs||[]).map(r=>tl.find(t=>t.stage&&overlap(r,t.ref))).find(Boolean);
  if(!entry){const q=parseRef((e.refs||[])[0]);if(q){const same=tl.filter(t=>{const r=parseRef(t.ref);return t.stage&&r&&r.b===q.b&&(r.c<q.c||(r.c===q.c&&r.v<=q.v))});same.sort((a,b)=>{const x=parseRef(a.ref),y=parseRef(b.ref);return x.c-y.c||x.v-y.v});entry=same[same.length-1]}}
  const st=entry&&stages.find(s=>s.id===entry.stage&&s.portrait);
  const main=stages.find(s=>s.portrait&&/-main\./.test(s.portrait))||stages.find(s=>s.portrait);
  const src=(st&&st.portrait)||c.card||p.portrait||(main&&main.portrait);
  if(src)out.push({source:'portrait',id:src,src});
 }
 out.push({source:'glyph',id:e.era||'timeline',src:null});return out;
}
const GLYPH={
 primeval:'<circle cx="32" cy="29" r="11"/><path d="M32 8v6M32 44v6M11 29h6M47 29h6M17 14l4 4M43 40l4 4M47 14l-4 4M21 40l-4 4M12 56c10-5 30-5 40 0"/>',
 patriarchs:'<path d="M9 51L32 12l23 39H9zM32 12l-7 39M32 28l17 23M5 53h54"/>',
 'egypt-exodus':'<path d="M5 29c8-7 14 7 22 0s14 7 22 0 8-2 10 0M5 40c8-7 14 7 22 0s14 7 22 0 8-2 10 0M5 51c8-7 14 7 22 0s14 7 22 0 8-2 10 0M39 8l-8 43"/>',
 judges:'<path d="M32 8l20 8v17c0 12-9 19-20 24-11-5-20-12-20-24V16zM32 18v28M22 30h20"/>',
 'united-kingdom':'<path d="M10 44L7 20l15 12 10-19 10 19 15-12-3 24zM11 52h42"/>',
 'divided-kingdom':'<path d="M10 55V23h8v-9h8v9h12v-9h8v9h8v32zM26 55V40a6 6 0 0112 0v15"/>',
 exile:'<path d="M20 9v46M44 9v46M20 16h24M20 48h24M12 55h40M12 9h40"/>',
 return:'<path d="M8 25L32 10l24 15zM13 29h38M17 29v19M27 29v19M37 29v19M47 29v19M10 51h44"/>',
 intertestamental:'<path d="M32 8c-8 12-11 15-11 21a11 11 0 0022 0c0-6-3-9-11-21zM15 43h34l-4 12H19z"/>',
 'life-of-christ':'<path d="M32 8v48M17 23h30"/><circle cx="32" cy="23" r="19"/>',
 'early-church':'<path d="M32 9c12 11 16 17 16 25a16 16 0 01-32 0c0-8 4-14 16-25zM17 53h30M23 47l-6 6M41 47l6 6"/>'
};
const glyph=e=>'<span class="tl2glyph" aria-hidden="true"><svg viewBox="0 0 64 64">'+ (GLYPH[e.era]||GLYPH.patriarchs)+'</svg></span>';
function artHTML(e){const a=artChoices(e);if(!a[0].src)return glyph(e);return '<img class="tl2img-'+a[0].source+'" data-tlart="'+e._i+'" data-tlchoice="0" src="'+E(a[0].src)+'" alt="" draggable="false" decoding="async">'+glyph(e)}
document.addEventListener('error',ev=>{const im=ev.target;if(!(im instanceof HTMLImageElement)||!im.hasAttribute('data-tlart'))return;const e=EV[+im.dataset.tlart];if(!e)return;const a=artChoices(e);const k=+im.dataset.tlchoice+1;if(a[k]&&a[k].src){im.className='tl2img-'+a[k].source;im.dataset.tlchoice=String(k);im.src=a[k].src}else im.remove()},true);

function summaryOf(e){if(e._sum!==undefined)return e._sum;const out=[];
 if(!FLAGGED.has(e.id)&&typeof e.summary==='string'&&e.summary.trim()){
  e._sum={text:e.summary.trim(),ref:e.summaryRef||(e.refs||[])[0],source:'data/timeline-events.json#'+e.id+'.summary'};return e._sum;
 }
 if(FLAGGED.has(e.id)){e._sum=null;return null;}
 const add=(text,ref,source,priority)=>{if(typeof text!=='string'||!text.trim()||!ref||!refHref(ref))return;if(BANNED.test(text)||/(?:…|\.\.\.)\s*$/.test(text))return;out.push({text:text.trim(),ref:String(ref).replace(/\//g,'.').replace(/:/g,'.'),source,priority,order:out.length})};
 if(typeof e.summary==='string')add(e.summary,e.summaryRef||(e.refs||[])[0],'data/timeline-events.json#'+e.id+'.summary',0);
 const links=e.links||{};
 (links.battles||[]).forEach(id=>{const b=BATTLES.find(q=>q.id===id);if(b)add(b.summary,(b.refs||[]).find(r=>matches(e,r))||(b.refs||[])[0],'data/battles/battles.json#'+id,1)});
 NOTES.forEach(n=>{if(n.kind==='thread'&&matches(e,n.ref))add(n.text,n.ref,n.source,2);else if(n.kind==='prophecy'&&(links.prophecyThreads||[]).includes(n.source.split('#')[1])){const r=n.refs.find(r=>matches(e,r));if(r)add(n.text,r,n.source,3)}});
 const places=[...new Set([e.place,...(links.places||[])].filter(Boolean))];
 (e.people||[]).forEach((id,pi)=>{const p=PE[id];((p&&p.timeline)||[]).forEach((t,k)=>{if(matches(e,t.ref))add(t.label,t.ref,'data/people/'+id+'.json#timeline/'+k,pi===0?2.5:5)})});
 places.forEach(id=>((PLACES[id]&&PLACES[id].events)||[]).forEach((t,k)=>{if(matches(e,t.r))add(t.t,t.r,'data/places.json#'+id+'/events/'+k,3)}));
 const q=parseRef((e.refs||[])[0]);
 if(q)(OUTLINES[q.b]||[]).forEach((o,k)=>{if(o.chapter_start===q.c&&o.chapter_end===q.c)add(o.summary,q.b+'.'+q.c,'data/theology/book-intros-rich.json#'+q.b+'/structure_outline/'+k,8)});
 const words=new Set(String(e.name).toLowerCase().match(/[a-z]{4,}/g)||[]);
 ['with','from','into','that','this'].forEach(w=>words.delete(w));
 out.forEach(o=>{const tw=new Set(o.text.toLowerCase().match(/[a-z]{4,}/g)||[]);let common=0;words.forEach(w=>{if(tw.has(w))common++});o.score=o.priority-Math.min(common,2)*(.4)+(o.text.length>150?.7:0)+((e.refs||[])[0]&&overlap(e.refs[0],o.ref)?0:.5)});
 out.sort((a,b)=>a.score-b.score||a.order-b.order);
 e._sum=out[0]?{text:out[0].text,ref:out[0].ref,source:out[0].source}:null;return e._sum;
}

const refHref=r=>{const m=String(r||'').match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);return m?'#/read/'+m[1]+'/'+m[2]+(m[3]?'/'+m[3]:''):null};
const refTxt=r=>String(r).replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.?/,(_,b,c)=>(BOOKS[b]||b)+' '+c+':').replace(/:$/,'').replace('-','–');
function dateTxt(e){if(e.y==null)return 'Date not given · placed by era';const l=E(e.label||yr(e.y));return l+(/\babout\b/i.test(e.label||'')?'':' approx.')+(e.dateBasis==='traditional'||e.traditional?' · traditional (Ussher)':'')}
const personName=id=>{const p=PE[id]||((C.people&&C.people())||[]).find(q=>q.id===id)||CAT[id];if(p)return p.name;const c=D.people.find(q=>q.p===id);return c?c.name:id};
const profileHref=id=>{const p=((C.people&&C.people())||[]).find(q=>q.id===id);return p?'#/person/'+encodeURIComponent(id):null};
const placeName=id=>PLACES[id]?PLACES[id].name:id;
const eventPlaces=e=>[...new Set([e.place,...(((e.links||{}).places)||[])].filter(id=>id&&PLACES[id]&&(PLACES[id].extra||(Number.isFinite(PLACES[id].lat)&&Number.isFinite(PLACES[id].lon)))))];
const readLink=(r,cls='')=>'<a class="'+cls+'" data-dkd="1" href="'+E(refHref(r))+'">'+E(refTxt(r))+'</a>';
const closeX='<button type="button" class="ftx tl2close" data-tlx aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
function chipsHTML(e){const ps=(e.people||[]).filter(id=>profileHref(id));const pl=eventPlaces(e);if(!ps.length&&!pl.length)return '';
 return '<div class="tl2chips">'+ps.map(id=>{const r=roleOfPerson(id);return '<a class="tl2chip" href="'+profileHref(id)+'"><span>'+E(personName(id))+'</span>'+(r?roleBadge(r,'tl2cb'):'')+'</a>'}).join('')
 +pl.map(id=>'<a class="tl2chip tl2place" href="#/map/'+encodeURIComponent(id)+'" aria-label="'+E(placeName(id))+' on the map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-7.1 7-12a7 7 0 10-14 0c0 4.9 7 12 7 12z"/><circle cx="12" cy="9" r="2.4"/></svg><span>'+E(placeName(id))+'</span></a>').join('')+'</div>'}

async function loadVerse(e){const q=parseRef((e.refs||[])[0]);if(!q)return;if(!KJV[q.b]){try{KJV[q.b]=await j('data/kjv/'+encodeURIComponent(q.b)+'.json')}catch(z){}}}
function verseOf(e){const sum=summaryOf(e);let q=parseRef((e.refs||[])[0]);
 /* Use the cited verse when it falls within the event's first passage; otherwise the passage's first verse. */
 if(sum){const s=parseRef(sum.ref);if(q&&s&&overlap(e.refs[0],sum.ref))q={...q,v:Math.max(q.v,s.v)}}
 if(!q)return null;const b=KJV[q.b];const text=b&&b.ch&&b.ch[q.c-1]&&b.ch[q.c-1][q.v-1];
 return typeof text==='string'?{ref:q.b+'.'+q.c+'.'+q.v,text}:null}

const S={i:0,lanes:false,laneSet:{kings:true,prophets:true,events:true,others:true}};
function hashIdx(){const p=(location.hash||'').split('/');if(!p[2])return null;const id=decodeURIComponent(p[2]);let i=EV.findIndex(e=>e.id===id);if(i<0&&/^\d+$/.test(id))i=+id;return i>=0&&i<EV.length?i:null}
function trackTimeline(e){if(e&&e.era)window.lw?.ach?.emit('timeline:event-opened',{id:e.id,era:e.era})}
function go(i){if(i<0||i>=EV.length)return;trackTimeline(EV[i]);if(i===S.i)return;timelineTracked=EV[i].id;location.hash='#/timeline/'+encodeURIComponent(EV[i].id)}
let timelineTracked=null;

function evRoles(e){const out=[];(e.people||[]).forEach(p=>{const r=roleOfPerson(p);if(r&&!out.includes(r))out.push(r)});return out}
function cardHTML(e,kind){
 if(kind!=='main')return '<button type="button" class="tl2side '+kind+'" data-tlgo="'+e._i+'" aria-label="'+(kind==='prev'?'Previous: ':'Next: ')+E(e.name)+'"><span class="tl2sideart" style="--era:'+tint(e)+'">'+artHTML(e)+'</span><span class="tl2sidetext"><small class="tl2dir">'+(kind==='prev'?'‹ Previous':'Next ›')+'</small><b>'+E(e.name)+'</b><small class="tl2sidedate">'+(e.y==null?'Date not given':E((e.label||yr(e.y))+(/\babout\b/i.test(e.label||'')?'':' approx.')))+'</small></span></button>';
 const roles=evRoles(e),sum=summaryOf(e),v=verseOf(e),ref=(e.refs||[])[0];
 const details=(e.approximate?'<p class="small">Scholarly date: '+E(e.approximate.label)+'</p>':'')+(e.disputed?'<p class="small">'+E(e.disputeNote||'Date disputed.')+'</p>':'');
 return '<article class="tl2card" data-tlpeek="'+e._i+'" aria-label="'+E(e.name)+'">'
 +'<header class="tl2art" style="--era:'+tint(e)+'">'+artHTML(e)
 +'<div class="tl2headtop">'+(ref?'<button type="button" class="dk-toggle tl2desk" data-desk-ref="'+E(ref)+'" data-desk-label="'+E(e.name)+'">+ Study Desk</button>':'<span></span>')+closeX+'</div>'
 +'<div class="tl2headbottom"><span>'+E(eraName(e.era))+' · '+(e._i+1)+' of '+EV.length+'</span>'+(e.scene?'<a class="tl2play" href="#/scene/'+E(e.scene)+'">▶ Watch scene</a>':'')+'</div></header>'
 +'<div class="tl2body">'
 +'<h2 class="display sm">'+E(e.name)+(roles.length?' <span class="tl2roles">'+roles.map(r=>roleBadge(r,'tl2rb')).join('')+'</span>':'')+'</h2>'
 +'<div class="tl2date-row"><p class="tl2date">'+dateTxt(e)+'</p>'+(e.tag?'<span class="tl2tag">'+E(e.tag)+'</span>':'')+'</div>'
 +(e.tag&&e.note?'<p class="tl2note">'+E(e.note)+'</p>':'')
 +(sum?'<div class="tl2sum" title="'+E(sum.text)+'"><span class="tl2sumtext">'+E(sum.text)+'</span></div>':'')
 +chipsHTML(e)
 +(v?'<blockquote class="tl2verse"><p>'+E(v.text)+'</p><footer><span>KJV'+(v&&sum&&!overlap(sum.ref,v.ref)?' · '+E(refTxt(v.ref)):'')+'</span>'+(sum?readLink(sum.ref,'tl2cite'):readLink(v.ref,'tl2cite'))+(e.refs.length>1?e.refs.slice(1).filter(refHref).map(r=>readLink(r)).join(''):'')+(details?'<details class="tl2dating"><summary>Dating details</summary>'+details+'</details>':'')+'</footer></blockquote>':(details?'<details class="tl2dating"><summary>Dating details</summary>'+details+'</details>':''))
 +(ref?'<a class="ftbtn gold tl2reader" data-dkd="1" data-desk-range="'+E(ref)+'" href="'+E(refHref(ref))+'">Open in Reader</a>':'')
 +'</div></article>'}
function focusHTML(){const i=S.i;return '<div class="tl2focus">'
 +(i>0?cardHTML(EV[i-1],'prev'):'<span class="tl2side prev empty" aria-hidden="true"></span>')
 +cardHTML(EV[i],'main')
 +(i<EV.length-1?cardHTML(EV[i+1],'next'):'<span class="tl2side next empty" aria-hidden="true"></span>')+'</div>'}
function crumbsHTML(){const e=EV[S.i];const er=ERAS.find(r=>r.id===e.era);const first=EV.findIndex(x=>x.era===e.era);
 return '<button type="button" class="ftcr" data-tlgo="0">Timeline</button><span class="ftsep" aria-hidden="true">›</span>'
 +(er&&first>=0&&eraShort(er.id)!==e.name?'<button type="button" class="ftcr" data-tlgo="'+first+'">'+E(eraShort(er.id))+'</button><span class="ftsep" aria-hidden="true">›</span>':'')
 +'<span class="ftcr on" aria-current="location">'+E(e.name)+'</span>'}
function scrubHTML(){const cur=EV[S.i].era;return '<nav class="tl2rail" aria-label="Eras">'
 +ERAS.map(r=>{const i=EV.findIndex(e=>e.era===r.id);return '<button type="button" class="tl2mk'+(r.id===cur?' on':'')+'" data-tlera="'+E(r.id)+'"'+(r.id===cur?' aria-current="true"':'')+(i<0?' disabled':'')+' title="'+E(r.name+' · approx. '+eraRange(r))+'">'+E(r.name)+'</button>'}).join('')+'</nav>'}
const X=y=>(X0-y)/(X0-X1);
function evPos(e){if(e.y!=null)return X(e.y);const er=ERAS.find(r=>r.id===e.era);if(!er)return null;const und=EV.filter(x=>x.era===e.era&&x.y==null);const k=und.indexOf(e);return X(er.from)+(X(er.to)-X(er.from))*(k+1)/(und.length+1)}
function eraRange(r){const a=yr(r.from),b=yr(r.to);if((r.from>0)===(r.to>0))return a.replace(/ (BC|AD)$/,'')+'–'+b;return a+'–'+b}
/* Equal era bands keep every era reachable on a phone; events keep their order within each era. */
function scrubPos(e){const k=ERAS.findIndex(r=>r.id===e.era);if(k<0)return (e._i+.5)/EV.length;const es=EV.filter(x=>x.era===e.era);return (k+(es.indexOf(e)+.5)/es.length)/ERAS.length}
function scrubWindow(e){const n=matchMedia('(min-width:700px)').matches?5:3;const k=Math.max(0,ERAS.findIndex(r=>r.id===e.era));const start=Math.max(0,Math.min(ERAS.length-n,k-Math.floor((n-1)/2)));return{start,n}}
let scrubWin=null;
function scrubInfo(e){if(!S.lanes&&e._i===S.i)return '<b>'+E(eraShort(e.era)||'Timeline')+'</b><span>Event '+(e._i+1)+' of '+EV.length+'</span>';return '<b>'+E(e.name)+'</b><span>'+E(datePlain(e))+'</span>'}
 function scrubInner(e){
  const w=scrubWin,es=ERAS.slice(w.start,w.start+w.n);
  const k=ERAS.findIndex(r=>r.id===e.era),items=EV.filter(x=>x.era===e.era);
  const p=(k-w.start+(items.indexOf(e)+.5)/items.length)/w.n*100;
  const year=e.y==null?'Date not given':(e.label||yr(e.y));
  const bubble=DRAG?'<span class="tl2bubble" aria-hidden="true" style="--thumb:'+p+'%;--thumb-n:'+(p/100)+'">'+E(e.name+' · '+year)+'</span>':'';
  return '<div class="tl2bands" style="grid-template-columns:repeat('+w.n+',minmax(0,1fr))">'+es.map(r=>{
   const events=EV.filter(x=>x.era===r.id);
   const ticks=events.map((x,j)=>'<b class="tl2eventtick" data-event-index="'+x._i+'" style="left:'+((j+.5)/events.length*100)+'%"></b>').join('');
   return '<span class="tl2band'+(r.id===e.era?' on':'')+'" data-band="'+E(r.id)+'"><span class="tl2bandname">'+E(w.n<5?eraShort(r.id):r.name)+'</span><i class="tl2track">'+ticks+'</i><span class="tl2tick">'+E(eraRange(r))+'<small>approx.</small></span></span>';
  }).join('')
  +'<i class="tl2marker" style="left:'+p+'%" aria-hidden="true">'+bubble+'</i></div>';
 }
function miniHTML(selected=S.i){const e=EV[selected];scrubWin=scrubWindow(e);
 return '<div class="tl2mini"><div class="tl2minihead"><div class="tl2miniinfo">'+scrubInfo(e)+'</div><span class="tl2approx">Dates: approx.</span></div>'
 +'<div class="tl2scrub" role="slider" tabindex="0" aria-label="Era scrubber" aria-valuemin="1" aria-valuemax="'+EV.length+'" aria-valuenow="'+(selected+1)+'" aria-valuetext="'+E(e.name+', '+datePlain(e))+'">'+scrubInner(e)+'</div></div>'}
function datePlain(e){return e.y==null?'Date not given':(e.label||yr(e.y))+(/\babout\b/i.test(e.label||'')?'':' approx.')}

/* lanes: who was alive when (chrono.json people), plus events */
const LANE_GROUPS={kings:['uk','judah','israel'],prophets:['proph']};
function lanesHTML(){let rows='';
 const cur=EV[S.i],er=ERAS.find(r=>r.id===cur.era);
 const events=EV.filter(e=>e.era===cur.era);
 const lo=er?Math.min(er.from,er.to):-Infinity,hi=er?Math.max(er.from,er.to):Infinity;
 const other=D.lanes.map(l=>l[0]).filter(l=>!LANE_GROUPS.kings.includes(l)&&!LANE_GROUPS.prophets.includes(l));
 LANE_GROUPS.others=other;
 const eventCard=e=>'<button type="button" class="tl2lane-card tl2lane-event'+(e._i===S.i?' on':'')+'" data-tlgo="'+e._i+'"'+(e._i===S.i?' aria-current="true"':'')+'><b>'+E(e.name)+'</b><small>'+E(datePlain(e))+'</small></button>';
 const groups=[['events','Events'],['kings','Kings (Judah and Israel)'],['prophets','Prophets'],['others','Others']];
 groups.forEach(([g,label])=>{if(!S.laneSet[g])return;
  let cards='';
  if(g==='events')cards=events.map(eventCard).join('');
  else{
   const ps=D.people.filter(p=>LANE_GROUPS[g].includes(p.lane)&&p.b>=lo&&(p.d==null?p.b:p.d)<=hi);
   cards=ps.map(p=>{const href=(p.p&&TREE[p.p])?'#/tree/'+encodeURIComponent(TREE[p.p]):(p.p&&(CAT[p.p]||PE[p.p]))?'#/person/'+encodeURIComponent(p.p):null;
    const dates=p.d==null?yr(p.b):yr(p.b)+' – '+yr(p.d);
    const inner='<b>'+E(p.name)+'</b><small>'+E(dates)+'</small>';
    return href?'<a class="tl2lane-card" href="'+href+'">'+inner+'</a>':'<div class="tl2lane-card">'+inner+'</div>';
   }).join('');
  }
  if(cards)rows+='<section class="tl2lane" data-lane="'+g+'"><h2 class="tl2lane-title">'+label+'</h2><div class="tl2lane-grid">'+cards+'</div></section>';
 });
 return '<div class="tl2lanes"><div class="tl2ltools" role="group" aria-label="Lane filters">'+[['events','Events'],['kings','Kings'],['prophets','Prophets'],['others','Others']].map(([g,l])=>'<button type="button" class="ftbtn tl2lt" data-tllane="'+g+'" aria-pressed="'+!!S.laneSet[g]+'">'+l+'</button>').join('')+'</div><div class="tl2lanecanvas"><p class="tl2lane-era">'+E(eraName(cur.era))+(er?' · '+E(eraRange(er))+' approx.':'')+'</p>'+(rows||'<p class="tl2lane-empty">No items in the selected lanes for this era.</p>')+'</div><p class="tl2lane-hint">Events, lifespans and reigns for this era, approx. Tap an event to open it, or a person to open their page.</p></div>'}


/* peek */
let peekOpen=false,lpFired=false;
function peek(i){const e=EV[i];if(!e)return;
 const el=document.createElement('div');el.className='ftpeek tl2peek';el.setAttribute('role','dialog');el.setAttribute('aria-label',e.name);
 el.innerHTML=closeX+'<p class="eyebrow">'+E(eraName(e.era))+'</p><b class="tl2pn">'+E(e.name)+'</b><p class="tl2date">'+dateTxt(e)+'</p>'
 +'<div class="tl2peeklinks">'+chipsHTML(e)+'</div>'
 +'<div class="ftpkb">'+(e.refs&&e.refs.length?'<a class="ftbtn gold" data-dkd="1" href="'+refHref(e.refs[0])+'">Open in Reader</a>':'')+(e.scene?'<a class="ftbtn" href="#/scene/'+E(e.scene)+'">Watch scene</a>':'')+(i!==S.i?'<button type="button" class="ftbtn" data-tlgo="'+i+'">Show here</button>':'')+'</div>';
 closePeek();document.body.appendChild(el);peekOpen=true;history.pushState({lw:'app',panel:1,tlpeek:1},'');requestAnimationFrame(()=>el.classList.add('in'))}
function closePeek(){const el=document.querySelector('.tl2peek');if(el)el.remove();peekOpen=false}
addEventListener('popstate',()=>{if(peekOpen)closePeek()});

function scrollLanes(){const s=document.querySelector('.tl2page .tl2lanecanvas');if(s)s.scrollLeft=0}
function page(){return C&&C.view.querySelector('.tl2page')}
function centerEra(){const rail=page()&&page().querySelector('.tl2rail');const on=rail&&rail.querySelector('.tl2mk.on');if(on){const a=rail.getBoundingClientRect(),b=on.getBoundingClientRect();rail.scrollLeft+=b.left-a.left-rail.clientWidth/2+b.width/2}}
function renderAll(dir){const pg=page();if(!pg)return;
 pg.querySelector('.ftcrumbs').innerHTML=crumbsHTML();const cr=pg.querySelector('.ftcrumbs');cr.scrollLeft=0;
 const keepFocus=!!document.activeElement&&document.activeElement.classList.contains('tl2scrub');
 pg.querySelector('.tl2rail').outerHTML=scrubHTML();centerEra();
 const fw=pg.querySelector('.tl2fw');fw.innerHTML=focusHTML();
 if(dir&&!RM.matches)fw.querySelector('.tl2card').animate([{transform:'translateX('+(dir*40)+'px)',opacity:.3},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});
 pg.querySelector('.tl2mini').outerHTML=miniHTML();
 if(keepFocus)pg.querySelector('.tl2scrub').focus({preventScroll:true});
 const lw=pg.querySelector('.tl2lanes');if(lw)lw.outerHTML=lanesHTML();
}
let routeSeq=0;
export async function timelineRoute2(ctx){C=ctx;const seq=++routeSeq;const startHash=location.hash;
 if(!D){if(!loading)loading=load().catch(err=>{loading=null;throw err});await loading}
 const h=hashIdx();const idx=h==null?0:h;await loadVerse(EV[idx]);
 if(seq!==routeSeq||location.hash!==startHash)return;
 const prev=S.i;S.i=idx;const dir=S.i>prev?1:S.i<prev?-1:0;
 C.view.innerHTML='<section class="page ftpage tl2page">'+C.top()+'<div class="fthead"><h1 class="display sm">Living Timeline</h1><button type="button" class="ftbtn tl2tg" data-tltoggle aria-pressed="'+S.lanes+'">'+(S.lanes?'Focus':'Lanes')+'</button></div>'
 +'<nav class="ftcrumbs" aria-label="Timeline trail"></nav>'
 +scrubHTML()
 +'<div class="tl2fw"'+(S.lanes?' hidden':'')+'></div>'
 +(S.lanes?lanesHTML():'')
 +miniHTML()+'<p class="chlink tl2footerlink"><a class="tl2tree" href="#/tree">Family Tree</a></p></section>';
 renderAll(dir);scrollLanes();scrollTo(0,0);
 if(h!=null&&EV[S.i]){if(timelineTracked!==EV[S.i].id)trackTimeline(EV[S.i]);}
 timelineTracked=null;}

matchMedia('(min-width:700px)').addEventListener('change',()=>{const pg=page();if(pg&&!DRAG){pg.querySelector('.tl2mini').outerHTML=miniHTML()}});

/* interactions */
let LP=null;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.tl2page .tl2card');if(!c||e.target.closest('a,button,summary,details,.tl2chips'))return;lpFired=false;LP={t:setTimeout(()=>{lpFired=true;peek(+c.dataset.tlpeek)},480),x:e.clientX,y:e.clientY}});
document.addEventListener('pointermove',e=>{if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>10){clearTimeout(LP.t);LP=null}});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{if(LP){clearTimeout(LP.t);LP=null}}));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.tl2page .tl2card'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('.tl2fw'))e.preventDefault()});
let SW=null,swiped=false;
document.addEventListener('pointerdown',e=>{const f=e.target.closest('.tl2fw');if(f&&!e.target.closest('.tl2chips,a,summary,details')){SW={x:e.clientX,y:e.clientY};SW.f=f;SW.id=e.pointerId}});
document.addEventListener('pointermove',e=>{if(SW&&SW.f&&!SW.cap&&Math.hypot(e.clientX-SW.x,e.clientY-SW.y)>8){SW.cap=true;try{SW.f.setPointerCapture(SW.id)}catch(z){}}});
document.addEventListener('pointerup',e=>{if(!SW)return;const dx=e.clientX-SW.x,dy=e.clientY-SW.y;SW=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5&&!lpFired){swiped=true;setTimeout(()=>{swiped=false},400);go(S.i+(dx<0?1:-1))}});
document.addEventListener('pointercancel',()=>{SW=null});

let DRAG=null;
function haptic(){try{if(navigator.vibrate)navigator.vibrate(8)}catch(z){}}
function updateScrub(i){const e=EV[i],mini=page()&&page().querySelector('.tl2mini');if(!e||!mini)return;
 mini.querySelector('.tl2miniinfo').innerHTML=scrubInfo(e);
 const s=mini.querySelector('.tl2scrub');s.innerHTML=scrubInner(e);
 s.setAttribute('aria-valuenow',String(i+1));s.setAttribute('aria-valuetext',e.name+', '+datePlain(e));positionBubble();}
function stopEdge(){if(DRAG&&DRAG.timer){clearInterval(DRAG.timer);DRAG.timer=null}}
function selectScrub(i){if(!DRAG||i<0||i>=EV.length)return;if(i!==DRAG.i){DRAG.i=i;updateScrub(i);haptic()}}
 function scrubPick(x){if(!DRAG)return;const el=page()&&page().querySelector('.tl2bands');if(!el)return;
  const ticks=[...el.querySelectorAll('.tl2eventtick')];
  let best=-1,dist=Infinity;
  for(const tick of ticks){
   const r=tick.getBoundingClientRect(),d=Math.abs(x-(r.left+r.width/2));
   if(d<dist){dist=d;best=+tick.dataset.eventIndex;}
  }
  if(best>=0)selectScrub(best);
 }
 function positionBubble(){
  const s=page()&&page().querySelector('.tl2scrub');if(!s)return;
  const b=s.querySelector('.tl2bubble');if(!b)return;
  b.style.removeProperty('left');
  const sr=s.getBoundingClientRect(),m=s.querySelector('.tl2marker').getBoundingClientRect(),br=b.getBoundingClientRect();
  const x=Math.max(sr.left,Math.min(sr.right-br.width,m.left+m.width/2-br.width/2));
  b.style.left=(x-m.left)+'px';
 }
function edgeScrub(x){if(!DRAG)return;const el=page()&&page().querySelector('.tl2bands');if(!el)return;const r=el.getBoundingClientRect();
 const dir=x<r.left+12?-1:x>r.right-12?1:0;
 if(!dir){stopEdge();return}
 if(DRAG.timer&&DRAG.dir===dir)return;
 stopEdge();DRAG.dir=dir;
 DRAG.timer=setInterval(()=>{if(!DRAG)return;const w=scrubWin;
  const can=dir<0?w.start>0:w.start+w.n<ERAS.length;
  if(!can){stopEdge();return}
  const boundary=dir<0?w.start:w.start+w.n-1;
  const target=dir<0?ERAS[boundary-1]:ERAS[boundary+1];
  const cur=EV[DRAG.i];
  let i=DRAG.i+dir;
  if(ERAS.findIndex(r=>r.id===cur.era)!==boundary){i=DRAG.i}
  if(i<0||i>=EV.length){stopEdge();return}
  // Move the window by one era and select the nearest event in the newly revealed era.
  scrubWin={start:w.start+dir,n:w.n};
  const es=EV.filter(e=>e.era===target.id);
  if(es.length)selectScrub((dir<0?es[es.length-1]:es[0])._i);
  else updateScrub(DRAG.i);
 },650);
}
document.addEventListener('pointerdown',e=>{const s=e.target.closest('.tl2page .tl2scrub');if(!s||e.button>0)return;e.preventDefault();s.focus({preventScroll:true});DRAG={id:e.pointerId,i:S.i,s,startX:e.clientX,thumb:(()=>{const m=e.target.closest('.tl2marker');if(!m)return false;const r=m.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;})(),moved:false};try{s.setPointerCapture(e.pointerId)}catch(z){}if(DRAG.thumb)updateScrub(S.i);else scrubPick(e.clientX)});
document.addEventListener('pointermove',e=>{if(DRAG&&e.pointerId===DRAG.id){e.preventDefault();if(DRAG.thumb&&!DRAG.moved&&Math.abs(e.clientX-DRAG.startX)<3)return;DRAG.moved=true;scrubPick(e.clientX);edgeScrub(e.clientX)}});
document.addEventListener('pointerup',e=>{if(!DRAG||e.pointerId!==DRAG.id)return;stopEdge();if(!DRAG.thumb||DRAG.moved)scrubPick(e.clientX);const i=DRAG.i;DRAG=null;updateScrub(i);go(i)});
document.addEventListener('pointercancel',e=>{if(!DRAG||e.pointerId!==DRAG.id)return;stopEdge();DRAG=null;scrubWin=scrubWindow(EV[S.i]);updateScrub(S.i)});

document.addEventListener('click',e=>{
 const x=e.target.closest('[data-tlx]');if(x){if(peekOpen||history.length>1)history.back();else location.hash='#/';return}
 const pg=e.target.closest('.tl2page');
 if(!pg){const g=e.target.closest('.tl2peek [data-tlgo]');if(g){closePeek();history.back();setTimeout(()=>go(+g.dataset.tlgo),0)}return}
 if(swiped){swiped=false;e.preventDefault();e.stopPropagation();return} if(lpFired&&e.target.closest('.tl2card')){lpFired=false;e.preventDefault();return}
 const g=e.target.closest('[data-tlgo]');if(g){if(g.disabled)return;if(g.matches('.ftcrumbs .ftcr')&&g===g.parentElement.querySelector('.ftcr')&&+g.dataset.tlgo===S.i){location.hash='#/explore';return}go(+g.dataset.tlgo);return}
 const m=e.target.closest('[data-tlera]');if(m){const i=EV.findIndex(ev=>ev.era===m.dataset.tlera);if(i>=0)go(i);return}
 const t=e.target.closest('[data-tltoggle]');if(t){S.lanes=!S.lanes;t.setAttribute('aria-pressed',String(S.lanes));t.textContent=S.lanes?'Focus':'Lanes';const fw=pg.querySelector('.tl2fw');fw.hidden=S.lanes;const lw=pg.querySelector('.tl2lanes');if(S.lanes&&!lw)pg.querySelector('.tl2mini').insertAdjacentHTML('beforebegin',lanesHTML());if(!S.lanes&&lw)lw.remove();updateScrub(S.i);scrollLanes();return}
 const l=e.target.closest('[data-tllane]');if(l){const k=l.dataset.tllane;S.laneSet[k]=!S.laneSet[k];pg.querySelector('.tl2lanes').outerHTML=lanesHTML();scrollLanes();return}
});
document.addEventListener('keydown',e=>{if(!page())return;if(e.key==='Escape'){if(peekOpen){history.back();return}}if(e.target.closest&&e.target.closest('input,textarea,select'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const i=S.i+(e.key==='ArrowRight'?1:-1);if(i>=0&&i<EV.length){if(e.target.closest&&e.target.closest('.tl2scrub')){e.preventDefault();haptic()}go(i)}}
});
