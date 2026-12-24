
import {qrSvg} from './qr.js?v=0.1.73-d7d2a9e0';import {settingsRow as homeThemeRow} from './hometheme.js?v=0.1.73-d7d2a9e0';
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
const outs=()=>{const O=C.st.get('outlines',[]);if(!Array.isArray(O))return [];return O.filter(o=>o&&typeof o==='object'&&typeof o.id==='string'&&/^[a-z0-9]{1,20}$/.test(o.id)).slice(0,500).map(o=>({id:o.id,t:typeof o.t==='string'?o.t.slice(0,300):'',p:(Array.isArray(o.p)?o.p:[]).filter(x=>x&&typeof x==='object').slice(0,200).map(x=>({h:typeof x.h==='string'?x.h.slice(0,1000):'',r:(Array.isArray(x.r)?x.r:[]).filter(y=>typeof y==='string'&&REF.test(y)).slice(0,100),m:(Array.isArray(x.m)?x.m:[]).slice(0,100).map(cleanM)}))}))};
function cleanM(z){if(!z||typeof z!=='object')return {};const o={};if(z.tr==='kjv'||z.tr==='bsb')o.tr=z.tr;if(typeof z.x==='string'&&z.x.trim())o.x=z.x.slice(0,300);if(Array.isArray(z.xr))o.xr=z.xr.filter(y=>typeof y==='string'&&REF.test(y)).slice(0,12);return o}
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
  if(a.closest('.rbar,.chnav,.tools,.hcont')||a.classList.contains('home')||a.hasAttribute('data-vsb')||a.hasAttribute('data-tgo')||a.closest('#vprev')||a.classList.contains('bsgo'))return;/* 0.1.47: picker Go-to navigates */
  const m=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)$/.exec(a.getAttribute('href'));if(!m||!C.bm(m[1]))return;
  if(document.body.classList.contains('playing'))return;
  e.preventDefault();e.stopPropagation();preview(a.getAttribute('href'))},true)}

/* ---- settings ---- */
async function settings(){await loadEdition();const on=teachOn(),ed=ED.edition==='teaching';C.view.innerHTML='<section class="page pset">'+XC('#/')+C.top()+'<p class="eyebrow">Settings</p><h1 class="display sm">Settings</h1>'
 +'<div class="setrow"><div><b>Guide</b><p class="dim">Short help for each part of Living Word, and the welcome tour.</p></div><a class="btn" href="#/guide">Open the Guide</a></div>'
 +'<div class="setrow"><div><b>Teaching tools</b><p class="dim">'+(on?(ed?'Present, Preach, follow-along QR codes and teaching templates are included in this edition.':'Present, Preach, follow-along QR codes and teaching templates are unlocked on this device.'):'Present, Preach, follow-along QR codes and teaching templates. Locked until a code is entered.')+'</p></div><span class="ttstate'+(on?' on':'')+'">'+(on?'Unlocked':'Locked')+'</span></div>'
 +(on?'<div class="row ttlinks"><a class="btn gold" href="#/split">Split view</a><a class="btn gold" href="#/outlines">Study Builder</a>'+(ed?'':'<button class="btn" data-tt="lock">Lock again</button>')+'</div>':'<div class="row ttlinks"><a class="btn gold" href="#/settings/code">Enter code</a></div>')
 +'<div class="setrow"><div><b>Show landscape hint</b><p class="dim">In portrait, scenes suggest turning the phone sideways, the first 3 times only.</p></div><button class="btn" data-tt="landhint" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.landHint')!=='off'}catch(e){return true}})()?'On':'Off')+'</button></div>'
 +'<div class="setrow"><div><b>Kids mode</b><p class="dim">On: scenes leave out the paintings of violent moments, and their beat sounds are muted. Scripture stays the full KJV. Off: the full adult experience.</p></div><button class="btn" data-tt="kids" role="switch" aria-checked="'+((()=>{try{return localStorage.getItem('lw.audience')!=='adult'}catch(e){return true}})()?'true':'false')+'">'+((()=>{try{return localStorage.getItem('lw.audience')!=='adult'}catch(e){return true}})()?'On':'Off')+'</button></div>'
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
 +o.p.map((pt,i)=>'<div class="opt" data-i="'+i+'"><div class="opth"><b>'+(i+1)+'.</b><input class="otin" data-pt="'+i+'" value="'+E(pt.h)+'" placeholder="Point" aria-label="Point '+(i+1)+'"><button class="btn sm tdrag" data-drag="p" data-i="'+i+'" aria-label="Drag to reorder point" title="Drag to reorder">⠿</button><button class="btn sm" data-tt="upp" data-id="'+id+'" data-i="'+i+'" aria-label="Move point up"'+(i===0?' disabled':'')+'>↑</button><button class="btn sm" data-tt="downp" data-id="'+id+'" data-i="'+i+'" aria-label="Move point down"'+(i===o.p.length-1?' disabled':'')+'>↓</button><button class="btn sm" data-tt="delp" data-id="'+id+'" data-i="'+i+'">Remove</button></div>'
   +'<div class="orefs oplist">'+pt.r.map((r,j)=>passCard(id,i,j,r,metaOf(pt)[j]||{},pt.r.length,o.p.length)).join('')+'</div>'+'<div class="oadd"><input class="otin" data-rin="'+i+'" placeholder="Add verse, e.g. John 3:16 or Romans 8:28-30" aria-label="Add verse"><button class="btn sm" data-tt="addr" data-id="'+id+'" data-i="'+i+'">Add</button></div></div>').join('')
 +'<p class="dim tiny">Saved automatically on this device.</p></section>';
 const save=()=>{const O=outs();const x=O.find(y=>y.id===id);if(!x)return;x.t=C.view.querySelector('#ott').value;C.view.querySelectorAll('[data-pt]').forEach(inp=>x.p[+inp.dataset.pt].h=inp.value);saveOuts(O)};
 C.view.querySelectorAll('.otin').forEach(inp=>{if(!inp.dataset.rin)inp.oninput=save});passCard_fill(C.view);tRestore(id)}
