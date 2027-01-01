/* Living Word boot: frame-buster, start-up fallback, footer toggle. External file so the CSP can keep script-src 'self'. */
(function(){
  try{var at=localStorage.getItem('lw.appTheme');document.documentElement.dataset.appTheme=(at==='grace-rose'||at==='radiant-crimson'||at==='campfire'||at==='stable'||at==='heavens'||at==='still-waters'||at==='pillar-of-fire'||at==='galilee-dawn'||at==='upper-room'||at==='treasures-of-the-snow'||at==='bow-in-the-cloud'||at==='gethsemane-moonlight'||at==='evening-and-morning')?at:'classic';var cm=localStorage.getItem('lw.colorMode');document.documentElement.dataset.colorMode=(cm==='light')?'light':'dark';if(localStorage.getItem('lw.bgPic')==='0')document.documentElement.dataset.bgPic='off';if(localStorage.getItem('lw.bgScroll')==='0')document.documentElement.dataset.bgScroll='off';document.documentElement.dataset.readVeil=localStorage.getItem('lw.readVeil')==='0'?'off':'on';document.documentElement.dataset.reader=/^#\/read\//.test(location.hash||'')?'on':'off'}catch(e){}
  if(window.top!==window.self){document.documentElement.style.display='none';try{window.top.location=window.self.location.href}catch(e){}return}
  if(window.LWShortLink)window.LWShortLink.normalizeLocation();
  function fail(){var v=document.getElementById('view');if(!v)return;v.textContent='';
    var s=document.createElement('section');s.className='block lwfail';
    var h=document.createElement('h1');h.className='display sm';h.textContent='Living Word could not start';
    var p=document.createElement('p');p.className='dim';p.textContent='Something went wrong loading Living Word. Restart the app.';
    var b=document.createElement('button');b.className='btn gold';b.textContent='Try again';b.addEventListener('click',function(){location.reload()});
    s.appendChild(h);s.appendChild(p);s.appendChild(b);v.appendChild(s)}
  window.LW_FAIL=fail;
  setTimeout(function(){var v=document.getElementById('view');if(v&&!v.children.length)fail()},12000);
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js?v=0.1.140-1bd7c1c8',{scope:'./',updateViaCache:'none'}).then(function(r){return r.update();}).catch(function(){});});
  }
  document.addEventListener('DOMContentLoaded',function(){var f=document.querySelector('.footc');if(!f)return;f.addEventListener('click',function(){var t=document.querySelector('.foott'),o=t.hidden;t.hidden=false;requestAnimationFrame(function(){t.classList.toggle('on',o)});f.setAttribute('aria-expanded',o);if(o){try{history.pushState(Object.assign({},history.state||{},{lw:'app',panel:1,foot:1}),'')}catch(z){}}else if(history.state&&history.state.foot){history.back()}/* 0.1.59: Back closes the footer reveal */if(!o)setTimeout(function(){if(!t.classList.contains('on'))t.hidden=true},450)})});
})();
