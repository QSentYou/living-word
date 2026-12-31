
/* Keep verse numbers, short words and punctuation with neighboring words. */
(function(){
 const WJ='\u2060', NB='\u00a0';
 function firstText(node){
  if(!node)return null;
  if(node.nodeType===3)return node.nodeValue.length?node:null;
  if(node.nodeType!==1)return null;
  return firstText(node.firstChild);
 }
 function lastText(node){
  if(!node)return null;
  if(node.nodeType===3)return node.nodeValue.length?node:null;
  if(node.nodeType!==1)return null;
  return lastText(node.lastChild);
 }
 function fix(p){
  p.querySelectorAll('sup').forEach(sup=>{
   let next=sup.nextSibling,t=firstText(next);
   if(t && t.nodeValue){
    if(/^\s/.test(t.nodeValue))t.nodeValue=t.nodeValue.replace(/^\s+/,NB);
    else if(!t.nodeValue.startsWith(WJ))t.nodeValue=WJ+t.nodeValue;
   }
  });
  const texts=[],w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
  while(w.nextNode())texts.push(w.currentNode);
  texts.forEach((t,i)=>{
   let s=t.nodeValue;
   s=s.replace(/(^|[\s\u2060])([IAOIao]|[A-Za-z]) (?=[\p{L}\p{N}"“‘(])/gu,function(m,pre,ch){return pre+ch+NB;});
   if(i>0){
    const prev=texts[i-1];
    if(/^[.,;:!?…)\]}”’]+/.test(s) && prev.nodeValue && !/[\s\u2060]$/.test(prev.nodeValue))s=WJ+s;
   }
   if(i<texts.length-1 && /[(\[“‘]$/.test(s)){
    const next=texts[i+1];
    if(next.nodeValue && !/^[\s\u2060]/.test(next.nodeValue))next.nodeValue=WJ+next.nodeValue;
   }
   if(s!==t.nodeValue)t.nodeValue=s;
  });
  // Wrap punctuation that is a separate element with no surrounding text.
  p.querySelectorAll('span,a').forEach(e=>{
   if(/^[.,;:!?…]+$/.test(e.textContent))e.classList.add('qc-nowrap');
  });
 }
 let timer=0;
 function run(){
  timer=0;
  document.querySelectorAll('#view .pass p').forEach(p=>{
   if(p.dataset.qcWrap===p.innerHTML)return;
   fix(p);
   p.dataset.qcWrap=p.innerHTML;
  });
 }
 function schedule(){if(!timer)timer=setTimeout(run,30);}
 function init(){
  const l=document.querySelector('link[href^="release-qc.css"]')||document.createElement('link');l.rel='stylesheet';
  const base=document.querySelector('link[rel="stylesheet"]');
  l.href='release-qc.css'+(base?new URL(base.href).search:'');
  document.head.appendChild(l);
  const view=document.getElementById('view');
  if(view)new MutationObserver(schedule).observe(view,{childList:true,subtree:true,characterData:true});
  run();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
