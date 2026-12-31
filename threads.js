/* Prophecy, Theme, Typology & Covenant Chains (Wave 2: 103 chains) + Follow the thread. All text set safely. */
import { loadTypologyProphecy, parseRange, rangeLabel, rangeHref } from './wave2.js?v=0.1.128-cd22c65f';
import { addToDesk, hasDeskItem } from './desk.js?v=0.1.128-cd22c65f';
import { loadPassage, joinPassage } from './desk-common.js?v=0.1.128-cd22c65f';

let C=null,PT=null,FT=null,TP=null,FL={prophecy:true,follow:true};
export function initThreads(ctx){C=ctx}
export async function loadThreads(){let f={};try{f=(await (await fetch('data/flags.json')).json()).on||{}}catch(e){}
 FL.prophecy=f['feature.prophecyThreads']!==false;FL.follow=f['feature.followTheThread']!==false;
 try{if(FL.prophecy)PT=await (await fetch('data/prophecy/prophecy-threads.json')).json()}catch(e){PT=null}
 try{if(FL.follow)FT=await (await fetch('data/threads/follow-the-thread.json')).json()}catch(e){FT=null}
}
const MS=[];export function addMarkerSource(src){MS.push(src)}
const extraHas=k=>MS.some(m=>{const r=m.refs(k);return r&&r.length});
export const threadsOn=()=>({prophecy:!!(TP||PT),follow:!!FT});
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const add=(p,...k)=>{k.forEach(x=>x&&p.appendChild(x));return p};
function parseR(r){const p=parseRange(r);return {b:p.b,c:p.c1,v:p.v1,c2:p.c2,v2:p.v2}}
function labelR(r){return rangeLabel(r)}
const hrefR=r=>rangeHref(r);
const trOf=()=>C.trans()==='bsb'?'bsb':'kjv';
async function verses(r){const p=parseR(r),out=[];try{const bk=await C.loadBook(trOf(),p.b);let c=p.c,v=p.v,n=0;while(n<40){const t=bk.ch[c-1]&&bk.ch[c-1][v-1];if(t)out.push([v,t]);n++;if(c===p.c2&&v>=p.v2)break;if(c>p.c2)break;v++;if(!bk.ch[c-1]||v>bk.ch[c-1].length){c++;v=1;if(c>bk.ch.length)break}}}catch(e){}return out}
async function refBlock(r,cls,note,kjvQuote){const d=el('div','thref'+(cls?' '+cls:''));const topRow=el('div','thref-hd');const a=el('a','thrl',labelR(r));a.href=hrefR(r);topRow.appendChild(a);
 const pr=parseR(r);const refKey=pr.b+'.'+pr.c+'.'+pr.v;const saved=hasDeskItem('verse','v:'+refKey);
 const dk=el('button','btn sm xrdk'+(saved?' on':''),saved?'Saved':'+ Desk');dk.type='button';dk.setAttribute('aria-label','Add '+labelR(r)+' to Study Desk');
 dk.setAttribute('data-desk-ref',pr.c!==pr.c2?refKey+'-'+pr.c2+'.'+pr.v2:pr.v2>pr.v?refKey+'-'+pr.v2:refKey);
 dk.setAttribute('data-desk-tr',trOf().toUpperCase());
 dk.addEventListener('click',async()=>{
  if(dk.disabled)return;dk.disabled=true;
  try{
   const tr=trOf();
   const ref=pr.c!==pr.c2?refKey+'-'+pr.c2+'.'+pr.v2:pr.v2>pr.v?refKey+'-'+pr.v2:refKey;
   const loaded=await loadPassage(C,ref,tr);
   if(!loaded.length)throw new Error('Could not load passage');
   if(hasDeskItem('verse','v:'+refKey)){dk.textContent='Saved';dk.classList.add('on');if(C.toast)C.toast('Already in Study Desk');return}
   const res=addToDesk({kind:'verse',ref,label:labelR(r),text:joinPassage(loaded),translation:tr.toUpperCase()});
   dk.textContent='Saved';dk.classList.add('on');if(C.toast)C.toast(res.added?'Saved to '+res.studyName:'Already in '+res.studyName);
  }catch(e){if(C.toast)C.toast('Could not load this passage. Nothing was added.');}
  finally{dk.disabled=false}
 });
 topRow.appendChild(dk);d.appendChild(topRow);
 if(note)d.appendChild(el('p','dim tiny thref-note',note));
 const p=el('p','thrt');const vs=await verses(r);
 if(vs.length){for(const [v,t] of vs){p.appendChild(el('sup','',String(v)));p.appendChild(document.createTextNode(t+' '))}}
 else if(kjvQuote){p.textContent=kjvQuote}
 d.appendChild(p);return d}
