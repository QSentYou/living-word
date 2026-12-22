
import {qrSvg} from './qr.js?v=0.1.71-2099ac5d';import {settingsRow as homeThemeRow} from './hometheme.js?v=0.1.71-2099ac5d';
let C=null;
let ED={edition:'standard',salt:'',codeHash:''};
export async function loadEdition(){try{const d=await (await fetch('data/edition.json',{cache:'no-store'})).json();if(d&&typeof d==='object'&&(d.edition==='standard'||d.edition==='teaching'))ED={edition:d.edition,salt:typeof d.salt==='string'?d.salt.slice(0,128):'',codeHash:typeof d.codeHash==='string'?d.codeHash.toLowerCase():''}}catch(e){}}
export const teachOn=()=>ED.edition==='teaching'||C.st.get('teachUnlock',false)===true;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function checkCode(code){if(!ED.codeHash||!crypto.subtle)return false;const h=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ED.salt+code)));let d=h.length^ED.codeHash.length;for(let i=0;i<h.length;i++)d|=h.charCodeAt(i)^(ED.codeHash.charCodeAt(i)||0);return d===0}
function codeEntry(msg){C.view.innerHTML='<section class="page pset">'+XC('#/settings')+C.top()+'<p class="eyebrow">Settings</p><h1 class="display sm">Enter code</h1><p class="dim">Enter the teaching-tools code to unlock Present, Preach, the follow-along QR and teaching templates on this device.</p>'
 +'<form class="sform codeform" id="codef" autocomplete="off"><input id="codein" class="otin" type="text" inputmode="numeric" maxlength="64" placeholder="Code" aria-label="Teaching-tools code" autocapitalize="off" spellcheck="false"><button class="btn gold" type="submit">Unlock</button></form><p class="dim codeerr" id="codeerr" role="alert"></p></section>';
 const err=C.view.querySelector('#codeerr');err.textContent=msg||'';
 C.view.querySelector('#codef').onsubmit=async e=>{e.preventDefault();const v=C.view.querySelector('#codein').value.trim().replace(/[\s\-.()]/g,'').slice(0,64);if(!v){err.textContent='Please enter a code.';return}
  let ok=false;try{ok=await checkCode(v)}catch(x){}
  if(ok){C.st.set('teachUnlock',true);C.toast('Teaching tools unlocked');location.hash='#/settings'}else{err.textContent='That code was not recognized. Please check it and try again.'}}}
const outs=()=>{const O=C.st.get('outlines',[]);if(!Array.isArray(O))return [];return O.filter(o=>o&&typeof o==='object'&&typeof o.id==='string'&&/^[a-z0-9]{1,20}$/.test(o.id)).slice(0,500).map(o=>({id:o.id,t:typeof o.t==='string'?o.t.slice(0,300):'',p:(Array.isArray(o.p)?o.p:[]).filter(x=>x&&typeof x==='object').slice(0,200).map(x=>({h:typeof x.h==='string'?x.h.slice(0,1000):'',r:(Array.isArray(x.r)?x.r:[]).filter(y=>typeof y==='string'&&REF.test(y)).slice(0,100)}))}))};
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
const MAXH=8192,REF=/^[1-3]?[A-Za-z]{2,6}\.\d{1,3}\.\d{1,3}(-(\d{1,3}\.)?\d{1,3})?$/;
async function inflateLimited(body){const rd=new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();const parts=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>MAXH){rd.cancel();throw new Error('big')}parts.push(value)}const out=new Uint8Array(n);let o=0;for(const x of parts){out.set(x,o);o+=x.length}return out}
async function decodeOutline(s){s=String(s||'');if(!s||s.length>MAXH||!/^[zj][A-Za-z0-9_-]+$/.test(s))throw new Error('bad');
 const body=unb64u(s.slice(1));if(body.length>MAXH)throw new Error('big');
 const raw=s[0]==='z'?await inflateLimited(body):body;if(raw.length>MAXH)throw new Error('big');
 const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 if(!d||typeof d!=='object'||Array.isArray(d))throw new Error('schema');
 if(d.t!=null&&(typeof d.t!=='string'||/[<>]/.test(d.t)))throw new Error('schema');
 if(!Array.isArray(d.p)||d.p.length>60)throw new Error('schema');
 const pts=d.p.map(x=>{if(!Array.isArray(x)||x.length<1||x.length>2)throw new Error('schema');const h=x[0]==null?'':x[0];if(typeof h!=='string'||h.length>300||/[<>]/.test(h))throw new Error('schema');const r=x[1]==null?[]:x[1];if(!Array.isArray(r)||r.length>40)throw new Error('schema');
  return {h,r:r.map(y=>{if(typeof y!=='string'||!REF.test(y)||!C.bm(y.split('.')[0]))throw new Error('ref');return y})}});
 return {t:(d.t||'Outline').slice(0,200),p:pts}}
