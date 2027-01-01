/* Subtle scarab bug-report button and local-first batch reporting.
   Uses Bezalel's scarab graphic, icons/scarab.svg. */
const SCARAB_IMG='<img src="icons/scarab.svg" alt="" width="20" height="20" decoding="async">';
const CATS=['Historical accuracy','Graphic','UI','Other'];
const DB_NAME='lw-bug-reports',STORE_NAME='reports',LS_KEY='lw.bugReports';
const SUB_KEY='__bug_submission',CLIENT_KEY='lw.bugClient',RATE_KEY='lw.bugSendRate';
const MAX_IMAGE=1500000,MAX_BATCH=4000000,MAX_BATCH_REPORTS=10;
const RATE_MAX=10,RATE_WINDOW=10*60*1000;

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=p=>p+'-'+Date.now().toString(36)+'-'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2));
const memory=new Map();
let useMemory=false;

function timed(promise,ms,label){
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_,no)=>{timer=setTimeout(()=>{const e=new Error(label+' timed out');e.code='timeout';no(e)},Math.max(1,ms))})
  ]).finally(()=>clearTimeout(timer));
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));

function openDB(){
  return new Promise((ok,no)=>{
    if(!('indexedDB' in window))return no(new Error('no idb'));
    let done=false;
    const fail=e=>{if(done)return;done=true;clearTimeout(timer);no(e||new Error('storage unavailable'))};
    const timer=setTimeout(()=>fail(new Error('Saved reports timed out')),5000);
    let r;
    try{r=indexedDB.open(DB_NAME,1)}catch(e){fail(e);return}
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE_NAME))d.createObjectStore(STORE_NAME,{keyPath:'id'})};
    r.onblocked=()=>fail(new Error('Saved reports are blocked'));
    r.onsuccess=()=>{
      const db=r.result;
      if(done){db.close();return}
      done=true;clearTimeout(timer);
      db.onversionchange=()=>db.close();
      ok(db);
    };
    r.onerror=()=>fail(r.error);
  });
}
function storedLocal(){
  try{
    const a=JSON.parse(localStorage.getItem(LS_KEY)||'[]');
    return new Map((Array.isArray(a)?a:[]).filter(r=>r&&r.id).map(r=>[r.id,r]));
  }catch(_){return new Map()}
}

/* Read and change the whole report store in one transaction. */
async function mutateStore(fn){
  let db;
  try{db=await openDB()}catch(e){
    useMemory=true;
  }
  if(db){
    let tx,timer;
    try{
      return await new Promise((ok,no)=>{
        tx=db.transaction(STORE_NAME,'readwrite');
        const st=tx.objectStore(STORE_NAME);
        let result;
        timer=setTimeout(()=>{try{tx.abort()}catch(_){}no(new Error('Saving reports timed out'))},6000);
        const rq=st.getAll();
        rq.onsuccess=()=>{
          try{
            const before=new Map((rq.result||[]).map(r=>[r.id,JSON.stringify(r)]));
            const map=new Map((rq.result||[]).map(r=>[r.id,r]));
            result=fn(map);
            for(const [id,r] of map)if(before.get(id)!==JSON.stringify(r))st.put(r);
            for(const id of before.keys())if(!map.has(id))st.delete(id);
          }catch(e){try{tx.abort()}catch(_){}no(e)}
        };
        tx.oncomplete=()=>ok(result);
        tx.onerror=()=>no(tx.error||new Error('storage error'));
        tx.onabort=()=>no(tx.error||new Error('storage aborted'));
      });
    }finally{clearTimeout(timer);db.close()}
  }
  const map=storedLocal();
  for(const [k,v] of memory)if(!map.has(k))map.set(k,v);
  const result=fn(map);
  try{
    localStorage.setItem(LS_KEY,JSON.stringify([...map.values()]));
    memory.clear();
  }catch(_){
    memory.clear();for(const [k,v] of map)memory.set(k,v);
  }
  return result;
}

async function migrateLocal(){
  const legacy=storedLocal();
  for(const [k,v] of memory)if(!legacy.has(k))legacy.set(k,v);
  if(!legacy.size)return;
  let db=await openDB();db.close();
  await mutateStore(m=>{
    // IndexedDB is authoritative; keep every additional fallback or legacy report.
    for(const [id,r] of legacy){
      if(!m.has(id))m.set(id,r);
      else if(id===SUB_KEY){
        const current=m.get(id);
        if(!current||!Array.isArray(current.ids))m.set(id,r);
      }
    }
  });
  // Do not remove fallback data unless the database is available.
  db=await openDB();db.close();
  localStorage.removeItem(LS_KEY);
  memory.clear();
  useMemory=false;
}

async function dbRows(){
  let db;
  try{db=await openDB()}catch(_){
    const map=storedLocal();
    for(const [k,v] of memory)if(!map.has(k))map.set(k,v);
    return [...map.values()];
  }
  let timer;
  try{
    return await new Promise((ok,no)=>{
      const tx=db.transaction(STORE_NAME,'readonly');
      const rq=tx.objectStore(STORE_NAME).getAll();
      timer=setTimeout(()=>{try{tx.abort()}catch(_){}no(new Error('Reading saved reports timed out'))},5000);
      rq.onsuccess=()=>ok(rq.result||[]);
      rq.onerror=()=>no(rq.error||new Error('storage error'));
      tx.onabort=()=>no(tx.error||new Error('storage aborted'));
    });
  }finally{clearTimeout(timer);db.close()}
}
async function allRows(){
  const rows=await dbRows();
  const map=new Map(rows.map(r=>[r.id,r]));
  for(const [k,v] of storedLocal())if(!map.has(k))map.set(k,v);
  for(const [k,v] of memory)if(!map.has(k))map.set(k,v);
  return [...map.values()];
}
const isReport=r=>r&&!r.kind&&r.id!==SUB_KEY;
async function listReports(){
  return (await allRows()).filter(isReport).sort((a,b)=>(a.ts||0)-(b.ts||0));
}

