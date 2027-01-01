/* Family Tree redesign (focus view). Uses only data/chrono.json tree, data/family-tree/*.json and People data. */
const P2=true;/* P2 features: lineage ribbon, generation scrubber, mini-map */
let C=null,D=null,ML=null,PE=null,CAT={},MORE={},FULL={};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const j=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()});
async function load(){if(D)return;
 const [d,ml,pe,cat,ex,ix]=await Promise.all([j('data/chrono.json'+new URL(import.meta.url).search),j('data/family-tree/messiah-line.json').catch(()=>null),j('data/family-tree/person-eras.json').catch(()=>null),j('data/people/catalog.json').catch(()=>[]),j('data/people/extras.json').catch(()=>({})),j('data/people/index.json').catch(()=>[])]);IDX=new Set(ix.map(x=>x.id));
 D=d;ML=ml;PE=pe;cat.forEach(c=>CAT[c.id]=c);EX=ex||{};
 const N=D.tree.nodes;BY={};N.forEach(n=>BY[n.id]=n);
 PAR={};KID={};SIDE={};REL={};
 D.tree.edges.forEach(([a,b,k])=>{if(!BY[a]||!BY[b])return;REL[a]??=[];REL[b]??=[];REL[a].push(b);REL[b].push(a);
  if(k==='s'){(SIDE[a]??=[]).push(b);(SIDE[b]??=[]).push(a);return}
  (KID[a]??=[]).push({id:b,k});(PAR[b]??=[]).push({id:a,k})});
 // messianic line: nodes named in the Matthew 1 / Luke 3 genealogy data
 MSG=new Set();if(ML)['matthew','luke'].forEach(k=>((ML[k]||{}).entries||[]).forEach(e=>{if(e.treeNodeId&&BY[e.treeNodeId])MSG.add(e.treeNodeId)}));
 PEBY={};if(PE&&Array.isArray(PE.people))PE.people.forEach(x=>{PEBY[x.personId]=x});
 const ps=[...new Set(N.map(n=>n.p).filter(Boolean))];
 await Promise.all(ps.map(async p=>{if(IDX.has(p)){try{FULL[p]=await j('data/people/'+p+'.json')}catch(e){}}else{const L=/[A-Z]/.test(p[0])?p[0].toUpperCase():'A';
   if(!MORE[L])MORE[L]=j('data/people/more/'+L+'.json').catch(()=>({}));const m=await MORE[L];if(m[p])FULL[p]=m[p]}}));
}
let IDX=new Set(),EX={},BY={},PAR={},KID={},SIDE={},REL={},MSG=new Set(),PEBY={};
const mono=n=>{const w=String(n).replace(/[^A-Za-zÀ-ÿ ]/g,'').split(/\s+/).filter(x=>x&&!/^(the|of)$/i.test(x));return ((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};
/* Tree portraits are primary portraits only; people without one keep their initials. */
const PRIMARY_PORTRAITS=new Set(["aaron","abraham","adam","benjamin","daniel","david","elijah","enos","eve","ham","hams-wife","isaac","isaiah","jacob","japheth","japheths-wife","jesus","john","joseph","judah","mary","miriam","moses","noah","noahs-wife","paul","peter","pharaoh","reuben","sarah","shem","shems-wife"]);
function portrait(n){const p=n.p;return p&&PRIMARY_PORTRAITS.has(p)?'art/people/'+p+'.jpg':null}
function roleOf(n){const c=CAT[n.p]||{};const s=((c.role||'')+' '+(c.title||'')+' '+(c.label||'')).toLowerCase();
 if(/\bking\b/.test(s))return 'king';if(/\bprophet(ess)?\b/.test(s))return 'prophet';if(/woman of faith/.test(s))return 'faith';return null}
const ROLE_SVG={king:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4z"/></svg>',
 prophet:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h11a2 2 0 0 1 0 4H6a2 2 0 0 0 0 4h11a2 2 0 0 1 0 4H6"/><path d="M6 4a2 2 0 0 0 0 4M17 16a2 2 0 0 0 0 4"/></svg>',
 faith:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 2.8 1.1-6.1L3.2 9.4l6.1-.8z"/></svg>'};
const ROLE_TXT={king:'king',prophet:'prophet',faith:'woman of faith'};
function eraOf(n){if(n.eraId)return n.eraId;const x=PEBY[n.eraPersonId]||PEBY[n.p];return x&&x.era||null}
const SCRUB=[['Patriarchs',['primeval','patriarchs','egypt-exodus']],['Judges',['judges']],['Kings',['united-kingdom','divided-kingdom']],['Exile',['exile','return']],['Christ',['intertestamental','life-of-christ']]];
const scrubOf=n=>{const e=eraOf(n);const i=SCRUB.findIndex(s=>s[1].includes(e));return i};

/* lineage trail: ancestors up to a root, following the parent we came through when known */
const VIA={};
function trail(id){const out=[id];let cur=id,guard=0;while(guard++<80){const ps=PAR[cur]||[];if(!ps.length)break;let p=VIA[cur]&&ps.find(x=>x.id===VIA[cur]);if(!p)p=ps.find(x=>x.k==='m')||ps.find(x=>x.k!=='l')||ps[0];if(out.includes(p.id))break;out.push(p.id);cur=p.id}return out.reverse()}

const S={focus:'adam',prev:null};
function hashFocus(){const p=(location.hash||'').split('/');const id=p[2]?decodeURIComponent(p[2]):null;return id&&BY[id]?id:null}
function go(id,via){if(!BY[id]||id===S.focus)return;ANIM={};document.querySelectorAll('.ftpage .ftstage .ftn').forEach(b=>{const r=b.querySelector('.ftm').getBoundingClientRect();ANIM[b.dataset.ft]={left:r.left,top:r.top,width:r.width}});if(via)VIA[id]=via;location.hash='#/tree/'+encodeURIComponent(id)}

function medallion(n,cls,extra){const src=portrait(n);const r=roleOf(n);
 return '<button type="button" class="ftn '+cls+(MSG.has(n.id)?' msg':'')+'" data-ft="'+E(n.id)+'" aria-label="'+E(n.name)+(r?', '+ROLE_TXT[r]:'')+'"'+(extra||'')+'>'
 +'<i class="ftm"><span class="ftpic">'+(src?'<img src="'+E(src)+'" alt="" loading="lazy" draggable="false">':'<em>'+E(mono(n.name))+'</em>')+'</span>'+(r?'<b class="ftr r-'+r+'" title="'+ROLE_TXT[r]+'">'+ROLE_SVG[r]+'</b>':'')+'</i>'
 +'<span class="ftnm">'+E(n.name)+'</span></button>'}
const lineTag=k=>k==='m'?'<small class="ftln m">Matthew 1</small>':k==='l'?'<small class="ftln l">Luke 3</small>':'';

function stageHTML(id){const n=BY[id];const ps=PAR[id]||[],ks=KID[id]||[],ss=SIDE[id]||[];
 let h='<svg class="ftlines" aria-hidden="true"></svg>';
 h+='<div class="ftrow ftpar" data-row="p">'+(ps.length?ps.map(p=>'<div class="ftcell">'+medallion(BY[p.id],'ftsmall')+(ps.length>1||p.k==='m'||p.k==='l'?lineTag(p.k):'')+'</div>').join(''):'<span class="ftnone '+(n.id==='adam'||n.id==='eve'?'ftorigin':'')+'">'+(n.id==='adam'?'Created by God (<a href="#/read/Gen/2/7">Gen 2:7</a>)':n.id==='eve'?'Made from Adam\'s rib (<a href="#/read/Gen/2/21">Gen 2:21–22</a>)':'No parents listed')+'</span>')+'</div>';
 h+='<div class="ftrow ftmid">'+(ss.length?'<div class="ftside l">'+ss.filter((_,i)=>i%2===0).map(s=>medallion(BY[s],'ftsmall ftsd')).join('')+'</div>':'<div class="ftside l"></div>')
  +'<div class="ftcell ftfocus">'+medallion(n,'ftbig',' aria-current="true"')+'</div>'
  +'<div class="ftside r">'+ss.filter((_,i)=>i%2===1).map(s=>medallion(BY[s],'ftsmall ftsd')).join('')+'</div></div>';
 h+='<div class="ftrow ftkid" data-row="k"><div class="ftkids">'+(ks.length?ks.map(k=>'<div class="ftcell">'+medallion(BY[k.id],'ftsmall')+'</div>').join(''):'<span class="ftnone">No children listed</span>')+'</div></div>';
 return h}
function crumbsHTML(id){const t=trail(id);return t.map((x,i)=>'<button type="button" class="ftcr'+(x===id?' on':'')+'" data-ftgo="'+E(x)+'"'+(x===id?' aria-current="location"':'')+'>'+E(BY[x].name)+'</button>'+(i<t.length-1?'<span class="ftsep" aria-hidden="true">›</span>':'')).join('')}

function drawLines(stage,animate){const svg=stage.querySelector('.ftlines');if(!svg)return;const R=stage.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+R.width+' '+R.height);svg.setAttribute('width',R.width);svg.setAttribute('height',R.height);
 const box=el=>{const b=el.querySelector('.ftm').getBoundingClientRect();return {x:b.left-R.left+b.width/2,t:b.top-R.top,b:b.bottom-R.top,l:b.left-R.left,r:b.right-R.left,cy:b.top-R.top+b.height/2}};
 const f=stage.querySelector('.ftbig');if(!f)return;const F=box(f);let s='';
 stage.querySelectorAll('.ftpar .ftn').forEach(el=>{const P=box(el);const my=(P.b+F.t)/2;s+='<path class="ftl'+(el.classList.contains('msg')&&f.classList.contains('msg')?' msg':'')+'" d="M'+P.x+' '+P.b+' V'+my+' H'+F.x+' V'+F.t+'"/>'});
 stage.querySelectorAll('.ftside .ftn').forEach(el=>{const P=box(el);const x1=P.x<F.x?P.r:P.l,x2=P.x<F.x?F.l:F.r;s+='<path class="ftl side" d="M'+x1+' '+P.cy+' H'+x2+'"/>'});
 stage.querySelectorAll('.ftkid .ftn').forEach(el=>{const K=box(el);const my=(F.b+K.t)/2;s+='<path class="ftl'+(el.classList.contains('msg')&&f.classList.contains('msg')?' msg':'')+'" d="M'+F.x+' '+F.b+' V'+my+' H'+K.x+' V'+K.t+'"/>'});
 svg.innerHTML=s;
 if(animate&&!RM.matches)svg.querySelectorAll('path').forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.getBoundingClientRect();p.style.transition='stroke-dashoffset .55s ease-out';p.style.strokeDashoffset=0});
}

