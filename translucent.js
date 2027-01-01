/* App-wide translucent surfaces. The page itself remains the themed canvas. */
const KNOWN_LINKS='a.pfl,a.pn,a.plk,a.mpref,.p-cap .pn';
const CARD_LINKS='.btn,.mini,.chip,.fchip,.fichip,.fic,.cc,.mcard,.h2votd,.votd,.rel,.home,.pcard,.pcplace,.pcstill,.h2pod,.cog,.xclose,.hubs>a,.pcprof .pplc>a';
const SKIP='#cfbg,#htbg,svg,canvas,script,style,template,noscript';
const PLAIN='h1,h2,h3,h4,h5,h6,p,small,dt,dd,figcaption,.eyebrow,.h2caption,legend';
const CONTROLS='button,a[href],[role="button"],[role="tab"],[role="switch"],summary,select,input';
const OVERLAYS='#sheet,#modal,#vprev,.p-pop,#lwfeel,#thpop,#tsheet,#ach-modal,dialog,[role="dialog"],[aria-modal="true"]';
let timer=0,settledTimer=0,started=false,lastState='';
const cv=document.createElement('canvas');cv.width=cv.height=1;
const cx=cv.getContext('2d',{willReadFrequently:true});
const colors=new Map();

function colorValue(s){
 if(!s||s==='transparent')return [0,0,0,0];
 if(colors.has(s))return colors.get(s);
 let out;
 const m=/^rgba?\(([^)]+)\)$/.exec(s);
 const c=/^color\(srgb\s+([^)]+)\)$/.exec(s);
 if(m){
   const a=m[1].split(/[\s,\/]+/).filter(Boolean);
   out=[+a[0],+a[1],+a[2],a.length>3?(a[3].endsWith('%')?parseFloat(a[3])/100:+a[3]):1];
 }else if(c){
   const a=c[1].split(/[\s,\/]+/).filter(Boolean);
   out=[a[0]*255,a[1]*255,a[2]*255,a.length>3?(a[3].endsWith('%')?parseFloat(a[3])/100:+a[3]):1];
 }else{
   cx.clearRect(0,0,1,1);cx.fillStyle='transparent';cx.fillStyle=s;cx.fillRect(0,0,1,1);
   const d=cx.getImageData(0,0,1,1).data;out=[d[0],d[1],d[2],d[3]/255];
 }
 if(colors.size>2000)colors.clear();
 colors.set(s,out);return out;
}
function gradientColors(image){
 if(!image||image==='none'||!image.includes('gradient'))return [];
 return (image.replace(/url\([^)]*\)/g,'').match(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|\btransparent\b/g)||[]).map(colorValue);
}
function lum(c){
 const a=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
 return .2126*a[0]+.7152*a[1]+.0722*a[2];
}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function rgba(c,a){return 'rgba('+c.slice(0,3).map(v=>Math.round(v)).join(',')+','+(+a.toFixed(3))+')';}
function setAttr(e,n,v){if(e.getAttribute(n)!==v)e.setAttribute(n,v);}
function setVar(e,n,v){if(e.style.getPropertyValue(n)!==v)e.style.setProperty(n,v);}
const MARKS='[data-lw-surface],[data-lw-before],[data-lw-after],[data-lw-text],[data-lw-ink]';

