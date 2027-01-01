
import {loadTreeLinks} from './treelinks.js?v=0.1.141-22d6d5e2';

const V=new URL(import.meta.url).search;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=x=>Array.isArray(x)?x.filter(v=>v!==null&&v!==undefined&&v!==''):[];
const txt=x=>typeof x==='string'?x.trim():'';
const cache=new Map();
function data(url,fallback){
 if(!cache.has(url))cache.set(url,fetch(url+(url.includes('?')?'&':'?')+V.slice(1)).then(r=>{if(!r.ok)throw Error(url);return r.json()}).catch(()=>{cache.delete(url);return fallback}));
 return cache.get(url);
}
function styles(){
 if(document.querySelector('link[data-penr]'))return Promise.resolve();
 return new Promise(resolve=>{
   const l=document.createElement('link');l.rel='stylesheet';l.href='profile-enrich.css'+V;l.dataset.penr='1';
   l.onload=resolve;l.onerror=resolve;document.head.appendChild(l);
 });
}
export function profileEraGroup(p,catalog){
 const c=(catalog||[]).find(x=>x.id===p.id);
 if(c&&c.eraGroup)return c.eraGroup;
 return String(p.era||'').split(' (')[0];
}


export function dedupeProfileBlocks(view){
 const sec=view&&view.querySelector('section.profile');
 if(!sec)return;
 const norm=t=>(t||'').replace(/\s+/g,' ').trim();
 const hero=sec.querySelector('.phero,.mhero');
 const summary=hero&&[...hero.querySelectorAll('p')].find(p=>!p.classList.contains('meaning')&&!p.classList.contains('eyebrow')&&!p.classList.contains('dim'));
 const why=sec.querySelector('[data-penr="why"] .penr-body p, [data-penr="why"] p');
 if(summary&&why){
   const a=norm(summary.textContent), b=norm(why.textContent);
   if(a&&b&&(a===b||a.startsWith(b)||b.startsWith(a))){
     if(b.length>=a.length) summary.hidden=true; else why.closest('[data-penr="why"]').hidden=true;
   }
 }
 const meaning=hero&&hero.querySelector('p.meaning');
 const nameSec=sec.querySelector('[data-penr="name"]');
 if(meaning&&nameSec&&norm(meaning.textContent)) meaning.hidden=true;

 const later=sec.querySelector('#pscx');
 const laterHrefs=new Set(later?[...later.querySelectorAll('a[href^="#/scene/"]')].map(a=>a.getAttribute('href').split('/beat-')[0]):[]);
 if(laterHrefs.size){
   sec.querySelectorAll('.penr-group').forEach(g=>{
     const h=g.querySelector('h3');
     if(!h||norm(h.textContent)!=='Scenes')return;
     [...g.querySelectorAll('a[href^="#/scene/"]')].forEach(a=>{
       if(laterHrefs.has(a.getAttribute('href').split('/beat-')[0])) a.remove();
     });
     if(!g.querySelector('a')) g.remove();
   });
   const rel=sec.querySelector('[data-penr="related"]');
   if(rel&&!rel.querySelector('.penr-group')) rel.hidden=true;
 }
}

