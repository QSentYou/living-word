import {panZoom as PZ,tweenZ} from './panzoom.js?v=0.1.43-5d150387';
/* Places: painted map of the ancient Near East with tappable sites. Map art and data are original/public domain (see CREDITS.md). */
let C=null,D=null,cur={map:'ane',k:null,hi:null,solo:false};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KS=[1,1.7,2.6,4];
const LAB={jerusalem:'l',gibeon:'l',bethel:'l',jericho:'l',elah:'l',lachish:'l',ashdod:'l',gaza:'l',beersheba:'l',joppa:'l',caesarea:'l',megiddo:'l',carmel:'l',shiloh:'l',samaria:'l',tyre:'l',sidon:'l',ephesus:'l',patmos:'l',troas:'l',athens:'l',corinth:'l',thessalonica:'l',philippi:'r',alexandria:'l',memphis:'l',on:'r',goshen:'r',nazareth:'l',cana:'r',tabor:'r',gilboa:'r',dothan:'l',nebo:'r',hebron:'r',sodom:'r',engedi:'r',bethlehem:'r','dead-sea':'r',jordan:'r',galilee:'r',capernaum:'r'};
export const initPlaces=ctx=>{C=ctx};
let PP=null,RT=null;
const BADGE={'proposed-site':'Proposed site','traditional-site':'Traditional site','label-point':'Region: the pin marks the area'},IDB={uncertain:'Site uncertain',traditional:'Traditional site',unknown:'Location unknown',probable:'Probable site'};
const proj=(m,la,lo)=>{if(!m||la==null)return null;const x=(lo-m.lon0)/(m.lon1-m.lon0)*100,y=(m.lat1-la)/(m.lat1-m.lat0)*100;return(x>=0&&x<=100&&y>=0&&y<=100)?[+x.toFixed(2),+y.toFixed(2)]:null};
const load=async()=>{if(D)return D;const [d,ad,pp,rt]=await Promise.all([fetch('data/places.json').then(r=>r.json()),fetch('data/people-places/places-additions.json').then(r=>r.json()).catch(()=>({places:[]})),fetch('data/people-places/people-places.json').then(r=>r.json()).catch(()=>null),fetch('data/people-places/routes.json').then(r=>r.json()).catch(()=>null)]);[REG,RM]=await Promise.all([fetch('data/map-regions.json').then(r=>r.json()).catch(()=>({})),fetch('data/people-places/routes-map.json').then(r=>r.json()).catch(()=>null)]);
 PP=pp;RT=rt;const bp=(pp&&pp.byPlace)||{},api=(rt&&rt.appPlaceIdentification)||{};
 for(const p of d.places){p.people=[...new Set([...(p.people||[]),...(bp[p.id]||[])])];const b=api[p.id];if(b&&b!=='certain')p.badge=IDB[b]}
 for(const a of ad.places||[]){if(d.places.some(p=>p.id===a.id))continue;const c=a.coordinates;const r={id:a.id,name:a.name,lat:c?c.lat:null,lon:c?c.lon:null,tier:3,desc:a.note||'',events:[],people:bp[a.id]||[],scenes:[],extra:1};
  if(c){const x=proj(d.maps.ane,c.lat,c.lon),h=proj(d.maps.holy,c.lat,c.lon);if(x)r.ane=x;if(h)r.holy=h}
  r.badge=!c?'Location unknown':(a.coordinateStatus&&a.coordinateStatus!=='identified-site'?BADGE[a.coordinateStatus]||'Approximate site':null);
  // Regions without a single recorded point: mark an approximate area and say so.
  const areas={uz:[30.85,35.65,'Approximate area: Edom, one of the proposed locations'],macedonia:[41.05,22.6,'Region: the pin marks the area']};
  if(!c&&areas[a.id]){const [la,lo,badge]=areas[a.id];r.lat=la;r.lon=lo;r.badge=badge;const x=proj(d.maps.ane,la,lo),h=proj(d.maps.holy,la,lo);if(x)r.ane=x;if(h)r.holy=h}
  if(c&&!r.ane&&!r.holy){const m=d.maps.ane;const x=Math.max(4,Math.min(96,(c.lon-m.lon0)/(m.lon1-m.lon0)*100)),y=Math.max(5,Math.min(95,(m.lat1-c.lat)/(m.lat1-m.lat0)*100));r.ane=[+x.toFixed(2),+y.toFixed(2)];r.offMap=1;r.badge='Beyond the edge of this map: the pin marks the direction';r.desc=(a.note?a.note+' ':'')+a.name+' lies beyond the area shown on this map.'}
  d.places.push(r)}
 return D=d};