function page(back){const s=el('section','page pset thpage');const x=el('a','xclose');x.href=back;x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;s.appendChild(x);const t=document.createElement('div');t.innerHTML=C.top();while(t.firstChild)s.appendChild(t.firstChild);return s}
const tag=(text,cls,note)=>{const b=el('button','thtag'+(cls?' '+cls:''),text);b.type='button';b.dataset.tag=(cls==='disp'?'disputed':text.toLowerCase());if(note)b.dataset.note=note;b.setAttribute('aria-label',text+': what this tag means');return b};
const subtle=text=>el('p','thsub',text);

const CAT_LABELS={prophecy:'Prophecy',theme:'Theme',typology:'Typology',covenant:'Covenant'};
const CLS_LABELS={explicit:'Explicit',traditional:'Traditional',typological:'Typological'};

/* ---------- Prophecy, Theme, Typology & Covenant Chains (103) ---------- */
const catOf=id=>PT&&PT.categories?PT.categories.find(c=>c.id===id):null;
const thrOf=id=>PT&&PT.threads?PT.threads.find(t=>t.id===id):null;

async function ensureTP(){if(!TP)TP=await loadTypologyProphecy();return TP}
export async function ensureThreadData(){try{await ensureTP()}catch(e){TP=null}}

function prophecyList(filter){
 const tp=TP;
 if(!tp||!tp.chains||!tp.chains.length){
  if(!PT)return;
  return legacyProphecyList(filter);
 }
 const s=page('#/hub-study');
 add(s,el('p','eyebrow','Study'),(()=>{const h=el('h1','display sm','Prophecy & Typology Chains');h.style.textWrap='balance';return h})(),el('p','dim',tp.chains.length+' Old-to-New Testament prophecy, theme, typology, and covenant chains. Filter by type or tap any chain to trace its verses.'));

 const counts={all:tp.chains.length,prophecy:0,theme:0,typology:0,covenant:0};
 tp.chains.forEach(c=>{if(counts[c.category]!=null)counts[c.category]++});

 const isCat=filter&&['prophecy','theme','typology','covenant'].includes(filter);
 const isSub=filter&&!isCat&&tp.chains.some(c=>c.subcategory===filter);
 let activeType=isCat?filter:'all';
 let activeSub=isSub?filter:null;
 let query='';

 const nav=el('nav','thcats');
 nav.setAttribute('aria-label','Filter chains by type');
 [['all','All ('+counts.all+')'],['prophecy','Prophecy ('+counts.prophecy+')'],['theme','Theme ('+counts.theme+')'],['typology','Typology ('+counts.typology+')'],['covenant','Covenant ('+counts.covenant+')']].forEach(([k,lbl])=>{
  const a=el('a','thcat'+(activeType===k&&!activeSub?' on':''),lbl);
  a.href=k==='all'?'#/prophecy':'#/prophecy/'+k;
  nav.appendChild(a);
 });
 s.appendChild(nav);

 const qWrap=el('div','par-ctrl');
 const qIn=document.createElement('input');
 qIn.type='search';qIn.className='par-q';qIn.placeholder='Filter 103 chains by title, verse, or theme…';qIn.setAttribute('aria-label','Filter chains');
 qWrap.appendChild(qIn);
 s.appendChild(qWrap);

 const cnt=el('p','dim tiny par-cnt');
 s.appendChild(cnt);
 const list=el('div','thlist');
 s.appendChild(list);

 function render(){
  const q=query.trim().toLowerCase();
  const rows=tp.chains.filter(c=>{
   if(activeSub&&c.subcategory!==activeSub)return false;
   if(!activeSub&&activeType!=='all'&&c.category!==activeType)return false;
   if(q){
    const hay=(c.title+' '+(c.summary||'')+' '+(c.category||'')+' '+(c.classification||'')+' '+(c.links||[]).map(l=>l.ref).join(' ')).toLowerCase();
    if(!hay.includes(q))return false;
   }
   return true;
  });
  cnt.textContent=rows.length+' of '+tp.chains.length+' chains';
  list.textContent='';
  if(!rows.length){list.appendChild(el('p','dim','No chains match this filter.'));return}
  for(const c of rows){
   const item=el('div','thitem');
   const tl=el('a','thtitle',c.title);tl.href='#/prophecy/t/'+c.id;item.appendChild(tl);
   if(c.summary)item.appendChild(el('span','thmeta',c.summary));
   const stops=(c.links||[]).length;
   const ot=(c.ot_anchors||[]).slice(0,2).map(a=>labelR(a.ref)).join(', ');
   const nt=(c.nt_fulfillments||[]).slice(0,2).map(a=>labelR(a.ref)).join(', ');
   const refLine=(ot?ot:'')+(ot&&nt?' → ':'')+(nt?nt:'')+(stops?' · '+stops+' stops':'');
   if(refLine)item.appendChild(el('span','thmeta tiny',refLine));
   const tg=el('span','thtags');
   if(c.category)tg.appendChild(tag(CAT_LABELS[c.category]||c.category,'cat-'+c.category));
   if(c.classification)tg.appendChild(tag(CLS_LABELS[c.classification]||c.classification,c.classification));
   if(c.disputed)tg.appendChild(tag('Disputed','disp',c.disputed_note||'Christians interpret this connection in different ways.'));
   item.appendChild(tg);
   list.appendChild(item);
  }
 }

 qIn.addEventListener('input',()=>{query=qIn.value;render()});
 render();

 const lg=(tp.raw&&tp.raw.classificationLegend)||{};
 if(lg.explicit||lg.traditional||lg.typological){
  const d=el('div','thlegend');
  if(lg.explicit)d.appendChild(subtle('Explicit: '+lg.explicit));
  if(lg.traditional)d.appendChild(subtle('Traditional: '+lg.traditional));
  if(lg.typological)d.appendChild(subtle('Typological: '+lg.typological));
  s.appendChild(d);
 }
 C.view.replaceChildren(s);
 document.title='Prophecy & Typology Chains · Living Word';
}