export async function mountProfileEnrich(ctx){
 const {view,p}=ctx;
 if(!p||!(p.meaning||p.whyItMatters||p.context||p.nameMeaning||arr(p.mentions).length||p.lineage||p.relatedLinks||arr(p.scriptureSilent).length))return;
 const sec=view.querySelector('section.profile');
 if(!sec||sec.querySelector('.penr'))return;
 const rl=p.relatedLinks||{};
 const lin=p.lineage||{};
 const hasLineage=['tribe','father','mother','spouses','children','siblings'].some(k=>Array.isArray(lin[k])?arr(lin[k]).length:txt(lin[k]));
 const placeP=arr(rl.places).length?Promise.all([
   data('data/places.json',{places:[]}),
   data('data/people-places/places-additions.json',{places:[]})
 ]):Promise.resolve([{places:[]},{places:[]}]);
 const [tree,places]=await Promise.all([hasLineage?loadTreeLinks():Promise.resolve(new Map()),placeP,styles()]);
 if(!sec.isConnected||sec.querySelector('.penr')||ctx.current()!==p)return;

 const link=(href,label,cls='penr-chip')=>'<a class="'+cls+'" href="'+E(href)+'">'+E(label)+'</a>';
 const ref=r=>{
   const [b,c,v]=String(r||'').split('.');
   if(!b||!c||!v)return '';
   return link('#/read/'+encodeURIComponent(b)+'/'+encodeURIComponent(c)+'/'+encodeURIComponent(v),ctx.refLabel(b,+c,+v)).replace('<a ','<a data-tgo ');
 };
 const chips=list=>'<div class="penr-chips">'+list.join('')+'</div>';
 const section=(key,title,body,long=false,count='')=>{
   if(!body)return '';
   const label=E(title)+(count?' <span class="penr-count">'+E(count)+'</span>':'');
   if(long)return '<details class="penr-section" data-penr="'+key+'"><summary><h2>'+label+'</h2><span class="penr-chevron" aria-hidden="true"></span></summary><div class="penr-body">'+body+'</div></details>';
   return '<section class="penr-section" data-penr="'+key+'"><h2>'+label+'</h2><div class="penr-body">'+body+'</div></section>';
 };
 let html='';
 // Each verse chip is generated once; later lists omit references already shown.
 const shownRefs=new Set([...sec.querySelectorAll('#inscr a[href^="#/read/"],.vlist a[href^="#/read/"]')].map(a=>a.getAttribute('href')));
 const uniqueRefs=list=>{
   const out=[];
   for(const r of list){
     const [b,c,v]=String(r||'').split('.');
     const h='#/read/'+encodeURIComponent(b)+'/'+encodeURIComponent(c)+'/'+encodeURIComponent(v);
     const chip=ref(r);
     if(chip&&!shownRefs.has(h)){shownRefs.add(h);out.push(r)}
   }
   return out;
 };
 const why=txt(p.whyItMatters);
 if(why)html+=section('why','Why it matters','<p>'+E(why)+'</p>',why.length>360);

 const nm=p.nameMeaning||{};
 const nameText=txt(nm.text)||txt(p.meaning);
 if(nameText){
   let source='';
   if(txt(nm.source)){
     const src=txt(nm.source);
     if(/^[1-3A-Za-z]+\.\d+\.\d+$/.test(src))source=ref(src);
     else source='<span>'+E(src)+'</span>';
   }
   const strong=txt(nm.strongsId);
   if(strong&&!txt(nm.source).includes(strong)&&!nameText.includes(strong))source+='<span>'+E("Strong's "+strong)+'</span>';
   html+=section('name','Name meaning','<p>'+E(nameText)+'</p>'+(source?'<div class="penr-source">'+source+'</div>':''),nameText.length>260);
 }

 const context=txt(p.context);
 if(context||((p.era||p.role)&&p.context!==undefined)){
   const meta=[txt(p.role),txt(p.era)].filter(Boolean);
   const body=(context?'<p>'+E(context)+'</p>':'')+(meta.length?'<p class="penr-meta">'+meta.map(E).join(' · ')+'</p>':'');
   html+=section('context','Context',body,context.length>240);
 }

 if(hasLineage){
   const people=ctx.people();
   const family=[...arr(p.family),...arr(p.related)];
   const relative=value=>{
     const raw=txt(value);
     if(!raw)return '';
     const name=raw.replace(/\s*\([^()]*\d+:\d+[^()]*\)\s*$/,'').trim().toLowerCase();
     const matches=family.map(f=>people.find(q=>q.id===f.id)).filter(Boolean)
       .filter(q=>[q.name,...arr(q.names),...arr(q.aliases)].some(n=>String(n).toLowerCase()===name));
     const unique=[...new Map(matches.map(q=>[q.id,q])).values()];
     if(unique.length===1){
       const q=unique[0],node=tree.get(q.id);
       return link(node?'#/tree/'+encodeURIComponent(node):'#/person/'+encodeURIComponent(q.id),raw,'penr-inline');
     }
     return E(raw);
   };
   const rows=[];
   for(const [k,label] of [['tribe','Tribe'],['father','Father'],['mother','Mother'],['spouses','Spouse'],['children','Children'],['siblings','Siblings']]){
     const val=lin[k];
     const values=Array.isArray(val)?arr(val).filter(x=>txt(x)):txt(val)?[val]:[];
     if(values.length)rows.push('<div><dt>'+label+'</dt><dd'+(k==='tribe'?'':' data-pfl-explicit')+'>'+values.map(v=>k==='tribe'?E(v):relative(v)).join(', ')+'</dd></div>');
   }
   const mentionRefs=new Set(arr(p.mentions).filter(m=>m&&ref(m.ref)).map(m=>ref(m.ref)));
   const refs=uniqueRefs(arr(lin.refs).filter(r=>!mentionRefs.has(ref(r)))).map(ref).filter(Boolean);
   const node=tree.get(p.id);
   const body='<dl class="penr-lineage">'+rows.join('')+'</dl>'
     +(txt(lin.note)?'<p class="penr-meta">'+E(lin.note)+'</p>':'')
     +(refs.length?chips(refs):'')
     +(node?'<div class="penr-tree">'+link('#/tree/'+encodeURIComponent(node),'Show in family tree')+'</div>':'');
   html+=section('lineage','Lineage',body,rows.length>3||JSON.stringify(lin).length>500);
 }

 const mentions=arr(p.mentions).filter(m=>m&&ref(m.ref));
  const mentionRefsList=uniqueRefs(mentions.map(m=>m.ref));
 if(mentions.length){
   const first=mentionRefsList.slice(0,12);
   const body=(first.length?chips(first.map(ref)):'')
     +(mentionRefsList.length>first.length?'<button type="button" class="penr-more" data-penr-mentions>Show all '+mentionRefsList.length+' references</button>':'')
     +'<details class="penr-verses"><summary>Read the verses (KJV)</summary><div class="penr-verse-list"></div></details>';
   html+=section('mentions','Mentions',body,mentions.length>6,String(mentions.length));
 }

 const groups=[];
 let relatedCount=0;
 const addGroup=(title,items)=>{
   if(items.length){
     relatedCount+=items.length;
     groups.push('<div class="penr-group"><h3>'+title+'</h3>'+chips(items)+'</div>');
   }
 };
 const people=ctx.people();
 addGroup('People',arr(rl.people).map(id=>{
   const q=people.find(x=>x.id===id);
   return q?link('#/person/'+encodeURIComponent(id),q.name):'';
 }).filter(Boolean));
 const placeMap=new Map();
 for(const d of places)for(const pl of arr(d.places||d))if(!placeMap.has(pl.id))placeMap.set(pl.id,pl);
 addGroup('Places',arr(rl.places).map(id=>{
   const q=placeMap.get(id);
   return q?link('#/map/'+encodeURIComponent(id),q.name):'';
 }).filter(Boolean));
 if(!ctx.standalone())addGroup('Scenes',arr(rl.scenes).map(id=>{
   const q=ctx.scenes().find(x=>x.id===id);
   return q&&q.status==='ready'?link('#/scene/'+encodeURIComponent(id),q.title):'';
 }).filter(Boolean));
 if(groups.length)html+=section('related','Related',groups.join(''),relatedCount>8);

 const silent=arr(p.scriptureSilent).filter(x=>txt(x));
 if(silent.length){
   const body=silent.length===1?'<p>'+E(silent[0])+'</p>':'<ul>'+silent.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>';
   if(silent.length>3||silent.join(' ').length>420)html+='<div class="penr-silent">'+section('silent','Scripture is silent',body,true)+'</div>';
   else html+='<aside class="penr-silent" data-penr="silent"><h2>Scripture is silent</h2>'+body+'</aside>';
 }
 if(!html)return;
 const box=document.createElement('div');
 box.className='penr';box.dataset.person=p.id;box.innerHTML=html;

 const mentionBox=box.querySelector('[data-penr="mentions"]');
 if(mentionBox){
   const more=mentionBox.querySelector('[data-penr-mentions]');
   if(more)more.addEventListener('click',()=>{
     mentionBox.querySelector('.penr-chips').innerHTML=mentionRefsList.map(ref).join('');
     more.remove();
   });
   const details=mentionBox.querySelector('.penr-verses');
   const list=details.querySelector('.penr-verse-list');
   let shown=0;
   const fill=()=>{
     const old=list.querySelector('button');if(old)old.remove();
     const next=mentions.slice(shown,shown+30);shown+=next.length;
     list.insertAdjacentHTML('beforeend',next.map(m=>{
       const q=txt(m.kjv_quote);
       const restricted=/\b(?:characters?|pastors?|preach\w*|present\w*)\b/i.test(q);
       return '<blockquote>'+ref(m.ref)+(q&&!restricted?'<p>'+E(q)+'</p>':'')+'</blockquote>';
     }).join(''));
     if(shown<mentions.length){
       const b=document.createElement('button');b.type='button';b.className='penr-more';
       b.textContent='Show more verses ('+(mentions.length-shown)+' remaining)';
       b.addEventListener('click',fill);list.appendChild(b);
     }
   };
   details.addEventListener('toggle',()=>{if(details.open&&!shown)fill()});
 }
 const anchor=sec.querySelector(':scope > .erameta')||sec.querySelector('.erameta');
 if(anchor){
   // Lite profiles keep the era line inside the hero; place the new content after that hero.
   const hero=anchor.closest('.phero,.mhero');
   (hero||anchor).insertAdjacentElement('afterend',box);
   dedupeProfileBlocks(view);
 }else{
   const hero=sec.querySelector('.phero,.mhero');
   if(hero)hero.insertAdjacentElement('afterend',box);else sec.prepend(box);
 dedupeProfileBlocks(view);
 }
}
