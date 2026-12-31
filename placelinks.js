/* Place links (0.1.39): exact place names become subtle links to the Map.
   Rules: never inside another link or tappable word; one target per word; links closer than 40 px
   to another tap target are dropped (in the Reader they move to the verse menu instead). */
/* names come from the people-places gazetteer: autoLink list only (doNotAutoLink stays plain text).
   Matching follows gazmatch.py: case-sensitive, en dash folds to -, Æ to Ae, whole tokens, longest first. */
let PL=null,RE=null,BYNAME=null,REF=null;const fold=t=>t.replace(/[-\u2010-\u2014]/g,'-').replace(/\u00c6/g,'Ae');
export async function loadPlaceLinks(){if(PL)return;let g={autoLink:[]};try{PL=(await (await fetch('data/places.json')).json()).places;g=await (await fetch('data/people-places/gazetteer.json')).json();
  const ad=await (await fetch('data/people-places/places-additions.json')).json();for(const a of ad.places||[])if(!PL.some(x=>x.id===a.id))PL.push({id:a.id,name:a.name})}catch(e){PL=PL||[]}
 BYNAME=new Map();for(const a of g.safeAutoLink||[])BYNAME.set(a.name,{id:a.placeId,xr:new Set(a.excludeRefs||[]),xb:new Set(a.excludeBooks||[])});for(const a of g.verseAllowlist||[]){if(a.verified===false||BYNAME.has(a.name)&&!BYNAME.get(a.name).only)continue;const e=BYNAME.get(a.name)||{id:a.placeId,xr:new Set(),xb:new Set(),only:new Map()};e.only.set(a.ref,a.placeId);BYNAME.set(a.name,e)}
 /* QF-73: major unambiguous Biblical places the gazetteer left in doNotAutoLink only as "not proven" (Strong's check). Person-name and multi-place guards stay: Dan, Shechem, Hebron, Moab, Edom, Zion, Antioch, Israel, Judah are not added; a name already linked as a person (.pn) is never re-linked. */
 const MAJOR={Jerusalem:'jerusalem',Egypt:'egypt',Canaan:'canaan',Chanaan:'canaan',Babylon:'babylon',Galilee:'galilee-region',Nazareth:'nazareth',Bethlehem:'bethlehem',Judea:'judea',Judaea:'judea',Samaria:'samaria',Jordan:'jordan',Damascus:'damascus',Jericho:'jericho',Sinai:'sinai',Horeb:'sinai',Rome:'rome',Corinth:'corinth',Ephesus:'ephesus',Athens:'athens',Caesarea:'caesarea',Nineveh:'nineveh',Sodom:'sodom',Gomorrah:'sodom',Philippi:'philippi',Tarsus:'tarsus',Thessalonica:'thessalonica',Bethel:'bethel',Beersheba:'beersheba','Mount of Olives':'mount-of-olives',Olivet:'mount-of-olives',Calvary:'golgotha','Dead Sea':'dead-sea',Euphrates:'euphrates',Sidon:'sidon',Tyre:'tyre',Cyprus:'cyprus',Macedonia:'macedonia',Assyria:'assyria',Syria:'syria'};
 for(const [n,id] of Object.entries(MAJOR))if(!BYNAME.has(n)&&PL.some(x=>x.id===id))BYNAME.set(n,{id,xr:new Set(),xb:new Set()});
 const names=[...BYNAME.keys()].sort((a,b)=>b.length-a.length);
 const pat=n=>n.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/[-\u2010-\u2014]/g,'[-\\u2010-\\u2014]').replace(/^Ae/,'(?:Ae|\u00c6)');
 RE=names.length?new RegExp('(?<![A-Za-z0-9\\-\u2010-\u2014])('+names.map(pat).join('|')+')(?![A-Za-z0-9\\-\u2010-\u2014])','g'):null}
export const placeName=id=>{const p=PL&&PL.find(x=>x.id===id);return p?p.name:id};
const hit=(word,ref)=>{const e=BYNAME.get(fold(word));if(!e)return null;if(e.only){return ref&&e.only.has(ref)?e.only.get(ref):null}if(ref){const bk=ref.split('.')[0];if(e.xb.has(bk)||e.xr.has(ref))return null}return e.id};
const SKIP='.tl2page,a,button,input,textarea,select,svg,.sw,.pn,.vn,.thmark,.plk,.xclose,.tools,.rbar,.eyebrow,h1,h2,h3,.thtag,.hchip,.chip,.wscene,label,[data-a],[data-tt],[contenteditable]';
const TAPS='a,button,.sw,[data-vn],.thmark';
function textNodes(root){const out=[];const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{if(!n.nodeValue||!RE)return NodeFilter.FILTER_REJECT;RE.lastIndex=0;if(!RE.test(n.nodeValue))return NodeFilter.FILTER_SKIP;return NodeFilter.FILTER_ACCEPT}});let n;while((n=w.nextNode()))out.push(n);return out}
function blockedIn(root,ws){const ids=[];root.querySelectorAll(ws?'.pn,a:not(.plk)':'.sw,.pn,a:not(.plk)').forEach(e=>{const t=e.textContent;RE.lastIndex=0;let m;while((m=RE.exec(t))){const id=hit(m[1],REF);if(id&&!ids.includes(id))ids.push(id)}});return ids}
function wrap(root){const made=[];for(const tn of textNodes(root)){const par=tn.parentElement;if(!par||par.closest(SKIP))continue;const s=tn.nodeValue;RE.lastIndex=0;let m,last=0;const frag=document.createDocumentFragment();
  while((m=RE.exec(s))){const pid=hit(m[1],REF);if(!pid)continue;if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));const a=document.createElement('a');a.className='plk';a.href='#/map/'+pid;a.textContent=m[1];a.setAttribute('aria-label',m[1]+' on the map');frag.appendChild(a);made.push(a);last=m.index+m[1].length}
  if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));par.replaceChild(frag,tn)}return made}
