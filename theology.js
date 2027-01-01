/* Theology packs: glossary, walkthroughs (12), study paths (9), book intros (66/66 rich), word studies (67). All text set with textContent. */
import { loadRichBookIntros, getOutlineForChapter, rangeHref, rangeLabel } from './wave2.js?v=0.1.132-095f35bd';
let C=null;const D={};
export function initTheology(ctx){C=ctx}
const j=async n=>D[n]||(D[n]=await (await fetch('data/theology/'+n+'.json')).json());
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const add=(p,...k)=>{k.forEach(x=>x&&p.appendChild(x));return p};
const adv=()=>!!C.st.get('thAdv',false);
function page(back,eyebrow,title){const s=el('section','page pset thpage');const x=el('a','xclose');x.href=back;x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;s.appendChild(x);const t=document.createElement('div');t.innerHTML=C.top();while(t.firstChild)s.appendChild(t.firstChild);if(eyebrow)s.appendChild(el('p','eyebrow',eyebrow));if(title)s.appendChild(el('h1','display sm',title));C.view.textContent='';C.view.appendChild(s);document.title=(title||'Study')+' · Living Word';return s}
function parseR(r){const p=String(r).split('-');const a=p[0].split('.');return {b:a[0],c:+a[1],v:+a[2]||1,end:p[1]||''}}
const labelR=r=>{const p=parseR(r);return C.refLabel(p.b,p.c,p.v)+(p.end?'–'+p.end.split('.').pop():'')};
const hrefR=r=>{const p=parseR(r);return '#/read/'+p.b+'/'+p.c+'/'+p.v};
function chips(refs){if(!refs||!refs.length)return null;const d=el('div','hlinks threfs');const seen=new Set();refs.forEach(r=>{const k=String(r);if(!k||seen.has(k))return;seen.add(k);const a=el('a','hchip',labelR(k));a.href=hrefR(k);d.appendChild(a)});return d.children.length?d:null}
function views(o){if(!o||!o.disputed)return null;const w=el('div','thviews');const b=el('button','thtag disp','Views differ');b.type='button';b.setAttribute('aria-expanded','false');const box=el('div','thvbox');box.hidden=true;if(o.disputeNote)box.appendChild(el('p','thsub',o.disputeNote));(o.views||[]).forEach(v=>{const p=el('p','thview');add(p,el('b',null,(v.label||v.name||'')+'. '),document.createTextNode(v.summary||''));box.appendChild(p)});box.appendChild(el('p','dim tiny','Listed in no ranked order.'));b.addEventListener('click',()=>{box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden))});return add(w,b,box)}
function deeper(layer){if(!layer||!layer.text)return null;const w=el('div','thdeep');const t=el('p','thdtext',layer.text);if(adv())return add(w,el('p','eyebrow','Go deeper'),t);const b=el('button','btn sm','Go deeper');b.type='button';t.hidden=true;b.addEventListener('click',()=>{t.hidden=false;b.remove()});return add(w,b,t)}
function advToggle(){const w=el('div','thadvw');const b=el('button','thsw');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',String(adv()));b.id='thsw';const k=el('span','thswk');b.appendChild(k);const lb=el('label','thswl','Show advanced notes');lb.htmlFor='thsw';const r=el('div','thswr');lb.insertBefore(b,lb.firstChild);add(r,lb);const h=el('p','small thswh','Opens the “Go deeper” notes on glossary, word study, study path and walkthrough pages. Off: tap “Go deeper” on each page.');const live=el('p','small thswc');live.setAttribute('aria-live','polite');const conf=()=>{live.textContent='';if(adv()){live.append('Advanced notes on. Open any glossary term to see them. ');const a=el('a','','Open the Glossary');a.href='#/glossary';live.appendChild(a)}};conf();Promise.all(['glossary','word-study','study-paths','walkthroughs'].map(n=>j(n).catch(()=>null))).then(L=>{let n=0;const walk=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(walk);return}for(const key in o){const v=o[key];if(key==='deeper'&&v&&v.text)n++;else walk(v)}};L.forEach(walk);if(n)h.textContent='Opens the “Go deeper” notes on glossary, word study, study path and walkthrough pages ('+n+' notes). Off: tap “Go deeper” on each page.'});b.addEventListener('click',()=>{const v=!adv();C.st.set('thAdv',v);b.setAttribute('aria-checked',String(v));conf()});return add(w,r,h,live)}
function eastonLink(key){if(!key)return null;const a=el('a','btn sm',"Read in Easton's");a.href='#/library/easton/'+encodeURIComponent(key);return a}
function glossChips(ids,G){if(!ids||!ids.length||!G)return null;const d=el('div','hlinks');ids.forEach(id=>{const t=G.terms.find(x=>x.id===id);if(!t)return;const a=el('a','hchip',t.term);a.href='#/glossary/t/'+id;d.appendChild(a)});return d}

let TP_MAP=null;
async function loadTypologyMap(){
 if(TP_MAP)return TP_MAP;
 try{const raw=await j('typology-prophecy');const m=new Map();(raw.chains||[]).forEach(c=>m.set(c.id,c));TP_MAP=m;return m}
 catch(e){TP_MAP=new Map();return TP_MAP}
}

function disputedDetails(dn){
 if(!dn||!Array.isArray(dn.views)||!dn.views.length)return null;
 const d=el('details','bi-vd');
 const sm=el('summary');
 add(sm,el('span','thtag disp',dn.label||'Views differ'),el('span','bi-vd-t',dn.topic||'Interpretive perspectives'));
 d.appendChild(sm);
 const body=el('div','bi-vd-body');
 if(dn.summary)body.appendChild(el('p','dim',dn.summary));
 dn.views.forEach(v=>{
  const row=el('div','bi-vd-row');
  add(row,el('b',null,v.name||v.label||''),el('p',null,v.summary||''));
  if(Array.isArray(v.refs)&&v.refs.length)add(row,chips(v.refs));
  body.appendChild(row);
 });
 body.appendChild(el('p','dim tiny','Listed in no ranked order.'));
 d.appendChild(body);
 return d;
}

function strongsRow(anchors){
 if(!Array.isArray(anchors)||!anchors.length)return null;
 const wrap=el('div','w3-strongs');
 anchors.forEach(sa=>{
  const id=String(sa.id||'').toUpperCase();if(!id)return;
  const a=el('a','w3-sa');
  a.href='#/search/'+encodeURIComponent(id);
  const top=el('span','w3-satop');
  add(top,el('b',null,id));
  if(sa.lemma){const lm=el('span','w3-salem',sa.lemma);lm.lang=id.startsWith('H')?'he':'el';top.appendChild(lm)}
  if(sa.transliteration)top.appendChild(el('span','w3-satr',sa.transliteration));
  a.appendChild(top);
  const desc=sa.note||(sa.gloss?String(sa.gloss).slice(0,110)+(String(sa.gloss).length>110?'…':''):'');
  if(desc)a.appendChild(el('small','w3-sadesc',desc));
  a.addEventListener('click',ev=>{
   if(C&&typeof C.openWordLab==='function'){ev.preventDefault();C.openWordLab(id,sa.transliteration||'')}
  });
  wrap.appendChild(a);
 });
 return wrap.children.length?wrap:null;
}

function typologyLinks(ids,tpMap){
 if(!Array.isArray(ids)||!ids.length)return null;
 const wrap=el('div','w3-chains');
 const clsLbl={explicit:'Explicit',traditional:'Traditional',typological:'Typological'};
 const catLbl={prophecy:'Prophecy',theme:'Theme',typology:'Typology',covenant:'Covenant'};
 ids.forEach(id=>{
  const ch=tpMap&&tpMap.get(id);
  const a=el('a','xr ctxchain');
  a.href='#/prophecy/t/'+encodeURIComponent(id);
  const hd=el('div','ctxchain-hd');
  hd.appendChild(el('b',null,ch?ch.title:id.replace(/-/g,' ')));
  if(ch){
   const tags=el('span','thtags');
   if(ch.classification)tags.appendChild(el('span','thtag '+ch.classification,clsLbl[ch.classification]||ch.classification));
   if(ch.category==='covenant')tags.appendChild(el('span','thtag cat-covenant','Covenant'));
   else if(ch.category&&ch.category!==ch.classification)tags.appendChild(el('span','thtag cat-'+ch.category,catLbl[ch.category]||ch.category));
   hd.appendChild(tags);
  }
  a.appendChild(hd);
  if(ch&&ch.summary)a.appendChild(el('span',null,ch.summary.slice(0,145)+(ch.summary.length>145?'…':'')));
  wrap.appendChild(a);
 });
 return wrap;
}

/* hub */
async function hub(){const s=page('#/','Study','Learn to study');s.appendChild(el('p','dim','Short, simple guides to reading the Bible well. Start simple, then turn on Advanced for more.'));s.appendChild(advToggle());const g=el('div','scards2');[['#/desk','Study Desk','Collect verses, word studies, cross-references and notes into one study.'],['#/prophecy','Prophecy & Typology','103 OT-to-NT prophecy, theme, typology, and covenant chains.'],['#/quotations','OT in the NT','350 Old Testament quotations and allusions in the New Testament.'],['#/parallels','Parallels & Harmony','Gospel Harmony (186 pericopes) and Old Testament parallels (112 groups).'],['#/about-book','Book introductions','All 66 book introductions, with chapter outlines you can tap, the Christ thread & notes.'],['#/glossary','Glossary','Plain meanings of study words, with the verses behind them.'],['#/paths','Study paths','9 study paths: 4 foundations + 5 deep Doctrine & Apologetics paths.'],['#/walk','Walkthroughs','12 guided passage walkthroughs, verse by verse with notes.'],['#/words','Word studies','67 key Hebrew and Greek words, how often they occur, and cautions.']].forEach(([h,t,l])=>{const a=el('a','scard2');a.href=h;add(a,el('b',null,t),el('small',null,l));g.appendChild(a)});s.appendChild(g)}

/* glossary */
async function glossary(p){const G=await j('glossary');
 if(p[1]==='t'&&p[2]){const t=G.terms.find(x=>x.id===p[2]);if(!t)return false;const cat=G.categories.find(c=>c.id===t.category);const s=page('#/glossary',cat?cat.label:'Glossary',t.term);if(t.aka&&t.aka.length)s.appendChild(el('p','dim','Also called: '+t.aka.join(', ')));s.appendChild(el('p','meaning',t.simple.text));add(s,views(t),deeper(t.deeper),chips(t.refs));const row=el('div','row l');add(row,eastonLink(t.easton));s.appendChild(row);if(t.related&&t.related.length){s.appendChild(el('h2','h2','Related'));s.appendChild(glossChips(t.related,G))}return true}
 const cat=p[1]==='c'?p[2]:null;const c0=cat&&G.categories.find(c=>c.id===cat);const s=page(cat?'#/glossary':'#/theology','Glossary',c0?c0.label:'Study glossary');
 const f=el('input','thfind');f.type='search';f.placeholder='Filter terms…';f.setAttribute('aria-label','Filter glossary terms');s.appendChild(f);
 if(!cat){const r=el('div','hlinks');G.categories.forEach(c=>{const a=el('a','hchip',c.label);a.href='#/glossary/c/'+c.id;r.appendChild(a)});s.appendChild(r)}
 const list=el('div','thlist');s.appendChild(list);
 const draw=q=>{list.textContent='';q=q.trim().toLowerCase();G.terms.filter(t=>(!cat||t.category===cat)&&(!q||t.term.toLowerCase().includes(q)||(t.aka||[]).some(a=>a.toLowerCase().includes(q))||t.simple.text.toLowerCase().includes(q))).forEach(t=>{const a=el('a','thitem');a.href='#/glossary/t/'+t.id;add(a,el('b',null,t.term),el('small',null,t.simple.text));if(t.disputed)a.appendChild(el('span','thtag disp','Views differ'));list.appendChild(a)})};
 f.addEventListener('input',()=>draw(f.value));draw('');return true}

/* walkthroughs */
const notesOf=k=>{const x=C.st.get('notes',{})[k];return Array.isArray(x)?x:(x?[x]:[])};
function saveNote(key,text){const o=C.st.get('notes',{});const a=notesOf(key);a.push(text);o[key]=a;C.st.set('notes',o)}

function renderVerseWalkthrough(w,targetVerse,tpMap){
 const s=page('#/walk','Guided walkthrough · '+labelR(w.passage)+' · '+w.verses.length+' verses',w.title);
 s.appendChild(el('p','meaning',w.summary));
 const topRow=el('div','row l');
 if(w.reader_link&&w.reader_link.href){const rd=el('a','btn gold sm',w.reader_link.label||'Open in Reader');rd.href=w.reader_link.href;topRow.appendChild(rd)}
 s.appendChild(topRow);

 if(w.historical_literary_context&&typeof w.historical_literary_context==='object'){
  const ctxBox=el('div','thauthor bi-card');
  ctxBox.appendChild(el('p','eyebrow','Historical & literary context'));
  const labels={setting:'Setting',author_and_date:'Author & date',literary_structure:'Literary structure',role_in_book:'Role in book',immediate_context:'Immediate context'};
  for(const [k,val] of Object.entries(w.historical_literary_context)){
   if(!val||typeof val!=='string')continue;
   const p=el('p','dim');
   add(p,el('b',null,(labels[k]||k.replace(/_/g,' '))+': '),document.createTextNode(val));
   ctxBox.appendChild(p);
  }
  s.appendChild(ctxBox);
 }

 const vbar=el('div','w3-vbar');
 w.verses.forEach(v=>{
  const btn=el('button','hchip'+(targetVerse===v.verse?' on':''),'v. '+v.verse);
  btn.type='button';
  btn.addEventListener('click',()=>{
   const target=s.querySelector('#wv-'+v.verse);
   if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
  });
  vbar.appendChild(btn);
 });
 s.appendChild(vbar);

 s.appendChild(el('h2','h2','Verse-by-verse walkthrough'));
 w.verses.forEach(v=>{
  const card=el('div','w3-vcard'+(targetVerse===v.verse?' on':''));
  card.id='wv-'+v.verse;
  const hd=el('div','w3-vhd');
  const refA=el('a','w3-vref',labelR(v.ref));
  refA.href=v.reader_href||hrefR(v.ref);
  const goA=el('a','dim tiny','Read in chapter →');
  goA.href=v.reader_href||hrefR(v.ref);
  add(hd,refA,goA);
  card.appendChild(hd);
  if(v.kjv_quote)card.appendChild(el('blockquote','w3-quote',v.kjv_quote));
  if(v.exegetical_note)card.appendChild(el('p','meaning',v.exegetical_note));
  add(card,strongsRow(v.strongs_anchors));
  if(Array.isArray(v.cross_refs)&&v.cross_refs.length){
   card.appendChild(el('p','eyebrow w3-subeye','Cross-references'));
   add(card,chips(v.cross_refs));
  }
  s.appendChild(card);
 });

 if(w.christ_and_redemption_link){
  const cr=w.christ_and_redemption_link;
  s.appendChild(el('h2','h2','Christ & redemption'));
  if(cr.summary)s.appendChild(el('p','meaning',cr.summary));
  if(Array.isArray(cr.related_typology_chains)&&cr.related_typology_chains.length){
   s.appendChild(el('p','eyebrow w3-subeye','Related prophecy & typology chains'));
   add(s,typologyLinks(cr.related_typology_chains,tpMap));
  }
  if(Array.isArray(cr.key_nt_refs)&&cr.key_nt_refs.length){
   s.appendChild(el('p','eyebrow w3-subeye','Key New Testament links'));
   add(s,chips(cr.key_nt_refs));
  }
 }

 if(Array.isArray(w.disputed_notes)&&w.disputed_notes.length){
  s.appendChild(el('h2','h2','Where views differ'));
  w.disputed_notes.forEach(dn=>add(s,disputedDetails(dn)));
 }

 if(Array.isArray(w.application_and_reflection)&&w.application_and_reflection.length){
  s.appendChild(el('h2','h2','Application & reflection'));
  const key=(w.book_id&&w.chapter&&w.verse_start)?(w.book_id+'.'+w.chapter+'.'+w.verse_start):(()=>{const q=parseR(w.passage);return q.b+'.'+q.c+'.'+q.v})();
  w.application_and_reflection.forEach((q,i)=>{
   const box=el('div','thprompt');
   const lab=el('label',null,(i+1)+'. '+q);
   const ta=el('textarea');ta.rows=2;ta.id='wvp'+i;lab.htmlFor=ta.id;
   const b=el('button','btn sm','Save as note');b.type='button';
   b.addEventListener('click',()=>{const val=ta.value.trim();if(!val)return;saveNote(key,w.title+': '+q+' '+val);ta.value='';C.toast&&C.toast('Saved as a note on '+labelR(w.passage))});
   add(box,lab,ta,b);
   s.appendChild(box);
  });
 }

 const bot=el('div','row l');
 if(w.reader_link&&w.reader_link.href){const rd=el('a','btn gold sm',w.reader_link.label||'Open in Reader');rd.href=w.reader_link.href;bot.appendChild(rd)}
 const all=el('a','btn sm','All 12 walkthroughs');all.href='#/walk';bot.appendChild(all);
 s.appendChild(bot);

 if(targetVerse){
  requestAnimationFrame(()=>{const elv=s.querySelector('#wv-'+targetVerse);if(elv)elv.scrollIntoView({behavior:'auto',block:'start'})});
 }
 return true;
}

async function walk(p){const [W,G,tpMap]=await Promise.all([j('walkthroughs'),j('glossary').catch(()=>null),loadTypologyMap()]);
 if(!p[1]){
  const s=page('#/theology','Walkthroughs','Guided passage walkthroughs ('+W.walkthroughs.length+')');
  s.appendChild(el('p','dim','Twelve guided studies through key chapters of Scripture. Verse-by-verse study, key Hebrew and Greek words, typology links, and notes.'));
  const g=el('div','scards2');
  W.walkthroughs.forEach(w=>{
   const isV2=Array.isArray(w.verses)&&w.verses.length>0;
   const a=el('a','scard2');
   a.href=isV2?('#/walk/'+w.id):('#/walk/'+w.id+'/1');
   const meta=labelR(w.passage)+' · '+(isV2?(w.verses.length+' verses · verse-by-verse'):(w.steps.length+' steps'));
   add(a,el('b',null,w.title),el('small','thprog',meta),el('small',null,w.summary));
   g.appendChild(a);
  });
  s.appendChild(g);return true;
 }
 const w=W.walkthroughs.find(x=>x.id===p[1]);if(!w)return false;
 if(Array.isArray(w.verses)&&w.verses.length){
  const tv=p[2]?+p[2]:0;
  return renderVerseWalkthrough(w,tv,tpMap);
 }
 const n=Math.min(Math.max(+p[2]||1,1),w.steps.length),st=w.steps[n-1];
 const s=page('#/walk',w.title+' · '+labelR(w.passage),st.title);
 const dots=el('div','thstep');w.steps.forEach((x,i)=>{const a=el('a',i+1===n?'on':'',String(i+1));a.href='#/walk/'+w.id+'/'+(i+1);a.setAttribute('aria-label','Step '+(i+1)+': '+x.title);if(i+1===n)a.setAttribute('aria-current','step');dots.appendChild(a)});s.appendChild(dots);
 s.appendChild(el('p','meaning',st.do));(st.facts||[]).forEach(f=>{const p=el('p','thfact',f.text);s.appendChild(p);add(s,views(f))});add(s,deeper(st.deeper),chips(st.refs),glossChips(st.glossary,G));
 const key=(()=>{const q=parseR(w.passage);return q.b+'.'+q.c+'.'+q.v})();
 (st.prompts||[]).forEach((q,i)=>{const box=el('div','thprompt');const lab=el('label',null,q);const ta=el('textarea');ta.rows=3;ta.id='thp'+i;lab.htmlFor=ta.id;const b=el('button','btn sm','Save as note');b.type='button';b.addEventListener('click',()=>{const v=ta.value.trim();if(!v)return;const saved=w.title+', '+st.title+': '+q+' '+v;saveNote(key,saved);if(C.st.get('notes',{})[key]?.includes(saved))window.lw?.ach?.emit('walkthrough:note-saved',{id:w.id});ta.value='';C.toast&&C.toast('Saved as a note on '+labelR(w.passage))});add(box,lab,ta,b);s.appendChild(box)});
 if(st.links&&st.links.length){const r=el('div','row l');st.links.forEach(l=>{const a=el('a','btn sm',l.label);a.href=l.href;r.appendChild(a)});s.appendChild(r)}
 const nav=el('div','chnav');if(n>1){const a=el('a','btn','Previous step');a.href='#/walk/'+w.id+'/'+(n-1);nav.appendChild(a)}else nav.appendChild(el('span'));if(n<w.steps.length){const a=el('a','btn gold','Next step');a.href='#/walk/'+w.id+'/'+(n+1);nav.appendChild(a)}else{const a=el('a','btn gold','Finish');a.href='#/walk';nav.appendChild(a)}s.appendChild(nav);return true}

/* study paths */
function renderDoctrinePath(x,done,tpMap){
 const catName=x.category==='apologetics'?'Apologetics':'Systematic Doctrine';
 const eye=catName+(x.estimated_minutes?' · ~'+x.estimated_minutes+' min':'')+' · '+x.steps.length+' steps';
 const s=page('#/paths',eye,x.title);
 if(x.subtitle)s.appendChild(el('p','thfact',x.subtitle));
 s.appendChild(el('p','dim',x.summary));

 if(Array.isArray(x.key_doctrines)&&x.key_doctrines.length){
  const kd=el('div','thauthor bi-card');
  kd.appendChild(el('p','eyebrow','Key doctrines covered'));
  const ul=el('ul','w3-ul');
  x.key_doctrines.forEach(item=>ul.appendChild(el('li',null,item)));
  kd.appendChild(ul);
  s.appendChild(kd);
 }

 if(Array.isArray(x.related_typology_chains)&&x.related_typology_chains.length){
  s.appendChild(el('p','eyebrow w3-subeye','Related prophecy & typology chains'));
  add(s,typologyLinks(x.related_typology_chains,tpMap));
 }

 x.steps.forEach((st,i)=>{
  const k=x.id+'/'+st.id;
  const c=el('div','thlesson');
  c.appendChild(el('h2','h2',(st.step_num||(i+1))+'. '+st.title));

  const quotes=Array.isArray(st.kjv_quotes)&&st.kjv_quotes.length
   ? st.kjv_quotes
   : (st.kjv_quote?[{ref:st.ref,text:st.kjv_quote}]:[]);
  quotes.forEach(q=>{
   const qb=el('div','w3-qbox');
   if(q.ref){
    const ra=el('a','w3-qref',labelR(q.ref)+' (KJV) →');
    ra.href=hrefR(q.ref);
    qb.appendChild(ra);
   }
   qb.appendChild(el('p','w3-qtxt',q.text||''));
   c.appendChild(qb);
  });

  if(st.teaching_note)c.appendChild(el('p','meaning',st.teaching_note));
  add(c,strongsRow(st.strongs_anchors));

  if(st.objection_and_answer&&st.objection_and_answer.objection){
   const ob=el('div','w3-obj');
   ob.appendChild(el('p','eyebrow','Common objection & biblical answer'));
   const oq=el('p','thfact');add(oq,el('b',null,'Objection: '),document.createTextNode(st.objection_and_answer.objection));
   const oa=el('p','dim');add(oa,el('b',null,'Answer: '),document.createTextNode(st.objection_and_answer.answer||''));
   add(ob,oq,oa);
   c.appendChild(ob);
  }

  if(st.views_differ)add(c,disputedDetails(st.views_differ));

  const allRefs=[...(st.refs||[]),...(st.cross_refs||[])];
  add(c,chips(allRefs));

  if(st.reflection_question)c.appendChild(el('p','thtask','Reflect: '+st.reflection_question));
  if(st.do)c.appendChild(el('p','dim tiny',st.do));

  const r=el('div','row l');
  if(st.try&&st.try.href){const tr=el('a','btn gold sm','Try it: '+(st.try.label||'Open passage'));tr.href=st.try.href;r.appendChild(tr)}
  const tk=el('button','btn sm'+(done[k]?' on':''),done[k]?'Done':'Mark done');tk.type='button';tk.setAttribute('aria-pressed',String(!!done[k]));
  tk.addEventListener('click',()=>{const d=C.st.get('thDone',{});if(d[k])delete d[k];else d[k]=true;C.st.set('thDone',d);window.lw?.ach?.emit('theology:step-changed',{pathId:x.id,stepId:k.slice(x.id.length+1),done:!!d[k]});tk.textContent=d[k]?'Done':'Mark done';tk.classList.toggle('on',!!d[k]);tk.setAttribute('aria-pressed',String(!!d[k]))});
  r.appendChild(tk);
  c.appendChild(r);
  s.appendChild(c);
 });

 if(Array.isArray(x.disputed_notes)&&x.disputed_notes.length){
  s.appendChild(el('h2','h2','Where views differ'));
  x.disputed_notes.forEach(dn=>add(s,disputedDetails(dn)));
 }

 if(Array.isArray(x.key_takeaways)&&x.key_takeaways.length){
  const kt=el('div','thauthor bi-card w3-take');
  kt.appendChild(el('p','eyebrow','Key takeaways'));
  const ul=el('ul','w3-ul');
  x.key_takeaways.forEach(item=>ul.appendChild(el('li',null,item)));
  kt.appendChild(ul);
  s.appendChild(kt);
 }
 return true;
}

async function paths(p){const [P,G,tpMap]=await Promise.all([j('study-paths'),j('glossary').catch(()=>null),loadTypologyMap()]);const done=C.st.get('thDone',{});
 if(!p[1]){
  const s=page('#/theology','Study paths','Study paths ('+P.paths.length+')');
  s.appendChild(el('p','dim','Foundational study skills plus deep Systematic Doctrine and Apologetics paths with Scripture quotes and balanced Views-differ notes.'));
  const catOf=x=>x.category||'foundations';
  const counts={all:P.paths.length,foundations:0,doctrine:0,apologetics:0};
  P.paths.forEach(x=>{const c=catOf(x);counts[c]=(counts[c]||0)+1});
  const bar=el('div','hlinks w3-pfilt');
  const grid=el('div','scards2');
  const cats=[['all','All ('+counts.all+')'],['foundations','Foundations ('+counts.foundations+')'],['doctrine','Doctrine ('+counts.doctrine+')'],['apologetics','Apologetics ('+counts.apologetics+')']];
  let cur='all';
  const badgeLbl={foundations:'Foundations',doctrine:'Systematic Doctrine',apologetics:'Apologetics'};
  const draw=()=>{
   grid.textContent='';
   bar.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.cat===cur));
   P.paths.filter(x=>cur==='all'||catOf(x)===cur).forEach(x=>{
    const items=x.steps||x.lessons||[];
    const k=items.filter(l=>done[x.id+'/'+l.id]).length;
    const a=el('a','scard2');a.href='#/paths/'+x.id;
    const cat=catOf(x);
    const meta=el('div','w3-pmeta');
    meta.appendChild(el('span','thtag '+(cat==='doctrine'?'cat-covenant':cat==='apologetics'?'cat-prophecy':'cat-theme'),badgeLbl[cat]||cat));
    if(x.estimated_minutes)meta.appendChild(el('span','dim tiny','~'+x.estimated_minutes+' min'));
    add(a,meta,el('b',null,x.title),el('small',null,x.summary),el('small','thprog',k+' of '+items.length+' done'));
    const t=el('span','thticks');items.forEach(l=>t.appendChild(el('i',done[x.id+'/'+l.id]?'on':'')));a.appendChild(t);
    grid.appendChild(a);
   });
  };
  cats.forEach(([id,lbl])=>{const b=el('button','hchip'+(id==='all'?' on':''),lbl);b.type='button';b.dataset.cat=id;b.addEventListener('click',()=>{cur=id;draw()});bar.appendChild(b)});
  s.appendChild(bar);s.appendChild(grid);draw();return true;
 }
 const x=P.paths.find(z=>z.id===p[1]);if(!x)return false;
 if(Array.isArray(x.steps)&&x.steps.length)return renderDoctrinePath(x,done,tpMap);
 const s=page('#/paths','Study path',x.title);s.appendChild(el('p','dim',x.summary));
 x.lessons.forEach((l,i)=>{const k=x.id+'/'+l.id;const c=el('div','thlesson');const h=el('h2','h2',(i+1)+'. '+l.title);c.appendChild(h);l.facts.forEach(f=>c.appendChild(el('p','thfact',f.text)));add(c,deeper(l.deeper));c.appendChild(el('p','meaning',l.do));c.appendChild(el('p','thtask',l.task));add(c,chips(l.refs),glossChips(l.glossary,G));const r=el('div','row l');const tr=el('a','btn gold sm','Try it: '+l.try.label);tr.href=l.try.href;r.appendChild(tr);if(l.walkthrough){const a=el('a','btn sm','Walkthrough');a.href='#/walk/'+l.walkthrough.id+'/1';r.appendChild(a)}const tk=el('button','btn sm'+(done[k]?' on':''),done[k]?'Done':'Mark done');tk.type='button';tk.setAttribute('aria-pressed',String(!!done[k]));tk.addEventListener('click',()=>{const d=C.st.get('thDone',{});if(d[k])delete d[k];else d[k]=true;C.st.set('thDone',d);window.lw?.ach?.emit('theology:step-changed',{pathId:x.id,stepId:k.slice(x.id.length+1),done:!!d[k]});tk.textContent=d[k]?'Done':'Mark done';tk.classList.toggle('on',!!d[k]);tk.setAttribute('aria-pressed',String(!!d[k]))});r.appendChild(tk);c.appendChild(r);s.appendChild(c)});return true}

