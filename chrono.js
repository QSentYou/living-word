/* Living timeline and family tree. Dates are traditional (Ussher-style) and approximate. */
import {panZoom,tweenZ} from './panzoom.js?v=0.1.104-dc3b9c2f';
let C=null,D=null;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const initChrono=ctx=>{C=ctx};
let EVX=null,ML=null,MED=new Set(),MEDF={},THB={};
const medSrc=p=>p&&MED.has(p)?'art/tree/'+(MEDF[p]||p)+'-128.png':null;
const evThumb=ev=>THB[ev.name]?'art/events/'+THB[ev.name]+'-640x360.jpg'+(THB[ev.name]==='flood'?'?v=452514d3':''):(ev.scene&&C.thumb?C.thumb(ev.scene):null);const load=async()=>{if(!D){const [d,x,ml,md,th]=await Promise.all([fetch('data/chrono.json').then(r=>r.json()),fetch('data/timeline-events.json').then(r=>r.json()).catch(()=>null),fetch('data/family-tree/messiah-line.json').then(r=>r.json()).catch(()=>null),fetch('data/ui/medallions.json').then(r=>r.json()).catch(()=>[]),fetch('data/ui/thumbs.json').then(r=>r.json()).catch(()=>[])]);D=d;MED=new Set();(md||[]).forEach(m=>{for(const k of [m.id,m.treeNode,m.people])if(k){MED.add(k);MEDF[k]=m.id}});THB={};(th||[]).forEach(t=>{if(t.timelineEvent)THB[t.timelineEvent]=t.id});ML=ml;if(ml){const un=new Set();['matthew','luke'].forEach(k=>ml[k].entries.forEach(e=>{if(e.treeNodeId&&!e.personId)un.add(e.treeNodeId)}));D.tree.nodes.forEach(n=>{if(un.has(n.id))n.p=null})}EVX=x&&x.events?x.events.slice().sort((a,b)=>a.seq-b.seq):null}return D};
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