/* ---------- P2: lineage ribbon, scrubber, mini-map ---------- */
function ribbonLines(){const L=[];if(!ML)return L;
 const lk=((ML.luke||{}).entries||[]).map(e=>e.treeNodeId).filter(x=>x&&BY[x]).reverse();
 const mt=((ML.matthew||{}).entries||[]).map(e=>e.treeNodeId).filter(x=>x&&BY[x]);
 if(lk.length)L.push({name:'Luke 3',ids:lk,msg:true});
 if(mt.length)L.push({name:'Matthew 1',ids:mt,msg:true});
 return L}
function ribbonHTML(){const L=ribbonLines();if(!L.length)return '';
 return '<div class="ftrib" aria-label="Lineage ribbon">'+L.map(l=>'<div class="ftrl"><span class="ftrln">'+l.name+'</span><div class="ftrlr">'+l.ids.map(id=>'<button type="button" class="ftrc'+(l.msg?' msg':'')+(id===S.focus?' on':'')+'" data-ftgo="'+E(id)+'">'+E(BY[id].name)+'</button>').join('<i class="ftrd" aria-hidden="true"></i>')+'</div></div>').join('')+'</div>'}
function scrubHTML(){const cur=scrubOf(BY[S.focus]);return '<div class="ftscr" role="group" aria-label="Jump to a generation">'+SCRUB.map((s,i)=>'<button type="button" class="ftsc'+(i===cur?' on':'')+'" data-ftscr="'+i+'">'+s[0]+'</button>').join('')+'</div>'}
function scrubTarget(i){if(i===4&&BY.jesus&&scrubOf(BY.jesus)===4)return 'jesus';const t=trail(S.focus).slice().reverse();const on=t.find(x=>scrubOf(BY[x])===i);if(on)return on;
 const ids=ribbonLines().flatMap(l=>l.ids);const r=ids.find(x=>scrubOf(BY[x])===i);if(r)return r;return D.tree.nodes.find(n=>scrubOf(n)===i)?.id||null}