function legacyProphecyList(cat){const s=page('#/');add(s,el('p','eyebrow','Study'),el('h1','display sm','Prophecy Threads'),el('p','dim','Old Testament prophecy and its fulfillment, linked both ways. Tap a thread to see the verses.'));
 const nav=el('nav','thcats');const all=el('a','thcat'+(!cat?' on':''),'All');all.href='#/prophecy';nav.appendChild(all);
 PT.categories.forEach(c=>{const a=el('a','thcat'+(cat===c.id?' on':''),c.name);a.href='#/prophecy/'+c.id;nav.appendChild(a)});s.appendChild(nav);
 const cats=cat?PT.categories.filter(c=>c.id===cat):PT.categories;
 const AO=(()=>{try{return JSON.parse(localStorage.getItem('lw.acc')||'{}')}catch(e){return {}}})();
 for(const c of cats){const D=el('details','acc thacc');D.dataset.acc='pt-'+c.id;if(cat||AO['pt-'+c.id])D.open=true;const sm=el('summary');add(sm,el('span','sh3',c.name),el('span','chip',String(c.threadIds.filter(id=>thrOf(id)).length)));add(D,sm,el('p','dim thcs',c.summary));s.appendChild(D);const L=el('div','thlist');
  for(const id of c.threadIds){const t=thrOf(id);if(!t)continue;const a=el('div','thitem');const tl=el('a','thtitle',t.title);tl.href='#/prophecy/t/'+t.id;a.appendChild(tl);
   const m=el('span','thmeta');m.appendChild(document.createTextNode(t.prophecy.map(labelR).join(', ')+'  ·  '+(t.fulfillment.length?t.fulfillment.map(labelR).join(', '):(t.fulfillmentStatus==='unsettled'?'Unsettled':''))));a.appendChild(m);
   const tg=el('span','thtags');tg.appendChild(tag(t.confidence==='explicit'?'Explicit':'Traditional',t.confidence));if(t.disputed)tg.appendChild(tag('Disputed','disp',t.disputeNote));a.appendChild(tg);L.appendChild(a)}
  D.appendChild(L)}
 C.view.replaceChildren(s)}