/* book intros */
function richViewsBox(title, list) {
 if (!list || !list.length) return null;
 const d = el('details', 'bi-vd');
 const sm = el('summary');
 add(sm, el('span', 'thtag disp', 'Views differ'), el('span', 'bi-vd-t', title));
 d.appendChild(sm);
 const w = el('div', 'bi-vd-body');
 list.forEach(v => {
  const row = el('div', 'bi-vd-row');
  add(row, el('b', null, v.name || ''), el('p', null, v.summary || ''));
  w.appendChild(row);
 });
 d.appendChild(w);
 return d;
}

function renderRichBook(rb, legacy, back) {
 const s = page(back, (rb.testament || '') + (rb.section ? ' · ' + rb.section.charAt(0).toUpperCase() + rb.section.slice(1) : ''), rb.book_name);
 const meta = [rb.genre, rb.chapters + ' chapters', rb.verses + ' verses'].filter(Boolean).join(' · ');
 if (meta) s.appendChild(el('p', 'dim tiny', meta));
 if (rb.summary) s.appendChild(el('p', 'meaning', rb.summary));

 const topRow = el('div', 'row l');
 const rd1 = el('a', 'btn gold sm', 'Read ' + rb.book_name + ' 1');
 rd1.href = '#/read/' + rb.book_id + '/1';
 topRow.appendChild(rd1);
 if (legacy && legacy.easton) add(topRow, eastonLink(legacy.easton));
 s.appendChild(topRow);

 if (rb.authorship) {
  const au = el('div', 'thauthor bi-card');
  au.appendChild(el('p', 'eyebrow', 'Authorship'));
  au.appendChild(el('p', 'thfact', 'Traditional author: ' + (rb.authorship.traditional_author || 'Anonymous') + (rb.authorship.basis ? ' (' + rb.authorship.basis + ')' : '')));
  if (rb.authorship.internal_evidence) au.appendChild(el('p', 'dim', rb.authorship.internal_evidence));
  if (rb.authorship.external_evidence) au.appendChild(el('p', 'dim', rb.authorship.external_evidence));
  add(au, richViewsBox('Authorship perspectives', rb.authorship.views_differ));
  s.appendChild(au);
 }

 if (rb.date_and_setting) {
  const ds = el('div', 'thauthor bi-card');
  ds.appendChild(el('p', 'eyebrow', 'Date, setting & audience'));
  if (rb.date_and_setting.date_range) ds.appendChild(el('p', 'thfact', rb.date_and_setting.date_range));
  if (rb.date_and_setting.historical_context) ds.appendChild(el('p', 'dim', rb.date_and_setting.historical_context));
  if (rb.date_and_setting.original_audience) ds.appendChild(el('p', 'dim', 'Original audience: ' + rb.date_and_setting.original_audience));
  add(ds, richViewsBox('Dating perspectives', rb.date_and_setting.views_differ));
  s.appendChild(ds);
 }

 if (rb.purpose_and_themes) {
  const pt = rb.purpose_and_themes;
  s.appendChild(el('h2', 'h2', 'Purpose & key themes'));
  if (pt.purpose) s.appendChild(el('p', 'thsum', pt.purpose));
  if (Array.isArray(pt.themes) && pt.themes.length) {
   const tg = el('div', 'bi-list');
   pt.themes.forEach(th => {
    const c = el('div', 'bi-item');
    add(c, el('b', null, th.title || ''), el('p', 'dim', th.summary || ''));
    if (Array.isArray(th.anchor_refs) && th.anchor_refs.length) {
     const ch = el('div', 'chips conns');
     th.anchor_refs.forEach(r => {
      const a = el('a', 'chip conn', rangeLabel(r));
      a.href = rangeHref(r);
      ch.appendChild(a);
     });
     c.appendChild(ch);
    }
    tg.appendChild(c);
   });
   s.appendChild(tg);
  }
 }

 if (Array.isArray(rb.structure_outline) && rb.structure_outline.length) {
  s.appendChild(el('h2', 'h2', 'Chapter-by-chapter outline'));
  const ol = el('div', 'bi-outline');
  rb.structure_outline.forEach(sec => {
   const a = el('a', 'bi-osec');
   a.href = '#/read/' + rb.book_id + '/' + (sec.chapter_start || 1);
   const rng = sec.chapter_start === sec.chapter_end ? 'Ch. ' + sec.chapter_start : 'Ch. ' + sec.chapter_start + '–' + sec.chapter_end;
   const hd = el('div', 'bi-osec-hd');
   add(hd, el('span', 'dkbadge', rng), el('b', null, sec.title || ''));
   add(a, hd, el('p', 'dim', sec.summary || ''));
   ol.appendChild(a);
  });
  s.appendChild(ol);
 }

 if (Array.isArray(rb.key_verses) && rb.key_verses.length) {
  s.appendChild(el('h2', 'h2', 'Key verses'));
  const kv = el('div', 'bi-list');
  rb.key_verses.forEach(k => {
   const a = el('a', 'bi-kv');
   a.href = rangeHref(k.ref);
   add(a, el('b', null, rangeLabel(k.ref) + (k.theme ? ' · ' + k.theme : '')), el('p', 'dim', k.kjv_quote || ''));
   kv.appendChild(a);
  });
  s.appendChild(kv);
 }

 if (rb.christ_and_redemption_thread) {
  const ct = rb.christ_and_redemption_thread;
  s.appendChild(el('h2', 'h2', 'Christ & redemption thread'));
  if (ct.summary) s.appendChild(el('p', 'thsum', ct.summary));
  if (Array.isArray(ct.connections) && ct.connections.length) {
   const cl = el('div', 'bi-list');
   ct.connections.forEach(cn => {
    const a = el('a', 'bi-kv');
    a.href = rangeHref(cn.ref);
    const hd = el('div', 'bi-osec-hd');
    add(hd, el('b', null, rangeLabel(cn.ref) + (cn.label ? ' · ' + cn.label : '')));
    if (cn.classification) hd.appendChild(el('span', 'thtag ' + cn.classification, cn.classification.charAt(0).toUpperCase() + cn.classification.slice(1)));
    add(a, hd, el('p', 'dim', cn.note || ''));
    cl.appendChild(a);
   });
   s.appendChild(cl);
  }
 }

 if (Array.isArray(rb.disputed_notes) && rb.disputed_notes.length) {
  const vh = el('h2', 'h2', 'Where views differ');
  vh.id = 'views-differ';
  s.appendChild(vh);
  rb.disputed_notes.forEach(dn => {
   add(s, richViewsBox(dn.topic || 'Interpretive perspectives', dn.views));
  });
 }

 const botRow = el('div', 'row l');
 const rd2 = el('a', 'btn gold sm', 'Start reading ' + rb.book_name + ' 1');
 rd2.href = '#/read/' + rb.book_id + '/1';
 botRow.appendChild(rd2);
 s.appendChild(botRow);
 return true;
}

