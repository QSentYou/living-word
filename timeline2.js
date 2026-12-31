/* Timeline redesign (focus view). Uses only data/timeline-events.json, data/chrono.json and existing art. */
import {loadRoles,roleOfPerson,roleBadge,roleText} from './familytree.js?v=0.1.125-47116ce4';
let C=null,D=null,EV=[],ERAS=[],THB={},PLACES={},TREE={};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const j=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()});
const yr=y=>y>0?y+' BC':(1-y)+' AD';
const X0=4030,X1=-110;
const ERA_SHORT={primeval:'Creation','patriarchs':'Patriarchs','egypt-exodus':'Exodus',judges:'Judges','united-kingdom':'Kingdom','divided-kingdom':'Divided Kingdom',exile:'Exile','return':'Return',intertestamental:'Intertestamental','life-of-christ':'Christ','early-church':'Early Church'};
async function load(){if(D)return;
 const [d,x,th,pl]=await Promise.all([j('data/chrono.json'),j('data/timeline-events.json').catch(()=>null),j('data/ui/thumbs.json').catch(()=>[]),j('data/places.json').catch(()=>null),loadRoles()]);
 D=d;(th||[]).forEach(t=>{if(t.timelineEvent)THB[t.timelineEvent]=t.id});
 ERAS=(D.eras||[]).slice().sort((a,b)=>(a.order||0)-(b.order||0));
 const P=(pl&&(pl.places||pl))||[];P.forEach(p=>PLACES[p.id]=p);
 D.tree.nodes.forEach(n=>{if(n.p&&!TREE[n.p])TREE[n.p]=n.id});
 if(x&&x.events)EV=x.events.slice().sort((a,b)=>a.seq-b.seq);
 else EV=D.events.map((e,i)=>({...e,id:'ev'+i,seq:i+1,era:null}));
 EV.forEach((e,i)=>{e._i=i;if(!e.era){const er=ERAS.find(r=>e.y!=null&&((r.from>=r.to)?(e.y<=r.from&&e.y>r.to):(e.y>=r.from&&e.y<r.to)));e.era=er?er.id:null}});
}
const eraName=id=>{const e=ERAS.find(r=>r.id===id);return e?e.name:''};
const eraShort=id=>ERA_SHORT[id]||eraName(id);
const thumb=e=>THB[e.name]?'art/events/'+THB[e.name]+'-640x360.jpg'+(THB[e.name]==='flood'?'?v=452514d3':''):(e.scene&&C.thumb?C.thumb(e.scene):null);
const refHref=r=>{const m=String(r).match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);return m?'#/read/'+m[1]+'/'+m[2]+(m[3]?'/'+m[3]:''):null};
const refTxt=r=>String(r).replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.?/,'$1 $2:').replace(/:$/,'');
function dateTxt(e){if(e.y==null)return 'Date not given · placed by era';const l=E(e.label||yr(e.y));return l+(/\babout\b/i.test(e.label||'')?'':' approx.')+(e.dateBasis==='traditional'||e.traditional?' · traditional (Ussher)':'')}
const personName=id=>{const p=((C.people&&C.people())||[]).find(q=>q.id===id);if(p)return p.name;const c=D.people.find(q=>q.p===id);return c?c.name:id};
const personHref=id=>TREE[id]?'#/tree/'+encodeURIComponent(TREE[id]):'#/person/'+encodeURIComponent(id);
const placeName=id=>PLACES[id]?PLACES[id].name:id;

const S={i:0,lanes:false,laneSet:{kings:true,prophets:true,events:true,others:true}};
function hashIdx(){const p=(location.hash||'').split('/');if(!p[2])return null;const id=decodeURIComponent(p[2]);let i=EV.findIndex(e=>e.id===id);if(i<0&&/^\d+$/.test(id))i=+id;return i>=0&&i<EV.length?i:null}
function trackTimeline(e){if(e&&e.era)window.lw?.ach?.emit('timeline:event-opened',{id:e.id,era:e.era})}
function go(i){if(i<0||i>=EV.length)return;trackTimeline(EV[i]);if(i===S.i)return;timelineTracked=EV[i].id;location.hash='#/timeline/'+encodeURIComponent(EV[i].id)}
let timelineTracked=null;

