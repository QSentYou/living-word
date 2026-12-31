/* Battles and Dug up (0.1.38). All text is set with textContent. */
import {addMarkerSource} from './threads.js?v=0.1.121-6cec402e';
let C=null,BT=null,DU=null,IMG={};
export function initHistory(ctx){C=ctx}
export async function loadHistory(){let f={};try{f=(await (await fetch('data/flags.json')).json()).on||{}}catch(e){}
 IMG=f;
 try{if(f['feature.battles']!==false)BT=await (await fetch('data/battles/battles.json')).json()}catch(e){BT=null}
 try{if(f['feature.dugUp']!==false)DU=await (await fetch('data/dug-up/dug-up.json')).json()}catch(e){DU=null}
 addMarkerSource({refs:k=>(BT&&BT.byRef[k])||[],fill:(card,k)=>battleItems(card,k)});
 addMarkerSource({refs:k=>(DU&&DU.byRef[k])||[],fill:(card,k)=>findItems(card,k)})}
export const historyOn=()=>({battles:!!BT,dugUp:!!DU});
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const add=(p,...k)=>{k.forEach(x=>x&&p.appendChild(x));return p};
function parseR(r){const p=String(r).split('-');const a=p[0].split('.');const o={b:a[0],c:+a[1],v:+a[2]||1,c2:+a[1],v2:+a[2]||1};if(p[1]){const q=p[1].split('.');if(q.length===1)o.v2=+q[0];else if(q.length===2){o.c2=+q[0];o.v2=+q[1]}else{o.c2=+q[1];o.v2=+q[2]}}return o}
function labelR(r){const p=parseR(r);let s=C.refLabel(p.b,p.c,p.v);if(p.c2!==p.c)s+=' – '+p.c2+':'+p.v2;else if(p.v2!==p.v)s+='–'+p.v2;return s}
const hrefR=r=>{const p=parseR(r);return '#/read/'+p.b+'/'+p.c+'/'+p.v};
const trOf=()=>C.trans()==='bsb'?'bsb':'kjv';
async function verses(r){const p=parseR(r),out=[];try{const bk=await C.loadBook(trOf(),p.b);let c=p.c,v=p.v,n=0;while(n<40){const t=bk.ch[c-1]&&bk.ch[c-1][v-1];if(t)out.push([v,t]);n++;if(c===p.c2&&v>=p.v2)break;if(c>p.c2)break;v++;if(!bk.ch[c-1]||v>bk.ch[c-1].length){c++;v=1;if(c>bk.ch.length)break}}}catch(e){}return out}
async function refBlock(r){const d=el('div','thref');const a=el('a','thrl',labelR(r));a.href=hrefR(r);d.appendChild(a);
 const p=el('p','thrt');for(const [v,t] of await verses(r)){p.appendChild(el('sup','',String(v)));p.appendChild(document.createTextNode(t+' '))}d.appendChild(p);return d}
function refLinks(refs){const s=el('span','hrefl');refs.forEach((r,i)=>{if(i)s.appendChild(document.createTextNode(', '));const a=el('a','thrl',labelR(r));a.href=hrefR(r);s.appendChild(a)});return s}
function page(back){const s=el('section','page pset thpage');const x=el('a','xclose');x.href=back;x.setAttribute('aria-label','Close');x.innerHTML=C.I.x;s.appendChild(x);const t=document.createElement('div');t.innerHTML=C.top();while(t.firstChild)s.appendChild(t.firstChild);return s}
const tag=(text,cls)=>el('span','thtag'+(cls?' '+cls:''),text);
const subtle=text=>el('p','thsub',text);
const personName=id=>{const p=C.people().find(x=>x.id===id);return p?p.name:id};
const placeName=id=>{const p=C.place(id);return p?p.name:id};
function linksRow(people,places,unmatched){const d=el('div','hlinks');
 (people||[]).forEach(id=>{const a=el('a','hchip',personName(id));a.href='#/person/'+id;d.appendChild(a)});
 (places||[]).forEach(id=>{const a=el('a','hchip place',placeName(id));a.href='#/map/'+id;d.appendChild(a)});
 if(unmatched){(unmatched.people||[]).forEach(n=>d.appendChild(el('span','hchip plain',n)));(unmatched.places||[]).forEach(n=>{const id=C.unmatchedPlace&&C.unmatchedPlace(n);if(id&&!(places||[]).includes(id)){const a=el('a','hchip place',placeName(id));a.href='#/map/'+id;d.appendChild(a)}else if(!id)d.appendChild(el('span','hchip plain',n))})}
 return d.children.length?d:null}
