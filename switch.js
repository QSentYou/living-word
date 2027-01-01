/* Shared on/off switch. The track is 36×20; the surrounding button is at least 40×40. */
function track(){
 const t=document.createElement('span');
 t.className='lw-switch-track';
 t.setAttribute('aria-hidden','true');
 const k=document.createElement('span');
 k.className='lw-switch-knob';
 t.appendChild(k);
 return t;
}
export function createSwitch(on=false,id=''){
 const b=document.createElement('button');
 b.type='button';b.className='lw-switch';
 b.setAttribute('role','switch');
 b.setAttribute('aria-checked',String(!!on));
 if(id)b.id=id;
 b.appendChild(track());
 return b;
}
function normalize(b){
 if(!(b instanceof HTMLElement))return;
 if(!b.classList.contains('lw-switch'))b.classList.add('lw-switch');
 const existing=b.querySelector(':scope > .lw-switch-track');
 const t=existing||track();
 let changed=!existing;
 for(const child of [...b.childNodes]){
  if(child===t)continue;
  if(child.nodeType===3&&!child.textContent.trim())continue;
  if(child.nodeType===1&&child.matches('.thswk,.hmode-dot,.rtsw,.thbgsw')){
   child.remove();changed=true;continue;
  }
  if(b.matches('.rtrow')&&child.nodeType===1&&child.matches('small')){
   if(!child.hidden)child.hidden=true;
   continue;
  }
  if(child.nodeType===3&&/^(On|Off)$/.test(child.textContent.trim())){
   child.remove();changed=true;continue;
  }
  if(child.nodeType!==1){
   const label=document.createElement('span');
   label.className='lw-switch-label';
   child.replaceWith(label);label.appendChild(child);
  }
 }
 if(!existing)b.appendChild(t);
 for(const extra of b.querySelectorAll(':scope > .lw-switch-track')){
  if(extra!==t)extra.remove();
 }
 if(!b.hasAttribute('aria-label')&&!b.hasAttribute('aria-labelledby')){
  const row=b.parentElement;
  let title=null;
  if(row&&row.matches('.setrow,.ach-rw-actions')){
   const container=row.matches('.ach-rw-actions')?row.parentElement:row;
   title=container&&container.querySelector('b');
  }
  if(title)b.setAttribute('aria-label',title.textContent.trim());
 }
 return changed;
}
function scan(root){
 if(!(root instanceof Element)&&root!==document)return;
 if(root instanceof Element&&root.matches('[role="switch"]'))normalize(root);
 root.querySelectorAll('[role="switch"]').forEach(normalize);
}
function start(){
 scan(document);
 new MutationObserver(records=>{
  const found=new Set();
  for(const r of records){
   const base=r.target instanceof Element?r.target:r.target.parentElement;
   const owner=base&&base.closest('[role="switch"]');
   if(owner)found.add(owner);
   for(const n of r.addedNodes){
    if(n instanceof Element){
     if(n.matches('[role="switch"]'))found.add(n);
     n.querySelectorAll('[role="switch"]').forEach(e=>found.add(e));
    }
   }
  }
  found.forEach(e=>{if(e.isConnected)normalize(e)});
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['role']});
}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
