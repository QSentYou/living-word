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

function openDB(){
  return new Promise((ok,no)=>{
    if(!('indexedDB' in window))return no(new Error('no idb'));
    const r=indexedDB.open(DB_NAME,1);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE_NAME))d.createObjectStore(STORE_NAME,{keyPath:'id'})};
    r.onsuccess=()=>ok(r.result);
    r.onerror=()=>no(r.error);
  });
}

/* Read and change the whole report store in one transaction. */
async function mutateStore(fn){
  let db;
  try{db=await openDB()}catch(e){
    useMemory=true;
  }
  if(db){
    try{
      return await new Promise((ok,no)=>{
        const tx=db.transaction(STORE_NAME,'readwrite'),st=tx.objectStore(STORE_NAME);
        let result;
        const rq=st.getAll();
        rq.onsuccess=()=>{
          try{
            const map=new Map((rq.result||[]).map(r=>[r.id,r]));
            result=fn(map);
            const before=new Map((rq.result||[]).map(r=>[r.id,JSON.stringify(r)]));
            // Objects may be mutated in place, so rewrite all changed records.
            for(const [id,r] of map)st.put(r);
            for(const id of before.keys())if(!map.has(id))st.delete(id);
          }catch(e){tx.abort();no(e)}
        };
        tx.oncomplete=()=>ok(result);
        tx.onerror=()=>no(tx.error);
        tx.onabort=()=>no(tx.error||new Error('storage aborted'));
      });
    }finally{db.close()}
  }
  let map=memory;
  try{
    const a=JSON.parse(localStorage.getItem(LS_KEY)||'[]');
    if(a.length)map=new Map(a.map(r=>[r.id,r]));
  }catch(_){}
  const result=fn(map);
  try{localStorage.setItem(LS_KEY,JSON.stringify([...map.values()]))}
  catch(_){memory.clear();for(const [k,v] of map)memory.set(k,v);}
  return result;
}

async function allRows(){
  let db;
  try{db=await openDB()}catch(_){
    try{const a=JSON.parse(localStorage.getItem(LS_KEY)||'[]');return a.length?a:[...memory.values()]}catch(__){return [...memory.values()]}
  }
  try{
    return await new Promise((ok,no)=>{
      const tx=db.transaction(STORE_NAME,'readonly');
      const rq=tx.objectStore(STORE_NAME).getAll();
      rq.onsuccess=()=>ok(rq.result||[]);
      rq.onerror=()=>no(rq.error);
    });
  }finally{db.close()}
}
const isReport=r=>r&&!r.kind;
async function listReports(){
  return (await allRows()).filter(isReport).sort((a,b)=>(a.ts||0)-(b.ts||0));
}