function loadImage(url){
  return new Promise((ok,no)=>{
    if(!url){no(new Error('image missing'));return}
    const im=new Image();let done=false;
    const finish=e=>{if(done)return;done=true;clearTimeout(timer);im.onload=im.onerror=null;if(e){try{im.removeAttribute('src')}catch(_){}no(e)}else ok(im)};
    const timer=setTimeout(()=>finish(new Error('Screenshot timed out')),5000);
    im.onload=()=>finish();im.onerror=()=>finish(new Error('image'));
    try{im.src=url}catch(e){finish(e)}
  });
}
function fallbackImage(text){
  const cv=document.createElement('canvas');cv.width=800;cv.height=450;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#0a0c12';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.fillStyle='#efe6d2';ctx.font='24px sans-serif';
  ctx.fillText('Screenshot unavailable',40,70);
  ctx.font='20px sans-serif';
  const words=String(text||'').split(/\s+/);let line='',y=120;
  for(const w of words){
    const next=line?line+' '+w:w;
    if(ctx.measureText(next).width>720){ctx.fillText(line,40,y,720);line=w;y+=30;if(y>420)break}
    else line=next;
  }
  if(y<=420&&line)ctx.fillText(line,40,y,720);
  return cv.toDataURL('image/png');
}
function imageBytes(url){
  if(!url||!url.includes(','))return 0;
  const b=url.slice(url.indexOf(',')+1);
  return Math.floor(b.length*3/4)-(b.endsWith('==')?2:b.endsWith('=')?1:0);
}
async function fitImage(url){
  if(url&&/^data:image\/(png|jpeg|webp);base64,/.test(url)&&imageBytes(url)<=MAX_IMAGE)return url;
  const im=await loadImage(url);
  let w=im.naturalWidth,h=im.naturalHeight;
  const cv=document.createElement('canvas');
  for(let i=0;i<16;i++){
    cv.width=Math.max(1,Math.round(w));cv.height=Math.max(1,Math.round(h));
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#0a0c12';ctx.fillRect(0,0,cv.width,cv.height);
    ctx.drawImage(im,0,0,cv.width,cv.height);
    let out=cv.toDataURL('image/png');
    if(imageBytes(out)<=MAX_IMAGE)return out;
    if(i===0){
      out=cv.toDataURL('image/webp',.88);
      if(out.startsWith('data:image/webp')&&imageBytes(out)<=MAX_IMAGE)return out;
      for(const q of [.88,.75,.6]){
        out=cv.toDataURL('image/jpeg',q);
        if(imageBytes(out)<=MAX_IMAGE)return out;
      }
    }
    w*=.75;h*=.75;
  }
  throw new Error('image too large');
}
async function thumbnail(url){
  try{
    const im=await loadImage(url),cv=document.createElement('canvas');
    const k=Math.min(1,120/Math.max(im.naturalWidth,im.naturalHeight));
    cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
    return cv.toDataURL('image/jpeg',.75);
  }catch(_){return ''}
}

function rrect(ctx,x,y,w,h,r){
  const rr=Math.min(r||0,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr,y);
  ctx.arcTo(x+w,y,x+w,y+h,rr);
  ctx.arcTo(x+w,y+h,x,y+h,rr);
  ctx.arcTo(x,y+h,x,y,rr);
  ctx.arcTo(x,y,x+w,y,rr);
  ctx.closePath();
}

function drawImgFit(ctx,img,r,fit){
  const iw=img.naturalWidth,ih=img.naturalHeight;
  if(!iw||!ih||r.width<=0||r.height<=0)return;
  ctx.save();
  ctx.beginPath();ctx.rect(r.left,r.top,r.width,r.height);ctx.clip();
  if(fit==='cover'||fit==='contain'){
    const sc=fit==='cover'?Math.max(r.width/iw,r.height/ih):Math.min(r.width/iw,r.height/ih);
    const dw=iw*sc,dh=ih*sc,dx=r.left+(r.width-dw)/2,dy=r.top+(r.height-dh)/2;
    ctx.drawImage(img,dx,dy,dw,dh);
  }else{
    ctx.drawImage(img,r.left,r.top,r.width,r.height);
  }
  ctx.restore();
}

/* Lightweight self-contained viewport capture (CSP-safe, captures live scene canvases + DOM) */
function captureScreen(basic=false){
  const W=Math.max(1,window.innerWidth),H=Math.max(1,window.innerHeight);
  const dpr=Math.min(window.devicePixelRatio||1,1.5);
  const cv=document.createElement('canvas');
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const ctx=cv.getContext('2d');
  ctx.scale(dpr,dpr);
  const bodyBg=getComputedStyle(document.body).backgroundColor;
  ctx.fillStyle=(bodyBg&&bodyBg!=='rgba(0, 0, 0, 0)'&&bodyBg!=='transparent')?bodyBg:'#0a0c12';
  ctx.fillRect(0,0,W,H);

  const skip=el=>!el||el.id==='bugbtn'||el.id==='bugpanel'||el.id==='toast'||el.hidden;
  const vis=el=>{
    if(skip(el))return false;
    const cs=getComputedStyle(el);
    if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)<=0.01)return false;
    return cs;
  };

  const paintNode=el=>{
    const cs=vis(el);
    if(!cs)return;
    const r=el.getBoundingClientRect();
    const inView=r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<H&&r.left<W;
    if(inView){
      const bg=cs.backgroundColor;
      const bw=parseFloat(cs.borderTopWidth)||0;
      const br=parseFloat(cs.borderTopLeftRadius)||0;
      if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent'){
        ctx.save();
        ctx.globalAlpha=Math.min(1,parseFloat(cs.opacity)||1);
        ctx.fillStyle=bg;
        rrect(ctx,r.left,r.top,r.width,r.height,br);
        ctx.fill();
        ctx.restore();
      }
      if(bw>0&&cs.borderTopStyle!=='none'&&cs.borderTopColor&&cs.borderTopColor!=='rgba(0, 0, 0, 0)'){
        ctx.save();
        ctx.globalAlpha=Math.min(1,parseFloat(cs.opacity)||1);
        ctx.strokeStyle=cs.borderTopColor;
        ctx.lineWidth=bw;
        rrect(ctx,r.left+bw/2,r.top+bw/2,Math.max(0,r.width-bw),Math.max(0,r.height-bw),br);
        ctx.stroke();
        ctx.restore();
      }
      const tag=el.tagName;
      if(tag==='CANVAS'){
        if(!basic)try{ctx.drawImage(el,r.left,r.top,r.width,r.height)}catch(_){}
      }else if(!basic&&tag==='IMG'&&el.complete&&el.naturalWidth>0){
        try{drawImgFit(ctx,el,r,cs.objectFit)}catch(_){}
      }
    }
    for(const ch of el.childNodes){
      if(ch.nodeType===1){
        paintNode(ch);
      }else if(ch.nodeType===3){
        const txt=ch.nodeValue;
        if(!txt||!txt.trim())continue;
        const range=document.createRange();
        range.selectNodeContents(ch);
        const rects=range.getClientRects();
        if(!rects.length)continue;
        const first=rects[0];
        if(first.bottom<0||first.top>H||first.right<0||first.left>W)continue;
        ctx.save();
        ctx.globalAlpha=Math.min(1,parseFloat(cs.opacity)||1);
        ctx.fillStyle=cs.color||'#efe6d2';
        ctx.font=(cs.fontStyle||'normal')+' '+(cs.fontWeight||'400')+' '+(cs.fontSize||'14px')+' '+(cs.fontFamily||'sans-serif');
        ctx.textBaseline='top';
        const words=txt.replace(/\s+/g,' ').trim();
        if(rects.length===1){
          ctx.fillText(words,first.left,first.top,Math.max(10,r.width||W));
        }else{
          const lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3||18;
          const maxW=Math.max(20,r.width||W-first.left-8);
          let line='',y=first.top,x=first.left;
          for(const w of words.split(' ')){
            const test=line?line+' '+w:w;
            if(ctx.measureText(test).width>maxW&&line){
              ctx.fillText(line,x,y);line=w;y+=lh;x=r.left;
              if(y>H)break;
            }else line=test;
          }
          if(line&&y<=H)ctx.fillText(line,x,y);
        }
        ctx.restore();
      }
    }
  };

  for(const ch of document.body.children){
    if(!skip(ch)&&ch.tagName!=='SCRIPT'&&ch.tagName!=='STYLE')paintNode(ch);
  }
  try{return cv.toDataURL('image/png')}
  catch(e){
    if(!basic){try{return captureScreen(true)}catch(_){}}
    return fallbackImage('The screen could not be captured.');
  }finally{cv.width=0;cv.height=0}
}

