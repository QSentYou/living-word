
import {qrSvg} from './qr.js?v=0.1.35-ef4a90f4';
let C=null;
export const teachOn=()=>C.st.get('teach',false)===true;
const outs=()=>C.st.get('outlines',[]);
const saveOuts=o=>C.st.set('outlines',o);
const E=s=>C.esc(s);
const XC=back=>'<a class="xclose" href="'+back+'" aria-label="Close">'+C.I.x+'</a>';
const trOf=()=>C.trans==='bsb'?'bsb':'kjv';

/* ---- references: "Gen.3.15", "Gen.1.1-3", "Gen.1.1-Gen.2.3" ---- */
function parseR(r){const p=String(r).split('-');const a=p[0].split('.');const o={b:a[0],c:+a[1],v:+a[2]||1,c2:+a[1],v2:+a[2]||1};if(p[1]){const q=p[1].split('.');if(q.length===1)o.v2=+q[0];else if(q.length===2){o.c2=+q[0];o.v2=+q[1]}else{o.c2=+q[1];o.v2=+q[2]}}return o}
function labelR(r){const p=parseR(r);let s=C.refLabel(p.b,p.c,p.v);if(p.c2!==p.c)s+=' – '+p.c2+':'+p.v2;else if(p.v2!==p.v)s+='–'+p.v2;return s}
async function textR(r,tr){const p=parseR(r);const out=[];try{const bk=await C.loadBook(tr,p.b);let c=p.c,v=p.v,n=0;while(n<60){const t=bk.ch[c-1]&&bk.ch[c-1][v-1];if(t)out.push({c,v,t});n++;if(c===p.c2&&v>=p.v2)break;if(c>p.c2)break;v++;if(!bk.ch[c-1]||v>bk.ch[c-1].length){c++;v=1;if(c>bk.ch.length)break}}}catch(e){}return out}
const booksSorted=()=>C.META.books.slice().sort((a,b)=>b.name.length-a.name.length);
function normRef(s){s=String(s||'').trim();if(!s)return null;if(/^[1-3]?[A-Za-z]+\.\d+/.test(s)&&C.bm(s.split('.')[0]))return s.replace(/\s+/g,'');
 const low=s.toLowerCase().replace(/\s+/g,' ');for(const b of booksSorted()){const names=[b.name.toLowerCase(),b.id.toLowerCase(),(b.bsbName||'').toLowerCase(),b.name.toLowerCase().replace(/s$/,'')].filter(Boolean).sort((x,y)=>y.length-x.length);for(const n of names){if(low.startsWith(n)){const rest=low.slice(n.length).trim();const m=/^(\d+)(?:\s*:\s*(\d+))?(?:\s*[-–]\s*(?:(\d+)\s*:\s*)?(\d+))?$/.exec(rest);if(!m)return null;let r=b.id+'.'+m[1]+'.'+(m[2]||1);if(m[4])r+='-'+(m[3]?m[3]+'.':'')+m[4];return r}}}return null}

/* ---- outline encoding for follow-along links ---- */
const b64u=bytes=>{let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);return Uint8Array.from(bin,c=>c.charCodeAt(0))};
async function pipe(bytes,stream){const s=new Blob([bytes]).stream().pipeThrough(stream);return new Uint8Array(await new Response(s).arrayBuffer())}
async function encodeOutline(o){const raw=new TextEncoder().encode(JSON.stringify({t:o.t,p:o.p.map(x=>[x.h,x.r])}));
 if(window.CompressionStream){try{return 'z'+b64u(await pipe(raw,new CompressionStream('deflate-raw')))}catch(e){}}
 return 'j'+b64u(raw)}