function loadImage(url){
  return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('image'));im.src=url});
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
function captureScreen(){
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
        try{ctx.drawImage(el,r.left,r.top,r.width,r.height)}catch(_){}
      }else if(tag==='IMG'&&el.complete&&el.naturalWidth>0){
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
  try{return cv.toDataURL('image/png')}catch(e){return ''}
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

  const close=(fromPop)=>{
    if(panel.hidden)return;
    panel.hidden=true;panel.innerHTML='';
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
      submit.textContent='Create & submit report ('+n+')';
      submit.disabled=!n||!!sending||adding;
    }
    const status=panel.querySelector('#bugstatus');
    if(status)status.textContent=sending?'Sending…':message||(sub?'Queued · waiting to send':'');
    const box=panel.querySelector('#bugsaved');
    if(!box)return;
    const signature=JSON.stringify([rows.map(r=>[r.id,r.thumb?1:0]),sub&&sub.batchId,history.map(h=>h.id),!!sending]);
    if(!force&&box.dataset.signature===signature)return;
    const active=document.activeElement;
    const focusId=active&&box.contains(active)&&active.dataset.note;
    const sel=focusId?[active.selectionStart,active.selectionEnd]:null;
    const menuOpen=!!box.querySelector('.bugmenu[open]');
    box.innerHTML='<div class="buglist"><div class="buglisthead"><strong>Queue ('+n+')</strong>'+
      '<details class="bugmenu"><summary aria-label="Queue menu">⋯</summary><button type="button" class="btn sm" data-bug="export"'+(n?'':' disabled')+'>Export queue</button></details></div>'+
      (n?rows.map(r=>{
        const locked=!!(sub&&sub.ids.includes(r.id));
        return '<div class="bugrow" data-report="'+esc(r.id)+'">'+
          (r.thumb||r.screenshot?'<img class="bugthumb" src="'+esc(r.thumb||r.screenshot)+'" alt="Report screenshot">':'<span class="bugthumb"></span>')+
          '<div class="bugentry"><div class="bugmeta">'+esc(r.category||'Other')+' · '+esc(r.route||'')+(locked?' · <span class="bugqueued">Queued</span>':'')+'</div>'+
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
    id:r.id,ts:new Date(r.ts).toISOString(),build:String(r.build||'unknown'),
    route:String(r.route||'#/'),viewport:String(r.viewport||''),
    category:CATS.includes(r.category)?r.category:'Other',
    note:String(r.note||'').trim(),screenshot:r.screenshot||''
  });
  const bodyFor=(sub,part,reports)=>JSON.stringify({
    version:1,clientId:clientId(),batchId:sub.batchId,part:part+1,parts:sub.chunks.length,
    reports:reports.map(payloadFor)
  });
  const byteSize=s=>new TextEncoder().encode(s).length;

  const flushWork=async()=>{
    let sub=null;
    try{
      await noteWrites;
      let all=await allRows();
      sub=all.find(r=>r.id===SUB_KEY);
      if(!sub)return;
      if(navigator.onLine===false)throw new Error('offline');
      const endpoint=await getEndpoint();
      if(!endpoint){message='Queued';return}

      // Normalize legacy reports before freezing the request split.
      let rows=all.filter(isReport),map=new Map(rows.map(r=>[r.id,r]));
      if(!sub.chunks){
        for(const id of sub.ids){
          const r=map.get(id);
          if(!r)throw new Error('missing report');
          const fitted=await fitImage(r.screenshot);
          if(fitted!==r.screenshot){
            r.screenshot=fitted;
            await mutateStore(m=>{if(m.has(id))m.set(id,{...m.get(id),screenshot:fitted})});
          }
        }
        const chunks=[];let current=[];
        const temp={...sub,chunks:Array.from({length:99},()=>[])};
        for(const id of sub.ids){
          const candidate=[...current,id];
          const size=byteSize(bodyFor(temp,0,candidate.map(x=>map.get(x))));
          if(current.length&&(candidate.length>MAX_BATCH_REPORTS||size>MAX_BATCH)){
            chunks.push(current);current=[id];
          }else current=candidate;
        }
        if(current.length)chunks.push(current);
        sub={...sub,chunks,done:[]};
        await mutateStore(m=>m.set(SUB_KEY,sub));
      }
      for(let i=0;i<sub.chunks.length;i++){
        if(sub.done.includes(i))continue;
        const reports=sub.chunks[i].map(id=>map.get(id));
        if(reports.some(r=>!r))throw new Error('missing report');
        const wait=takeRate();
        if(wait){const e=new Error('rate');e.wait=wait;throw e}
        const ctl=new AbortController();
        const timer=setTimeout(()=>ctl.abort(),45000);
        try{
          const res=await fetch(endpoint,{
            method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
            body:bodyFor(sub,i,reports),credentials:'omit',redirect:'follow',signal:ctl.signal
          });
          if(!res.ok)throw new Error('send failed');
          const data=await res.json();
          const ids=sub.chunks[i];
          if(!data||data.ok!==true||data.batchId!==sub.batchId||!Array.isArray(data.ids)||
             data.ids.length!==ids.length||ids.some(id=>!data.ids.includes(id))){
            const e=new Error('not confirmed');
            if(data&&data.retryAfter)e.wait=Math.min(600000,Math.max(1000,Number(data.retryAfter)*1000||0));
            throw e;
          }
        }finally{clearTimeout(timer)}
        sub={...sub,done:[...sub.done,i]};
        await mutateStore(m=>m.set(SUB_KEY,sub));
      }
      const completed=sub;
      await mutateStore(m=>{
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
      message='';
      toast('Sent ✓ '+completed.ids.length+' report'+(completed.ids.length===1?'':'s'));
    }catch(_){
      // Reports remain in IndexedDB until every part of the batch is confirmed.
      if(sub){
        try{
          const failed=await mutateStore(m=>{
            const s=m.get(SUB_KEY);if(!s)return null;
            const attempts=(s.attempts||0)+1;
            m.set(SUB_KEY,{...s,attempts});
            return {...s,attempts};
          });
          if(failed){
            let wait=Math.min(300000,5000*Math.pow(2,Math.min(failed.attempts-1,6)));
            try{
              const a=JSON.parse(localStorage.getItem(RATE_KEY)||'[]').filter(t=>t>Date.now()-RATE_WINDOW);
              if(a.length>=RATE_MAX)wait=Math.max(wait,Math.min(...a)+RATE_WINDOW-Date.now());
            }catch(_){}
            message='Queued · will retry automatically';
            schedule(wait);
          }
        }catch(_){message='Queued';schedule(10000)}
      }
    }
  };

  const flush=()=>{
    if(sending)return sending;
    clearTimeout(retryTimer);retryTimer=null;
    const run=()=>flushWork();
    sending=(async()=>{
      // Yield so the UI sees the sending state before rendering.
      await Promise.resolve();
      try{
        if(navigator.locks&&navigator.locks.request)await navigator.locks.request('lw-bug-send',run);
        else await run();
      }catch(_){}
    })().finally(()=>{sending=null;void refresh()});
    void refresh();
    return sending;
  };

  const submitAll=async()=>{
    if(sending||adding)return;
    try{
      await noteWrites;
      await mutateStore(m=>{
        if(m.has(SUB_KEY))return;
        const ids=[...m.values()].filter(isReport).sort((a,b)=>a.ts-b.ts).map(r=>r.id);
        if(ids.length)m.set(SUB_KEY,{id:SUB_KEY,kind:'submission',batchId:uid('batch'),ids,chunks:null,done:[],attempts:0});
      });
      message='';
      await flush();
    }catch(_){message='Queued';void refresh()}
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

  const setupDrawing=async()=>{
    const shot=curShot;
    baseImage=null;
    if(!shot)return;
    try{
      const im=await loadImage(shot);
      const cv=panel.querySelector('#bugcanvas');
      if(panel.hidden||curShot!==shot||!cv)return;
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
    }catch(_){}
  };

  const addQueue=async()=>{
    if(adding)return;
    adding=true;void refresh();
    try{
      await annotationReady;
      const cv=panel.querySelector('#bugcanvas');
      let shot=curShot;
      if(strokes.length){
        if(!cv||!baseImage)throw new Error('capture not ready');
        redraw();shot=cv.toDataURL('image/png');
      }
      shot=await fitImage(shot);
      const rec={
        id:uid('bug'),ts:Date.now(),createdAt:new Date().toISOString(),build:build||'unknown',
        route:curMeta.route,title:curMeta.title,viewport:curMeta.viewport,category:curCat,
        note:(panel.querySelector('#bugnote')?.value||'').trim(),
        screenshot:shot,thumb:await thumbnail(shot)
      };
      await mutateStore(m=>m.set(rec.id,rec));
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
    if(panel.hidden===false)return;
    savedY=window.scrollY;
    const sc=scene&&scene();
    wasPlaying=!!(sc&&sc.playing&&!sc.paused);
    try{curShot=captureScreen()}catch(_){curShot=''}
    curMeta={route:location.hash||'#/',title:document.title||'Living Word',viewport:window.innerWidth+'x'+window.innerHeight};
    if(wasPlaying){try{sc.pause()}catch(_){}}
    curCat='UI';strokes=[];drawing=false;message='';
    pushPanel();
    panel.innerHTML=
      '<div class="scrim" data-bug="close"></div>'+
      '<div class="bugcard" role="dialog" aria-modal="true" aria-labelledby="bugh">'+
        '<div class="bughead"><h3 id="bugh">Submit bug report</h3><button class="x" type="button" data-bug="close" aria-label="Close">'+I.x+'</button></div>'+
        '<div class="bugbody">'+
          (curShot?'<div class="bugshot"><canvas id="bugcanvas" aria-label="Screenshot: draw to mark the problem"></canvas><div class="bugdraw"><span class="dim tiny">Draw on the screenshot to mark it</span><button type="button" data-bug="undo" disabled>Undo</button><button type="button" data-bug="clear" disabled>Clear</button></div></div>':'')+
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
    annotationReady=setupDrawing();
    await refresh(true);
  };

  panel.addEventListener('input',e=>{
    const el=e.target.closest('[data-note]');
    if(!el||el.readOnly)return;
    const id=el.dataset.note,value=el.value;
    const empty=el.parentElement.querySelector('.bugnonote');
    if(empty)empty.hidden=!!value.trim();
    noteWrites=noteWrites.then(()=>mutateStore(m=>{
      const r=m.get(id),s=m.get(SUB_KEY);
      if(r&&!(s&&s.ids.includes(id)))m.set(id,{...r,note:value.trim()});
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
          if(!(s&&s.ids.includes(b.dataset.id)))m.delete(b.dataset.id);
        });
        message='';await refresh(true);
      }
    }catch(_){message='Could not complete that action. Try again.';void refresh()}
  });

  window.addEventListener('online',()=>{void flush()});
  // Migrate reports saved by older versions when IndexedDB was unavailable.
  const ready=(async()=>{
    try{
      const legacy=JSON.parse(localStorage.getItem(LS_KEY)||'[]');
      if(legacy.length){
        let db;
        try{db=await openDB()}catch(_){}
        if(db){
          db.close();
          await mutateStore(m=>{for(const r of legacy)if(r&&r.id&&!m.has(r.id))m.set(r.id,r)});
          localStorage.removeItem(LS_KEY);
        }
      }
    }catch(_){}
    await refresh(true);
    try{if((await allRows()).some(r=>r.id===SUB_KEY))await flush()}catch(_){}
  })();
  void ready;
}
