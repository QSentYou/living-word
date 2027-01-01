/* Recorded reader narration with per-verse timing. */
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const PLAY=svg('<path d="M8 5l11 7-11 7z"/>');
const PAUSE=svg('<path d="M9 5v14M15 5v14"/>');
const CLOSE=svg('<path d="M6 6l12 12M18 6L6 18"/>');
const HEAD=svg('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 13h3v6H5a1 1 0 0 1-1-1zM20 13h-3v6h2a1 1 0 0 0 1-1z"/>');

export function createNarrationPlayer(C){
 let state=null,tapped=null,speed=1,timer=0;
 const books=new Map();
 const route=()=>{const m=(location.hash||'').match(/^#\/read\/([^/]+)\/(\d+)/);return m?decodeURIComponent(m[1])+'/'+m[2]:''};
 function urlFor(m,b,c){
  if(!m||!m.chapters)return '';
  const key=b+'/'+c;
  let e=m.chapters[key]??(Array.isArray(m.chapters[b])&&m.chapters[b].includes(+c)?b+'_'+c+'.m4a':null);
  if(!e)return '';
  if(typeof e==='object')e=e.url||e.file||'';
  if(!e)return '';
  if(/^(https?:)?\/\//.test(e)||e.startsWith('data:')||e.startsWith('blob:')||e.startsWith('/'))return e;
  const B=C.bm(b),base=m.baseUrls&&B?(m.baseUrls[B.testament]||m.baseUrls):'';
  if(typeof base==='string'&&base)return base.replace(/\/?$/,'/')+e;
  return m.baseUrl?m.baseUrl.replace(/\/?$/,'/')+e:'';
 }
 function choose(m,b,c){
  const t=C.trans();
  const bsb=m&&(m.bsb||m.BSB||m.translations?.bsb||m.translations?.BSB||m.versions?.bsb||m.versions?.BSB);
  if(t==='bsb'||t==='side'){
   const u=urlFor(bsb,b,c);
   if(u)return {url:u,version:'BSB',manifest:bsb};
  }
  return {url:urlFor(m,b,c),version:'KJV',manifest:m};
 }
 const label=ch=>C.trans()!=='kjv'?'Listen ('+ch.version+')':'Listen';

 function unpack(data,c){
  if(!data)return [];
  const d=Array.isArray(data.verses)?data.verses:(data.chapters?data.chapters[c]:data[c]);
  if(!d)return [];
  if(Array.isArray(d)&&typeof d[0]==='object')return d.map(v=>({v:+(v.verse??v.v),start:+(v.startMs??v.start),end:+(v.endMs??v.end)}));
  if(Array.isArray(d)){const out=[];for(let i=0;i+2<d.length;i+=3)out.push({v:+d[i],start:+d[i+1],end:+d[i+2]});return out}
  return [];
 }
 async function timings(ch,b,c){
  const m=ch.manifest||{},key=b+'/'+c,entry=m.chapters?.[key];
  let template=entry&&typeof entry==='object'?(entry.timings||entry.timingUrl):'';
  let whole=false;
  if(!template){template=m.timings||('data/narration-timings/'+ch.version.toLowerCase()+'/{book}.json');whole=!!m.timings&&!/\{(book|chapter|ch)\}/.test(template);}
  if(template&&typeof template==='object'){template=template[key]||template[b]||'';}
  if(!template||whole)return [];
  const path=template.replaceAll('{book}',encodeURIComponent(b)).replaceAll('{chapter}',String(c)).replaceAll('{ch}',String(c));
  if(!books.has(path))books.set(path,C.j(path).catch(()=>{books.delete(path);return null}));
  return unpack(await books.get(path),c);
 }

 function bounds(){
  let top=0,bottom=innerHeight;
  for(const e of document.querySelectorAll('#view .reader .rbar,header,.topbar')){
   const cs=getComputedStyle(e),r=e.getBoundingClientRect();
   if((cs.position==='sticky'||cs.position==='fixed')&&r.height&&r.top<=2&&r.bottom>0&&r.bottom<innerHeight/2)top=Math.max(top,r.bottom);
  }
  const nav=document.getElementById('bnav'),p=state?.panel||document.getElementById('lw-listen-player');
  if(nav&&nav.getClientRects().length)bottom=Math.min(bottom,nav.getBoundingClientRect().top);
  if(p&&!p.classList.contains('closing'))bottom=Math.min(bottom,p.getBoundingClientRect().top);
  else bottom=Math.min(bottom,bottom-52);
  return {top,bottom};
 }
 function verses(version){
  const root=document.querySelector('#view .reader .verses');if(!root)return [];
  const side=root.querySelector('.side');
  if(side){
   return [...side.querySelectorAll(':scope > .v[data-v]')].filter((e,i)=>i%2===(version==='BSB'?1:0));
  }
  return [...root.querySelectorAll('.v[data-v]')];
 }
 function firstVisible(version){
  const vs=verses(version==='KJV'&&C.trans()==='bsb'?'BSB':version),{top,bottom}=bounds();
  let any=false,last=1;
  for(let i=0;i<vs.length;i++){
   const e=vs[i],r=e.getBoundingClientRect();if(!r.height)continue;
   last=+e.dataset.v;
   if(r.bottom>top+8&&r.top<bottom-8){
    // Skip a verse whose remaining lines are only the end of the previous verse.
    const next=vs.slice(i+1).find(n=>n.getBoundingClientRect().height);
    const visible=Math.min(r.bottom,bottom)-Math.max(r.top,top);
    if(r.top<top-8&&next&&next.getBoundingClientRect().top<bottom-8&&
       visible<(bottom-top)*.25)continue;
    any=true;return +e.dataset.v;
   }
  }
  if(!any&&vs.length){
   const lastRect=vs[vs.length-1].getBoundingClientRect();
   if(lastRect.bottom<=top+8)return last;
  }
  return 1;
 }
 function chosenVerse(key,version){
  if(tapped&&tapped.key===key){
   const v=tapped.v;tapped=null;return v;
  }
  return firstVisible(version);
 }
 function findTime(list,ms){
  let found=list[0]||null;
  for(const x of list){if(x.start<=ms+1)found=x;else break}
  return found;
 }
 function clearHighlight(){
  document.querySelectorAll('.lw-listening').forEach(e=>e.classList.remove('lw-listening'));
  document.querySelectorAll('.lw-listen-kjv').forEach(e=>e.remove());
 }
 function dock(s){
  const nav=document.getElementById('bnav');
  let bottom=0;
  if(nav&&nav.getClientRects().length&&getComputedStyle(nav).display!=='none'){
   bottom=Math.max(0,innerHeight-nav.getBoundingClientRect().top);
  }
  s.panel.style.bottom=bottom+'px';
 }
 function follow(e){
  const {top,bottom}=bounds(),r=e.getBoundingClientRect();
  if(r.top>=top+4&&(r.bottom<=bottom-4||(r.height>bottom-top&&r.top<top+40)))return;
  const y=Math.max(0,scrollY+r.top-top-Math.max(16,Math.min(80,(bottom-top)*.2)));
  scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 }
 function update(s=state,force=false){
  if(!s||state!==s)return;
  dock(s);
  const a=s.audio,ms=(s.ready?a.currentTime:s.initial/1000)*1000;
  let x=findTime(s.times,ms);
  // At an exact initial seek, retain the requested verse.
  const v=x?x.v:s.startVerse;
  const pos=s.panel.querySelector('.lwlp-pos');
  const text=C.bm(s.b).name+' '+s.c+':'+v+' · '+s.ch.version;
  if(pos.textContent!==text)pos.textContent=text;
  const dur=isFinite(a.duration)&&a.duration>0?a.duration:(s.times.at(-1)?.end||0)/1000;
  s.panel.querySelector('.lwlp-fill').style.width=(dur?Math.min(100,Math.max(0,ms/1000/dur*100)):0)+'%';
  const progress=s.panel.querySelector('.lwlp-progress');
  progress.setAttribute('aria-valuenow',String(Math.round(dur?ms/10/dur:0)));
  const playing=!s.userPaused;
  if(s.playingIcon!==playing){
   s.playingIcon=playing;
   const b=s.panel.querySelector('[data-lp="toggle"]');
   b.innerHTML=playing?PAUSE:PLAY;
   b.setAttribute('aria-label',playing?'Pause listening':'Resume listening');
  }
  if(route()!==s.key)return;
  const existing=document.querySelector('#view .reader .lw-listening');
  if(!force&&s.current===v&&existing&&existing.isConnected)return;
  const changed=s.current!==v;
  clearHighlight();s.current=v;
  let e=verses(s.ch.version).find(n=>+n.dataset.v===v);
  if(s.ch.version==='KJV'&&C.trans()==='bsb'&&e){
   const t=s.kjv?.ch[+s.c-1]?.[v-1];
   if(t){
    const p=document.createElement('p');p.className='lw-listen-kjv lw-listening';p.dataset.narrationVerse=String(v);
    p.innerHTML='<b>KJV '+v+'</b> '+C.escKjv(t);
    e.after(p);
    if(changed||force)follow(p);
    return;
   }
  }
  if(e){
   e.classList.add('lw-listening');
   if(changed||force)follow(e);
  }
 }
 function close(){
  const s=state;if(!s)return;
  state=null;clearInterval(timer);timer=0;
  try{s.audio.pause();s.audio.removeAttribute('src');s.audio.load();}catch(e){}
  clearHighlight();C.stopped(s);
  s.panel.classList.add('closing');s.panel.setAttribute('inert','');
  const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:200;
  setTimeout(()=>s.panel.remove(),delay);
 }
 function syncButtons(){
  document.querySelectorAll('#view [data-nar-key]').forEach(b=>{
   const on=!!state&&state.key===b.dataset.narKey;
   b.classList.toggle('on',on);
   const text=b.dataset.narLabel||'Listen';
   const span=b.querySelector('.lwlp-listen-text');
   if(span)span.textContent=text;else b.textContent=text;
  });
 }
 function seek(s,v){
  const x=s.times.find(t=>t.v===v)||s.times.find(t=>t.v>v)||s.times[0];
  s.startVerse=x?x.v:v;
  s.initial=x?x.start:0;
  if(s.ready){
   s.audio.currentTime=s.initial/1000;
   s.initialSeek=s.audio.currentTime;
  }
  update(s,true);
 }
 async function start(b,c,explicit){
  c=+c;const key=b+'/'+c;
  const m=await C.manifest(),ch=choose(m,b,c);
  if(!ch.url){C.toast('Audio unavailable');return}
  // This path is only used by callers that already loaded the manifest.
  return begin(b,c,ch,explicit);
 }
 function begin(b,c,ch,explicit){
  const key=b+'/'+c;
  const versionForView=ch.version;
  const v=+explicit||chosenVerse(key,versionForView);
  close();
  const audio=new Audio();audio.preload='auto';audio.muted=true;
  const panel=document.createElement('div');
  document.querySelectorAll('#lw-listen-player').forEach(e=>e.remove());
  panel.id='lw-listen-player';panel.setAttribute('role','region');panel.setAttribute('aria-label','Listening player');
  panel.setAttribute('data-lw-shared-overlay','');
  panel.innerHTML='<button type="button" data-lp="toggle" aria-label="Pause listening">'+PAUSE+'</button>'
   +'<span class="lwlp-pos"></span>'
   +'<div class="lwlp-progress" role="progressbar" aria-label="Listening progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="lwlp-fill"></i></div>'
   +'<button type="button" class="lwlp-speed" data-lp="speed" aria-label="Playback speed '+speed+'×">'+speed+'x</button>'
   +'<button type="button" class="lwlp-close" data-lp="close" aria-label="Close listening player" data-lw-close>'+CLOSE+'</button>';
  const s={b,c:+c,key,ch,audio,panel,times:[],startVerse:v,initial:0,ready:false,userPaused:false,current:null,playingIcon:true,seekLog:[]};
  state=s;C.started(s);document.body.appendChild(panel);dock(s);syncButtons();
  panel.querySelector('.lwlp-pos').textContent=C.bm(b).name+' '+c+':'+v+' · '+ch.version;
  panel.addEventListener('click',e=>{
   const btn=e.target.closest('[data-lp]');
   if(btn?.dataset.lp==='close'){close();return}
   if(btn?.dataset.lp==='toggle'){togglePause();return}
   if(btn?.dataset.lp==='speed'){
    const rates=[1,1.25,1.5,2,.75];speed=rates[(rates.indexOf(speed)+1)%rates.length];
    audio.defaultPlaybackRate=speed;audio.playbackRate=speed;
    btn.textContent=speed+'x';btn.setAttribute('aria-label','Playback speed '+speed+'×');
   }
   const pr=e.target.closest('.lwlp-progress');
   if(pr&&s.ready&&isFinite(audio.duration)){
    const r=pr.getBoundingClientRect();audio.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*audio.duration;update(s);
   }
  });
  const fail=()=>{if(state!==s)return;close();C.toast('Audio unavailable')};
  audio.addEventListener('ended',()=>{if(state===s)close()});
  audio.addEventListener('error',fail);
  for(const ev of ['timeupdate','seeked','durationchange'])audio.addEventListener(ev,()=>{
   if(state!==s)return;
   if(ev==='seeked')s.seekLog.push({time:audio.currentTime,verse:s.current});
   update(s);
  });
  audio.addEventListener('loadedmetadata',()=>{audio.defaultPlaybackRate=speed;audio.playbackRate=speed});
  const metadata=new Promise((resolve,reject)=>{
   if(audio.readyState>=1)resolve();
   else{audio.addEventListener('loadedmetadata',resolve,{once:true});audio.addEventListener('error',()=>reject(new Error('audio')),{once:true});}
  });
  const data=timings(ch,b,+c);
  const kjv=ch.version==='KJV'&&C.trans()==='bsb'?C.loadKjv(b).catch(()=>null):Promise.resolve(null);
  audio.src=ch.url;
  // Unlock playback during the tap; keep it muted until the requested verse is reached.
  const playing=audio.play();
  playing.catch(err=>{if(state===s&&err?.name!=='AbortError'&&!s.userPaused)fail()});
  Promise.all([metadata,data,kjv]).then(([,ts,k])=>{
   if(state!==s)return;
   s.times=ts;s.kjv=k;s.ready=true;
   seek(s,s.startVerse);
   audio.muted=false;
   if(s.userPaused)audio.pause();
   else if(audio.paused)audio.play().catch(fail);
   update(s);
  }).catch(fail);
  timer=setInterval(()=>update(s),150);
  return s;
 }

 function togglePause(){
  const s=state;if(!s)return;
  if(!s.userPaused){s.userPaused=true;s.audio.pause()}
  else{s.userPaused=false;if(s.ready)s.audio.play().catch(()=>{if(state===s){close();C.toast('Audio unavailable')}})}
  update(s);
 }
 function toggle(button){
  const [b,c]=button.dataset.narKey.split('/');
  C.manifest().then(m=>{
   // Manifest is already cached by the reader.
   const ch=choose(m,b,+c);
   handle(b,+c,ch);
  });
  if(C.cached()){
   // Handled synchronously below by the reader's cached manifest.
  }
 }
 // Use the manifest captured when the reader rendered, so play() starts inside the user gesture.
 let currentManifest=null;
 function register(m,b,c){
  currentManifest=m;
  const ch=choose(m,b,c);
  if(tapped&&tapped.key!==b+'/'+c)tapped=null;
  return {url:ch.url,label:label(ch)};
 }
 function handle(b,c,ch){
  if(!ch.url)return;
  const key=b+'/'+c;
  if(state&&state.key===key){
   if(tapped&&tapped.key===key){
    const v=tapped.v;tapped=null;
    if(state.ch.version!==ch.version)return begin(b,c,ch,v);
    seek(state,v);
    if(state.userPaused)togglePause();
    return;
   }
   if(state.ch.version!==ch.version)return begin(b,c,ch,state.current||state.startVerse);
   if(state.userPaused){togglePause();return}
   togglePause();return;
  }
  begin(b,c,ch);
 }
 function click(button){
  const p=button.dataset.narKey.split('/'),b=p[0],c=+p[1];
  if(currentManifest)handle(b,c,choose(currentManifest,b,c));
 }
 async function mount(sec,b,c){
  if(!currentManifest)return;
  const ch=choose(currentManifest,b,c),head=sec.querySelector('.rk-slot-reader');
  sec.querySelectorAll('.lwlp-banner').forEach(e=>e.remove());
  if(!ch.url||!head)return;
  const btn=document.createElement('button');btn.type='button';btn.className='lwlp-banner';
  btn.dataset.a='listen-ch';btn.dataset.narKey=b+'/'+c;btn.dataset.narUrl=ch.url;
  btn.dataset.narLabel=label(ch);
  btn.setAttribute('aria-label',label(ch)+', '+C.bm(b).name+' '+c);
  const inner=document.createElement('span');inner.className='lwlp-listen-text';inner.textContent=label(ch);
  btn.innerHTML=HEAD;btn.appendChild(inner);head.appendChild(btn);
  syncButtons();
 }

 document.addEventListener('click',e=>{
  const v=e.target.closest?.('#view .reader .verses .v[data-v]');
  if(v&&!e.target.closest('a')&&route())tapped={key:route(),v:+v.dataset.v};
  const from=e.target.closest?.('[data-lw-listen-verse]');
  if(from){
   e.preventDefault();e.stopPropagation();
   const p=from.dataset.lwListenVerse.split('.'),b=p[0],c=+p[1],v=+p[2];
   if(currentManifest){C.closeSheet();tapped=null;handleVerse(b,c,v)}
  }
 },true);
 function handleVerse(b,c,v){
  const ch=choose(currentManifest,b,c);
  if(state&&state.key===b+'/'+c&&state.ch.version===ch.version){
   seek(state,v);if(state.userPaused)togglePause();
  }else begin(b,c,ch,v);
 }
 // A verse sheet offers direct playback from the verse the reader tapped.
 function decorateVerseSheet(){
  const sheet=document.getElementById('sheet');
  if(!sheet||sheet.hidden||!currentManifest||!route())return;
  const actions=sheet.querySelector('.psacts');if(!actions||sheet.querySelector('[data-lw-listen-verse]'))return;
  const ref=sheet.dataset.key||actions.querySelector('[data-desk-ref]')?.getAttribute('data-desk-ref')||'';
  const p=ref.split('.');if(p.length!==3||p[0]+'/'+p[1]!==route())return;
  const ch=choose(currentManifest,p[0],+p[1]);if(!ch.url)return;
  const b=document.createElement('button');b.type='button';b.className='lwlp-verse';
  b.dataset.lwListenVerse=ref;b.innerHTML=HEAD;
  const t=document.createElement('span');t.textContent=label(ch)+' from '+C.bm(p[0]).name+' '+p[1]+':'+p[2];b.appendChild(t);
  actions.after(b);
 }
 const sheet=document.getElementById('sheet');
 if(sheet)new MutationObserver(decorateVerseSheet).observe(sheet,{childList:true,subtree:true});

 // User scrolling replaces a previously tapped selection with the current reading position.
 const manual=e=>{
  if(e.target instanceof Element&&e.target.closest('#sheet,#modal,#lw-listen-player'))return;
  if(!document.getElementById('sheet')?.hidden)return;
  tapped=null;
 };
 addEventListener('wheel',manual,{passive:true});
 addEventListener('touchmove',manual,{passive:true});
 addEventListener('hashchange',()=>{
  if(state&&route()!==state.key)close();
  if(tapped&&tapped.key!==route())tapped=null;
 });
 addEventListener('resize',()=>{if(state)dock(state)});

 function translated(m,b,c){
  if(!state||state.key!==b+'/'+c)return;
  const ch=choose(m,b,c),s=state;
  if(ch.version!==s.ch.version){
   begin(b,+c,ch,s.current||s.startVerse);
  }else if(ch.version==='KJV'&&C.trans()==='bsb'&&!s.kjv){
   C.loadKjv(b).then(k=>{if(state===s){s.kjv=k;clearHighlight();update(s,true)}}).catch(()=>{});
  }else{clearHighlight();update(s,true)}
 }
 C.expose?.();
 window.LWListen={mount,state:()=>state};
 return {register,click,close,translated,syncButtons,get audio(){return state?.audio||null},get key(){return state?.key||''}};
}