function dataUrlToBlob(url){
  const parts=url.split(','),mime=(parts[0].match(/:(.*?);/)||[])[1]||'image/png';
  const bin=atob(parts[1]||''),arr=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
  return new Blob([arr],{type:mime});
}

function triggerDownload(blob,name){
  const u=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000);
}


let closeFn=null;
export function closeBug(fromPop){if(closeFn)closeFn(fromPop)}

async function getEndpoint(){
  try{return await timed(readEndpoint(),6000,'Report settings')}
  catch(_){
    try{
      const cached=localStorage.getItem('lw.bugEndpoint')||'';
      const u=new URL(cached,location.href);
      if(cached&&(u.protocol==='https:'||(u.protocol==='http:'&&u.origin===location.origin)))return u.href;
    }catch(__){}
    return '';
  }
}
async function readEndpoint(){
  let endpoint='';
  try{
    const r=await fetch('config/bugsend.json',{cache:'no-store'});
    if(!r.ok)return '';
    const c=await r.json();
    endpoint=c&&typeof c.endpoint==='string'?c.endpoint.trim():'';
    try{localStorage.setItem('lw.bugEndpoint',endpoint)}catch(_){}
  }catch(_){
    try{endpoint=localStorage.getItem('lw.bugEndpoint')||''}catch(__){}
  }
  try{
    if(!endpoint)return '';
    const u=new URL(endpoint,location.href);
    if(u.protocol==='https:'||(u.protocol==='http:'&&u.origin===location.origin))return u.href;
  }catch(_){}
  return '';
}
function clientId(){
  try{
    let id=localStorage.getItem(CLIENT_KEY);
    if(!id||!/^[A-Za-z0-9_-]{8,100}$/.test(id)){id=uid('client');localStorage.setItem(CLIENT_KEY,id)}
    return id;
  }catch(_){return sessionClient}
}
const sessionClient=uid('client');
let memoryRate=[];
function takeRate(){
  const now=Date.now();
  let a=memoryRate;
  try{a=JSON.parse(localStorage.getItem(RATE_KEY)||'[]')}catch(_){}
  if(!Array.isArray(a))a=[];
  a=a.filter(t=>typeof t==='number'&&t>now-RATE_WINDOW&&t<=now);
  if(a.length>=RATE_MAX)return Math.max(1000,Math.min(...a)+RATE_WINDOW-now);
  a.push(now);memoryRate=a;
  try{localStorage.setItem(RATE_KEY,JSON.stringify(a))}catch(_){}
  return 0;
}

