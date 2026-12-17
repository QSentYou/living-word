/* Prophecy Threads and Follow the thread (0.1.37). All text is set with textContent. */
let C=null,PT=null,FT=null,FL={prophecy:true,follow:true};
export function initThreads(ctx){C=ctx}
export async function loadThreads(){let f={};try{f=(await (await fetch('data/flags.json')).json()).on||{}}catch(e){}
 FL.prophecy=f['feature.prophecyThreads']!==false;FL.follow=f['feature.followTheThread']!==false;
 try{if(FL.prophecy)PT=await (await fetch('data/prophecy/prophecy-threads.json')).json()}catch(e){PT=null}
 try{if(FL.follow)FT=await (await fetch('data/threads/follow-the-thread.json')).json()}catch(e){FT=null}}
const MS=[];export function addMarkerSource(src){MS.push(src)}
const extraHas=k=>MS.some(m=>{const r=m.refs(k);return r&&r.length});
export const threadsOn=()=>({prophecy:!!PT,follow:!!FT});
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const add=(p,...k)=>{k.forEach(x=>x&&p.appendChild(x));return p};
function parseR(r){const p=String(r).split('-');const a=p[0].split('.');const o={b:a[0],c:+a[1],v:+a[2]||1,c2:+a[1],v2:+a[2]||1};if(p[1]){const q=p[1].split('.');if(q.length===1)o.v2=+q[0];else if(q.length===2){o.c2=+q[0];o.v2=+q[1]}else{o.c2=+q[1];o.v2=+q[2]}}return o}
function labelR(r){const p=parseR(r);let s=C.refLabel(p.b,p.c,p.v);if(p.c2!==p.c)s+=' – '+p.c2+':'+p.v2;else if(p.v2!==p.v)s+='–'+p.v2;return s}
const hrefR=r=>{const p=parseR(r);return '#/read/'+p.b+'/'+p.c+'/'+p.v};
const trOf=()=>C.trans()==='bsb'?'bsb':'kjv';
async function verses(r){const p=parseR(r),out=[];try{const bk=await C.loadBook(trOf(),p.b);let c=p.c,v=p.v,n=0;while(n<40){const t=bk.ch[c-1]&&bk.ch[c-1][v-1];if(t)out.push([v,t]);n++;if(c===p.c2&&v>=p.v2)break;if(c>p.c2)break;v++;if(!bk.ch[c-1]||v>bk.ch[c-1].length){c++;v=1;if(c>bk.ch.length)break}}}catch(e){}return out}
/* verse block: ref link (opens inline preview) + inline text */
async function refBlock(r,cls){const d=el('div','thref'+(cls?' '+cls:''));const a=el('a','thrl',labelR(r));a.href=hrefR(r);d.appendChild(a);
 const p=el('p','thrt');for(const [v,t] of await verses(r)){p.appendChild(el('sup','',String(v)));p.appendChild(document.createTextNode(t+' '))}d.appendChild(p);return d}
function page(back){const s=el('section','page pset thpage');const x=el('a','xclose');x.href=back;x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;s.appendChild(x);const t=document.createElement('div');t.innerHTML=C.top();while(t.firstChild)s.appendChild(t.firstChild);return s}
const tag=(text,cls,note)=>{const b=el('button','thtag'+(cls?' '+cls:''),text);b.type='button';b.dataset.tag=(cls==='disp'?'disputed':text.toLowerCase());if(note)b.dataset.note=note;b.setAttribute('aria-label',text+': what this tag means');return b};
const subtle=text=>el('p','thsub',text);