function centre(e){const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r]}
function tooClose(a,scope,ws,keepPn){const [x,y]=centre(a);for(const o of scope.querySelectorAll(TAPS)){if(o===a||o.contains(a)||a.contains(o))continue;if(ws&&o.matches('.sw')&&!o.matches('a,button'))continue;if(keepPn&&o.matches('.pn'))continue;/* QF-73: verse popups/sheets keep a place link on the line next to a person link (Fold inner) *//* Word Study: neighbouring word spans are not a reason to drop a place link */const r=o.getBoundingClientRect();if(!r.width)continue;
  const [ox,oy]=centre(o);if(Math.hypot(ox-x,oy-y)<40)return true}return false}
function unwrap(a){const t=document.createTextNode(a.textContent);const p=a.parentNode;a.replaceWith(t);p&&p.normalize()}
export function linkPlaces(root){if(!RE||!root)return;REF=null;const made=wrap(root);for(const a of made){if(a.isConnected&&tooClose(a,a.closest('p,li,dd,div')||root,false,true))unwrap(a)}}
/* Word Study wraps every word in its own .sw span, so a place name can be split across text nodes.
   Join the verse's text nodes (skipping links, person names and controls) and wrap matches with a Range. */
const RSKIP='.tl2page,a,button,input,textarea,select,svg,.pn,.vn,.thmark,.plk,.xclose,.tools,.rbar,.eyebrow,h1,h2,h3,.thtag,.hchip,.chip,.wscene,label,[data-a],[data-tt],[contenteditable]';
function wrapWS(root){const made=[];const segs=[];let str='';const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){const par=n.parentElement;if(!n.nodeValue||!par||par.closest(RSKIP)){if(str&&!str.endsWith('\u0000'))str+='\u0000';continue}segs.push({n,at:str.length});str+=n.nodeValue}
 if(!RE)return made;RE.lastIndex=0;let m;const hits=[];
 while((m=RE.exec(str))){const pid=hit(m[1],REF);if(pid)hits.push({a:m.index,b:m.index+m[1].length,pid,txt:m[1]})}
 const loc=(off,end)=>{for(let i=segs.length-1;i>=0;i--){const s=segs[i],len=s.n.nodeValue.length;if(off>s.at&&off<s.at+len)return [s.n,off-s.at];if(off===s.at&&!end)return [s.n,0];if(off===s.at+len&&end)return [s.n,len]}return null};
 for(const h of hits.reverse()){const S=loc(h.a,false),E=loc(h.b,true);if(!S||!E)continue;try{const r=document.createRange();r.setStart(S[0],S[1]);r.setEnd(E[0],E[1]);if(r.toString()!==h.txt)continue;const a=document.createElement('a');a.className='plk';a.href='#/map/'+h.pid;a.setAttribute('aria-label',h.txt+' on the map');a.appendChild(r.extractContents());r.insertNode(a);made.push(a)}catch(e){}}
 return made}
/* QF-76: scene captions. Places link with the caption's own verse ref (allowlist/exclusions apply); no 40 px drop, since a caption has no verse menu to move a dropped place into. Person links (.pn) are skipped, so a person always wins over a place. */
export function linkCaptionPlaces(root,ref){if(!RE||!root)return;REF=ref||null;try{wrap(root)}finally{REF=null}}
export function linkReader(view,b,c){const menu={};if(!RE)return menu;
 view.querySelectorAll('.v[data-v]').forEach(v=>{const t=v.querySelector('.t');if(!t)return;const key=b+'.'+c+'.'+v.dataset.v;REF=key;const ws=!!t.querySelector('.sw');const ids=blockedIn(t,ws);
  const made=ws?wrapWS(t):wrap(t);for(const a of made){if(tooClose(a,v,ws)){const id=a.getAttribute('href').slice(6);unwrap(a);if(!ids.includes(id))ids.push(id)}}
  if(ids.length)menu[key]=ids});
 return menu}
/* after the verse markers are placed: a place link too close to one moves into that verse's menu */
export function fixNearMarks(view,b,c,menu){view.querySelectorAll('.v[data-v]').forEach(v=>{const key=b+'.'+c+'.'+v.dataset.v;v.querySelectorAll('a.plk').forEach(a=>{if(tooClose(a,v,!!v.querySelector('.sw'))){const id=a.getAttribute('href').slice(6);unwrap(a);(menu[key]=menu[key]||[]);if(!menu[key].includes(id))menu[key].push(id)}})})}
