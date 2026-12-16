/* Places: painted map of the ancient Near East with tappable sites. Map art and data are original/public domain (see CREDITS.md). */
let C=null,D=null,cur={map:'ane',k:null};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KS=[1,1.7,2.6,4];
const LAB={jerusalem:'l',gibeon:'l',bethel:'l',jericho:'l',elah:'l',lachish:'l',ashdod:'l',gaza:'l',beersheba:'l',joppa:'l',caesarea:'l',megiddo:'l',carmel:'l',shiloh:'l',samaria:'l',tyre:'l',sidon:'l',ephesus:'l',patmos:'l',troas:'l',athens:'l',corinth:'l',thessalonica:'l',philippi:'r',alexandria:'l',memphis:'l',on:'r',goshen:'r',nazareth:'l',cana:'r',tabor:'r',gilboa:'r',dothan:'l',nebo:'r',hebron:'r',sodom:'r',engedi:'r',bethlehem:'r','dead-sea':'r',jordan:'r',galilee:'r',capernaum:'r'};
export const initPlaces=ctx=>{C=ctx};
const load=async()=>D||(D=await (await fetch('data/places.json')).json());
const nm=id=>(C.people().find(p=>p.id===id)||{}).name||id;
const byId=id=>D.places.find(p=>p.id===id);
function sheetHtml(p){
 const ev=p.events.map(e=>{const[b,c,v]=e.r.split('/');const sc=C.sceneFor(b,+c);return '<li><a href="#/read/'+e.r+'">'+E(C.refLabel(b,c,v))+'</a> '+E(e.t)+(sc&&sc.status==='ready'?' <a class="plsc" href="#/scene/'+sc.id+'">Watch the scene</a>':'')+'</li>'}).join('');
 const ss=p.scenes.map(id=>C.SCENES().find(s=>s.id===id)).filter(Boolean).map(s=>'<a class="btn gold" href="#/scene/'+s.id+'">Watch: '+E(s.title)+'</a>').join('');
 const pp=p.people.map(id=>'<a class="chip plp" href="#/person/'+id+'">'+E(nm(id))+'</a>').join('');
 return '<p class="eyebrow">'+(p.tier===1?'Key place':'Place')+'</p><h2 class="display sm pln">'+E(p.name)+'</h2><p class="pld">'+E(p.desc)+'</p>'+(ss?'<div class="row">'+ss+'</div>':'')
  +(ev?'<h3 class="h2">What happened here</h3><ul class="plev">'+ev+'</ul>':'')+(pp?'<h3 class="h2">People</h3><div class="chips plpp">'+pp+'</div>':'')
  +((cur.map==='ane'&&p.holy)?'<div class="row"><button class="btn" data-pl-map="holy" data-pl-focus="'+p.id+'">Show on the Holy Land map</button></div>':'');
}
function openPlace(id){const p=byId(id);if(!p)return;C.openSheet(sheetHtml(p))}
function pinsHtml(){const m=cur.map;return D.places.filter(p=>p[m]).map(p=>'<button class="pin t'+p.tier+(p.holy&&p.id!=='jerusalem'?' hl':'')+' '+(LAB[p.id]==='l'?'ll':'lr')+'" data-pl="'+p.id+'" style="left:'+p[m][0]+'%;top:'+p[m][1]+'%" aria-label="'+E(p.name)+'"><i></i><span>'+E(p.name)+'</span></button>').join('')}
function sizeMap(keep){const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!box)return;const mm=D.maps[cur.map];const cw=box.clientWidth||360;const base=cur.map==='holy'?Math.min(cw,Math.round(cw>600?560:cw)):cw;const w=Math.round(base*KS[cur.k]);
 const cx=(box.scrollLeft+box.clientWidth/2)/(inn.offsetWidth||1),cy=(box.scrollTop+box.clientHeight/2)/(inn.offsetHeight||1);
 inn.style.width=w+'px';inn.style.aspectRatio=mm.w+'/'+mm.h;inn.dataset.z=cur.k;box.dataset.z=cur.k;
 if(keep){box.scrollLeft=cx*inn.offsetWidth-box.clientWidth/2;box.scrollTop=cy*inn.offsetHeight-box.clientHeight/2}}