let LAY=null;
function layout(){
 if(LAY)return LAY;
 const N=D.tree.nodes,E_=D.tree.edges,byId=Object.fromEntries(N.map(n=>[n.id,n]));
 const kids={},pars={};E_.forEach(([a,b,k])=>{if(k==='s')return;(kids[a]??=[]).push([b,k]);(pars[b]??=[]).push(a)});
 const NW=118,NH=40,GX=14,GY=62;
 const pos={};let cursor=0;
 // main line rows
 const main=['adam','seth','enos','cainan','mahalaleel','jared','enoch','methuselah','lamech','noah','shem','arphaxad','shelah','eber','peleg','reu','serug','nahor','terah','abraham','isaac','jacob','judah','perez','hezron','ram','amminadab','nahshon','salmon','boaz','obed','jesse','david'];
 const MX=520;
 main.forEach((id,i)=>pos[id]={x:MX,y:i*(NH+26)});
 const row=id=>pos[id].y;
 // spouses
 const sp={eve:'adam',sarah:'abraham',rebekah:'isaac',ruth:'boaz',bathsheba:'david'};
 for(const s in sp)pos[s]={x:MX-NW-30,y:row(sp[s]),sp:1};
 // helper: place a horizontal group of children under a parent, returning width
 function placeRow(ids,cx,y){const w=ids.length*(NW+GX)-GX;ids.forEach((id,i)=>pos[id]={x:cx-w/2+i*(NW+GX),y});return w}
 // Cain branch left of Seth line
 pos['cain']={x:MX-NW-30,y:row('seth')};pos['abel']={x:MX-2*(NW+30),y:row('seth')};
 ['cain-enoch','irad','mehujael','methushael','cain-lamech'].forEach((id,i)=>pos[id]={x:MX-NW-30,y:row('enos')+i*(NH+26)});
 ['jabal','jubal','tubal-cain'].forEach((id,i)=>pos[id]={x:MX-2*(NW+30),y:row('enos')+(4+i)*(NH+26)});
 // Noah's sons: ham, japheth beside shem
 pos['ham']={x:MX+NW+40,y:row('shem')};pos['japheth']={x:MX+2*(NW+40),y:row('shem')};
 pos['cush']={x:MX+NW+40,y:row('arphaxad')};pos['nimrod']={x:MX+NW+40,y:row('shelah')};
 pos['mizraim']={x:MX+2*(NW+40),y:row('arphaxad')};pos['canaan']={x:MX+3*(NW+40),y:row('arphaxad')};
 pos['gomer']={x:MX+2*(NW+40),y:row('shelah')};pos['magog']={x:MX+3*(NW+40),y:row('shelah')};pos['javan']={x:MX+4*(NW+40),y:row('shelah')};
 // Abraham's sons
 pos['ishmael']={x:MX+NW+40,y:row('isaac')};pos['lot']={x:MX+NW+40,y:row('abraham')};
 // Jacob's sons
 pos['esau']={x:MX-NW-30,y:row('judah')-NH-26};
 const sons=['reuben','simeon','levi','dan','naphtali','gad','asher','issachar','zebulun','joseph','benjamin','dinah'];
 const jy=row('judah');
 sons.forEach((id,i)=>{pos[id]={x:MX+(i<5?-(5-i):i-4)*(NW+GX)+(i>=5?0:0),y:jy}});
 // redo: spread evenly, judah stays center
 const order=['reuben','simeon','levi','judah','dan','naphtali','gad','asher','issachar','zebulun','joseph','benjamin'];
 order.forEach((id,i)=>pos[id]={x:MX+(i-3)*(NW+GX),y:jy});
 pos['dinah']={x:MX+(12-3)*(NW+GX),y:jy};
 pos['ephraim']={x:pos.joseph.x-(NW+GX)/2,y:jy+NH+26};pos['manasseh-j']={x:pos.joseph.x+(NW+GX)/2,y:jy+NH+26};
 // shift main line below jacob down? judah row is jy, next main perez is jy+NH+26 which collides with ephraim row -> move perez onward down by one row
 const shift=(NH+26);
 main.slice(main.indexOf('perez')).forEach(id=>pos[id].y+=shift);pos['ruth'].y+=shift;pos['bathsheba'].y+=shift;
 // David's sons lines: two columns
 const dy=row('david');
 const matt=['solomon','rehoboam','abijah','asa','jehoshaphat','jehoram','uzziah','jotham','ahaz','hezekiah','manasseh','amon','josiah','jeconiah','shealtiel','zerubbabel','abiud','eliakim-m','azor','zadok','achim','eliud','eleazar','matthan','jacob-m','joseph-m'];
 const luke=['nathan','mattatha','menna','melea','eliakim-l','jonam','joseph-l','judah-l','simeon-l','levi-l','matthat-l','jorim','eliezer','joshua-l','er','elmadam','cosam','addi','melchi-l','neri','shealtiel-l','zerubbabel-l','rhesa','joanan','joda','josech','semein','mattathias-l','maath','naggai','esli','nahum-l','amos-l','mattathias2','joseph2','jannai','melchi2','levi2','matthat2','heli','joseph-l2'];
 const step=NH+18;
 matt.forEach((id,i)=>pos[id]={x:MX-(NW+60)/2-30,y:dy+(i+1)*step,col:'m'});
 luke.forEach((id,i)=>pos[id]={x:MX+(NW+60)/2+30,y:dy+(i+1)*step,col:'l'});
 const yb=dy+(Math.max(matt.length,luke.length)+1)*step;
 pos['jesus']={x:MX,y:yb};pos['mary']={x:MX+NW+30,y:yb};
 // normalize
 let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;for(const k in pos){minX=Math.min(minX,pos[k].x);minY=Math.min(minY,pos[k].y);maxX=Math.max(maxX,pos[k].x+NW);maxY=Math.max(maxY,pos[k].y+NH)}
 const pad=30;for(const k in pos){pos[k].x-=minX-pad;pos[k].y-=minY-pad}
 LAY={pos,NW,NH,W:maxX-minX+pad*2,H:maxY-minY+pad*2,byId,main};return LAY}
