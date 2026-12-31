
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const VID=/^[A-Za-z0-9_-]{11}$/;
const SIZES=['maxresdefault','hqdefault','mqdefault'];
const url=(id,step)=>'https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/'+SIZES[step]+'.jpg';
if(!document.getElementById('sermoncard-css')){
 const l=document.createElement('link');l.id='sermoncard-css';l.rel='stylesheet';
 l.href='sermoncard.css'+new URL(import.meta.url).search;document.head.appendChild(l);
}
export function sermonVideoId(v){
 if(!v)return '';
 const id=v.videoId||v.youtubeId||v.id||'';
 return VID.test(id)?id:'';
}
function offline(){return typeof navigator!=='undefined'&&navigator.onLine===false}
function fallback(box){
 const img=box.querySelector('img');
 if(img)img.remove();
 box.dataset.state='failed';
}
function next(img){
 const box=img.closest('.sc-thumb');if(!box||!img.isConnected)return;
 const step=Number(img.dataset.step||0)+1;
 if(offline()||step>=SIZES.length){fallback(box);return}
 img.dataset.step=String(step);
 img.src=url(box.dataset.video,step);
}
document.addEventListener('load',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement)||!img.matches('.sc-thumb img'))return;
 if(img.naturalWidth<=120){next(img);return}
 img.closest('.sc-thumb').dataset.state='loaded';
},true);
document.addEventListener('error',e=>{
 const img=e.target;if(img instanceof HTMLImageElement&&img.matches('.sc-thumb img'))next(img);
},true);
addEventListener('offline',()=>document.querySelectorAll('.sermon-card .sc-thumb').forEach(fallback));
addEventListener('online',()=>{
 document.querySelectorAll('.sermon-card .sc-thumb[data-state=failed]').forEach(box=>{
  const id=box.dataset.video;if(!VID.test(id||''))return;
  const img=document.createElement('img');img.alt='';img.loading='lazy';img.decoding='async';img.className='wthumbimg';img.dataset.step='0';
  box.dataset.state='loading';img.src=url(id,0);box.prepend(img);
 });
});

export function SermonCard(v,opts={}){
 const classic=!!opts.classic;
 const id=classic?'':sermonVideoId(v);
 const href=opts.href||(classic?'#/watch/c/':'#/watch/')+encodeURIComponent(v.id||'');
 const layout=opts.layout||'card';
 const classes=['sermon-card',layout==='card'?'wcard':layout==='day'?'wsod':layout==='suggestion'?'sc-suggestion':'sc-row',opts.className||''].filter(Boolean).join(' ');
 const failed=!id||offline();
 const thumb='<span class="wthumb sc-thumb" aria-hidden="true" data-video="'+E(id)+'" data-state="'+(failed?'failed':'loading')+'">'+(failed?'':'<img class="wthumbimg" src="'+E(url(id,0))+'" data-step="0" alt="" loading="lazy" decoding="async">')+'<span class="sc-play">▶</span></span>';
 const meta=opts.meta!==undefined?opts.meta:(classic?[v.preacher,v.year]:[v.speaker,v.date?(v.approx?'about ':'')+v.date:'',v.duration]).filter(Boolean).join(' · ');
 const extras=(v.type==='lecture'?'<i class="wtype">Lecture</i>':v.type==='class'?'<i class="wtype">Class</i>':'')
  +(v.disputed?'<i class="wdisp">Disputed</i>':'')+(v.sample?'<i class="wsample">Sample</i>':'');
 const copy='<span class="sc-copy">'+(opts.label?'<small class="eyebrow">'+E(opts.label)+'</small>':'')+'<b>'+E(v.title)+'</b>'+(meta?'<small>'+E(meta)+'</small>':'')+extras+'</span>';
 if(layout==='suggestion')return '<span class="'+E(classes)+'">'+thumb+copy+'</span>';
 return '<a class="'+E(classes)+'" href="'+E(href)+'">'+thumb+copy+'</a>';
}