let MM=null;
function miniLayout(){if(MM)return MM;const depth={};const root=D.tree.nodes.find(n=>!(PAR[n.id]||[]).length)||D.tree.nodes[0];
 const q=[root.id];depth[root.id]=0;while(q.length){const a=q.shift();const kids=(KID[a]||[]).map(k=>k.id);[...kids,...(SIDE[a]||[])].forEach(b=>{if(depth[b]==null){depth[b]=depth[a]+(kids.includes(b)?1:0);q.push(b)}})}
 D.tree.nodes.forEach(n=>{if(depth[n.id]==null)depth[n.id]=0});
 const rows={};const pos={};const order=[];const seen=new Set();const walk=id=>{if(seen.has(id))return;seen.add(id);order.push(id);(SIDE[id]||[]).forEach(walk);(KID[id]||[]).forEach(k=>walk(k.id))};walk(root.id);D.tree.nodes.forEach(n=>walk(n.id));
 order.forEach(id=>{const d=depth[id];(rows[d]??=[]).push(id)});
 let maxW=1;Object.values(rows).forEach(r=>maxW=Math.max(maxW,r.length));const nD=Object.keys(rows).length;
 Object.entries(rows).forEach(([d,r])=>{r.forEach((id,i)=>pos[id]={x:(i+0.5)/r.length,y:(+d+0.5)/nD})});
 return MM={pos,depth}}