function metaOf(pt){if(!Array.isArray(pt.m))pt.m=[];while(pt.m.length<pt.r.length)pt.m.push({});if(pt.m.length>pt.r.length)pt.m.length=pt.r.length;return pt.m}
async function passCard_fill(root){for(const el of root.querySelectorAll('[data-oprev]')){const tr=el.dataset.tr||trOf();const vs=await textR(el.dataset.oprev,tr);if(el.isConnected)el.textContent=vs.map(x=>(vs.length>1&&x.c!==vs[0].c?x.c+':':'')+x.v+' '+x.t.replace(/<[^>]*>/g,'')).join(' ').slice(0,260)}}
function passCard(id,i,j,r,m,n,np){const tr=m.tr||'';const D=(a,lab,off,txt)=>'<button type="button" class="btn sm" data-tt="'+a+'" data-id="'+id+'" data-i="'+i+'" data-j="'+j+'" aria-label="'+lab+'"'+(off?' disabled':'')+'>'+txt+'</button>';
 let h='<div class="opass" id="op-'+i+'-'+j+'" data-i="'+i+'" data-j="'+j+'"><div class="oph"><a class="oplink" href="#/read/'+refHref(r)+'" data-tgo="'+id+'|'+i+'|'+j+'">'+E(labelR(r))+'</a>'+(tr?'<span class="otr">'+tr.toUpperCase()+'</span>':'<span class="otr otru">'+trOf().toUpperCase()+'</span>')+'<span class="osp"></span>'
 +'<button type="button" class="btn sm tdrag" data-drag="r" data-i="'+i+'" data-j="'+j+'" aria-label="Drag to reorder passage" title="Drag to reorder">⠿</button>'+D('upr','Move passage up',j===0,'↑')+D('downr','Move passage down',j===n-1,'↓')+'<button type="button" class="btn sm" data-tt="delr" data-id="'+id+'" data-i="'+i+'" data-j="'+j+'" aria-label="Remove passage">×</button></div>'
 +'<p class="oprev dim" data-oprev="'+E(r)+'" data-tr="'+tr+'">…</p>'+(m.x?'<p class="oexc">“'+E(m.x)+'”</p>':'');
 if((m.xr||[]).length)h+='<div class="oxr">'+m.xr.map((x,k)=>'<span class="oxi"><a href="#/read/'+refHref(x)+'" data-tgo="'+id+'|'+i+'|'+j+'">'+E(labelR(x))+'</a><button type="button" data-tt="delxr" data-id="'+id+'" data-i="'+i+'" data-j="'+j+'" data-k="'+k+'" aria-label="Remove cross-reference '+E(labelR(x))+'">×</button></span>').join('')+'</div>';
 h+='<div class="oadd oxa"><input class="otin" data-xrin="'+i+'-'+j+'" placeholder="Add cross-reference" aria-label="Add cross-reference to '+E(labelR(r))+'">'+'<button type="button" class="btn sm" data-tt="addxr" data-id="'+id+'" data-i="'+i+'" data-j="'+j+'">Add</button>';
 if(np>1)h+='<select class="otin omv" data-mv="'+i+'-'+j+'" data-id="'+id+'" aria-label="Move '+E(labelR(r))+' to point"><option value="">Move to point…</option>'+Array.from({length:np},(_,k)=>k===i?'':'<option value="'+k+'">Point '+(k+1)+'</option>').join('')+'</select>';
 return h+'</div></div>'}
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
 if(a==='kids'){try{if(localStorage.getItem('lw.audience')!=='adult')localStorage.setItem('lw.audience','adult');else localStorage.setItem('lw.audience','kids')}catch(e){}return settings()}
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
 if(a==='downp'&&i<o.p.length-1){const t=o.p[i+1];o.p[i+1]=o.p[i];o.p[i]=t}
 if(a==='upr'||a==='downr'){const pt=o.p[i],j=+b.dataset.j,k=a==='upr'?j-1:j+1;if(k>=0&&k<pt.r.length){const mm=metaOf(pt);[pt.r[j],pt.r[k]]=[pt.r[k],pt.r[j]];[mm[j],mm[k]]=[mm[k],mm[j]];pt.m=mm}}
 if(a==='mvpt'){const pt=o.p[i],j=+b.dataset.j,to=+b.dataset.to;if(o.p[to]&&to!==i){const mm=metaOf(pt);const r=pt.r.splice(j,1)[0],m=mm.splice(j,1)[0];pt.m=mm;o.p[to].r.push(r);metaOf(o.p[to]).push(m)}}
 if(a==='delxr'){const pt=o.p[i],mm=metaOf(pt)[+b.dataset.j];if(mm&&mm.xr)mm.xr.splice(+b.dataset.k,1);pt.m=metaOf(pt)}
 if(a==='addxr'){const pt=o.p[i],mm=metaOf(pt),j=+b.dataset.j;const inp=C.view.querySelector('[data-xrin="'+i+'-'+j+'"]');const r=normRef(inp&&inp.value);if(!r){C.toast('Could not read that reference');return}mm[j]=mm[j]||{};mm[j].xr=(mm[j].xr||[]).concat([r]).slice(0,12);pt.m=mm}
 if(a==='delr'){o.p[i].r.splice(+b.dataset.j,1);if(o.p[i].m)o.p[i].m.splice(+b.dataset.j,1)}
 if(a==='addr'){const inp=C.view.querySelector('[data-rin="'+i+'"]');const r=normRef(inp.value);if(!r){C.toast('Could not read that reference');return}const mm=metaOf(o.p[i]);o.p[i].r.push(r);mm.push({});o.p[i].m=mm}
 saveOuts(O);outline(id)}

