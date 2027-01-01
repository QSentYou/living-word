/* Shared placement rules for close, create, and save controls. */
const OVERLAY='#sheet .scard,#vprev .vpc,#modal .card,#lwfeel,.p-pop .ppc,#thpop .thpop-card,#tsheet .tcard,#ach-modal,[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog,.dk2-modal,#bugpanel .bugcard,#lt-bar,#toast,.tour,.tagcard .tcard,.rtip';
const CONTROL='button,a[href],summary,[role="button"],[role="tab"],[role="switch"],[role="menuitem"]';
const SKIP='script,style,template,noscript,textarea,pre,code,.reader .v,.ws-verse,.ws-section,.vpt,.vq,#cfbg';
const XCHAR=/[×✕✖✗✘❌✖]/;
let timer=0;

function visible(e){
 if(!e||!e.isConnected)return false;
 return !!e.getClientRects().length&&(!e.checkVisibility||e.checkVisibility({checkVisibilityCSS:true,visibilityProperty:true}));
}
function info(e){
 return ((e.getAttribute('aria-label')||'')+' '+(e.getAttribute('title')||'')+' '+String(e.getAttribute('class')||'')).trim();
}
function svgKind(svg){
 const ds=[...svg.querySelectorAll('path,line')].map(p=>p.tagName.toLowerCase()==='line'?
   ['x1','y1','x2','y2'].map(k=>p.getAttribute(k)).join(','):(p.getAttribute('d')||'')).join(' ');
 const s=ds.replace(/\s+/g,'');
 if(/M6,?6[lL]12,?12M18,?6L6,?18|M5\.5,?5\.5l13,?13M18\.5,?5\.5l-13,?13|M18,?6L6,?18M6,?6l12,?12|M6,?6L18,?18M18,?6L6,?18/i.test(s))return 'x';
 if(/(M12[, ]?5[vV]14|M12[, ]?4[vV]20|M12[, ]?6[vV]18|M12[, ]?5[vV]14).*M|M5[, ]?12[hH]14.*M12/i.test(s)){
   const c=svg.closest(CONTROL);
   if(c&&/add|new|create|plus|zoom in/i.test(info(c)+' '+c.textContent))return '+';
 }
 const c=svg.closest(CONTROL);
 if(c){
   const n=(c.getAttribute('aria-label')||c.getAttribute('title')||'').trim();
   // Other X icons used by close controls.
   if(/^(close|dismiss|clear|remove)\b/i.test(n)&&!c.textContent.trim()){
     const nums=s.match(/-?\d*\.?\d+/g);
     if(nums&&(s.match(/[Mm]/g)||[]).length===2&&!/[CcAaQq]/.test(s))return 'x';
   }
 }
 return '';
}
function owner(e){
 const o=e.closest(OVERLAY);
 if(o){
   // A page-level element marked as a dialog is still its own overlay.
   return o;
 }
 const p=e.closest('.player');
 if(p)return p;
 return document.getElementById('view')||document.body;
}
function set(e,n,v=''){if(e.getAttribute(n)!==v)e.setAttribute(n,v);}

function replaceClose(c,svg,textNode,label){
 const lower=label.toLowerCase();
 let text='Close';
 if(/remove|delete/.test(lower))text='Remove';
 else if(/clear/.test(lower))text='Clear';
 else if(/dismiss/.test(lower))text='Dismiss';
 else if(/hide/.test(lower))text='Hide';
 if(svg){
   const s=document.createElement('span');s.textContent=text;svg.replaceWith(s);
 }else if(textNode){
   const v=textNode.nodeValue;
   textNode.nodeValue=/^\s*[×✕✖✗✘❌xX]\s*$/.test(v)?text:v.replace(/[×✕✖✗✘❌]/g,'').trim();
 }
 if(c)set(c,'data-lw-text-action');
}

