let RBP=null;
function rbFor(q){ if(!RBP) RBP=fetch('data/role-backdrops.json').then(r=>r.json()).catch(()=>({role_to_backdrop:{},fallback:'household'})); return RBP.then(M=>{ if(q && (q.id==='timothy'||q.id==='titus'))return 'church'; if(!q) return M.fallback||'household'; const s=(M.role_to_backdrop||{})[q.role]||(M.role_to_backdrop||{})[q.title]||(M.role_to_backdrop||{})[q.label]||M.fallback||'household'; return /^[a-z]+$/.test(s)?s:'household'; }); }
/* Profile card layout (approved mock, local). Rearranges the rendered profile; data stays in the card files. */
const SCTH={'gen-1-creation':'creation','gen-2-eden':'eden','gen-4-cain-abel':'cain','gen-6-noah':'noah','gen-11-babel':'babel','gen-12-call-of-abram':'call-of-abram','gen-18-19-sodom':'sodom','gen-28-jacobs-ladder':'jacobs-ladder','gen-32-jacob-wrestles':'jacob-wrestles','exod-14-red-sea':'redsea','1sam-17-david-goliath':'goliath','gen-22-abraham-isaac':'isaac','gen-37-45-joseph':'joseph','exod-3-burning-bush':'burning-bush','exod-7-12-plagues-passover':'plagues-passover','exod-19-32-sinai-golden-calf':'sinai-golden-calf','matt-26-27-crucifixion':'crucifixion','john-20-resurrection':'resurrection','acts-19-ephesus':'ephesus','luke-2-nativity':'nativity','dan-6-daniel':'daniel','jonah-1-jonah':'jonah','josh-6-jericho':'jericho','josh-7-8-ai':'ai','judg-13-16-samson':'samson','ruth-1-4-ruth':'ruth','1sam-1-3-samuel-call':'samuel-call','1sam-16-david-anointed':'david-anointed','1kgs-3-8-solomon':'solomon','1kgs-18-elijah-carmel':'elijah-carmel','esth-2-8-esther':'esther','dan-3-fiery-furnace':'fiery-furnace','matt-3-4-baptism-temptation':'baptism-temptation','matt-14-feeding-walking-water':'feeding-walking-water','john-11-lazarus':'lazarus','acts-2-pentecost':'pentecost','acts-9-damascus-road':'damascus-road','rev-21-new-jerusalem':'new-jerusalem','acts-16-philippi-prison':'philippi-prison','acts-27-paul-shipwreck':'paul-shipwreck','judg-4-5-deborah':'deborah','judg-6-7-gideon':'gideon'};
const sceneCache=new Map();
const h2=(t,cls)=>'<h2 class="h2'+(cls?' '+cls:'')+'">'+t+'</h2>';