function reset(e){
 for(const n of ['data-lw-surface','data-lw-before','data-lw-after','data-lw-text','data-lw-ink'])if(e.hasAttribute(n))e.removeAttribute(n);
 for(const n of ['--lw-surface','--lw-surface-image','--lw-before','--lw-after','--lw-shadow','--lw-ink'])if(e.style.getPropertyValue(n))e.style.removeProperty(n);
}
function surface(c){
 const color=colorValue(c.backgroundColor),gs=gradientColors(c.backgroundImage);
 const ga=gs.reduce((m,g)=>Math.max(m,g[3]),0);
 const combined=1-(1-color[3])*(1-ga);
 let base=color;
 if(ga>color[3]){
   const visible=gs.filter(g=>g[3]>0);
   if(visible.length)base=[0,1,2,3].map(i=>visible.reduce((n,g)=>n+g[i],0)/visible.length);
 }
 return {color,gs,combined,base};
}
function isInlineLink(a){
 if(a.matches(CARD_LINKS)||a.querySelector('img,picture,h1,h2,h3,h4,div,p,ul,ol'))return false;
 if(a.matches(KNOWN_LINKS))return true;
 if(a.textContent.trim()&&getComputedStyle(a).display==='inline')return true;
 if(a.parentElement?.closest('.pfl-timeline b')&&a.closest('.pfl-timeline b')===a.parentElement)return true;
 if(a.closest('.rbar,#bnav,nav,.hubs,.actions,.chips,.fchips,.rels,.pcrels,.chnav,.seg,.legend'))return false;
 const p=a.parentElement;if(!p)return false;
 const d=getComputedStyle(a).display;
 const href=a.getAttribute('href')||'';
 if(!/^#\/(read|person|place|map)\//.test(href)||!['inline','inline-block'].includes(d))return false;
 if(p.matches('cite'))return !!p.closest('blockquote,.v,.pcquote,.mpq');
 return !!p.closest('p,dd,blockquote,figcaption,li')&&[...p.childNodes].some(n=>n.nodeType===3&&/[\p{L}\p{N}([{“"']/u.test(n.textContent));
}
function replaceText(n,value){if(n&&n.nodeValue!==value)n.nodeValue=value;}

/* Normalize spacing across the text nodes of prose, including boundaries created by links. */
function normalizePunctuation(host){
 const blocks=new Set();
 host.querySelectorAll('a[data-lw-inline-link],a.pfl,a.pn,a.plk,a.mpref').forEach(a=>{
   const b=a.parentElement?.closest('p,dd,blockquote,figcaption,cite,li,h1,h2,h3,h4,.pfl-timeline,.vpt,.vq');
   if(b){
     if(b.matches('li')&&a.closest('.pfl-timeline')){
       blocks.add(a.closest('.pfl-timeline b,.pfl-timeline small')||b);
     }else blocks.add(b);
   }
 });
 for(const b of host.querySelectorAll('.profile p,.profile dd,.profile blockquote,.profile figcaption,.profile .pfl-timeline'))blocks.add(b);
 for(const block of blocks){
   const nodes=[];
   const w=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
   let n;
   while((n=w.nextNode())){
     if(n.parentElement&&!n.parentElement.closest('pre,code,textarea,script,style,svg,[contenteditable="true"],button'))nodes.push(n);
   }
   for(let i=0;i<nodes.length;i++){
     const t=nodes[i];
     let v=t.nodeValue;
     v=v.replace(/\([^)]*\)/g,m=>m.replace(/^\(\s+/,'(').replace(/\s+\)$/,')'));
     v=v.replace(/\(\s+$/,'(').replace(/^\s+\)/,')');
     v=v.replace(/([\p{L}\p{N})\]”’])[\t \u00a0]+([:;,)\]!?])/gu,'$1$2');
     replaceText(t,v);
   }
   // Join adjacent text segments only within the same block-level container.
   const owner=t=>{
     let e=t.parentElement;
     while(e&&e!==block){
       const d=getComputedStyle(e).display;
       if(!['inline','contents'].includes(d))return e;
       e=e.parentElement;
     }
     return block;
   };
   for(let i=0;i<nodes.length-1;i++){
     let left=nodes[i];
     if(!left.nodeValue)continue;
     // A right-hand segment beginning with closing punctuation.
     let j=i+1,right=nodes[j];
     while(right&&!right.nodeValue&&j<nodes.length-1)right=nodes[++j];
     if(!right)continue;
     const lv=left.nodeValue,rv=right.nodeValue;
     const close=/^\s*[;,.:!?)\]]/u.test(rv);
     const open=/[(\[]\s*$/u.test(lv);
     if(!close&&!open)continue;
     if(owner(left)!==owner(right))continue;
     const range=document.createRange();
     range.setStartAfter(left);range.setEndBefore(right);
     let blocked=false;
     try{
       const frag=range.cloneContents();
       blocked=!!frag.querySelector('br,img,div,p');
     }catch(e){}
     if(blocked)continue;
     if(close){
       replaceText(left,left.nodeValue.replace(/\s+$/,''));
       replaceText(right,right.nodeValue.replace(/^\s+/,''));
       for(let k=i+1;k<j;k++)replaceText(nodes[k],'');
     }
     if(open){
       replaceText(left,left.nodeValue.replace(/\s+$/,''));
       replaceText(right,right.nodeValue.replace(/^\s+/,''));
     }
   }
 }
}

function alphaOwn(c){return surface(c).combined;}

export function applyTranslucent(force=false){
 if(timer){clearTimeout(timer);timer=0;}
 if(!document.body)return;
 const root=document.documentElement,view=document.getElementById('view');
 const state=[root.dataset.appTheme,root.dataset.colorMode,root.dataset.tod,root.dataset.bgPic,root.dataset.surfaceLow].join('|');
 if(force||state!==lastState){
   document.querySelectorAll(MARKS).forEach(reset);
 }
 if(state!==lastState&&started){
   clearTimeout(settledTimer);
   settledTimer=setTimeout(()=>applyTranslucent(),700);
 }
 lastState=state;

 const roots=[view,...document.querySelectorAll('body > .foot')].filter(Boolean);
 for(const o of document.querySelectorAll(OVERLAYS)){
   if(o.hidden||o.getClientRects().length===0)continue;
   if(!roots.some(r=>r===o||r.contains(o)))roots.push(o);
 }
 for(const host of roots){
   for(const a of host.querySelectorAll('a[href]')){
     if(!a.hasAttribute('data-lw-inline-link')&&isInlineLink(a))a.setAttribute('data-lw-inline-link','');
   }
   normalizePunctuation(host);
 }

 const text=new Set(),ancestors=new Set();
 for(const host of roots){
   const w=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
   let n;
   while((n=w.nextNode())){
     if(!n.textContent.trim())continue;
     const e=n.parentElement;
     if(!e||text.has(e)||e.closest(SKIP)||e.closest('[hidden]'))continue;
     if(e.checkVisibility&&!e.checkVisibility())continue;
     text.add(e);
     for(let x=e;x&&x!==document.body&&x!==root;x=x.parentElement){
       if(ancestors.has(x))break;
       ancestors.add(x);
     }
   }
 }
 const light=root.dataset.colorMode==='light';
 const classic=root.dataset.appTheme==='classic';
 const rootStyle=getComputedStyle(root);
 const bgVar=rootStyle.getPropertyValue('--bg').trim();
 let page=bgVar?colorValue(bgVar):null;
 if(!page||page[3]<.5)page=light?[245,238,224,1]:[18,16,13,1];

 const depths=new Map();
 const depth=e=>{
   if(!e||e===document.body||e===root)return 0;
   if(depths.has(e))return depths.get(e);
   const d=depth(e.parentElement)+1;depths.set(e,d);return d;
 };
 const ordered=[...ancestors].sort((a,b)=>depth(a)-depth(b));
 const cumulative=new Map();

 for(const e of ordered){
   let c=getComputedStyle(e);
   const parent=e.parentElement;
   const before=parent&&cumulative.has(parent)?cumulative.get(parent):0;
   if(e.matches('.hh2 a.votd')){
     cumulative.set(e,1-(1-before)*(1-.28));continue;
   }
   const inline=e.matches('a')&&(e.hasAttribute('data-lw-inline-link')||e.matches(KNOWN_LINKS));
   let s=surface(c);
   const clipped=c.backgroundClip==='text'||c.webkitBackgroundClip==='text';
   // Anything nested must leave the combined background at or below the limit.
   const remaining=before<.34?Math.max(0,1-(1-.34)/(1-before)):0;
   if(!inline&&!clipped&&!e.matches('button.lw-profile-save')){
     if(s.combined>.35||(s.combined>.001&&1-(1-before)*(1-s.combined)>.351)){
       const isScrim=e.hasAttribute('data-theme-scrim')||e.hasAttribute('data-surface-text-scrim');
       const plain=e.matches(PLAIN)&&!e.matches(CONTROLS);
       const pageLevel=e===view||(parent===view&&e.matches('section,.hh,.hh2,.reader,.page,.dk2-page,.jy,.plans'));
       if(isScrim||plain||pageLevel||remaining<.04){
         if(e.hasAttribute('data-lw-surface')&&e.getAttribute('data-lw-surface')==='tint'&&!isScrim&&!plain&&remaining>=0){
           setVar(e,'--lw-surface','transparent');
         }else setAttr(e,'data-lw-surface','clear');
       }else{
         const a=Math.min(.28,remaining);
         let base=page;
         // Classic pages share one theme base; other themes provide --bg.
         if(classic)base=light?[244,236,220,1]:[20,18,15,1];
         setVar(e,'--lw-surface',rgba(base,a));
         setAttr(e,'data-lw-surface','tint');
         if(c.backgroundImage.includes('url('))setVar(e,'--lw-surface-image',c.backgroundImage);
       }
       c=getComputedStyle(e);s=surface(c);
     }
   }
   cumulative.set(e,1-(1-before)*(1-s.combined));

   for(const [ps,attr,variable] of [['::before','data-lw-before','--lw-before'],['::after','data-lw-after','--lw-after']]){
     if(e.hasAttribute(attr))continue;
     const p=getComputedStyle(e,ps);
     if(p.content==='none'||p.content==='normal'||p.display==='none')continue;
     // Leave small decorative marks, such as timeline dots.
     const width=parseFloat(p.width),height=parseFloat(p.height);
     if(width>0&&height>0&&width<=16&&height<=16)continue;
     const psf=surface(p);
     if(psf.combined>.001){
       const opacity=+p.opacity;
       if(psf.combined*opacity>.001&&1-(1-cumulative.get(e))*(1-psf.combined*opacity)>.35){
         setVar(e,variable,'transparent');setAttr(e,attr,'');
       }
     }
   }
 }

 for(const e of text){
   if(e.closest('.hh2 a.votd,.hh2 .h2brand,.lw-save-toggle'))continue;
   const c=getComputedStyle(e);
   let fg=colorValue(c.color);
   const fill=colorValue(c.webkitTextFillColor||c.color);
   if(fill[3]>0)fg=fill;
   if(!e.hasAttribute('data-lw-ink')&&e.closest('[data-lw-surface]')&&!e.closest('.player,.h2hero')){
     const lightBg=light;
     const candidate=lightBg?[30,25,19,1]:[255,247,228,1];
     const expected=lightBg?[244,236,220,1]:[20,18,15,1];
     if(contrast(fg,expected)<2.5){
       setVar(e,'--lw-ink',rgba(candidate,1));setAttr(e,'data-lw-ink','');fg=candidate;
     }
   }
   const shadow=lum(fg)>.3?'0 1px 2px rgba(0,0,0,.8),0 0 4px rgba(0,0,0,.55)':'0 0 2px rgba(255,250,238,.95),0 0 5px rgba(255,250,238,.85)';
   setVar(e,'--lw-shadow',shadow);
   setAttr(e,'data-lw-text','');
 }
}
export function scheduleTranslucent(){
 if(!timer)timer=setTimeout(()=>applyTranslucent(),80);
}
export function initTranslucent(){
 if(started)return;started=true;
 const link=document.createElement('link');link.id='lw-translucent-css';link.rel='stylesheet';link.href='translucent.css'+new URL(import.meta.url).search;
 link.addEventListener('load',()=>applyTranslucent(true),{once:true});
 document.head.appendChild(link);
 new MutationObserver(records=>{
   for(const r of records){
     const el=r.target.nodeType===1?r.target:r.target.parentElement;
     if(!el||el.closest('#cfbg,#htbg'))continue;
     if(el===document.documentElement){
       if(['data-app-theme','data-color-mode','data-tod','data-bg-pic','data-surface-low'].includes(r.attributeName)){scheduleTranslucent();return;}
       continue;
     }
     if(el.closest('#view,#sheet,#modal,#vprev,.p-pop,#lwfeel,#thpop,#tsheet,#ach-modal,dialog,[role="dialog"]')){
       if(r.type==='attributes'){
         const e=r.target;
         if(e.hasAttribute('data-lw-surface')&&['class','aria-pressed','data-theme-scrim','data-surface-text-scrim','data-theme-surface'].includes(r.attributeName)){
           // Recompute this surface if its state changed.
           e.removeAttribute('data-lw-surface');
           e.style.removeProperty('--lw-surface');
           e.style.removeProperty('--lw-surface-image');
         }
       }
       scheduleTranslucent();return;
     }
   }
 }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-pressed','data-theme-surface','data-theme-scrim','data-surface-text-scrim','data-app-theme','data-color-mode','data-tod','data-bg-pic','data-surface-low']});
 document.addEventListener('load',e=>{if(e.target&&e.target.tagName==='LINK'&&e.target.id!=='lw-translucent-css')applyTranslucent(true);},true);
 window.addEventListener('hashchange',scheduleTranslucent);
 // Theme changes can begin with a transparent intermediate background.
 // Recheck once transitions and animations have reached their final state.
 document.addEventListener('transitionend',e=>{
   if(/background|^all$/.test(e.propertyName||'')&&e.target instanceof Element&&!e.target.closest(SKIP))scheduleTranslucent();
 });
 document.addEventListener('transitioncancel',e=>{
   if(/background|^all$/.test(e.propertyName||'')&&e.target instanceof Element&&!e.target.closest(SKIP))scheduleTranslucent();
 });
 document.addEventListener('animationend',e=>{
   if(e.target instanceof Element&&e.target.closest('#view'))scheduleTranslucent();
 });

 window.lwTranslucent={apply:applyTranslucent};
 if(document.body)applyTranslucent(true);
}