const PUBLIC_BASE='https://qsentyou.github.io/living-word/';
const baseUrl=()=>{try{const l=location;if(!/^https?:$/.test(l.protocol))return PUBLIC_BASE;const h=l.hostname.toLowerCase();if(!h||h==='localhost'||h.endsWith('.localhost')||h==='[::1]'||h==='::1'||/^127\./.test(h)||/^0\.0\.0\.0$/.test(h)||/^10\./.test(h)||/^192\.168\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h)||/^169\.254\./.test(h)||h==='appassets.androidplatform.net'||h.endsWith('.local'))return PUBLIC_BASE;return l.origin+l.pathname.replace(/[^\/]*$/,'')}catch(e){return PUBLIC_BASE}};
const followUrl=async o=>baseUrl()+'#/follow/'+await encodeOutline(o);

/* ---- inline verse preview (on for everyone) ---- */
let vp=null;
const SST=[];let sskip=false;
window.lwSheetPreview=1;async function sheetPreview(href){const sh=document.getElementById('sheet');const m=/^#\/read\/([^\/]+)\/(\d+)(?:\/(\d+))?/.exec(href);if(!m)return;const b=m[1],c=+m[2],v=+(m[3]||1);const tr=trOf();let t='';try{t=(await C.loadBook(tr,b)).ch[c-1][v-1]||''}catch(e){}
 const body=sh.querySelector('.sbody');if(!body||sh.hidden)return;/* 0.1.47: sheet closed while the verse loaded */
 SST.push({html:sh.innerHTML,top:sh.querySelector('.scard')?sh.querySelector('.scard').scrollTop:0});history.pushState({lw:'app',panel:1,sub:SST.length},'');
 body.replaceChildren();const back=document.createElement('button');back.className='btn sm sback';back.type='button';back.dataset.sback='1';back.textContent='Back';body.appendChild(back);
 const eb=document.createElement('p');eb.className='eyebrow';eb.textContent=C.refLabel(b,c,v)+' · '+tr.toUpperCase();body.appendChild(eb);
 const pt=document.createElement('p');pt.className='vq';pt.textContent=t;body.appendChild(pt);
 const row=document.createElement('div');row.className='row';const go=document.createElement('a');go.className='btn gold';go.href='#/read/'+b+'/'+c+'/'+v;go.textContent='Open in Reader';row.appendChild(go);body.appendChild(row);sh.querySelector('.scard').scrollTop=0}
