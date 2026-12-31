/* Living timeline and family tree. Dates are traditional (Ussher-style) and approximate. */
import {panZoom,tweenZ} from './panzoom.js?v=0.1.105-d60bdb13';
let C=null,D=null;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const initChrono=ctx=>{C=ctx};
let EVX=null,MED=new Set(),MEDF={},THB={};
const medSrc=p=>p&&MED.has(p)?'art/tree/'+(MEDF[p]||p)+'-128.png':null;
const evThumb=ev=>THB[ev.name]?'art/events/'+THB[ev.name]+'-640x360.jpg'+(THB[ev.name]==='flood'?'?v=452514d3':''):(ev.scene&&C.thumb?C.thumb(ev.scene):null);const load=async()=>{if(!D){const [d,x,md,th]=await Promise.all([fetch('data/chrono.json').then(r=>r.json()),fetch('data/timeline-events.json').then(r=>r.json()).catch(()=>null),fetch('data/ui/medallions.json').then(r=>r.json()).catch(()=>[]),fetch('data/ui/thumbs.json').then(r=>r.json()).catch(()=>[])]);D=d;MED=new Set();(md||[]).forEach(m=>{for(const k of [m.id,m.treeNode,m.people])if(k){MED.add(k);MEDF[k]=m.id}});THB={};(th||[]).forEach(t=>{if(t.timelineEvent)THB[t.timelineEvent]=t.id});EVX=x&&x.events?x.events.slice().sort((a,b)=>a.seq-b.seq):null}return D};
const evx=ev=>EVX&&EVX.find(x=>x.name===ev.name&&x.y===ev.y)||null;
const yr=y=>y>0?y+' BC':(1-y)+' AD';
const X0=4030,X1=-110; // BC positive
const LANE_H=34,SUB=26,TOP=64,LBL=0;
const COL={begin:'#c9a35a',patri:'#d9b56a',exod:'#cdb27a',judg:'#a9c2b0',uk:'#e0c27a',judah:'#e6cf9a',israel:'#d98a7f',proph:'#e0c58f',exile:'#bfa785',return:'#d8c49a',nt:'#f0d890'};

/* ---------- shared pan/zoom viewport ---------- */
function bindPan(vp,inner,state,onzoom){
 let pts=new Map(),last=null,pinch=null,moved=false;
 vp.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;if(pts.size===1)last={x:e.clientX,y:e.clientY,l:vp.scrollLeft,t:vp.scrollTop};if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:state.z,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}});
 vp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2&&pinch){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);onzoom(pinch.z*d/pinch.d,pinch.cx,pinch.cy);moved=true;return}
  if(last){const dx=e.clientX-last.x,dy=e.clientY-last.y;if(!moved&&Math.hypot(dx,dy)<6)return;if(!moved){moved=true;try{vp.setPointerCapture(e.pointerId)}catch(z){}}vp.scrollLeft=last.l-dx;vp.scrollTop=last.t-dy}});
 const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(pts.size===0)last=null;else{const [a]=[...pts.values()];last={x:a.x,y:a.y,l:vp.scrollLeft,t:vp.scrollTop}}};
 vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
 vp.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||state.wheelZoom){e.preventDefault();onzoom(state.z*(e.deltaY<0?1.15:1/1.15),e.clientX,e.clientY)}},{passive:false});
 vp.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
}

/* ---------- timeline ---------- */
const TL={z:1,lane:null};
let SUBS=null;
let SUBW=0;const MC=document.createElement('canvas').getContext('2d');MC.font='600 12px sans-serif';const TW=t=>MC.measureText(t).width;
function subrows(w){w=w||SUBW||2000;SUBS={};const info={},ppy=w/(X0-X1);
 D.lanes.forEach(([l])=>{const ps=D.people.filter(p=>p.lane===l).sort((a,b)=>b.b-a.b);const ends=[];
  ps.forEach(p=>{const end=p.d==null?p.b-40:p.d;const tw=TW(p.name);const bw=p.d==null?Math.max(18,w*0.012):Math.max(6,(p.b-p.d)*ppy);const lab=p.b-(bw>=tw+10?bw:bw+tw+26)/ppy;const occ=Math.min(end,lab);
   let r=ends.findIndex(e=>e>p.b+8/ppy);if(r<0){r=ends.length;ends.push(0)}ends[r]=occ;SUBS[p.id]=r});info[l]=Math.max(1,ends.length)});
 SUBS.info=info;return SUBS}