async function decodeOutline(s){const body=unb64u(s.slice(1));const raw=s[0]==='z'?await pipe(body,new DecompressionStream('deflate-raw')):body;const d=JSON.parse(new TextDecoder().decode(raw));return {t:String(d.t||'Outline'),p:(d.p||[]).map(x=>({h:String(x[0]||''),r:(x[1]||[]).map(String)}))}}
const PUBLIC_BASE='https://qsentyou.github.io/living-word/';
const baseUrl=()=>{try{const l=location;if(!/^https?:$/.test(l.protocol))return PUBLIC_BASE;const h=l.hostname.toLowerCase();if(!h||h==='localhost'||h.endsWith('.localhost')||h==='[::1]'||h==='::1'||/^127\./.test(h)||/^0\.0\.0\.0$/.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||/^169\.254\./.test(h)||h==='appassets.androidplatform.net'||h.endsWith('.local'))return PUBLIC_BASE;return l.origin+l.pathname.replace(/[^\/]*$/,'')}catch(e){return PUBLIC_BASE}};
const followUrl=async o=>baseUrl()+'#/follow/'+await encodeOutline(o);

/* ---- inline verse preview (on for everyone) ---- */
let vp=null;
async function preview(href){const m=/^#\/read\/([^\/]+)\/(\d+)(?:\/(\d+))?/.exec(href);if(!m)return;const b=m[1],c=+m[2],v=+(m[3]||1);const tr=trOf();let t='';try{t=(await C.loadBook(tr,b)).ch[c-1][v-1]||''}catch(e){}
 if(!vp){vp=document.createElement('div');vp.id='vprev';vp.setAttribute('role','dialog');document.body.appendChild(vp)}
 vp.innerHTML='<div class="vpc"><button class="x" data-vpx aria-label="Close">'+C.I.x+'</button><p class="eyebrow">'+E(C.refLabel(b,c,v))+' · '+tr.toUpperCase()+'</p><p class="vpt">'+E(t)+'</p><div class="row"><a class="btn gold" href="#/read/'+b+'/'+c+'/'+v+'" data-vpgo>Open in Reader</a></div></div>';
 vp.hidden=false;C.pushPanel()}
function closePrev(){if(vp&&!vp.hidden){vp.hidden=true;C.dropPanel()}}
function hookPreview(){document.addEventListener('click',e=>{
  if(e.target.closest('[data-vpx]')){closePrev();return}
  if(e.target.closest('[data-vpgo]')){if(vp)vp.hidden=true;return}
  if(vp&&!vp.hidden&&e.target===vp){closePrev();return}
  const a=e.target.closest('a[href^="#/read/"]');if(!a)return;
  if(a.closest('.rbar,.chnav,.tools,.hcont')||a.classList.contains('home')||a.hasAttribute('data-vsb')||a.closest('#vprev'))return;
  const m=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(a.getAttribute('href'));if(!m||!C.bm(m[1]))return;
  if(document.body.classList.contains('playing'))return;
  e.preventDefault();e.stopPropagation();preview(a.getAttribute('href'))},true)}

/* ---- settings ---- */
function settings(){const on=teachOn();C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="eyebrow">Settings</p><h1 class="display sm">Settings</h1>'
 +'<div class="setrow"><div><b>Teaching tools</b><p class="dim">Split view, Study Builder, Present and follow-along QR codes. Off by default. Saved on this device.</p></div><button class="rltog'+(on?' on':'')+'" data-tt="toggle" aria-pressed="'+on+'" aria-label="Teaching tools"><i></i>'+(on?'On':'Off')+'</button></div>'
 +(on?'<div class="row ttlinks"><a class="btn gold" href="#/split">Split view</a><a class="btn gold" href="#/outlines">Study Builder</a></div>':'')
 +'<p class="dim tiny">Verse previews: tap any verse reference to see its text.</p></section>'}