window.lwSheetSub=()=>{const sh=document.getElementById('sheet');if(sh.hidden)return false;SST.push({html:sh.innerHTML,top:sh.querySelector('.scard')?sh.querySelector('.scard').scrollTop:0});history.pushState({lw:'app',panel:1,sub:SST.length},'');return true};/* 0.1.51: a locked-link card inside a sheet is one sub-step; Back restores the sheet and its scroll */
function sheetRestore(){const s=SST.pop();const sh=document.getElementById('sheet');if(!s||sh.hidden)return;sh.innerHTML=s.html;const sc=sh.querySelector('.scard');if(sc)sc.scrollTop=s.top}
addEventListener('popstate',e=>{if(sskip){sskip=false;return}const st=e.state||{};if(SST.length&&(st.sub||0)<SST.length&&!sh_hidden())sheetRestore()});
const sh_hidden=()=>document.getElementById('sheet').hidden;
document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('[data-sback]');if(k){e.preventDefault();history.back()}},true);
async function preview(href){const m=/^#\/read\/([^\/]+)\/(\d+)(?:\/(\d+))?/.exec(href);if(!m)return;const b=m[1],c=+m[2],v=+(m[3]||1);const tr=trOf();let t='';try{t=(await C.loadBook(tr,b)).ch[c-1][v-1]||''}catch(e){}
 if(!vp){vp=document.createElement('div');vp.id='vprev';vp.setAttribute('role','dialog');document.body.appendChild(vp)}
 vp.innerHTML='<div class="vpc"><button class="x" data-vpx aria-label="Close">'+C.I.x+'</button><p class="eyebrow">'+E(C.refLabel(b,c,v))+' · '+tr.toUpperCase()+'</p><p class="vpt">'+E(t)+'</p><div class="row"><a class="btn gold" href="#/read/'+b+'/'+c+'/'+v+'" data-vpgo>Open in Reader</a></div></div>';
 vp.hidden=false;C.pushPanel()}
function closePrev(){if(vp&&!vp.hidden){vp.hidden=true;C.dropPanel()}}
function hookPreview(){document.addEventListener('click',e=>{
  if(e.target.closest('[data-vpx]')){closePrev();return}
  {const sh=document.getElementById('sheet');const xa=e.target.closest('#sheet a[href^="#/read/"]');if(xa&&sh&&!sh.hidden&&!xa.hasAttribute('data-vsb')&&!xa.classList.contains('bsgo')){const mm=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(xa.getAttribute('href'));if(mm&&C.bm(mm[1])){e.preventDefault();e.stopPropagation();sheetPreview(xa.getAttribute('href'));return}}}
  if(e.target.closest('[data-a="close"]')&&SST.length&&e.target.closest('#sheet')){e.preventDefault();e.stopPropagation();sskip=true;const n=SST.length+((history.state&&history.state.panel)?1:0);SST.length=0;const sh=document.getElementById('sheet');sh.hidden=true;sh.innerHTML='';if(n)history.go(-n);return}
  if(e.target.closest('[data-vpgo]')){if(vp)vp.hidden=true;return}
  if(vp&&!vp.hidden&&e.target===vp){closePrev();return}
  const a=e.target.closest('a[href^="#/read/"]');if(!a)return;
  if(a.closest('.rbar,.chnav,.tools,.hcont')||a.classList.contains('home')||a.hasAttribute('data-vsb')||a.closest('#vprev')||a.classList.contains('bsgo'))return;/* 0.1.47: picker Go-to navigates */
  const m=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(a.getAttribute('href'));if(!m||!C.bm(m[1]))return;
  if(document.body.classList.contains('playing'))return;
  e.preventDefault();e.stopPropagation();preview(a.getAttribute('href'))},true)}