function namePlate(stageEl){
  const em=stageEl.querySelector(':scope > .portrait.emblem'); if(!em||em.dataset.np) return;
  const v=document.getElementById('view')||document;
  const h=v.querySelector('h1'); const name=h?h.textContent.trim():'';
  const on=v.querySelector('.chips.pstages .on, .chips.pstages .chip'); const label=on?on.textContent.trim():'';
  const hero=v.querySelector('.mhero, [class*="rb-"]'); const rb=hero?([...hero.classList].find(c=>/^rb-/.test(c))||''):'';
  let cite=''; const dd=stageEl.querySelector('.pcspec dd, dl dd'); if(dd){ const m=dd.textContent.match(/\(([^()]{2,40}\d+:\d+[^()]*)\)/); if(m) cite=m[1].trim(); }
  em.dataset.np='1'; em.classList.add('nameplate'); if(rb) em.classList.add(rb);
  em.setAttribute('role','img'); em.setAttribute('aria-label',name+(label?', '+label:''));
  em.innerHTML='<span class="np-em" aria-hidden="true">'+(em.querySelector('svg')?em.querySelector('svg').outerHTML:'')+'</span><b class="np-name">'+esc(name)+'</b>'+(label?'<span class="np-stage">'+esc(label)+'</span>':'')+'<i class="np-rule" aria-hidden="true"></i>'+(cite?'<span class="np-cite">'+esc(cite)+'</span>':'');
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
let cited=s=>/\d+:\d+/.test(String(s||''));
function stageSpec(stageEl){
  const dl=[...stageEl.querySelectorAll('dl')].find(d=>!d.closest('.pcspec')); if(!dl||dl.dataset.pc) return;/* N2: never regroup our own .pcspec output */
  const main=[],art=[];
  const artistic=new Set(['Build','Face','Hair','Beard','Skin','Clothing']);
  const kids=[...dl.children];
  for(let i=0;i<kids.length;i++){
    if(kids[i].tagName!=='DT')continue;
    const k=kids[i].textContent.trim(),dd=kids[i+1];
    if(!dd||!dd.textContent.trim()||['Height','Palette','Prompt tag'].includes(k))continue;
    const value=dd.textContent.trim();
    const full=!k||/^[-–—]$/.test(value)||(k==='Marks'&&(/^[“"‘']/.test(value)));
    if(k==='Marks'&&/^(?:[-–—]|none|n\/a)$/i.test(value))continue;
    const row=full?'<div class="pcrow pcrow-full"><dd>'+dd.innerHTML+'</dd></div>':'<div class="pcrow"><dt>'+esc(k)+'</dt><dd>'+dd.innerHTML+'</dd></div>';
    if((artistic.has(k)||k==='Marks')&&!cited(dd.textContent))art.push(row);
    else main.push(row);
  }
  let html=main.length?'<div class="pcgrp"><dl>'+main.join('')+'</dl></div>':'';
  const hair=stageEl.querySelector(':scope > .hairref');
  if(art.length||hair)html+='<details class="pcgrp pcartist"><summary>Artist\'s portrayal</summary><p class="dim tiny">Artistic reconstruction; Scripture does not describe their appearance.</p><dl>'+art.join('')+'</dl></details>';
  dl.outerHTML='<div class="pcspec" data-pc="1">'+html+'</div>';
  const spec=stageEl.querySelector('.pcspec');spec.dataset.pc='1';
  if(hair)spec.querySelector('.pcartist').appendChild(hair);
}

async function sceneArt(id, load){
  if(!sceneCache.has(id)) sceneCache.set(id, load(id).catch(()=>null));
  return sceneCache.get(id);
}

export async function dressProfile(ctx){
  const {view,p,mpData,placesForPerson,loadScene,scenes,flags}=ctx;
  const sec=view.querySelector('section.profile'); if(!sec||!p) return;
  if(sec.dataset.pc===p.id) return; sec.dataset.pc=p.id;
  sec.classList.add('pcprof');
  const E=ctx.esc;

  // hero
  const hero=sec.querySelector('.phero, .mhero');
  if(hero){
    hero.classList.add('pchart');
    const rb=[...hero.classList].find(c=>c.startsWith('rb-'));
    if(rb&&!hero.classList.contains('rb')) hero.classList.add('rb',rb);
  }

  // quote: keep the existing quote; add one on portrait cards only when the card names its quote verse
  if(p.quoteRef&&hero&&!sec.querySelector('.mpq')&&!sec.querySelector('.pcquote')){
    try{
      const [b,c,v]=p.quoteRef.split('.');
      const bk=await ctx.loadBook(b);
      const text=(bk.ch[+c-1]||[])[+v-1];
      if(text&&sec.isConnected){
        const q=document.createElement('blockquote'); q.className='pcquote';
        q.innerHTML='“'+(ctx.linkNames?ctx.linkNames(text,b+'.'+c+'.'+v,p.id):E(text))+'”<cite><a class="mpref" href="#/read/'+b+'/'+c+'/'+v+'">'+E(ctx.refLabel(b,+c,+v))+'</a></cite>';
        const host=hero.querySelector('.mcard')||hero; host.appendChild(q);
      }
    }catch(e){}
  } else if(hero&&!sec.querySelector('.mpq')&&!sec.querySelector('.pcquote')&&mpData){
    try{
      const d=await mpData(p.id);
      if(d&&d.ref&&d.text&&sec.isConnected&&!sec.querySelector('.pcquote')){
        const [b,c,v]=d.ref.split('.');
        const q=document.createElement('blockquote'); q.className='pcquote';
        q.innerHTML='“'+(ctx.linkNames?ctx.linkNames(d.text,d.ref,p.id):E(d.text))+'”<cite><a class="mpref" href="#/read/'+b+'/'+c+'/'+v+'">'+E(ctx.refLabel(b,+c,+v))+'</a></cite>';
        const host=hero.querySelector('.mcard')||hero.querySelector('div:last-child')||hero; host.appendChild(q);
      }
    }catch(e){}
  }

  // scene still
  const scIds=(p.scenes||[]).filter(id=>SCTH[id]&&(scenes||[]).some(s=>s.id===id&&s.status==='ready'));
  if(scIds.length&&!sec.querySelector('.pcscene')){
    const sid=scIds[0]; const sc=(scenes||[]).find(s=>s.id===sid);
    const def=await sceneArt(sid, loadScene);
    let art='art/thumbs/'+SCTH[sid]+'.jpg', cap=sc?sc.title:'';
    if(def&&def.shots&&def.shots.length){
      const shot=def.shots.find(s=>s.art)||def.shots[0];
      if(shot&&shot.art) art=shot.art;
    }
    if(!sec.isConnected) return;
    const wrap=document.createElement('div'); wrap.className='pcscene';
    wrap.innerHTML=h2('From the scene')+'<a class="pcstill" href="#/scene/'+sid+'"><img src="'+art+'" alt="'+E(cap)+'" loading="lazy"><span>'+E(cap)+'</span></a>';
    const anchor=sec.querySelector('.erameta')||hero; if(anchor) anchor.insertAdjacentElement('afterend',wrap);
  }

  // places: existing chips become picture links; lite cards get the same places block
  let pplc=sec.querySelector('.pplc');
  if(!pplc&&placesForPerson){
    try{
      const h=await placesForPerson(p.id);
      if(h&&sec.isConnected&&!sec.querySelector('.pplc')){
        const tmp=document.createElement('div'); tmp.innerHTML=h;
        const after=sec.querySelector('#pscx')||sec.querySelector('.rels')||hero;
        let ref=after; [...tmp.childNodes].forEach(n=>{ref.insertAdjacentElement('afterend',n); ref=n;});
        pplc=sec.querySelector('.pplc');
      }
    }catch(e){}
  }
  if(pplc&&!pplc.classList.contains('pcplaces')){
    pplc.classList.add('pcplaces');
    pplc.querySelectorAll('a.chip').forEach(a=>{
      const m=(a.getAttribute('href')||'').match(/#\/map\/([^/?#]+)/); if(!m) return;
      const small=a.querySelector('small'); const role=small?small.textContent.trim():'';
      const name=a.textContent.replace(role,'').trim();
      const sid=Object.keys(SCTH).find(id=>{const s=(scenes||[]).find(x=>x.id===id); return false;});
      a.classList.add('pcplace');
      a.innerHTML='<img src="art/map/ane-relief.webp" alt="" loading="lazy"><span>'+(role?'<small>'+E(role)+'</small> ':'')+E(name)+'</span>';
      a.dataset.place=m[1];
    });
    // use a scene thumbnail tied to the place when one exists
    try{
      const pl=await ctx.places();
      pplc.querySelectorAll('a.pcplace').forEach(a=>{
        const place=(pl||[]).find(x=>x.id===a.dataset.place);
        const sid=place&&(place.scenes||[]).find(id=>SCTH[id]);
        if(sid) a.querySelector('img').src='art/thumbs/'+SCTH[sid]+'.jpg';
      });
    }catch(e){}
  }

  // related people and family: portrait chips, same links
  sec.querySelectorAll('.rels').forEach(box=>{
    if(box.classList.contains('pcrels')) return;
    box.classList.add('pcrels');
    box.querySelectorAll('a.rel').forEach(a=>{
      const m=(a.getAttribute('href')||'').match(/#\/person\/([^/?#]+)/); if(!m) return;
      const q=(ctx.people()||[]).find(x=>x.id===m[1]);
      const img=q&&(q.portrait||q.card);
      const pic=document.createElement(img?'img':'span');
      if(img){pic.src=img; pic.alt=''; pic.loading='lazy';} else {pic.className='pcmono'; pic.textContent=(q&&q.name||a.textContent||'?').trim().charAt(0); pic.classList.add('pcnp'); rbFor(q).then(rb=>{ if(rb) pic.classList.add('rb-'+rb); });}
      pic.classList.add('pcface');
      a.insertBefore(pic,a.firstChild);
    });
  });

  // life-stage spec
  const st=sec.querySelector('.stage');
  if(ctx.hasRef)cited=ctx.hasRef;
  if(st){ stageSpec(st); namePlate(st); new MutationObserver(()=>stageSpec(st)).observe(st,{childList:true}); new MutationObserver(()=>namePlate(st)).observe(st,{childList:true}); }

  // text blocks on dark-gold surfaces
  sec.querySelectorAll('.timeline, .vlist, .dict, .note').forEach(e=>e.classList.add('pcsurf'));
}
