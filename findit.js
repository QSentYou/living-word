import {SermonCard} from './sermoncard.js?v=0.1.133-172f7a24';
import {loadTreeLinks,treeLink} from './treelinks.js?v=0.1.133-172f7a24';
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

 function shell(q){return '<section class="page fi fi-universal"><h1 class="ptitle">Search</h1><form class="sform fif" role="search"><input id="sq" type="search" value="'+esc(q)+'" placeholder="Search verses, people, feelings, and more" autocomplete="off" enterkeyhint="search" aria-label="Search everything"><button class="btn lwfind" type="submit">Find</button></form><p class="dim sinfo" aria-live="polite">'+(q?'Searching…':'')+'</p><div class="sres fires"></div></section>'}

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
 const vhtml=(b,c,v,t,tr,extra)=>'<div class="xr fiv" data-k="'+b+'.'+c+'.'+v+'"><a class="fib" href="#/read/'+b+'/'+c+'/'+v+'"><b>'+esc(refLabel(b,c,v))+(extra||'')+'</b></a><button type="button" class="dkadd" data-dkadd="'+esc(b+'.'+c+'.'+v)+'" data-desk-ref="'+esc(b+'.'+c+'.'+v)+'">+</button><span class="fit fi-vt">'+names(t,b+'.'+c+'.'+v)+'</span></div>';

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

 const safe=(k,u,d)=>memo(k,()=>j(u)).catch(()=>d);
 const local=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
 const recent=()=>{const a=local('lw.recentSearches');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]};
 function remember(q){q=String(q||'').trim();if(!q)return;try{const a=[q,...recent().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);localStorage.setItem('lw.recentSearches',JSON.stringify(a))}catch(e){}}
 const section=(key,title,body,count)=>body?'<section class="fig" data-g="'+key+'"><h2 class="h2 fih">'+title+(count?' <small class="dim">'+count+'</small>':'')+'</h2>'+body+'</section>':'';
 const flat=v=>Array.isArray(v)?v.map(flat).join(' '):v&&typeof v==='object'?Object.values(v).map(flat).join(' '):v==null?'':String(v);
 const row=(href,title,sub)=>'<a class="usrow" href="'+href+'"><b>'+esc(title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</a>';
 const readHref=r=>{const a=String(r||'').replace(/\//g,'.').split('.');return a.length>=2?'#/read/'+a[0]+'/'+parseInt(a[1],10)+(a[2]?'/'+parseInt(a[2],10):''):'#/timeline'};
 const clip=(s,n=150)=>{s=String(s||'').replace(/<[^>]*>/g,'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
 const pick=(arr,score,n=6)=>arr.map(x=>[score(x),x]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]);
 let seq=0;

 async function run(q,root,alive){
  if(q.trim().length===1){
   const info=root.querySelector('.sinfo'),out=root.querySelector('.fires');
   if(info)info.textContent='';
   if(out)out.innerHTML='<p class="dim">Type at least two letters to search for Bible verses.</p>';
   return;
  }
  const tr=C.trans()==='bsb'?'bsb':'kjv';
  const info=root.querySelector('.sinfo'),out=root.querySelector('.fires');
  const sa=!!(C.standalone&&C.standalone());
  const [ix,places,timeline,ws,glossary,sermons,classics,nvi,eai,books,ranked,fd]=await Promise.all([
   loadIX().catch(()=>({concepts:[],synonyms:{}})),
   sa?[]:Promise.resolve(C.places()).catch(()=>[]),
   sa?null:safe('timeline-events','data/timeline-events.json',null),
   sa?null:safe('us-words','data/theology/word-study.json',null),
   sa?null:safe('us-glossary','data/theology/glossary.json',null),
   !sa&&C.watchOn&&C.watchOn()?safe('us-watch','data/watch/index.json',null):null,
   !sa&&C.watchOn&&C.watchOn()?safe('us-classics','data/watch/classics.json',null):null,
   sa?[]:loadLX('nave').catch(()=>[]),
   sa?[]:loadLX('easton').catch(()=>[]),
   Promise.all(META.books.map(b=>loadBook(tr,b.id).catch(()=>null))),
   window.LW_FEEL?window.LW_FEEL.rank(q).catch(()=>[]):[],
   safe('us-feel','data/feelings.json',null)
  ]);
  const treeMap=sa?new Map():await loadTreeLinks();
  if(!alive())return;
  const ref=parseRef(q),A=analyze(q,ix),qn=norm(q);
  const qst=words(q).map(stem);
  const personal=/\b(i feel|i am feeling|im feeling|i am|im|i feel like|i need|help me|i cant|i cannot|my|me)\b/.test(qn);
  const feelingsList=ref?[]:(ranked||[]);
  const directFeeling=feelingsList.some(({f})=>[f.label,...(f.synonyms||[])].some(x=>norm(x)===qn));
  const feelingFirst=feelingsList.length>0&&(personal||directFeeling);
  let terms=A.stems;
  if(feelingFirst&&feelingsList[0]){
   const f=feelingsList[0].f;
   const own=[f.label,...(f.synonyms||[])].flatMap(x=>norm(x).split(' ')).filter(x=>x.length>=3&&!FILLER.has(x)).map(stem);
   // Keep the user's meaningful terms, removing generic feeling language.
   terms=terms.filter(t=>!['feel','feeling','felt','help','cant','cannot','nerv','keep','stop'].includes(t));
   if(!terms.length)terms=[...new Set(own)].slice(0,2);
  }
  if(ref)terms=words(refLabel(ref.b,ref.c,ref.v)).map(stem);
  const match=(...fields)=>{
   const all=fields.filter(x=>x!=null&&x!=='').map(flat);
   if(!all.length||!terms.length)return 0;
   const title=norm(all[0]),text=norm(all.join(' ')),ts=stemText(text);
   if(ref)return (' '+text+' ').includes(' '+norm(refLabel(ref.b,ref.c,ref.v))+' ')?100:0;
   let hit=0;
   for(const w of terms)if(ts.some(x=>x===w||(w.length>=3&&x.startsWith(w))))hit++;
   if(hit!==terms.length)return 0;
   return 20+(title===qn?100:title.startsWith(qn)?30:0)+(norm(all.join(' ')).includes(qn)?10:0);
  };
  const nameOf=id=>(C.people()||[]).find(p=>p.id===id)?.name||id;
  const placeMap=new Map();
  for(const p of [...(Array.isArray(places)?places:[]),...((C.placesSync&&C.placesSync())||[])])if(p&&p.id)placeMap.set(p.id,p);

  const people=sa?[]:pick(C.people()||[],p=>match(p.name,p.names,p.aliases),'');
  const ppl=sa?[]:pick(C.people()||[],p=>match(p.name,p.names,p.aliases));
  // Descriptions are secondary matches for people and places.
  const ppl2=sa?[]:pick(C.people()||[],p=>match(p.name,p.names,p.aliases)||match(p.name,p.title,p.role)/2);
  const pls=sa?[]:pick([...placeMap.values()],p=>match(p.name,p.aliases,p.names)||match(p.name,p.region)/2);
  const scenes=sa?[]:pick((C.scenes()||[]).filter(s=>s.status!=='coming'&&s.status!=='draft'),s=>match(s.title)||match(s.title,s.summary,s.description,s.refs,(s.people||[]))/2);
  const tl=pick((timeline&&timeline.events)||[],e=>match(e.name,e.label,(e.people||[]).map(nameOf)));
  const sermonItems=[...((sermons&&sermons.videos)||[]).filter(v=>v&&/^[A-Za-z0-9_-]{11}$/.test(v.id||'')&&v.title&&!v.sample).map(v=>({...v,href:'#/watch/'+encodeURIComponent(v.id),by:v.speaker})),
   ...((classics&&classics.sermons)||[]).filter(v=>v&&v.id&&v.title).map(v=>({...v,href:'#/watch/c/'+encodeURIComponent(v.id),by:v.preacher}))];
  const sers=pick(sermonItems,v=>match(v.title,v.by,v.topics));

  const notes=[];
  const desk=local('lw_study_desk');
  if(desk&&Array.isArray(desk.studies))for(const study of desk.studies){
   for(const it of study.items||[]){
    const text=[it.text,it.note,it.gloss].filter(x=>typeof x==='string'&&x).join(' ');
    const title=it.label||(it.kind==='note'?'Study note':it.kind==='word'?(it.translit||it.code||'Word'):it.ref? C.refLabel(...refParts(it.ref)):study.name);
    notes.push({title:title||study.name||'Study Desk',text,sub:study.name,href:'#/desk'});
   }
   if(!(study.items||[]).length&&study.name)notes.push({title:study.name,text:'',sub:'Study Desk',href:'#/desk'});
  }
  const vn=local('lw.notes')||{};
  for(const [key,val] of Object.entries(vn))for(const n of Array.isArray(val)?val:[val]){
   const t=typeof n==='string'?n:flat(n);
   if(t)notes.push({title:safeRef(key),text:t,sub:'Verse note',href:readHref(key)});
  }
  const wn=local('lw.watchNotes')||{};
  for(const [id,t] of Object.entries(wn))if(typeof t==='string'&&t){
   const v=sermonItems.find(x=>x.id===id);
   notes.push({title:v?'Sermon note: '+v.title:'Sermon note',text:t,sub:'Sermon note',href:v?v.href:'#/desk'});
  }
  const ns=pick(notes,n=>match(n.title,n.text,n.sub));

  // Verses and references from both translations.
  let direct=[];
  if(ref){
   const bk=books[META.books.findIndex(b=>b.id===ref.b)];
   const ch=(bk&&bk.ch[ref.c-1])||[];
   if(ref.v){const end=ref.v2&&ref.c2===ref.c?Math.min(ref.v2,ch.length):ref.v;for(let v=ref.v;v<=Math.max(ref.v,end);v++)if(ch[v-1])direct.push(ref.b+'.'+ref.c+'.'+v)}
   else ch.forEach((t,i)=>{if(t)direct.push(ref.b+'.'+ref.c+'.'+(i+1))});
  }
  let vr=[];
  if(!ref&&terms.length){
   const other=tr==='bsb'?'kjv':'bsb';
   const others=await Promise.all(META.books.map(b=>loadBook(other,b.id).catch(()=>null)));
   if(!alive())return;
   const syn=A.syn;
   META.books.forEach((b,bi)=>{
    const a=books[bi],z=others[bi];if(!a&&!z)return;
    const len=Math.max(a?a.ch.length:0,z?z.ch.length:0);
    for(let ci=0;ci<len;ci++){
     const ac=(a&&a.ch[ci])||[],zc=(z&&z.ch[ci])||[];
     for(let vi=0;vi<Math.max(ac.length,zc.length);vi++){
      const t=ac[vi]||zc[vi];if(!t)continue;
      const toks=cachedTokens(ac[vi]||'',zc[vi]||'',other+b.id+ci+'_'+vi+tr);
      let ph=0,sh=0;
      for(const w of terms)if(toks.has(w))ph++;
      for(const w of syn)if(toks.has(w))sh++;
      if(!ph&&!sh)continue;
      let sc=ph*10+Math.min(sh,4)*3;
      if(ph===terms.length)sc+=30;
      if(ph===terms.length&&terms.length>1)sc+=10;
      vr.push([sc,b.id+'.'+(ci+1)+'.'+(vi+1)]);
     }
    }
   });
   vr.sort((a,b)=>b[0]-a[0]);
  }

  const topicCandidates=[];
  const cs=ref?[]:(ix.concepts||[]).map(c=>[scoreConcept(c,A,qn),c]).filter(x=>x[0]>=20&&(!feelingFirst||x[1].category!=='feeling')).sort((a,b)=>b[0]-a[0]).slice(0,6);
  for(const [s,c] of cs)topicCandidates.push({s:s+10,title:c.title,html:'<details class="usdetail"><summary>'+esc(c.title)+' <small>'+esc(CATL[c.category]||c.category||'Topic')+'</small></summary><p>'+esc(c.summary||'')+'</p><div class="fips">'+(c.refs||[]).slice(0,4).map(r=>pill(readHref(r),safeRef(r),'')).join('')+'</div></details>'});
  for(const t of (glossary&&glossary.terms)||[]){const s=match(t.term);if(s)topicCandidates.push({s:s+10,title:t.term,html:row('#/glossary/t/'+encodeURIComponent(t.id),t.term,clip(t.simple&&t.simple.text,110))})}
  const lx=[...nvi.map(t=>[lxScore(t,A),'nave',t]),...eai.map(t=>[lxScore(t,A),'easton',t])].filter(x=>x[0]>=8&&!ref).sort((a,b)=>b[0]-a[0]||a[2].length-b[2].length).slice(0,6);
  const seenTopics=new Set();
  const topics=topicCandidates.sort((a,b)=>b.s-a.s).filter(t=>{const k=norm(t.title);if(seenTopics.has(k))return false;seenTopics.add(k);return true}).slice(0,6);
  const topicHTML=topics.map(t=>t.html).join('')+(lx.length?'<div class="fips ustopics">'+lx.map(x=>pill('#/library/'+x[1]+'/'+encodeURIComponent(x[2]),x[2],'')).join('')+'</div>':'');

  const wordHits=sa?[]:pick((ws&&ws.words)||[],w=>match(w.translit,w.english,w.aliases,w.strongs,w.lemma,w.id),5);
  let wordsHTML=wordHits.map(w=>row('#/words/'+encodeURIComponent(w.id),(w.translit||w.id)+(w.lemma?' · '+w.lemma:''),w.english+' · '+w.strongs)).join('');
  if(!ref&&qn&&!/\s/.test(qn)&&vr.length){
   wordsHTML+=row('#','','');
   wordsHTML=wordsHTML.slice(0,-row('#','','').length);
   wordsHTML+='<a class="usrow" href="#/search/'+encodeURIComponent(q)+'" data-usverses><b>'+esc(q.trim())+'</b><small>'+vr.length.toLocaleString()+(vr.length===1?' matching verse':' matching verses')+' in KJV and BSB</small></a>';
  }

  let feelHTML='';
  if(feelingsList.length){
   const top=feelingsList[0];
   const cards=[];
   for(let i=0;i<Math.min(feelingsList.length,3);i++){
    const f=feelingsList[i].f;
    let vv='';
    if(i===0){
     vv=(await Promise.all((f.refs||[]).slice(0,2).map(async r=>{const a=r.split('.');const t=await verseText('kjv',r);return t?row(readHref(r),C.refLabel(a[0],+a[1],+a[2]),clip(t,170)):''}))).join('');
    }
    cards.push('<article class="usfeel" data-ach-feel="'+esc(f.id)+'"><div class="usfh"><b>'+esc(f.label)+'</b><span class="usfa"><button type="button" class="fip" data-usfeel="'+esc(f.id)+'">View verses</button>'+(i===0?'<button type="button" class="fip usgold" data-usfeel="'+esc(f.id)+'" data-usshare="1">Make share image</button>':'')+'</span></div>'+vv+'</article>');
   }
   feelHTML=cards.join('');
  }

  const verses=ref?direct:vr.map(x=>x[1]);
  const vlim=ref?20:8;
  const verseHTML=(await Promise.all(verses.slice(0,vlim).map(r=>renderVerse(r,tr)))).join('');
  if(!alive())return;
  let more='';
  if(verses.length>vlim){
   const extra=await Promise.all(verses.slice(vlim,40).map(r=>renderVerse(r,tr)));
   more='<details class="usmore"><summary>Show '+(Math.min(40,verses.length)-vlim)+' more</summary>'+extra.join('')+'</details>';
  }
  if(!alive())return;

  const G={};
  G.feelings=section('feelings','Feelings',feelHTML);
  G.verses=section('verses',ref?'Verses':'Matching Verses',verseHTML+more,verses.length?verses.length.toLocaleString():'');
  G.people=section('people','People',ppl2.map(p=>{const main=row('#/person/'+p.id,p.name,p.title||p.role||''),ft=treeLink(treeMap,p.id,p.name);return ft?'<div class="lw-tree-result">'+main+ft+'</div>':main}).join(''));
  G.places=section('places','Places',pls.map(p=>row('#/map/'+p.id,p.name,clip(p.region||p.desc||'',110))).join(''));
  G.scenes=section('scenes','Scenes',scenes.map(s=>row('#/scene/'+s.id,s.title,'Living Scene')).join(''));
  G.topics=section('topics','Topics',topicHTML);
  G.words=section('words','Words',wordsHTML);
  G.timeline=section('timeline','Timeline',tl.map(e=>row(e.refs&&e.refs.length?readHref(e.refs[0]):'#/timeline',e.name,[e.label,'Timeline'].filter(Boolean).join(' · '))).join('')+(tl.length?'<a class="usrow" href="#/timeline"><b>Open Timeline</b></a>':''));
  G.sermons=section('sermons','Sermons',sers.map(v=>SermonCard(v,{layout:'row',classic:v.href.startsWith('#/watch/c/'),href:v.href,meta:v.by||''})).join(''));
  G.notes=section('notes','Study Desk &amp; Notes',ns.map(n=>row(n.href,n.title,clip([n.text,n.sub].filter(Boolean).join(' · '),160))).join(''));

  let order=['verses','people','places','scenes','words','topics','timeline','sermons','notes','feelings'];
  if(!ref){
   if(ppl.some(p=>norm(p.name)===qn||(p.aliases||[]).some(a=>norm(a)===qn)))order=['people','scenes','places','timeline','verses','words','topics','sermons','notes','feelings'];
   else if(pls.some(p=>norm(p.name)===qn))order=['places','scenes','timeline','people','verses','words','topics','sermons','notes','feelings'];
   else order=['verses','topics','people','places','scenes','words','notes','timeline','sermons','feelings'];
  }
   order=['verses',...order.filter(k=>k!=='verses')];
  const html=order.map(k=>G[k]).join('');
  out.innerHTML=html||'<p class="dim">Nothing found for “'+esc(q)+'”. Try another word, a feeling, or a verse such as John 3:16.</p>';
  const visible=order.filter(k=>G[k]);
  info.textContent=ref?(direct.length?refLabel(ref.b,ref.c,ref.v)+(ref.v2?'–'+ref.v2:''):'That verse is not in '+refLabel(ref.b,ref.c)+'.'):visible.length?visible.length+(visible.length===1?' group':' groups')+' of results for “'+q+'”':'';
  linkAll(out);
 }
 function refParts(r){const a=String(r||'').split('.');return [a[0],+a[1],+a[2]||0]}
 function safeRef(r){try{return C.refLabel(...refParts(r))}catch(e){return String(r)}}
 const tokenCache=new Map();
 function cachedTokens(a,b,k){let t=tokenCache.get(k);if(!t){t=new Set([...stemText(a),...stemText(b)]);tokenCache.set(k,t)}return t}

 async function empty(root,id){
  const out=root.querySelector('.fires'),info=root.querySelector('.sinfo');
  const d=await (window.LW_FEEL?window.LW_FEEL.list().catch(()=>[]):Promise.resolve([]));
  if(id!==seq||!out.isConnected)return;
  const rec=recent();
  info.textContent='';
  out.innerHTML=section('feeling-chips','How are you feeling?','<div class="fichips">'+(d.length?d:[{id:'anxious',label:'Anxious'}]).map(f=>'<button type="button" class="fichip" data-fiq="'+esc(f.label)+'">'+esc(f.label)+'</button>').join('')+'</div>')
   +section('recent','Recent searches',rec.length?'<div class="fichips">'+rec.map(r=>'<button type="button" class="fichip" data-fiq="'+esc(r)+'">'+esc(r)+'</button>').join('')+'</div><button type="button" class="usclear" data-usclear>Clear recent searches</button>':'<p class="dim tiny">Your recent searches will appear here.</p>');
 }
 async function show(q,root){
  const h=location.hash,id=++seq;root.innerHTML=shell(q);
  if(!q){await empty(root,id);return}
  remember(q);
  try{await run(q,root,()=>id===seq&&location.hash===h&&root.isConnected)}
  catch(e){console.error(e);const i=root.querySelector('.sinfo');if(i)i.textContent='Search could not finish. Try again.'}
 }

 document.addEventListener('input',e=>{
  if(e.target.id!=='sq')return;
  const root=document.getElementById('view');
  if(!root||!root.querySelector('.fi-universal'))return;
  if(!e.target.value.trim()){const id=++seq;empty(root,id)}
 });
 document.addEventListener('click',async e=>{
  const ch=e.target.closest('.fichip[data-fiq]');
  if(ch&&ch.closest('.fi-universal')){const q=ch.dataset.fiq;remember(q);const h='#/search/'+encodeURIComponent(q);if(location.hash===h)C.rerun();else location.hash=h;return}
  if(e.target.closest('[data-usclear]')){try{localStorage.removeItem('lw.recentSearches')}catch(x){}const root=document.getElementById('view');await empty(root,++seq);return}
  const v=e.target.closest('[data-usverses]');if(v){e.preventDefault();document.querySelector('.fi-universal [data-g="verses"]')?.scrollIntoView({behavior:'smooth',block:'start'});return}
  const f=e.target.closest('[data-usfeel]');if(f){e.preventDefault();const door=document.querySelector('.fi-universal [data-sp2door="feelings"]');if(door)door.click();return}
  const b=e.target.closest('.filx');if(b){const nx=b.nextElementSibling;if(nx&&nx.classList.contains('fixinl')){nx.remove();b.setAttribute('aria-expanded','false');return}
   b.setAttribute('aria-expanded','true');const w=document.createElement('div');w.className='fixinl';w.innerHTML='<p class="dim tiny">Loading…</p>';b.after(w);w.innerHTML=await lxItem(b.dataset.lx,b.dataset.term);linkAll(w)}
 });
 async function collect(q){
  const root=document.createElement('div');root.innerHTML=shell(q);
  await run(q,root,()=>true);
  const out=[];
  for(const g of root.querySelectorAll('.fires > .fig')){
   const key=g.dataset.g;let n=0;
   if(key==='verses'){
    for(const el of g.querySelectorAll('.fiv[data-k]:not(.fialtw)')){
     if(n>=4)break;
     const ref=el.dataset.k,link=el.querySelector('.fib');
     if(!link)continue;
     out.push({kind:'verse',ref,label:safeRef(ref),text:el.querySelector('.fit')?.textContent||'',href:link.getAttribute('href')});n++;
    }
   }else if(key==='people'||key==='places'){
    for(const el of g.querySelectorAll('a.usrow')){
     if(n>=4)break;
     const href=el.getAttribute('href'),id=href.split('/').slice(2).join('/');
     out.push({kind:key==='people'?'person':'place',id,label:el.querySelector('b')?.textContent||'',text:el.querySelector('small')?.textContent||'',href});n++;
    }
   }else if(key==='topics'){
    for(const el of g.querySelectorAll(':scope > a.usrow,:scope > details.usdetail,:scope > .ustopics > a')){
     if(n>=4)break;
     if(el.tagName==='DETAILS'){
      const title=el.querySelector('summary')?.firstChild?.textContent.trim()||'';
      out.push({kind:'topic',id:'concept:'+norm(title),label:title,text:el.querySelector('p')?.textContent||'',href:'#/search/'+encodeURIComponent(title)});
     }else{
      const href=el.getAttribute('href');
      out.push({kind:'topic',id:href,label:el.querySelector('b')?.textContent||el.textContent.trim(),text:el.querySelector('small')?.textContent||'',href});
     }
     n++;
    }
   }
  }
  return out;
 }
 return {show,collect};
}
