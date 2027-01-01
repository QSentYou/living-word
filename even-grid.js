/* Fred's even-grid rule: every row of a button or tile grid fills its width. */
(() => {
 const TAP='a[href], button, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], summary, input[type="checkbox"], input[type="radio"], select, [onclick]';
 const SKIP=/\baz\b|az-|letters|chapters|chgrid|cgr|bgrid|verses|vgrid|sres|search|result|history|saved|calendar|kbd|keys/;
 const changed=new Map();
 let timer=0;
 function set(e,prop,value){
  if(!changed.has(e))changed.set(e,new Map());
  const saved=changed.get(e);
  if(!saved.has(prop))saved.set(prop,[e.style.getPropertyValue(prop),e.style.getPropertyPriority(prop),e.hasAttribute('style')]);
  e.style.setProperty(prop,value,'important');
 }
 function reset(){
  for(const [e,props] of changed){
   for(const [prop,[value,priority]] of props){
    if(value)e.style.setProperty(prop,value,priority);else e.style.removeProperty(prop);
   }
   if(!e.getAttribute('style'))e.removeAttribute('style');
  }
  changed.clear();
 }
 function visible(e){
  if(e.hidden||e.closest('[hidden]'))return false;
  const c=getComputedStyle(e);
  if(c.display==='none'||c.visibility==='hidden'||c.clip==='rect(0px, 0px, 0px, 0px)'||c.clipPath==='inset(50%)')return false;
  const d=e.closest('details:not([open])');
  if(d&&!e.closest('summary'))return false;
  const r=e.getBoundingClientRect();
  return r.width>=2&&r.height>=2;
 }
 function layout(g){
  const kids=[...g.children].filter(c=>visible(c)&&getComputedStyle(c).position!=='absolute'&&getComputedStyle(c).position!=='fixed');
  const gw=g.getBoundingClientRect().width,rows=[];
  let full=false;
  for(const k of kids){
   const r=k.getBoundingClientRect();
   if(r.width>gw*.85){full=true;continue;}
   let row=rows.find(x=>Math.abs(x.top-r.top)<=10);
   if(!row){row={top:r.top,items:[]};rows.push(row);}
   row.items.push(k);
  }
  rows.sort((a,b)=>a.top-b.top);
  return {kids,rows,full,cols:Math.max(0,...rows.map(r=>r.items.length))};
 }
 function balance(){
  timer=0;
  reset();
  const candidates=[...document.body.querySelectorAll('*')].filter(g=>g.children.length>=3&&g.children.length<=100&&!(g instanceof SVGElement));
  const grids=[];
  for(const g of candidates){
   if(g.closest('[hidden]')||g.matches('.feel-export-grid,.sp2-fams'))continue;
   const c=getComputedStyle(g);
   const grid=c.display==='grid'||c.display==='inline-grid';
   const flex=(c.display==='flex'||c.display==='inline-flex')&&c.flexWrap==='wrap'&&!c.flexDirection.startsWith('column');
   if(!grid&&!flex)continue;
   if(grid&&String(c.gridAutoFlow).startsWith('column'))continue;
   if(SKIP.test((g.className||'').toString().toLowerCase()))continue;
   grids.push(g);
  }
  for(const g of grids){
   if(!visible(g))continue;
   const l=layout(g);
   if(l.kids.length<3||l.kids.length>80||l.full||l.rows.length<2||l.cols<2)continue;
   if(l.kids.filter(k=>k.matches(TAP)||k.querySelector(TAP)).length<l.kids.length*.8)continue;
   if(!l.rows.slice(0,-1).every(r=>r.items.length===l.cols))continue;
   const last=l.rows[l.rows.length-1].items;
   if(last.length>=l.cols)continue;
   const c=getComputedStyle(g);
   const grid=c.display.includes('grid');
   if(g.matches('.rk-chips')&&l.kids.length===4){
    set(g,'display','grid');
    set(g,'grid-template-columns','repeat(2,minmax(0,1fr))');
    continue;
   }
   if(grid){
    const tracks=(c.gridTemplateColumns.match(/\[[^\]]*\]|\S+/g)||[]).filter(t=>!t.startsWith('['));
    const cols=tracks.length||l.cols;
    if(cols<=last.length)continue;
    let column=1;
    const base=Math.floor(cols/last.length),extra=cols%last.length;
    last.forEach((k,i)=>{
     const span=base+(i<extra?1:0);
     set(k,'grid-column',column+' / '+(i===last.length-1?'-1':String(column+span)));
     set(k,'justify-self','stretch');
     column+=span;
    });
   }else{
    for(const k of last){
     set(k,'flex-grow','1');
     set(k,'max-width','none');
     if(last.length===1){set(k,'flex-basis','100%');set(k,'box-sizing','border-box');}
    }
   }
  }
 }
 function schedule(){if(!timer)timer=setTimeout(balance,100);}
 function start(){
  new MutationObserver(records=>{
   if(records.some(r=>r.type==='childList'||(r.type==='attributes'&&r.target instanceof Element&&!r.target.closest('#cfbg'))))schedule();
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class']});
  addEventListener('resize',schedule);
  document.addEventListener('toggle',schedule,true);
  document.addEventListener('transitionend',schedule,true);
  if(window.ResizeObserver){let width=-1;new ResizeObserver(entries=>{const w=entries[0].contentRect.width;if(w!==width){width=w;schedule();}}).observe(document.getElementById('view')||document.body);}
  addEventListener('hashchange',schedule);
  document.addEventListener('load',schedule,true);
  document.addEventListener('click',schedule);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
  balance();
 }
 if(document.body)start();else addEventListener('DOMContentLoaded',start,{once:true});
})();
