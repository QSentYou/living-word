/* Study Desk and bookmark controls belong only in pop-ups and detail sheets. */

let C,api;
const TOGGLES='button[data-desk-ref],button[data-lw-bookmark],button[data-dkadd],button[data-ps-xref],button[data-ps-desk],button[data-wl-desk],button[data-lw-entity-bookmark],button.lwsg-add,button.xrdk,[data-a="mark"],[data-lw-action="desk"],[data-lw-action="bookmark"]';
const HOSTS='.xrrow,.lt-xref,.fiv,.feelv,.nvv,.jy-v,.jy-dayref,.dk-cardhead,.sitem,.dk-toggle-row,.lw-toggle-card,.thref,.hrefl,.jy-refs,.phacts,.phrowline,.nvtoolbar';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entity=r=>/^(person|place|topic|word|map):/.test(String(r||''));
const stop=e=>{e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();};
let seq=0,previousFocus=null,scenePaused=false;

function refOf(t){
 const raw=t.getAttribute('data-desk-ref')||t.getAttribute('data-dkadd')||t.getAttribute('data-lw-bookmark')||t.getAttribute('data-ps-xref')||t.getAttribute('data-wl-desk')||'';
 if(t.hasAttribute('data-wl-desk')&&!t.hasAttribute('data-desk-ref'))return 'word:'+raw;
 if(raw.includes(';')&&!entity(raw))return raw;
 return api.normalize(raw)||raw;
}
function verseKey(ref){
 const first=String(ref||'').split(';')[0];
 const m=first.match(/^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/);
 return m?m[1]+'.'+m[2]+'.'+(m[3]||1):'';
}
function readHref(ref){
 const first=String(ref||'').split(';')[0];
 const p=first.split('.');
 if(entity(first)){
   const [kind,id]=[first.slice(0,first.indexOf(':')),first.slice(first.indexOf(':')+1)];
   if(kind==='person')return '#/person/'+id;
   if(kind==='place')return '#/place/'+id;
   if(kind==='map')return '#/map/'+id;
   return '';
 }
 return '#/read/'+p[0]+'/'+p[1]+(p[2]?'/'+first.split('.').slice(2).join('.'):'');
}
function linkRef(a){
 if(!a)return '';
 const range=a.getAttribute('data-desk-range');
 if(range)return api.normalize(range)||range;
 const h=a.getAttribute('href')||'';
 return /^#\/read\/[^/]+\/\d+\/\d+/.test(h)?api.normalize(h):'';
}
function dataOf(t){
 return {
  ref:refOf(t),
  label:t.getAttribute('data-desk-label')||t.getAttribute('data-ps-xlbl')||'',
  text:t.getAttribute('data-desk-text')||'',
  href:t.getAttribute('data-desk-href')||'',
  study:t.getAttribute('data-desk-study')||'',
  section:t.hasAttribute('data-desk-section')?t.getAttribute('data-desk-section'):null,
  scene:t.hasAttribute('data-scene-desk')
 };
}
function mark(host,data){
 if(!host||!data.ref)return;
 if(host._lwPopup&&host._lwPopup.ref!==data.ref&&host._lwPopup.kind!=='bookmark')return;
 if(host._lwPopup&&data.kind==='bookmark'&&host._lwPopup.kind!=='bookmark')return;
 host._lwPopup=data;
 if(host.getAttribute('data-lw-popup')!==data.ref)host.setAttribute('data-lw-popup',data.ref);
 if(!host.matches('a,button,[role=button],summary')&&!host.querySelector('a[href],button:not([data-desk-ref]):not([data-lw-bookmark]),[role=button]')){
   host.tabIndex=0;host.setAttribute('role','button');
 }
}
function sceneMenu(cite,data){
 let b=cite.querySelector(':scope > [data-lw-beat]');
 if(!b){
   b=document.createElement('button');b.type='button';b.className='lw-beat-more';
   b.setAttribute('data-lw-beat','');b.setAttribute('aria-label','More options for this scene beat');
   b.setAttribute('aria-haspopup','dialog');b.textContent='⋯';cite.appendChild(b);
 }
 b._lwPopup=data;b.setAttribute('data-lw-popup',data.ref);
}
const SHARE_SVG='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/></svg>';
function mergeVerseActions(scope,row){
 if(!scope||!row)return;
 const main=scope.querySelector('.psacts');
 const legacy=main||[...scope.querySelectorAll(':scope > .row')].find(r=>r.querySelector('[data-vshare]'));
 if(!legacy)return;
 const original=legacy.querySelector('[data-vshare]');
 if(original){
   const current=row.querySelector('[data-lw-share]');
   original.className='lw-share-toggle';
   original.setAttribute('data-lw-share','');
   original.setAttribute('aria-label','Share this verse');original.title='Share this verse';
   original.removeAttribute('style');original.removeAttribute('data-lw-surface');
   original.innerHTML='<span class="lw-save-icon" aria-hidden="true">'+SHARE_SVG+'</span>';
   if(current)current.replaceWith(original);else row.appendChild(original);
 }
 legacy.querySelectorAll('[data-a="copy"]').forEach(b=>b.remove());
 if(legacy!==main&&!legacy.querySelector('[data-a="copy"],[data-vshare]')&&!legacy.textContent.trim()){legacy.querySelectorAll('button').forEach(b=>b.remove());}
 if(!legacy.querySelector('button,a[href]'))legacy.remove();
}
function actionRow(data,scope){
 const row=document.createElement('div');row.className='lw-popup-actions';row.setAttribute('role','group');row.setAttribute('aria-label','Actions');
 const ref=data.ref;
 const desk=document.createElement('button');desk.type='button';desk.className='dk-toggle';
 desk.setAttribute('data-desk-ref',ref);
 if(data.study)desk.setAttribute('data-desk-study',data.study);
 if(data.section!=null)desk.setAttribute('data-desk-section',data.section);
 if(entity(ref)){
   if(data.label)desk.setAttribute('data-desk-label',data.label);
   if(data.text)desk.setAttribute('data-desk-text',data.text);
   if(data.href)desk.setAttribute('data-desk-href',data.href);
 }
 if(data.scene)desk.setAttribute('data-scene-desk','');
 row.appendChild(desk);
 const key=verseKey(ref);
 let bm;
 if(entity(ref)){
   bm=document.createElement('button');bm.type='button';bm.setAttribute('data-lw-entity-bookmark',ref);
 }else bm=api.create('bookmark',key);
 row.appendChild(bm);
 if(!scope||!scope.querySelector('#note,.psnote textarea,textarea[data-note],textarea[data-lw-note-field],[data-lw-note-editor]')){
   row.appendChild(api.create('note',entity(ref)?ref:key));
 }
 if(key&&!entity(ref)){
   const share=document.createElement('button');share.type='button';
   share.className='lw-share-toggle';share.setAttribute('data-vshare',ref);share.setAttribute('data-lw-share','');
   share.setAttribute('aria-label','Share this verse');share.title='Share this verse';
   share.innerHTML='<span class="lw-save-icon" aria-hidden="true">'+SHARE_SVG+'</span>';
   row.appendChild(share);
 }
 row._lwData=data;
 return row;
}
function inlineNote(scope){
 return !!scope.querySelector('#note,.psnote textarea,textarea[data-note],textarea[data-lw-note-field],[data-lw-note-editor]');
}
function decorateExisting(scope,mode){
 const existing=[...scope.querySelectorAll(TOGGLES)];
 let row=scope.querySelector('.lw-popup-actions');
 if(row){
   if(inlineNote(scope))row.querySelectorAll('[data-lw-note]').forEach(n=>n.remove());
   if(scope.matches('#sheet .sbody')||scope.closest('#sheet'))mergeVerseActions(scope,row);
   return;
 }
 let data=null,anchor=null,primary=[];
 if(mode==='person'){
   const id=scope.dataset.lwPerson;
   if(id)data={ref:'person:'+id,label:scope.querySelector('h3')?.textContent.trim()||id,href:'#/person/'+id};
   anchor=scope.querySelector('h3')||scope.firstElementChild;
   const description=scope.querySelector('p');
   if(description)anchor=description;
 }else{
   const preview=scope.querySelector('[data-lw-sheet-ref]');
   if(preview){
     data={ref:preview.getAttribute('data-lw-sheet-ref'),label:preview.getAttribute('data-lw-sheet-label')||''};
     anchor=scope.querySelector('.vpt,.vq')||preview;
   }else{
     const sh=document.getElementById('sheet');
     const main=scope.querySelector('.psacts');
     const mainDesk=main?.querySelector('[data-desk-ref]');
     const standaloneMark=scope.querySelector('[data-a="mark"]');
     if(mainDesk)data=dataOf(mainDesk);
     else if(standaloneMark&&sh.dataset.key)data={ref:sh.dataset.key};
     else{
       // Single-item detail sheets, such as a word study or place card.
       const candidates=existing.filter(t=>!t.closest('.xrrow,.lt-xref,.fiv,.nvv,.jy-v,.sitem,.dk-cardhead,.lw-toggle-card,.dk-toggle-row'));
       const ids=[...new Set(candidates.map(refOf).filter(Boolean))];
       if(ids.length===1&&entity(ids[0]))data=dataOf(candidates[0]);
     }
     if(data){
       primary=existing.filter(t=>!t.closest('.xrrow,.lt-xref')&&(main?.contains(t)||t===standaloneMark||refOf(t)===data.ref));
       anchor=main||standaloneMark?.parentElement||primary[0];
     }
   }
 }
 if(!data?.ref)return;
 row=actionRow(data,scope);
 if(scope.matches('#sheet .sbody')||scope.closest('#sheet')){
   const main=scope.querySelector('.psacts');
   if(main){
     main.insertAdjacentElement('afterbegin',row);
     const originals=[...main.querySelectorAll('[data-desk-ref],[data-lw-bookmark],[data-a="mark"],[data-ps-note],[data-lw-note]')].filter(t=>!row.contains(t));
     // Preserve original handlers for the reader sheet's own actions.
     const originalDesk=originals.find(t=>t.hasAttribute('data-desk-ref'));
     const originalMark=originals.find(t=>t.hasAttribute('data-lw-bookmark')||t.matches('[data-a="mark"]'));
     if(originalDesk){
       originalDesk.classList.remove('psact','psdt');
       row.querySelector('[data-desk-ref]').replaceWith(originalDesk);
     }
     if(originalMark){
       if(!originalMark.hasAttribute('data-lw-bookmark'))originalMark.setAttribute('data-lw-bookmark',verseKey(data.ref));
       originalMark.classList.remove('psact','psdt');
       row.querySelector('[data-lw-bookmark]').replaceWith(originalMark);
     }
     originals.filter(t=>!row.contains(t)).forEach(t=>t.remove());
   }else if(anchor){
     anchor.insertAdjacentElement('afterend',row);
     primary.forEach(t=>{if(!row.contains(t))t.remove();});
   }
 }else if(mode==='person')scope.appendChild(row);
 else if(anchor)anchor.insertAdjacentElement('afterend',row);
 else scope.appendChild(row);
 if(scope.matches('#sheet .sbody')||scope.closest('#sheet'))mergeVerseActions(scope,row);
}
function allowedProfileSave(t){return false;}
function decorateProfileSaves(){
 document.querySelectorAll('#view .profile').forEach(profile=>{
   const hosts=[...profile.querySelectorAll('.pcquote,.mpq,.timeline > li')];
   for(const host of hosts){
     if(host.hasAttribute('data-lw-profile-host'))continue;
     let ref='';
     const links=[...host.querySelectorAll('a[href^="#/read/"]')];
     if(host.matches('.pcquote,.mpq')){
       const a=host.querySelector('cite a[href^="#/read/"]')||host.querySelector('a.mpref[href^="#/read/"]');
       if(a)ref=linkRef(a);
     }else{
       const direct=host.querySelector(':scope > a[href^="#/read/"]');
       const a=direct||host.querySelector('.pfl-timeline small a[href^="#/read/"]')||host.querySelector('.pfl-timeline > a[href^="#/read/"]')||links[links.length-1];
       if(a)ref=linkRef(a);
     }
     if(!ref)continue;
     host.setAttribute('data-lw-profile-host',ref);
     mark(host,{ref});
   }
 });
}
export function popupRefresh(){
 if(C)decorateProfileSaves();
 if(!C)return;
 const sheet=document.getElementById('sheet');
 if(sheet&&!sheet.hidden){
   const body=sheet.querySelector('.sbody');
   if(body)decorateExisting(body,'sheet');
 }
 document.querySelectorAll('.p-pop .ppb').forEach(b=>{if(b.dataset.lwPerson)decorateExisting(b,'person');});

 const legacy=[...document.querySelectorAll('button,[role="button"]')].filter(t=>{
   if(t.matches(TOGGLES)||t.matches('[data-lw-popup]'))return false;
   const label=(t.getAttribute('aria-label')||t.getAttribute('title')||'').trim();
   return /^(add\b.*\bto (the )?study desk|remove\b.*\bfrom (the )?study desk|bookmark\b|remove bookmark\b)/i.test(label)||!!t.querySelector('.lw-desk-letter,.lw-bookmark-shape');
 });
 for(const t of [...new Set([...document.querySelectorAll(TOGGLES),...legacy])]){
   if(!t.isConnected)continue;
   if(allowedProfileSave(t))continue;
   if(t.closest('.lw-popup-actions'))continue;
   if(t.closest('#vprev')&&t.closest('.lw-popup-actions'))continue;
   const data=dataOf(t);
   if(t.hasAttribute('data-lw-bookmark'))data.kind='bookmark';

   const cite=t.closest('.player .p-cap cite');
   if(cite){sceneMenu(cite,data);t.remove();continue;}

   if(t.hasAttribute('data-desk-profile')){
     const profile=t.closest('.profile');
     const hero=profile&&profile.querySelector('.phero');
     const targets=hero?[...hero.querySelectorAll('h1,img.portrait,img')]:[];
     if(!targets.length&&hero)targets.push(hero);
     targets.forEach(x=>mark(x,data));
     t.remove();continue;
   }
   if(!t.classList.contains('nvall')&&!t.hasAttribute('data-shareddesk')){
     let host=t.closest(HOSTS);
     if(!host){
       const prev=t.previousElementSibling;
       if(prev&&prev.matches('a[href],button.nvref'))host=prev;
       else host=t.parentElement;
     }
     // A prayer card's action area may not contain the verse itself.
     if(host&&host.matches('.phacts')){
       const card=host.closest('.phcard');
       if(card){
         const content=card.querySelector('blockquote,.phtext,p')||host;
         mark(content,data);
       }else mark(host,data);
     }else if(host&&host.matches('section,main,body,.page,.sbody,.scard,#view')){
       // Do not turn an entire page into a trigger. Mark a nearby reference instead.
       const prev=t.previousElementSibling;
       if(prev&&!prev.matches('script,style'))mark(prev,data);
     }else mark(host,data);
   }
   t.remove();
 }

 document.querySelectorAll('[data-lw-entity-bookmark]').forEach(b=>{
   const on=!!C.st.get('entityMarks',{})[b.getAttribute('data-lw-entity-bookmark')];
   api.render(b,'bookmark',on,on?'Remove bookmark':'Bookmark');
 });
 // Entity notes use their own attribute state; keep the pencil visible state in sync.
 document.querySelectorAll('.lw-popup-actions [data-lw-note]').forEach(b=>{
   const ref=b.getAttribute('data-lw-note');
   if(entity(ref)){
     const on=!!C.st.get('entityNotes',{})[ref];
     api.render(b,'note',on,'Note');
   }
 });
 document.querySelectorAll('#vprev a,#sheet a,[role="dialog"] a').forEach(a=>{
   if(/^\s*open in (the )?reader\s*$/i.test(a.textContent||'')){
     if(!a.classList.contains('lw-reader-link'))a.classList.add('lw-reader-link');
   }
 });
}