const nm=id=>(C.people().find(p=>p.id===id)||{}).name||id;
const byId=id=>D.places.find(p=>p.id===id);
function sheetHtml(p){
 const ev=p.events.map(e=>{const[b,c,v]=e.r.split('/');const sc=C.sceneFor(b,+c);return '<li><a href="#/read/'+e.r+'">'+E(C.refLabel(b,c,v))+'</a> '+E(e.t)+(sc&&sc.status==='ready'?' <a class="plsc" href="#/scene/'+sc.id+'">Watch the scene</a>':'')+'</li>'}).join('');
 const ss=p.scenes.map(id=>C.SCENES().find(s=>s.id===id)).filter(Boolean).map(s=>'<a class="btn gold" href="#/scene/'+s.id+'">Watch: '+E(s.title)+'</a>').join('');
 const pp=p.people.map(id=>'<a class="chip plp" href="#/person/'+id+'">'+E(nm(id))+'</a>').join('');
 return '<p class="eyebrow">'+(p.tier===1?'Key place':'Place')+'</p><h2 class="display sm pln">'+E(p.name)+'</h2>'+(p.badge?'<p><span class="plbadge">'+E(p.badge)+'</span></p>':'')+(!p.ane&&!p.holy?'<p class="dim">No pin: Scripture names this place, but where it was is not known for certain.</p>':'')+'<p class="pld">'+E(p.desc)+'</p>'+(ss?'<div class="row">'+ss+'</div>':'')
  +(ev?'<h3 class="h2">What happened here</h3><ul class="plev">'+ev+'</ul>':'')+(pp?'<h3 class="h2">People</h3><div class="chips plpp">'+pp+'</div>':'')
  +((cur.map==='ane'&&p.holy)?'<div class="row"><button class="btn" data-pl-map="holy" data-pl-focus="'+p.id+'">Show on the Holy Land map</button></div>':'');
}
function openPlace(id){const p=byId(id);if(!p)return;window.lw?.ach?.emit('place:opened',{id});const sh=document.getElementById('sheet'),sb=sh&&!sh.hidden&&sh.querySelector('.sbody');if(sb){sb.innerHTML=sheetHtml(p);sb.scrollTop=0}else C.openSheet(sheetHtml(p))}
function pinsHtml(){const m=cur.map;return D.places.filter(p=>p[m]&&(!p.offMap||p.id===cur.hi)).map(p=>'<button class="pin t'+p.tier+((p.scenes||[]).length?' psc':' ppl')+'" data-pl="'+p.id+'" style="left:'+p[m][0]+'%;top:'+p[m][1]+'%" aria-label="'+E(p.name)+'"><i></i><span>'+(p.offMap?'← ':'')+E(p.name)+(p.offMap?' (beyond map)':'')+'</span></button>').join('')}
/* map transform layer: pan/zoom by translate3d+scale on .plin; scroll offsets stay the logical position */
const VS=new WeakMap();function vs(b){let v=VS.get(b);if(!v){v={l:0,t:0};VS.set(b,v)}return v}
function sL(b){return b.scrollLeft}function sT(b){return b.scrollTop}/* review a3cd184 smoothness: native scroll pan and layout-sized zoom, as pre-f9bcd01; no transform writes while panning */
function setL(b,x){const v=vs(b);b.scrollLeft=x}
function setT(b,y){const v=vs(b);b.scrollTop=y}
function baseW(box){const cw=box.clientWidth||360;return cur.map==='holy'?Math.min(cw,Math.round(cw>600?560:cw)):cw}
function applyT(){}
function syncSpace(){const box=C.view.querySelector('.plmap'),sp=box&&box.querySelector('.plspace');const inn=box&&box.querySelector('.plin');if(!sp||!inn)return;const s=cur.s||1;sp.style.width=Math.round(inn.offsetWidth*s)+'px';sp.style.height=Math.round(inn.offsetHeight*s)+'px';applyT()}
let PET=0;function panEnd(){clearTimeout(PET);PET=setTimeout(()=>{const b=C.view.querySelector('.plmap');if(b)layoutPins()},140)}
function gesture(on){const box=C.view.querySelector('.plmap');if(box)box.classList.toggle('gest',!!on)}
function sizeMap(keep){const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!box)return;const mm=D.maps[cur.map];const cw=box.clientWidth||360;const base=cur.map==='holy'?Math.min(cw,Math.round(cw>600?560:cw)):cw;cur.s=cur.s||KS[cur.k||0];cur.k=cur.s<1.35?0:cur.s<2.15?1:cur.s<3.3?2:3;const w=Math.round(base*cur.s);/* layout-sized zoom */
 const cx=(sL(box)+box.clientWidth/2)/(inn.offsetWidth||1),cy=(sT(box)+box.clientHeight/2)/(inn.offsetHeight||1);
 inn.style.width=w+'px';inn.style.aspectRatio=mm.w+'/'+mm.h;inn.style.transformOrigin='0 0';inn.dataset.z=cur.k;box.dataset.z=cur.k;
cur.ps=cur.s;
 if(keep){setL(box,cx*inn.offsetWidth-box.clientWidth/2);setT(box,cy*inn.offsetHeight-box.clientHeight/2)}applyT();layoutPins();drawRoute()}
