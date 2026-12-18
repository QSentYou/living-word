/* 0.1.67: Subtle scarab bug-report button, local-first report panel, and Combine reports export.
   0.1.66: Subtle scarab bug-report button and local-first report panel.
   Uses Bezalel's scarab graphic, icons/scarab.svg. */
const SCARAB_IMG='<img src="icons/scarab.svg" alt="" width="20" height="20" decoding="async">';
const CATS=['Historical accuracy','Graphic','UI','Other'];
const DB_NAME='lw-bug-reports',STORE_NAME='reports',LS_KEY='lw.bugReports';

const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function openDB(){
  return new Promise((ok,no)=>{
    if(!('indexedDB' in window))return no(new Error('no idb'));
    const r=indexedDB.open(DB_NAME,1);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE_NAME))d.createObjectStore(STORE_NAME,{keyPath:'id'})};
    r.onsuccess=()=>ok(r.result);
    r.onerror=()=>no(r.error);
  });
}

async function saveReport(rec){
  try{
    const db=await openDB();
    await new Promise((ok,no)=>{
      const tx=db.transaction(STORE_NAME,'readwrite');
      tx.objectStore(STORE_NAME).put(rec);
      tx.oncomplete=()=>ok();
      tx.onerror=()=>no(tx.error);
    });
    db.close();
    return 'indexeddb';
  }catch(e){
    try{
      const arr=JSON.parse(localStorage.getItem(LS_KEY)||'[]');
      arr.unshift({...rec,screenshot:rec.screenshot&&rec.screenshot.length>180000?rec.screenshot.slice(0,180000):rec.screenshot});
      localStorage.setItem(LS_KEY,JSON.stringify(arr.slice(0,10)));
      return 'localstorage';
    }catch(_){return 'memory'}
  }
}

async function listReports(){
  try{
    const db=await openDB();
    const rows=await new Promise((ok,no)=>{
      const tx=db.transaction(STORE_NAME,'readonly');
      const rq=tx.objectStore(STORE_NAME).getAll();
      rq.onsuccess=()=>ok(rq.result||[]);
      rq.onerror=()=>no(rq.error);
    });
    db.close();
    return rows.sort((a,b)=>(b.ts||0)-(a.ts||0));
  }catch(e){
    try{return JSON.parse(localStorage.getItem(LS_KEY)||'[]')}catch(_){return[]}
  }
}