function evRoles(e){const out=[];(e.people||[]).forEach(p=>{const r=roleOfPerson(p);if(r&&!out.includes(r))out.push(r)});return out}
function cardHTML(e,kind){const th=thumb(e);const roles=evRoles(e);
 if(kind!=='main')return '<button type="button" class="tl2side '+kind+'" data-tlgo="'+e._i+'" aria-label="'+(kind==='prev'?'Previous: ':'Next: ')+E(e.name)+'">'+(th?'<img src="'+E(th)+'" alt="" loading="lazy">':'<i class="tl2noart"></i>')+'<b>'+E(e.name)+'</b><small>'+(e.y==null?'Date not given':E(e.label))+'</small></button>';
 return '<article class="tl2card" data-tlpeek="'+e._i+'" aria-label="'+E(e.name)+'">'
 +(th?'<div class="tl2art"><img src="'+E(th)+'" alt="" draggable="false">'+(e.scene?'<a class="tl2play" href="#/scene/'+E(e.scene)+'" aria-label="Watch the scene">▶ Watch scene</a>':'')+'</div>':'')
 +'<div class="tl2body"><p class="eyebrow">'+E(eraName(e.era))+' · '+(e._i+1)+' of '+EV.length+'</p>'
 +'<h2 class="display sm">'+E(e.name)+(roles.length?' <span class="tl2roles">'+roles.map(r=>roleBadge(r,'tl2rb')).join('')+'</span>':'')+'</h2>'
 +'<p class="tl2date">'+dateTxt(e)+'</p>'
 +(e.approximate?'<p class="small">Scholarly date: '+E(e.approximate.label)+'</p>':'')
 +(e.disputed?'<p class="small"><span class="chip disp">Disputed</span> '+E(e.disputeNote||'')+'</p>':'')
 +(e.refs&&e.refs.length?'<p class="tl2ref"><a href="'+refHref(e.refs[0])+'">'+E(refTxt(e.refs[0]))+'</a>'+(e.refs.length>1?' <a href="'+refHref(e.refs[1])+'">'+E(refTxt(e.refs[1]))+'</a>':'')+'</p>':'')
 +'<div class="tl2acts">'+(e.refs&&e.refs.length?'<a class="ftbtn" href="'+refHref(e.refs[0])+'">Open in Reader</a>':'')+(e.place&&PLACES[e.place]?'<a class="ftbtn" href="#/map/'+E(e.place)+'">'+E(placeName(e.place))+' on the map</a>':'')+'</div>'
 +'</div></article>'}
function focusHTML(){const i=S.i;return '<div class="tl2focus">'
 +(i>0?cardHTML(EV[i-1],'prev'):'<span class="tl2side empty"></span>')
 +cardHTML(EV[i],'main')
 +(i<EV.length-1?cardHTML(EV[i+1],'next'):'<span class="tl2side empty"></span>')+'</div>'
 +'<div class="tl2nav"><button type="button" class="ftbtn" data-tlgo="'+(i-1)+'"'+(i===0?' disabled':'')+' aria-label="Previous event">‹ Previous</button><button type="button" class="ftbtn" data-tlgo="'+(i+1)+'"'+(i===EV.length-1?' disabled':'')+' aria-label="Next event">Next ›</button></div>'}
function crumbsHTML(){const e=EV[S.i];const er=ERAS.find(r=>r.id===e.era);const first=EV.findIndex(x=>x.era===e.era);
 return '<button type="button" class="ftcr" data-tlgo="0">Timeline</button><span class="ftsep" aria-hidden="true">›</span>'
 +(er?'<button type="button" class="ftcr" data-tlgo="'+first+'">'+E(eraShort(er.id))+'</button><span class="ftsep" aria-hidden="true">›</span>':'')
 +'<button type="button" class="ftcr on" aria-current="location">'+E(e.name)+'</button>'}
function scrubHTML(){const cur=EV[S.i].era;return '<div class="tl2rail" role="slider" tabindex="0" aria-label="Era rail: drag to jump to an era" aria-valuemin="1" aria-valuemax="'+ERAS.length+'" aria-valuenow="'+(ERAS.findIndex(r=>r.id===cur)+1)+'" aria-valuetext="'+E(eraShort(cur))+'"><i class="tl2line"></i>'
 +ERAS.map((r,k)=>'<button type="button" class="tl2mk'+(r.id===cur?' on':'')+'" data-tlera="'+E(r.id)+'" aria-label="'+E(eraShort(r.id))+'"><i></i><span>'+E(eraShort(r.id))+'</span></button>').join('')+'</div>'}
