/* Living timeline and family tree. Dates are traditional (Ussher-style) and approximate. */
let C=null,D=null;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const initChrono=ctx=>{C=ctx};
const load=async()=>D||(D=await (await fetch('data/chrono.json')).json());
const yr=y=>y>0?y+' BC':(1-y)+' AD';
const X0=4030,X1=-110; // BC positive
const LANE_H=34,SUB=26,TOP=64,LBL=0;
const COL={begin:'#c9a35a',patri:'#d9b56a',exod:'#b8c98a',judg:'#a9c2b0',uk:'#e0c27a',judah:'#7fa7d9',israel:'#d98a7f',proph:'#c79be0',exile:'#b0a0d0',return:'#9fd0c0',nt:'#f0d890'};

/* ---------- shared pan/zoom viewport ---------- */
function bindPan(vp,inner,state,onzoom){
 let pts=new Map(),last=null,pinch=null,moved=false;
 vp.addEventListener('pointerdown',e=>{vp.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;if(pts.size===1)last={x:e.clientX,y:e.clientY,l:vp.scrollLeft,t:vp.scrollTop};if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:state.z,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}});
 vp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2&&pinch){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);onzoom(pinch.z*d/pinch.d,pinch.cx,pinch.cy);moved=true;return}
  if(last){const dx=e.clientX-last.x,dy=e.clientY-last.y;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;vp.scrollLeft=last.l-dx;vp.scrollTop=last.t-dy}});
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
function tlRender(){
 const vp=C.view.querySelector('.tlvp'),inner=vp.querySelector('.tlin');
 const narrow=vp.clientWidth<600;const base=(vp.clientWidth-8)/(X0-X1)* (narrow?5:1.6);
 const px=(X0-X1)*base*TL.z;const w=Math.max(vp.clientWidth,Math.round(px));SUBW=w;subrows(w);
 const lanes=D.lanes;subrows();const H=totalH();
 inner.style.width=w+'px';inner.style.height=H+'px';
 const X=y=>(X0-y)/(X0-X1)*w;
 let h='<svg class="tlgrid" width="'+w+'" height="'+H+'">';
 const step=TL.z<1.2?500:TL.z<3?250:TL.z<7?100:50;
 for(let y=4000;y>=-100;y-=step){const x=X(y);h+='<line x1="'+x+'" y1="'+(TOP-14)+'" x2="'+x+'" y2="'+H+'" stroke="#d9b56a22"/><text x="'+(x+3)+'" y="16" fill="#b9ac8c" font-size="11">'+yr(y)+'</text>'}
 // events
 D.events.forEach((ev,i)=>{const x=X(ev.y);h+='<line x1="'+x+'" y1="22" x2="'+x+'" y2="'+H+'" stroke="'+(ev.scene?'#f2c14e':'#d9b56a')+'" stroke-dasharray="3 3" stroke-width="'+(ev.scene?1.6:1)+'"/>';
  h+='<g class="tlev" data-ev="'+i+'" style="cursor:pointer"><circle cx="'+x+'" cy="30" r="5" fill="'+(ev.scene?'#f2c14e':'#8a7440')+'" stroke="#1a1208"/><text transform="translate('+(x+4)+',58) rotate(-60)" fill="#ffe2a0" font-size="11">'+E(ev.name)+'</text></g>'});
 h+='</svg>';
 // lane bands + bars
 lanes.forEach((ln,li)=>{const top=laneTop(ln[0]);h+='<div class="tllane'+(li%2?' alt':'')+'" style="top:'+top+'px;height:'+(SUBS.info[ln[0]]*SUB+8)+'px"><span>'+E(ln[1])+'</span></div>'});
 const rows={};D.people.forEach(p=>{(rows[p.lane]??=[]).push(p)});
 D.people.forEach(p=>{const top=laneTop(p.lane)+4+SUBS[p.id]*SUB;
  const x1=X(p.b),x2=p.d==null?x1+Math.max(18,w*0.012):X(p.d);const bw=Math.max(6,x2-x1);
  const tag=p.p?'a':'span';
  const fits=bw>=TW(p.name)+10;h+='<span class="tlnm" style="'+(fits?'':'color:#f3e6c4;text-shadow:0 0 3px #000;')+'left:'+(fits?x1+3:x1+bw+4)+'px;top:'+(top+3)+'px">'+E(p.name)+'</span><'+tag+' aria-label="'+E(p.name)+'" class="tlbar'+(p.d==null?' open':'')+(p.p?'':' nolink')+'" '+(p.p?'href="#/person/'+p.p+'"':'')+' style="left:'+x1+'px;top:'+top+'px;width:'+bw+'px;background:'+COL[p.lane]+'" title="'+E(p.name)+': '+yr(p.b)+(p.d!=null?' to '+yr(p.d):'')+'"></'+tag+'>'});
 inner.innerHTML=h;
}
function tlZoom(z,cx){const vp=C.view.querySelector('.tlvp');const r=vp.getBoundingClientRect();const fx=cx==null?.5:(cx-r.left)/r.width;const old=vp.querySelector('.tlin').offsetWidth;const ratio=(vp.scrollLeft+fx*vp.clientWidth)/old;
 TL.z=Math.max(.6,Math.min(24,z));tlRender();const nw=vp.querySelector('.tlin').offsetWidth;vp.scrollLeft=ratio*nw-fx*vp.clientWidth}