const laneTop=l=>{const S=subrows();let t=TOP;for(const [k] of D.lanes){if(k===l)break;t+=S.info[k]*SUB+8}return t};
const totalH=()=>{const S=subrows();return TOP+D.lanes.reduce((a,[k])=>a+S.info[k]*SUB+8,0)+16};
/* ---------- timeline (0.1.43 premium pass) ---------- */
const TOPX=96;
const TONE=['#d9b56a','#b98a4e','#c27a52'];
const LCOL=()=>{const o={};D.lanes.forEach(([k],i)=>o[k]=TONE[i%3]);return o};
function eras(){if(D.eras&&D.eras.length)return D.eras.slice().sort((a,b)=>(a.order||0)-(b.order||0)).map(e=>({name:e.name,from:e.from,to:e.to}));const ev=n=>{const e=D.events.find(x=>x.name===n);return e?e.y:null};const lane=(l,f)=>{const v=D.people.filter(p=>p.lane===l).map(f).filter(x=>x!=null);return v.length?v:null};
 const uk=lane('uk',p=>p.b),ret=lane('return',p=>p.d);
 const L=[['Creation',ev('Creation')],['Patriarchs',ev('Abraham called')],['Exodus',ev('The Exodus and Red Sea')],['Judges',ev('Entry into Canaan')],['Kings',uk?Math.max(...uk):null],['Exile',ev('Jerusalem falls')],['Return',ev('Return from exile')],['Intertestamental',ret?Math.min(...ret):null],['Christ',ev('Birth of Jesus')],['Church',ev('Pentecost')]].filter(x=>x[1]!=null);
 return L.map((e,i)=>({name:e[0],from:e[1],to:i+1<L.length?L[i+1][1]:X1}))}