const X=y=>(X0-y)/(X0-X1);
function evPos(e){if(e.y!=null)return X(e.y);const er=ERAS.find(r=>r.id===e.era);if(!er)return null;const und=EV.filter(x=>x.era===e.era&&x.y==null);const k=und.indexOf(e);return X(er.from)+(X(er.to)-X(er.from))*(k+1)/(und.length+1)}
function miniHTML(){let s='<div class="tl2mini" aria-label="Mini map of the whole timeline">';
 ERAS.forEach((r,k)=>{const a=X(r.from)*100,b=X(r.to)*100;s+='<i class="tl2me'+(k%2?' alt':'')+'" style="left:'+a+'%;width:'+Math.max(0,b-a)+'%"></i>'});
 EV.forEach(e=>{const p=evPos(e);if(p==null)return;s+='<i class="tl2md'+(e._i===S.i?' on':'')+(e.y==null?' nd':'')+'" style="left:'+(p*100)+'%"></i>'});
 return s+'</div>'}

/* lanes: who was alive when (chrono.json people), plus events */
const LANE_GROUPS={kings:['uk','judah','israel'],prophets:['proph']};
function lanesHTML(){const W=100;let rows='';const groups=[['kings','Kings (Judah and Israel)'],['prophets','Prophets'],['events','Events']];
 const other=D.lanes.map(l=>l[0]).filter(l=>!LANE_GROUPS.kings.includes(l)&&!LANE_GROUPS.prophets.includes(l));
 groups.push(['others','Others']);LANE_GROUPS.others=other;
 groups.forEach(([g,label])=>{if(!S.laneSet[g]&&g!=='others')return;if(g==='others'&&!S.laneSet.others)return;
  rows+='<div class="tl2lg"><span class="tl2lgn">'+label+'</span>';
  if(g==='events'){rows+='<div class="tl2lr">'+EV.map(e=>{const p=evPos(e);return p==null?'':'<button type="button" class="tl2ev'+(e._i===S.i?' on':'')+'" data-tlgo="'+e._i+'" style="left:'+(p*100)+'%" aria-label="'+E(e.name)+'" title="'+E(e.name)+'"></button>'}).join('')+'</div>'}
  else{const ps=D.people.filter(p=>LANE_GROUPS[g].includes(p.lane));const ends=[];const placed=ps.slice().sort((a,b)=>b.b-a.b).map(p=>{const end=p.d==null?p.b:p.d;let r=ends.findIndex(v=>v>=p.b+15);if(r<0){r=ends.length;ends.push(1e9)}ends[r]=end;return {...p,row:r}});
   const n=Math.max(1,ends.length);rows+='<div class="tl2lr" style="height:'+(n*56+4)+'px">'+placed.map(p=>{const a=X(p.b)*100;const b=p.d==null?a:X(p.d)*100;const r=roleOfPerson(p.p);const href=(p.p&&TREE[p.p])?'#/tree/'+encodeURIComponent(TREE[p.p]):null;
    const inner='<span>'+E(p.name)+'</span>'+(r?roleBadge(r,'tl2lb'):'');const st='left:'+a+'%;width:'+Math.max(0.6,b-a)+'%;top:'+(p.row*56+16)+'px';
    return href?'<a class="tl2bar'+(p.d==null?' open':'')+'" href="'+href+'" style="'+st+'" aria-label="'+E(p.name)+(r?', '+roleText(r):'')+'">'+inner+'</a>':'<span class="tl2bar" style="'+st+'">'+inner+'</span>'}).join('')+'</div>'}
  rows+='</div>'});
 return '<div class="tl2lanes"><div class="tl2ltools" role="group" aria-label="Lanes">'+[['kings','Kings'],['prophets','Prophets'],['events','Events'],['others','Others']].map(([g,l])=>'<button type="button" class="ftbtn tl2lt" data-tllane="'+g+'" aria-pressed="'+!!S.laneSet[g]+'">'+l+'</button>').join('')+'</div><div class="tl2lscroll"><div class="tl2lin">'+rows+'<i class="tl2cur" style="left:'+((evPos(EV[S.i])??0)*100)+'%"></i></div></div><p class="fthint">Bars show lifespans and reigns from the timeline data, approx. Tap a person to open them in the Family Tree.</p></div>'}