/* ---- settings ---- */
async function settings(){await loadEdition();const on=teachOn(),ed=ED.edition==='teaching';C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="eyebrow">Settings</p><h1 class="display sm">Settings</h1>'
 +'<div class="setrow"><div><b>Guide</b><p class="dim">Short help for each part of Living Word, and the welcome tour.</p></div><a class="btn" href="#/guide">Open the Guide</a></div>'
 +'<div class="setrow"><div><b>Teaching tools</b><p class="dim">'+(on?(ed?'Present, Preach, follow-along QR codes and teaching templates are included in this edition.':'Present, Preach, follow-along QR codes and teaching templates are unlocked on this device.'):'Present, Preach, follow-along QR codes and teaching templates. Locked until a code is entered.')+'</p></div><span class="ttstate'+(on?' on':'')+'">'+(on?'Unlocked':'Locked')+'</span></div>'
 +(on?'<div class="row ttlinks"><a class="btn gold" href="#/split">Split view</a><a class="btn gold" href="#/outlines">Study Builder</a>'+(ed?'':'<button class="btn" data-tt="lock">Lock again</button>')+'</div>':'<div class="row ttlinks"><a class="btn gold" href="#/settings/code">Enter code</a></div>')
 +'<div class="setrow"><div><b>Show landscape hint</b><p class="dim">In portrait, scenes suggest turning the phone sideways, the first 3 times only.</p></div><button class="btn" data-tt="landhint" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'On':'Off')+'</button></div>'
 +homeThemeRow()+'<p class="dim tiny">About: Hebrew letters in Strong\'s Hebrew entries are from the Open Scriptures Hebrew Bible Project (HebrewLexicon, HebrewStrong.xml), CC BY 4.0. Verse previews: tap any verse reference to see its text. Follow-along links open for everyone.</p><details class="credl" id="credl"><summary>Credits &amp; Licenses</summary><div class="credbody"></div></details></section>'}

/* ---- split view (0.1.61 rework) ---- */
const SP={a:'kjv',b:'kjv',sync:false,pick:null};
const trName=x=>x==='bsb'?'BSB':'KJV';
function spPick(k,b,c){const B=C.bm(b)||C.bm('Gen');return '<div class="sppick"><button type="button" class="spb" data-spk="b" data-k="'+k+'" aria-label="Book, pane '+k+'">'+E(B.name)+'</button><button type="button" class="spb" data-spk="c" data-k="'+k+'" aria-label="Chapter, pane '+k+'">'+c+'</button><button type="button" class="spb" data-spk="t" data-k="'+k+'" aria-label="Translation, pane '+k+'">'+trName(SP[k])+'</button></div>'}
async function pane(k,b,c){b=C.bm(b)?b:'Gen';const B=C.bm(b);c=Math.min(Math.max(+c||1,1),B.chapters);const bk=await C.loadBook(SP[k],b);
 return '<div class="spane" data-k="'+k+'" data-b="'+b+'" data-c="'+c+'">'+spPick(k,b,c)+'<div class="sptext" tabindex="0" aria-label="'+E(B.name)+' '+c+', '+trName(SP[k])+'"><h2 class="h2">'+E(B.name)+' '+c+'</h2>'+bk.ch[c-1].map((t,i)=>'<p class="spv" data-v="'+(i+1)+'"><button type="button" class="vn" data-vn="'+(i+1)+'" aria-label="Verse '+(i+1)+' tools">'+(i+1)+'</button> <span class="t">'+E(t)+'</span></p>').join('')+'</div></div>'}