function focus(id,instant){const p=byId(id),box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!p||!p[cur.map])return;const S=cur.s||1;setL(box,p[cur.map][0]/100*inn.offsetWidth-box.clientWidth/2);setT(box,p[cur.map][1]/100*inn.offsetHeight-box.clientHeight/2)}
const hlx=()=>((34.1-D.maps.ane.lon0)/(D.maps.ane.lon1-D.maps.ane.lon0)*100).toFixed(1),hly=()=>((D.maps.ane.lat1-32.3)/(D.maps.ane.lat1-D.maps.ane.lat0)*100).toFixed(1);
function page(focusId){const mm=D.maps[cur.map],narrow=innerWidth<600;if(cur.k==null||cur.mapK!==cur.map){cur.k=narrow?1:0;cur.s=KS[cur.k]}cur.mapK=cur.map;
 const list=D.places.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>'<a class="pli" href="#/map/'+p.id+'" data-pl="'+p.id+'"><b>'+E(p.name)+'</b><small>'+E(p.events[0]?p.events[0].t:'')+'</small></a>').join('');
 C.view.innerHTML='<section class="page plpage">'+C.top()+'<p class="eyebrow">Map</p><h1 class="display sm">Places of the Bible</h1><p class="dim pldim">Tap a pin to see what happened there and who was there.</p>'
  +'<div class="pltabs" role="tablist">'+Object.entries(D.maps).map(([k,m])=>'<button class="chip'+(k===cur.map?' on':'')+'" data-pl-map="'+k+'" role="tab" aria-selected="'+(k===cur.map)+'">'+E(m.title)+'</button>').join('')+'</div>'+routeChips()
  +'<div class="plwrap"><div class="plmap" data-m="'+cur.map+'" tabindex="0" aria-label="'+E(mm.title)+' map"><div class="plin"><img src="art/map/'+cur.map+'-parchment.webp" srcset="art/map/'+cur.map+'-parchment.webp 1x, art/map/'+cur.map+'-parchment@2x.webp 2x" alt="Map of the '+E(mm.title)+'" draggable="false">'+(q=>'<img class="pllay" src="'+q+'.webp" srcset="'+q+'.webp 1x, '+q+'@2x.webp 2x" alt="" aria-hidden="true" draggable="false">')('art/map/'+cur.map+'-relief')+''+(q=>'<img class="pllay" src="'+q+'.webp" srcset="'+q+'.webp 1x, '+q+'@2x.webp 2x" alt="" aria-hidden="true" draggable="false">')('art/map/'+cur.map+'-rivers')+''+regionsHtml()+'<svg class="plrt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>'+pinsHtml()+'</div></div><div class="plctl"><button data-pl-z="1" aria-label="Zoom in">Zoom in</button><button data-pl-z="-1" aria-label="Zoom out">Zoom out</button><button data-pl-rc="1" aria-label="Recenter"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div></div>'
  +'<details class="pllegend"><summary>Legend</summary><p><i class="lg psc"></i> Place with a scene</p><p><i class="lg ppl"></i> Place</p><p><i class="lg cl">3</i> Several places: tap to zoom in</p><p><i class="lg rt"></i> Route: schematic, not the actual path</p><p><i class="lg st flag">1</i> Dashed station: site not certain</p><p><i class="lg st">1</i> Station, in order</p></details>'
  +'<details class="plinfo"><summary aria-label="About map accuracy">i</summary><p>The painted map is original to Living Word. Sites are placed by hand and are approximate; where Scripture does not say, the pin marks the region.</p></details></div>'
  +'<h2 class="h2">All places</h2><div class="plall">'+list+'</div></section>';
 sizeMap(false);const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');
 {/* 0.1.57: Legend and info live inside the map frame, scroll away with it, and close when the map leaves the screen */const wr=C.view.querySelector('.plwrap'),lgd=C.view.querySelector('.pllegend'),inf=C.view.querySelector('.plinfo');if(wr){if(lgd)wr.appendChild(lgd);if(inf)wr.appendChild(inf);if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(!document.body.contains(wr)){io.disconnect();return}es.forEach(e=>{if(e.intersectionRatio<.35){if(lgd)lgd.open=false;if(inf)inf.open=false}})},{threshold:[0,.35]});io.observe(wr)}wr.addEventListener('keydown',e=>{if(e.key==='Escape'&&lgd&&lgd.open){lgd.open=false;lgd.querySelector('summary').focus()}})}}
 if(focusId)focus(focusId,true);else recenter();PZ(box,Object.assign({ignore:'.plctl,.pllegend,.plinfo',setT:y=>setT(box,y)},PZO))}
function recenter(){const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!box)return;if((cur.s||1)!==1){cur.s=1;cur.k=0;sizeMap(false)}setL(box,(inn.offsetWidth-box.clientWidth)*(cur.map==='ane'?.62:.5));setT(box,(inn.offsetHeight-box.clientHeight)*(cur.map==='ane'?.55:.5))}
function nearAny(id){const inn=C.view.querySelector('.plin'),pe=inn&&inn.querySelector('.pin[data-pl="'+id+'"]');if(!pe||pe.hidden)return true;const px=pe.offsetLeft,py=pe.offsetTop,OF=1;/* review a3cd184: offsets inside .plmk are already map px * zoom */for(const o of inn.querySelectorAll('.pin:not([hidden]),.plcl')){if(o===pe)continue;if(Math.hypot(o.offsetLeft-px,o.offsetTop-py)*OF<22)return true}return false}
function highlightPlace(id){cur.hi=id;cur.solo=false;const pl=byId(id);if(!pl)return;const targetMap=pl.holy?'holy':'ane';if(cur.map!==targetMap){cur.map=targetMap;cur.k=null;cur.s=null;page(id)}
 const tryZoom=()=>{for(let t=0;t<5;t++){layoutPins();if(!nearAny(id))return true;if((cur.s||1)>=3.95)return false;cur.s=Math.min(4,(cur.s||1)*1.65);sizeMap(false)}return !nearAny(id)};
 if(!tryZoom()){cur.solo=true;layoutPins()}focus(id,true);layoutPins()}