const peopleData=new Map();
function loadPeopleData(path){
 if(!peopleData.has(path)){
   peopleData.set(path,fetch(path+new URL(import.meta.url).search).then(r=>{
     if(!r.ok)throw new Error('Could not load '+path);
     return r.json();
   }).catch(e=>{peopleData.delete(path);throw e;}));
 }
 return peopleData.get(path);
}

async function content(data){
 const ref=data.ref;
 if(entity(ref)){
   const i=ref.indexOf(':'),kind=ref.slice(0,i);
   let id=ref.slice(i+1);try{id=decodeURIComponent(id)}catch(e){}
   let label=data.label||id,text=data.text||'',image='';
   if(kind==='person'){
     let p=(C.PEOPLE?C.PEOPLE():[]).find(x=>String(x.id)===id)||{};
     try{
       const index=await loadPeopleData('data/people/index.json');
       if(index.some(x=>String(x.id)===id)){
         p={...p,...await loadPeopleData('data/people/'+encodeURIComponent(id)+'.json')};
       }else{
         const catalog=await loadPeopleData('data/people/catalog.json');
         const entry=catalog.find(x=>String(x.id)===id);
         if(entry){
           p={...entry,...p};
           const name=entry.name||id;
           const letter=/^[A-Z]$/.test(name[0].toUpperCase())?name[0].toUpperCase():'A';
           const more=await loadPeopleData('data/people/more/'+letter+'.json');
           if(more[id])p={...p,...more[id]};
         }
       }
     }catch(e){}
     label=p.name||label;text=p.summary||p.description||p.title||text;image=typeof p.portrait==='string'?p.portrait:(typeof p.art==='string'?p.art:'');
   }else if(kind==='place'&&C.plName){label=data.label||C.plName(id);}
   return {label,text:text?[{text}]:[],image,link:data.href||readHref(ref)};
 }
 throw new Error('Only people and places use detail cards.');
}
export async function openQuick(data){
 if(!data||!data.ref)return;
 if(!entity(data.ref)){++seq;return window.lwOpenVerse(data.ref);}
 if(!window.lwQuickHost)return;
 const token=++seq;
 let c;
 try{c=await content(data);}catch(e){C.toast('Could not load this passage.');return;}
 if(token!==seq)return;
 const existing=document.getElementById('vprev');
 if(!existing||existing.hidden)previousFocus=document.activeElement;
 const vp=window.lwQuickHost();
 vp._lwNested=!!(history.state&&history.state.lwQuick);
 vp.setAttribute('aria-modal','true');vp.setAttribute('aria-label',c.label);
 vp.innerHTML='<div class="vpc lw-quick"><button type="button" class="x" data-vpx aria-label="Close">'+C.I.x+'</button>'
   +(c.image?'<img class="lw-quick-portrait" src="'+esc(c.image)+'" alt="">':'')
   +'<h2 class="lw-quick-title">'+esc(c.label)+'</h2><div class="lw-quick-text">'
   +c.text.map(v=>'<p>'+(v.label?'<b>'+esc(v.label)+'</b> ':'')+(v.n?'<sup>'+esc(v.n)+'</sup> ':'')+esc(v.text)+'</p>').join('')
   +'</div><div class="lw-quick-slot"></div><div class="lw-note-slot"></div></div>';
 const card=vp.querySelector('.lw-quick');
 card.querySelector('.lw-quick-slot').replaceWith(actionRow(data,card));
 if(c.link){
   const a=document.createElement('a');a.href=c.link;a.setAttribute('data-vpgo','');
   a.className='lw-reader-link';
   a.textContent=entity(data.ref)?(data.ref.startsWith('person:')?'Full profile':'Open details'):'Open in Reader';
   card.querySelector('.lw-popup-actions').insertAdjacentElement('beforebegin',a);
 }
 api.refresh();
 card.querySelector('[data-vpx]').focus({preventScroll:true});
}
function closeCurrent(){
 const vp=document.getElementById('vprev');
 if(vp&&!vp.hidden&&window.lwQuickClose)window.lwQuickClose();
}
function resumeScene(){
 if(scenePaused){
   scenePaused=false;
   const p=window.__lwPlayer;
   if(p&&!p.dead&&document.body.classList.contains('playing')&&location.hash.startsWith('#/scene/'))p.play();
 }
 if(previousFocus&&previousFocus.isConnected)try{previousFocus.focus({preventScroll:true});}catch(e){}
 previousFocus=null;
}
function activateHost(e,host){
 const data=host._lwPopup||{ref:host.getAttribute('data-lw-popup')};
 if(data.scene){
   const p=window.__lwPlayer;
   if(p&&p.playing){p.pause();scenePaused=true;}
 }
 stop(e);openQuick(data);
}
function click(e){
 if(!(e.target instanceof Element)||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(e.target.closest('#dk2-list a.dk2-ref[href^="#/read/"], [data-lt-xref], [data-lt-concord]'))return;
 const t=e.target;
 const vp=document.getElementById('vprev');

 const entityMark=t.closest('[data-lw-entity-bookmark]');
 if(entityMark){
   stop(e);
   const ref=entityMark.getAttribute('data-lw-entity-bookmark'),marks=C.st.get('entityMarks',{})||{};
   const on=!marks[ref];if(on)marks[ref]=Date.now();else delete marks[ref];
   C.st.set('entityMarks',marks);C.toast(on?'Bookmarked':'Bookmark removed');api.refresh();return;
 }
 const words=t.closest('[data-lw-hlwords]');
 if(words){
   stop(e);
   const key=words.getAttribute('data-lw-hlwords');
   let found=null;
   try {
     const raw=localStorage.getItem('lw_study_desk');
     const d=raw?JSON.parse(raw):null;
     for (const s of (d&&d.studies)||[]) {
       const it=(s.items||[]).find(x => String(x.ref||'')===key || String(x.ref||'').split('-')[0]===key);
       if (it) { found=s; break; }
     }
   } catch (e) {}
   if (found) {
     sessionStorage.setItem('lw.hlWords', key);
     const sh=document.getElementById('sheet'); if (sh) sh.hidden=true;
     location.hash='#/desk/study/'+encodeURIComponent(found.id);
   } else if (C.toast) C.toast('Add this verse to a study to highlight its words');
   return;
 }
 const hlb=t.closest('[data-lw-hl]');
 if(hlb){
   stop(e);
   const key=hlb.getAttribute('data-lw-hl');
   const all=C.st.get('hl',{})||{};
   if(all[key]) delete all[key]; else all[key]='gold';
   C.st.set('hl',all);
   hlb.classList.toggle('on', !!all[key]);
   hlb.setAttribute('aria-pressed', String(!!all[key]));
   if (C.toast) C.toast(all[key]?'Highlighted':'Highlight cleared');
   api.refresh();
   return;
 }
 const note=t.closest('.lw-popup-actions [data-lw-note]');
 if(note){
   stop(e);
   const ref=note.getAttribute('data-lw-note');
   const row=note.closest('.lw-popup-actions');
   const card=row.closest('.vpc,.sbody,.ppb')||row.parentElement;
   let editor=card.querySelector('[data-lw-note-editor]');
   if(!editor){
     editor=document.createElement('div');editor.className='lw-note-editor';editor.setAttribute('data-lw-note-editor','');
     editor.innerHTML='<textarea rows="3" aria-label="New note" placeholder="Add a personal note…"></textarea><button type="button" class="btn sm" data-lw-save-note>Save note</button>';
     (card.querySelector('.lw-note-slot')||row).insertAdjacentElement('afterend',editor);
     editor.querySelector('[data-lw-save-note]').addEventListener('click',ev=>{
       stop(ev);
       const field=editor.querySelector('textarea'),value=field.value.trim();
       if(!value){C.toast('Write something first');field.focus();return;}
       const store=entity(ref)?'entityNotes':'notes';
       const notes=C.st.get(store,{})||{};
       const list=Array.isArray(notes[ref])?notes[ref]:(notes[ref]?[notes[ref]]:[]);
       list.push(value);notes[ref]=list;C.st.set(store,notes);
       if(!entity(ref))window.lw?.ach?.emit('note:saved',{ref});
       editor.remove();note.hidden=false;C.toast('Note saved');api.refresh();note.focus({preventScroll:true});
     });
   }
   note.hidden=true;
   editor.querySelector('textarea').focus({preventScroll:true});
   return;
 }
 if(t.closest('[data-lw-save-note]'))return;
 const profileSave=t.closest('button.lw-profile-save');
 if(profileSave&&allowedProfileSave(profileSave))return;
 if(vp&&!vp.hidden&&vp.contains(t)){
   const go=t.closest('a[data-vpgo]');
   if(go&&vp._lwNested){
     stop(e);const href=go.getAttribute('href');
     vp.hidden=true;vp._lwNested=false;
     // Unwind the nested preview and its parent sheet before navigating.
     const sh=document.getElementById('sheet');
     window.lwPanelNavNested?window.lwPanelNavNested(href):window.lwPanelNav(href);
   }
   return;
 }

 // Prevent a stray main-page control from performing a save action.
 const toggle=t.closest(TOGGLES);
 if(toggle){
   if(allowedProfileSave(toggle))return;
   if(toggle.closest('.lw-popup-actions'))return;
   const data=dataOf(toggle);stop(e);openQuick(data);return;
 }

 if(t.closest('.rbar,.chnav,.tools,.ftpage .ftorigin,#toast'))return;
 if(t.closest('.hcont')&&!t.closest('a.votd'))return;
 const nv=t.closest('.nvv');
 if(nv&&!t.closest('.nvshare,[data-share]')){
   const b=nv.querySelector('.nvref');
   const data=nv._lwPopup||(b&&{ref:b.dataset.b+'.'+b.dataset.c+'.'+b.dataset.v});
   if(data){stop(e);openQuick(data);return;}
 }

 const a=t.closest('a[href]');
 const host=t.closest('[data-lw-popup]');
 if(host&&host.hasAttribute('data-lw-beat')){activateHost(e,host);return;}

 if(a){
   if(a.classList.contains('home')||a.hasAttribute('data-verse-reader')||a.hasAttribute('data-vsb')||a.hasAttribute('data-tgo')||a.classList.contains('bsgo')||a.classList.contains('lw-reader-link')||a.hasAttribute('data-vpgo'))return;
   const href=a.getAttribute('href')||'';
   if(a.matches('.h2pod,.sp2-tpod')&&href.startsWith('#/person/')){
     stop(e);openQuick({ref:'person:'+href.slice(9).split('/')[0],label:a.querySelector('b')?.textContent.trim()||'',href});return;
   }
   const ref=linkRef(a);
   if(ref){
     if(a.matches('a.votd'))window.lw?.ach?.emit('votd:opened',{ref:a.dataset.votd||ref});
     let data={ref};
     if(host&&host._lwPopup){
       const saved=host._lwPopup;
       if(saved.ref===ref||verseKey(saved.ref)===verseKey(ref)&&!saved.ref.includes(';'))data=saved;
     }
     // Already reading this chapter: retain the reader's existing direct navigation.
     if(a.closest('.reader .v')&&location.hash.startsWith('#/read/')&&!host)return;
     stop(e);openQuick(data);return;
   }
   if(host&&host._lwPopup){
     const h=host._lwPopup;
     if(h.href===href||readHref(h.ref)===href){activateHost(e,host);return;}
     // Preserve navigation to other people, places, prayers, and pages.
   }
   // A link inside a profile portrait is unusual; otherwise leave it alone.
   if(!href.startsWith('#/read/'))return;
 }

 if(host){
   const other=t.closest('button,a,[role="button"],input,textarea,select,summary');
   if(other&&other!==host&&host.contains(other)){
     if(other.matches('.feelpick')){
       if(t.closest('.feelck'))return; // Keep the selection circle for sharing images.
     }else if(!other.matches('.nvref,.thrl'))return;
   }
   if(window.getSelection&&String(window.getSelection()).trim())return;
   activateHost(e,host);
 }
}

export function initPopupActions(ctx,callbacks){
 C=ctx;api=callbacks;
 window.addEventListener('click',click,true);
 window.addEventListener('keydown',e=>{
   const vp=document.getElementById('vprev');
   if(e.key==='Escape'&&vp&&!vp.hidden&&vp.querySelector('.lw-quick')){stop(e);closeCurrent();return;}
   if((e.key==='Enter'||e.key===' ')&&e.target instanceof Element&&e.target.matches('[data-lw-popup][role="button"]')){
     activateHost(e,e.target);
   }
 },true);
 const vpObserver=new MutationObserver(()=>{
   const vp=document.getElementById('vprev');
   if(scenePaused&&(!vp||vp.hidden))resumeScene();
 });
 vpObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
 // Remove newly inserted list controls before the next paint.
 const cleanupObserver=new MutationObserver(()=>{
   if(document.querySelector(':not(.lw-popup-actions) > '+TOGGLES.split(',').join(', :not(.lw-popup-actions) > ')))popupRefresh();
 });
 cleanupObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-desk-ref','data-lw-bookmark','data-dkadd']});
 window.addEventListener('hashchange',()=>{seq++;if(window.__lwPlayer&&!location.hash.startsWith('#/scene/'))scenePaused=false;});
 window.lwPopupActions={open:openQuick};
}