function placements(){
 timer=0;
 if(!document.body)return;
 const closeGroups=new Map();

 // Save controls: one ordered row at the bottom of each popup or verse sheet.
 const saved=new Set();
 for(const row of [...document.querySelectorAll('.lw-popup-actions')]){
   const card=row.closest('#vprev .vpc,#sheet .sbody,.p-pop .ppb,[role="dialog"],[aria-modal="true"]');
   if(!card)continue;
   const buttons=[...row.querySelectorAll(':scope > button')];
   const rank=b=>{
     const a=b.getAttribute('data-lw-action');
     if(a==='desk'||b.hasAttribute('data-desk-ref'))return 0;
     if(a==='bookmark'||b.hasAttribute('data-lw-bookmark')||b.hasAttribute('data-lw-entity-bookmark')||b.matches('[data-a="mark"]'))return 1;
     if(a==='note'||b.hasAttribute('data-lw-note')||b.hasAttribute('data-ps-note'))return 2;
     return 3;
   };
   const sorted=[...buttons].sort((a,b)=>rank(a)-rank(b));
   if(sorted.some((b,i)=>b!==buttons[i]))sorted.forEach(b=>row.appendChild(b));

   if(saved.has(card)){
     // Duplicate rows for the same popup are unnecessary.
     row.hidden=true;
     continue;
   }
   saved.add(card);
   // Keep an open note editor directly above the action row.
   const editor=card.querySelector('[data-lw-note-editor]');
   if(card.lastElementChild!==row){
     if(editor&&editor.parentElement===card){
       if(row.previousElementSibling!==editor)row.insertAdjacentElement('beforebegin',editor);
     }
     if(card.lastElementChild!==row)card.appendChild(row);
   }
 }

 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 const items=[];
 let n;
 while((n=w.nextNode())){
   if(n.nodeType===3){
     const e=n.parentElement;
     if(!e||e.closest(SKIP)||e.closest('svg'))continue;
     const t=n.nodeValue;
     if(/[+＋×✕✖✗✘❌]/.test(t)||/^\s*[xX]\s*$/.test(t))items.push(n);
   }else if(n.tagName&&n.tagName.toLowerCase()==='svg'){
     if(!n.parentElement?.closest('svg')&&svgKind(n))items.push(n);
   }
 }

 let created=[...document.querySelectorAll('[data-lw-create]')].find(e=>e.isConnected&&!e.closest('[hidden]'));
 if(created&&!created.closest('#view')){created.removeAttribute('data-lw-create');created=null;}

 for(const item of items){
   if(!item.isConnected)continue;
   const isSvg=item.nodeType===1;
   const e=isSvg?item:item.parentElement;
   const c=e.closest(CONTROL);
   const text=isSvg?'':item.nodeValue;
   const kind=isSvg?svgKind(item):'';
   const label=c?(c.getAttribute('aria-label')||c.getAttribute('title')||c.textContent||'').trim():'';

   const textualX=!isSvg&&(
      (XCHAR.test(text)&&!/\d\s*×\s*\d/.test(text))||
      (/^\s*[xX]\s*$/.test(text)&&c&&/close|dismiss|clear|remove/i.test(info(c)))
   );
   if(kind==='x'||textualX){
     // Preserve mathematical multiplication and ordinary prose.
     if(!c){
       if(/^\s*[×✕✖✗✘❌]\s*$/.test(text))item.nodeValue='';
       continue;
     }
     const remove=/^(remove|delete|clear|dismiss|hide)\b/i.test(label);
     const closes=!remove&&(/^(close|exit)\b/i.test(label)||/close|dismiss/i.test(label)||
       c.matches('.x,.xclose,[data-a="close"],[data-p="close"],[data-vpx]')||
       /close|[-_]x$|\bx\b/.test(String(c.className)));
     if(!closes){
       replaceClose(c,isSvg?item:null,isSvg?null:item,label||'Remove');
       continue;
     }
     if(!visible(c)&&c.closest('[hidden]'))continue;
     const o=owner(c);
     if(!closeGroups.has(o))closeGroups.set(o,[]);
     const list=closeGroups.get(o);
     if(!list.includes(c))list.push(c);
     continue;
   }

   if(kind==='+'||(!isSvg&&/[+＋]/.test(text))){
     if(!c)continue; // Preserve numbers, dimensions, and prose outside controls.
     if(c.hasAttribute('data-lw-create'))continue;
     const full=c.textContent.trim();
     const create=/^[+＋]?\s*(new|create)\b/i.test(full)||/^[+＋]$/.test(full)&&/^(new|create)\b/i.test(label);
     const view=document.getElementById('view');
     if(create&&!created&&view&&view.contains(c)&&!c.closest(OVERLAY)){
       const h=view.querySelector('h1');
       // Only a create action in the page header may keep the plus.
       const inHeader=!!c.closest('header,.dk2-head-row,.dkbar,.rbar,.page-head,.pagehead,.phead');
       if(h&&(inHeader||!!(h.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING))){
         set(c,'data-lw-create');
         created=c;
         if(!inHeader){
           const target=h.parentElement;
           if(target&&target!==c.parentElement)h.insertAdjacentElement('afterend',c);
           else if(h.nextElementSibling!==c)h.insertAdjacentElement('afterend',c);
         }
         continue;
       }
     }
     if(isSvg){
       const s=document.createElement('span');
       if(!c.textContent.trim())s.textContent=/zoom/i.test(label)?'Zoom in':'Add';
       item.replaceWith(s);
     }else{
       let v=text.replace(/^\s*[+＋]\s*/,'').replace(/\s*[+＋]\s*$/,'');
       v=v.replace(/[+＋]/g,'').trim()?v:(/zoom/i.test(label)?'Zoom in':/^(new|create)/i.test(label)?'New':'Add');
       v=v.replace(/[+＋]/g,'');
       if(c.textContent.trim()===text.trim()){
         v=v.trim();
         if(/^[a-z]/.test(v))v=v[0].toUpperCase()+v.slice(1);
       }
       if(v!==text)item.nodeValue=v;
     }
   }
 }

 for(const [o,list] of closeGroups){
   const shown=list.filter(c=>visible(c)||!c.closest('[hidden]'));
   // Prefer a close control that is currently visible.
   const keep=shown.find(visible)||shown[0];
   for(const c of list){
     if(c===keep)continue;
     if(visible(c)||!c.closest('[hidden]'))c.remove();
   }
   if(!keep)continue;
   set(keep,'data-lw-close');
   if(!visible(keep))continue;
   let box=o;
   if(o.id==='view')box=keep.closest('section.page,.page,.dk2-page,.player')||o;
   const r=keep.getBoundingClientRect(),b=box.getBoundingClientRect();
   const isFlexHeader=keep.parentElement&&getComputedStyle(keep.parentElement).display.includes('flex')&&keep===keep.parentElement.lastElementChild;
   const rightGap=Math.min(b.right,innerWidth)-r.right;
   const topGap=r.top-b.top;
   const fixed=getComputedStyle(keep).position==='fixed';
   const top=fixed?r.top:topGap;
   if(rightGap>32||rightGap< -4||top>100){
     if(isFlexHeader&&rightGap<=48)continue;
     if(fixed||o.id==='view')set(keep,'data-lw-close-position',fixed?'fixed':'fixed');
     else{
       set(keep,'data-lw-close-position','absolute');
       if(getComputedStyle(box).position==='static')set(box,'data-lw-relative');
       if(keep.parentElement!==box&&getComputedStyle(keep.parentElement).position!=='static'){
         // Moving preserves the element and its event listeners.
         box.insertAdjacentElement('afterbegin',keep);
       }
     }
   }
 }
}

export function schedulePlacement(){
 if(!timer)timer=setTimeout(placements,100);
}
export function initPlacement(){
 if(window.lwActionPlacement)return;
 window.lwActionPlacement={apply:placements};
 const link=document.createElement('link');link.rel='stylesheet';link.href='action-placement.css'+new URL(import.meta.url).search;
 document.head.appendChild(link);
 new MutationObserver(records=>{
   for(const r of records){
     const e=r.target.nodeType===1?r.target:r.target.parentElement;
     if(!e||e.closest('#cfbg'))continue;
     if(r.type==='attributes'&&r.target===document.documentElement)continue;
     schedulePlacement();return;
   }
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
 window.addEventListener('hashchange',()=>{
   document.querySelectorAll('[data-lw-create]').forEach(e=>e.removeAttribute('data-lw-create'));
   schedulePlacement();
 });
 placements();
}