async function prophecyThread(id){
 await ensureTP();
 const ch=TP&&TP.byId&&TP.byId.get(id);
 if(ch){
  const back='#/prophecy/'+(ch.category||'');
  const s=page(back);
  add(s,el('p','eyebrow',(CAT_LABELS[ch.category]||'Chain')+' Chain'),el('h1','display sm',ch.title));
  const tg=el('div','thtags');
  if(ch.category)tg.appendChild(tag(CAT_LABELS[ch.category]||ch.category,'cat-'+ch.category));
  if(ch.classification)tg.appendChild(tag(CLS_LABELS[ch.classification]||ch.classification,ch.classification));
  if(ch.disputed)tg.appendChild(tag('Disputed','disp',ch.disputed_note||'Christians interpret this connection in different ways.'));
  s.appendChild(tg);
  if(ch.summary)s.appendChild(el('p','thsum',ch.summary));
  if(ch.theological_significance){
   const sig=el('div','thsig');
   sig.appendChild(el('p','eyebrow','Theological significance'));
   sig.appendChild(el('p','',ch.theological_significance));
   s.appendChild(sig);
  }
  const hasOT=(ch.ot_anchors||[]).length>0;
  const hasNT=(ch.nt_fulfillments||[]).length>0;
  if(hasOT||hasNT){
   const two=el('div','thtwo');
   const A=el('div','thcol');A.appendChild(el('h2','h2',ch.category==='prophecy'?'Old Testament Anchor':'Old Testament Roots'));
   for(const a of (ch.ot_anchors||[]))A.appendChild(await refBlock(a.ref,'',a.label,a.kjv_quote));
   const B=el('div','thcol');B.appendChild(el('h2','h2',ch.category==='prophecy'?'Fulfillment':'New Testament Fulfillment'));
   if(hasNT){for(const f of ch.nt_fulfillments)B.appendChild(await refBlock(f.ref,'',f.label,f.kjv_quote))}
   else B.appendChild(el('p','thunset','See full Scripture chain below.'));
   add(two,A,B);s.appendChild(two);
  }
  const links=ch.links||[];
  if(links.length>2){
   s.appendChild(el('h2','h2','Full Scripture chain ('+links.length+' stops)'));
   const cl=el('div','thchain');
   for(let i=0;i<links.length;i++){
    const lk=links[i];
    const lbl='Stop '+(i+1)+' of '+links.length+(lk.testament?' · '+lk.testament:'')+(lk.note?' — '+lk.note:'');
    cl.appendChild(await refBlock(lk.ref,'thstop',lbl,lk.kjv_quote));
   }
   s.appendChild(cl);
  }
  if(ch.disputed&&ch.disputed_note)s.appendChild(subtle('Note: '+ch.disputed_note));
  s.appendChild(el('p','dim tiny','Tap any reference to open it in the Reader. '+trOf().toUpperCase()+'.'));
  C.view.replaceChildren(s);
  document.title=ch.title+' · Living Word';
  return;
 }
 /* Fallback to legacy PT if not in TP */
 const t=thrOf(id);if(!t)return prophecyList();const c=catOf(t.category);const s=page('#/prophecy/'+t.category);
 add(s,el('p','eyebrow',c?c.name:'Prophecy Threads'),el('h1','display sm',t.title));
 const tg=el('div','thtags');tg.appendChild(tag(t.confidence==='explicit'?'Explicit':'Traditional',t.confidence));if(t.disputed)tg.appendChild(tag('Disputed','disp',t.disputeNote));s.appendChild(tg);
 s.appendChild(el('p','thsum',t.summary));
 const A=el('div','thcol');A.appendChild(el('h2','h2','Prophecy'));for(const r of t.prophecy)A.appendChild(await refBlock(r));
 const B=el('div','thcol');B.appendChild(el('h2','h2','Fulfillment'));
 if(t.fulfillment.length)for(const r of t.fulfillment)B.appendChild(await refBlock(r));else B.appendChild(el('p','thunset',t.fulfillmentStatus==='unsettled'?'Unsettled':'No fulfillment verse is listed.'));
 const two=add(el('div','thtwo'),A,B);s.appendChild(two);
 if(t.disputed&&t.disputeNote)s.appendChild(subtle('Note: '+t.disputeNote));
 s.appendChild(el('p','dim tiny','Tap a reference to preview it, or open it in the Reader. '+trOf().toUpperCase()+'.'));
 C.view.replaceChildren(s);
}