export async function timelineRoute(){await load();
 C.view.innerHTML='<section class="page chron">'+C.top()+'<p class="eyebrow">History</p><h1 class="display sm">Living Timeline</h1><p class="dim small">Lifespans and reigns of key people, on traditional dates (Ussher-style). All dates are approximate. Drag to move, pinch or use + and − to zoom. Tap a bar to open the profile. Gold markers are scenes.</p>'
 +'<div class="chbar"><button class="btn sm" data-ch="tl-" aria-label="Zoom out">−</button><button class="btn sm" data-ch="tl+" aria-label="Zoom in">+</button><a class="btn sm" href="#/tree">Family tree</a></div>'
 +'<div class="tlvp" tabindex="0" aria-label="Timeline"><div class="tlin"></div></div>'
 +'<h2 class="h2">Events on the timeline</h2><div class="tlevs">'+D.events.map(ev=>'<span class="chip">'+(ev.scene?'<a href="#/scene/'+ev.scene+'">'+E(ev.name)+'</a>':E(ev.name))+' <small>'+E(ev.label)+'</small></span>').join('')+'</div></section>';
 const vp=C.view.querySelector('.tlvp');TL.z=1;tlRender();
 bindPan(vp,null,TL,(z,cx)=>tlZoom(z,cx));
 vp.scrollLeft=0;scrollTo(0,0)}

/* ---------- family tree ---------- */
const TR={z:1,wheelZoom:true};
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
function treeRender(){
 const L=layout(),vp=C.view.querySelector('.trvp'),inner=vp.querySelector('.trin');
 const w=L.W*TR.z,h=L.H*TR.z;inner.style.width=w+'px';inner.style.height=h+'px';
 const P=L.pos,{NW,NH}=L;
 let s='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+L.W+' '+L.H+'">';
 D.tree.edges.forEach(([a,b,k])=>{const A=P[a],B=P[b];if(!A||!B)return;
  if(k==='s'){const y=A.y+NH/2;s+='<line x1="'+(A.x+(A.x<B.x?NW:0))+'" y1="'+y+'" x2="'+(B.x+(A.x<B.x?0:NW))+'" y2="'+y+'" stroke="#d9b56a" stroke-dasharray="4 3" stroke-width="1.5"/>';return}
  const x1=A.x+NW/2,y1=A.y+NH,x2=B.x+NW/2,y2=B.y;const my=(y1+y2)/2;
  const col=k==='m'?'#7fa7d9':k==='l'?'#d9a07f':'#d9b56a99';
  s+='<path d="M'+x1+' '+y1+' V'+my+' H'+x2+' V'+y2+'" fill="none" stroke="'+col+'" stroke-width="'+(k==='p'?1.6:2)+'"/>'});
 s+='</svg>';
 let htm=s;
 D.tree.nodes.forEach(n=>{const p=P[n.id];if(!p)return;const cls='tnode g-'+n.g+(p.sp?' sp':'')+(p.col?' col-'+p.col:'')+(n.p?'':' nolink');
  const st='left:'+(p.x*TR.z)+'px;top:'+(p.y*TR.z)+'px;width:'+(NW*TR.z)+'px;height:'+(NH*TR.z)+'px;font-size:'+Math.max(9,14*Math.min(1.3,TR.z))+'px';
  htm+=n.p?'<a class="'+cls+'" href="#/person/'+n.p+'" style="'+st+'">'+E(n.name)+'</a>':'<span class="'+cls+'" style="'+st+'">'+E(n.name)+'</span>'});
 // column headings
 const dm=P['solomon'],dl=P['nathan'];
 htm+='<span class="trhd" style="left:'+(dm.x*TR.z)+'px;top:'+((dm.y-24)*TR.z)+'px;width:'+(NW*TR.z)+'px">Matthew 1</span><span class="trhd" style="left:'+(dl.x*TR.z)+'px;top:'+((dl.y-24)*TR.z)+'px;width:'+(NW*TR.z)+'px">Luke 3</span>';
 inner.innerHTML=htm}