/* ---------- Prophecy Threads ---------- */
const catOf=id=>PT.categories.find(c=>c.id===id);
const thrOf=id=>PT.threads.find(t=>t.id===id);
function prophecyList(cat){const s=page('#/');add(s,el('p','eyebrow','Study'),el('h1','display sm','Prophecy Threads'),el('p','dim','Old Testament prophecy and its fulfillment, linked both ways. Tap a thread to see the verses.'));
 const nav=el('nav','thcats');const all=el('a','thcat'+(!cat?' on':''),'All');all.href='#/prophecy';nav.appendChild(all);
 PT.categories.forEach(c=>{const a=el('a','thcat'+(cat===c.id?' on':''),c.name);a.href='#/prophecy/'+c.id;nav.appendChild(a)});s.appendChild(nav);
 const cats=cat?PT.categories.filter(c=>c.id===cat):PT.categories;
 const AO=(()=>{try{return JSON.parse(localStorage.getItem('lw.acc')||'{}')}catch(e){return {}}})();
 for(const c of cats){/* 0.1.57: each category is a collapsed accordion row (open when it is the only one shown); open rows are remembered */const D=el('details','acc thacc');D.dataset.acc='pt-'+c.id;if(cat||AO['pt-'+c.id])D.open=true;const sm=el('summary');add(sm,el('span','sh3',c.name),el('span','chip',String(c.threadIds.filter(id=>thrOf(id)).length)));add(D,sm,el('p','dim thcs',c.summary));s.appendChild(D);const L=el('div','thlist');
  for(const id of c.threadIds){const t=thrOf(id);if(!t)continue;const a=el('div','thitem');const tl=el('a','thtitle',t.title);tl.href='#/prophecy/t/'+t.id;a.appendChild(tl);
   const m=el('span','thmeta');m.appendChild(document.createTextNode(t.prophecy.map(labelR).join(', ')+'  ·  '+(t.fulfillment.length?t.fulfillment.map(labelR).join(', '):(t.fulfillmentStatus==='unsettled'?'Unsettled':''))));a.appendChild(m);
   const tg=el('span','thtags');tg.appendChild(tag(t.confidence==='explicit'?'Explicit':'Traditional',t.confidence));if(t.disputed)tg.appendChild(tag('Disputed','disp',t.disputeNote));a.appendChild(tg);L.appendChild(a)}
  D.appendChild(L)}
 const lg=PT.confidenceLegend||{};if(lg.explicit||lg.traditional){const d=el('div','thlegend');if(lg.explicit)d.appendChild(subtle('Explicit: '+lg.explicit));if(lg.traditional)d.appendChild(subtle('Traditional: '+lg.traditional));s.appendChild(d)}
 C.view.replaceChildren(s)}
async function prophecyThread(id){const t=thrOf(id);if(!t)return prophecyList();const c=catOf(t.category);const s=page('#/prophecy/'+t.category);
 add(s,el('p','eyebrow',c?c.name:'Prophecy Threads'),el('h1','display sm',t.title));
 const tg=el('div','thtags');tg.appendChild(tag(t.confidence==='explicit'?'Explicit':'Traditional',t.confidence));if(t.disputed)tg.appendChild(tag('Disputed','disp',t.disputeNote));s.appendChild(tg);
 s.appendChild(el('p','thsum',t.summary));
 const A=el('div','thcol');A.appendChild(el('h2','h2','Prophecy'));for(const r of t.prophecy)A.appendChild(await refBlock(r));
 const B=el('div','thcol');B.appendChild(el('h2','h2','Fulfillment'));
 if(t.fulfillment.length)for(const r of t.fulfillment)B.appendChild(await refBlock(r));else B.appendChild(el('p','thunset',t.fulfillmentStatus==='unsettled'?'Unsettled':'No fulfillment verse is listed.'));
 const two=add(el('div','thtwo'),A,B);s.appendChild(two);
 if(t.disputed&&t.disputeNote)s.appendChild(subtle('Note: '+t.disputeNote));
 s.appendChild(el('p','dim tiny','Tap a reference to preview it, or open it in the Reader. '+trOf().toUpperCase()+'.'));
 C.view.replaceChildren(s)}

/* ---------- Follow the thread ---------- */
const chainOf=id=>FT.chains.find(c=>c.id===id);
function followList(){const s=page('#/');add(s,el('p','eyebrow','Study'),el('h1','display sm','Follow the Thread'),el('p','dim',FT.chains.length+' theme chains across the Bible, with stops in Bible order. Open a chain and step through its stops.'));
 const L=el('div','thlist');for(const c of FT.chains){const a=el('a','thitem');a.href='#/follow-thread/'+c.id+'/1';{/* 0.1.58: the stop count is its own chip beside the title */const hd=el('span','thhd');add(hd,el('b','',c.title),el('span','cntchip',c.stops.length+' stops'));add(a,hd,el('span','thmeta',c.summary))}L.appendChild(a)}s.appendChild(L);C.view.replaceChildren(s)}