/* ---------- Follow the thread ---------- */
const chainOf=id=>FT&&FT.chains?FT.chains.find(c=>c.id===id):null;
function followList(){const s=page('#/');add(s,el('p','eyebrow','Study'),el('h1','display sm','Follow the Thread'),el('p','dim',FT.chains.length+' theme chains across the Bible, with stops in Bible order. Open a chain and step through its stops.'));
 const L=el('div','thlist');for(const c of FT.chains){const a=el('a','thitem');a.href='#/follow-thread/'+c.id+'/1';{const hd=el('span','thhd');add(hd,el('b','',c.title),el('span','cntchip',c.stops.length+' stops'));add(a,hd,el('span','thmeta',c.summary))}L.appendChild(a)}s.appendChild(L);C.view.replaceChildren(s)}
async function followChain(id,n){const c=chainOf(id);if(!c)return followList();const N=c.stops.length;n=Math.min(Math.max(parseInt(n,10)||1,1),N);const st=c.stops[n-1];
 const s=page('#/follow-thread');add(s,el('p','eyebrow','Follow the Thread'),el('h1','display sm',c.title),el('p','dim',c.summary));
 const prog=el('div','thprog');const bar=el('i');bar.style.width=Math.round(n/N*100)+'%';prog.appendChild(bar);s.appendChild(prog);
 s.appendChild(el('p','thstep','Stop '+n+' of '+N));
 s.appendChild(await refBlock(st.ref,'thstop'));
 if(st.note)s.appendChild(el('p','thsum',st.note));
 const nav=el('div','thnav');
 const mk=(lbl,to,dis,pri)=>{const a=el(dis?'span':'a','btn'+(pri?' gold':'')+(dis?' dis':''),lbl);if(!dis)a.href='#/follow-thread/'+c.id+'/'+to;return a};
 add(nav,mk('Previous stop',n-1,n===1),mk('Next stop',n+1,n===N,true));s.appendChild(nav);
 const dots=el('div','thdots');c.stops.forEach((x,i)=>{const a=el('a','thdot'+(i+1===n?' on':''),String(i+1));a.href='#/follow-thread/'+c.id+'/'+(i+1);a.setAttribute('aria-label','Stop '+(i+1)+': '+labelR(x.ref));dots.appendChild(a)});s.appendChild(dots);
 if(FT.orderingNote)s.appendChild(subtle(FT.orderingNote));
 C.view.replaceChildren(s)}

