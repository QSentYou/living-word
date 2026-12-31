/* 0.1.53 Watch sermon hub (mechanics). Behind flag feature.watch (off on the live site). Data: data/watch/index.json (docs/WATCH-PACK-FORMAT.md).
   Player: official YouTube embed only (https://www.youtube-nocookie.com/embed/<id>), never rehosted or downloaded. No YouTube JS API, no third-party scripts. */
let C=null,D=null,loading=null;
const Store_scene=()=>{const m=/^#\/scene\/([^\/?]+)/.exec(location.hash);return m?decodeURIComponent(m[1]):null}
const LS=window.localStorage;
const g=(k,d)=>{try{const v=LS.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const s=(k,v)=>{try{LS.setItem(k,JSON.stringify(v))}catch(e){}};
(()=>{try{const q=new URLSearchParams(location.search).get('lwwatch');if(q==='off')LS.removeItem('lw.watchQA');else if(q==='on'||q==='1')s('lw.watchQA',true)}catch(e){}})();
export const watchOn=()=>!!(C&&C.flagOn())||g('lw.watchQA',false)===true;
const E=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const VID=/^[A-Za-z0-9_-]{11}$/;
async function load(){if(D)return D;if(!loading)loading=fetch('data/watch/index.json').then(r=>r.ok?r.json():{videos:[]}).catch(()=>({videos:[]})).then(d=>{D=(d&&Array.isArray(d.videos)?d.videos:[]).filter(v=>v&&VID.test(v.id||'')&&v.title);return D});return loading}
const byId=id=>(D||[]).find(v=>v.id===id);
/* 0.1.57: classic sermons (public-domain text and audio, opened on their source sites) */
let CL=null;async function loadCL(){if(CL)return CL;try{const r=await fetch('data/watch/classics.json');CL=r.ok?((await r.json()).sermons||[]):[]}catch(e){CL=[]}return CL}
const TYPE={lecture:'Lecture',class:'Class'};const typeTag=v=>TYPE[v.type]?'<i class="wtype">'+TYPE[v.type]+'</i>':'';const dispTag=v=>v.disputed?'<i class="wdisp">Disputed</i>':'';
const ccard=c=>'<a class="wcard wclassic" href="#/watch/c/'+E(c.id)+'"><span class="wthumb" aria-hidden="true">'+PLAY+'</span><b>'+E(c.title)+'</b><small>'+[c.preacher,c.year].filter(Boolean).map(E).join(' \u00b7 ')+'</small>'+dispTag(c)+'</a>';
async function classic(id){const L=await loadCL();const c=L.find(x=>x.id===id);if(!c){location.replace('#/watch');return}
 const refs=(c.passages||[]).map(p=>E(p.asPrinted||p.ref)).join('; ');const ex=u=>/^https:\/\//.test(u||'')?E(u):'';
 C.view.innerHTML='<section class="page watchv wcl"><a class="xclose" href="#/watch" aria-label="Close">'+C.I.x+'</a>'+C.top()+'<p class="eyebrow">Classic sermon'+(c.disputed?' \u00b7 Disputed':'')+'</p><h1 class="ptitle">'+E(c.title)+'</h1><p class="dim">'+[c.preacher,c.year,c.tradition].filter(Boolean).map(E).join(' \u00b7 ')+'</p>'+(refs?'<p class="wrefs">'+refs+'</p>':'')+(c.disputed&&c.disputedNote?'<p class="dim small">'+E(c.disputedNote)+'</p>':'')
  +'<div class="row">'+(c.text&&ex(c.text.url)?'<a class="btn gold" href="'+ex(c.text.url)+'" target="_blank" rel="noopener noreferrer">Read the sermon</a>':'')+(c.audio&&ex(c.audio.itemUrl||c.audio.url)?'<a class="btn" href="'+ex(c.audio.itemUrl||c.audio.url)+'" target="_blank" rel="noopener noreferrer">Listen</a>':'')+'</div>'
  +'<p class="dim wsrc">'+(c.text?'Text: '+E(c.text.source)+'. '+E(c.text.license)+'. ':'')+(c.audio?'Audio: '+E(c.audio.source)+(c.audio.reader?', read by '+E(c.audio.reader):'')+'. '+E(c.audio.license)+'.':'')+' Opens on the source site.</p></section>';document.title=c.title+' \u00b7 Living Word'}
/* refs -> list of [book, chapter] */
function chapters(v){const out=[];for(const r of v.refs||[]){if(!Array.isArray(r)||!r[0])continue;const b=r[0],c=r[1];
 if(Array.isArray(c)){if(r[2]===true||v.range===true){for(let k=+c[0];k<=+c[1];k++)out.push([b,k])}else c.forEach(k=>out.push([b,+k]))}
 else if(c!=null)out.push([b,+c]);else out.push([b,0])}
 return out}
const matches=(v,b,c)=>chapters(v).some(([x,k])=>x===b&&(k===0||k===+c));
const refText=v=>(v.refs||[]).map(r=>{const c=r[1];const cs=Array.isArray(c)?((r[2]===true||v.range===true)?c[0]+'\u2013'+c[1]:c.join(', ')):c;return C.bookName(r[0])+(cs!=null?' '+cs:'')}).join('; ');
const dateText=v=>v.date?(v.approx?'about ':'')+v.date:'';
const meta=v=>[v.speaker,dateText(v),v.duration].filter(Boolean).map(E).join(' \u00b7 ');
const later=()=>g('lw.watchLater',[]),cont=()=>g('lw.watchCont',[]);
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
function card(v,wide){return '<a class="wcard'+(wide?' wide':'')+'" href="#/watch/'+E(v.id)+'"><span class="wthumb" aria-hidden="true">'+PLAY+'</span><b>'+E(v.title)+'</b><small>'+meta(v)+'</small>'+typeTag(v)+dispTag(v)+(v.sample?'<i class="wsample">Sample</i>':'')+'</a>'}
function row(title,list,empty){if(!list.length&&!empty)return '';return '<section class="wrow"><h2 class="h2">'+E(title)+'</h2>'+(list.length?'<div class="wstrip">'+list.map(v=>card(v)).join('')+'</div>':'<p class="dim wempty">'+E(empty)+'</p>')+'</section>'}
function groups(list,key){const m=new Map();list.forEach(v=>{const ks=key(v)||[];(Array.isArray(ks)?ks:[ks]).forEach(k=>{if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push(v)})});return m}
function groupRows(title,m){if(!m.size)return '';let h='<h2 class="h2 wsec">'+E(title)+'</h2>';for(const [k,l] of m)h+=row(k,l);return h}
const dayPick=()=>{const d=Math.floor(Date.now()/864e5);return D[d%D.length]};
async function hub(){await load();const V=D,L=later().map(byId).filter(Boolean),K=cont().map(byId).filter(Boolean);
 let h='<section class="page watchp">'+C.top()+'<p class="eyebrow">Watch</p><h1 class="ptitle">Sermons</h1>';
 if(!V.length){h+='<p class="dim">Sermons are coming soon.</p></section>';C.view.innerHTML=h;return}
 if(V.some(v=>v.sample))h+='<p class="wnote">Sample entries for testing. These are placeholders, not real sermons.</p>';
 const sod=dayPick();h+='<a class="wsod" href="#/watch/'+E(sod.id)+'"><span class="wthumb" aria-hidden="true">'+PLAY+'</span><span><small class="eyebrow">Sermon of the day</small><b>'+E(sod.title)+'</b><small>'+meta(sod)+'</small></span></a>';
 h+=row('Continue watching',K,'Nothing watched yet. Open a sermon and it will appear here.');
 h+=row('Watch later',L,'Nothing saved yet. Use Watch later on a sermon to keep it here.');
 h+=groupRows('Pastors',groups(V.filter(v=>v.kind!=='classic'),v=>v.speaker));
 {const CLs=await loadCL();if(CLs.length)h+='<h2 class="h2 wsec">Classic sermons</h2><section class="wrow"><div class="wstrip">'+CLs.map(ccard).join('')+'</div></section>'}
 h+=groupRows('Topics',groups(V,v=>v.topics));
 C.view.innerHTML=h+'</section>';document.title='Watch \u00b7 Living Word'}
const notes=()=>g('lw.watchNotes',{});
async function player(id){await load();const v=byId(id);if(!v){location.replace('#/watch');return}
 const k=cont().filter(x=>x!==id);k.unshift(id);s('lw.watchCont',k.slice(0,20));
 const inL=later().includes(id),n=notes()[id]||'';
 const src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.id),yt='https://www.youtube.com/watch?v='+encodeURIComponent(v.id);
 C.view.innerHTML='<section class="page watchv"><a class="xclose" href="#/watch" aria-label="Close">'+C.I.x+'</a>'+C.top()+'<div class="wplay"><div class="wframe"><iframe src="'+src+'" title="'+E(v.title)+'" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>'
  +'<div class="winfo"><p class="eyebrow">'+(v.kind==='classic'?'Classic sermon':(TYPE[v.type]||'Sermon'))+(v.disputed?' \u00b7 Disputed':'')+(v.sample?' \u00b7 Sample':'')+'</p><h1 class="ptitle">'+E(v.title)+'</h1><p class="dim">'+meta(v)+'</p>'
  +(refText(v)?'<p class="wrefs">'+E(refText(v))+'</p>':'')+(v.topics&&v.topics.length?'<p class="wtopics">'+v.topics.map(t=>'<span>'+E(t)+'</span>').join('')+'</p>':'')
  +'<div class="row"><a class="btn gold" href="'+yt+'" target="_blank" rel="noopener noreferrer">Open in YouTube</a><button class="btn" type="button" data-wa="later" aria-pressed="'+inL+'">'+(inL?'Remove from Watch later':'Watch later')+'</button></div>'
  +'<p class="dim wsrc">'+(v.source?'Source: '+E(v.source)+'. ':'')+(v.license?E(v.license)+' ':'')+'Plays from YouTube. If the video does not show, use Open in YouTube.</p></div>'
  +'<div class="wnotes"><h2 class="h2">Sermon notes</h2><textarea id="wnote" rows="6" maxlength="5000" placeholder="Write notes on this sermon" aria-label="Sermon notes">'+E(n)+'</textarea><p class="dim wsaved" aria-live="polite"></p><div class="row"><button class="btn" type="button" data-wa="exp" data-f="txt">Export notes (.txt)</button><button class="btn" type="button" data-wa="exp" data-f="json">Export notes (.json)</button></div></div></div></section>';
 document.title=v.title+' \u00b7 Living Word';
 const ta=C.view.querySelector('#wnote');let t=0;ta.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{const o=notes();if(ta.value.trim())o[id]=ta.value;else delete o[id];s('lw.watchNotes',o);const m=C.view.querySelector('.wsaved');if(m)m.textContent='Saved on this device'},400)})}