const sceneOf=id=>C.scenes().find(s=>s.id===id);

/* ---------- Battles ---------- */
const battleOf=id=>BT.battles.find(b=>b.id===id);
const outcomeTag=b=>tag(b.outcome.result==='win'?'Victory':'Defeat',b.outcome.result==='win'?'win':'loss');
function battlesList(){const s=page('#/');add(s,el('p','eyebrow','History'),el('h1','display sm','Battles of the Bible'),el('p','dim',BT.battles.length+' battles, in Bible order. Open a battle to step through it, with the forces as the text states them.'));
 const L=el('div','thlist');for(const b of BT.battles){const a=el('a','thitem');a.href='#/battles/'+b.id+'/1';add(a,el('b','',b.title),el('span','thmeta',b.summary),el('span','thmeta',b.refs.map(labelR).join(', ')+'  ·  '+b.steps.length+' steps'));
  const tg=el('span','thtags');tg.appendChild(outcomeTag(b));if(b.disputed)tg.appendChild(tag('Disputed','disp'));a.appendChild(tg);L.appendChild(a)}
 s.appendChild(L);const lg=BT.outcomeLegend||{};if(lg.win)s.appendChild(subtle('Victory and defeat are from the side of Israel or Judah. Victory: '+lg.win+(lg.loss?' Defeat: '+lg.loss:'')));
 C.view.replaceChildren(s)}
async function battlePage(id,n){const b=battleOf(id);if(!b)return battlesList();const N=b.steps.length;n=Math.min(Math.max(parseInt(n,10)||1,1),N);const st=b.steps[n-1];
 const s=page('#/battles');add(s,el('p','eyebrow','Battles of the Bible'),el('h1','display sm',b.title));
 const tg=el('div','thtags');tg.appendChild(outcomeTag(b));if(b.disputed)tg.appendChild(tag('Disputed','disp'));s.appendChild(tg);
 s.appendChild(el('p','thsum',b.summary));
 const mr=el('p','thmeta');mr.appendChild(document.createTextNode('Main passage: '));mr.appendChild(refLinks(b.refs));s.appendChild(mr);
 {const lr=linksRow(b.people,b.places,b.unmatched);if(lr)s.appendChild(lr)}
 if(b.scene){const sc=sceneOf(b.scene.id);const ready=sc&&sc.status==='ready';
  if(ready){const a=el('a','btn gold hscene','Watch the scene');a.href='#/scene/'+b.scene.id;s.appendChild(a)}
  else s.appendChild(el('p','hcoming','Scene coming'+(sc?': '+sc.title:'')))}
 /* forces, side by side */
 s.appendChild(el('h2','h2','Forces, as the text states them'));
 const sides=el('div','hsides');
 for(const sd of b.sides){const d=el('div','hside');d.appendChild(el('h3','hsideh',sd.name));
  if(sd.people&&sd.people.length)d.appendChild(linksRow(sd.people,[],null));
  const vs=sd.forces.filter(f=>f.variant),plain=sd.forces.filter(f=>!f.variant);
  for(const f of plain){const p=el('p','hforce'+(f.stated?'':' nostate'),f.text);if(f.ref){p.appendChild(document.createTextNode(' · '));const a=el('a','thrl',labelR(f.ref));a.href=hrefR(f.ref);p.appendChild(a)}d.appendChild(p)}
  if(vs.length){d.appendChild(subtle('Accounts that differ:'));const g=el('div','hvar');for(const f of vs){const c=el('div','hvarc');c.appendChild(el('p','hforce',f.text));if(f.ref){const a=el('a','thrl',labelR(f.ref));a.href=hrefR(f.ref);c.appendChild(a)}if(f.variantNote)c.appendChild(subtle(f.variantNote));g.appendChild(c)}d.appendChild(g)}
  sides.appendChild(d)}
 s.appendChild(sides);
 /* step */
 const prog=el('div','thprog');const bar=el('i');bar.style.width=Math.round(n/N*100)+'%';prog.appendChild(bar);s.appendChild(prog);
 s.appendChild(el('p','thstep','Step '+n+' of '+N));
 const card=el('div','thstop');for(const r of st.refs)card.appendChild(await refBlock(r));card.appendChild(el('p','thnote',st.note));s.appendChild(card);
 const nav=el('div','thnav');
 const mk=(txt,to,dis,gold)=>{if(dis){const x=el('span','btn'+(gold?' gold':'')+' off',txt);x.setAttribute('aria-disabled','true');return x}const a=el('a','btn'+(gold?' gold':''),txt);a.href='#/battles/'+b.id+'/'+to;return a};
 add(nav,mk('Previous step',n-1,n===1),mk('Next step',n+1,n===N,true));s.appendChild(nav);
 const dots=el('div','thdots');b.steps.forEach((x,i)=>{const a=el('a','thdot'+(i+1===n?' on':''),String(i+1));a.href='#/battles/'+b.id+'/'+(i+1);a.setAttribute('aria-label','Step '+(i+1));dots.appendChild(a)});s.appendChild(dots);
 /* outcome */
 s.appendChild(el('h2','h2','Outcome'));const o=el('div','thstop');const ot=el('div','thtags');ot.appendChild(outcomeTag(b));o.appendChild(ot);o.appendChild(el('p','thnote',b.outcome.text));if(b.outcome.refs&&b.outcome.refs.length){const p=el('p','thmeta');p.appendChild(refLinks(b.outcome.refs));o.appendChild(p)}s.appendChild(o);
 if(b.disputed&&b.disputeNote)s.appendChild(subtle('Note: '+b.disputeNote));
 s.appendChild(el('p','dim tiny','Tap a reference to preview it, or open it in the Reader. '+trOf().toUpperCase()+'.'));
 C.view.replaceChildren(s)}