function miniHTML(){const M=miniLayout();let s='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">';
 D.tree.edges.forEach(([a,b,k])=>{const A=M.pos[a],B=M.pos[b];if(A&&B)s+='<line class="'+(k==='s'?'s':MSG.has(a)&&MSG.has(b)?'m':'')+'" x1="'+(A.x*100)+'" y1="'+(A.y*100)+'" x2="'+(B.x*100)+'" y2="'+(B.y*100)+'"/>'});
 D.tree.nodes.forEach(n=>{const p=M.pos[n.id];s+='<circle class="'+(n.id===S.focus?'on':'')+'" cx="'+(p.x*100)+'" cy="'+(p.y*100)+'" r="'+(n.id===S.focus?3.2:1.6)+'"/>'});
 return '<button type="button" class="ftmini" aria-label="Mini map of the whole tree: tap to jump">'+s+'</svg></button>'}

/* ---------- peek card ---------- */
let peekOpen=false;
function sideLabel(a,b){const pa=BY[a].p,pb=BY[b].p;const f=FULL[pa];const r=f&&(f.related||[]).find(x=>x.id===pb);return r&&r.rel?r.rel:null}
async function peek(id){const n=BY[id];if(!n)return;const f=FULL[n.p]||{};const ex=EX[n.p]||{};
 const meaning=f.meaning||ex.meaning||'';const kv=(f.keyVerses&&f.keyVerses[0])||(f.keyRefs&&f.keyRefs[0])||(n.refs&&n.refs[0])||'';
 const src=portrait(n);const c=CAT[n.p]||{};
 const refTxt=r=>String(r).replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.?/,'$1 $2:').replace(/:$/,'');const refHref=r=>{const m=String(r).match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);return m?'#/read/'+m[1]+'/'+m[2]+(m[3]?'/'+m[3]:''):null};
 let verse='';if(kv){const m=String(kv).match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)/);if(m){try{const bk=await j('data/'+((C.trans&&C.trans())==='bsb'?'bsb':'kjv')+'/'+m[1]+'.json');const ch=bk.ch&&bk.ch[+m[2]-1];const v=ch&&ch[+m[3]-1];const t=typeof v==='string'?v:v&&(v.text||v.t);if(t)verse=String(t).replace(/<[^>]+>/g,'')}catch(e){}}}
 const el=document.createElement('div');el.className='ftpeek';el.setAttribute('role','dialog');el.setAttribute('aria-label',n.name);
 el.innerHTML='<button type="button" class="ftx" data-ftx aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
 +'<div class="ftpkh">'+(src?'<img src="'+E(src)+'" alt="">':'<i>'+E(mono(n.name))+'</i>')+'<div><b>'+E(n.name)+'</b>'+(c.title||f.title?'<small>'+E(c.title||f.title)+'</small>':'')+'</div></div>'
 +(kv?'<p class="ftkv"><a href="'+refHref(kv)+'">'+E(refTxt(kv))+'</a>'+(verse?' <q>'+E(verse)+'</q>':'')+'</p>':'')
 +'<div class="ftpkb">'+(id!==S.focus?'<button type="button" class="ftbtn" data-ftgo="'+E(id)+'">Show here</button>':'')+(n.p?'<a class="ftbtn gold" href="#/person/'+E(n.p)+'">Open profile</a>':'')+'</div>';
 closePeek(true);document.body.appendChild(el);peekOpen=true;history.pushState({lw:'app',panel:1,ftpeek:1},'');
 requestAnimationFrame(()=>el.classList.add('in'))}