function dl(body,type,name){const u=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);C.toast('Exported '+name)}
async function exportNotes(fmt){await load();const o=notes();const ids=Object.keys(o).filter(id=>String(o[id]).trim());
 if(fmt==='json'){dl(JSON.stringify({app:'Living Word',kind:'sermon notes',exported:new Date().toISOString(),sermons:ids.map(id=>{const v=byId(id)||{};return {id,title:v.title||id,speaker:v.speaker||'',notes:o[id]}})},null,1),'application/json','living-word-sermon-notes.json');return}
 const L=['Living Word: sermon notes',''];ids.forEach(id=>{const v=byId(id)||{};L.push((v.title||id)+(v.speaker?' ('+v.speaker+')':''));L.push(o[id]);L.push('')});dl(L.join('\n'),'text/plain','living-word-sermon-notes.txt')}
export async function watchRoute(p){if(!watchOn()){C.view.innerHTML='<section class="page">'+C.top()+'<p class="dim" style="padding-top:40px">Watch is not available yet.</p></section>';return}
 if(p[1]==='c'&&p[2])await classic(decodeURIComponent(p[2]));else if(p[1])await player(decodeURIComponent(p[1]));else await hub()}
/* Home sermon thumbnail: max resolution, then standard thumbnail, otherwise the existing dark box. */
function homeThumb(box,id){
 if(!box||!VID.test(id||''))return;
 const img=new Image();img.alt='';img.decoding='async';img.className='wthumbimg';
 let fallback=false;
 const set=kind=>{img.src='https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/'+kind+'.jpg'};
 const fail=()=>{if(!fallback){fallback=true;set('hqdefault')}else{img.onload=img.onerror=null;img.remove()}};
 img.onload=()=>{if(img.naturalWidth<=120){fail();return}box.prepend(img)};
 img.onerror=fail;
 set('maxresdefault');
}
/* Home card */
export async function homeCard(){if(!watchOn())return;await load();if(!D.length)return;const home=location.hash||'#/';if(home!=='#/'&&home!=='#')return;const v=dayPick();const host=C.view.querySelector('a.votd');if(!host||C.view.querySelector('.wsod'))return;
 host.insertAdjacentHTML('afterend','<a class="wsod whomesod" href="#/watch/'+E(v.id)+'"><span class="wthumb" aria-hidden="true">'+PLAY+'</span><span><small class="eyebrow">Sermon of the day'+(v.sample?' \u00b7 Sample':'')+'</small><b>'+E(v.title)+'</b><small>'+meta(v)+'</small></span></a>');
 homeThumb(C.view.querySelector('.whomesod .wthumb'),v.id)}