function trZoom(z,cx,cy){const vp=C.view.querySelector('.trvp');const r=vp.getBoundingClientRect();const fx=cx==null?.5:(cx-r.left)/r.width,fy=cy==null?.5:(cy-r.top)/r.height;
 const ow=vp.querySelector('.trin').offsetWidth,oh=vp.querySelector('.trin').offsetHeight;const rx=(vp.scrollLeft+fx*vp.clientWidth)/ow,ry=(vp.scrollTop+fy*vp.clientHeight)/oh;
 TR.z=Math.max(.25,Math.min(2.5,z));treeRender();const n=vp.querySelector('.trin');vp.scrollLeft=rx*n.offsetWidth-fx*vp.clientWidth;vp.scrollTop=ry*n.offsetHeight-fy*vp.clientHeight}
export async function treeRoute(){await load();
 C.view.innerHTML='<section class="page chron">'+C.top()+'<p class="eyebrow">Genealogy</p><h1 class="display sm">Family Tree</h1><p class="dim small">From Adam to Jesus: the main line and key branches. Drag to move, pinch or use + and − to zoom. Tap a name to open the profile; dim names have no profile yet.</p>'
 +'<div class="chbar"><button class="btn sm" data-ch="tr-" aria-label="Zoom out">−</button><button class="btn sm" data-ch="tr+" aria-label="Zoom in">+</button><button class="btn sm" data-ch="trfit">Fit</button><a class="btn sm" href="#/timeline">Timeline</a></div>'
 +'<div class="trvp" tabindex="0" aria-label="Family tree"><div class="trin"></div></div>'
 +'<div class="trlegend"><span><i class="lm"></i>Matthew 1 line (through Solomon)</span><span><i class="ll"></i>Luke 3 line (through Nathan)</span><span><i class="ls"></i>Spouse</span></div>'
 +'<h2 class="h2">Where Matthew and Luke differ</h2><p class="small">Matthew 1 traces Joseph through Solomon, the royal line. Luke 3 traces him through Nathan, another son of David. Matthew names Jacob as Joseph\'s father; Luke names Heli. Matthew also leaves out some kings (Ahaziah, Joash and Amaziah) between Jehoram and Uzziah. Both lines meet again at Jesus, born of Mary.</p></section>';
 const vp=C.view.querySelector('.trvp');const L=layout();
 TR.z=Math.max(.3,Math.min(1,(vp.clientWidth-4)/ (L.W*0.42)));treeRender();
 bindPan(vp,null,TR,(z,cx,cy)=>trZoom(z,cx,cy));
 // start centered on Adam
 const pa=L.pos['adam'];vp.scrollLeft=(pa.x+L.NW/2)*TR.z-vp.clientWidth/2;vp.scrollTop=0;scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b)return;const a=b.dataset.ch;
 if(a==='tl+')tlZoom(TL.z*1.5);else if(a==='tl-')tlZoom(TL.z/1.5);
 else if(a==='tr+')trZoom(TR.z*1.4);else if(a==='tr-')trZoom(TR.z/1.4);
 else if(a==='trfit'){const vp=C.view.querySelector('.trvp'),L=layout();TR.z=Math.max(.2,Math.min(1,(vp.clientWidth-4)/L.W));treeRender();vp.scrollLeft=0;vp.scrollTop=0}});
document.addEventListener('click',e=>{const g=e.target.closest('[data-ev]');if(!g||!D)return;const ev=D.events[+g.dataset.ev];if(ev.scene)location.hash='#/scene/'+ev.scene});