export async function openPlaceCard(id){await load();openPlace(id)}
export async function placesRoute(p){await load();const pl=p[1]?byId(p[1]):null;cur.hi=pl?pl.id:null;cur.solo=false;if(pl){const tm=pl.holy?'holy':'ane';if(cur.map!==tm){cur.map=tm;cur.k=null;cur.s=null}}page(pl?pl.id:null);if(pl)highlightPlace(pl.id);scrollTo(0,0)}
document.addEventListener('click',e=>{const cl=e.target.closest('.plcl');if(cl&&D){e.preventDefault();clusterTap(cl);return}const rb=e.target.closest('[data-pl-rt]');if(rb&&D){cur.route=cur.route===rb.dataset.plRt?null:rb.dataset.plRt;C.view.querySelectorAll('[data-pl-rt]').forEach(x=>{x.classList.toggle('on',x.dataset.plRt===cur.route);x.setAttribute('aria-pressed',String(x.dataset.plRt===cur.route))});drawRoute();return}if(e.target.closest('[data-pl-rc]')){recenter();return}const a=e.target.closest('[data-pl],[data-pl-map],[data-pl-z]');if(!a||!D||!C)return;
 if(a.dataset.pl!==undefined){if(a.tagName==='A'){e.preventDefault();/* 0.1.67: a place link opens the map with that place highlighted in red, without opening its details */const id=a.dataset.pl,target='#/map/'+id;if(location.hash===target){cur.hi=id;cur.solo=false;highlightPlace(id)}else location.hash=target;return}if(cur.hi&&cur.hi!==a.dataset.pl){cur.hi=null;cur.solo=false;C.view.querySelectorAll('.pin.hi,.plcl.hi').forEach(x=>x.classList.remove('hi'))}openPlace(a.dataset.pl);return}
 if(a.dataset.plMap){e.preventDefault();const fid=a.dataset.plFocus;cur.map=a.dataset.plMap;const was=!document.getElementById('sheet').hidden;if(was)document.querySelector('#sheet [data-a=close]').click();setTimeout(()=>{if(!C.view.querySelector('.plpage')){location.hash='#/map';return}cur.k=null;cur.s=null;page(fid);if(fid)setTimeout(()=>openPlace(fid),80)},was?120:0);return}
 if(a.dataset.plZ){zoomBy(+a.dataset.plZ);return}if(0){const k=Math.max(0,Math.min(KS.length-1,cur.k+(+a.dataset.plZ)));if(k===cur.k)return;cur.k=k;sizeMap(true)}});
const ROLE=['born','from','lived','ruled','event','died','buried'],RL={born:'Born',from:'From',lived:'Lived',ruled:'Ruled',event:'Event',died:'Died',buried:'Buried'};
export async function placesForPerson(id){await load();const pe=PP&&PP.people.find(x=>x.personId===id);if(pe){const seen=new Set();const L=pe.places.slice().sort((a,b)=>ROLE.indexOf(a.role)-ROLE.indexOf(b.role)).filter(x=>{const k=x.role+x.placeId;if(seen.has(k)||!byId(x.placeId))return false;seen.add(k);return true});
 return L.length?'<h2 class="h2">Places</h2><p class="dim tiny">Where Scripture places '+E(pe.name)+'. Tap one to see it on the Map.</p><div class="chips pplc">'+L.map(x=>'<a class="chip plrole" href="#/map/'+x.placeId+'"><small>'+RL[x.role]+'</small> '+E(byId(x.placeId).name)+(x.certainty==='uncertain'?' (which one is uncertain)':'')+'</a>').join('')+'</div>':''}
 const ps=D.places.filter(p=>p.people.includes(id));return ps.length?'<h2 class="h2">Places</h2><div class="chips pplc">'+ps.map(p=>'<a class="chip" href="#/map/'+p.id+'">'+E(p.name)+'</a>').join('')+'</div>':''}
export async function placesForScene(id){await load();return D.places.filter(p=>p.scenes.includes(id)).map(p=>({id:p.id,name:p.name}))}

/* 0.1.42 map pass: clusters, collision-aware labels, routes, regions, pan and pinch */
const PZO={getZ:()=>cur.s,setZ:(z,cx,cy)=>{const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!box)return;z=Math.max(1,Math.min(4,z));if(Math.abs(z-cur.s)<.001)return;const r=box.getBoundingClientRect();const fx=cx==null?.5:(cx-r.left)/r.width,fy=cy==null?.5:(cy-r.top)/r.height;const s0=cur.s||1;const rx=(sL(box)+fx*box.clientWidth)/inn.offsetWidth,ry=(sT(box)+fy*box.clientHeight)/inn.offsetHeight;cur.s=z;cur.k=z<1.35?0:z<2.15?1:z<3.3?2:3;sizeMap(false);setL(box,rx*inn.offsetWidth-fx*box.clientWidth);setT(box,ry*inn.offsetHeight-fy*box.clientHeight);box.classList.add('gest');clearTimeout(cur.zt);cur.zt=setTimeout(()=>{box.classList.remove('gest');if(box.isConnected){inn.dataset.z=cur.k;box.dataset.z=cur.k;layoutPins();drawRoute()}},160)}};
function zoomBy(d){const z=Math.max(1,Math.min(4,cur.s*Math.pow(1.6,d)));if(Math.abs(z-cur.s)<.01)return false;tweenZ(PZO,z);return true}
function clusterTap(cl){const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');const fx=+cl.dataset.cx,fy=+cl.dataset.cy;
 if(cur.s<3.95){cur.s=Math.min(4,cur.s*1.7);sizeMap(false);setL(box,fx*inn.offsetWidth-box.clientWidth/2);setT(box,fy*inn.offsetHeight-box.clientHeight/2);applyT();layoutPins()}
 else{const ids=cl.dataset.ids.split(',');C.openSheet('<p class="eyebrow">Places here</p><h2 class="display sm pln">'+ids.length+' places</h2><div class="plall">'+ids.map(id=>{const p=byId(id);return '<button type="button" class="pli" data-pl="'+id+'" style="width:100%;text-align:left"><b>'+E(p.name)+'</b><small>'+E(p.events[0]?p.events[0].t:'')+'</small></button>'}).join('')+'</div>')}}