/* ---- split view ---- */
function pickSide(k,b,c){const B=C.bm(b)||C.bm('Gen');return '<div class="sppick"><select data-sp="b" data-k="'+k+'" aria-label="Book">'+C.META.books.map(x=>'<option value="'+x.id+'"'+(x.id===B.id?' selected':'')+'>'+E(x.name)+'</option>').join('')+'</select><select data-sp="c" data-k="'+k+'" aria-label="Chapter">'+Array.from({length:B.chapters},(_,i)=>'<option'+(i+1===c?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select></div>'}
async function pane(k,b,c){const tr=trOf();b=C.bm(b)?b:'Gen';const B=C.bm(b);c=Math.min(Math.max(+c||1,1),B.chapters);const bk=await C.loadBook(tr,b);
 return '<div class="spane">'+pickSide(k,b,c)+'<h2 class="h2">'+E(B.name)+' '+c+'</h2>'+bk.ch[c-1].map((t,i)=>'<p class="spv"><a class="svn" href="#/read/'+b+'/'+c+'/'+(i+1)+'">'+(i+1)+'</a> '+E(t)+'</p>').join('')+'</div>'}
async function split(p){if(!teachOn())return off();const a=[p[1]||'Gen',+p[2]||1],b=[p[3]||'John',+p[4]||1];
 C.view.innerHTML='<section class="page pset splitp">'+XC('#/settings')+C.top()+'<p class="eyebrow">Teaching tools</p><h1 class="display sm">Split view</h1><div class="split">'+await pane('a',a[0],a[1])+await pane('b',b[0],b[1])+'</div></section>';
 C.view.querySelectorAll('[data-sp]').forEach(s=>s.onchange=()=>{const g=k=>{const bb=C.view.querySelector('[data-sp=b][data-k='+k+']').value;const cs=C.view.querySelector('[data-sp=c][data-k='+k+']');return [bb,s.dataset.k===k&&s.dataset.sp==='b'?1:+cs.value]};const A=g('a'),Bs=g('b');const h='#/split/'+A[0]+'/'+A[1]+'/'+Bs[0]+'/'+Bs[1];if(location.hash===h){split(h.slice(2).split('/'))}else location.hash=h})}

/* ---- study builder ---- */
function off(){C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="eyebrow">Teaching tools</p><h1 class="display sm">Teaching tools are off</h1><p class="dim">Turn on Teaching tools in Settings to use this.</p><a class="btn gold" href="#/settings">Open Settings</a></section>'}
function outlines(){if(!teachOn())return off();const O=outs();C.view.innerHTML='<section class="page pset">'+XC('#/settings')+C.top()+'<p class="eyebrow">Teaching tools</p><h1 class="display sm">Study Builder</h1><p class="dim">Outlines with points and verses. Saved only on this device.</p><div class="row"><button class="btn gold" data-tt="new">New outline</button></div>'
 +(O.length?O.map(o=>'<div class="sitem"><a class="xr" href="#/outline/'+o.id+'"><b>'+E(o.t||'Untitled outline')+'</b><span>'+o.p.length+' point'+(o.p.length===1?'':'s')+'</span></a><button class="btn sm" data-tt="del" data-id="'+o.id+'">Delete</button></div>').join(''):'<p class="dim">No outlines yet.</p>')+'</section>'}
function outline(id){if(!teachOn())return off();const o=outs().find(x=>x.id===id);if(!o){outlines();return}
 C.view.innerHTML='<section class="page pset outlinep">'+XC('#/outlines')+C.top()+'<p class="eyebrow">Study Builder</p><input class="otin" id="ott" value="'+E(o.t)+'" placeholder="Outline title" aria-label="Outline title">'
 +'<div class="row"><button class="btn" data-tt="addp" data-id="'+id+'">Add point</button><a class="btn gold" href="#/present/'+id+'">Present</a><button class="btn" data-tt="qr" data-id="'+id+'">Follow-along QR</button></div><div id="qrbox"></div>'
 +o.p.map((pt,i)=>'<div class="opt" data-i="'+i+'"><div class="opth"><b>'+(i+1)+'.</b><input class="otin" data-pt="'+i+'" value="'+E(pt.h)+'" placeholder="Point" aria-label="Point '+(i+1)+'"><button class="btn sm" data-tt="upp" data-id="'+id+'" data-i="'+i+'" aria-label="Move up">↑</button><button class="btn sm" data-tt="delp" data-id="'+id+'" data-i="'+i+'">Remove</button></div>'
   +'<div class="orefs">'+pt.r.map((r,j)=>'<span class="oref"><a href="#/read/'+refHref(r)+'">'+E(labelR(r))+'</a><button data-tt="delr" data-id="'+id+'" data-i="'+i+'" data-j="'+j+'" aria-label="Remove verse">×</button></span>').join('')+'</div>'
   +'<div class="oadd"><input class="otin" data-rin="'+i+'" placeholder="Add verse, e.g. John 3:16 or Romans 8:28-30" aria-label="Add verse"><button class="btn sm" data-tt="addr" data-id="'+id+'" data-i="'+i+'">Add</button></div></div>').join('')
 +'<p class="dim tiny">Saved automatically on this device.</p></section>';
 const save=()=>{const O=outs();const x=O.find(y=>y.id===id);if(!x)return;x.t=C.view.querySelector('#ott').value;C.view.querySelectorAll('[data-pt]').forEach(inp=>x.p[+inp.dataset.pt].h=inp.value);saveOuts(O)};
 C.view.querySelectorAll('.otin').forEach(inp=>{if(!inp.dataset.rin)inp.oninput=save})}
function refHref(r){const p=parseR(r);return p.b+'/'+p.c+'/'+p.v}

/* ---- present ---- */
let pres=null;
async function slides(o){const tr=trOf();const S=[{k:'title',h:o.t||'Outline'}];for(let i=0;i<o.p.length;i++){const pt=o.p[i];S.push({k:'point',n:i+1,h:pt.h});for(const r of pt.r){S.push({k:'verse',ref:labelR(r),vs:await textR(r,tr),tr})}}return S}
async function present(o,back){const S=await slides(o);let i=0;if(pres)pres.remove();pres=document.createElement('div');pres.className='present';document.body.appendChild(pres);document.body.classList.add('presenting');
 const draw=()=>{const s=S[i];pres.innerHTML='<button class="x" data-pr="close" aria-label="Close">'+C.I.x+'</button><div class="prslide">'
  +(s.k==='title'?'<h1>'+E(s.h)+'</h1>':s.k==='point'?'<p class="prn">Point '+s.n+'</p><h1>'+E(s.h)+'</h1>':'<p class="prv">'+s.vs.map(v=>'<sup>'+v.v+'</sup>'+E(v.t)+' ').join('')+'</p><p class="prref">'+E(s.ref)+' · '+s.tr.toUpperCase()+'</p>')
  +'</div><div class="prnav"><button class="btn" data-pr="prev"'+(i===0?' disabled':'')+'>Previous</button><span>'+(i+1)+' / '+S.length+'</span><button class="btn gold" data-pr="next"'+(i===S.length-1?' disabled':'')+'>Next</button></div>'};
 const close=()=>{removeEventListener('keydown',key);pres&&pres.remove();pres=null;document.body.classList.remove('presenting');if(back)location.hash=back};
 const go=d=>{i=Math.max(0,Math.min(S.length-1,i+d));draw()};
 const key=e=>{if(!pres)return;if(e.key==='ArrowRight'||e.key===' ')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='Escape')close()};
 pres.onclick=e=>{const b=e.target.closest('[data-pr]');if(b){const a=b.dataset.pr;if(a==='close')return close();go(a==='next'?1:-1);return}if(!e.target.closest('button')&&e.clientX>innerWidth/3)go(1)};
 addEventListener('keydown',key);draw()}
function presentRoute(id){if(!teachOn())return off();const o=outs().find(x=>x.id===id);if(!o)return outlines();present(o,'#/outline/'+id)}
async function follow(code){let o;try{o=await decodeOutline(code)}catch(e){C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="dim">This follow-along link could not be read.</p></section>';return}
 const tr=trOf();let h='';for(let i=0;i<o.p.length;i++){const pt=o.p[i];h+='<div class="opt"><div class="opth"><b>'+(i+1)+'.</b><span class="fpth">'+E(pt.h)+'</span></div>';for(const r of pt.r){const vs=await textR(r,tr);h+='<div class="fref"><a class="pref" href="#/read/'+refHref(r)+'">'+E(labelR(r))+'</a><p>'+vs.map(v=>'<sup>'+v.v+'</sup>'+E(v.t)+' ').join('')+'</p></div>'}h+='</div>'}
 C.view.innerHTML='<section class="page pset followp">'+XC('#/')+C.top()+'<p class="eyebrow">Follow along</p><h1 class="display sm">'+E(o.t)+'</h1>'+h+'<div class="row"><button class="btn gold" data-tt="fpres">Present</button></div></section>';
 C.view.querySelector('[data-tt=fpres]').onclick=()=>present(o,null)}

/* ---- actions ---- */
async function act(b){const a=b.dataset.tt,id=b.dataset.id;let O=outs();
 if(a==='toggle'){C.st.set('teach',!teachOn());return settings()}
 if(a==='new'){const o={id:Date.now().toString(36),t:'',p:[{h:'',r:[]}]};O.push(o);saveOuts(O);location.hash='#/outline/'+o.id;return}
 if(a==='del'){saveOuts(O.filter(x=>x.id!==id));return outlines()}
 const o=O.find(x=>x.id===id);if(!o)return;
 if(a==='qr'){const url=await followUrl(o);const box=C.view.querySelector('#qrbox');box.innerHTML='<div class="qrcard"><button class="x" data-tt="qrclose" aria-label="Close">'+C.I.x+'</button><p class="eyebrow">Follow-along QR</p><div class="qrimg">'+(qrSvg(url)||'<p>This outline is too long for a QR code. Share the link instead.</p>')+'</div><input class="otin" readonly value="'+E(url)+'" aria-label="Follow-along link"><div class="row"><button class="btn" data-tt="copy" data-id="'+id+'">Copy link</button></div></div>';box.scrollIntoView({block:'nearest'});return}
 if(a==='qrclose'){C.view.querySelector('#qrbox').innerHTML='';return}
 if(a==='copy'){const url=await followUrl(o);(navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>C.toast('Link copied'),()=>C.toast('Copy not allowed here'));return}
 const i=+b.dataset.i;
 if(a==='addp')o.p.push({h:'',r:[]});
 if(a==='delp')o.p.splice(i,1);
 if(a==='upp'&&i>0){const t=o.p[i-1];o.p[i-1]=o.p[i];o.p[i]=t}
 if(a==='delr')o.p[i].r.splice(+b.dataset.j,1);
 if(a==='addr'){const inp=C.view.querySelector('[data-rin="'+i+'"]');const r=normRef(inp.value);if(!r){C.toast('Could not read that reference');return}o.p[i].r.push(r)}
 saveOuts(O);outline(id)}

export function initTeach(ctx){C=ctx;hookPreview();
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tt]');if(b){e.preventDefault();act(b)}});
 addEventListener('hashchange',()=>{if(pres&&!location.hash.startsWith('#/present/')){}}) }
export async function teachRoute(p){switch(p[0]){case 'settings':settings();return true;case 'split':await split(p);return true;case 'outlines':outlines();return true;case 'outline':outline(p[1]);return true;case 'present':presentRoute(p[1]);return true;case 'follow':await follow(p[1]||'');return true}return false}
export function settingsLink(){return '<a class="setlink" href="#/settings" aria-label="Settings">Settings</a>'}
export function teachLinks(){return teachOn()?'<a href="#/split"><span>Split view</span></a><a href="#/outlines"><span>Study Builder</span></a>':''}