/* ---------- family tree (0.1.43 premium pass) ---------- */
const TR={z:1,wheelZoom:false,ml:false};const OX=40;
const BIG=new Set(['abraham','david','jesus']);
const mono=n=>{const w=String(n).replace(/[^A-Za-zÀ-ÿ ]/g,'').split(/\s+/).filter(x=>x&&!/^(the|of)$/i.test(x));return ((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};
function treeMeta(){if(treeMeta.m)return treeMeta.m;const lp={},ln={};D.people.forEach(p=>{if(p.p)lp[p.p]=p.lane;ln[p.name]=ln[p.name]||p.lane});
 const laneOf=n=>n.era||(n.p&&lp[n.p])||((n.g==='matt'||n.g==='main')&&ln[n.name])||null;
 const KL=new Set(['uk','judah','israel']);const L=layout();
 const msg=new Set([...L.main,'jesus',...D.tree.nodes.filter(n=>n.g==='matt'||n.g==='luke').map(n=>n.id)]);
 return treeMeta.m={laneOf,king:n=>KL.has(laneOf(n)||'')&&!(n.p==='samuel'),msg}}
const ERA=[['patri','Patriarchs'],['judg','Judges'],['uk','United Kingdom'],['judah','Divided Kingdom'],['israel','Divided Kingdom'],['exile','Exile'],['return','Return']];
function treeRender(){
 const L=layout(),vp=C.view.querySelector('.trvp'),inner=vp.querySelector('.trin');const M=treeMeta();const z=TR.z;
 const W=L.W+OX,w=W*z,h=L.H*z;inner.style.width=w+'px';inner.style.height=h+'px';
 const P=L.pos,{NW,NH}=L;const X=x=>x+OX;
 const ppl=(C.people&&C.people())||[];const pe=id=>ppl.find(p=>p.id===id);
 let s='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+W+' '+L.H+'"><defs><filter id="trglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
 // era bands, only where the timeline data places a node in that era
 const band={};D.tree.nodes.forEach(n=>{const p=P[n.id];if(!p)return;const er=n.eraId&&(D.eras||[]).find(x=>x.id===n.eraId);const l=M.laneOf(n);const e=er?[0,er.name]:ERA.find(x=>x[0]===l);if(!e)return;const b=band[e[1]]||(band[e[1]]={a:1e9,b:-1e9});b.a=Math.min(b.a,p.y-6);b.b=Math.max(b.b,p.y+NH+6)});
 Object.entries(band).forEach(([nm,b])=>{s+='<g class="trera"><rect x="6" y="'+b.a+'" width="22" height="'+(b.b-b.a)+'" rx="4"/><text transform="translate(21,'+((b.a+b.b)/2)+') rotate(-90)" text-anchor="middle">'+E(nm)+'</text></g>'});
 D.tree.edges.forEach(([a,b,k])=>{const A=P[a],B=P[b];if(!A||!B)return;const ml=M.msg.has(a)&&M.msg.has(b)&&k!=='s';
  if(k==='s'){const y=A.y+NH/2;s+='<line class="tre sp" x1="'+X(A.x+(A.x<B.x?NW:0))+'" y1="'+y+'" x2="'+X(B.x+(A.x<B.x?0:NW))+'" y2="'+y+'"/>';return}
  const x1=X(A.x+NW/2),y1=A.y+NH,x2=X(B.x+NW/2),y2=B.y;const my=(y1+y2)/2;const d='M'+x1+' '+y1+' V'+my+' H'+x2+' V'+y2;
  const c=k==='m'?'m':k==='l'?'l':'p';s+='<path class="tre '+c+(ml?' ml':'')+'" d="'+d+'"/>'+((c==='m'||c==='l')?'<path class="trflow '+c+'" d="'+d+'"/>':'')});
 s+='</svg>';let htm=s;
 D.tree.nodes.forEach(n=>{const p=P[n.id];if(!p)return;const per=n.p&&pe(n.p);const big=BIG.has(n.id);const king=M.king(n);
  const cls='tnode g-'+n.g+(p.sp?' sp':'')+(p.col?' col-'+p.col:'')+(n.p?'':' nolink')+(big?' big':'')+(M.msg.has(n.id)?' ml':'');
  const st='left:'+(X(p.x)*z)+'px;top:'+(p.y*z)+'px;width:'+(NW*z)+'px;height:'+(NH*z)+'px;--tz:'+z;
  const ms=medSrc(n.p);const med='<i class="med">'+(ms?'<img class="tmed" src="'+ms+'" alt="" loading="lazy">':per&&per.portrait?'<img src="'+per.portrait+'" alt="" loading="lazy">':'<em>'+E(mono(n.name))+'</em>')+(king?'<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4z"/></svg>':'')+'</i>';
  htm+=n.p?'<a class="'+cls+'" href="#/person/'+n.p+'" data-tn="'+n.id+'" style="'+st+'"'+(king?' aria-label="'+E(n.name)+', king"':'')+'>'+med+'<span>'+E(n.name)+'</span></a>':'<button class="'+cls+'" data-tn="'+n.id+'" style="'+st+'">'+med+'<span>'+E(n.name)+'</span></button>'});
 const dm=P['solomon'],dl=P['nathan'];
 if(dm)htm+='<span class="trhd m" style="left:'+((X(dm.x)-112)*z)+'px;top:'+((dm.y+NH/2)*z)+'px;width:'+(104*z)+'px">Matthew 1</span>';
 if(dl)htm+='<span class="trhd l" style="left:'+((X(dl.x)+NW+8)*z)+'px;top:'+((dl.y+NH/2)*z)+'px;width:'+(104*z)+'px">Luke 3</span>';
 inner.innerHTML=htm;inner.classList.toggle('mlon',TR.ml);trMini()}
function trMini(){const vp=C.view.querySelector('.trvp'),mm=C.view.querySelector('.trmini');if(!vp||!mm)return;const L=layout(),W=L.W+OX;
 if(!mm.dataset.drawn){const sc=110/W;mm.style.height=Math.round(L.H*sc)+'px';let s='<svg viewBox="0 0 '+W+' '+L.H+'" preserveAspectRatio="none">';D.tree.nodes.forEach(n=>{const p=L.pos[n.id];if(p)s+='<rect x="'+(p.x+OX)+'" y="'+p.y+'" width="'+L.NW+'" height="'+L.NH+'" class="'+(n.g==='matt'?'m':n.g==='luke'?'l':'')+'"/>'});mm.innerHTML=s+'</svg><span class="win"></span>';mm.dataset.drawn='1'}
 const inn=vp.querySelector('.trin');const win=mm.querySelector('.win');win.style.left=(vp.scrollLeft/inn.offsetWidth*100)+'%';win.style.top=(vp.scrollTop/inn.offsetHeight*100)+'%';win.style.width=Math.min(100,vp.clientWidth/inn.offsetWidth*100)+'%';win.style.height=Math.min(100,vp.clientHeight/inn.offsetHeight*100)+'%'}
const TRO={getZ:()=>TR.z,setZ:(z,cx,cy)=>trZoom(z,cx,cy)};
function trZoom(z,cx,cy){const vp=C.view.querySelector('.trvp');if(!vp)return;const r=vp.getBoundingClientRect();const fx=cx==null?.5:(cx-r.left)/r.width,fy=cy==null?.5:(cy-r.top)/r.height;
 const n0=vp.querySelector('.trin'),ow=n0.offsetWidth,oh=n0.offsetHeight;const rx=(vp.scrollLeft+fx*vp.clientWidth)/ow,ry=(vp.scrollTop+fy*vp.clientHeight)/oh;
 z=Math.max(.25,Math.min(2.5,z));if(Math.abs(z-TR.z)<.0005)return;TR.z=z;treeRender();const n=vp.querySelector('.trin');vp.scrollLeft=rx*n.offsetWidth-fx*vp.clientWidth;vp.scrollTop=ry*n.offsetHeight-fy*vp.clientHeight;trMini()}
function trCenter(id){const vp=C.view.querySelector('.trvp'),L=layout(),p=L.pos[id];if(!p)return;vp.scrollLeft=(p.x+OX+L.NW/2)*TR.z-vp.clientWidth/2;vp.scrollTop=Math.max(0,(p.y+L.NH/2)*TR.z-vp.clientHeight/3)}
export async function treeRoute(){await load();
 C.view.innerHTML='<section class="page chron trpage">'+C.top()+'<p class="eyebrow">Genealogy</p><div class="chhead"><h1 class="display sm">Family Tree</h1>'+INFO('From Adam to Jesus: the main line and key branches. Drag to move, pinch or use + and − to zoom. Tap a name for a short summary; muted names have no profile yet.')+'</div>'
 +'<div class="trtools"><button class="chip" data-ch="trml" aria-pressed="false">Line of the Messiah</button><details class="chkey"><summary>Key</summary><p><i class="lm"></i>Matthew 1 line (through Solomon)</p><p><i class="ll"></i>Luke 3 line (through Nathan)</p><p><i class="ls"></i>Spouse</p><p><i class="lk">'+'<svg viewBox="0 0 24 24"><path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4z"/></svg></i>King</p><p><i class="lx"></i>No profile yet</p></details></div>'
 +'<div class="chwrap"><div class="trvp" tabindex="0" aria-label="Family tree"><div class="trin"></div></div>'+CTL('tr')+'<button class="trmini" data-ch="trmm" aria-label="Mini map: tap to move there"></button></div>'
 +'<p class="chlink"><a href="#/timeline">Open the Living Timeline</a></p>'
 +mlHtml()+'</section>';
 const vp=C.view.querySelector('.trvp');const L=layout();
 const keep=TR.keep;TR.z=keep?keep.z:Math.max(.42,Math.min(1,(vp.clientWidth-4)/((L.W+OX)*0.42)));treeRender();
 panZoom(vp,Object.assign({},TRO,{onpan:trMini}));vp.addEventListener('scroll',()=>{trMini();TR.keep={z:TR.z,l:vp.scrollLeft,t:vp.scrollTop}},{passive:true});
 if(keep){vp.scrollLeft=keep.l;vp.scrollTop=keep.t}else trCenter('adam');scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||!C||!C.view.contains(b))return;const a=b.dataset.ch;
 if(a==='tl+')tweenZ(TLO,TL.z*1.6);else if(a==='tl-')tweenZ(TLO,TL.z/1.6);
 else if(a==='tlrc'){TL.z=1;tlRender();C.view.querySelector('.tlvp').scrollLeft=0;tlScrub()}
 else if(a==='tlj')tlJump(+b.dataset.y);
 else if(a==='tr+')tweenZ(TRO,TR.z*1.4);else if(a==='tr-')tweenZ(TRO,TR.z/1.4);
 else if(a==='trrc'){TR.z=Math.max(.42,Math.min(1,(C.view.querySelector('.trvp').clientWidth-4)/((layout().W+OX)*0.42)));treeRender();trCenter(TR.ml?'jesus':'adam');trMini()}
 else if(a==='trfit'){const vp=C.view.querySelector('.trvp'),L=layout();TR.z=Math.max(.25,Math.min(1,(vp.clientWidth-4)/(L.W+OX)));treeRender();vp.scrollLeft=0;vp.scrollTop=0;trMini()}
 else if(a==='trml'){TR.ml=!TR.ml;b.setAttribute('aria-pressed',String(TR.ml));C.view.querySelector('.trin').classList.toggle('mlon',TR.ml)}
 else if(a==='trmm'){const r=b.getBoundingClientRect(),vp=C.view.querySelector('.trvp'),inn=vp.querySelector('.trin');vp.scrollTo({left:(e.clientX-r.left)/r.width*inn.offsetWidth-vp.clientWidth/2,top:(e.clientY-r.top)/r.height*inn.offsetHeight-vp.clientHeight/2,behavior:'smooth'})}});

