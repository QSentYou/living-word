/* Living Word boot: frame-buster, start-up fallback, footer toggle. External file so the CSP can keep script-src 'self'. */
(function(){
  if(window.top!==window.self){document.documentElement.style.display='none';try{window.top.location=window.self.location.href}catch(e){}return}
  function fail(){var v=document.getElementById('view');if(!v)return;v.textContent='';
    var s=document.createElement('section');s.className='block lwfail';
    var h=document.createElement('h1');h.className='display sm';h.textContent='Living Word could not start';
    var p=document.createElement('p');p.className='dim';p.textContent='Something did not load. Check your connection and try again.';
    var b=document.createElement('button');b.className='btn gold';b.textContent='Try again';b.addEventListener('click',function(){location.reload()});
    s.appendChild(h);s.appendChild(p);s.appendChild(b);v.appendChild(s)}
  window.LW_FAIL=fail;
  setTimeout(function(){var v=document.getElementById('view');if(v&&!v.children.length)fail()},12000);
  document.addEventListener('DOMContentLoaded',function(){var f=document.querySelector('.footc');if(!f)return;f.addEventListener('click',function(){var t=document.querySelector('.foott'),o=t.hidden;t.hidden=false;requestAnimationFrame(function(){t.classList.toggle('on',o)});f.setAttribute('aria-expanded',o);if(!o)setTimeout(function(){if(!t.classList.contains('on'))t.hidden=true},450)})});
})();