/* Reader button, only when a sermon matches this chapter */
export async function readerButton(b,c){if(!watchOn())return;await load();const m=D.filter(v=>matches(v,b,c));if(!m.length)return;if(!location.hash.startsWith('#/read/'))return;
 dispatchEvent(new CustomEvent('lw-reader-watch',{detail:{b,c:+c,html:'<a class="rtlink wread" href="#/watch/chapter/'+E(b)+'/'+(+c)+'">'+PLAY+'Watch on this passage'+(m.length>1?' ('+m.length+')':'')+'</a>'}}))}
async function chapterList(b,c){await load();const m=D.filter(v=>matches(v,b,c));if(!m.length){location.replace('#/read/'+b+'/'+c);return}
 if(m.length===1){location.replace('#/watch/'+m[0].id);return}
 C.view.innerHTML='<section class="page watchp"><a class="xclose" href="#/read/'+E(b)+'/'+(+c)+'" aria-label="Close">'+C.I.x+'</a>'+C.top()+'<p class="eyebrow">Watch on this passage</p><h1 class="ptitle">'+E(C.refLabel(b,+c))+'</h1><div class="wgrid">'+m.map(v=>card(v,1)).join('')+'</div></section>'}
/* Scene end card: Go deeper */
export async function sceneEnd(sceneId){if(!watchOn())return;await load();const sc=(C.scenes()||[]).find(x=>x.id===sceneId);if(!sc)return;
  const m=D.filter(v=>chapters(v).some(([b,c])=>c===0?(sc.ranges||[]).some(r=>r[0]===b):(sc.ranges||[]).some(r=>r[0]===b&&c>=r[1]&&c<=(r.length>=5?r[3]:r[1]))));
 const end=document.querySelector('.player .p-end > div');if(!m.length||!end||end.querySelector('.wdeep'))return;
 end.insertAdjacentHTML('beforeend','<div class="wdeep"><p class="eyebrow">Go deeper</p><div class="wstrip">'+m.map(v=>card(v)).join('')+'</div></div>')}
export function initWatch(ctx){C=ctx;
 /* scene end card: add Go deeper when the end card is shown */
 new MutationObserver(()=>{if(!watchOn())return;const end=document.querySelector('.player .p-end');if(end&&!end.hidden&&!end.querySelector('.wdeep')){const id=Store_scene();if(id)sceneEnd(id)}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden'],childList:true});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-wa]');if(!b)return;const id=decodeURIComponent((location.hash.split('/')[2]||''));
  if(b.dataset.wa==='later'){let L=later();const on=L.includes(id);L=on?L.filter(x=>x!==id):[id,...L];s('lw.watchLater',L);b.setAttribute('aria-pressed',String(!on));b.textContent=on?'Watch later':'Remove from Watch later';C.toast(on?'Removed from Watch later':'Saved to Watch later')}
  if(b.dataset.wa==='exp')exportNotes(b.dataset.f)},false);
 /* route helper for chapter lists is reached through watchRoute */
}
export async function watchRouteAll(p){if(p[1]==='chapter'&&p[2]&&p[3]){if(!watchOn()){location.replace('#/read/'+p[2]+'/'+p[3]);return}await chapterList(p[2],p[3]);return}await watchRoute(p)}