const SPH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>';
const SPS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v16M15 4v16"/></svg>';
async function split(p){const a=[p[1]||'Gen',+p[2]||1],b=[p[3]||'John',+p[4]||1];
 C.view.innerHTML='<section class="page splitp"><div class="sphd"><a class="xclose" href="#/settings" aria-label="Close">'+C.I.x+'</a><b class="spttl">Split view</b><span class="spsp"></span><button type="button" class="spib" data-spa="swap" aria-label="Swap panes" title="Swap panes">'+SPH+'</button><button type="button" class="spib" data-spa="sync" aria-pressed="'+(SP.sync?'true':'false')+'" aria-label="Sync scrolling" title="Sync scrolling">'+SPS+'</button></div><div class="split">'+await pane('a',a[0],a[1])+await pane('b',b[0],b[1])+'</div><div class="spsheet" hidden></div></section>';
 const panes=[...C.view.querySelectorAll('.sptext')];let lock=false;
 panes.forEach((el,i)=>el.addEventListener('scroll',()=>{if(!SP.sync||lock)return;const o=panes[1-i];const f=el.scrollHeight-el.clientHeight,g=o.scrollHeight-o.clientHeight;lock=true;o.scrollTop=f>0?el.scrollTop/f*g:0;requestAnimationFrame(()=>{lock=false})}));
}
function spHash(A,Bs){return '#/split/'+A[0]+'/'+A[1]+'/'+Bs[0]+'/'+Bs[1]}
function spCur(){return [...C.view.querySelectorAll('.spane')].map(s=>[s.dataset.b,+s.dataset.c])}
function spGo(A,Bs){const h=spHash(A,Bs);if(location.hash===h){split(h.slice(2).split('/'));return}history.replaceState(history.state,'',h);split(h.slice(2).split('/'))}
function spSheet(k,kind){const sh=C.view.querySelector('.spsheet');if(!sh)return;const [b,c]=spCur()[k==='a'?0:1];const B=C.bm(b);
 let h='<div class="spscrim" data-spa="spx"></div><div class="spcard" role="dialog" aria-label="Choose"><button type="button" class="spx" data-spa="spx" aria-label="Close">'+C.I.x+'</button>';
 if(kind==='b')h+='<p class="eyebrow">Book</p><div class="bgrid">'+C.META.books.map(x=>'<button type="button" class="bk'+(x.id===b?' on':'')+'" data-spv="b" data-k="'+k+'" data-v="'+x.id+'">'+E(x.name)+'</button>').join('')+'</div>';
 else if(kind==='c')h+='<p class="eyebrow">'+E(B.name)+': chapter</p><div class="spch">'+Array.from({length:B.chapters},(_,i)=>'<button type="button" class="bk'+(i+1===c?' on':'')+'" data-spv="c" data-k="'+k+'" data-v="'+(i+1)+'">'+(i+1)+'</button>').join('')+'</div>';
 else h+='<p class="eyebrow">Translation</p><div class="sptr">'+['kjv','bsb'].map(x=>'<button type="button" class="bk'+(SP[k]===x?' on':'')+'" data-spv="t" data-k="'+k+'" data-v="'+x+'">'+(x==='kjv'?'King James Version (KJV)':'Berean Standard Bible (BSB)')+'</button>').join('')+'</div>';
 sh.innerHTML=h+'</div>';sh.hidden=false;C.pushPanel&&C.pushPanel()}
function spHide(){const sh=C.view.querySelector('.spsheet');if(sh&&!sh.hidden){sh.hidden=true;sh.innerHTML=''}}
function spClose(){const sh=C.view.querySelector('.spsheet');if(sh&&!sh.hidden){spHide();C.dropPanel&&C.dropPanel()}}
addEventListener('popstate',()=>spHide());
document.addEventListener('click',e=>{const sec=e.target.closest&&e.target.closest('.splitp');if(!sec)return;
 const v=e.target.closest('.spv');if(v&&C.openVerse){const s=v.closest('.spane');C.openVerse(s.dataset.b,+s.dataset.c,+v.dataset.v);return}
 const pk=e.target.closest('[data-spk]');if(pk){spSheet(pk.dataset.k,pk.dataset.spk);return}
 const pv=e.target.closest('[data-spv]');if(pv){e.stopPropagation();const k=pv.dataset.k,[A,Bs]=spCur();const cur=k==='a'?A:Bs;const kind=pv.dataset.spv;
  if(kind==='t')SP[k]=pv.dataset.v;else if(kind==='b'){cur[0]=pv.dataset.v;cur[1]=1}else cur[1]=+pv.dataset.v;
  spHide();if(history.state&&history.state.panel){addEventListener('popstate',()=>setTimeout(()=>spGo(A,Bs),0),{once:true});history.back()}else spGo(A,Bs);return}
 const ac=e.target.closest('[data-spa]');if(!ac)return;const a=ac.dataset.spa;
 if(a==='spx'){e.stopPropagation();spClose();return}
 if(a==='swap'){const [A,Bs]=spCur();const t=SP.a;SP.a=SP.b;SP.b=t;spGo(Bs,A);return}
 if(a==='sync'){SP.sync=!SP.sync;ac.setAttribute('aria-pressed',SP.sync?'true':'false');return}});