async function followChain(id,n){const c=chainOf(id);if(!c)return followList();const N=c.stops.length;n=Math.min(Math.max(parseInt(n,10)||1,1),N);const st=c.stops[n-1];
 const s=page('#/follow-thread');add(s,el('p','eyebrow','Follow the Thread'),el('h1','display sm',c.title),el('p','dim',c.summary));
 const prog=el('div','thprog');const bar=el('i');bar.style.width=Math.round(n/N*100)+'%';prog.appendChild(bar);s.appendChild(prog);
 s.appendChild(el('p','thstep','Stop '+n+' of '+N));
 const card=el('div','thstop');card.appendChild(await refBlock(st.ref));card.appendChild(el('p','thnote',st.note));
 const tg=el('div','thtags');if(st.typological)tg.appendChild(tag('Typological','trad'));if(st.disputed)tg.appendChild(tag('Disputed','disp',st.disputeNote));if(tg.children.length)card.appendChild(tg);
 if(st.disputed&&st.disputeNote)card.appendChild(subtle('Note: '+st.disputeNote));s.appendChild(card);
 const nav=el('div','thnav');
 const mk=(txt,to,dis,gold)=>{if(dis){const b=el('span','btn'+(gold?' gold':'')+' off',txt);b.setAttribute('aria-disabled','true');return b}const a=el('a','btn'+(gold?' gold':''),txt);a.href='#/follow-thread/'+c.id+'/'+to;return a};
 add(nav,mk('Previous stop',n-1,n===1),mk('Next stop',n+1,n===N,true));s.appendChild(nav);
 const dots=el('div','thdots');c.stops.forEach((x,i)=>{const a=el('a','thdot'+(i+1===n?' on':''),String(i+1));a.href='#/follow-thread/'+c.id+'/'+(i+1);a.setAttribute('aria-label','Stop '+(i+1)+': '+labelR(x.ref));dots.appendChild(a)});s.appendChild(dots);
 if(FT.orderingNote)s.appendChild(subtle(FT.orderingNote));
 C.view.replaceChildren(s)}

/* ---------- reader markers ---------- */
let PMENU={},PNAME=x=>x;
export function markReader(root,b,c,pm,pn){PMENU=pm||{};if(pn)PNAME=pn;root.querySelectorAll('.v[data-v]').forEach(v=>{const key=b+'.'+c+'.'+v.dataset.v;const P=PT&&PT.byRef[key],F=FT&&FT.byRef[key];if(!P&&!F&&!extraHas(key)&&!PMENU[key])return;
  const btn=el('button','thmark');btn.type='button';btn.dataset.thref=key;btn.setAttribute('aria-label','More for this verse');btn.title='More for this verse';v.appendChild(btn)})}
let sheetEl=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null;C.dropPanel()}}
async function openMarker(key){const P=(PT&&PT.byRef[key])||[],F=(FT&&FT.byRef[key])||[];if(!P.length&&!F.length&&!extraHas(key)&&!PMENU[key])return;
 if(sheetEl)sheetEl.remove();else C.pushPanel();
 sheetEl=el('div','thsheet');const sc=el('div','scrim');sc.dataset.thclose='1';const card=el('div','thcard');card.setAttribute('role','dialog');
 const x=el('button','x');x.dataset.thclose='1';x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;card.appendChild(x);
 add(card,el('p','eyebrow','This verse'),el('h2','h2',labelR(key)));
 if(PMENU[key]){const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Places in this verse'));const w=el('div','hlinks');for(const id of PMENU[key]){const a=el('a','hchip place',PNAME(id));a.href='#/map/'+id;w.appendChild(a)}d.appendChild(w);card.appendChild(d)}
 const seen=new Set();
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

export async function threadsRoute(p){if(p[0]==='prophecy'){if(!PT)return false;if(p[1]==='t')await prophecyThread(p[2]);else prophecyList(p[1]&&catOf(p[1])?p[1]:null);return true}
 if(p[0]==='follow-thread'){if(!FT)return false;if(p[1])await followChain(p[1],p[2]);else followList();return true}return false}

/* ---- tag cards (0.1.40) ---- */
const TAGDEF={
 explicit:()=>['Explicit',(PT&&PT.confidenceLegend&&PT.confidenceLegend.explicit)||''],
 traditional:()=>['Traditional',(PT&&PT.confidenceLegend&&PT.confidenceLegend.traditional)||''],
 typological:()=>['Typological',"A picture or pattern that points forward to a later person or event, read that way by interpretation rather than stated in the text."],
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
addEventListener('lw-closethreads',()=>{});
addEventListener('popstate',()=>{const w=document.querySelector('.tagcard');if(w&&!(history.state&&history.state.panel))w.remove()});