async function deleteReport(id){
  try{
    const db=await openDB();
    await new Promise((ok,no)=>{
      const tx=db.transaction(STORE_NAME,'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete=()=>ok();
      tx.onerror=()=>no(tx.error);
    });
    db.close();
  }catch(e){
    try{
      const arr=JSON.parse(localStorage.getItem(LS_KEY)||'[]').filter(x=>x.id!==id);
      localStorage.setItem(LS_KEY,JSON.stringify(arr));
    }catch(_){}
  }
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

export function initBug({I,toast,pushPanel,dropPanel,build,scene}){
  if(document.getElementById('bugbtn'))return;
  const btn=document.createElement('button');
  btn.id='bugbtn';
  btn.type='button';
  btn.setAttribute('aria-label','Submit bug report');
  btn.title='Submit bug report';
  btn.innerHTML=SCARAB_IMG;
  document.body.appendChild(btn);

  const panel=document.createElement('div');
  panel.id='bugpanel';
  panel.hidden=true;
  document.body.appendChild(panel);

  let savedY=0,wasPlaying=false,curShot='',curMeta=null,curCat='UI';

  const close=(fromPop)=>{
    if(panel.hidden)return;
    panel.hidden=true;
    panel.innerHTML='';
    document.body.classList.remove('bugon');
    window.scrollTo(0,savedY);
    if(wasPlaying){wasPlaying=false;try{const sc=scene&&scene();if(sc&&sc.resume)sc.resume()}catch(_){}}
    if(!fromPop)dropPanel();
  };
  closeFn=close;

  const canShareFiles=()=>{
    try{
      if(!navigator.share||!navigator.canShare)return false;
      const f=new File([new Blob(['x'],{type:'text/plain'})],'t.txt',{type:'text/plain'});
      return navigator.canShare({files:[f]});
    }catch(_){return false}
  };

  const makeRecord=(note)=>({
    id:'bug-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),
    ts:Date.now(),
    createdAt:new Date().toISOString(),
    build:build||'unknown',
    route:curMeta.route,
    title:curMeta.title,
    viewport:curMeta.viewport,
    category:curCat,
    note:(note||'').trim(),
    screenshot:curShot,
  });

  const exportReport=async(rec,wantShare)=>{
    const stamp=new Date(rec.ts).toISOString().replace(/[:.]/g,'-').slice(0,19);
    const metaCopy={...rec,screenshot:rec.screenshot?'[see PNG file]':''};
    const jsonBlob=new Blob([JSON.stringify(metaCopy,null,2)],{type:'application/json'});
    const pngBlob=rec.screenshot?dataUrlToBlob(rec.screenshot):null;
    const summary='Living Word bug report ('+rec.category+')\nBuild: '+rec.build+'\nScreen: '+rec.route+' ('+rec.viewport+')'+(rec.note?'\nNote: '+rec.note:'');

    if(wantShare&&canShareFiles()){
      const files=[new File([jsonBlob],'living-word-bug-'+stamp+'.json',{type:'application/json'})];
      if(pngBlob)files.unshift(new File([pngBlob],'living-word-bug-'+stamp+'.png',{type:'image/png'}));
      try{
        await navigator.share({title:'Living Word Bug Report',text:summary,files});
        toast('Report saved and shared');
        return;
      }catch(e){
        if(e&&e.name==='AbortError'){toast('Saved on this device');return}
      }
    }
    if(pngBlob)triggerDownload(pngBlob,'living-word-bug-'+stamp+'.png');
    setTimeout(()=>triggerDownload(jsonBlob,'living-word-bug-'+stamp+'.json'),180);
    toast('Saved on device & downloaded');
  };

  const REPORT_EMAIL='sicbot+livingword@mail.grokbot.com';

  const exportAll=async()=>{
    const rows=await listReports();
    if(!rows.length){toast('No saved reports to combine');return}
    const ordered=rows.slice().sort((a,b)=>(a.ts||0)-(b.ts||0));
    const parts=ordered.map((r,i)=>{
      const when=r.createdAt||new Date(r.ts||Date.now()).toISOString();
      return '<section class="rep"><h2>'+(i+1)+'. '+esc(r.category||'Other')+'</h2>'+
        '<p><b>When:</b> '+esc(when)+'<br><b>Build:</b> '+esc(r.build||'unknown')+'<br><b>Screen:</b> '+esc(r.route||'')+' ('+esc(r.viewport||'')+')<br><b>Page:</b> '+esc(r.title||'')+'</p>'+
        '<p><b>Note:</b> '+(r.note?esc(r.note):'(no note)')+'</p>'+
        (r.screenshot?'<img src="'+esc(r.screenshot)+'" alt="Screenshot for report '+(i+1)+'">':'<p>(no screenshot)</p>')+
      '</section>';
    }).join('');
    const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Living Word bug reports ('+ordered.length+')</title>'+
      '<style>body{font-family:Georgia,serif;max-width:900px;margin:24px auto;padding:0 16px;background:#161310;color:#f7e4b2}h1,h2{color:#f0cc7a}.rep{border-top:1px solid #5a4d2c;padding:16px 0}img{max-width:100%;height:auto;border:1px solid #5a4d2c}</style></head><body>'+
      '<h1>Living Word bug reports</h1><p>'+ordered.length+' report'+(ordered.length===1?'':'s')+' saved on this device. Combined '+esc(new Date().toISOString())+'.</p>'+
      '<p>Send this file to '+esc(REPORT_EMAIL)+'.</p>'+parts+'</body></html>';
    const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
    const name='living-word-bug-reports-'+stamp+'.html';
    const blob=new Blob([html],{type:'text/html'});
    if(canShareFiles()){
      const f=new File([blob],name,{type:'text/html'});
      try{
        if(navigator.canShare({files:[f]})){
          await navigator.share({title:'Living Word bug reports',text:'Combined Living Word bug reports. Please send to '+REPORT_EMAIL,files:[f]});
          toast('Combined '+ordered.length+' reports');
          return;
        }
      }catch(e){
        if(e&&e.name==='AbortError'){toast('Combined file was not shared');return}
      }
    }
    triggerDownload(blob,name);
    toast('Saved '+ordered.length+' reports in one file');
  };

  const renderSaved=async()=>{
    const box=panel.querySelector('#bugsaved');
    if(!box)return;
    const rows=await listReports();
    if(!rows.length){box.innerHTML='';return}
    box.innerHTML='<details class="buglist" open><summary>Saved on this device ('+rows.length+')</summary>'+
      '<div class="row bugbtns"><button type="button" class="btn gold" data-bug="all">Combine reports</button></div>'+
      '<p class="dim tiny bugdest">Save all '+rows.length+' saved report'+(rows.length===1?'':'s')+' as one file, then email it to <a href="mailto:'+REPORT_EMAIL+'?subject='+encodeURIComponent('Living Word bug reports')+'">'+REPORT_EMAIL+'</a>.</p>'+
      rows.map(r=>'<div class="bugrow"><div><strong>'+esc(r.category)+'</strong> <span class="dim tiny">'+esc(r.route)+' · '+new Date(r.ts).toLocaleString()+'</span>'+(r.note?'<p class="tiny">'+esc(r.note.slice(0,120))+'</p>':'')+'</div><div class="bugacts"><button type="button" class="btn sm" data-bug="dl" data-id="'+esc(r.id)+'">Export</button><button type="button" class="btn sm" data-bug="del" data-id="'+esc(r.id)+'">Delete</button></div></div>').join('')+
    '</details>';
  };

  const open=async()=>{
    if(!panel.hidden)return;
    savedY=window.scrollY;
    const sc=scene&&scene();
    wasPlaying=!!(sc&&sc.playing&&!sc.paused);
    curShot=captureScreen();
    curMeta={
      route:location.hash||'#/',
      title:document.title||'Living Word',
      viewport:window.innerWidth+'x'+window.innerHeight,
    };
    if(wasPlaying){try{sc.pause()}catch(_){}}
    curCat='UI';
    pushPanel();
    const shareLbl=canShareFiles()?'Save & Share':'Save & Download';
    panel.innerHTML=
      '<div class="scrim" data-bug="close"></div>'+
      '<div class="bugcard" role="dialog" aria-modal="true" aria-labelledby="bugh">'+
        '<button class="x" type="button" data-bug="close" aria-label="Close">'+I.x+'</button>'+
        '<div class="bugbody">'+
          '<p class="eyebrow">Plague of Bugs</p>'+
          '<h3 id="bugh">Submit bug report</h3>'+
          '<p class="dim bugsub">Spotted a stray locust in the works? Pin this scarab and tell us what went sideways.</p>'+
          (curShot?'<div class="bugshot"><img src="'+curShot+'" alt="Captured screen"><span class="dim tiny">'+esc(curMeta.route)+' · '+esc(build||'')+' · '+esc(curMeta.viewport)+'</span></div>':'')+
          '<p class="eyebrow buglbl">Category</p>'+
          '<div class="chips bugcats" role="radiogroup" aria-label="Bug category">'+
            CATS.map(c=>'<button type="button" class="chip'+(c===curCat?' on':'')+'" data-bug="cat" data-cat="'+esc(c)+'" aria-pressed="'+(c===curCat?'true':'false')+'">'+esc(c)+'</button>').join('')+
          '</div>'+
          '<label class="eyebrow buglbl" for="bugnote">Note (optional)</label>'+
          '<textarea id="bugnote" class="bugnote" rows="3" maxlength="800" placeholder="What went awry? (optional — wrong helmet, crooked button, rebellious verse)"></textarea>'+
          '<p class="dim tiny bugdest">Saved privately on this device only. Nothing is posted publicly. Download or share the screenshot and details to send them for review.</p>'+
          '<div class="row bugbtns">'+
            '<button type="button" class="btn gold" data-bug="send">'+shareLbl+'</button>'+
            '<button type="button" class="btn" data-bug="save">Save on device</button>'+
          '</div>'+
          '<div id="bugsaved"></div>'+
        '</div>'+
      '</div>';
    panel.hidden=false;
    document.body.classList.add('bugon');
    renderSaved();
  };

  btn.addEventListener('click',()=>open());
  panel.addEventListener('click',async e=>{
    const b=e.target.closest('[data-bug]');
    if(!b)return;
    const act=b.dataset.bug;
    if(act==='close'){close(false);return}
    if(act==='cat'){
      curCat=b.dataset.cat;
      panel.querySelectorAll('[data-bug=cat]').forEach(x=>{const on=x.dataset.cat===curCat;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
      return;
    }
    if(act==='save'||act==='send'){
      const note=panel.querySelector('#bugnote')?.value||'';
      const rec=makeRecord(note);
      await saveReport(rec);
      if(act==='send')await exportReport(rec,true);
      else toast('Saved on this device');
      renderSaved();
      return;
    }
    if(act==='all'){await exportAll();return}
    if(act==='dl'||act==='del'){
      const rows=await listReports();
      const rec=rows.find(r=>r.id===b.dataset.id);
      if(act==='del'){await deleteReport(b.dataset.id);renderSaved();return}
      if(rec)await exportReport(rec,true);
    }
  });
}
