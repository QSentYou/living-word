/* Built-in Guide (0.1.39): one registry (data/guide.json) feeds the "?" sheet, the full Guide,
   the first-run tour and one-time hints. All text goes in with textContent. */
let C=null,G=null;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
export function initGuide(ctx){C=ctx;}
export async function loadGuide(){if(G)return G;try{G=await (await fetch('data/guide.json')).json()}catch(e){G={cards:[],tour:[],hints:{}}}return G}
const icon=k=>C.IC[k]||C.IC.book;
function cardFor(r){return G.cards.find(c=>c.routes.includes(r))||G.cards[0]}
function cardEl(c,full){const d=el('div','gcard');const h=el('div','ghead');const i=el('span','gic');i.innerHTML=icon(c.icon);h.appendChild(i);h.appendChild(el('h3','',c.title));d.appendChild(h);
 d.appendChild(el('p','gline',c.line));const ol=el('ol','gsteps');for(const s of c.steps)ol.appendChild(el('li','',s));d.appendChild(ol);
 const row=el('div','grow');const t=el('a','btn gtry','Try it');t.href=c.try;row.appendChild(t);
 if(!full){const f=el('a','btn ghost','Open the full Guide');f.href='#/guide';row.appendChild(f)}d.appendChild(row);return d}
export async function guideSheet(){await loadGuide();const r=(location.hash||'#/').replace(/^#\/?/,'').split('/')[0];
 C.openSheet('<div class="gsheet"></div>');const host=document.querySelector('.scard .gsheet');if(!host)return;host.appendChild(el('p','eyebrow','Guide'));host.appendChild(cardEl(cardFor(r),false))}
export async function guideRoute(){await loadGuide();const v=C.view;v.innerHTML='<section class="page guide"><a class="xclose" href="#/" aria-label="Close">'+C.I.x+'</a>'+C.top()+'</section>';const s=v.firstChild;
 s.appendChild(el('p','eyebrow','Help'));s.appendChild(el('h1','display sm','Guide'));s.appendChild(el('p','dim','Short help for each part of Living Word. Tap Try it to go there.'));
 const q=el('input','gsearch');q.type='search';q.placeholder='Search the Guide';q.setAttribute('aria-label','Search the Guide');s.appendChild(q);
 const tr=el('button','btn ghost gtour','Replay the tour');tr.type='button';tr.addEventListener('click',()=>startTour(true));s.appendChild(tr);
 const list=el('div','glist');s.appendChild(list);const none=el('p','dim','Nothing matches. Try another word.');
 const draw=()=>{if(!list.isConnected)return;const w=q.value.trim().toLowerCase();list.replaceChildren();let n=0;for(const c of G.cards){if(c.id==='guide')continue;const txt=(c.title+' '+c.line+' '+c.steps.join(' ')).toLowerCase();if(w&&!txt.includes(w))continue;list.appendChild(cardEl(c,true));n++}if(!n)list.appendChild(none)};
 q.addEventListener('input',draw);draw()}
/* tour: a small card in the corner; never covers the middle of the screen */
let tourEl=null,tourCleanup=null,tourStarting=false;
export async function startTour(force){
 if(!force&&(tourStarting||tourEl||C.st.get('tour.done',false)||C.st.get('tour.seen',false)))return;
 if(!force)tourStarting=true;
 try{await loadGuide();}finally{if(!force)tourStarting=false;}
 if(!force&&(tourEl||C.st.get('tour.done',false)||C.st.get('tour.seen',false)))return;
 if(!G.tour.length)return;
 let i=0;
 if(tourCleanup)tourCleanup();
 if(tourEl)tourEl.remove();
 tourEl=el('aside','tour');tourEl.setAttribute('aria-label','Tour');document.body.appendChild(tourEl);
 C.st.set('tour.seen',true);
 const panel=tourEl;
 const draw=()=>{if(tourEl!==panel||!panel.isConnected)return;C.st.set('tour.step',i);const s=G.tour[i];panel.replaceChildren();panel.appendChild(el('p','eyebrow','Tour '+(i+1)+' of '+G.tour.length));panel.appendChild(el('b','',s.title));panel.appendChild(el('p','',s.text));
  const row=el('div','grow');const show=el('a','btn','Show me');show.href=s.go;row.appendChild(show);
  const nx=el('button','btn ghost',i<G.tour.length-1?'Next':'Done');nx.type='button';nx.addEventListener('click',()=>{if(i<G.tour.length-1){i++;draw()}else end()});row.appendChild(nx);
  const sk=el('button','tskip','Skip tour');sk.type='button';sk.addEventListener('click',end);row.appendChild(sk);panel.appendChild(row)};
 const place=()=>{if(tourEl!==panel)return;
  const home=(location.hash||'#/')==='#/'||location.hash==='#';
  const tiles=home&&C.view?C.view.querySelector('.h2tiles'):null;
  if(tiles){
   panel.classList.add('tour-inline');
   const homeBox=tiles.closest('.h2e');
   if(shortLandscape.matches&&homeBox){
    const header=homeBox.querySelector(':scope > .h2hero');
    if(header){if(panel.nextElementSibling!==header)header.insertAdjacentElement('beforebegin',panel)}
    else if(homeBox.firstElementChild!==panel)homeBox.prepend(panel);
   }else if(panel.nextElementSibling!==tiles)tiles.insertAdjacentElement('beforebegin',panel);
  }else{
   panel.classList.remove('tour-inline');
   if(!panel.isConnected)document.body.appendChild(panel);
  }
 };
 const observer=new MutationObserver(place);
 shortLandscape.addEventListener('change',place);
 const cleanup=()=>{observer.disconnect();shortLandscape.removeEventListener('change',place);document.removeEventListener('pointerdown',outside,true);document.removeEventListener('click',outsideClick,true);document.removeEventListener('keydown',key,true);removeEventListener('hashchange',end);if(tourCleanup===cleanup)tourCleanup=null;};
 function end(){if(tourEl!==panel)return;C.st.set('tour.done',true);C.st.set('tour.step',0);cleanup();panel.remove();tourEl=null;}
 function outside(e){if(tourEl===panel&&!panel.contains(e.target))end();}
 function outsideClick(e){
   if(tourEl!==panel)return;
   if(e.target.closest&&e.target.closest('.tour a')){setTimeout(end,0);return;}
   if(!panel.contains(e.target))end();
 }
 function key(e){if(e.key==='Escape')end();}
 document.addEventListener('pointerdown',outside,true);
 document.addEventListener('click',outsideClick,true);
 document.addEventListener('keydown',key,true);
 addEventListener('hashchange',end);
 tourCleanup=cleanup;
 draw();place();
 if(C.view)observer.observe(C.view,{childList:true,subtree:true});
}
export function tourOpen(){return !!tourEl}
/* one-time hints in the Reader, shown in the page flow */
export async function readerHints(view){syncReaderTips();await loadGuide();const host=view.querySelector('.verses');if(!host)return;
 const show=(k)=>{const p=el('div','ghint');p.appendChild(el('span','',G.hints[k]));const b=el('button','tskip','Got it');b.type='button';b.addEventListener('click',()=>{C.st.set('hint.'+k,true);p.remove();syncReaderTips()});p.appendChild(b);host.parentNode.insertBefore(p,host);syncReaderTips()};
 if(!C.st.get('hint.verse',false))return show('verse');
 if(!C.st.get('hint.place',false)&&view.querySelector('.plk'))show('place')}

const shortLandscape=matchMedia('(orientation: landscape) and (max-height: 520px)');
function syncReaderTips(){
 document.querySelectorAll('#view .reader').forEach(reader=>{
  let box=reader.querySelector(':scope > .reader-tips');
  const tips=[...reader.querySelectorAll(':scope > .rtip,:scope > .ghint')];
  if(shortLandscape.matches){
   if(!tips.length&&!box)return;
   if(!box){
    box=el('details','reader-tips');
    box.appendChild(el('summary','','Tips'));
    const anchor=reader.querySelector(':scope > h1.chap')||tips[0];
    anchor.insertAdjacentElement('beforebegin',box);
   }
   tips.forEach(t=>box.appendChild(t));
   if(!box.querySelector('.rtip,.ghint'))box.remove();
  }else if(box){
   const verses=reader.querySelector(':scope > .verses');
   const chap=reader.querySelector(':scope > h1.chap');
   [...box.querySelectorAll('.rtip,.ghint')].forEach(t=>{
    if(t.matches('.rtip')&&chap)chap.insertAdjacentElement('beforebegin',t);
    else if(verses)verses.insertAdjacentElement('beforebegin',t);
    else box.insertAdjacentElement('beforebegin',t);
   });
   box.remove();
  }
 });
}
shortLandscape.addEventListener('change',syncReaderTips);
export {syncReaderTips};