async function aboutBook(p){const [B,R]=await Promise.all([j('book-intros'),loadRichBookIntros()]);
 if(!p[1]){const s=page('#/theology','Book introductions','About the books');(B.sections||[]).forEach(sec=>{s.appendChild(el('h2','h2',sec.label));const d=el('div','hlinks');sec.books.forEach(id=>{const b=B.books.find(z=>z.id===id);if(!b)return;const isRich=R&&R.byBook&&R.byBook.has(id);const a=el('a','hchip'+(isRich?' bi-rich':''),b.name+(isRich?' ★':''));a.href='#/about-book/'+id;d.appendChild(a)});s.appendChild(d)});return true}
 const legacy=B.books.find(z=>z.id===p[1]);
 const rb=R&&R.byBook&&R.byBook.get(p[1]);
 if(rb){const shown=renderRichBook(rb,legacy,'#/read/'+rb.book_id+'/1');if(shown)window.lw?.ach?.emit('book-intro:opened',{book:rb.book_id});return shown;}
 const b=legacy;if(!b)return false;const s=page('#/read/'+b.id+'/1','About this book',b.name);s.appendChild(el('p','meaning',b.simple.text));
 const au=el('div','thauthor');au.appendChild(el('p','thfact',b.author.statement));const bl=B.basisLegend&&B.basisLegend[b.author.basis];if(bl)au.appendChild(el('p','dim tiny','Basis: '+(typeof bl==='string'?bl:(bl.label||b.author.basis))));add(au,views(b.author));s.appendChild(au);
 add(s,chips(b.keyRefs));const r=el('div','row l');const rd=el('a','btn gold sm','Read '+b.name+' 1');rd.href='#/read/'+b.id+'/1';r.appendChild(rd);add(r,eastonLink(b.easton));s.appendChild(r);window.lw?.ach?.emit('book-intro:opened',{book:b.id});return true}
