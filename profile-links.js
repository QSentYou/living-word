/* Profile text links. All changes are made to the rendered profile only. */
const V=new URL(import.meta.url).search;
const RX=s=>String(s).replace(/[.*+?^$()|[\]\\{}]/g,'\\$&');
const fold=s=>String(s??'').replace(/[-\u2010-\u2015]/g,'-').replace(/[’]/g,"'").replace(/\u00c6/g,'Ae').replace(/\u00e6/g,'ae').trim();
const LB='(?<![\\p{L}\\p{N}_\\-\u2010-\u2015])';
const RB='(?![\\p{L}\\p{N}_\\-\u2010-\u2015])';
const DASH='[-\\u2010-\\u2015]';
const MAJOR={Jerusalem:'jerusalem',Egypt:'egypt',Canaan:'canaan',Chanaan:'canaan',Babylon:'babylon',Galilee:'galilee-region',Nazareth:'nazareth',Bethlehem:'bethlehem',Judea:'judea',Judaea:'judea',Samaria:'samaria',Jordan:'jordan',Damascus:'damascus',Jericho:'jericho',Sinai:'sinai',Horeb:'sinai',Rome:'rome',Corinth:'corinth',Ephesus:'ephesus',Athens:'athens',Caesarea:'caesarea',Nineveh:'nineveh',Sodom:'sodom',Gomorrah:'sodom',Philippi:'philippi',Tarsus:'tarsus',Thessalonica:'thessalonica',Bethel:'bethel',Beersheba:'beersheba','Mount of Olives':'mount-of-olives',Olivet:'mount-of-olives',Calvary:'golgotha','Dead Sea':'dead-sea',Euphrates:'euphrates',Sidon:'sidon',Tyre:'tyre',Cyprus:'cyprus',Macedonia:'macedonia',Assyria:'assyria',Syria:'syria'};
const EXTRA={Gen:['Gn','Ge'],Exod:['Ex','Exo'],Lev:['Lv','Le'],Num:['Nu','Nb','Nm'],Deut:['Dt','Deu'],Josh:['Jos'],Judg:['Jdg','Jud','Jg','Judge'],'1Sam':['1Sm'],'2Sam':['2Sm'],'1Kgs':['1Ki','1Kin'],'2Kgs':['2Ki','2Kin'],'1Chr':['1Ch'],'2Chr':['2Ch'],Esth:['Est'],Ps:['Psalm','Psa','Pss'],Prov:['Pr','Prv','Pro'],Eccl:['Ecc','Ec','Eccles','Qoh'],Song:['Song of Songs','Songs','SOS','Canticles','Cant'],Isa:['Is'],Ezek:['Eze','Ezk'],Hos:['Ho'],Obad:['Ob','Oba'],Mic:['Mc'],Nah:['Na'],Hab:['Hb'],Zeph:['Zep','Zp'],Hag:['Hg'],Zech:['Zec','Zc'],Mal:['Ml'],Matt:['Mt','Mat'],Mark:['Mk','Mr','Mar'],Luke:['Lk','Lu'],John:['Jn','Joh','Jhn'],Acts:['Ac','Acts of the Apostles'],Rom:['Ro','Rm'],'1Cor':['1Co'],'2Cor':['2Co'],Gal:['Ga'],Eph:['Ephes'],Phil:['Php','Ph'],Col:['Co'],'1Thess':['1Th','1Thes'],'2Thess':['2Th','2Thes'],'1Tim':['1Ti'],'2Tim':['2Ti'],Titus:['Tit'],Phlm:['Phm','Philem'],Heb:['He'],Jas:['Jm'],'1Pet':['1Pe','1Pt'],'2Pet':['2Pe','2Pt'],'1John':['1Jn','1Joh'],'2John':['2Jn','2Joh'],'3John':['3Jn','3Joh'],Jude:['Jud'],Rev:['Re','Rv','Revelation','Revelations','Apocalypse']};