function closePeek(silent){const el=document.querySelector('.ftpeek');if(el)el.remove();peekOpen=false}
addEventListener('popstate',()=>{if(peekOpen)closePeek()});

/* ---------- render ---------- */
function page(){return C.view.querySelector('.ftpage')}
let ANIM=null;
function renderStage(animate){const pg=page();if(!pg)return;const stage=pg.querySelector('.ftstage');const old={};
 if(animate&&!RM.matches){if(ANIM)Object.assign(old,ANIM);else stage.querySelectorAll('.ftn').forEach(b=>{const r=b.querySelector('.ftm').getBoundingClientRect();old[b.dataset.ft]={left:r.left,top:r.top,width:r.width}})}ANIM=null;
 stage.innerHTML=stageHTML(S.focus)+(P2?miniHTML():'');
 pg.querySelector('.ftcrumbs').innerHTML=crumbsHTML(S.focus);
 const cr=pg.querySelector('.ftcrumbs');const on=cr.querySelector('.on');if(on)cr.scrollLeft=on.offsetLeft-cr.clientWidth/2+on.offsetWidth/2;
 if(pg.querySelector('.ftrib')){pg.querySelector('.ftrib').outerHTML=ribbonHTML();pg.querySelector('.ftscr').outerHTML=scrubHTML();pg.querySelector('.ftmini').outerHTML=miniHTML();
  pg.querySelectorAll('.ftrlr').forEach(r=>{const o=r.querySelector('.on');if(o)r.scrollLeft=o.offsetLeft-r.clientWidth/2+o.offsetWidth/2})}
 
 drawLines(stage,animate);
 if(animate&&!RM.matches)stage.querySelectorAll('.ftn').forEach(b=>{const o=old[b.dataset.ft];if(!o)return;const n=b.querySelector('.ftm').getBoundingClientRect();const dx=o.left-n.left,dy=o.top-n.top,sc=o.width/n.width;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
  b.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sc+')'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'})});
}
export async function familyTreeRoute(ctx){C=ctx;await load();
 const id=hashFocus()||'adam';const changed=id!==S.focus;S.focus=BY[id]?id:'adam';
 const p2=P2;
 C.view.innerHTML='<section class="page ftpage'+(p2?' p2':'')+'">'+C.top()+'<div class="fthead"><p class="eyebrow">Genealogy</p><h1 class="display sm">Family Tree</h1></div>'
 +'<nav class="ftcrumbs" aria-label="Lineage trail"></nav>'
 +(p2?scrubHTML():'')
 +'<div class="ftstage" aria-live="polite"></div>'
 +(p2?ribbonHTML():'')
 
 +'<p class="fthint">Tap a person to center on them. Press and hold for a quick look.</p>'
 +(p2?'':'<p class="chlink"><a href="#/timeline">Open the Living Timeline</a></p>')
 +listsHTML()+(p2?'<p class="chlink"><a href="#/timeline">Open the Living Timeline</a></p>':'')+'</section>';
 renderStage(changed||!!ANIM);const kr=C.view.querySelector('.ftkids');if(kr)kr.addEventListener('scroll',()=>drawLines(C.view.querySelector('.ftstage'),false),{passive:true});scrollTo(0,0)}
const refHref=r=>{const m=String(r).match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);return m?'#/read/'+m[1]+'/'+m[2]+(m[3]?'/'+m[3]:''):null};
const refTxt=r=>String(r).replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.?/,'$1 $2:').replace(/:$/,'');
function listsHTML(){if(!ML)return '';const bsb=(C.trans?C.trans():'kjv')==='bsb';const ppl=(C.people&&C.people())||[];
 const nm=e=>{const t=E(bsb?e.nameBsb:e.nameKjv);return e.personId&&ppl.some(p=>p.id===e.personId)?'<a href="#/person/'+E(e.personId)+'">'+t+'</a>':t};
 const AO=(()=>{try{return JSON.parse(localStorage.getItem('lw.acc')||'{}')}catch(e){return {}}})();
 const lst=(k,title)=>{const L=ML[k];return '<details class="mlgen acc" data-ach-gospel="'+k+'" data-acc="mlg'+k+'"'+(AO['mlg'+k]?' open':'')+'><summary>'+title+' <small>('+L.entries.length+' names, '+(bsb?'BSB':'KJV')+' spelling)</small></summary><ol class="mll">'+L.entries.map(e=>'<li>'+nm(e)+(e.ref?' <a class="mlref" href="'+refHref(e.ref)+'">'+E(refTxt(e.ref))+'</a>':'')+(e.treeNodeId&&BY[e.treeNodeId]?' <a class="mlref ftshow" href="#/tree/'+E(e.treeNodeId)+'">Show in tree</a>':'')+'</li>').join('')+'</ol>'+(L.womenMentioned&&L.womenMentioned.length?'<p class="small">Women Matthew names: '+L.womenMentioned.map(nm).join(', ')+'</p>':'')+'</details>'};
 const df=ML.differences.map((d,i)=>'<details class="mldiff acc" data-acc="mld'+i+'"'+(AO['mld'+i]?' open':'')+'><summary><span class="sh3">'+E(d.title)+'</span>'+(d.disputed?' <span class="chip disp">Disputed</span>':'')+'</summary><p>'+E(d.statement)+'</p><div class="chips">'+(d.refs||[]).map(r=>'<a class="chip" href="'+refHref(r)+'">'+E(refTxt(r))+'</a>').join('')+'</div>'+((d.views||[]).length?'<details class="mlviews"><summary>Traditional explanations ('+d.views.length+')</summary>'+d.views.map(v=>'<p><b>'+E(v.label)+'</b> '+E(v.text)+'</p>').join('')+'</details>':'')+'</details>').join('');
 return '<h2 class="h2">The Line of the Messiah</h2>'+lst('matthew','Matthew 1:1-17')+lst('luke','Luke 3:23-38')+'<h2 class="h2">Where Matthew and Luke differ</h2>'+df+(ML.viewsNote?'<p class="small dim">'+E(ML.viewsNote)+'</p>':'')}