/* ---- teaching P0: add from Reader, per-item translation, jump + Back to outline, Reader chip ---- */
const TRET='lw.tret',TACT='lw.tact',TLAST='lw.tlast';
const ssGet=k=>{try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch(e){return null}};
const ssSet=(k,v)=>{try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const XG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function tRestore(id){const R=ssGet(TRET);if(!R||R.id!==id||!R.back)return;R.back=false;ssSet(TRET,R);const go=()=>{const el=document.getElementById('op-'+R.i+'-'+R.j)||C.view.querySelector('.opt[data-i="'+R.i+'"]');scrollTo(0,R.y||0);if(el){const b=el.getBoundingClientRect();if(b.top<60||b.bottom>innerHeight-70)el.scrollIntoView({block:'center'})}};go();setTimeout(go,150);setTimeout(go,450)}
let tsheet=null;
function tSheetEl(){if(!tsheet){tsheet=document.createElement('div');tsheet.id='tsheet';tsheet.hidden=true;document.body.appendChild(tsheet)}return tsheet}
function tClose(){const t=tSheetEl();if(t.hidden)return;t.hidden=true;t.innerHTML='';C.dropPanel&&C.dropPanel()}
function tOpen(h){const t=tSheetEl();const was=t.hidden;t.innerHTML='<div class="tscrim" data-tx></div><div class="tcard" role="dialog" aria-modal="true"><button type="button" class="tx" data-tx aria-label="Close">'+XG+'</button>'+h+'</div>';t.hidden=false;if(was){history.pushState({lw:'app',panel:1,tsheet:1},'');}}
addEventListener('popstate',()=>{if(tsheet&&!tsheet.hidden){tsheet.hidden=true;tsheet.innerHTML='';C.dropPanel&&C.dropPanel()}});
let PICK=null,SPTR=null;
function verseOpts(n,sel,from){let h='';for(let k=from||1;k<=n;k++)h+='<option value="'+k+'"'+(k===sel?' selected':'')+'>'+k+'</option>';return h}
async function addSheet(b,c,v,tr,v2,x){const B=C.bm(b);let n=1;try{n=(await C.loadBook(tr,b)).ch[c-1].length}catch(e){}
 PICK={b,c,v,v2:v2||v,tr,x:x||'',n,oid:null,pi:null};
 const last=ssGet(TLAST)||{};const O=outs();
 PICK.oid=O.some(o=>o.id===last.oid)?last.oid:(O.length?O[O.length-1].id:null);
 tOpen(addHtml())}
function addHtml(){const O=outs(),P=PICK;const o=O.find(z=>z.id===P.oid);const ref=P.b+'.'+P.c+'.'+P.v+(P.v2>P.v?'-'+P.v2:'');
 let h='<p class="eyebrow">Add to teaching outline</p><p class="tref"><b>'+E(labelR(ref))+'</b> <span class="otr">'+P.tr.toUpperCase()+'</span></p>';
 if(P.x)h+='<p class="oexc">“'+E(P.x)+'”</p>';
 h+='<div class="trange"><label>Verses <select class="otin" data-ts="v">'+verseOpts(P.n,P.v)+'</select></label> <label>to <select class="otin" data-ts="v2">'+verseOpts(P.n,P.v2,P.v)+'</select></label></div>';
 if(!O.length)h+='<p class="dim">No outlines yet.</p><div class="row"><button type="button" class="btn gold" data-ta="newo">New outline</button></div>';
 else{h+='<p class="tl">Outline</p><div class="tpick">'+O.slice().reverse().map(z=>'<button type="button" class="bk'+(z.id===P.oid?' on':'')+'" data-ta="oid" data-v="'+z.id+'">'+E(z.t||'Untitled outline')+'</button>').join('')+'<button type="button" class="bk" data-ta="newo">+ New outline</button></div>';
  if(o){const last=ssGet(TLAST)||{};let pi=P.pi;if(pi==null)pi=(last.oid===o.id&&o.p[last.pi])?last.pi:Math.max(0,o.p.length-1);P.pi=pi;
   h+='<p class="tl">Point</p><div class="tpick">'+o.p.map((pt,k)=>'<button type="button" class="bk'+(k===pi?' on':'')+'" data-ta="pi" data-v="'+k+'">'+(k+1)+'. '+E(pt.h||'Point '+(k+1))+'</button>').join('')+'<button type="button" class="bk" data-ta="newp">+ New point</button></div>';
   h+='<div class="row"><button type="button" class="btn gold" data-ta="add">Add to outline</button></div>'}}
 return h}
function tRefresh(){const t=tSheetEl();const card=t.querySelector('.tcard');if(!card)return;card.innerHTML='<button type="button" class="tx" data-tx aria-label="Close">'+XG+'</button>'+addHtml()}
function tAdd(){const P=PICK,O=outs(),o=O.find(z=>z.id===P.oid);if(!o)return;if(!o.p.length)o.p.push({h:'',r:[]});const pi=Math.min(P.pi||0,o.p.length-1),pt=o.p[pi];
 const ref=P.b+'.'+P.c+'.'+P.v+(P.v2>P.v?'-'+P.v2:'');const mm=metaOf(pt);pt.r.push(ref);const m={tr:P.tr};if(P.x)m.x=P.x;mm.push(m);pt.m=mm;saveOuts(O);
 ssSet(TLAST,{oid:o.id,pi});ssSet(TACT,{id:o.id,i:pi,j:pt.r.length-1});
 tClose();const sh=document.getElementById('sheet');const Y=PICK.y,H0=PICK.h;const keep=()=>{if(location.hash===H0)scrollTo(0,Y)};if(sh&&!sh.hidden&&history.state&&history.state.panel){addEventListener('popstate',()=>{keep();setTimeout(keep,80);setTimeout(keep,300)},{once:true});history.back()}else if(sh&&!sh.hidden){sh.hidden=true;sh.innerHTML=''}setTimeout(keep,400)
 C.toast('Added '+labelR(ref)+' ('+P.tr.toUpperCase()+') to Point '+(pi+1));tBars()}
function readerBars(){document.querySelectorAll('.tbar').forEach(x=>x.remove());document.body.classList.remove('tbaron');
 if(!/^#\/read\//.test(location.hash||''))return;const R=ssGet(TRET),A=ssGet(TACT);const O=outs();let h='';
 if(R&&O.some(o=>o.id===R.id)){const o=O.find(z=>z.id===R.id);h='<a class="tbar tback" href="#/outline/'+R.id+'" data-tback="1">‹ Back to outline: '+E(o.t||'Untitled outline')+'</a>'}
 else if(A&&O.some(o=>o.id===A.id)){const o=O.find(z=>z.id===A.id);h='<a class="tbar tchip" href="#/outline/'+A.id+'" data-tback="2">Outline: '+E(o.t||'Untitled outline')+'</a>'}
 if(h){document.body.insertAdjacentHTML('beforeend',h);document.body.classList.add('tbaron')}}
function tBars(){setTimeout(readerBars,60)}
function hlRange(r){const p=parseR(r);document.querySelectorAll('#view .v.thl').forEach(x=>x.classList.remove('thl'));if(!location.hash.startsWith('#/read/'+p.b+'/'+p.c))return;document.querySelectorAll('#view .v').forEach(el=>{const n=+el.dataset.v;if(p.c2===p.c?n>=p.v&&n<=p.v2:n>=p.v)el.classList.add('thl')})}
function goPassage(id,i,j,r){ssSet(TRET,{id,i,j,y:scrollY,back:false});ssSet(TACT,{id,i,j});location.hash='#/read/'+refHref(r);setTimeout(()=>{readerBars();hlRange(r)},350);setTimeout(()=>hlRange(r),900)}
function hookDrag(){let D=null;
 document.addEventListener('pointerdown',e=>{const h=e.target.closest('.tdrag');if(!h)return;e.preventDefault();const sec=h.closest('.outlinep');const id=(location.hash.split('/')[2]||'');D={kind:h.dataset.drag,i:+h.dataset.i,j:+h.dataset.j,id,el:h.closest(h.dataset.drag==='p'?'.opt':'.opass')};D.el.classList.add('tdragging');try{h.setPointerCapture(e.pointerId)}catch(x){}});
 document.addEventListener('pointermove',e=>{if(!D)return;e.preventDefault();document.querySelectorAll('.tdrop').forEach(x=>x.classList.remove('tdrop'));const t=document.elementFromPoint(e.clientX,e.clientY);const tgt=t&&t.closest(D.kind==='p'?'.opt':'.opass, .opt');if(tgt)tgt.classList.add('tdrop')},{passive:false});
 const end=e=>{if(!D)return;const d=D;D=null;document.querySelectorAll('.tdragging,.tdrop').forEach(x=>x.classList.remove('tdragging','tdrop'));const t=document.elementFromPoint(e.clientX,e.clientY);if(!t)return;const O=outs(),o=O.find(z=>z.id===d.id);if(!o)return;
  if(d.kind==='p'){const tgt=t.closest('.opt');if(!tgt)return;const to=+tgt.dataset.i;if(to===d.i||!o.p[to])return;const [pt]=o.p.splice(d.i,1);o.p.splice(to,0,pt)}
  else{const tp=t.closest('.opass'),topt=t.closest('.opt');if(!topt)return;const to=+topt.dataset.i;let k=tp?+tp.dataset.j:o.p[to].r.length;const src=o.p[d.i];if(!src)return;const mm=metaOf(src);const r=src.r.splice(d.j,1)[0],m=mm.splice(d.j,1)[0];src.m=mm;if(to===d.i&&k>d.j)k--;const dm=metaOf(o.p[to]);if(to===d.i&&k===d.j){src.r.splice(d.j,0,r);mm.splice(d.j,0,m);return}o.p[to].r.splice(k,0,r);dm.splice(k,0,m);o.p[to].m=dm}
  saveOuts(O);outline(d.id)};
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',()=>{if(D){D.el.classList.remove('tdragging');D=null}});
}
function hookTeachP0(){hookDrag();
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-tx]')){e.preventDefault();if(history.state&&history.state.tsheet)history.back();else tClose();return}
  const ta=e.target.closest('[data-ta]');if(ta){e.preventDefault();const a=ta.dataset.ta;
   if(a==='oid'){PICK.oid=ta.dataset.v;PICK.pi=null;tRefresh()}
   if(a==='pi'){PICK.pi=+ta.dataset.v;tRefresh()}
   if(a==='newo'){const O=outs();const o={id:Date.now().toString(36),t:'',p:[{h:'',r:[]}]};O.push(o);saveOuts(O);PICK.oid=o.id;PICK.pi=0;tRefresh()}
   if(a==='newp'){const O=outs(),o=O.find(z=>z.id===PICK.oid);if(o){o.p.push({h:'',r:[]});saveOuts(O);PICK.pi=o.p.length-1;tRefresh()}}
   if(a==='add')tAdd();return}
  const tx=e.target.closest('[data-txr]');if(tx){e.preventDefault();e.stopPropagation();const A=ssGet(TACT),O=outs(),o=A&&O.find(z=>z.id===A.id);const pt=o&&o.p[A.i];if(!pt||!pt.r[A.j]){C.toast('Open a passage from an outline first');return}const mm=metaOf(pt);mm[A.j]=mm[A.j]||{};mm[A.j].xr=(mm[A.j].xr||[]).concat([tx.dataset.txr]).slice(0,12);pt.m=mm;saveOuts(O);tx.textContent='Added';tx.disabled=true;C.toast('Added '+labelR(tx.dataset.txr)+' under '+labelR(pt.r[A.j]));return}
  const ad=e.target.closest('[data-tadd]');if(ad){e.preventDefault();const [b,c,v,tr,v2,x]=JSON.parse(ad.dataset.tadd);addSheet(b,+c,+v,tr,v2?+v2:0,x||'');return}
  const g=e.target.closest('a[data-tgo]');if(g){e.preventDefault();e.stopPropagation();const [id,i,j]=g.dataset.tgo.split('|');const r=g.getAttribute('href').replace(/^#\/read\//,'').replace(/\//g,'.');const o=outs().find(z=>z.id===id);const rr=o&&o.p[+i]&&o.p[+i].r[+j];goPassage(id,+i,+j,g.classList.contains('oplink')&&rr?rr:r);return}
  const tb=e.target.closest('[data-tback]');if(tb){const R=ssGet(TRET);if(tb.dataset.tback==='1'&&R){R.back=true;ssSet(TRET,R)}else{const A=ssGet(TACT);if(A)ssSet(TRET,{id:A.id,i:A.i,j:A.j,y:0,back:true})}return}
  const spv=e.target.closest('.splitp .spv');SPTR=null;if(spv){const pn=spv.closest('.spane');SPTR=SP[pn.dataset.k]==='bsb'?'bsb':'kjv'}
 },true);
 document.addEventListener('change',e=>{const t=e.target;
  if(t.matches('[data-ts]')){const k=+t.value;if(t.dataset.ts==='v'){PICK.v=k;if(PICK.v2<k)PICK.v2=k}else PICK.v2=Math.max(k,PICK.v);tRefresh();return}
  if(t.matches('select[data-mv]')&&t.value!==''){const [i,j]=t.dataset.mv.split('-').map(Number);const O=outs(),o=O.find(z=>z.id===t.dataset.id);const to=+t.value;if(o&&o.p[i]&&o.p[to]&&to!==i){const pt=o.p[i],mm=metaOf(pt);const r=pt.r.splice(j,1)[0],m=mm.splice(j,1)[0];pt.m=mm;o.p[to].r.push(r);metaOf(o.p[to]).push(m);saveOuts(O);outline(o.id)}}});
 const sh=document.getElementById('sheet');if(sh)new MutationObserver(()=>decorateSheet()).observe(sh,{childList:true,subtree:true});
 addEventListener('hashchange',()=>{tBars();if(tsheet&&!tsheet.hidden&&!(history.state&&history.state.tsheet)){}});
 /* selection action bar (P1) */
 let selT=0;document.addEventListener('selectionchange',()=>{clearTimeout(selT);selT=setTimeout(selBar,350)});
}
function decorateSheet(){const sh=document.getElementById('sheet');if(!sh||sh.hidden)return;const body=sh.querySelector('.sbody');if(!body||body.querySelector('[data-tadd]'))return;const q=body.querySelector('.vq');if(!q||!sh.dataset.key)return;const [b,c,v]=sh.dataset.key.split('.');if(!C.bm(b))return;const eb=(body.querySelector('.eyebrow')||{}).textContent||'';const tr=SPTR||(/BSB\s*$/.test(eb)?'bsb':'kjv');if(SPTR){const eb2=body.querySelector('.eyebrow');if(eb2)eb2.textContent=eb2.textContent.replace(/\b(KJV|BSB)\s*$/,SPTR.toUpperCase())}SPTR=null;
 const d=document.createElement('div');d.className='row l taddrow';d.innerHTML='<button type="button" class="btn" data-tadd=\''+JSON.stringify([b,+c,+v,tr]).replace(/'/g,'&#39;')+'\'>Add to teaching outline</button>';q.insertAdjacentElement('afterend',d);
 /* cross-reference list: add as cross-reference (P1) */
 const A=ssGet(TACT),O=outs(),o=A&&O.find(z=>z.id===A.id);const pt=o&&o.p[A.i];if(!pt||!pt.r[A.j])return;
 const box=body.querySelector('.xrefs');if(!box)return;
 const deco=()=>{const list=[...box.querySelectorAll('a.xr[href^="#/read/"]')];if(!list.length||box.querySelector('[data-txr]'))return;list.forEach(a=>{const m=/^#\/read\/([^\/]+)\/(\d+)\/(\d+)/.exec(a.getAttribute('href'));if(!m)return;const bt=document.createElement('button');bt.type='button';bt.className='btn sm txr';bt.dataset.txr=m[1]+'.'+m[2]+'.'+m[3];bt.textContent='Add as cross-reference';a.insertAdjacentElement('afterend',bt)});const note=document.createElement('p');note.className='dim tiny txrn';note.textContent='Cross-references are added under '+labelR(pt.r[A.j])+' in “'+(o.t||'Untitled outline')+'”, Point '+(A.i+1)+'.';box.insertAdjacentElement('beforebegin',note)};
 deco();new MutationObserver(deco).observe(box,{childList:true})}
function splitAdd(pn,btn){const sh=C.view.querySelector('.spsheet');if(!sh||sh.hidden||sh.querySelector('[data-tadd]'))return;const k=pn.dataset.k,b=pn.dataset.b,c=+pn.dataset.c,v=+btn.dataset.vn;const tr=SP[k]==='bsb'?'bsb':'kjv';const d=document.createElement('div');d.className='row l taddrow';d.innerHTML='<button type="button" class="btn" data-tadd=\''+JSON.stringify([b,c,v,tr])+'\'>Add to teaching outline</button>';sh.appendChild(d)}
function selBar(){const old=document.getElementById('tselbar');const s=getSelection();if(!s||s.isCollapsed||!/^#\/read\//.test(location.hash||'')){if(old)old.remove();return}
 const txt=s.toString().replace(/\s+/g,' ').trim();if(txt.length<2){if(old)old.remove();return}
 const vs=[s.anchorNode,s.focusNode].map(n=>{const el=n&&(n.nodeType===1?n:n.parentElement);return el&&el.closest('#view .v[data-v]')}).filter(Boolean);if(!vs.length){if(old)old.remove();return}
 const ns=vs.map(x=>+x.dataset.v),v1=Math.min(...ns),v2=Math.max(...ns);const m=/^#\/read\/([^\/]+)\/(\d+)/.exec(location.hash);if(!m)return;
 const tr=C.trans==='bsb'?'bsb':'kjv';const rc=s.getRangeAt(0).getBoundingClientRect();
 const bar=old||document.createElement('div');bar.id='tselbar';bar.innerHTML='<button type="button" class="btn sm gold" data-tadd=\''+JSON.stringify([m[1],+m[2],v1,tr,v2,txt.slice(0,300)]).replace(/'/g,'&#39;')+'\'>Add to teaching outline</button>';
 if(!old)document.body.appendChild(bar);bar.style.left=Math.max(8,Math.min(innerWidth-220,rc.left))+'px';bar.style.top=Math.max(56,rc.top-48)+'px'}
export function initTeach(ctx){C=ctx;hookPreview();loadEdition();hookTeachP0();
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