function battleItems(card,k){const ids=(BT&&BT.byRef[k])||[];const seen=new Set();for(const id of ids){if(seen.has(id))continue;seen.add(id);const b=battleOf(id);if(!b)continue;const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Battle'));
  const a=el('a','thsl',b.title);a.href='#/battles/'+b.id+'/1';d.appendChild(a);d.appendChild(el('p','thmeta',b.refs.map(labelR).join(', ')+'  ·  '+b.steps.length+' steps'));
  const tg=el('div','thtags');tg.appendChild(outcomeTag(b));if(b.disputed)tg.appendChild(tag('Disputed','disp'));d.appendChild(tg);card.appendChild(d)}}

/* ---------- Dug up ---------- */
const findOf=id=>DU.finds.find(f=>f.id===id);
const IMGNOTE={'black-obelisk':'Drawing, not a photograph.','lachish-reliefs':'Drawing, not a photograph.','merneptah-stele':'Partial view: the "Israel" lines of the stele.','nabonidus-cylinders':'A cylinder of Nabonidus; the source does not say whether it is one of the Ur cylinders that mention Belshazzar.','sargon-ii-inscriptions':'A nine-sided prism about the founding of Dur-Sharrukin, not a Samaria text.'};
const imgOn=f=>!!f.image&&IMG['dugup.image.'+f.id]!==false;
const seenFinds=()=>{const a=C.st.get('dugup.seen',[]);return new Set(Array.isArray(a)?a.filter(x=>typeof x==='string'):[])};
function emblem(){const d=el('div','dugemb');d.setAttribute('role','img');d.setAttribute('aria-label','No image');const m=el('div','dugembm');d.appendChild(m);return d}
function picture(f,big){if(!imgOn(f))return emblem();const w=el('figure','dugimg'+(big?' big':''));const im=el('img');im.src='art/dugup/'+f.id+'.webp';im.alt=f.name;im.loading=big?'eager':'lazy';w.appendChild(im);
 if(big){const cap=el('figcaption','dugcap');cap.textContent=f.image.author&&f.image.author!=='not stated'?f.image.author+' · '+f.image.license:'Wikimedia Commons · '+f.image.license;w.appendChild(cap);if(IMGNOTE[f.id])w.appendChild(el('figcaption','dugcap note',IMGNOTE[f.id]))}
 return w}
