import {SermonCard} from './sermoncard.js?v=0.1.140-1bd7c1c8';
import {loadTreeLinks,treeLink} from './treelinks.js?v=0.1.140-1bd7c1c8';
/* Live offline suggestions for universal Search and the Study Desk. */
const V=new URL(import.meta.url).search;
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const clip=(s,n=110)=>{s=String(s??'').replace(/<[^>]*>/g,'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cache=new Map();
let treeMap=new Map(),treeRequested=false;
function get(path,fallback=null){if(!cache.has(path))cache.set(path,fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()}).catch(()=>{cache.delete(path);return fallback}));return cache.get(path)}
const THUMBS={"gen-1-creation":"creation","gen-2-eden":"eden","gen-4-cain-abel":"cain","gen-6-noah":"noah","gen-11-babel":"babel","gen-12-call-of-abram":"call-of-abram","gen-18-19-sodom":"sodom","gen-28-jacobs-ladder":"jacobs-ladder","gen-32-jacob-wrestles":"jacob-wrestles","exod-14-red-sea":"redsea","1sam-17-david-goliath":"goliath","gen-22-abraham-isaac":"isaac","gen-37-45-joseph":"joseph","exod-3-burning-bush":"burning-bush","exod-7-12-plagues-passover":"plagues-passover","exod-19-32-sinai-golden-calf":"sinai-golden-calf","matt-26-27-crucifixion":"crucifixion","john-20-resurrection":"resurrection","acts-19-ephesus":"ephesus","luke-2-nativity":"nativity","dan-6-daniel":"daniel","jonah-1-jonah":"jonah","josh-6-jericho":"jericho","josh-7-8-ai":"ai","judg-13-16-samson":"samson","ruth-1-4-ruth":"ruth","1sam-1-3-samuel-call":"samuel-call","1sam-16-david-anointed":"david-anointed","1kgs-3-8-solomon":"solomon","1kgs-18-elijah-carmel":"elijah-carmel","esth-2-8-esther":"esther","dan-3-fiery-furnace":"fiery-furnace","matt-3-4-baptism-temptation":"baptism-temptation","matt-14-feeding-walking-water":"feeding-walking-water","john-11-lazarus":"lazarus","acts-2-pentecost":"pentecost","acts-9-damascus-road":"damascus-road","rev-21-new-jerusalem":"new-jerusalem","acts-16-philippi-prison":"philippi-prison","acts-27-paul-shipwreck":"paul-shipwreck","judg-4-5-deborah":"deborah","judg-6-7-gideon":"gideon"};
const ABBR={gen:'Gen',gn:'Gen',ex:'Exod',exo:'Exod',lev:'Lev',num:'Lev',dt:'Deut',deut:'Deut',ps:'Ps',psa:'Ps',psalm:'Ps',pss:'Ps',prov:'Prov',pr:'Prov',eccl:'Eccl',song:'Song',songs:'Song',isa:'Isa',jer:'Jer',ezek:'Ezek',dan:'Dan',obad:'Obad',mt:'Matt',matt:'Matt',mat:'Matt',mk:'Mark',mar:'Mark',lk:'Luke',lkj:'Luke',jn:'John',jhn:'John',joh:'John',ac:'Acts',act:'Acts',rom:'Rom',co:'1Cor',phil:'Phil',phl:'Phil',phlm:'Phlm',heb:'Heb',jas:'Jas',jm:'Jas',rev:'Rev',re:'Rev',apoc:'Rev'};
ABBR.num='Num';
const ICONS={book:'M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z',ref:'M5 4h14v16H5zM8 9h8M8 13h8M8 16h5',verse:'M5 4h14v16H5zM8 9h8M8 13h8M8 16h5',person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-2a8 8 0 0 1 16 0v2',place:'M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',scene:'M4 4h16v16H4zM10 8l6 4-6 4z',topic:'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',feeling:'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',recent:'M4 12a8 8 0 1 0 3-6.2M4 4v5h5M12 8v5l3 2'};
const LABELS={book:'Book',ref:'Passage',verse:'Verse',person:'Person',place:'Place',scene:'Scene',sermon:'Sermon',topic:'Topic',feeling:'Feeling'};
let data=null,loading=null,verses=[],verseLoading=null,verseTr='';
const bookKey=s=>{let n=norm(s);n=n.replace(/^(first|iii|ii|i|1st|2nd|3rd)\s+/,m=>({first:'1',i:'1','1st':'1',ii:'2','2nd':'2',iii:'3','3rd':'3'}[m.trim()]||m)+ ' ');return n.replace(/\s+/g,'')};
function dist(a,b,max=2){
 if(a===b)return 0;if(Math.abs(a.length-b.length)>max)return max+1;
 let prev=Array.from({length:b.length+1},(_,i)=>i),before=null;
 for(let i=1;i<=a.length;i++){const cur=[i];for(let j=1;j<=b.length;j++){let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,before[j-2]+1);cur[j]=v}before=prev;prev=cur}
 return prev[b.length];
}
const distCache=new Map();
const rawDist=dist;
// Cache repeated comparisons across people, aliases, and topics.
function cachedDist(a,b,max=2){const k=a+'|'+b+'|'+max;let v=distCache.get(k);if(v===undefined){if(distCache.size>20000)distCache.clear();v=rawDist(a,b,max);distCache.set(k,v)}return v}
function section(id,raw){
 if(['Matt','Mark','Luke','John'].includes(id))return 'Gospel';
 return ({paul:'Epistle',general:'Epistle',acts:'Acts','major-prophets':'Major Prophets',law:'Law',torah:'Law',pentateuch:'Law',history:'History',historical:'History',wisdom:'Wisdom',poetry:'Poetry',wisdom_poetry:'Wisdom','major-prophets':'Major Prophets',major_prophets:'Major Prophets','minor-prophets':'Minor Prophets',epistles:'Epistle',pauline:'Epistle',prophecy:'Prophecy'})[raw]||(raw?raw.replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase()):'Bible');
}
const arr=x=>Array.isArray(x)?x:x==null?[]:[x];
function entity(kind,title,sub,href,extra={}){
 const e={kind,title:String(title||''),sub:String(sub||LABELS[kind]||''),href,...extra};
 e.n=norm(e.title);e.alias=arr(extra.aliases).flat().map(norm).filter(Boolean);
 e.terms=[{t:e.n,w:[...new Set([e.n,...e.alias].join(' ').split(' '))]}];
 e.body=norm([e.title,...e.alias,e.sub].join(' '));
 return e;
}
async function load(){
 if(data){treeMap=await loadTreeLinks();await loadSuggestedSermons();return data;}
 if(!loading)loading=(async()=>{
  const [b,p,pl,sc,ix,fd,intro,rich]=await Promise.all([
   get('data/books.json',{books:[]}),get('data/people/catalog.json',[]),get('data/places.json',{places:[]}),get('data/scenes/index.json',[]),
   get('data/find-it-index.json',{concepts:[]}),get('data/feelings.json',{feelings:[]}),get('data/theology/book-intros.json',{books:[]}),get('data/theology/book-intros-rich.json',{books:[]}),loadTreeLinks()]);
  treeMap=await loadTreeLinks();
  const books=(b.books||[]).map(x=>({...x,originalName:x.name,name:x.name.replace(/^(III|II|I) /,m=>({'I ':'1 ','II ':'2 ','III ':'3 '}[m]))})),by=new Map(books.map(x=>[x.id,x])),intros=new Map((intro.books||[]).map(x=>[x.id,x]));
  const items=[];
  for(const x of books)items.push(entity('book',x.name,section(x.id,intros.get(x.id)?.section)+' · '+x.chapters+' ch','#/read/'+x.id+'/1',{book:x.id,aliases:[x.id,x.bsbName,x.originalName].filter(Boolean)}));
  for(const x of p||[])items.push(entity('person',x.name,x.role||x.title||'Person','#/person/'+x.id,{id:x.id,img:x.card||x.portrait||'',aliases:[...arr(x.aliases),...arr(x.names)]}));
  for(const x of (Array.isArray(pl)?pl:pl.places||[]))items.push(entity('place',x.name,x.region||clip(x.desc,80)||'Place','#/map/'+x.id,{id:x.id,img:x.art||x.img||'',aliases:arr(x.aliases)}));
  for(const x of sc||[])if(x.status!=='coming'&&x.status!=='draft')items.push(entity('scene',x.title,'Living Scene',x.deepLink||'#/scene/'+x.id,{id:x.id,img:THUMBS[x.id]?'art/thumbs/'+THUMBS[x.id]+'.jpg':''}));
  for(const x of ix.concepts||[])items.push(entity(x.category==='feeling'?'feeling':'topic',x.title,clip(x.summary)||'Topic',x.refs?.[0]?readRef(x.refs[0]):'#/search/'+encodeURIComponent(x.title),{id:'concept:'+norm(x.title),aliases:[...arr(x.keywords),...arr(x.phrases)]}));
  for(const x of fd.feelings||[])items.push(entity('feeling',x.label,'Feeling'+(x.refs?.[0]?' · '+labelRef(by,x.refs[0]):''),x.refs?.[0]?readRef(x.refs[0]):'#/search/'+encodeURIComponent(x.label),{feeling:x.id,aliases:[...arr(x.synonyms),...arr(x.phrases)]}));
  const outlines=new Map((rich.books||[]).map(x=>[x.book_id,x.structure_outline||[]]));
  data={books,by,items,outlines};
  await loadSuggestedSermons();
  return data;
 })().finally(()=>{loading=null});
 return loading;
}
function readRef(r){const a=String(r||'').replace(/\//g,'.').split('.');return '#/read/'+a[0]+'/'+(parseInt(a[1],10)||1)+(parseInt(a[2],10)?'/'+parseInt(a[2],10):'')}
function labelRef(by,r){const a=String(r||'').replace(/\//g,'.').split('.');return (by.get(a[0])?.name||a[0])+' '+a[1]+(a[2]?':'+a[2]:'')}
function translation(){try{return localStorage.getItem('lw.trans')==='bsb'?'bsb':'kjv'}catch(e){return 'kjv'}}
async function loadVerses(){
 const tr=translation();
 if(verseLoading&&verseTr===tr)return verseLoading;
 verseTr=tr;verses=[];
 verseLoading=(async()=>{
  const d=await load(),all=[];
  for(let i=0;i<d.books.length;i+=6){
   const batch=d.books.slice(i,i+6);
   const bs=await Promise.all(batch.map(b=>get('data/'+tr+'/'+b.id+'.json')));
   if(verseTr!==tr)return;
   bs.forEach((bk,j)=>{if(!bk)return;bk.ch.forEach((ch,c)=>ch.forEach((t,v)=>{const text=String(t||'').replace(/<[^>]*>/g,'');all.push({b:batch[j].id,c:c+1,v:v+1,text,n:' '+norm(text)+' '})}))});
   verses=all;
   await new Promise(r=>setTimeout(r,0));
  }
 })();
 return verseLoading;
}
function bookMatches(q){
 if(!data)return [];
 const k=bookKey(q);if(!k)return [];
 const out=[];
 for(const b of data.books){
  const names=[bookKey(b.name),bookKey(b.id),bookKey(b.bsbName||b.name)];
  let score=99;
  if(names.includes(k)||ABBR[k]===b.id)score=0;
  else if(names.some(n=>n.startsWith(k))&&(!/^\d/.test(k)||k.length>=2))score=1;
  else {
   const first=k.match(/^[123]/)?.[0]||'';
   if(!first||names[0].startsWith(first)){
    if(k.length>=3){
     const max=k.length>=7?2:1;
     for(const n of names.slice(0,1)){
      const d=dist(k,n,max);
      if(d<=max)score=Math.min(score,2+d);
      else if(k.length>=4&&n.length>k.length){const p=dist(k,n.slice(0,k.length),max);if(p<=max)score=Math.min(score,4+p)}
     }
     /* Numbered-book abbreviations, e.g. "1 cor". */
    }
    const m=k.match(/^([123])([a-z]+)$/);
    if(m){
     const short={cor:'Cor',co:'Cor',sa:'Sam',sam:'Sam',kgs:'kgs',ki:'kgs',kg:'kgs',chr:'Chr',ch:'Chr',th:'Thess',thes:'Thess',ti:'Tim',tim:'Tim',pe:'Pet',pet:'Pet',jn:'John',jo:'John',jhn:'John'}[m[2]];
     if(short&&b.id.toLowerCase()===(m[1]+short).toLowerCase())score=0;
    }
   }
  }
  if(score<99)out.push({b,score});
 }
 return out.sort((a,b)=>a.score-b.score);
}
function heading(b,c,v){
 const list=data.outlines.get(b.id)||[];
 let h=list.find(x=>c>=x.chapter_start&&c<=x.chapter_end);
 if(v&&list.length){
  for(const x of list){
   const m=String(x.ref_range||'').match(/^[^.]+[.](\d+)[.](\d+)[-](?:(\d+)[.])?(\d+)$/);
   if(!m)continue;
   const a=+m[1]*1000+ +m[2],z=+(m[3]||m[1])*1000+ +m[4],p=c*1000+v;
   if(p>=a&&p<=z){h=x;break}
  }
 }
 if(!h)return '';
 return String(h.title||'').replace(/^Discourse\s+\d+:\s*/i,'').replace(/^The (?=Sermon on the Mount)/,'');
}
function parse(q){
 const raw=String(q||'').trim().toLowerCase();
 const m=raw.match(/^(.+?)\s*(\d+)(?:\s*(?::|\.|\s)\s*(\d+))?(?:\s*[-–]\s*(\d+))?\s*$/);
 /* A leading numeral belongs to the book, not the chapter. */
 const candidates=[];
 const re=/(\d+)/g;let x;
 while((x=re.exec(raw))){if(x.index>0)candidates.push(x.index)}
 for(const at of candidates){
  const left=raw.slice(0,at).trim(),right=raw.slice(at).trim();
  const r=right.match(/^(\d+)(?:\s*[:.]\s*(\d+)|\s+(\d+))?(?:\s*[-–]\s*(?:\d+\s*:\s*)?(\d+))?$/);
  if(!r||!left)continue;
  const found=bookMatches(left);
  if(!found.length)continue;
  const best=found.filter(f=>f.score===found[0].score);
  for(const {b} of best){
   const c=+r[1],v=+(r[2]||r[3]||0);
   if(c<1||c>b.chapters)continue;
   if(v&&b.verses&&v>b.verses[c-1])continue;
   return {b,c,v};
  }
 }
 return null;
}
function matchEntity(e,q){
 const qs=q.split(' ').filter(Boolean);if(!qs.length)return 0;
 if(e.n===q)return 120;
 if(e.n.startsWith(q))return 100;
 if(e.alias.includes(q))return 92;
 let total=0;
 for(const w of qs){
  let best=0;
  for(const term of e.terms){
   for(const t of term.w){
    if(t===w)best=Math.max(best,80);
    else if(t.startsWith(w))best=Math.max(best,66);
    else if(w.length>=3&&t.length>=3){
     const max=w.length>=7?2:1;
     if(t.length>=w.length-1&&t.length<=w.length+max){const d=cachedDist(w,t,max);if(d<=max)best=Math.max(best,52-d*6)}
     if(w.length>=4&&t.length>w.length){const d=cachedDist(w,t.slice(0,w.length),max);if(d<=max)best=Math.max(best,40-d*5)}
    }
    if(best>=80)break;
   }
   if(best>=80)break;
  }
  if(!best)return 0;
  total+=best;
 }
 return total/qs.length;
}
const STOP=new Set(['a','an','the','of','and','to','in','on','is','i']);
const rank={book:1,person:2,place:2.5,topic:3,feeling:3,scene:3.5,verse:4,sermon:3.6};
function snippet(text,ts){
 const low=text.toLowerCase();let at=-1;
 for(const t of ts){const i=low.indexOf(t);if(i>=0&&(at<0||i<at))at=i}
 if(text.length<=115||at<45)return clip(text,115);
 let start=text.lastIndexOf(' ',Math.max(0,at-35));start=start<0?0:start+1;
 return '…'+clip(text.slice(start),114);
}

let sermonsLoading=null;
function sermonsEnabled(){
 if(document.body.classList.contains('standalone'))return false;
 return store.get('lw.watchQA',false)===true||sermonFlag;
}
let sermonFlag=false;
function loadSuggestedSermons(){
 if(!data)return Promise.resolve();
 if(sermonsLoading)return sermonsLoading;
 sermonsLoading=(async()=>{
  const flags=await get('data/flags.json',{});
  sermonFlag=!!(flags&&flags.on&&flags.on['feature.watch']===true);
  if(!sermonsEnabled()){sermonsLoading=null;return}
  const [w,c]=await Promise.all([get('data/watch/index.json',{videos:[]}),get('data/watch/classics.json',{sermons:[]})]);
  const add=(v,classic)=>{
   if(!v||!v.id||!v.title||v.sample)return;
   const by=classic?(v.preacher||''):(v.speaker||'');
   data.items.push(entity('sermon',v.title,by||'Sermon',(classic?'#/watch/c/':'#/watch/')+encodeURIComponent(v.id),{id:v.id,aliases:[by],sermon:{id:v.id,title:v.title,speaker:v.speaker||'',preacher:v.preacher||''},classic}));
  };
  for(const v of (w&&w.videos)||[])add(v,false);
  for(const v of (c&&c.sermons)||[])add(v,true);
 })().catch(e=>{sermonsLoading=null;console.error(e)});
 return sermonsLoading;
}
function search(query){
 if(!data)return [];
 const q=norm(query);if(!q)return [];
 const sa=document.body.classList.contains('standalone'),out=[],seen=new Set();
 const add=e=>{if(!e)return;const k=e.kind==='feeling'&&e.feeling?'f:'+e.feeling:['ref','verse'].includes(e.kind)?e.href:e.kind+':'+e.title+':'+e.href;if(seen.has(k))return;seen.add(k);out.push(e)};
 const ref=parse(query);
 if(ref){
  const {b,c,v}=ref,title=b.name+' '+c+(v?':'+v:''),h=heading(b,c,v);
  const verse=v?verses.find(x=>x.b===b.id&&x.c===c&&x.v===v):null;
  const base={kind:'ref',title:title+(h?' · '+h:''),fill:title,sub:verse?clip(verse.text):v?'Verse':'Chapter · '+translation().toUpperCase(),href:'#/read/'+b.id+'/'+c+(v?'/'+v:''),ref:b.id+'.'+c+(v?'.'+v:''),text:verse?.text||''};
  add(base);
  if(!v&&b.verses){
   for(let n=1;n<=Math.min(3,b.verses[c-1]);n++){const x=verses.find(y=>y.b===b.id&&y.c===c&&y.v===n);if(x)add({kind:'verse',title:b.name+' '+c+':'+n,sub:clip(x.text),text:x.text,ref:b.id+'.'+c+'.'+n,href:'#/read/'+b.id+'/'+c+'/'+n})}
  }
  return out;
 }
 const scored=[],bm=new Map(bookMatches(query).map(x=>[x.b.id,x.score]));
 for(const e of data.items){
  if(sa&&['person','place','scene','sermon'].includes(e.kind))continue;
  let s=0;
  if(e.kind==='book'){
   if(bm.has(e.book))s=120-bm.get(e.book)*10;
  }else s=matchEntity(e,q);
  if(s)scored.push({e,s});
 }
 scored.sort((a,b)=>rank[a.e.kind]-rank[b.e.kind]||b.s-a.s||a.e.title.length-b.e.title.length);
 const counts={},limit={book:4,person:3,place:2,topic:3,feeling:3,scene:2,sermon:3};
 for(const {e} of scored){
  const group=e.kind==='feeling'?'topic':e.kind;
  if((counts[group]||0)>=limit[e.kind])continue;
  counts[group]=(counts[group]||0)+1;add(e);
  if(out.length>=8)break;
 }
 const numericBook=/^[123]\s/.test(q)&&bm.size>0;
 if(q.length>=2&&!numericBook){
  const all=q.split(' ').filter(w=>w.length>1),meaningful=all.filter(w=>!STOP.has(w));
  const ts=meaningful.length?meaningful:all;
  let found=0;
  const phrase=' '+q,prefer=[];
  if(ts.length)for(const x of verses){
   const phraseHit=x.n.includes(' '+q+' ')||x.n.includes(' '+q);
   if(!phraseHit&&!ts.every(t=>x.n.includes(' '+t)))continue;
   const item={kind:'verse',title:data.by.get(x.b).name+' '+x.c+':'+x.v,sub:snippet(x.text,ts),text:x.text,ref:x.b+'.'+x.c+'.'+x.v,href:'#/read/'+x.b+'/'+x.c+'/'+x.v};
   if(x.n.includes(phrase))prefer.unshift(item);else prefer.push(item);
   if(++found>=3)break;
  }
  /* Famous verses and exact phrases are helpful even when earlier books match. */
  const cap=Math.max(2,Math.min(3,11-out.length));
  for(const item of prefer.slice(0,cap))add(item);
 }
 if(out.length<5&&q.length>=3&&!numericBook){
  for(const e of data.items){
   if(sa&&['person','place','scene','sermon'].includes(e.kind))continue;
   if(e.kind!=='book'&&q.split(' ').every(t=>(' '+e.body).includes(' '+t)))add(e);
   if(out.length>=8)break;
  }
 }
 if(sermonsEnabled()){
  const found=scored.filter(x=>x.e.kind==='sermon').slice(0,3).map(x=>x.e);
  for(const e of found.reverse()){
   if(out.includes(e))out.splice(out.indexOf(e),1);
   out.unshift(e);
  }
 }
 return out.slice(0,10);
}
function recentItems(){
 const rec=store.get('lw.recentSearches',[]),targets=store.get('lw.recentSearchTargets',{});
 return (Array.isArray(rec)?rec:[]).filter(x=>typeof x==='string').slice(0,6).map(q=>{
  const t=targets&&targets[q];
  return t&&typeof t==='object'?{...t,kind:'recent',title:q,sub:t.title&&t.title!==q?t.title:'Recent search'}:{kind:'recent',title:q,sub:'Recent search',query:q,href:'#/search/'+encodeURIComponent(q)};
 });
}
function remember(q,e){
 q=String(q||'').trim();if(!q)return;
 const old=store.get('lw.recentSearches',[]),a=[q,...(Array.isArray(old)?old:[]).filter(x=>typeof x==='string'&&x.toLowerCase()!==q.toLowerCase())].slice(0,8);
 store.set('lw.recentSearches',a);
 const targets=store.get('lw.recentSearchTargets',{})||{};
 if(e&&e.kind!=='recent')targets[q]={kind:e.kind,title:e.title,sub:e.sub,href:e.href,img:e.img||'',feeling:e.feeling||'',ref:e.ref||'',text:e.text||'',id:e.id||''};
 for(const k of Object.keys(targets))if(!a.includes(k))delete targets[k];
 store.set('lw.recentSearchTargets',targets);
}

const panel=document.createElement('div');panel.id='lw-suggestions';panel.className='lwsg';panel.hidden=true;panel.setAttribute('role','listbox');panel.setAttribute('aria-label','Search suggestions');
document.body.appendChild(panel);
let input=null,items=[],active=-1,timer=0,seq=0,shownQuery=null;
const isInput=e=>e&&e.matches&&e.matches('#sq,#dksearch');
function position(){
 if(!input||panel.hidden)return;
 if(!input.isConnected){close();return}
 const r=input.getBoundingClientRect(),vv=window.visualViewport;
 const bottom=vv?vv.offsetTop+vv.height:innerHeight;
 const width=Math.min(innerWidth-16,Math.max(r.width,Math.min(innerWidth-16,320)));
 const left=Math.max(8,Math.min(r.left,innerWidth-width-8));
 panel.style.left=left+'px';panel.style.top=(r.bottom+4)+'px';panel.style.width=width+'px';
 panel.style.maxHeight=Math.max(120,Math.min(460,bottom-r.bottom-12))+'px';
}
function close(){
 clearTimeout(timer);seq++;panel.hidden=true;active=-1;
 if(input){input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
 document.querySelectorAll('.lwsg-desk-open').forEach(e=>e.classList.remove('lwsg-desk-open'));
}
function icon(e){
 if(e.img)return '<img src="'+esc(e.img)+'" alt="" loading="lazy" decoding="async">';
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(ICONS[e.kind]||ICONS.topic)+'"/></svg>';
}
function addable(e){return input?.id==='dksearch'&&(['person','place','topic'].includes(e.kind)&&e.id||((e.kind==='verse'||e.kind==='ref')&&e.ref&&e.ref.split('.').length===3&&e.text))}
function suggestionTree(e){
 const href=String(e.href||'');
 if(!href.startsWith('#/person/'))return '';
 const id=href.slice('#/person/'.length);
 return treeLink(treeMap,id,e.title);
}
function sermonSuggestion(e){
 const href=String(e.href||'');
 if(!href.startsWith('#/watch/'))return '';
 if(!data||!sermonsEnabled())return '';
 const x=data.items.find(v=>v.kind==='sermon'&&v.href===href);
 if(!x)return '';
 return SermonCard(x.sermon,{layout:'suggestion',classic:x.classic,meta:x.sermon.speaker||x.sermon.preacher||''});
}
function render(list,q){
 items=list;active=-1;shownQuery=q;
 if(!treeRequested){treeRequested=true;loadTreeLinks().then(m=>{treeMap=m;if(input&&input.isConnected&&!panel.hidden)render(items,shownQuery)})}
 if(!input)return;
 input.removeAttribute('aria-activedescendant');
 if(!list.length){panel.hidden=!q;if(q){panel.innerHTML='<div class="lwsg-empty">No suggestions yet</div>';}input.setAttribute('aria-expanded',String(!panel.hidden));position();return}
 const desk=input.id==='dksearch';
 panel.innerHTML=(!q?'<div class="lwsg-head">Recent searches</div>':'')+list.map((e,i)=>'<div class="lwsg-row'+(suggestionTree(e)?' lw-tree-suggestion':'')+'" id="lwsg-'+i+'"><button type="button" class="lwsg-main" role="option" aria-selected="false" data-go="'+i+'">'+(sermonSuggestion(e)||('<span class="lwsg-icon">'+icon(e)+'</span><span class="lwsg-text"><b>'+esc(e.title)+'</b><small>'+esc(e.kind==='recent'?e.sub:(e.kind==='book'||e.sub.startsWith((LABELS[e.kind]||'')+' · ' )?'':(LABELS[e.kind]||'')+' · ')+e.sub)+'</small></span>'))+'</button>'+(desk&&addable(e)?'<button type="button" class="lwsg-add" data-add="'+i+'" aria-label="Add '+esc(e.title)+' to study" title="Add to study">+</button>':'')+'<button type="button" class="lwsg-fill" data-fill="'+i+'" aria-label="Fill search with '+esc(e.fill||e.title)+'">↖</button>'+suggestionTree(e)+'</div>').join('');
 panel.hidden=false;input.setAttribute('aria-expanded','true');
 if(desk)input.closest('.dksearch')?.classList.add('lwsg-desk-open');
 position();
}
function attach(el){
 if(input&&input!==el)close();
 input=el;input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',panel.id);
 if(!input.hasAttribute('aria-expanded'))input.setAttribute('aria-expanded','false');
}
async function update(el=input){
 if(!el||!el.isConnected)return;
 attach(el);clearTimeout(timer);
 const q=el.value.trim(),id=++seq;
 if(!q){render(recentItems(),q);preload();return}
 await load();
 if(id!==seq||input!==el||!el.isConnected)return;
 const start=performance.now();render(search(q),q);panel.dataset.ms=(performance.now()-start).toFixed(1);
}
function preload(){
 if(verseLoading&&verseTr===translation())return;
 loadVerses().then(()=>{
  if(input&&input.isConnected&&!panel.hidden&&active<0&&input.value.trim()===shownQuery&&shownQuery)render(search(shownQuery),shownQuery);
 }).catch(e=>console.error(e));
}
function fill(i){
 const e=items[i];if(!e||!input)return;
 input.value=e.fill||(e.kind==='recent'?e.title:e.title);
 input.focus({preventScroll:true});input.setSelectionRange?.(input.value.length,input.value.length);
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
async function go(e){
 if(!e||!input)return;
 const source=input;
 if(e.kind==='recent'){
  if(e.feeling||(e.kind&&e.href)){} 
  remember(e.title,null);
  const targets=store.get('lw.recentSearchTargets',{})||{};
  const saved=targets[e.title];
  close();
  if(saved?.feeling&&window.LW_FEEL){await window.LW_FEEL.openFeeling(saved.feeling,false);return}
  if(location.hash!==e.href)location.hash=e.href;
  return;
 }
 remember(source.value.trim()||e.title,e);
 close();
 if(e.feeling&&window.LW_FEEL){await window.LW_FEEL.openFeeling(e.feeling,false);return}
 if(e.href){if(location.hash===e.href)source.blur();else{if(/^#\/search(?:[/?]|$)/.test(location.hash)&&/^#\/read\//.test(e.href)&&['verse','scripture','reference','ref','bible'].includes(String(e.kind||'').toLowerCase()))window.lw?.ach?.linkOpened?.(e.href,'search');location.hash=e.href}}
}
async function addDesk(e,b){
 if(!e||!input)return;
 const it=['person','place','topic'].includes(e.kind)
  ?{kind:e.kind,sourceId:e.id,label:e.title,text:e.sub,href:e.href}
  :{kind:'verse',ref:e.ref,label:e.fill||e.title,text:e.text||e.sub,href:e.href};
 close();
 input.dispatchEvent(new CustomEvent('lwsuggest-add',{detail:it}));
}
document.addEventListener('focusin',e=>{
 if(!isInput(e.target))return;
 if(e.target.id==='sq'&&!e.target.closest('.fi-universal'))return;
 attach(e.target);update(e.target);preload();
});
document.addEventListener('input',e=>{
 if(!isInput(e.target)||e.isComposing)return;
 if(e.target.id==='sq'&&!e.target.closest('.fi-universal'))return;
 attach(e.target);clearTimeout(timer);seq++;active=-1;shownQuery=null;
 timer=setTimeout(()=>update(e.target),120);
});
document.addEventListener('keydown',e=>{
 if(!isInput(e.target)||e.isComposing)return;
 if(e.target.id==='sq'&&!e.target.closest('.fi-universal'))return;
 if(e.key==='Escape'){if(!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close()}return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();e.stopImmediatePropagation();
  if(panel.hidden){update(e.target);return}
  if(!items.length)return;
  active=e.key==='ArrowDown'?(active+1)%items.length:(active<=0?items.length-1:active-1);
  panel.querySelectorAll('.lwsg-row').forEach((r,i)=>{r.classList.toggle('active',i===active);r.querySelector('[role=option]').setAttribute('aria-selected',String(i===active))});
  input.setAttribute('aria-activedescendant','lwsg-'+active);
  panel.querySelector('#lwsg-'+active)?.scrollIntoView({block:'nearest'});return;
 }
 if(e.key==='Tab'){close();return}
 if(e.key==='Enter'&&e.target.id==='sq'){
  e.preventDefault();e.stopImmediatePropagation();
  const el=e.target,q=el.value.trim();clearTimeout(timer);seq++;close();
  if(!q)return;
  el.dataset.shortSearch='';
  if(q.length===1){
   el.dataset.shortSearch='1';
   const out=el.closest('.fi-universal')?.querySelector('.fires');
   const info=el.closest('.fi-universal')?.querySelector('.sinfo');
   if(out){out.innerHTML='<div class="sp2-empty"><p class="dim" role="status">Type at least two letters to search for Bible verses.</p></div>';delete out.dataset.sp2dirty;}
   if(info)info.textContent='';
   el.blur();return;
  }
  remember(q,null);el.blur();
  const h='#/search/'+encodeURIComponent(q);
  if(location.hash!==h)location.hash=h;
  else el.form?.requestSubmit();
  return;
 }
 if(e.key==='Enter'){
  const el=e.target,q=el.value.trim();
  if(!q&&(panel.hidden||active<0))return;
  e.preventDefault();e.stopImmediatePropagation();
  const selected=!panel.hidden&&active>=0?items[active]:null;
  if(selected){go(selected);return}
  clearTimeout(timer);
  (async()=>{
   await load();
   if(!el.isConnected||el.value.trim()!==q)return;
   attach(el);let list=search(q);
   if(!list.length&&verseLoading){await verseLoading;if(!el.isConnected||el.value.trim()!==q)return;list=search(q)}
   if(list[0]){await go(list[0]);return}
   close();
   if(el.id==='sq'){remember(q);location.hash='#/search/'+encodeURIComponent(q)}
  })().catch(err=>console.error(err));
 }
},true);
panel.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});
panel.addEventListener('click',e=>{
 if(e.target.closest('.lw-tree-link')){close();return}
 const f=e.target.closest('[data-fill]'),a=e.target.closest('[data-add]'),g=e.target.closest('[data-go]');
 if(f){fill(+f.dataset.fill);return}
 if(a){addDesk(items[+a.dataset.add],a).catch(err=>console.error(err));return}
 if(g)go(items[+g.dataset.go]).catch(err=>console.error(err));
});
panel.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.replaceWith(document.createTextNode('•'))},true);
document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&e.target!==input)close()},true);
document.addEventListener('click',e=>{
 if(e.target.closest('[data-usclear]')){store.set('lw.recentSearchTargets',{});if(input&&!input.value.trim())render([],'')}
 if(isInput(e.target)&&panel.hidden){attach(e.target);update(e.target)}
});
document.addEventListener('submit',e=>{if(e.target.querySelector('#sq'))close()},true);
window.addEventListener('hashchange',close);
window.addEventListener('resize',position);
window.visualViewport?.addEventListener('resize',position);
document.addEventListener('scroll',e=>{if(e.target!==panel&&!panel.contains(e.target))position()},true);