export function initBug({I,toast,pushPanel,dropPanel,build,scene}){
  if(document.getElementById('bugbtn'))return;
  const btn=document.createElement('button');
  btn.id='bugbtn';btn.type='button';
  btn.setAttribute('aria-label','Submit bug report');btn.title='Submit bug report';
  btn.innerHTML=SCARAB_IMG+'<span class="bugbadge" hidden></span>';
  document.body.appendChild(btn);

  const panel=document.createElement('div');
  panel.id='bugpanel';panel.hidden=true;
  document.body.appendChild(panel);

  let savedY=0,wasPlaying=false,curShot='',curMeta=null,curCat='UI';
  let strokes=[],drawing=false,baseImage=null,annotationReady=Promise.resolve();
  let sending=null,retryTimer=null,adding=false,noteWrites=Promise.resolve(),message='';

  let openSeq=0;
  const itemStates=new Map();
  const close=(fromPop)=>{
    if(panel.hidden)return;
    openSeq++;
    panel.hidden=true;panel.innerHTML='';
    curShot='';baseImage=null;strokes=[];drawing=false;
    annotationReady=Promise.resolve();
    document.body.classList.remove('bugon');
    window.scrollTo(0,savedY);
    if(wasPlaying){wasPlaying=false;try{const sc=scene&&scene();if(sc&&sc.resume)sc.resume()}catch(_){}}
    if(!fromPop)dropPanel();
  };
  closeFn=close;

  const exportAll=async()=>{
    await noteWrites;
    const rows=await listReports();
    if(!rows.length){toast('No queued reports to export');return}
    const parts=rows.map((r,i)=>'<section><h2>'+(i+1)+'. '+esc(r.category||'Other')+'</h2>'+
      '<p>'+esc(new Date(r.ts).toLocaleString())+' · '+esc(r.build||'unknown')+' · '+esc(r.route||'')+' ('+esc(r.viewport||'')+')</p>'+
      '<p>'+esc(r.note||'(no note)')+'</p>'+
      (r.screenshot?'<img src="'+esc(r.screenshot)+'" alt="Screenshot for report '+(i+1)+'">':'')+'</section>').join('');
    const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Living Word bug reports</title><style>body{font-family:sans-serif;max-width:800px;margin:auto;padding:16px}img{max-width:100%}section{border-bottom:1px solid #ccc;padding:12px 0}</style></head><body><h1>Living Word bug reports</h1>'+parts+'</body></html>';
    triggerDownload(new Blob([html],{type:'text/html'}),'living-word-bug-reports-'+Date.now()+'.html');
    toast('Queue exported');
  };

  let renderSeq=0;
  const renderSaved=async(force=false)=>{
    const seq=++renderSeq;
    const all=await allRows();
    if(seq!==renderSeq)return;
    const rows=all.filter(isReport).sort((a,b)=>(a.ts||0)-(b.ts||0));
    const sub=all.find(r=>r.id===SUB_KEY);
    const history=all.filter(r=>r.kind==='history').sort((a,b)=>b.ts-a.ts);
    const n=rows.length,badge=btn.querySelector('.bugbadge');
    badge.hidden=!n;badge.textContent=n>99?'99+':String(n);
    btn.setAttribute('aria-label','Submit bug report'+(n?', '+n+' queued':''));
    if(panel.hidden)return;
    const add=panel.querySelector('[data-bug=add]'),submit=panel.querySelector('[data-bug=submit]');
    if(add)add.disabled=adding;
    if(submit){
      submit.textContent=sub&&sub.failed&&!sending?'Retry sending ('+n+')':'Create & submit report ('+n+')';
      submit.disabled=!n||!!sending||adding;
    }
    const status=panel.querySelector('#bugstatus');
    if(status)status.textContent=sending?(message&&(message.startsWith('Could not send')||message.startsWith('Send failed'))?message:'Sending…'):message||(sub&&sub.failed?'Send failed: '+(sub.lastError||'Could not send reports')+'. Your reports are saved.':sub?'Queued · waiting to send':'');
    const box=panel.querySelector('#bugsaved');
    if(!box)return;
    const subIds=sub&&Array.isArray(sub.ids)?sub.ids:[];
    const signature=JSON.stringify([rows.map(r=>[r.id,r.thumb?1:0]),sub&&sub.batchId,sub&&sub.done,sub&&sub.failed,history.map(h=>h.id),!!sending,[...itemStates]]);
    if(!force&&box.dataset.signature===signature)return;
    const active=document.activeElement;
    const focusId=active&&box.contains(active)&&active.dataset.note;
    const sel=focusId?[active.selectionStart,active.selectionEnd]:null;
    const menuOpen=!!box.querySelector('.bugmenu[open]');
    box.innerHTML='<div class="buglist"><div class="buglisthead"><strong>Queue ('+n+')</strong>'+
      '<details class="bugmenu"><summary aria-label="Queue menu">⋯</summary><button type="button" class="btn sm" data-bug="export"'+(n?'':' disabled')+'>Export queue</button></details></div>'+
      (n?rows.map(r=>{
        const locked=subIds.includes(r.id);
        let itemState=itemStates.get(r.id)||(locked?'Queued':'');
        if(locked&&Array.isArray(sub.chunks)&&Array.isArray(sub.done)&&sub.chunks.some((c,i)=>Array.isArray(c)&&c.includes(r.id)&&sub.done.includes(i)))itemState='Sent ✓';
        return '<div class="bugrow" data-report="'+esc(r.id)+'">'+
          (r.thumb||r.screenshot?'<img class="bugthumb" src="'+esc(r.thumb||r.screenshot)+'" alt="Report screenshot">':'<span class="bugthumb"></span>')+
          '<div class="bugentry"><div class="bugmeta">'+esc(r.category||'Other')+' · '+esc(r.route||'')+(locked?' · <span class="bugqueued" data-state="'+esc(itemState)+'">'+esc(itemState)+'</span>':'')+'</div>'+
          '<textarea class="bugnote bugrownote" data-note="'+esc(r.id)+'" rows="1" maxlength="800" aria-label="Edit note" placeholder="(no note)"'+(locked?' readonly':'')+'>'+esc(r.note||'')+'</textarea>'+
          '<span class="bugnonote"'+(r.note?' hidden':'')+'>(no note)</span></div>'+
          '<button type="button" class="btn sm bugdel" data-bug="del" data-id="'+esc(r.id)+'" aria-label="Delete report"'+(locked?' disabled':'')+'>Delete</button></div>';
      }).join(''):'<p class="dim tiny bugempty">No reports queued.</p>')+
      (history.length?'<div class="bughistory">'+history.slice(0,5).map(h=>'<div class="bugsent" data-batch="'+esc(h.batchId)+'">Sent ✓ '+h.count+' report'+(h.count===1?'':'s')+' · '+esc(new Date(h.ts).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))+'</div>').join('')+'</div>':'')+
      '</div>';
    box.dataset.signature=signature;
    if(menuOpen)box.querySelector('.bugmenu').open=true;
    if(focusId){
      const el=[...box.querySelectorAll('[data-note]')].find(x=>x.dataset.note===focusId);
      if(el){el.focus();try{el.setSelectionRange(sel[0],sel[1])}catch(_){}}
    }
  };
  const refresh=(force=false)=>renderSaved(force).catch(()=>{});

  const schedule=delay=>{
    clearTimeout(retryTimer);retryTimer=null;
    retryTimer=setTimeout(()=>{retryTimer=null;void flush()},Math.max(1000,delay));
  };

  const payloadFor=(r)=>({
    id:r.id,
    ts:validDate(r.ts)||validDate(r.createdAt)||new Date().toISOString(),
    build:String(r.build||build||'unknown').slice(0,100),
    route:String(r.route||'#/').slice(0,2000),
    viewport:/^\d{1,5}x\d{1,5}$/.test(String(r.viewport||''))?String(r.viewport):window.innerWidth+'x'+window.innerHeight,
    category:CATS.includes(r.category)?r.category:'Other',
    note:String(r.note||'').trim().slice(0,800),
    screenshot:r.screenshot||''
  });
  const validDate=v=>{try{if(v==null||v==='')return '';const d=new Date(v);return isNaN(d.getTime())?'':d.toISOString()}catch(_){return ''}};
  const bodyFor=(sub,part,reports)=>JSON.stringify({
    version:1,clientId:clientId(),batchId:sub.batchId,part:part+1,parts:sub.chunks.length,
    reports:reports.map(payloadFor)
  });
  const byteSize=s=>new TextEncoder().encode(s).length;

  let activeFlush=null;
  const FLUSH_LIMIT=90000,LOCK_LEASE='lw.bugSendLock';
  const leaseRead=()=>{try{return JSON.parse(localStorage.getItem(LOCK_LEASE)||'null')}catch(_){return null}};
  const leaseWrite=ctx=>{try{localStorage.setItem(LOCK_LEASE,JSON.stringify({id:ctx.id,until:Date.now()+20000}))}catch(_){}};
  const leaseClear=ctx=>{try{const l=leaseRead();if(l&&l.id===ctx.id)localStorage.removeItem(LOCK_LEASE)}catch(_){}};

  const acquireLock=async(ctx)=>{
    const locks=navigator.locks;
    if(!locks||typeof locks.request!=='function')return ()=>{};
    const attempt=(steal,wait)=>new Promise((resolve,reject)=>{
      let settled=false,releaseHold,timer;
      const hold=new Promise(r=>{releaseHold=r});
      const ctl=new AbortController();
      const release=()=>releaseHold();
      const opts=steal?{steal:true}:{signal:ctl.signal};
      timer=setTimeout(()=>{
        if(settled)return;
        settled=true;
        try{ctl.abort()}catch(_){}
        resolve(null);
      },wait);
      try{
        Promise.resolve(locks.request('lw-bug-send',opts,lock=>{
          if(settled||!ctx.active)return;
          settled=true;clearTimeout(timer);
          resolve(release);
          return hold;
        })).catch(e=>{
          clearTimeout(timer);
          if(!settled){settled=true;reject(e)}
        });
      }catch(e){clearTimeout(timer);if(!settled){settled=true;reject(e)}}
    });
    let release=await attempt(false,5000);
    if(!release){
      const lease=leaseRead();
      if(!lease||!lease.until||lease.until<Date.now())release=await attempt(true,3000);
      else release=await attempt(false,5000);
      if(!release){
        const latest=leaseRead();
        if(!latest||!latest.until||latest.until<Date.now())release=await attempt(true,3000);
      }
    }
    if(!release)throw new Error('Another window is sending reports. Try again shortly.');
    if(!ctx.active){release();throw new Error('Sending timed out')}
    return release;
  };

  const prepareSubmission=()=>mutateStore(m=>{
    const reports=[...m.values()].filter(isReport).sort((a,b)=>(Number(a.ts)||0)-(Number(b.ts)||0));
    const present=new Map(reports.map(r=>[r.id,r]));
    let sub=m.get(SUB_KEY);
    if(sub){
      const ids=Array.isArray(sub.ids)?[...new Set(sub.ids)].filter(id=>present.has(id)):[];
      if(!ids.length){m.delete(SUB_KEY);sub=null}
      else{
        const validChunks=Array.isArray(sub.chunks)&&sub.chunks.length&&
          sub.chunks.every(c=>Array.isArray(c)&&c.length&&c.every(id=>present.has(id)))&&
          sub.chunks.flat().length===ids.length&&new Set(sub.chunks.flat()).size===ids.length&&
          sub.chunks.flat().every(id=>ids.includes(id));
        if(!sub.batchId||!ids.length){sub=null}
        else{
          sub={...sub,kind:'submission',ids,
            chunks:validChunks?sub.chunks:null,
            done:validChunks&&Array.isArray(sub.done)?sub.done:[]};
          m.set(SUB_KEY,sub);
        }
      }
    }
    if(!sub){
      const ids=reports.map(r=>r.id);
      if(ids.length){
        sub={id:SUB_KEY,kind:'submission',batchId:uid('batch'),ids,chunks:null,done:[],attempts:0};
        m.set(SUB_KEY,sub);
      }
    }
    return sub||null;
  });

  const errorText=e=>{
    if(!e)return 'Could not send reports.';
    if(e.name==='AbortError'||e.code==='timeout'||/timed out/i.test(e.message||''))return (e.message&&e.message!=='signal is aborted without reason'?e.message:'Sending timed out');
    if(e.message==='offline')return 'You are offline.';
    if(e instanceof TypeError)return 'Network connection failed.';
    return e.message||'Could not send reports.';
  };

  const flushWork=async(ctx)=>{
    const check=()=>{if(!ctx.active)throw Object.assign(new Error('Sending timed out'),{code:'timeout'})};
    const step=async(work,ms,label)=>{
      check();
      const remaining=ctx.deadline-Date.now();
      if(remaining<=0)throw Object.assign(new Error('Sending timed out'),{code:'timeout'});
      const value=await timed(Promise.resolve().then(()=>{check();return work()}),Math.min(ms,remaining),label);
      check();
      return value;
    };
    const save=fn=>step(()=>mutateStore(m=>{check();return fn(m)}),8000,'Saving report queue');
    let sub=null,currentIds=[];
    try{
      try{await step(()=>noteWrites,6000,'Saving notes')}
      catch(e){check();noteWrites=Promise.resolve();throw e}
      try{await step(()=>migrateLocal(),8000,'Restoring saved reports')}
      catch(e){
        check();
        // Keep fallback reports intact; do not send a partial view of the queue.
        if(storedLocal().size||memory.size)throw e;
      }
      sub=await step(()=>{check();return prepareSubmission()},8000,'Reading saved reports');
      if(!sub)return;
      currentIds=sub.ids.slice();
      itemStates.clear();
      for(const id of sub.ids)itemStates.set(id,'Queued');
      if(navigator.onLine===false)throw new Error('offline');
      const endpoint=await step(()=>getEndpoint(),7000,'Report settings');
      if(!endpoint)throw new Error('Report sending is not configured.');

      let all=await step(()=>allRows(),6000,'Reading saved reports');
      let map=new Map(all.filter(isReport).map(r=>[r.id,r]));
      const fittedReports=new Map();
      for(const id of sub.ids){
        const index=sub.chunks?sub.chunks.findIndex(c=>c.includes(id)):-1;
        if(index>=0&&sub.done.includes(index))continue;
        const r=map.get(id);
        if(!r)throw new Error('A saved report is missing.');
        let fitted;
        try{
          fitted=await step(async()=>{
            const out=await fitImage(r.screenshot);
            const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(out||'');
            if(!m||m[2].length%4!==0)throw new Error('Invalid screenshot');
            await loadImage(out);
            return out;
          },8000,'Preparing screenshot');
        }
        catch(e){
          check();
          // Preserve the stored report and send its note if an old image cannot be decoded.
          try{
            if(r.thumb)fitted=await step(()=>fitImage(r.thumb),6000,'Preparing thumbnail');
            else throw e;
          }catch(_){
            check();
            fitted=fallbackImage(r.note||r.route||'');
          }
        }
        fittedReports.set(id,{...r,screenshot:fitted});
      }

      if(!sub.chunks){
        const chunks=[];let current=[];
        const temp={...sub,chunks:Array.from({length:99},()=>[])};
        for(const id of sub.ids){
          const candidate=[...current,id];
          const size=byteSize(bodyFor(temp,0,candidate.map(x=>fittedReports.get(x))));
          if(current.length&&(candidate.length>MAX_BATCH_REPORTS||size>MAX_BATCH)){
            chunks.push(current);current=[id];
          }else current=candidate;
        }
        if(current.length)chunks.push(current);
        sub={...sub,chunks,done:[]};
      }else{
        // An older frozen chunk may exceed current limits or use an oversized image.
        // Keep its partition unless it is actually too large for the receiver.
        const oversized=sub.chunks.some((c,i)=>!sub.done.includes(i)&&
          (c.length>MAX_BATCH_REPORTS||byteSize(bodyFor(sub,i,c.map(id=>fittedReports.get(id))))>MAX_BATCH));
        if(oversized){
          // Only unsent reports may need a new partition; previously sent parts remain recorded.
          const remaining=[];
          sub.chunks.forEach((c,i)=>{if(!sub.done.includes(i))remaining.push(...c)});
          const kept=sub.chunks.filter((c,i)=>sub.done.includes(i));
          let current=[];
          for(const id of remaining){
            const candidate=[...current,id];
            if(current.length&&(candidate.length>MAX_BATCH_REPORTS||byteSize(bodyFor({...sub,chunks:Array.from({length:99},()=>[])},0,candidate.map(x=>fittedReports.get(x))))>MAX_BATCH)){
              kept.push(current);current=[id];
            }else current=candidate;
          }
          if(current.length)kept.push(current);
          const sentCount=sub.done.filter(i=>i<sub.chunks.length).length;
          sub={...sub,chunks:kept,done:Array.from({length:sentCount},(_,i)=>i)};
        }
      }
      sub={...sub,failed:false,lastError:''};
      {const snap=sub;await save(m=>m.set(SUB_KEY,snap));}

      for(let i=0;i<sub.chunks.length;i++){
        if(sub.done.includes(i))continue;
        const ids=sub.chunks[i];currentIds=ids.slice();
        const reports=ids.map(id=>fittedReports.get(id));
        if(reports.some(r=>!r))throw new Error('A saved report is missing.');
        let lastError=null;
        let sent=false;
        for(let attempt=0;attempt<3;attempt++){
          check();
          if(attempt){
            const wait=attempt*1500;
            for(const id of ids)itemStates.set(id,'Retrying ('+(attempt+1)+'/3)');
            message='Could not send: '+errorText(lastError)+' Retrying…';
            void refresh(true);
            await step(()=>delay(wait),wait+1000,'Retry');
          }
          const wait=takeRate();
          if(wait){const e=new Error('Too many reports sent recently.');e.wait=wait;throw e}
          for(const id of ids)itemStates.set(id,attempt?'Sending · attempt '+(attempt+1)+'/3':'Sending…');
          message=attempt?message:'Sending…';
          void refresh(true);
          const ctl=new AbortController();ctx.controllers.add(ctl);
          const timer=setTimeout(()=>ctl.abort(),20000);
          try{
            const data=await step(async()=>{
              const res=await fetch(endpoint,{
                method:'POST',mode:'cors',headers:{'Content-Type':'text/plain;charset=UTF-8'},
                body:bodyFor(sub,i,reports),credentials:'omit',redirect:'follow',cache:'no-store',signal:ctl.signal
              });
              if(!res.ok)throw new Error('The server returned HTTP '+res.status+'.');
              let data;
              try{data=await res.json()}catch(e){
                if(ctl.signal.aborted)throw Object.assign(new Error('Sending timed out'),{code:'timeout'});
                throw new Error('The server returned an unreadable response.');
              }
              return data;
            },20000,'Sending');
            if(!data||data.ok!==true||data.batchId!==sub.batchId||!Array.isArray(data.ids)||
               data.ids.length!==ids.length||ids.some(id=>!data.ids.includes(id))){
              const e=new Error(data&&typeof data.message==='string'&&data.message?'Server: '+data.message.slice(0,160):'The server did not confirm the report.');
              if(data&&data.retryAfter)e.wait=Math.min(600000,Math.max(1000,Number(data.retryAfter)*1000||0));
              if(data&&['invalid_request','invalid_field','invalid_image','too_large','invalid_json','conflict'].includes(data.error))e.permanent=true;
              throw e;
            }
            sent=true;break;
          }catch(e){
            ctl.abort();
            check();
            lastError=e;
            if(e.wait||e.permanent)throw e;
          }finally{
            clearTimeout(timer);ctx.controllers.delete(ctl);
          }
        }
        if(!sent)throw lastError||new Error('Could not send reports.');
        sub={...sub,done:[...sub.done,i]};
        {const snap=sub;await save(m=>m.set(SUB_KEY,snap));}
        for(const id of ids)itemStates.set(id,'Sent ✓');
        void refresh(true);
      }
      const completed=sub;
      await save(m=>{
        for(const id of completed.ids)m.delete(id);
        m.delete(SUB_KEY);
        m.set('history-'+completed.batchId,{
          id:'history-'+completed.batchId,kind:'history',batchId:completed.batchId,
          count:completed.ids.length,ts:Date.now()
        });
        const hs=[...m.values()].filter(r=>r.kind==='history').sort((a,b)=>b.ts-a.ts);
        for(const h of hs.slice(20))m.delete(h.id);
      });
      clearTimeout(retryTimer);retryTimer=null;
      itemStates.clear();
      message='';
      toast('Sent ✓ '+completed.ids.length+' report'+(completed.ids.length===1?'':'s'));
      return true;
    }catch(e){
      if(!ctx.active)return false;
      await recordFailure(ctx,e,currentIds);
      return false;
    }
  };

  const recordFailure=async(ctx,e)=>{
    // Reports remain stored until the receiver confirms them.
    const reason=errorText(e);
    let attempts=1,ids=[];
    try{
      const failed=await timed(mutateStore(m=>{
        const st=m.get(SUB_KEY);
        if(!st){
          const queued=[...m.values()].filter(isReport);
          if(!queued.length)return null;
          const created={id:SUB_KEY,kind:'submission',batchId:uid('batch'),ids:queued.map(r=>r.id),chunks:null,done:[]};
          m.set(SUB_KEY,created);
        }
        const cur=m.get(SUB_KEY);
        const next={...cur,attempts:(cur.attempts||0)+1,failed:true,lastError:reason};
        m.set(SUB_KEY,next);
        return next;
      }),5000,'Saving send status');
      if(failed){attempts=failed.attempts;ids=Array.isArray(failed.ids)?failed.ids:[]}
    }catch(_){}
    for(const id of ids)if(itemStates.get(id)!=='Sent ✓')itemStates.set(id,'Failed');
    let wait=Math.min(300000,5000*Math.pow(2,Math.min(attempts-1,6)));
    if(e&&e.wait)wait=Math.max(wait,e.wait);
    try{
      const a=JSON.parse(localStorage.getItem(RATE_KEY)||'[]').filter(t=>t>Date.now()-RATE_WINDOW);
      if(a.length>=RATE_MAX)wait=Math.max(wait,Math.min(...a)+RATE_WINDOW-Date.now());
    }catch(_){}
    message='Send failed: '+reason.replace(/[.\s]+$/,'')+'. Your reports are saved and will retry automatically.';
    schedule(wait);
  };

  // Reports queued before this version loaded are all sent at startup.
  let drainStartup=false;
  const flush=()=>{
    if(sending){
      if(activeFlush&&Date.now()<=activeFlush.deadline+6000)return sending;
      if(activeFlush)activeFlush.cancel();
      sending=null;
    }
    clearTimeout(retryTimer);retryTimer=null;
    const ctx={id:uid('send'),active:true,deadline:Date.now()+FLUSH_LIMIT,controllers:new Set()};
    let releaseLock=()=>{};
    let heartbeat=null;
    ctx.cancel=()=>{
      ctx.active=false;
      for(const c of ctx.controllers){try{c.abort()}catch(_){}}
      ctx.controllers.clear();
      if(heartbeat)clearInterval(heartbeat);
      heartbeat=null;
      try{releaseLock()}catch(_){}
      releaseLock=()=>{};
      leaseClear(ctx);
    };
    activeFlush=ctx;
    let run;
    run=(async()=>{
      await Promise.resolve();
      try{
        releaseLock=await acquireLock(ctx);
        if(!ctx.active){releaseLock();throw Object.assign(new Error('Sending timed out'),{code:'timeout'})}
        leaseWrite(ctx);
        heartbeat=setInterval(()=>{if(ctx.active)leaseWrite(ctx)},5000);
        const ok=await timed(flushWork(ctx),FLUSH_LIMIT,'Sending');
        if(ok){
          if(drainStartup){
            const remaining=(await timed(allRows(),6000,'Reading saved reports')).filter(isReport);
            if(remaining.length){
              await timed(prepareSubmission(),8000,'Reading saved reports');
              schedule(1000);
            }else drainStartup=false;
          }
        }
      }catch(e){
        if(activeFlush===ctx){
          ctx.cancel();
          await recordFailure(ctx,e);
        }
      }finally{
        ctx.cancel();
        if(activeFlush===ctx){
          activeFlush=null;
          sending=null;
        }
        void refresh(true);
      }
    })();
    sending=run;
    void refresh();
    return run;
  };

  const submitAll=async()=>{
    if(sending||adding)return;
    try{
      try{await timed(noteWrites,6000,'Saving notes')}
      catch(e){noteWrites=Promise.resolve();throw e}
      await timed(migrateLocal(),8000,'Restoring saved reports');
      await timed(prepareSubmission(),8000,'Reading saved reports');
      message='';
      await flush();
    }catch(e){
      message='Send failed: '+errorText(e).replace(/[.\s]+$/,'')+'. Your reports are saved. Try again.';
      void refresh(true);
    }
  };

  const redraw=()=>{
    const cv=panel.querySelector('#bugcanvas');
    if(!cv||!baseImage)return;
    const ctx=cv.getContext('2d');
    ctx.drawImage(baseImage,0,0,cv.width,cv.height);
    ctx.strokeStyle='#ff3b30';ctx.fillStyle='#ff3b30';
    ctx.lineWidth=Math.max(3,cv.width/110);ctx.lineCap='round';ctx.lineJoin='round';
    for(const s of strokes){
      if(s.length===1){ctx.beginPath();ctx.arc(s[0][0]*cv.width,s[0][1]*cv.height,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();continue}
      ctx.beginPath();
      s.forEach((p,i)=>{if(i)ctx.lineTo(p[0]*cv.width,p[1]*cv.height);else ctx.moveTo(p[0]*cv.width,p[1]*cv.height)});
      ctx.stroke();
    }
    panel.querySelectorAll('[data-bug=undo],[data-bug=clear]').forEach(b=>b.disabled=!strokes.length);
  };

  const setupDrawing=async(seq)=>{
    const shot=curShot;
    const cv=panel.querySelector('#bugcanvas');
    baseImage=null;
    annotationReady=Promise.resolve();
    if(!cv)return;
    try{
      let im;
      try{im=await loadImage(shot)}
      catch(_){
        if(seq!==openSeq||panel.hidden)return;
        curShot=fallbackImage(curMeta&&curMeta.route);
        im=await loadImage(curShot);
      }
      if(seq!==openSeq||panel.hidden||panel.querySelector('#bugcanvas')!==cv)return;
      baseImage=im;cv.width=im.naturalWidth;cv.height=im.naturalHeight;
      redraw();
      const point=e=>{
        const r=cv.getBoundingClientRect();
        return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
      };
      cv.addEventListener('pointerdown',e=>{
        if(adding)return;
        e.preventDefault();drawing=true;
        try{cv.setPointerCapture(e.pointerId)}catch(_){}
        strokes.push([point(e)]);redraw();
      });
      cv.addEventListener('pointermove',e=>{
        if(!drawing)return;
        e.preventDefault();strokes[strokes.length-1].push(point(e));redraw();
      });
      const end=()=>{drawing=false};
      cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);cv.addEventListener('lostpointercapture',end);
    }catch(_){
      if(seq===openSeq&&!panel.hidden){
        const status=panel.querySelector('#bugstatus');
        if(status)status.textContent='Could not show the screenshot preview.';
      }
    }
  };

  const addQueue=async()=>{
    if(adding)return;
    adding=true;void refresh();
    try{
      try{await timed(annotationReady,11000,'Screenshot preview')}catch(_){}
      const cv=panel.querySelector('#bugcanvas');
      let shot=curShot;
      if(strokes.length){
        if(!cv||!baseImage)throw new Error('capture not ready');
        redraw();shot=cv.toDataURL('image/png');
      }
      try{shot=await timed(fitImage(shot||fallbackImage(curMeta&&curMeta.route)),8000,'Preparing screenshot')}
      catch(_){shot=fallbackImage((panel.querySelector('#bugnote')?.value||'').trim())}
      const rec={
        id:uid('bug'),ts:Date.now(),createdAt:new Date().toISOString(),build:build||'unknown',
        route:curMeta.route,title:curMeta.title,viewport:curMeta.viewport,category:curCat,
        note:(panel.querySelector('#bugnote')?.value||'').trim(),
        screenshot:shot,thumb:await thumbnail(shot)
      };
      await timed(mutateStore(m=>m.set(rec.id,rec)),12000,'Saving report');
      strokes=[];drawing=false;
      const note=panel.querySelector('#bugnote');if(note)note.value='';
      redraw();
      message='Added to queue';
      toast('Added to queue');
    }catch(_){
      message='Could not save this report. Try again.';
    }finally{
      adding=false;void refresh(true);
    }
  };

  const open=async()=>{
    const alreadyOpen=panel.hidden===false;
    if(alreadyOpen)panel.hidden=true;
    else savedY=window.scrollY;
    const seq=++openSeq;
    const sc=scene&&scene();
    if(!alreadyOpen)wasPlaying=!!(sc&&sc.playing&&!sc.paused);
    curShot='';baseImage=null;
    try{curShot=captureScreen()}catch(_){curShot=''}
    if(!curShot)curShot=fallbackImage(location.hash||'#/');
    curMeta={route:location.hash||'#/',title:document.title||'Living Word',viewport:window.innerWidth+'x'+window.innerHeight};
    if(wasPlaying){try{sc.pause()}catch(_){}}
    curCat='UI';strokes=[];drawing=false;
    if(!sending)message=lastFailureMessage();
    if(!alreadyOpen)pushPanel();
    panel.innerHTML=
      '<div class="scrim" data-bug="close"></div>'+
      '<div class="bugcard" role="dialog" aria-modal="true" aria-labelledby="bugh">'+
        '<div class="bughead"><h3 id="bugh">Submit bug report</h3><button class="x" type="button" data-bug="close" aria-label="Close">'+I.x+'</button></div>'+
        '<div class="bugbody">'+
          '<div class="bugshot"><canvas id="bugcanvas" aria-label="Screenshot: draw to mark the problem"></canvas><div class="bugdraw"><span class="dim tiny">Draw on the screenshot to mark it</span><button type="button" data-bug="undo" disabled>Undo</button><button type="button" data-bug="clear" disabled>Clear</button></div></div>'+
          '<div class="chips bugcats" role="radiogroup" aria-label="Bug category">'+
            CATS.map(c=>'<button type="button" class="chip'+(c===curCat?' on':'')+'" data-bug="cat" data-cat="'+esc(c)+'" aria-pressed="'+(c===curCat?'true':'false')+'">'+esc(c)+'</button>').join('')+
          '</div>'+
          '<label class="bugsr" for="bugnote">Note (optional)</label>'+
          '<textarea id="bugnote" class="bugnote" rows="2" maxlength="800" placeholder="Note (optional)"></textarea>'+
          '<div class="bugbtns bugprimary">'+
            '<button type="button" class="btn" data-bug="add">Add to queue</button>'+
            '<button type="button" class="btn gold" data-bug="submit" disabled>Create &amp; submit report (0)</button>'+
          '</div>'+
          '<p class="bugmeta" style="margin:6px 0 0;white-space:normal">Reports are reviewed daily at 10 AM Pacific.</p>'+
          '<div id="bugstatus" role="status" aria-live="polite"></div>'+
          '<div id="bugsaved"></div>'+
        '</div>'+
      '</div>';
    panel.hidden=false;document.body.classList.add('bugon');
    const card=panel.querySelector('.bugcard');if(card)card.scrollTop=0;
    annotationReady=setupDrawing(seq);
    await refresh(true);
  };
  const lastFailureMessage=()=>message.startsWith('Send failed:')?message:'';

  panel.addEventListener('input',e=>{
    const el=e.target.closest('[data-note]');
    if(!el||el.readOnly)return;
    const id=el.dataset.note,value=el.value;
    const empty=el.parentElement.querySelector('.bugnonote');
    if(empty)empty.hidden=!!value.trim();
    noteWrites=noteWrites.then(()=>mutateStore(m=>{
      const r=m.get(id),s=m.get(SUB_KEY);
      if(r&&!(s&&(Array.isArray(s.ids)&&s.ids.includes(id))))m.set(id,{...r,note:value.trim()});
    })).catch(()=>{message='Could not save the note. Try again.';void refresh()});
  });

  btn.addEventListener('click',()=>open());
  panel.addEventListener('click',async e=>{
    const menu=panel.querySelector('.bugmenu[open]');
    if(menu&&!menu.contains(e.target))menu.open=false;
    const b=e.target.closest('[data-bug]');
    if(!b||b.disabled)return;
    const act=b.dataset.bug;
    try{
      if(act==='close'){close(false);return}
      if(act==='cat'){
        curCat=b.dataset.cat;
        panel.querySelectorAll('[data-bug=cat]').forEach(x=>{const on=x.dataset.cat===curCat;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
      }else if(act==='undo'){strokes.pop();redraw()}
      else if(act==='clear'){strokes=[];redraw()}
      else if(act==='add')await addQueue();
      else if(act==='submit')await submitAll();
      else if(act==='export'){if(menu)menu.open=false;await exportAll()}
      else if(act==='del'){
        await noteWrites;
        await mutateStore(m=>{
          const s=m.get(SUB_KEY);
          if(!(s&&(Array.isArray(s.ids)&&s.ids.includes(b.dataset.id))))m.delete(b.dataset.id);
        });
        message='';await refresh(true);
      }
    }catch(_){message='Could not complete that action. Try again.';void refresh()}
  });

  window.addEventListener('online',()=>{void flush()});
  // Migrate reports saved by older versions, including drafts never submitted.
  const ready=(async()=>{
    await refresh(true);
    try{
      try{await timed(migrateLocal(),8000,'Restoring saved reports')}catch(_){}
      const rows=await timed(allRows(),6000,'Reading saved reports');
      if(rows.some(isReport)){
        drainStartup=true;
        await timed(prepareSubmission(),8000,'Reading saved reports');
        await flush();
      }else if(rows.some(r=>r.id===SUB_KEY)){
        await timed(mutateStore(m=>m.delete(SUB_KEY)),8000,'Saving report queue');
      }
    }catch(e){
      message='Send failed: '+errorText(e).replace(/[.\s]+$/,'')+'. Your reports are saved and will retry automatically.';
      drainStartup=true;
      schedule(10000);
      void refresh(true);
    }
  })();
  void ready;
}