/* Timeline bars, event markers and cards, and Tree nodes open a card as their own history step, so Back closes the card and stays at the same scroll and zoom. */
function chCard(html){if(C.openSheet)C.openSheet(html)}
const profBtn=id=>id?'<div class="row"><a class="btn gold" href="#/person/'+id+'">Open profile</a></div>':'';
async function nodeCard(n){const ppl=(C.people&&C.people())||[];const per=n.p&&ppl.find(p=>p.id===n.p);let pl='';if(n.p&&C.placesForPerson){try{const m=String((await C.placesForPerson(n.p))||'').match(/<div class="chips pplc">[\s\S]*<\/div>$/);pl=m?m[0]:''}catch(x){}}
 const lane=treeMeta().laneOf(n);const ln=lane&&(D.lanes.find(l=>l[0]===lane)||[])[1];
 chCard('<p class="eyebrow">Family tree'+(ln?' · '+E(ln):'')+'</p><h2 class="display sm">'+E(n.name)+'</h2>'+(per&&per.title?'<p class="dim">'+E(per.title)+'</p>':'')+(per&&per.verses?'<p class="small">Named in '+per.verses.length+' verse'+(per.verses.length===1?'':'s')+'</p>':'')+pl+(n.p?profBtn(n.p):'<p class="dim">No profile yet.</p>'))}