/* ---------- reader markers ---------- */
let PMENU={},PNAME=x=>x;
export function markReader(root,b,c,pm,pn){PMENU=pm||{};if(pn)PNAME=pn;root.querySelectorAll('.v[data-v]').forEach(v=>{const key=b+'.'+c+'.'+v.dataset.v;const P=(PT&&PT.byRef[key])||(TP&&TP.byRef&&TP.byRef[key]),F=FT&&FT.byRef[key];if(!P&&!F&&!extraHas(key)&&!PMENU[key])return;
  const btn=el('button','thmark');btn.type='button';btn.dataset.thref=key;btn.setAttribute('aria-label','More for this verse');btn.title='More for this verse';v.appendChild(btn)})}
let sheetEl=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null;C.dropPanel()}}
async function openMarker(key){const P=(PT&&PT.byRef[key])||[],F=(FT&&FT.byRef[key])||[],T=(TP&&TP.byRef&&TP.byRef[key])||[];if(!P.length&&!F.length&&!T.length&&!extraHas(key)&&!PMENU[key])return;
 if(sheetEl)sheetEl.remove();else C.pushPanel();
 sheetEl=el('div','thsheet');const sc=el('div','scrim');sc.dataset.thclose='1';const card=el('div','thcard');card.setAttribute('role','dialog');
 const x=el('button','x');x.dataset.thclose='1';x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;card.appendChild(x);
 add(card,el('p','eyebrow','This verse'),el('h2','h2',labelR(key)));
 if(PMENU[key]){const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Places in this verse'));const w=el('div','hlinks');for(const id of PMENU[key]){const a=el('a','hchip place',PNAME(id));a.href='#/map/'+id;w.appendChild(a)}d.appendChild(w);card.appendChild(d)}
 const seen=new Set();
 for(const id of T){if(seen.has(id))continue;seen.add(id);const ch=TP&&TP.byId&&TP.byId.get(id);if(!ch)continue;const d=el('div','thsitem');d.appendChild(el('p','eyebrow',(CAT_LABELS[ch.category]||'Chain')+' chain'));
  const a=el('a','thsl',ch.title);a.href='#/prophecy/t/'+ch.id;d.appendChild(a);
  if(ch.summary)d.appendChild(el('p','thmeta',ch.summary));
  const tg=el('div','thtags');if(ch.classification)tg.appendChild(tag(CLS_LABELS[ch.classification]||ch.classification,ch.classification));if(ch.category==='covenant')tg.appendChild(tag('Covenant','cat-covenant'));if(ch.disputed)tg.appendChild(tag('Disputed','disp',ch.disputed_note));d.appendChild(tg);card.appendChild(d)}
 for(const e of P){if(seen.has(e.id))continue;seen.add(e.id);const t=thrOf(e.id);if(!t)continue;const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Prophecy thread'));
  const a=el('a','thsl',t.title);a.href='#/prophecy/t/'+t.id;d.appendChild(a);
  const m=el('p','thmeta');m.textContent='Prophecy: '+t.prophecy.map(labelR).join(', ')+'  ·  Fulfillment: '+(t.fulfillment.length?t.fulfillment.map(labelR).join(', '):(t.fulfillmentStatus==='unsettled'?'Unsettled':''));d.appendChild(m);
  const tg=el('div','thtags');tg.appendChild(tag(t.confidence==='explicit'?'Explicit':'Traditional',t.confidence));if(t.disputed)tg.appendChild(tag('Disputed','disp',t.disputeNote));d.appendChild(tg);card.appendChild(d)}
 const seenF=new Set();
 for(const e of F){if(seenF.has(e.id))continue;seenF.add(e.id);const ch=chainOf(e.id);if(!ch)continue;const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Follow the thread'));
  const a=el('a','thsl',ch.title);a.href='#/follow-thread/'+ch.id+'/'+(e.stop+1);d.appendChild(a);d.appendChild(el('p','thmeta','Stop '+(e.stop+1)+' of '+ch.stops.length+'  ·  '+labelR(ch.stops[e.stop].ref)));card.appendChild(d)}
 MS.forEach(m=>m.fill(card,key));
 sheetEl.appendChild(sc);sheetEl.appendChild(card);document.body.appendChild(sheetEl)}
document.addEventListener('click',e=>{const m=e.target.closest('.thmark');if(m){e.preventDefault();e.stopPropagation();openMarker(m.dataset.thref);return}
 if(sheetEl){if(e.target.closest('[data-thclose]')){closeSheet();return}{const la=e.target.closest('.thsheet a[href^="#"]');if(la){e.preventDefault();sheetEl.remove();sheetEl=null;if(history.state&&history.state.panel&&window.lwPanelNav)window.lwPanelNav(la.getAttribute('href'));else location.hash=la.getAttribute('href')}}}},true);
addEventListener('hashchange',()=>{if(sheetEl){sheetEl.remove();sheetEl=null}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetEl)closeSheet()});
document.addEventListener('lw-closethreads',()=>{if(sheetEl){sheetEl.remove();sheetEl=null}});