function dugList(){const s=page('#/');const seen=seenFinds();add(s,el('p','eyebrow','History'),el('h1','display sm','Dug Up'),el('p','dim',DU.finds.length+' archaeological finds linked to the Bible, in Bible order.'));
 const lg=el('div','duglog');const cnt=DU.finds.filter(f=>seen.has(f.id)).length;add(lg,el('b','','Discoveries log'),el('span','','Viewed '+cnt+' of '+DU.finds.length));
 const pb=el('div','thprog');const bi=el('i');bi.style.width=Math.round(cnt/DU.finds.length*100)+'%';pb.appendChild(bi);lg.appendChild(pb);
 if(cnt){const r=el('button','btn sm','Clear log');r.type='button';r.dataset.dugclear='1';lg.appendChild(r)}s.appendChild(lg);
 const L=el('div','duggrid');DU.finds.forEach((f,i)=>{const a=el('a','dugcard'+(seen.has(f.id)?' seen':''));a.href='#/dug-up/'+f.id;a.appendChild(picture(f,false));
  const t=el('div','dugt');add(t,el('span','dugnum',String(i+1)),el('b','',f.name),el('span','thmeta',f.period));const tg=el('span','thtags');if(seen.has(f.id))tg.appendChild(tag('Viewed','win'));if(f.disputed)tg.appendChild(tag('Disputed','disp'));t.appendChild(tg);a.appendChild(t);L.appendChild(a)});
 s.appendChild(L);C.view.replaceChildren(s)}
function dugFind(id){const f=findOf(id);if(!f)return dugList();const i=DU.finds.indexOf(f),N=DU.finds.length;
 const seen=seenFinds();if(!seen.has(f.id)){seen.add(f.id);C.st.set('dugup.seen',[...seen])}
 const s=page('#/dug-up');add(s,el('p','eyebrow','Dug Up  ·  Find '+(i+1)+' of '+N),el('h1','display sm',f.name));
 s.appendChild(picture(f,true));
 if(f.disputed){const tg=el('div','thtags');tg.appendChild(tag('Disputed','disp'));s.appendChild(tg)}
 s.appendChild(el('p','thsum',f.description));
 const dl=el('dl','dugdl');const row=(k,v)=>{dl.appendChild(el('dt','',k));dl.appendChild(el('dd','',v))};
 row('Period',f.period);row('Discovered',f.discovered);if(f.currentLocation)row('Now at',f.currentLocation);row('Shows',f.shows);s.appendChild(dl);
 s.appendChild(el('h2','h2','Linked verses')); {const lr=linksRow(f.people,f.places,f.unmatched);if(lr)s.appendChild(lr)}
 if(f.disputed&&f.disputeNote)s.appendChild(subtle('Note: '+f.disputeNote));
 const nav=el('div','thnav');
 const mk=(txt,to,dis,gold)=>{if(dis){const x=el('span','btn'+(gold?' gold':'')+' off',txt);x.setAttribute('aria-disabled','true');return x}const a=el('a','btn'+(gold?' gold':''),txt);a.href='#/dug-up/'+DU.finds[to].id;return a};
 add(nav,mk('Previous find',i-1,i===0),mk('Next find',i+1,i===N-1,true));s.appendChild(nav);
 C.view.replaceChildren(s);
 // linked verse text inline
 const heads=[...s.querySelectorAll('h2.h2')].find(h=>h.textContent==='Linked verses');
 (async()=>{let after=heads;for(const r of f.refs){const blk=await refBlock(r);after.after(blk);after=blk}})()}
function findItems(card,k){const ids=(DU&&DU.byRef[k])||[];const seen=new Set();for(const id of ids){if(seen.has(id))continue;seen.add(id);const f=findOf(id);if(!f)continue;const d=el('div','thsitem');d.appendChild(el('p','eyebrow','Dug Up'));
  const a=el('a','thsl',f.name);a.href='#/dug-up/'+f.id;d.appendChild(a);d.appendChild(el('p','thmeta',f.shows));
  if(f.disputed){const tg=el('div','thtags');tg.appendChild(tag('Disputed','disp'));d.appendChild(tg)}card.appendChild(d)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dugclear]');if(b){C.st.set('dugup.seen',[]);dugList()}});

export async function historyRoute(p){if(p[0]==='battles'){if(!BT)return false;if(p[1])await battlePage(p[1],p[2]);else battlesList();return true}
 if(p[0]==='dug-up'){if(!DU)return false;if(p[1])dugFind(p[1]);else dugList();return true}return false}