document.addEventListener('click',e=>{if(!C||!D)return;
 const bar=e.target.closest('a.tlbar');if(bar){e.preventDefault();const id=(bar.getAttribute('href')||'').split('/')[2];const p=D.people.find(x=>x.p===id&&x.name===bar.getAttribute('aria-label'))||D.people.find(x=>x.p===id)||{};
  chCard('<p class="eyebrow">Timeline</p><h2 class="display sm">'+E(p.name||bar.getAttribute('aria-label'))+'</h2><p class="dim">'+(p.b!=null?yr(p.b)+(p.d!=null?' to '+yr(p.d):'')+' (approx.)':'')+'</p>'+(p.note?'<p>'+E(p.note)+'</p>':'')+profBtn(id));return}
 const nd=e.target.closest('.trin [data-tn]');if(nd){e.preventDefault();const n=D.tree.nodes.find(x=>x.id===nd.dataset.tn);if(n)nodeCard(n);return}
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

/* 0.1.43 family tree pack: Matthew 1 and Luke 3 lists in the reading translation's spelling, and the 6 differences stated as fact with traditional explanations only as labelled views */
function mlHtml(){if(!ML)return '<h2 class="h2">Where Matthew and Luke differ</h2><p class="small">Matthew 1 traces Joseph through Solomon, the royal line. Luke 3 traces him through Nathan, another son of David. Matthew names Jacob as Joseph\'s father; Luke names Heli. Matthew also leaves out some kings (Ahaziah, Joash and Amaziah) between Jehoram and Uzziah. Both lines meet again at Jesus, born of Mary.</p>';const bsb=(C.trans?C.trans():'kjv')==='bsb';const ppl=(C.people&&C.people())||[];
 const nm=e=>{const t=E(bsb?e.nameBsb:e.nameKjv);return e.personId&&ppl.some(p=>p.id===e.personId)?'<a href="#/person/'+E(e.personId)+'">'+t+'</a>':t};
 const AO=(()=>{try{return JSON.parse(localStorage.getItem('lw.acc')||'{}')}catch(e){return {}}})(); const lst=(k,title)=>{const L=ML[k];return '<details class="mlgen acc" data-acc="mlg'+k+'"'+(AO['mlg'+k]?' open':'')+'><summary>'+title+' <small>('+L.entries.length+' names, '+(bsb?'BSB':'KJV')+' spelling)</small></summary><ol class="mll">'+L.entries.map(e=>'<li>'+nm(e)+(e.ref?' <a class="mlref" href="'+refHref(e.ref)+'">'+E(refTxt(e.ref))+'</a>':'')+'</li>').join('')+'</ol>'+(L.womenMentioned&&L.womenMentioned.length?'<p class="small">Women Matthew names: '+L.womenMentioned.map(nm).join(', ')+'</p>':'')+'</details>'};
 const df=ML.differences.map((d,i)=>'<details class="mldiff acc" data-acc="mld'+i+'"'+(AO['mld'+i]?' open':'')+'><summary><span class="sh3">'+E(d.title)+'</span>'+(d.disputed?' <span class="chip disp">Disputed</span>':'')+'</summary><p>'+E(d.statement)+'</p><div class="chips">'+(d.refs||[]).map(r=>'<a class="chip" href="'+refHref(r)+'">'+E(refTxt(r))+'</a>').join('')+'</div>'+((d.views||[]).length?'<details class="mlviews"><summary>Traditional explanations ('+d.views.length+')</summary>'+d.views.map(v=>'<p><b>'+E(v.label)+'</b> '+E(v.text)+'</p>').join('')+'</details>':'')+'</details>').join('');
 return '<h2 class="h2">The Line of the Messiah</h2>'+lst('matthew','Matthew 1:1-17')+lst('luke','Luke 3:23-38')+'<h2 class="h2">Where Matthew and Luke differ</h2>'+df+(ML.viewsNote?'<p class="small dim">'+E(ML.viewsNote)+'</p>':'')}
