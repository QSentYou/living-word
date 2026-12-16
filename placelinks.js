/* Place links (0.1.39): exact place names become subtle links to the Map.
   Rules: never inside another link or tappable word; one target per word; links closer than 40 px
   to another tap target are dropped (in the Reader they move to the verse menu instead). */
/* names come from the people-places gazetteer: autoLink list only (doNotAutoLink stays plain text).
   Matching follows gazmatch.py: case-sensitive, en dash folds to -, Æ to Ae, whole tokens, longest first. */
let PL=null,RE=null,BYNAME=null,REF=null;const fold=t=>t.replace(/\u2013/g,'-').replace(/\u00c6/g,'Ae');
export async function loadPlaceLinks(){if(PL)return;let g={autoLink:[]};try{PL=(await (await fetch('data/places.json')).json()).places;g=await (await fetch('data/people-places/gazetteer.json')).json();
  const ad=await (await fetch('data/people-places/places-additions.json')).json();for(const a of ad.places||[])if(!PL.some(x=>x.id===a.id))PL.push({id:a.id,name:a.name})}catch(e){PL=PL||[]}
 BYNAME=new Map();for(const a of g.safeAutoLink||[])BYNAME.set(a.name,{id:a.placeId,xr:new Set(a.excludeRefs||[]),xb:new Set(a.excludeBooks||[])});for(const a of g.verseAllowlist||[]){if(a.verified===false||BYNAME.has(a.name)&&!BYNAME.get(a.name).only)continue;const e=BYNAME.get(a.name)||{id:a.placeId,xr:new Set(),xb:new Set(),only:new Map()};e.only.set(a.ref,a.placeId);BYNAME.set(a.name,e)}
 const names=[...BYNAME.keys()].sort((a,b)=>b.length-a.length);
 const pat=n=>n.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/-/g,'[-\u2013]').replace(/^Ae/,'(?:Ae|\u00c6)');
 RE=names.length?new RegExp('(?<![A-Za-z0-9\\-\u2013])('+names.map(pat).join('|')+')(?![A-Za-z0-9\\-\u2013])','g'):null}
export const placeName=id=>{const p=PL&&PL.find(x=>x.id===id);return p?p.name:id};
const hit=(word,ref)=>{const e=BYNAME.get(fold(word));if(!e)return null;if(e.only){return ref&&e.only.has(ref)?e.only.get(ref):null}if(ref){const bk=ref.split('.')[0];if(e.xb.has(bk)||e.xr.has(ref))return null}return e.id};
const SKIP='a,button,input,textarea,select,svg,.sw,.pn,.vn,.thmark,.plk,.xclose,.tools,.rbar,.eyebrow,h1,h2,h3,.thtag,.hchip,.chip,.wscene,label,[data-a],[data-tt],[contenteditable]';
const TAPS='a,button,.sw,[data-vn],.thmark';
function textNodes(root){const out=[];const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{if(!n.nodeValue||!RE)return NodeFilter.FILTER_REJECT;RE.lastIndex=0;if(!RE.test(n.nodeValue))return NodeFilter.FILTER_SKIP;return NodeFilter.FILTER_ACCEPT}});let n;while((n=w.nextNode()))out.push(n);return out}
function blockedIn(root){const ids=[];root.querySelectorAll('.sw,.pn,a:not(.plk)').forEach(e=>{const t=e.textContent;RE.lastIndex=0;let m;while((m=RE.exec(t))){const id=hit(m[1],REF);if(id&&!ids.includes(id))ids.push(id)}});return ids}
function wrap(root){const made=[];for(const tn of textNodes(root)){const par=tn.parentElement;if(!par||par.closest(SKIP))continue;const s=tn.nodeValue;RE.lastIndex=0;let m,last=0;const frag=document.createDocumentFragment();
  while((m=RE.exec(s))){const pid=hit(m[1],REF);if(!pid)continue;if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));const a=document.createElement('a');a.className='plk';a.href='#/map/'+pid;a.textContent=m[1];a.setAttribute('aria-label',m[1]+' on the map');frag.appendChild(a);made.push(a);last=m.index+m[1].length}
  if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));par.replaceChild(frag,tn)}return made}
function centre(e){const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r]}
function tooClose(a,scope){const [x,y]=centre(a);for(const o of scope.querySelectorAll(TAPS)){if(o===a||o.contains(a)||a.contains(o))continue;const r=o.getBoundingClientRect();if(!r.width)continue;
  const [ox,oy]=centre(o);if(Math.hypot(ox-x,oy-y)<40)return true}return false}
function unwrap(a){const t=document.createTextNode(a.textContent);const p=a.parentNode;a.replaceWith(t);p&&p.normalize()}
export function linkPlaces(root){if(!RE||!root)return;REF=null;const made=wrap(root);for(const a of made){if(a.isConnected&&tooClose(a,a.closest('p,li,dd,div')||root))unwrap(a)}}
export function linkReader(view,b,c){const menu={};if(!RE)return menu;
 view.querySelectorAll('.v[data-v]').forEach(v=>{const t=v.querySelector('.t');if(!t)return;const key=b+'.'+c+'.'+v.dataset.v;REF=key;const ids=blockedIn(t);
  const made=wrap(t);for(const a of made){if(tooClose(a,v)){const id=a.getAttribute('href').slice(6);unwrap(a);if(!ids.includes(id))ids.push(id)}}
  if(ids.length)menu[key]=ids});
 return menu}
/* after the verse markers are placed: a place link too close to one moves into that verse's menu */
export function fixNearMarks(view,b,c,menu){view.querySelectorAll('.v[data-v]').forEach(v=>{const key=b+'.'+c+'.'+v.dataset.v;v.querySelectorAll('a.plk').forEach(a=>{if(tooClose(a,v)){const id=a.getAttribute('href').slice(6);unwrap(a);(menu[key]=menu[key]||[]);if(!menu[key].includes(id))menu[key].push(id)}})})}