const approx=lbl=>/^about\b/i.test(lbl)?'':' approx.';
function tlRender(){
 const vp=C.view.querySelector('.tlvp'),inner=vp.querySelector('.tlin');
 const narrow=vp.clientWidth<600;const base=(vp.clientWidth-8)/(X0-X1)*(narrow?5:1.6);
 const w=Math.max(vp.clientWidth,Math.round((X0-X1)*base*TL.z));SUBW=w;subrows(w);
 const lanes=D.lanes,COLx=LCOL();
 let t=TOPX;const tops={};lanes.forEach(([k])=>{tops[k]=t;t+=SUBS.info[k]*SUB+8});const H=t+12;
 inner.style.width=w+'px';inner.style.height=H+'px';
 const X=y=>(X0-y)/(X0-X1)*w;
 let h='<div class="tlera" style="width:'+w+'px">'+eras().map((e,i)=>{const a=X(e.from),b=X(e.to);return '<span class="'+(i%2?'alt':'')+'" style="left:'+a+'px;width:'+Math.max(1,b-a)+'px"><b>'+E(e.name)+'</b></span>'}).join('')+'</div>';
 h+='<svg class="tlgrid" width="'+w+'" height="'+H+'">';
 const step=TL.z<1.2?500:TL.z<3?250:TL.z<7?100:50;
 for(let y=4000;y>=-100;y-=step){const x=X(y);h+='<line x1="'+x+'" y1="46" x2="'+x+'" y2="'+H+'" stroke="#d9b56a1c"/><text x="'+(x+3)+'" y="44" fill="#cdbf9c" font-size="11">'+yr(y)+'</text>'}
 const used=[];
 D.events.forEach((ev,i)=>{const x=X(ev.y);h+='<line x1="'+x+'" y1="54" x2="'+x+'" y2="'+H+'" stroke="'+(ev.scene?'#f3dca6':'#d9b56a')+'" stroke-opacity="'+(ev.scene?.55:.3)+'" stroke-dasharray="3 4"/>';
  const tw=TW(ev.name)+14,show=!used.some(u=>x<u[1]&&x+tw>u[0]);if(show)used.push([x-4,x+tw]);
  h+='<g class="tlev'+(ev.scene?' sc':'')+'" data-ev="'+i+'" tabindex="0" role="button" aria-label="'+E(ev.name+', '+ev.label)+'"><circle cx="'+x+'" cy="62" r="'+(ev.scene?7:5)+'"/><circle class="hit" cx="'+x+'" cy="62" r="18" fill="transparent"/>'+(show?'<text x="'+(x+10)+'" y="66">'+E(ev.name)+'</text>':'')+'</g>'});
 h+='</svg>';
 lanes.forEach((ln,li)=>{h+='<div class="tllane'+(li%2?' alt':'')+'" style="top:'+tops[ln[0]]+'px;height:'+(SUBS.info[ln[0]]*SUB+8)+'px"><span style="--lc:'+COLx[ln[0]]+'">'+E(ln[1])+'</span></div>'});
 const outside=TL.z>=1.4;
 D.people.forEach(p=>{const top=tops[p.lane]+4+SUBS[p.id]*SUB;
  const x1=X(p.b),x2=p.d==null?x1+Math.max(18,w*0.012):X(p.d);const bw=Math.max(6,x2-x1);const tag=p.p?'a':'span';
  const fits=bw>=TW(p.name)+10;if(fits||outside)h+='<span class="tlnm'+(fits?'':' out')+'" style="left:'+(fits?x1+4:x1+bw+5)+'px;top:'+(top+3)+'px">'+E(p.name)+'</span>';
  h+='<'+tag+' aria-label="'+E(p.name)+'" class="tlbar'+(p.d==null?' open':'')+(p.p?'':' nolink')+'" '+(p.p?'href="#/person/'+p.p+'"':'')+' style="left:'+x1+'px;top:'+top+'px;width:'+bw+'px;--bc:'+COLx[p.lane]+'" title="'+E(p.name)+': '+yr(p.b)+(p.d!=null?' to '+yr(p.d):'')+'">'+(medSrc(p.p)?'<img class="tlmed" src="'+medSrc(p.p)+'" alt="" loading="lazy">':'')+'</'+tag+'>'});
 inner.innerHTML=h;vp.style.height=Math.min(Math.round(innerHeight*.62),H+4)+'px';inner.style.setProperty('--tz',Math.min(1.25,Math.max(.85,Math.sqrt(TL.z))));tlScrub()}
function tlScrub(){const vp=C.view.querySelector('.tlvp'),sc=C.view.querySelector('.tlscrub');if(!vp||!sc)return;const inn=vp.querySelector('.tlin');const win=sc.querySelector('.win');const W=inn.offsetWidth||1;win.style.left=(vp.scrollLeft/W*100)+'%';win.style.width=Math.min(100,vp.clientWidth/W*100)+'%'}
const TLO={getZ:()=>TL.z,setZ:(z,cx)=>tlZoom(z,cx)};
function tlZoom(z,cx){const vp=C.view.querySelector('.tlvp');if(!vp)return;const r=vp.getBoundingClientRect();const fx=cx==null?.5:Math.max(0,Math.min(1,(cx-r.left)/r.width));const old=vp.querySelector('.tlin').offsetWidth;const ratio=(vp.scrollLeft+fx*vp.clientWidth)/old;
 z=Math.max(.6,Math.min(24,z));if(Math.abs(z-TL.z)<.0005)return;TL.z=z;tlRender();const nw=vp.querySelector('.tlin').offsetWidth;vp.scrollLeft=ratio*nw-fx*vp.clientWidth;tlScrub()}