/* interactions: tap recenter, long-press peek, mini-map jump */
let LP=null,lpFired=false;
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.ftpage .ftn');if(!b)return;lpFired=false;const x=e.clientX,y=e.clientY;LP={t:setTimeout(()=>{lpFired=true;peek(b.dataset.ft)},480),x,y}});
document.addEventListener('pointermove',e=>{if(LP&&Math.hypot(e.clientX-LP.x,e.clientY-LP.y)>10){clearTimeout(LP.t);LP=null}});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,()=>{if(LP){clearTimeout(LP.t);LP=null}}));
document.addEventListener('contextmenu',e=>{if(e.target.closest('.ftpage .ftn'))e.preventDefault()});
document.addEventListener('click',e=>{const pg=e.target.closest('.ftpage');
 const x=e.target.closest('[data-ftx]');if(x){history.back();return}
 if(!pg){const g=e.target.closest('.ftpeek [data-ftgo]');if(g){closePeek();history.back();setTimeout(()=>go(g.dataset.ftgo),0);return}return}
 const n=e.target.closest('.ftn');if(n){e.preventDefault();if(lpFired){lpFired=false;return}const id=n.dataset.ft;if(id!==S.focus){const isPar=(PAR[S.focus]||[]).some(p=>p.id===id);const isKid=(KID[S.focus]||[]).some(p=>p.id===id);if(isPar)VIA[S.focus]=id;go(id,isKid?S.focus:undefined)}else peek(id);return}
 const g=e.target.closest('[data-ftgo]');if(g){go(g.dataset.ftgo);return}
 const s=e.target.closest('[data-ftscr]');if(s){const t=scrubTarget(+s.dataset.ftscr);if(t)go(t);return}
 const mm=e.target.closest('.ftmini');if(mm){const r=mm.getBoundingClientRect();const fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;const M=miniLayout();let best=null,bd=1e9;for(const id in M.pos){const p=M.pos[id];const d=(p.x-fx)**2+((p.y-fy)*1.0)**2;if(d<bd){bd=d;best=id}}if(best)go(best);return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&peekOpen)history.back();const b=e.target.closest&&e.target.closest('.ftpage .ftn');if(b&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){e.preventDefault();peek(b.dataset.ft)}});
addEventListener('resize',()=>{const st=document.querySelector('.ftpage .ftstage');if(st)drawLines(st,false)});

/* Shared with the Timeline redesign: role markers (crown, scroll, star) from the People catalog only. */
let ROLECAT=null;
export async function loadRoles(){if(!ROLECAT){ROLECAT={};try{(await j('data/people/catalog.json')).forEach(c=>ROLECAT[c.id]=c)}catch(e){}}return ROLECAT}
export function roleOfPerson(pid){const c=(ROLECAT&&ROLECAT[pid])||CAT[pid]||{};const s=((c.role||'')+' '+(c.title||'')+' '+(c.label||'')).toLowerCase();
 if(/\bking\b/.test(s))return 'king';if(/\bprophet(ess)?\b/.test(s))return 'prophet';if(/woman of faith/.test(s))return 'faith';return null}
export const roleBadge=(r,cls)=>r?'<b class="ftr r-'+r+(cls?' '+cls:'')+'" title="'+ROLE_TXT[r]+'">'+ROLE_SVG[r]+'</b>':'';
export const roleText=r=>r?ROLE_TXT[r]:'';