/* peek */
let peekOpen=false,lpFired=false;
function peek(i){const e=EV[i];if(!e)return;const ppl=(e.people||[]);const places=[...new Set([e.place,...(((e.links||{}).places)||[])].filter(Boolean))];
 const el=document.createElement('div');el.className='ftpeek tl2peek';el.setAttribute('role','dialog');el.setAttribute('aria-label',e.name);
 el.innerHTML='<button type="button" class="ftx" data-tlx aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
 +'<p class="eyebrow">'+E(eraName(e.era))+'</p><b class="tl2pn">'+E(e.name)+'</b><p class="tl2date">'+dateTxt(e)+'</p>'
 +(ppl.length?'<p class="tl2ph">People</p><div class="tl2chips">'+ppl.map(id=>{const r=roleOfPerson(id);return '<a class="tl2chip" href="'+personHref(id)+'">'+E(personName(id))+(r?roleBadge(r,'tl2cb'):'')+'</a>'}).join('')+'</div>':'')
 +(places.length?'<p class="tl2ph">Places</p><div class="tl2chips">'+places.map(id=>'<a class="tl2chip" href="#/map/'+E(id)+'">'+E(placeName(id))+'</a>').join('')+'</div>':'')
 +'<div class="ftpkb">'+(e.refs&&e.refs.length?'<a class="ftbtn gold" href="'+refHref(e.refs[0])+'">Open in Reader</a>':'')+(e.scene?'<a class="ftbtn" href="#/scene/'+E(e.scene)+'">Watch scene</a>':'')+(i!==S.i?'<button type="button" class="ftbtn" data-tlgo="'+i+'">Show here</button>':'')+'</div>';
 closePeek();document.body.appendChild(el);peekOpen=true;history.pushState({lw:'app',panel:1,tlpeek:1},'');requestAnimationFrame(()=>el.classList.add('in'))}
function closePeek(){const el=document.querySelector('.tl2peek');if(el)el.remove();peekOpen=false}
addEventListener('popstate',()=>{if(peekOpen)closePeek()});

function scrollLanes(){const s=document.querySelector('.tl2page .tl2lscroll'),c=document.querySelector('.tl2page .tl2cur');if(s&&c)s.scrollLeft=c.offsetLeft-s.clientWidth/2;document.querySelectorAll('.tl2page .tl2bar').forEach(b=>{const t=b.querySelector('span');b.classList.toggle('narrow',!!t&&t.scrollWidth>b.clientWidth-6)})}
function page(){return C.view.querySelector('.tl2page')}
function renderAll(dir){const pg=page();if(!pg)return;
 pg.querySelector('.ftcrumbs').innerHTML=crumbsHTML();const cr=pg.querySelector('.ftcrumbs');const on=cr.querySelector('.on');if(on)cr.scrollLeft=on.offsetLeft-cr.clientWidth/2+on.offsetWidth/2;
 pg.querySelector('.tl2rail').outerHTML=scrubHTML();
 const fw=pg.querySelector('.tl2fw');fw.innerHTML=focusHTML();
 if(dir&&!RM.matches)fw.querySelector('.tl2card').animate([{transform:'translateX('+(dir*40)+'px)',opacity:.3},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});
 pg.querySelector('.tl2mini').outerHTML=miniHTML();
 const lw=pg.querySelector('.tl2lanes');if(lw)lw.outerHTML=lanesHTML();
}
export async function timelineRoute2(ctx){C=ctx;await load();
 const h=hashIdx();const prev=S.i;S.i=h==null?0:h;const dir=S.i>prev?1:S.i<prev?-1:0;
 C.view.innerHTML='<section class="page ftpage tl2page">'+C.top()+'<div class="fthead"><p class="eyebrow">History</p><h1 class="display sm">Living Timeline</h1><button type="button" class="ftbtn tl2tg" data-tltoggle aria-pressed="'+S.lanes+'">'+(S.lanes?'Focus':'Lanes')+'</button></div>'
 +'<nav class="ftcrumbs" aria-label="Timeline trail"></nav>'
 +scrubHTML()
 +'<div class="tl2fw"'+(S.lanes?' hidden':'')+'></div>'
 +(S.lanes?lanesHTML():'')
 +miniHTML()
 +'<p class="chlink"><a href="#/tree">Open the Family Tree</a></p></section>';
 renderAll(dir);scrollLanes();scrollTo(0,0);
 if(h!=null&&EV[S.i]){if(timelineTracked!==EV[S.i].id)trackTimeline(EV[S.i]);}
 timelineTracked=null;}