export async function threadsRoute(p){if(p[0]==='prophecy'){await ensureTP();if(!TP&&!PT)return false;if(p[1]==='t')await prophecyThread(p[2]);else prophecyList(p[1]||null);return true}
 if(p[0]==='follow-thread'){if(!FT)return false;if(p[1])await followChain(p[1],p[2]);else followList();return true}return false}

/* ---- tag cards ---- */
const TAGDEF={
 explicit:()=>['Explicit',(TP&&TP.raw&&TP.raw.classificationLegend&&TP.raw.classificationLegend.explicit)||(PT&&PT.confidenceLegend&&PT.confidenceLegend.explicit)||'Directly cited, quoted, or explicitly identified as fulfilled in the biblical text itself.'],
 traditional:()=>['Traditional',(TP&&TP.raw&&TP.raw.classificationLegend&&TP.raw.classificationLegend.traditional)||(PT&&PT.confidenceLegend&&PT.confidenceLegend.traditional)||'Widely held in historic Christian or Jewish interpretation.'],
 typological:()=>['Typological',(TP&&TP.raw&&TP.raw.classificationLegend&&TP.raw.classificationLegend.typological)||'A divinely designed Old Testament person, event, institution, or pattern that prefigures and escalates in Christ and the New Covenant.'],
 covenant:()=>['Covenant','A major redemptive covenant through which God binds Himself to His people across Scripture.'],
 prophecy:()=>['Prophecy','An Old Testament prophetic promise linked to its fulfillment in Scripture.'],
 theme:()=>['Theme','A recurring biblical motif traced across Old and New Testaments.'],
 typology:()=>['Typology','An Old Testament pattern or office that finds fuller realization in Christ.'],
 disputed:()=>['Disputed','Christians read this passage in different ways.']};
function openTagCard(b){const k=b.dataset.tag,d=TAGDEF[k];if(!d)return;const [title,def]=d();
 const old=document.querySelector('.tagcard');if(old)old.remove();else C.pushPanel();
 const w=el('div','tagcard');w.setAttribute('role','dialog');w.setAttribute('aria-label',title);
 const sc=el('div','scrim');sc.dataset.tagclose='1';const card=el('div','tagcardin');
 const x=el('button','x');x.type='button';x.dataset.tagclose='1';x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;card.appendChild(x);
 card.appendChild(el('p','eyebrow','Tag'));card.appendChild(el('h2','h2',title));if(def)card.appendChild(el('p','tagdef',def));
 if(k==='disputed'&&b.dataset.note){card.appendChild(el('p','eyebrow','About this one'));card.appendChild(el('p','tagnote',b.dataset.note))}
 w.appendChild(sc);w.appendChild(card);document.body.appendChild(w)}
function closeTagCard(back){const w=document.querySelector('.tagcard');if(!w)return;w.remove();if(back)C.dropPanel()}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
 if(t.closest('[data-tagclose]')){e.preventDefault();e.stopPropagation();closeTagCard(true);return}
 const b=t.closest('button.thtag[data-tag]');if(b){e.preventDefault();e.stopPropagation();openTagCard(b)}},true);
addEventListener('popstate',()=>{const w=document.querySelector('.tagcard');if(w&&!(history.state&&history.state.panel))w.remove()});