export async function bookCard(b,c){try{const R=await loadRichBookIntros();const rb=R&&R.byBook&&R.byBook.get(b);
 if(rb){const secs=getOutlineForChapter(rb,c||1);const sec=secs[0];const a=el('a','thbook thbook-rich');a.href='#/about-book/'+b;
  const rng=sec?(sec.chapter_start===sec.chapter_end?'Ch. '+sec.chapter_start:'Ch. '+sec.chapter_start+'–'+sec.chapter_end):'';
  add(a,el('b',null,'About '+rb.book_name+(rng?' · '+rng:'')),el('small',null,sec?sec.title:rb.summary.slice(0,110)));
  if((rb.authorship&&rb.authorship.disputed)||(rb.disputed_notes&&rb.disputed_notes.length))a.appendChild(el('span','thtag disp','Views differ'));
  return a}
 if(c&&+c!==1)return null;
 const B=await j('book-intros');const x=B.books.find(z=>z.id===b);if(!x)return null;const a=el('a','thbook');a.href='#/about-book/'+b;add(a,el('b',null,'About this book'),el('small',null,x.author.statement));if(x.author.disputed)a.appendChild(el('span','thtag disp','Views differ'));return a}catch(e){return null}}

/* word studies */
async function words(p){const W=await j('word-study');
 if(!p[1]){const s=page('#/theology','Word studies','Key words ('+W.words.length+')');const g=el('div','thlist');W.words.forEach(w=>{const a=el('a','thitem');a.href='#/words/'+w.id;add(a,el('b',null,w.translit+' ('+w.strongs+')'),el('small',null,w.english+' · '+w.occurrences.verses+' verses'));g.appendChild(a)});s.appendChild(g);return true}
 const w=W.words.find(z=>z.id===p[1]);if(!w)return false;const s=page('#/words','Word study · '+w.strongs,w.translit);
 const rawLang=String(w.language||w.lang||'').toLowerCase();const strong=String(w.strongs||'').toUpperCase();const lemma=String(w.lemma||'');const language=/^(hebrew|he|h)$/.test(rawLang)?'Hebrew':/^(greek|el|g)$/.test(rawLang)?'Greek':strong.startsWith('H')?'Hebrew':strong.startsWith('G')?'Greek':/[\u0590-\u05ff]/.test(lemma)?'Hebrew':/[\u0370-\u03ff\u1f00-\u1fff]/.test(lemma)?'Greek':'';const lm=el('p','thlemma',w.lemma);lm.lang=language==='Hebrew'?'he':language==='Greek'?'el':'';s.appendChild(lm);s.appendChild(el('p','dim',w.english+' · used in '+w.occurrences.verses+' verses ('+w.occurrences.scope+')'));s.appendChild(el('p','meaning',w.simple.text));add(s,deeper(w.deeper));
 const bc=el('div','thcaution');bc.appendChild(el('b',null,'Before you conclude'));(W.cautions||[]).forEach(c=>bc.appendChild(el('p',null,c.text)));s.appendChild(bc);add(s,chips(w.sampleRefs));const r=el('div','row l');const a=el('a','btn gold sm','Find every verse');a.href=w.search;r.appendChild(a);s.appendChild(r);window.lw?.ach?.emit('word:opened',{id:w.id,language});return true}
export async function wordOffer(q){q=String(q||'').trim().toLowerCase();if(!q||q.length<3||/\s/.test(q))return null;let W;try{W=await j('word-study')}catch(e){return null}const w=W.words.find(z=>(z.aliases||[]).includes(q)||z.translit===q||z.id===q);if(!w)return null;const a=el('a','thoffer');a.href='#/words/'+w.id;add(a,el('b',null,'Word study: '+w.translit+' ('+w.strongs+')'),el('small',null,w.english+' · '+w.occurrences.verses+' verses. Open the study, with a "Before you conclude" box.'));return a}

export async function theologyRoute(p){try{switch(p[0]){case 'theology':await hub();return true;case 'glossary':return await glossary(p);case 'walk':return await walk(p);case 'paths':return await paths(p);case 'about-book':return await aboutBook(p);case 'words':return await words(p)}}catch(e){return false}return false}