/* ---- study builder ---- */
function off(){C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="eyebrow">Teaching tools</p><h1 class="display sm">Teaching tools are off</h1><p class="dim">Enter the teaching-tools code in Settings to use this.</p><a class="btn gold" href="#/settings/code">Enter code</a></section>'}
function outlines(){const O=outs();C.view.innerHTML='<section class="page pset">'+XC('#/settings')+C.top()+'<p class="eyebrow">Teaching tools</p><h1 class="display sm">Study Builder</h1><p class="dim">Outlines with points and verses. Saved only on this device.</p><div class="row"><button class="btn gold" data-tt="new">New outline</button></div>'
 +(O.length?O.map(o=>'<div class="sitem"><a class="xr" href="#/outline/'+o.id+'"><b>'+E(o.t||'Untitled outline')+'</b><span>'+o.p.length+' point'+(o.p.length===1?'':'s')+'</span></a><button class="btn sm" data-tt="del" data-id="'+o.id+'">Delete</button></div>').join(''):'<p class="dim">No outlines yet.</p>')+'</section>'}
function outline(id){const o=outs().find(x=>x.id===id);if(!o){outlines();return}
 C.view.innerHTML='<section class="page pset outlinep">'+XC('#/outlines')+C.top()+'<p class="eyebrow">Study Builder</p><input class="otin" id="ott" value="'+E(o.t)+'" placeholder="Outline title" aria-label="Outline title">'
 +'<div class="row"><button class="btn" data-tt="addp" data-id="'+id+'">Add point</button>'+(teachOn()?'<a class="btn gold" href="#/present/'+id+'">Present</a><button class="btn" data-tt="qr" data-id="'+id+'">Follow-along QR</button>':'')+'</div><div id="qrbox"></div>'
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
async function present(o,back){const S=await slides(o);let i=0;if(pres)pres.remove();pres=document.createElement('div');pres.className='present';document.body.appendChild(pres);document.body.classList.add('presenting');if(!(history.state&&history.state.panel))history.pushState({lw:'app',panel:1,pres:1},'');let byBack=false;const onPop=()=>{if(pres){byBack=true;close()}};addEventListener('popstate',onPop);
 const draw=()=>{const s=S[i];pres.innerHTML='<button class="x" data-pr="close" aria-label="Close">'+C.I.x+'</button><div class="prslide">'
  +(s.k==='title'?'<h1>'+E(s.h)+'</h1>':s.k==='point'?'<p class="prn">Point '+s.n+'</p><h1>'+E(s.h)+'</h1>':'<p class="prv">'+s.vs.map(v=>'<sup>'+v.v+'</sup>'+E(v.t)+' ').join('')+'</p><p class="prref">'+E(s.ref)+' · '+s.tr.toUpperCase()+'</p>')
  +'</div><div class="prnav"><button class="btn" data-pr="prev"'+(i===0?' disabled':'')+'>Previous</button><span>'+(i+1)+' / '+S.length+'</span><button class="btn gold" data-pr="next"'+(i===S.length-1?' disabled':'')+'>Next</button></div>'};
 const close=()=>{removeEventListener('keydown',key);removeEventListener('popstate',onPop);pres&&pres.remove();pres=null;document.body.classList.remove('presenting');if(!byBack&&history.state&&history.state.pres)history.back();if(back)location.hash=back};
 const go=d=>{i=Math.max(0,Math.min(S.length-1,i+d));draw()};
 const key=e=>{if(!pres)return;if(e.key==='ArrowRight'||e.key===' ')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='Escape')close()};
 pres.onclick=e=>{const b=e.target.closest('[data-pr]');if(b){const a=b.dataset.pr;if(a==='close')return close();go(a==='next'?1:-1);return}if(!e.target.closest('button')&&e.clientX>innerWidth/3)go(1)};
 addEventListener('keydown',key);draw()}
function presentRoute(id){if(!teachOn())return off();const o=outs().find(x=>x.id===id);if(!o)return outlines();present(o,'#/outline/'+id)}
async function follow(code){let o;try{o=await decodeOutline(code)}catch(e){C.view.innerHTML='<section class="page pset followbad">'+XC('#/')+C.top()+'<p class="eyebrow">Follow along</p><h1 class="display sm">This link could not be opened</h1><p class="dim">The follow-along link looks incomplete or damaged. Ask the person who shared it to send it again.</p><a class="btn gold" href="#/">Go to Home</a></section>';return}
 const tr=trOf();let h='';for(let i=0;i<o.p.length;i++){const pt=o.p[i];h+='<div class="opt"><div class="opth"><b>'+(i+1)+'.</b><span class="fpth">'+E(pt.h)+'</span></div>';for(const r of pt.r){const vs=await textR(r,tr);h+='<div class="fref"><a class="pref" href="#/read/'+refHref(r)+'">'+E(labelR(r))+'</a><p>'+vs.map(v=>'<sup>'+v.v+'</sup>'+E(v.t)+' ').join('')+'</p></div>'}h+='</div>'}
 C.view.innerHTML='<section class="page pset followp">'+XC('#/')+C.top()+'<p class="eyebrow">Follow along</p><h1 class="display sm">'+E(o.t)+'</h1>'+h+'<div class="row"><button class="btn gold" data-tt="fpres">Present</button></div></section>';
 C.view.querySelector('[data-tt=fpres]').onclick=()=>present(o,null)}

/* ---- actions ---- */
async function act(b){const a=b.dataset.tt,id=b.dataset.id;let O=outs();
 if(a==='landhint'){let off=false;try{off=localStorage.getItem('lw.landHint')==='off';if(off){localStorage.removeItem('lw.landHint');localStorage.removeItem('lw.landHintN')}else localStorage.setItem('lw.landHint','off')}catch(e){}return settings()}
 if(a==='lock'){C.st.set('teachUnlock',false);C.toast('Teaching tools locked');return settings()}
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

export function initTeach(ctx){C=ctx;hookPreview();loadEdition();
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tt]');if(b){e.preventDefault();act(b)}});
 addEventListener('hashchange',()=>{if(pres&&!location.hash.startsWith('#/present/')){}}) }
export async function teachRoute(p){switch(p[0]){case 'settings':if(p[1]==='code'){await loadEdition();if(teachOn()){settings();return true}codeEntry();return true}await settings();return true;case 'split':await split(p);return true;case 'outlines':outlines();return true;case 'outline':outline(p[1]);return true;case 'present':presentRoute(p[1]);return true;case 'follow':await follow(p[1]||'');return true}return false}
export function settingsLink(){return '<a class="setlink" href="#/settings" aria-label="Settings">Settings</a>'}
export function teachLinks(){return '<a href="#/split"><span>Split view</span></a><a href="#/outlines"><span>Study Builder</span></a>'+(teachOn()?'<a href="#/split"><span>Split view</span></a><a href="#/outlines"><span>Study Builder</span></a>':'')}

/* 0.1.42 Credits & Licenses: one collapsed row; grouped sections, each collapsed with a count; filled with textContent when opened */
const CREDG=[['Data',[['King James Version','Public domain'],['Map labels and place coordinates: Wikidata','CC0 1.0','https://creativecommons.org/publicdomain/zero/1.0/'],['River label positions: Natural Earth','Public domain'],['Map coastlines and rivers: Natural Earth','Public domain'],['Map terrain: Terrain Tiles on AWS Open Data (SRTM/NASA, GMTED2010/USGS, ETOPO1/NOAA)','Public domain / open data'],['Berean Standard Bible','Public domain'],["Strong's Concordance (1890)",'Public domain'],["Hebrew letters in Strong's Hebrew entries: Open Scriptures Hebrew Bible Project (HebrewLexicon, HebrewStrong.xml)",'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'],["Easton's Bible Dictionary (1897)",'Public domain'],["Nave's Topical Bible",'Public domain'],["Matthew Henry's Concise Commentary",'Public domain'],['People and places, routes, battles, Dug Up','Original to Living Word, with sources cited in each card'],['Study glossary, walkthroughs, study paths, book introductions, word studies','Original to Living Word; sources listed in CREDITS'],['Book introductions: authorship views paraphrase Wikipedia, "Authorship of the Bible"','CC BY-SA, paraphrased','https://creativecommons.org/licenses/by-sa/4.0/']]],['Sound effects',[['"Gentle breeze and birds singing" by ezwa (birds.mp3)','Public domain',null,'https://commons.wikimedia.org/wiki/File:Gentle_breeze_and_birds_singing.ogg']]],['Art',[['Scene paintings, portraits and life stages','Original, painted for Living Word'],['Maps and icons','Original to Living Word']]]];
document.addEventListener('toggle',async e=>{const d=e.target;if(!(d instanceof HTMLElement)||d.id!=='credl'||!d.open||d.dataset.done)return;d.dataset.done='1';const body=d.querySelector('.credbody');const mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
 const link=(txt,url)=>{if(!url)return mk('span',null,txt);const a=mk('a',null,txt);a.href=url;a.target='_blank';a.rel='noopener';return a};
 const group=(name,rows,note)=>{const g=mk('details','credg');g.appendChild(mk('summary',null,name+' ('+rows.length+')'));if(note)g.appendChild(mk('p','dim tiny',note));const ul=mk('ul','credlist');rows.forEach(r=>{const li=mk('li');li.append(r[3]?link(r[0],r[3]):mk('span',null,r[0]),document.createTextNode(' · '),link(r[1],r[2]));ul.appendChild(li)});g.appendChild(ul);body.appendChild(g)};
 const ld=async f=>{try{return (await (await fetch('data/credits/'+f)).json()).filter(x=>x.attribution_required)}catch(z){return []}};const row=x=>['"'+x.title+'" by '+x.author,x.license,x.license_url||'',x.url];
 for(const [n,f] of [['Red Sea / Audio','redsea-audio.json'],['Creation / Audio','creation-audio.json'],['Eden / Audio','eden-audio.json'],['Cain & Abel / Audio','cain-abel-audio.json'],['Noah / Audio','noah-audio.json'],['Babel / Audio','babel-audio.json'],['Joseph / Audio','joseph-audio.json'],['Burning Bush / Audio','burning-bush-audio.json'],['Plagues & Passover / Audio','plagues-passover-audio.json'],['Sinai & Golden Calf / Audio','sinai-golden-calf-audio.json'],['Call of Abram / Audio','call-of-abram-audio.json'],['Sodom & Gomorrah / Audio','sodom-audio.json'],['Jacob\'s Ladder / Audio','jacobs-ladder-audio.json'],['Peniel: Jacob Wrestles / Audio','jacob-wrestles-audio.json'],['Crucifixion / Audio','crucifixion-audio.json']]){const L=await ld(f);group(n,L.map(row),'Score: original, composed for Living Word. Recorded sounds are CC0 or CC BY; every CC BY sound is listed here.')}CREDG.forEach(([n,r])=>group(n,r));/* 0.1.61 anon: creator credit only here, low-key */{const ab=mk('div','credabout dim tiny');ab.appendChild(mk('p',null,'© 2026 FRED. All Rights Reserved.'));ab.appendChild(mk('p',null,'Anon. Patriot. Miles Christi.'));const tp=mk('p');tp.appendChild(link('Tip with X Money: x.com/OldSchoolGrit','https://x.com/OldSchoolGrit'));ab.appendChild(tp);body.appendChild(ab)}},true);