function namePattern(n){
 return [...n].map(c=>{
   if(c==='-')return DASH;
   if(c==="'")return "['’]";
   if(c===' ')return '\\s+';
   return RX(c);
 }).join('').replace(/^Ae/,'(?:Ae|Æ)');
}
const add=(m,k,v)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(v)};

export function createProfileLinks(ctx){
 let books=[],byBook=new Map(),aliases=new Map(),refRe=null;
 let loaded=null,placeData=null,index=null,indexSig='';
 const saved=new Map();
 let restoring=null;

 function initBooks(){
   if(refRe)return;
   books=ctx.books()||[];
   for(const b of books){
     byBook.set(b.id,b);
     const names=[b.id,b.name,b.bsbName,...(EXTRA[b.id]||[])].filter(Boolean);
     for(let n of names){
       n=n.replace(/^III\s+/,'3 ').replace(/^II\s+/,'2 ').replace(/^I\s+/,'1 ');
       const m=/^([1-3])\s*(.+)$/.exec(n);
       const forms=m?[m[1]+' '+m[2],m[1]+m[2],['','I','II','III'][+m[1]]+' '+m[2],['','First','Second','Third'][+m[1]]+' '+m[2]]:[n];
       for(const f of forms)if(!aliases.has(f.toLowerCase()))aliases.set(f.toLowerCase(),b.id);
     }
   }
   const alt=[...aliases.keys()].sort((a,b)=>b.length-a.length).map(n=>n.split(' ').map(RX).join('\\s+')).join('|');
   refRe=new RegExp('(?<![\\p{L}\\p{N}_])'+'('+alt+')(\\.?\\s*|\\.)(\\d+)(?:\\s*:\\s*(\\d+)|\\.(\\d+))?(?![\\p{L}\\p{N}_])','giu');
 }

 const valid=(b,c,v)=>{const B=byBook.get(b);if(!B||!Number.isInteger(c)||c<1||c>B.chapters)return false;if(!v)return true;return Number.isInteger(v)&&v>=1&&v<=(B.verses?.[c-1]||176)};
 const href=(b,c,v,end)=>'#/read/'+encodeURIComponent(b)+'/'+c+(v?'/'+v+(end&&end>v?'-'+end:''):'');

 function parseFrom(s,start,b,c,v,initialEnd){
   // Extend the first segment and then read any comma/semicolon list in the same book.
   const out=[];
   let pos=initialEnd;
   const segment=(a,ch,ve)=>{
     let end=pos,endVerse=0;
     const tail=s.slice(pos);
     const r=new RegExp('^\\s*'+DASH+'\\s*(\\d+)(?::(\\d+))?').exec(tail);
     if(r){
       const ok=r[2]?valid(b,+r[1],+r[2])&&(+r[1]>ch):ve?valid(b,ch,+r[1])&&+r[1]>=ve:valid(b,+r[1],0)&&+r[1]>=ch;
       if(ok){end=pos+r[0].length;if(ve&&!r[2])endVerse=+r[1]}
     }
     const suf=/^[ab](?![\p{L}\p{N}])/u.exec(s.slice(end));
     if(suf&&ve)end+=1;
     const ff=/^ff?(?![\p{L}\p{N}])/u.exec(s.slice(end));
     if(ff&&ve)end+=ff[0].length;
     pos=end;
     const ok=valid(b,ch,ve);
     out.push({a,b:end,type:'verse',href:ok?href(b,ch,ve,endVerse):null,book:b,ch,ve});
   };
   segment(start,c,v);
   while(true){
     const last=out[out.length-1];
     const m=/^(?:\s*([,;])\s*(?:and\s+)?|\s+and\s+)(\d+)(?::(\d+))?/.exec(s.slice(pos));
     if(!m)break;
     const rest=s.slice(pos+m[0].length);
     // A number beginning the next reference, such as "2 Samuel 3:4", is not a list item.
     if(/^\s*\p{L}/u.test(rest)&&!/^[ab](?![\p{L}])/u.test(rest)&&!/^ff?(?![\p{L}])/u.test(rest))break;
     if(/^\s*(?:BC|AD|B\.C\.|A\.D\.)\b/i.test(rest))break;
     const sep=m[1]||',';
     let ch,ve;
     if(m[3]){ch=+m[2];ve=+m[3]}
     else if(last.ve&&sep!==';'){ch=last.ch;ve=+m[2]}
     else if(!last.ve){ch=+m[2];ve=0}
     else {ch=+m[2];ve=0}
     if(!valid(b,ch,ve))break;
     const a=pos+m[0].indexOf(m[2],m[0].length-(m[2]+(m[3]?':'+m[3]:'')).length);
     pos+=m[0].length;
     segment(a,ch,ve);
   }
   return out;
 }

 function refs(s,contextBook=null){
   initBooks();
   const hits=[];
   refRe.lastIndex=0;
   let m,consumed=0;
   while((m=refRe.exec(s))){
     if(m.index<consumed)continue;
     const key=m[1].toLowerCase().replace(/\s+/g,' ');
     const b=aliases.get(key);
     if(!b)continue;
     // Require whitespace or a dot between the book and the chapter.
     if(!m[2])continue;
     let c=+m[3],v=+(m[4]||m[5]||0);
     const B=byBook.get(b);
     if(!v){
       // Chapter-only references must use a capitalized book name.
       if(/^\p{Ll}/u.test(m[1]))continue;
       if(B.chapters===1&&c>1&&valid(b,1,c)){v=c;c=1}
       if(/^\s*(?:BC|AD|years?|cm)\b/i.test(s.slice(refRe.lastIndex)))continue;
     }
     const got=parseFrom(s,m.index,b,c,v,refRe.lastIndex);
     hits.push(...got);
     consumed=got[got.length-1].b;
     refRe.lastIndex=consumed;
   }
   if(contextBook){
     let book=contextBook;
     const bare=/(?<![\p{L}\p{N}_:.\-\u2010-\u2015])(\d+):(\d+)(?![\p{L}\p{N}_])/gu;
     while((m=bare.exec(s))){
       const prev=hits.filter(h=>h.b<=m.index).pop();
       if(prev&&prev.book)book=prev.book;
       if(hits.some(h=>m.index>=h.a&&m.index<h.b))continue;
       if(!valid(book,+m[1],+m[2]))continue;
       const got=parseFrom(s,m.index,book,+m[1],+m[2],bare.lastIndex);
       if(got.some(g=>hits.some(h=>g.a<h.b&&g.b>h.a)))continue;
       hits.push(...got);hits.sort((a,b)=>a.a-b.a);
       bare.lastIndex=got[got.length-1].b;
     }
   }
   return hits;
 }

 async function get(url,fallback){
   try{const r=await fetch(url);if(!r.ok)throw Error(url);return await r.json()}catch(e){return fallback}
 }
 function load(){
   if(!loaded)loaded=Promise.all([
     get('data/places.json',{maps:{},places:[]}),
     get('data/people-places/places-additions.json',{places:[]}),
     get('data/people-places/gazetteer.json',{}),
     ctx.catalog().length?Promise.resolve(ctx.catalog()):get('data/people/catalog.json',[])
   ]).then(([p,a,g,c])=>{placeData={p,a,g,c};buildPlaces();return true});
   return loaded;
 }

 let placeNames=new Map(),pinned=new Set();
 function buildPlaces(){
   const {p,a,g}=placeData;
   const maps=p.maps||{};
   const inMap=c=>!!c&&c.lat!=null&&c.lon!=null&&Object.values(maps).some(m=>{
     const x=(c.lon-m.lon0)/(m.lon1-m.lon0),y=(m.lat1-c.lat)/(m.lat1-m.lat0);
     return x>=0&&x<=1&&y>=0&&y<=1;
   });   const all=new Map();
   for(const x of p.places||[]){all.set(x.id,x);if(x.ane||x.holy)pinned.add(x.id)}
   for(const x of a.places||[]){
     if(all.has(x.id))continue;
     all.set(x.id,x);
     if(inMap(x.coordinates))pinned.add(x.id);
   }
   const put=(n,id)=>{
     if(!n||!id||!all.has(id))return;
     const f=fold(n);if(f.length<2||f==='On')return;
     add(placeNames,f,id);
     if(/^\p{Ll}/u.test(f))add(placeNames,f[0].toUpperCase()+f.slice(1),id);
   };
   for(const x of p.places||[]){
     put(x.name,x.id);
     const base=x.name.replace(/\s*\([^)]*\)\s*$/,'');
     put(base,x.id);
   }
   for(const [id,ns] of Object.entries(a.appPlaceVariants||{}))for(const n of ns||[])put(n,id);
   for(const x of a.places||[]){put(x.name,x.id);for(const n of x.names||[])put(n,x.id)}
   for(const x of g.safeAutoLink||[])put(x.name,x.placeId);
   for(const x of g.doNotAutoLink||[]){
     if(!x.name)continue;
     const cs=x.candidates||[];
     if(cs.length>1)for(const id of cs)add(placeNames,fold(x.name),id);
   }
   for(const [n,id] of Object.entries(MAJOR))if(pinned.has(id))placeNames.set(fold(n),new Set([id]));
 }

 function statedNames(p){
   const out=new Set();
   for(const k of ['meaning','summary','context','title','label']){
     const t=p[k];if(typeof t!=='string')continue;
     const re=/\b(?:[Hh]ebrew name|also named|also known as|also called|formerly called|surnamed|called)\s+(\p{Lu}[\p{L}'’-]+)/gu;
     let m;while((m=re.exec(t)))out.add(fold(m[1]));
   }
   return out;
 }
 function buildIndex(){
   const people=ctx.people()||[];
   const cat=placeData.c.length?placeData.c:ctx.catalog();
   const sig=String(people.length)+':'+people.filter(p=>p._loaded).length;
   if(index&&indexSig===sig)return index;
   indexSig=sig;
   const ids=new Set(people.map(p=>p.id));
   const canonical=id=>id==='abimelech-shechem'&&ids.has('abimelech')?'abimelech':id;
   const persons=new Map();
   const put=(p)=>{
     if(!p||!ids.has(p.id))return;
     for(const raw of [p.name,...(Array.isArray(p.aliases)?p.aliases:[]),...(Array.isArray(p.names)?p.names:[])]){
       if(typeof raw!=='string'||!raw.trim())continue;
       const n=fold(raw.replace(/\s*\([^)]*\)\s*$/,''));
       if(n.length<2)continue;
       add(persons,n,canonical(p.id));
     }
   };
   people.forEach(put);cat.forEach(put);
   for(const p of people){
     for(const n of statedNames(p)){
       if(persons.has(n)&&!persons.get(n).has(canonical(p.id))){
         // Jesus is also the name of Jesus Justus; keep the usual Jesus link outside his own profile.
         if(n!=='Jesus')add(persons,n,canonical(p.id));
       }
     }
   }
   if(ids.has('paul'))add(persons,'Saul of Tarsus','paul');
   if(ids.has('saul-king'))add(persons,'King Saul','saul-king');
   const entries=new Map();
   for(const n of new Set([...persons.keys(),...placeNames.keys()])){
     const ps=persons.get(n)||new Set(),ls=placeNames.get(n)||new Set();
     let e={type:null,href:null};
     if(MAJOR[n]&&pinned.has(MAJOR[n])&&(!ls.size||ls.size===1)){
       e={type:'place',href:'#/map/'+encodeURIComponent(MAJOR[n])};
     }else if(ps.size===1&&ls.size===0){
       e={type:'person',id:[...ps][0],href:'#/person/'+encodeURIComponent([...ps][0])};
     }else if(ps.size===0&&ls.size===1){
       const id=[...ls][0];
       if(pinned.has(id))e={type:'place',href:'#/map/'+encodeURIComponent(id)};
     }
     e.people=[...ps];
     entries.set(n,e);
   }
   const alt=[...entries.keys()].sort((a,b)=>b.length-a.length).map(namePattern).join('|');
   index={entries,persons,re:alt?new RegExp(LB+'(?:'+alt+')'+RB,'gu'):null,ids,canonical};
   return index;
 }

 function anchor(h,text){
   const a=document.createElement('a');
   a.className='pfl pfl-'+h.type+(h.type==='person'?' pn':'');
   a.setAttribute('href',h.href);a.textContent=text;
   if(h.type==='verse')a.dataset.dkd='1';
   if(h.type==='place')a.setAttribute('aria-label',text+' on the map');
   return a;
 }
 const unwrap=a=>{if(a.parentNode)a.replaceWith(...a.childNodes)};
 const SKIP='a,button,input,textarea,select,svg,script,style,h1,.mpname,.rbar,.xclose,.tools,.np-name,.np-stage,[data-a],[contenteditable],dt,.pcgrp-h,.penr-count';

 function personRefs(t){
   const out=new Set();
   if(!t)return out;
   for(const f of ['verses','nameVerses','mentions']){
     for(const x of Array.isArray(t[f])?t[f]:[]){
       const r=typeof x==='string'?x:x&&x.ref;
       if(typeof r==='string')out.add(r);
     }
   }
   return out;
 }
 function curatedPeople(p){
   const out=new Set();
   const put=x=>{const id=typeof x==='string'?x:x&&x.id;if(id)out.add(id);};
   for(const f of ['family','related'])for(const x of Array.isArray(p[f])?p[f]:[])put(x);
   if(p.relatedLinks&&Array.isArray(p.relatedLinks.people))for(const x of p.relatedLinks.people)put(x);
   return out;
 }
 // Automatic person links need evidence: the target must occur in the cited verse,
 // or, for uncited prose, the current profile must list that person explicitly.
 function safePerson(s,a,p,e,rh,contextRef=null){
   const people=ctx.people()||[];
   const target=people.find(x=>x.id===e.id);
   if(!target)return false;
   if(contextRef)return personRefs(target).has(contextRef);
   for(const q of s.matchAll(/“[^“”]*”/g)){
     const qs=q.index,qe=q.index+q[0].length;
     if(a>qs&&a<qe-1){
       const tr=personRefs(target);
       const tail=s.slice(qe);
       let cited=null;
       if(tail.trimStart().startsWith('(')){
         const open=s.indexOf('(',qe),close=s.indexOf(')',open);
         cited=rh.filter(h=>h.a>open&&(close<0||h.b<=close));
       }else{
         // Context quotations put the citation first: (first named at Esth 2:5: “…”).
         const prev=rh.filter(h=>h.b<=qs&&s.slice(h.b,qs).trim()===':');
         if(prev.length)cited=prev;
       }
       if(cited)return cited.some(h=>h.href&&h.ve&&tr.has(h.book+'.'+h.ch+'.'+h.ve));
     }
   }
   if(contextRef==='')return false;
   return curatedPeople(p).has(e.id);
 }
 function entityHits(s,p,initialBook=null,contextRef=null){
   const ix=buildIndex();
   const rh=refs(s,initialBook);
   const hits=[...rh];
   // Preserve book names even around invalid references, so they never become wrong person links.
   if(ix.re){
     ix.re.lastIndex=0;let m;
     while((m=ix.re.exec(s))){
       const a=m.index,b=a+m[0].length;
       if(rh.some(h=>a<h.b&&b>h.a))continue;
       const word=fold(m[0]),e=ix.entries.get(word);
       if(!e||!e.href)continue;
       if(e.type==='person'&&e.id===ix.canonical(p.id))continue;
       if(e.type==='person'&&statedNames(p).has(word))continue;
       if(e.type==='person'&&!safePerson(s,a,p,e,rh,contextRef))continue;
       if(e.type==='place'&&ctx.standalone())continue;
       hits.push({a,b,type:e.type,href:e.href});
     }
   }
   return hits.sort((a,b)=>a.a-b.a);
 }

 function fragment(s,hits){
   const f=document.createDocumentFragment();let pos=0;
   for(const h of hits){
     if(h.a>pos)f.appendChild(document.createTextNode(s.slice(pos,h.a)));
     const t=s.slice(h.a,h.b);
     if(h.href)f.appendChild(anchor(h,t));else f.appendChild(document.createTextNode(t));
     pos=h.b;
   }
   if(pos<s.length)f.appendChild(document.createTextNode(s.slice(pos)));
   return f;
 }

 function lineageVerseHits(s,p,hits){
   const ixNow=buildIndex(),rh=refs(s);
   if(!rh.length)return hits;
   if(!rh.every(h=>h.href&&h.ve))return hits.filter(h=>h.type!=='person');
   const out=hits.filter(h=>h.type!=='person');
   if(!ixNow.re)return out;
   ixNow.re.lastIndex=0;let m;
   while((m=ixNow.re.exec(s))){
     const a=m.index,b=a+m[0].length;
     if(out.some(h=>a<h.b&&b>h.a))continue;
     const word=fold(m[0]),e=ixNow.entries.get(word);
     if(!e||e.type!=='person'||!e.href)continue;
     if(e.id===ixNow.canonical(p.id)||statedNames(p).has(word))continue;
     const target=(ctx.people()||[]).find(x=>x.id===e.id);
     const tr=personRefs(target);
     if(rh.some(h=>tr.has(h.book+'.'+h.ch+'.'+h.ve)))out.push({a,b,type:'person',href:e.href});
   }
   return out.sort((a,b)=>a.a-b.a);
 }
 function splitExisting(a,p){
   // Scripture references inside a named family link must open their own verse.
   const h=a.getAttribute('href')||'';
   if(!/^#\/(?:person|tree|map)\//.test(h))return;
   if([...a.childNodes].some(n=>n.nodeType!==3))return;
   const s=a.textContent,rs=refs(s).filter(r=>r.href);
   if(!rs.length)return;
   const out=document.createDocumentFragment();let pos=0;
   const keep=t=>{
     if(!t)return;
     if(!/[\p{L}\p{N}]/u.test(t)){out.appendChild(document.createTextNode(t));return}
     const c=a.cloneNode(false);c.textContent=t;out.appendChild(c);
   };
   for(const r of rs){keep(s.slice(pos,r.a));out.appendChild(anchor(r,s.slice(r.a,r.b)));pos=r.b}
   keep(s.slice(pos));a.replaceWith(out);
 }

 function explicitLineage(sec,p){
   const ix=buildIndex();
   const explicit=[...new Set([...(Array.isArray(p.family)?p.family:[]),...(Array.isArray(p.related)?p.related:[])].map(x=>typeof x==='string'?x:x&&x.id).filter(id=>id&&ix.ids.has(id)))];
   if(!explicit.length)return;
   for(const dd of sec.querySelectorAll('.penr-lineage dd[data-pfl-explicit]')){
     for(const node of [...dd.childNodes]){
       if(node.nodeType!==3)continue;
       const s=node.nodeValue,hits=[];
       if(!ix.re)continue;
       ix.re.lastIndex=0;let m;
       const rh=refs(s);
       while((m=ix.re.exec(s))){
         const a=m.index,b=a+m[0].length;
         if(rh.some(h=>a<h.b&&b>h.a))continue;
         const e=ix.entries.get(fold(m[0]));
         if(!e||e.href||e.people.length<2)continue;
         const matches=explicit.filter(id=>e.people.includes(ix.canonical(id)));
         if(matches.length===1&&ix.canonical(matches[0])!==ix.canonical(p.id))hits.push({a,b,type:'person',href:'#/person/'+encodeURIComponent(matches[0])});
       }
       if(hits.length)dd.replaceChild(fragment(s,hits),node);
     }
     delete dd.dataset.pflExplicit;
   }
 }

 function splitTimeline(sec,p){
   for(const a of [...sec.querySelectorAll('.timeline > li > a[href^="#/read/"]')]){
     const h=a.getAttribute('href');
     const label=a.querySelector(':scope > b'),small=a.querySelector(':scope > small');
     if(!label||!small)continue;
     const tm=/^#\/read\/([^/]+)\/(\d+)\/(\d+)/.exec(h);
     let timelineRef='';
     if(tm){try{timelineRef=decodeURIComponent(tm[1])+'.'+tm[2]+'.'+tm[3]}catch(e){}}
     const hits=entityHits(label.textContent,p,null,timelineRef).filter(x=>x.href);
     if(!hits.some(x=>x.type!=='verse'||x.href!==h))continue;
     const box=document.createElement('div');box.className='pfl-timeline';
     const f=fragment(label.textContent,hits);
     label.replaceChildren();
     for(const n of [...f.childNodes]){
       if(n.nodeType===3&&/[\p{L}\p{N}]/u.test(n.nodeValue)){
         const c=document.createElement('a');c.setAttribute('href',h);c.dataset.dkd='1';c.textContent=n.nodeValue;label.appendChild(c);
       }else label.appendChild(n);
     }
     const st=small.textContent,rs=refs(st).filter(x=>x.href);
     if(rs.length)small.replaceChildren(fragment(st,rs));
     else small.replaceChildren(anchor({type:'verse',href:h},st));
     while(a.firstChild)box.appendChild(a.firstChild);
     a.replaceWith(box);
   }
 }

 function render(sec,p){
   if(!placeData||!sec||!sec.isConnected||!p)return;
   const ix=buildIndex(),current=ix.canonical(p.id);
   for(const a of [...sec.querySelectorAll('a[href]')]){
     if(a.classList.contains('pfl'))continue;
     const h=a.getAttribute('href')||'';
     const pm=/^#\/person\/([^/?#]+)/.exec(h);
     let pid=pm?pm[1]:null;
     try{if(pid)pid=decodeURIComponent(pid)}catch(e){}
     if(pid&&ix.canonical(pid)===current){unwrap(a);continue}
     if(pid&&!ix.ids.has(pid)){unwrap(a);continue}
     if(a.matches('.pn,.plk')){unwrap(a);continue}
     splitExisting(a,p);
   }

   explicitLineage(sec,p);
   splitTimeline(sec,p);

   // Walk the whole profile in order to retain the preceding book in dictionary entries.
   const nodes=[];
   const w=document.createTreeWalker(sec,NodeFilter.SHOW_ALL);
   let n;while((n=w.nextNode()))nodes.push(n);
   let dict=null,dictBook=null;
   for(const node of nodes){
     if(node.nodeType===1){
       if(node.matches('a[href^="#/read/"]')){
         const d=node.closest('.dict');
         if(d){if(d!==dict){dict=d;dictBook=null}dictBook=(node.getAttribute('href')||'').split('/')[2]||dictBook}
       }
       continue;
     }
     if(node.nodeType!==3||!node.nodeValue||!node.parentElement)continue;
     const par=node.parentElement;
     if(par.closest(SKIP))continue;
     const d=par.closest('.dict');
     if(d!==dict){dict=d;dictBook=null}
     let s=node.nodeValue;
     let hits=entityHits(s,p,d?dictBook:null);
     // A cited lineage entry may link to the person recorded in that cited verse.
     if(par.closest('.penr-lineage dd'))hits=lineageVerseHits(s,p,hits);
     if(par.closest('summary,h2,h3'))hits=hits.filter(h=>h.type==='verse');
     if(d){const last=hits.filter(h=>h.type==='verse'&&h.book).pop();if(last)dictBook=last.book}
     if(hits.some(h=>h.href))par.replaceChild(fragment(s,hits),node);
   }
   if(restoring&&restoring.id===p.id)restoreNow();
 }

 function detailKey(d){
   if(d.dataset.penr)return 'penr:'+d.dataset.penr;
   if(d.classList.contains('pcartist'))return 'artist';
   const s=d.querySelector(':scope > summary');
   return d.className+'|'+(s?s.textContent.trim():'');
 }
 function historyKey(){
   const s=history.state;
   return s&&s.ix!=null?String(s.ix):null;
 }
 function restoreNow(){
   const r=restoring;if(!r)return;
   if(location.hash!==r.hash){restoring=null;return}
   const sec=ctx.view.querySelector('section.profile');if(!sec)return;
   if(r.stage!==null&&!r.stageDone){
     const chips=[...sec.querySelectorAll('.pstages .chip')];
     if(chips[r.stage]){
       if(!chips[r.stage].classList.contains('on')){
         // Applying the stage resets an opened portrayal section.
         ctx.stage(r.stage);
       }
       r.stageDone=true;
     }
   }
   for(const d of sec.querySelectorAll('details')){
     if(r.open.includes(detailKey(d))&&!d.open)d.open=true;
   }
   if(r.allv){const b=sec.querySelector('[data-a="allv"]');if(b)b.click()}
   if(r.allMentions){const b=sec.querySelector('[data-penr-mentions]');if(b)b.click()}
   scrollTo(0,r.y);
 }

 document.addEventListener('click',e=>{
   const a=e.target.closest&&e.target.closest('section.profile a[href^="#/"]');
   if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const sec=a.closest('section.profile');
   const p=ctx.current();if(!sec||!p)return;
   const k=historyKey();if(k===null)return;
   const chips=[...sec.querySelectorAll('.pstages .chip')];
   const si=chips.findIndex(c=>c.classList.contains('on'));
   const state={id:p.id,hash:location.hash,y:scrollY,stage:si>=0?si:null,
     open:[...sec.querySelectorAll('details[open]')].map(detailKey),
     allv:!!sec.querySelector('#inscr')&&!sec.querySelector('[data-a="allv"]')&&(p.verses||[]).length>60,
     allMentions:!!sec.querySelector('[data-penr="mentions"]')&&!sec.querySelector('[data-penr-mentions]')&&(p.mentions||[]).length>12};
   saved.set(k,state);
   ctx.saveScroll(state.y);
 },true);

 addEventListener('popstate',()=>{
   const k=historyKey(),s=k!==null?saved.get(k):null;
   restoring=null;
   if(!s||location.hash!==s.hash)return;
   restoring={...s,stageDone:false};
   let count=0;
   const token=restoring;
   const tick=()=>{
     if(restoring!==token)return;
     restoreNow();
     if(++count<15)setTimeout(tick,150);else restoring=null;
   };
   setTimeout(tick,50);
 });
 for(const ev of ['wheel','touchstart','pointerdown','keydown'])addEventListener(ev,e=>{
   if(ev==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))return;
   if(restoring)restoring=null;
 },{passive:true,capture:true});

 function run(){
   const sec=ctx.view.querySelector('section.profile');
   const route=/^#\/person\/([^/?#]+)/.exec(location.hash);
   if(!sec||!route)return;
   const p=(ctx.people()||[]).find(x=>x.id===route[1]);
   if(!p)return;
   if(placeData)render(sec,p);
   else load().then(()=>{
     if(sec.isConnected&&location.hash===route[0])render(sec,p);
   }).catch(e=>console.error(e));
 }
 return {run,hasRef:s=>!!s&&refs(String(s)).some(h=>h.href)};
}