function tlJump(y){const vp=C.view.querySelector('.tlvp'),inn=vp.querySelector('.tlin');const x=(X0-y)/(X0-X1)*inn.offsetWidth;vp.scrollTo({left:Math.max(0,x-24),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
const CTL=(p)=>'<div class="chctl"><button data-ch="'+p+'+" aria-label="Zoom in">+</button><button data-ch="'+p+'-" aria-label="Zoom out">−</button><button data-ch="'+p+'rc" aria-label="Recenter"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>'+(p==='tr'?'<button data-ch="trfit" aria-label="Fit the whole tree"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>':'')+'</div>';
const INFO=t=>'<details class="chinfo"><summary aria-label="About this view">i</summary><p>'+t+'</p></details>';
export async function timelineRoute(){await load();const ER=eras();
 C.view.innerHTML='<section class="page chron tlpage">'+C.top()+'<p class="eyebrow">History</p><div class="chhead"><h1 class="display sm">Living Timeline</h1>'+INFO('Lifespans and reigns of key people, on traditional dates (Ussher-style). All dates are approximate. Drag to move, pinch or use + and − to zoom. Tap a bar or an event to see its details.')+'</div>'
 +'<div class="tljump" role="group" aria-label="Jump to era">'+ER.map(e=>'<button class="chip" data-ch="tlj" data-y="'+e.from+'">'+E(e.name)+'</button>').join('')+'</div>'
 +'<div class="chwrap"><div class="tlvp" tabindex="0" aria-label="Timeline"><div class="tlin"></div></div>'+CTL('tl')+'</div>'
 +'<div class="tlscrub" aria-hidden="true">'+ER.map(e=>'<i style="flex:'+Math.max(1,e.from-e.to)+'"><b>'+E(e.name)+'</b></i>').join('')+'<span class="win"></span></div>'
 +'<p class="chlink"><a href="#/tree">Open the Family Tree</a></p>'
 +'<h2 class="h2">Events on the timeline</h2><div class="tlevgrid">'+(EVX||D.events).map((ev,i)=>{const dl=EVX?ev.label||'Date not given; placed in order':ev.label;const th=evThumb(ev);return '<button class="tlevc'+(th?' th':'')+'" '+(EVX?'data-evs':'data-ev')+'="'+i+'">'+(th?'<img src="'+th+'" alt="" loading="lazy">':'')+'<span><b>'+E(ev.name)+'</b><small>'+E(dl)+(ev.disputed?'<em> disputed</em>':(!EVX&&approx(ev.label)?'<em>'+approx(ev.label)+'</em>':''))+'</small></span></button>'}).join('')+'</div></section>';
 const vp=C.view.querySelector('.tlvp');TL.z=1;tlRender();
 panZoom(vp,Object.assign({ignore:'.tlev'},TLO,{onpan:tlScrub}));vp.addEventListener('scroll',tlScrub,{passive:true});
 const sc=C.view.querySelector('.tlscrub');sc.addEventListener('pointerdown',e=>{const r=sc.getBoundingClientRect();const go=x=>{const inn=vp.querySelector('.tlin');vp.scrollLeft=(x-r.left)/r.width*inn.offsetWidth-vp.clientWidth/2};go(e.clientX);const mv=ev=>go(ev.clientX);sc.setPointerCapture(e.pointerId);sc.addEventListener('pointermove',mv);sc.addEventListener('pointerup',()=>sc.removeEventListener('pointermove',mv),{once:true})});
 vp.scrollLeft=0;scrollTo(0,0)}

export async function treeRoute(){const FT=await import('./familytree.js?v=0.1.105-d60bdb13');return FT.familyTreeRoute({view:C.view,top:C.top,people:C.people,trans:C.trans})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||!C||!C.view.contains(b))return;const a=b.dataset.ch;
 if(a==='tl+')tweenZ(TLO,TL.z*1.6);else if(a==='tl-')tweenZ(TLO,TL.z/1.6);
 else if(a==='tlrc'){TL.z=1;tlRender();C.view.querySelector('.tlvp').scrollLeft=0;tlScrub()}
 else if(a==='tlj')tlJump(+b.dataset.y);});

/* Timeline bars, event markers and cards, and Tree nodes open a card as their own history step, so Back closes the card and stays at the same scroll and zoom. */
function chCard(html){if(C.openSheet)C.openSheet(html)}
const profBtn=id=>id?'<div class="row"><a class="btn gold" href="#/person/'+id+'">Open profile</a></div>':'';
document.addEventListener('click',e=>{if(!C||!D)return;
 const bar=e.target.closest('a.tlbar');if(bar){e.preventDefault();const id=(bar.getAttribute('href')||'').split('/')[2];const p=D.people.find(x=>x.p===id&&x.name===bar.getAttribute('aria-label'))||D.people.find(x=>x.p===id)||{};
  chCard('<p class="eyebrow">Timeline</p><h2 class="display sm">'+E(p.name||bar.getAttribute('aria-label'))+'</h2><p class="dim">'+(p.b!=null?yr(p.b)+(p.d!=null?' to '+yr(p.d):'')+' (approx.)':'')+'</p>'+(p.note?'<p>'+E(p.note)+'</p>':'')+profBtn(id));return}
 const g=e.target.closest('[data-ev],[data-evs]');if(g){e.preventDefault();const ev=g.dataset.evs!=null?EVX[+g.dataset.evs]:D.events[+g.dataset.ev];if(ev)evCard(ev)}},true);

/* 0.1.43 timeline pack: event card with traditional (Ussher) date, scholarly range, disputed flag, Reader, People, Map place and Scene */
const refHref=r=>{const m=String(r).match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);return m?'#/read/'+m[1]+'/'+m[2]+(m[3]?'/'+m[3]:''):null};
const refTxt=r=>String(r).replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.?/,'$1 $2:').replace(/:$/,'');
function evCard(ev){const x=EVX&&(ev.seq!=null?ev:evx(ev))||ev;const ppl=(C.people&&C.people())||[];const th=evThumb(x);
 const date=x.y==null?'Date not given; placed in order':E(x.label)+(x.dateBasis==='traditional'||ev.dating==='traditional'||(x.traditional)?' · traditional (Ussher)':(!EVX&&approx(x.label)?' ('+approx(x.label).trim()+')':''));
 const ap=x.approximate?'<p class="small">Scholarly date: '+E(x.approximate.label)+(x.approximate.note?' ('+E(x.approximate.note)+')':'')+'</p>':'';
 const dp=x.disputed?'<p class="small"><span class="chip disp">Disputed</span> '+E(x.disputeNote||'')+'</p>':'';
 const refs=(x.refs||[]).map(r=>{const h=refHref(r);return h?'<a class="chip" href="'+h+'">'+E(refTxt(r))+'</a>':''}).join('');
 const pp=(x.people||[]).map(id=>{const p=ppl.find(q=>q.id===id);return p?'<a class="chip" href="#/person/'+E(id)+'">'+E(p.name)+'</a>':''}).join('');
 chCard((th?'<img class="evth" src="'+th+'" alt="">':'')+'<p class="eyebrow">Timeline event</p><h2 class="display sm">'+E(x.name)+'</h2><p class="dim">'+date+'</p>'+ap+dp+(x.note?'<p>'+E(x.note)+'</p>':'')+(refs?'<h3 class="sh3">Read</h3><div class="chips">'+refs+'</div>':'')+(pp?'<h3 class="sh3">People</h3><div class="chips">'+pp+'</div>':'')+'<div class="row">'+(x.place?'<a class="btn" href="#/map/'+E(x.place)+'">On the map</a>':'')+(x.scene?'<a class="btn gold" href="#/scene/'+E(x.scene)+'">Watch the scene</a>':'')+'</div>')}