/* interactions */
let LP=null;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('.tl2page .tl2card');if(!c||e.target.closest('a,button'))return;lpFired=false;LP={t:setTimeout(()=>{lpFired=true;peek(+c.dataset.tlpeek)},480),x:e.clientX,y:e.clientY}});
document.addEventListener('pointermove',e=>{if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>10){clearTimeout(LP.t);LP=null}});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{if(LP){clearTimeout(LP.t);LP=null}}));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.tl2page .tl2card'))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('.tl2fw'))e.preventDefault()});
let SW=null,swiped=false;
document.addEventListener('pointerdown',e=>{const f=e.target.closest('.tl2fw');if(f){SW={x:e.clientX,y:e.clientY};SW.f=f;SW.id=e.pointerId}});
document.addEventListener('pointermove',e=>{if(SW&&SW.f&&!SW.cap&&Math.hypot(e.clientX-SW.x,e.clientY-SW.y)>8){SW.cap=true;try{SW.f.setPointerCapture(SW.id)}catch(z){}}});
document.addEventListener('pointerup',e=>{if(!SW)return;const dx=e.clientX-SW.x,dy=e.clientY-SW.y;SW=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5&&!lpFired){swiped=true;setTimeout(()=>{swiped=false},400);go(S.i+(dx<0?1:-1))}});
let RAIL=null;
function railPick(rail,x){const ms=[...rail.querySelectorAll('.tl2mk')];let best=null,bd=1e9;ms.forEach(m=>{const r=m.getBoundingClientRect();const d=Math.abs(r.left+r.width/2-x);if(d<bd){bd=d;best=m}});if(best){const i=EV.findIndex(e=>e.era===best.dataset.tlera);if(i>=0){if(i===S.i)return;go(i)}}}
document.addEventListener('pointerdown',e=>{const rail=e.target.closest('.tl2rail');if(!rail)return;RAIL=rail;railPick(rail,e.clientX)});
document.addEventListener('pointermove',e=>{if(RAIL)railPick(RAIL,e.clientX)});
document.addEventListener('pointerup',()=>{RAIL=null});
document.addEventListener('click',e=>{
 const x=e.target.closest('[data-tlx]');if(x){history.back();return}
 const pg=e.target.closest('.tl2page');
 if(!pg){const g=e.target.closest('.tl2peek [data-tlgo]');if(g){closePeek();history.back();setTimeout(()=>go(+g.dataset.tlgo),0)}return}
 if(swiped){swiped=false;e.preventDefault();e.stopPropagation();return} if(lpFired&&e.target.closest('.tl2card')){lpFired=false;e.preventDefault();return}
 const g=e.target.closest('[data-tlgo]');if(g){if(g.disabled)return;go(+g.dataset.tlgo);return}
 const m=e.target.closest('[data-tlera]');if(m){const i=EV.findIndex(ev=>ev.era===m.dataset.tlera);if(i>=0)go(i);return}
 const t=e.target.closest('[data-tltoggle]');if(t){S.lanes=!S.lanes;t.setAttribute('aria-pressed',String(S.lanes));t.textContent=S.lanes?'Focus':'Lanes';const fw=pg.querySelector('.tl2fw');fw.hidden=S.lanes;const lw=pg.querySelector('.tl2lanes');if(S.lanes&&!lw)pg.querySelector('.tl2mini').insertAdjacentHTML('beforebegin',lanesHTML());if(!S.lanes&&lw)lw.remove();scrollLanes();return}
 const l=e.target.closest('[data-tllane]');if(l){const k=l.dataset.tllane;S.laneSet[k]=!S.laneSet[k];pg.querySelector('.tl2lanes').outerHTML=lanesHTML();scrollLanes();return}
 const mm=e.target.closest('.tl2mini');if(mm){const r=mm.getBoundingClientRect();const f=(e.clientX-r.left)/r.width;let best=null,bd=1e9;EV.forEach(ev=>{const p=evPos(ev);if(p==null)return;const d=Math.abs(p-f);if(d<bd){bd=d;best=ev._i}});if(best!=null)go(best);return}

});
document.addEventListener('keydown',e=>{if(!page())return;if(e.key==='Escape'&&peekOpen){history.back();return}if(e.target.closest&&e.target.closest('input,textarea'))return;if(e.key==='ArrowRight')go(S.i+1);if(e.key==='ArrowLeft')go(S.i-1)});