function layoutPins(){const inn=C.view.querySelector('.plin');if(!inn||!D)return;const ZS=1,W=inn.offsetWidth,H=inn.offsetHeight;if(!W)return;const bx=inn.closest('.plmap').getBoundingClientRect(),ir=inn.getBoundingClientRect(),scf=1;const VL=Math.max(0,(bx.left-ir.left)/scf),VR=Math.min(W,(bx.right-ir.left)/scf);/* 0.1.45 visible frame */inn.querySelectorAll('.plcl').forEach(e=>e.remove());
 const z=cur.k,m=cur.map;const P=[...inn.querySelectorAll('.pin')].map(e=>{const p=byId(e.dataset.pl);return {e,p,x:p[m][0]/100*W,y:p[m][1]/100*H,pr:((p.scenes||[]).length?0:10)+p.tier}}).sort((a,b)=>a.pr-b.pr);
 const soloId=cur.solo?cur.hi:null;const used=new Set();let G=[];for(const a of P){if(used.has(a))continue;const g=[a];used.add(a);if(!cur.hi||a.p.id!==cur.hi){for(const b of P){if(!used.has(b)&&(!cur.hi||b.p.id!==cur.hi)&&Math.hypot(a.x-b.x,a.y-b.y)<22){g.push(b);used.add(b)}}}G.push(g)}
 const cen=g=>[g.reduce((s,x)=>s+x.x,0)/g.length,g.reduce((s,x)=>s+x.y,0)/g.length];for(let it=0,ch=true;ch&&it<30;it++){ch=false;for(let i=0;i<G.length&&!ch;i++)for(let j=i+1;j<G.length;j++){const a=cen(G[i]),b=cen(G[j]),ra=G[i].length>1?17:11,rb=G[j].length>1?17:11;const isHiG=g=>soloId&&g.length===1&&g[0].p.id===soloId;if(!isHiG(G[i])&&!isHiG(G[j])&&Math.hypot(a[0]-b[0],a[1]-b[1])<ra+rb+2&&(G[i].length>1||G[j].length>1)){G[i]=G[i].concat(G[j]);G.splice(j,1);ch=true;break}}}
 const placed=[];const hit=r=>placed.some(q=>!(r[2]<=q[0]||r[0]>=q[2]||r[3]<=q[1]||r[1]>=q[3]));
 for(const g of G){g.forEach(x=>{x.e.hidden=g.length>1;x.e.classList.remove('ll','lr','nl','hi');if(cur.hi&&x.p.id===cur.hi&&g.length===1)x.e.classList.add('hi')});
  if(g.length>1){const cx=g.reduce((s,x)=>s+x.x,0)/g.length,cy=g.reduce((s,x)=>s+x.y,0)/g.length;const b=document.createElement('button');const hasHi=cur.hi&&g.some(x=>x.p.id===cur.hi);b.className='plcl'+(hasHi?' hi':'');b.type='button';b.style.left=(cx/W*100)+'%';b.style.top=(cy/H*100)+'%';b.textContent=String(g.length);if(hasHi){const hp=byId(cur.hi);if(hp){const sp=document.createElement('span');sp.className='plcl-lb';sp.textContent=hp.name;b.appendChild(sp)}}b.dataset.ids=g.map(x=>x.p.id).join(',');b.dataset.cx=cx/W;b.dataset.cy=cy/H;b.setAttribute('aria-label',g.length+' places: '+g.map(x=>x.p.name).join(', ')+'. Tap to zoom in');inn.appendChild(b);placed.push([cx-16,cy-16,cx+16,cy+16])}
  else placed.push([g[0].x-10,g[0].y-10,g[0].x+10,g[0].y+10])}
 for(const g of G){if(g.length>1)continue;const x=g[0],p=x.p;const isHi=cur.hi&&p.id===cur.hi;const show=isHi||z>=2||p.tier===1||(p.scenes||[]).length||(z>=1&&p.tier<=2);if(!show){x.e.classList.add('nl');continue}
  const w=Math.ceil(p.name.length*6.6+10),h=18;let ok=null;
  for(const [t,lx] of [[LAB[p.id]==='l'?'ll':'lr',0],[LAB[p.id]==='l'?'lr':'ll',0]]){const X=t==='lr'?x.x+11:x.x-11-w,r=[X,x.y-h/2,X+w,x.y+h/2];if(r[0]<Math.max(2,VL+2)||r[2]>Math.min(W-2,VR-2)||r[1]<2||r[3]>H-2)continue;/* 0.1.45: pin labels stay inside the visible frame */if(hit(r))continue;ok=[t,r];break}
  if(ok){x.e.classList.add(ok[0]);placed.push(ok[1])}else if(isHi){x.e.classList.add(LAB[p.id]==='l'?'ll':'lr')}else x.e.classList.add('nl')}
 inn.querySelectorAll('.pin,.plcl').forEach(e=>{const sel=e.classList.contains('pin')&&e.dataset.pl===cur.hi;e.classList.toggle('dim',!!cur.hi&&!sel)});
 /* 0.1.45: region labels in priority order (disputed first, then by tier); a label may shift up or down to clear pins; disputed labels are shown even if they still touch something */
 
 const regs=[...inn.querySelectorAll('.plreg')].filter(e=>getComputedStyle(e).display!=='none').sort((a,b)=>(b.classList.contains('disp')-a.classList.contains('disp'))||((+a.dataset.z)-(+b.dataset.z)));
 regs.forEach(e=>{const ow=e.offsetWidth,oh=e.offsetHeight;e.style.marginLeft='';e.style.marginTop='';e.hidden=false;
  const mk=dy=>{const r=[e.offsetLeft*ZS-ow/2,e.offsetTop*ZS-oh/2+dy,e.offsetLeft*ZS+ow/2,e.offsetTop*ZS+oh/2+dy];const dx=r[0]<VL+2?VL+2-r[0]:(r[2]>VR-2?VR-2-r[2]:0);/* 0.1.45: clamp to the visible part of the map; hide a label wider than the visible frame */if(r[2]-r[0]>VR-VL-4){return r}if(dx){e.style.marginLeft=(dx/ZS)+'px';r[0]+=dx;r[2]+=dx}return r};
  if(ow>VR-VL-4){e.hidden=true;return}let done=false;for(const dy of [0,-16,16,-32,32,-48,48]){const r=mk(dy);if(!hit(r)){if(dy)e.style.marginTop=(dy/ZS)+'px';placed.push(r);done=true;break}}
  if(!done){const r=mk(0);if(e.classList.contains('disp'))placed.push(r);else e.hidden=true}});
 /* 0.1.45: measure on screen and keep every visible region label inside the visible frame (shift it in, or hide it if wider than the frame) */
 {const mb=inn.closest('.plmap').getBoundingClientRect(),ib=inn.getBoundingClientRect(),k=1;
  inn.querySelectorAll('.plreg').forEach(e=>{if(e.hidden||getComputedStyle(e).display==='none'||!e.offsetWidth)return;const r=e.getBoundingClientRect();let dx=0;
   if(r.width>mb.width-6){e.hidden=true;return}
   if(r.bottom<=mb.top||r.top>=mb.bottom||r.right<=mb.left||r.left>=mb.right)return;if(r.left<mb.left+2)dx=(mb.left+2-r.left)/k;else if(r.right>mb.right-2)dx=(mb.right-2-r.right)/k;
   if(dx)e.style.marginLeft=((parseFloat(e.style.marginLeft)||0)+dx)+'px';
   /* 0.1.47: same for the top and bottom edges */
   const q=e.getBoundingClientRect();let dy=0;
   if(q.height>mb.height-6){e.hidden=true;return}
   if(q.top<mb.top+2)dy=(mb.top+2-q.top)/k;else if(q.bottom>mb.bottom-2)dy=(mb.bottom-2-q.bottom)/k;
   if(dy)e.style.marginTop=((parseFloat(e.style.marginTop)||0)+dy)+'px'})}
 /* 0.1.47: pin labels partly past the visible top or bottom edge are hidden (the pin stays) */
 {const mb=inn.closest('.plmap').getBoundingClientRect();
  inn.querySelectorAll('.pin').forEach(pe=>{const lb=pe.querySelector('span');if(!lb||!lb.offsetWidth||getComputedStyle(lb).display==='none')return;const r=lb.getBoundingClientRect();
   if(r.left<mb.right&&r.right>mb.left&&r.bottom>mb.top&&r.top<mb.bottom&&(r.top<mb.top+1||r.bottom>mb.bottom-1))pe.classList.add('nl')});
  /* review 3a93928: pin labels crossing the visible left/right edge flip to the other side if that side fits, else hide (the pin stays) */
  const inX=r=>r.left>=mb.left+1&&r.right<=mb.right-1;
  inn.querySelectorAll('.pin').forEach(pe=>{const lb=pe.querySelector('span');if(!lb||!lb.offsetWidth||getComputedStyle(lb).display==='none')return;let r=lb.getBoundingClientRect();
   if(!(r.left<mb.right&&r.right>mb.left&&r.bottom>mb.top&&r.top<mb.bottom)||inX(r))return;
   const a=pe.classList.contains('ll')?'ll':'lr',o=a==='ll'?'lr':'ll';pe.classList.remove(a);pe.classList.add(o);r=lb.getBoundingClientRect();
   if(!inX(r)){pe.classList.remove(o);pe.classList.add(a);if(!pe.classList.contains('hi'))pe.classList.add('nl');else{const pr=pe.getBoundingClientRect();if(pr.right<mb.left||pr.left>mb.right)pe.classList.add('nl')}}})}
/* review 3a93928: a dimmed cluster sitting on the selected pin or its label moves off them (down, up, right, left), staying inside the visible frame */
 {const hp=inn.querySelector('.pin.hi');if(hp){const mb=inn.closest('.plmap').getBoundingClientRect(),ZS2=1;const hr=hp.querySelector('i').getBoundingClientRect(),ls=hp.querySelector('span'),lr=getComputedStyle(ls).display!=='none'?ls.getBoundingClientRect():hr;
  const box={left:Math.min(hr.left,lr.left)-4,right:Math.max(hr.right,lr.right)+4,top:Math.min(hr.top,lr.top)-4,bottom:Math.max(hr.bottom,lr.bottom)+4};
  const ov=r=>!(r.right<=box.left||r.left>=box.right||r.bottom<=box.top||r.top>=box.bottom);
  const others=[...inn.querySelectorAll('.plcl')].map(e=>e.getBoundingClientRect()).concat([...inn.querySelectorAll('.pin')].filter(e=>!e.hidden).flatMap(e=>{const a=[e.querySelector('i').getBoundingClientRect()];const sp=e.querySelector('span');if(sp&&getComputedStyle(sp).display!=='none')a.push(sp.getBoundingClientRect());return a}));
  inn.querySelectorAll('.plcl').forEach(c=>{let r=c.getBoundingClientRect();if(!ov(r))return;const self=others.findIndex(q=>Math.abs(q.left-r.left)<.5&&Math.abs(q.top-r.top)<.5);if(self>=0)others.splice(self,1);const w=r.width,h=r.height;
   const cands=[[0,box.bottom-r.top],[0,box.top-r.bottom],[box.right-r.left,0],[box.left-r.right,0]];
   for(const [dx,dy] of cands){const n={left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy};if(n.left<mb.left+2||n.right>mb.right-2||n.top<mb.top+2||n.bottom>mb.bottom-2)continue;if(others.some(q=>!(n.right+3<=q.left||n.left-3>=q.right||n.bottom+3<=q.top||n.top-3>=q.bottom)))continue;
    c.style.marginLeft=((parseFloat(c.style.marginLeft)||0)+dx/ZS2)+'px';c.style.marginTop=((parseFloat(c.style.marginTop)||0)+dy/ZS2)+'px';const k=others.findIndex(q=>Math.abs(q.left-r.left)<.5&&Math.abs(q.top-r.top)<.5);if(k>=0)others[k]=n;break}})}}
 /* review a3cd184: if a region label under the selected pill found no free spot, move one dimmed cluster that blocks the label's spot just right of the pill (keeping it off the pill), then retry */
 {const hp=inn.querySelector('.pin.hi span');if(hp&&getComputedStyle(hp).display!=='none'){const pr=hp.getBoundingClientRect(),mb=inn.closest('.plmap').getBoundingClientRect(),k=1;
  const ov=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
  const inb=n=>n.left>=mb.left+2&&n.right<=mb.right-2&&n.top>=mb.top+2&&n.bottom<=mb.bottom-2;
  const pad=(n,p)=>({left:n.left-p,right:n.right+p,top:n.top-p,bottom:n.bottom+p});
  const items=()=>[...inn.querySelectorAll('.pin,.plcl,.plreg')].filter(o=>!o.hidden&&getComputedStyle(o).display!=='none').flatMap(o=>{if(o.classList.contains('pin')){const a=[[o,o.querySelector('i').getBoundingClientRect()]];const s=o.querySelector('span');if(s&&getComputedStyle(s).display!=='none')a.push([o,s.getBoundingClientRect()]);return a}return [[o,o.getBoundingClientRect()]]});
  inn.querySelectorAll('.plreg').forEach(e=>{if(e.hidden||getComputedStyle(e).display==='none'||!e.offsetWidth)return;const r=e.getBoundingClientRect();if(!ov(r,pr))return;
   const hiI=inn.querySelector('.pin.hi i'),hir=hiI?hiI.getBoundingClientRect():pr;const dx0=Math.max(pr.right,hir.right)+4-r.left;if(dx0<=0)return;
   for(const dy of [0,-3,3,-6,6,-9,9,-12,12,-16,16]){const t={left:r.left+dx0,right:r.right+dx0,top:r.top+dy,bottom:r.bottom+dy};if(!inb(t)||ov(t,pr))continue;
    const IT=items();const blockers=[...new Set(IT.filter(([o,q])=>o!==e&&ov(pad(t,2),q)).map(([o])=>o))];
    if(blockers.length!==1||!blockers[0].classList.contains('plcl')||blockers[0].classList.contains('hi'))continue;
    const c=blockers[0],cr=c.getBoundingClientRect();let moved=false;
    const others=IT.filter(([o])=>o!==c&&o!==e).map(([,q])=>q);
    for(let cy=-60;cy<=60&&!moved;cy+=4)for(let cx=-60;cx<=60&&!moved;cx+=4){if(!cx&&!cy)continue;const n={left:cr.left+cx,right:cr.right+cx,top:cr.top+cy,bottom:cr.bottom+cy};
     if(!inb(n)||ov(pad(n,3),t)||ov(pad(n,3),pr)||others.some(q=>ov(pad(n,3),q)))continue;
     c.style.marginLeft=((parseFloat(c.style.marginLeft)||0)+cx/k)+'px';c.style.marginTop=((parseFloat(c.style.marginTop)||0)+cy/k)+'px';moved=true}
    if(!moved)continue;
    e.style.marginLeft=((parseFloat(e.style.marginLeft)||0)+dx0/k)+'px';if(dy)e.style.marginTop=((parseFloat(e.style.marginTop)||0)+dy/k)+'px';break}})}
 }
 /* review ca4e4f7: a region label under the selected place pill (disputed labels are kept even when they touch) moves up or down off the pill if a free spot exists */
 {const hp=inn.querySelector('.pin.hi span');if(hp&&getComputedStyle(hp).display!=='none'){const pr=hp.getBoundingClientRect(),mb=inn.closest('.plmap').getBoundingClientRect(),k=1;
  const ov=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
  const others=[...inn.querySelectorAll('.pin')].filter(e=>!e.hidden).flatMap(e=>{const a=[e.querySelector('i').getBoundingClientRect()];const sp=e.querySelector('span');if(sp&&sp!==hp&&getComputedStyle(sp).display!=='none')a.push(sp.getBoundingClientRect());return a}).concat([...inn.querySelectorAll('.plcl')].map(e=>e.getBoundingClientRect()));
  inn.querySelectorAll('.plreg').forEach(e=>{if(e.hidden||getComputedStyle(e).display==='none'||!e.offsetWidth)return;const r=e.getBoundingClientRect();if(!ov(r,pr))return;
   const regs=[...inn.querySelectorAll('.plreg')].filter(o=>o!==e&&!o.hidden&&getComputedStyle(o).display!=='none').map(o=>o.getBoundingClientRect());
   const C=REGC||(REGC=(()=>{const C=[];for(let dy=-60;dy<=60;dy+=3)for(let dx=-90;dx<=90;dx+=3)if(dx||dy)C.push([dx,dy]);return C.sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]))})());/* review a3cd184 smoothness: same candidate order, built once */for(const [dx,dy] of C){const n={left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy};if(n.left<mb.left+2||n.right>mb.right-2)continue;
    if(n.top<mb.top+2||n.bottom>mb.bottom-2)continue;if(ov(n,pr))continue;
    if(others.concat(regs).some(q=>ov({left:n.left-2,right:n.right+2,top:n.top-2,bottom:n.bottom+2},q)))continue;
    e.style.marginTop=((parseFloat(e.style.marginTop)||0)+dy/k)+'px';if(dx)e.style.marginLeft=((parseFloat(e.style.marginLeft)||0)+dx/k)+'px';break}})}
 }
}
/* 0.1.44: keep labels inside the map edges */
let REG={},RM=null,REGC=null;/* 0.1.43: engraved region, river and sea labels from Ezra's maps pack (data/map-regions.json, built from map-features.json) */
function regionsHtml(){const m=cur.map,mm=D.maps[m];return (REG[m]||[]).map(r=>{const q=proj(mm,r.lat,r.lon);return q?'<span class="plreg k-'+E(r.kind)+(r.kind==='river'?' riv':'')+(r.disputed?' disp':'')+'" data-z="'+r.minZoom+'" style="left:'+q[0]+'%;top:'+q[1]+'%">'+E(r.text)+(r.disputed?'<small>disputed</small>':'')+'</span>':''}).join('')}
function routeChips(){if(!RT||!RT.routes)return '';return '<div class="plroutes" role="group" aria-label="Routes"><span class="dim tiny">Routes</span>'+RT.routes.map(r=>'<button class="chip'+(cur.route===r.id?' on':'')+'" data-pl-rt="'+r.id+'" aria-pressed="'+(cur.route===r.id)+'">'+E(r.title)+'</button>').join('')+'</div>'}
function drawRoute(){const sv=C.view.querySelector('.plrt'),inn=C.view.querySelector('.plin');if(!sv)return;sv.innerHTML='';inn.querySelectorAll('.plst').forEach(e=>e.remove());inn.parentElement.querySelectorAll('.plrtnote').forEach(e=>e.remove());const r=cur.route&&RT&&RT.routes.find(x=>x.id===cur.route);if(!r)return;const m=cur.map;
 const rm=RM&&RM.routes.find(x=>x.id===r.id);
 if(rm){const at=s=>s.maps&&s.maps[m]&&!s.maps[m].offMap&&s.maps[m].pct;const byN={};rm.stops.forEach(s=>byN[s.n]=s);
  if(rm.drawLine!==false)(rm.legs||[]).forEach(l=>{if(!l.draw)return;const a=at(byN[l.from]||{}),b=at(byN[l.to]||{});if(!a||!b)return;const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',a[0]);ln.setAttribute('y1',a[1]);ln.setAttribute('x2',b[0]);ln.setAttribute('y2',b[1]);ln.setAttribute('vector-effect','non-scaling-stroke');sv.appendChild(ln)});
  const seen={};rm.stops.forEach(s=>{const q=at(s);if(!q)return;const k=q[0]+','+q[1];if(seen[k]){seen[k].textContent+=','+s.n;return}const p=byId(s.placeId);const b=document.createElement('button');b.className='plst'+(s.flag?' flag':'')+(s.regionStop?' reg':'');b.type='button';if(p)b.dataset.pl=p.id;b.style.left=q[0]+'%';b.style.top=q[1]+'%';b.textContent=String(s.n);b.setAttribute('aria-label','Stop '+s.n+': '+(p?p.name:s.placeId)+(s.flag?' ('+String(s.flag).replace(/-/g,' ')+')':''));seen[k]=b;inn.appendChild(b)});
  const nt=document.createElement('p');nt.className='plrtnote';nt.textContent=rm.drawLine===false?'Numbered stations only; many sites are unknown.':'Route lines are schematic, not the actual path.';inn.parentElement.appendChild(nt);return}
 const pts=r.stops.map(s=>{const p=byId(s.placeId);return p&&p[m]?{n:s.n,x:p[m][0],y:p[m][1],p}:null}).filter(Boolean);
 if(r.drawLine&&pts.length>1){const pl=document.createElementNS('http://www.w3.org/2000/svg','polyline');pl.setAttribute('points',pts.map(q=>q.x+','+q.y).join(' '));pl.setAttribute('vector-effect','non-scaling-stroke');sv.appendChild(pl)}
 const seen=new Set();pts.forEach(q=>{const k=q.x+','+q.y;if(seen.has(k))return;seen.add(k);const b=document.createElement('button');b.className='plst';b.type='button';b.dataset.pl=q.p.id;b.style.left=q.x+'%';b.style.top=q.y+'%';b.textContent=String(q.n);b.setAttribute('aria-label','Stop '+q.n+': '+q.p.name);inn.appendChild(b)})}
addEventListener('resize',()=>{if(C&&C.view.querySelector('.plmap'))layoutPins()});
/* 0.1.45: after a pan, re-place labels inside the visible part of the map */let LST=0;document.addEventListener('scroll',e=>{const t=e.target;if(!C||!(t instanceof Element)||!t.classList.contains('plmap'))return;clearTimeout(LST);LST=setTimeout(()=>{if(t.isConnected)layoutPins()},120)},true);

/* map transform layer: follow programmatic and wheel scrolling */document.addEventListener('scroll',e=>{const t=e.target;if(t instanceof Element&&t.classList.contains('plmap')&&C)applyT()},{capture:true,passive:true});