function focus(id,instant){const p=byId(id),box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');if(!p||!p[cur.map])return;box.scrollTo({left:p[cur.map][0]/100*inn.offsetWidth-box.clientWidth/2,top:p[cur.map][1]/100*inn.offsetHeight-box.clientHeight/2,behavior:instant?'auto':'smooth'})}
const hlx=()=>((34.1-D.maps.ane.lon0)/(D.maps.ane.lon1-D.maps.ane.lon0)*100).toFixed(1),hly=()=>((D.maps.ane.lat1-32.3)/(D.maps.ane.lat1-D.maps.ane.lat0)*100).toFixed(1);
function page(focusId){const mm=D.maps[cur.map],narrow=innerWidth<600;if(cur.k==null||cur.mapK!==cur.map)cur.k=cur.map==='ane'?(narrow?1:0):(narrow?1:0);cur.mapK=cur.map;
 const list=D.places.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>'<a class="pli" href="#/places/'+p.id+'" data-pl="'+p.id+'"><b>'+E(p.name)+'</b><small>'+E(p.events[0]?p.events[0].t:'')+'</small></a>').join('');
 C.view.innerHTML='<section class="page plpage">'+C.top()+'<p class="eyebrow">Maps</p><h1 class="display sm">Places of the Bible</h1><p class="dim pldim">Tap a pin to see what happened there and who was there.</p>'
  +'<div class="pltabs" role="tablist">'+Object.entries(D.maps).map(([k,m])=>'<button class="chip'+(k===cur.map?' on':'')+'" data-pl-map="'+k+'" role="tab" aria-selected="'+(k===cur.map)+'">'+E(m.title)+'</button>').join('')+'<span class="plz"><button class="btn sm" data-pl-z="-1" aria-label="Zoom out">−</button><button class="btn sm" data-pl-z="1" aria-label="Zoom in">+</button></span></div>'
  +'<div class="plmap" data-m="'+cur.map+'" tabindex="0" aria-label="'+E(mm.title)+' map"><div class="plin"><img src="'+mm.img+'" alt="Painted map of the '+E(mm.title)+'" draggable="false">'+pinsHtml()+(cur.map==='ane'?'<button class="plhlb" data-pl-map="holy" style="left:'+hlx()+'%;top:'+hly()+'%">Holy Land</button>':'')+'</div></div>'
  +'<p class="dim tiny">Painted map is original to Living Word. Sites are placed by hand and are approximate; where Scripture does not say, the pin marks the region.</p>'
  +'<h2 class="h2">All places</h2><div class="plall">'+list+'</div></section>';
 sizeMap(false);const box=C.view.querySelector('.plmap'),inn=C.view.querySelector('.plin');
 if(focusId)focus(focusId,true);else{box.scrollLeft=(inn.offsetWidth-box.clientWidth)*(cur.map==='ane'?.62:.5);box.scrollTop=(inn.offsetHeight-box.clientHeight)*(cur.map==='ane'?.55:.5)}}
export async function placesRoute(p){await load();if(!C.view.querySelector('.plpage')||p[1]===undefined)page(p[1]&&byId(p[1])&&byId(p[1])[cur.map]?p[1]:null);else page(p[1]);if(p[1]&&byId(p[1])){const pl=byId(p[1]);if(!pl[cur.map]){cur.map=pl.holy?'holy':'ane';page(p[1])}setTimeout(()=>openPlace(p[1]),60)}scrollTo(0,0)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-pl],[data-pl-map],[data-pl-z]');if(!a||!D||!C)return;
 if(a.dataset.pl!==undefined){if(a.tagName==='A')e.preventDefault();openPlace(a.dataset.pl);return}
 if(a.dataset.plMap){e.preventDefault();const fid=a.dataset.plFocus;cur.map=a.dataset.plMap;const was=!document.getElementById('sheet').hidden;if(was)document.querySelector('#sheet [data-a=close]').click();setTimeout(()=>{if(!C.view.querySelector('.plpage')){location.hash='#/places';return}cur.k=null;page(fid);if(fid)setTimeout(()=>openPlace(fid),80)},was?120:0);return}
 if(a.dataset.plZ){const k=Math.max(0,Math.min(KS.length-1,cur.k+(+a.dataset.plZ)));if(k===cur.k)return;cur.k=k;sizeMap(true)}});
export async function placesForPerson(id){await load();const ps=D.places.filter(p=>p.people.includes(id));return ps.length?'<h2 class="h2">Places</h2><div class="chips pplc">'+ps.map(p=>'<a class="chip" href="#/places/'+p.id+'">'+E(p.name)+'</a>').join('')+'</div>':''}
export async function placesForScene(id){await load();return D.places.filter(p=>p.scenes.includes(id)).map(p=>({id:p.id,name:p.name}))}
