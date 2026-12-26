/* 0.1.78 Find It in the Bible: offline smart search over the curated index, Nave's, Easton's, scenes, people, places and KJV/BSB verses. */
const CATL={feeling:'Feeling','dream':'Dream & Symbol',situation:'Life Situation',question:'Question'};
const CHIPS=['Anxious','Dreams & symbols','Idolatry','Forgiveness','Grief','Marriage','Strength'];
const FILLER=new Set(['a','an','the','about','of','to','in','on','for','my','me','i','and','or','with','is','am','are','was','be','it','that','this','what','does','do','did','say','says','bible','god','when','who','why','how','can','you','your','we','our','at','by','from','as','so','if','but','not','have','has','had','will','would','should','there','their','them','they','he','she','his','her','im','its','some','any','all','up','out','into','over','been','being','get','got','very','really','just','also','than','then','because','like']);
const norm=s=>String(s||'').toLowerCase().replace(/[\u2018\u2019\u02bc]/g,"'").replace(/[^a-z0-9'\s]/g,' ').replace(/'/g,'').replace(/\s+/g,' ').trim();
function stem(w){if(w.length<=3)return w;if(/ies$/.test(w)&&w.length>4)return w.slice(0,-3)+'y';if(/(sses|shes|ches|xes)$/.test(w))return w.slice(0,-2);if(/s$/.test(w)&&!/ss$/.test(w)&&!/us$/.test(w))return w.slice(0,-1);if(/ing$/.test(w)&&w.length>5)return w.slice(0,-3);if(/ed$/.test(w)&&w.length>4)return w.slice(0,-2);return w}
const words=s=>norm(s).split(' ').filter(Boolean);
function stripStops(q,stops){let s=' '+norm(q)+' ';const L=[...stops].map(norm).filter(Boolean).sort((a,b)=>b.length-a.length);let ch=true;while(ch){ch=false;for(const p of L){const i=s.indexOf(' '+p+' ');if(i>=0){s=s.slice(0,i)+' '+s.slice(i+p.length+1);ch=true}}}return s.replace(/\s+/g,' ').trim()}
const hasPhrase=(text,ph)=>{const t=' '+text+' ',p=' '+ph+' ';return t.includes(p)};
const stemText=t=>words(t).map(stem);

export function createFindIt(C){
 const {esc,j,memo,loadBook,refLabel,names,linkPlacesFor,META}=C;
 let IX=null,NV=null,EA=null;
 const loadIX=()=>memo('findit',()=>j('data/find-it-index.json'));
 const loadLX=async sec=>{const ix=await memo(sec+'idx',()=>j('data/'+sec+'/index.json'));return ix};
 const entry=async(sec,term)=>{const l=/[a-z]/i.test(term[0])?term[0].toUpperCase():'0';try{return (await memo(sec+l,()=>j('data/'+sec+'/'+l+'.json')))[term]||null}catch(e){return null}};
 const refTok=s=>esc(s).replace(/\[\[([^.\]]+)\.(\d+)\.(\d+)\|([^\]]*)\]\]/g,(m,b,c,v)=>'<a class="xlink" href="#/read/'+b+'/'+c+(+v?'/'+v:'')+'">'+m.split('|')[1].slice(0,-2)+'</a>');

 function shell(q){return '<section class="page fi"><p class="eyebrow">Search</p><h1 class="ptitle">Find It in the Bible</h1><form class="sform fif" role="search"><input id="sq" type="search" value="'+esc(q)+'" placeholder="Search a verse, feeling, dream, topic, person, or place..." autocomplete="off" enterkeyhint="search" aria-label="Find It in the Bible"><button class="btn gold" type="submit">Find</button></form><div class="fichips" aria-label="Starter searches">'+CHIPS.map(c=>'<button type="button" class="fichip" data-fiq="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div><p class="dim sinfo">'+(q?'Searching…':'Type a verse, a feeling, a dream, a topic, a person, or a place. Everything works offline.')+'</p><div class="sres fires"></div></section>'}

 function analyze(q,ix){
  const core=stripStops(q,ix.stopPhrases||[]);
  const toks=words(core).filter(w=>!FILLER.has(w));
  const terms=toks.length?toks:words(core);
  const stems=new Set(terms.map(stem));
  const syn=new Set(),synP=[];const SY=ix.synonyms||{};
  const addSyn=k=>{for(const s of SY[k]||[]){if(s.includes(' '))synP.push(norm(s));else syn.add(stem(norm(s)))}};
  for(const t of terms){addSyn(t);const st=stem(t);if(st!==t)addSyn(st);for(const k of Object.keys(SY))if(stem(k)===st)addSyn(k)}
  if(core.includes(' ')){addSyn(core)}
  for(const s of stems)syn.delete(s);
  return {core,terms,stems:[...stems],syn:[...syn].filter(Boolean),synP,dream:/\b(dream|dreams|dreamed|dreamt|dreaming)\b/.test(norm(q))};
 }

 function scoreConcept(c,A,qn){
  let s=0;const title=norm(c.title),tid=norm(c.id.replace(/-/g,' '));
  const kw=(c.keywords||[]).map(norm),ph=(c.phrases||[]).map(norm);
  if(A.core&&(title===A.core||kw.includes(A.core)))s+=60;
  if(A.core&&A.core.includes(' ')&&(hasPhrase(title,A.core)||ph.some(p=>hasPhrase(p,A.core)||hasPhrase(A.core,p))))s+=40;
  for(const p of ph){if(qn&&hasPhrase(qn,p))s+=50;else if(A.core&&A.core!==qn&&hasPhrase(A.core,p))s+=30}
  const ks=new Set([...stemText(c.title),...kw.flatMap(stemText),...ph.flatMap(stemText),...stemText(tid)]);
  let hit=0;for(const t of A.stems){if(ks.has(t)){s+=20;hit++}else if(t.length>=4&&[...ks].some(k=>k.length>=4&&(k.startsWith(t)||t.startsWith(k)))){s+=8;hit++}}
  let sy=0;for(const t of A.syn){if(ks.has(t)){s+=5;sy++}}
  for(const p of A.synP){if(ks.has(p)||hasPhrase(title,p))s+=5}
  if(A.dream&&c.category==='dream'&&(hit||sy))s+=15;
  if(A.stems.length>1&&hit===A.stems.length)s+=15;
  return s;
 }

 function lxScore(title,A){const t=norm(title),ts=stemText(title);let s=0;
  if(A.core&&t===A.core)s+=100;
  for(const w of A.stems){if(ts.includes(w))s+= t===w?60:30;else if(w.length>=4&&ts.some(k=>k.startsWith(w)))s+=10}
  if(!s){for(const w of A.syn){if(ts.includes(w))s+=8}}
  if(s&&/,/.test(title))s-=3;if(s&&s<30&&A.stems.some(w=>ts.some(k=>k!==w&&k.startsWith(w)&&k.length>w.length+1)))s=Math.min(s,6);
  return s}

 async function verseText(tr,ref){const [b,c,v]=ref.split('.');try{const bk=await loadBook(tr,b);return (bk.ch[+c-1]||[])[+v-1]||''}catch(e){return ''}}
 const vhtml=(b,c,v,t,tr,extra)=>'<div class="xr fiv" data-k="'+b+'.'+c+'.'+v+'"><a class="fib" href="#/read/'+b+'/'+c+'/'+v+'"><b>'+esc(refLabel(b,c,v))+(extra||'')+'</b></a><span class="fit fi-vt">'+names(t,b+'.'+c+'.'+v)+'</span></div>';

 async function renderVerse(ref,tr){const [b,c,v]=ref.split('.');const t=await verseText(tr,ref);if(!t)return '';
  let x='';if(tr==='kjv'||tr==='bsb'){const o=tr==='kjv'?'bsb':'kjv';const t2=await verseText(o,ref);if(t2&&t2!==t)x='<span class="fit fialt"><small>'+o.toUpperCase()+'</small> '+names(t2,b+'.'+c+'.'+v)+'</span>'}
  return vhtml(b,+c,+v,t,tr,' <small class="fitr">'+tr.toUpperCase()+'</small>')+(x?'<div class="xr fiv fialtw" data-k="'+b+'.'+c+'.'+v+'">'+x+'</div>':'')}

 function linkAll(root){root.querySelectorAll('.fi-vt,.fialt').forEach(el=>{const k=el.closest('[data-k]');try{linkPlacesFor(el,k?k.dataset.k:null)}catch(e){}})}

 const pill=(href,label,cls)=>'<a class="fip '+(cls||'')+'" href="'+href+'">'+esc(label)+'</a>';
 const lxPill=(sec,term)=>'<button type="button" class="fip filx" data-lx="'+sec+'" data-term="'+esc(term)+'" aria-expanded="false">'+esc(term)+' <small>'+(sec==='nave'?'Nave\'s':'Easton\'s')+'</small></button>';

 async function conceptCard(c,tr,scenes){
  const refs=(c.refs||[]).slice(0,6);const vs=(await Promise.all(refs.map(r=>renderVerse(r,tr)))).join('');
  const pills=[...(c.naveTopics||[]).map(t=>lxPill('nave',t)),...(c.eastonTerms||[]).map(t=>lxPill('easton',t)),
   ...(c.sceneIds||[]).map(id=>scenes.find(s=>s.id===id)).filter(Boolean).map(s=>pill('#/scene/'+s.id,s.title,'fisc')),
   ...(c.personIds||[]).map(id=>(C.people()||[]).find(p=>p.id===id)).filter(Boolean).map(p=>pill('#/person/'+p.id,p.name,'fipe'))].join('');
  return '<article class="fic" data-cid="'+esc(c.id)+'"><div class="fich"><h3>'+esc(c.title)+'</h3><span class="ficat">'+esc(CATL[c.category]||c.category)+'</span></div><p class="fisum fi-vt">'+esc(c.summary)+'</p><div class="fivs">'+vs+'</div>'+(pills?'<div class="fips">'+pills+'</div>':'')+'</article>'}

 async function lxItem(sec,term){const e=await entry(sec,term);const ps=e||[];
  return '<article class="fix" data-lx="'+sec+'"><div class="fich"><h3>'+esc(term)+'</h3><span class="ficat">'+(sec==='nave'?'Nave\'s':'Easton\'s')+'</span></div>'+(ps.length?ps.slice(0,sec==='nave'?8:3).map(p=>'<p class="lxp fi-vt'+(sec==='nave'?' nv':'')+'">'+refTok(p)+'</p>').join('')+(ps.length>(sec==='nave'?8:3)?'<p class="dim tiny">'+(ps.length-(sec==='nave'?8:3))+' more lines in the full entry.</p>':''):'<p class="dim">Entry not found.</p>')+'</article>'}

 function parseRef(q){const m=/^(.+?)\s+(\d+)(?:\s*[:.]\s*(\d+))?(?:\s*[-\u2013\u2014]\s*(?:(\d+)\s*[:.]\s*)?(\d+))?$/.exec(q.trim());if(!m)return null;
  const n=m[1].toLowerCase().replace(/\s+/g,'').replace(/\.$/,'');const ABBR={rom:'Rom',mt:'Matt',matt:'Matt',mk:'Mark',lk:'Luke',jn:'John',jhn:'John',gn:'Gen',ex:'Exod',dt:'Deut',deut:'Deut',ps:'Ps',psa:'Ps',psalm:'Ps',psalms:'Ps',prov:'Prov',isa:'Isa',jer:'Jer',ezek:'Ezek',dan:'Dan',acts:'Acts',rev:'Rev',heb:'Heb',jas:'Jas',gal:'Gal',eph:'Eph',phil:'Phil',col:'Col',cor:'1Cor',sam:'1Sam',kgs:'1Kgs',chr:'1Chr'};
  const B=META.books.find(b=>b.name.toLowerCase().replace(/\s+/g,'')===n||b.id.toLowerCase()===n)||(ABBR[n]?META.books.find(b=>b.id===ABBR[n]):null)||(n.length>=3?META.books.find(b=>b.name.toLowerCase().replace(/\s+/g,'').startsWith(n)):null);
  if(!B)return null;const c=+m[2];if(c<1||c>B.chapters)return null;return {b:B.id,c,v:m[3]?+m[3]:0,v2:m[5]?+m[5]:0,c2:m[4]?+m[4]:c}}


 const connCard=(href,kind,name,sub,img)=>'<a class="ficc ficc-'+kind+'" href="'+href+'">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy" decoding="async">':'<span class="ficc-ph" aria-hidden="true">'+esc((name||'?').trim()[0]||'?')+'</span>')+'<span class="ficc-t"><small class="ficc-k">'+kind+'</small><b>'+esc(name)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></a>';
 function connected(A,qn,scenes){
  const terms=A.stems;if(!terms.length)return '';
  const hit=(...names)=>{const ts=names.filter(Boolean).map(n=>stemText(n));return terms.every(w=>ts.some(t=>t.some(x=>x===w||(w.length>=3&&x.startsWith(w)))))};
  const exact=n=>norm(n)===qn?0:1;
  const ppl=(C.people()||[]).filter(p=>hit(p.name,...(p.names||[]),...(p.aliases||[]))).sort((a,b)=>exact(a.name)-exact(b.name)||a.name.length-b.name.length).slice(0,6);
  const pls=(C.placesSync?C.placesSync():[]).filter(p=>hit(p.name,...(p.aliases||[]))).sort((a,b)=>exact(a.name)-exact(b.name)).slice(0,4);
  const scs=scenes.filter(s=>s.status!=='coming'&&hit(s.title)).slice(0,4);
  const cards=[...ppl.map(p=>connCard('#/person/'+p.id,'person',p.name,p.title||p.role||'',p.portrait||p.card||'')),
   ...pls.map(p=>connCard('#/map/'+p.id,'place',p.name,p.region||'',p.art||p.img||'')),
   ...scs.map(s=>connCard('#/scene/'+s.id,'scene',s.title,'Living Scene',''))].join('');
  return cards?'<section class="fig" data-g="connected"><h2 class="h2 fih">People, Places &amp; Living Scenes</h2><div class="ficonn">'+cards+'</div></section>':'';
 }
 async function run(q,root,alive){
  const ix=await loadIX();const tr=C.trans()==='bsb'?'bsb':'kjv';const scenes=(C.scenes()||[]).filter(s=>s.status!=='draft');
  const info=root.querySelector('.sinfo'),out=root.querySelector('.fires');
  const ref=parseRef(q);
  if(ref){const bk=await loadBook(tr,ref.b);if(!alive())return;const ch=bk.ch[ref.c-1]||[];let list=[];
   if(ref.v){const end=ref.v2&&ref.c2===ref.c?Math.min(ref.v2,ch.length):ref.v;for(let v=ref.v;v<=Math.max(ref.v,end);v++)if(ch[v-1])list.push([ref.b,ref.c,v])}
   else ch.forEach((t,i)=>{if(t)list.push([ref.b,ref.c,i+1])});
   const html=(await Promise.all(list.slice(0,60).map(([b,c,v])=>renderVerse(b+'.'+c+'.'+v,tr)))).join('');
   if(!alive())return;info.textContent=list.length?refLabel(ref.b,ref.c,ref.v)+(ref.v2?'–'+ref.v2:''):'That verse is not in '+refLabel(ref.b,ref.c)+'.';
   out.innerHTML=html?'<section class="fig" data-g="verses"><h2 class="h2 fih">Matching Verses</h2>'+html+'</section>':'';linkAll(out);return}
  const A=analyze(q,ix);const qn=norm(q);
  if(!A.terms.length){info.textContent='Type a word or phrase to find it in the Bible.';out.innerHTML='';return}
  const cs=ix.concepts.map(c=>[scoreConcept(c,A,qn),c]).filter(x=>x[0]>=20).sort((a,b)=>b[0]-a[0]).slice(0,6);
  if(C.placesSync&&!C.placesSync().length&&C.placesLoad)await C.placesLoad();
  const conn=connected(A,qn,scenes);
  const [nvi,eai]=await Promise.all([loadLX('nave'),loadLX('easton')]);
  const lx=[...nvi.map(t=>[lxScore(t,A),'nave',t]),...eai.map(t=>[lxScore(t,A),'easton',t])].filter(x=>x[0]>=8).sort((a,b)=>b[0]-a[0]||a[2].length-b[2].length).slice(0,8);
  const nm=s=>{const t=norm(s),ts=stemText(s);let sc=0;if(A.core&&t===A.core)sc+=50;for(const w of A.stems)if(ts.includes(w))sc+=20;return sc};
  const rel=[...scenes.map(s=>[nm(s.title),'scene',s]),...(C.people()||[]).map(p=>[Math.max(nm(p.name),...(p.names||[]).map(nm)),'person',p]),...(await C.places()).map(p=>[nm(p.name),'place',p])].filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,12);
  const books=await Promise.all(META.books.map(b=>loadBook(tr,b.id).catch(()=>null)));if(!alive())return;
  const prim=A.stems,syns=A.syn;const vr=[];
  books.forEach((bk,bi)=>{if(!bk)return;bk.ch.forEach((ch,ci)=>ch.forEach((t,vi)=>{if(!t)return;const ws=stemText(t);let sc=0,ph=0,sh=0;for(const w of prim)if(ws.includes(w))ph++;for(const w of syns)if(ws.includes(w))sh++;if(!ph&&!sh)return;sc+=ph*10+sh*3;if(ph===prim.length)sc+=10;for(const w of syns)if(ws.includes(w))sc+=2;if(A.core.includes(' ')&&hasPhrase(norm(t),A.core))sc+=20;vr.push([sc,META.books[bi].id,ci+1,vi+1,t])}))});
  vr.sort((a,b)=>b[0]-a[0]);const vtop=vr.slice(0,40);
  const parts=[];
  if(conn)parts.push(conn);
  if(cs.length)parts.push('<section class="fig" data-g="curated"><h2 class="h2 fih">Topics, Feelings, Dreams &amp; Questions</h2>'+(await Promise.all(cs.map(x=>conceptCard(x[1],tr,scenes)))).join('')+'</section>');
  if(lx.length)parts.push('<section class="fig" data-g="lx"><h2 class="h2 fih">Nave\'s Topical Bible &amp; Easton\'s Bible Dictionary</h2>'+(await Promise.all(lx.map(x=>lxItem(x[1],x[2])))).join('')+'</section>');
  if(rel.length&&!conn)parts.push('<section class="fig" data-g="related"><h2 class="h2 fih">Related Scenes, People &amp; Places</h2><div class="fips">'+rel.map(([s,k,x])=>k==='scene'?pill('#/scene/'+x.id,x.title,'fisc'):k==='person'?pill('#/person/'+x.id,x.name,'fipe'):pill('#/map/'+x.id,x.name,'fipl')).join('')+'</div></section>');
  if(vtop.length)parts.push('<section class="fig" data-g="verses"><h2 class="h2 fih">Matching '+tr.toUpperCase()+' Verses'+(vr.length>40?' <small class="dim">'+vr.length.toLocaleString()+' found · showing 40</small>':'')+'</h2>'+(await Promise.all(vtop.map(x=>renderVerse(x[1]+'.'+x[2]+'.'+x[3],tr)))).join('')+'</section>');
  if(!alive())return;
  out.innerHTML=parts.join('')||'<p class="dim">Nothing found for “'+esc(q)+'”. Try another word, a feeling, or a verse such as John 3:16.</p>';
  info.textContent=parts.length?(cs.length+lx.length+rel.length+vtop.length)+' results for “'+q+'”'+(A.core&&A.core!==qn?' · looking for “'+A.core+'”':''):'No results for “'+q+'”.';
  linkAll(out);
 }

 async function show(q,root){const h=location.hash;root.innerHTML=shell(q);if(!q)return;try{await run(q,root,()=>location.hash===h&&root.isConnected)}catch(e){console.error(e);const i=root.querySelector('.sinfo');if(i)i.textContent='Search could not finish. Try again.'}}

 document.addEventListener('click',async e=>{
  const ch=e.target.closest('.fichip');if(ch){const q=ch.dataset.fiq;const inp=document.getElementById('sq');if(inp)inp.value=q;const h='#/search/'+encodeURIComponent(q);if(location.hash===h){C.rerun()}else location.hash=h;return}
  const b=e.target.closest('.filx');if(b){const nx=b.nextElementSibling;if(nx&&nx.classList.contains('fixinl')){nx.remove();b.setAttribute('aria-expanded','false');return}
   b.setAttribute('aria-expanded','true');const w=document.createElement('div');w.className='fixinl';w.innerHTML='<p class="dim tiny">Loading…</p>';b.after(w);w.innerHTML=await lxItem(b.dataset.lx,b.dataset.term);linkAll(w)}
 });
 return {show};
}
