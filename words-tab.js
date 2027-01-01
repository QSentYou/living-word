/* Verse sheet Words tab (0.1.136): full-width rows in verse order.
 * Shows English word + Hebrew/Greek + transliteration + short gloss from Strong's definition field
 * (Public Domain, cited), NEVER derivation in the collapsed row. Strong's # is quiet meta text.
 * Tapping a row expands full definition, derivation, KJV renderings, and an other-verses link.
 */
let activeWords = null;

function splitCombined(raw){
  const s=String(raw||'').trim();
  if(!s)return {derivation:'',strongs_def:'',kjv_def:''};
  let left=s,kjv='';
  const km=s.match(/(?:^|\s)KJV:(.*)$/i);
  if(km){left=s.slice(0,km.index).trim();kjv=km[1].trim();}
  const cuts=[];
  for(let i=0;i<left.length;i++){
    if(left[i]===';'&&(left[i+1]===' '||i===left.length-1))cuts.push(i);
  }
  if(!cuts.length)return {derivation:'',strongs_def:left,kjv_def:kjv};
  const cut=cuts[0];
  return {derivation:left.slice(0,cut).trim(),strongs_def:left.slice(cut+1).trim(),kjv_def:kjv};
}

function isDerivationText(s){
  return /^(?:a primitive root|from\s+[HG]?\d+|of uncertain|unused root|properly|corresponding to|by implication|compare\s+[HG]?\d+)/i.test(String(s||'').trim());
}

function shortGloss(d){
  let def=String(d.strongs_def||'').trim();
  if(!def || isDerivationText(def)){
    const kjv=String(d.kjv_def||'').trim();
    if(kjv) def=kjv.replace(/^[:;\s]+/,'').split(/[;,]/).map(x=>x.trim()).filter(Boolean).slice(0,3).join(', ');
  }
  def=def.replace(/^[:;\-—\s]+/,'').replace(/\s+/g,' ').trim();
  if(!def) return 'See full entry';
  return def.length>95 ? def.slice(0,92).trimEnd()+'…' : def;
}

export async function renderWordsTab({C,panel,key,kjvText,nums,L,tr,loadStrongEntry,loadOcc}){
  const esc=C.esc;
  const words=String(kjvText||'').trim().split(/\s+/).filter(Boolean);
  const rawNums=Array.isArray(nums)?nums:[];
  const rows=[];
  const seen=new Set();

  for(let i=0;i<words.length;i++){
    const eng=words[i].replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g,'')||words[i];
    const codes=Array.isArray(rawNums[i])?rawNums[i]:(rawNums[i]?[rawNums[i]]:[]);
    for(const rawCode of codes){
      const m=String(rawCode||'').match(/^([HG])?0*(\d+)$/i);
      if(!m)continue;
      const lang=(m[1]||L||'H').toUpperCase();
      const code=lang+m[2];
      const dedupeKey=i+':'+code;
      if(seen.has(dedupeKey))continue;
      seen.add(dedupeKey);
      rows.push({eng,code,lang});
    }
  }

  if(!rows.length){
    panel.innerHTML='<p class="dim lw-text">Strong\'s word tags are not available for this verse.</p>';
    return;
  }

  const entries=await Promise.all(rows.map(r=>loadStrongEntry(r.code).catch(()=>null)));
  const items=rows.map((r,idx)=>{
    const entry=entries[idx];
    const lemma=entry&&entry[0]?entry[0]:'';
    const translit=entry&&entry[1]?entry[1]:'';
    const pron=entry&&entry[2]?entry[2]:'';
    const fields=entry&&Array.isArray(entry[4])?entry[4]:null;
    const parsed=fields
      ? {derivation:fields[0]||'',strongs_def:fields[1]||'',kjv_def:fields[2]||''}
      : (entry&&entry[3]?splitCombined(entry[3]):{derivation:'',strongs_def:'',kjv_def:''});
    return {...r,lemma,translit,pron,parsed,gloss:shortGloss(parsed)};
  });

  panel.innerHTML=
    '<div class="ws-main">'
    +'<div class="ws-list" role="list">'
    +items.map((it,idx)=>
      '<div class="ws-row lw-card" role="listitem" data-ws-idx="'+idx+'">'
      +'<button type="button" class="ws-row-btn" aria-expanded="false" data-ws-toggle="'+idx+'">'
        +'<div class="ws-row-top">'
          +'<span class="ws-row-eng">'+esc(it.eng)+'</span>'
          +(it.lemma?'<span class="ws-row-orig" lang="'+(it.lang==='H'?'he':'el')+'" dir="'+(it.lang==='H'?'rtl':'ltr')+'">'+esc(it.lemma)+'</span>':'')
          +(it.translit?'<span class="ws-row-tr">'+esc(it.translit)+'</span>':'')
          +'<span class="ws-code">'+esc(it.code)+'</span>'
        +'</div>'
        +'<p class="ws-row-gloss">'+esc(it.gloss)+'</p>'
      +'</button>'
      +'<div class="ws-expand" hidden>'
        +(it.pron?'<p class="ws-sec"><strong>Pronunciation:</strong> '+esc(it.pron)+'</p>':'')
        +(it.parsed.strongs_def?'<p class="ws-sec"><strong>Definition:</strong> '+esc(it.parsed.strongs_def)+'</p>':'')
        +(it.parsed.derivation?'<p class="ws-sec"><strong>Derivation:</strong> '+esc(it.parsed.derivation)+'</p>':'')
        +(it.parsed.kjv_def?'<p class="ws-sec"><strong>KJV renderings:</strong> '+esc(it.parsed.kjv_def)+'</p>':'')
        +'<div class="ws-occ-wrap"><button type="button" class="lw-link ws-occ-btn" data-ws-occ="'+esc(it.code)+'" data-ws-word="'+esc(it.eng)+'">Other verses with '+esc(it.code)+' →</button></div>'
      +'</div>'
      +'</div>'
    ).join('')
    +'</div>'
    +'<p class="ws-cite dim tiny">Lexicon: Strong\'s Exhaustive Concordance (James Strong, 1890), Public Domain.</p>'
    +'</div>'
    +'<div class="ws-rootview" hidden><button type="button" class="lw-link ws-back">← Back to words</button><div class="ws-rootbody"></div></div>';

  const mainEl=panel.querySelector('.ws-main');
  const rootEl=panel.querySelector('.ws-rootview');
  const rootBody=panel.querySelector('.ws-rootbody');

  panel.addEventListener('click',async e=>{
    const tog=e.target.closest('[data-ws-toggle]');
    if(tog){
      const row=tog.closest('.ws-row');
      const exp=row&&row.querySelector('.ws-expand');
      if(!exp)return;
      const open=exp.hidden;
      exp.hidden=!open;
      tog.setAttribute('aria-expanded',String(open));
      row.classList.toggle('is-open',open);
      return;
    }
    const occBtn=e.target.closest('[data-ws-occ]');
    if(occBtn){
      const code=occBtn.dataset.wsOcc;
      const word=occBtn.dataset.wsWord||'';
      mainEl.hidden=true;
      rootEl.hidden=false;
      rootBody.innerHTML='<p class="dim">Loading verses for '+esc(code)+'…</p>';
      try{
        const refs=(await loadOcc(code))||[];
        const list=refs.slice(0,40).map(r=>{
          const [b,c,v]=String(r).split('.');
          return '<a class="ws-occ-link lw-link" href="#/read/'+esc(b)+'/'+esc(c)+'/'+esc(v)+'">'+esc(C.refLabel(b,+c,+v))+'</a>';
        }).join(' · ');
        rootBody.innerHTML='<h3 class="sh3">'+esc(word)+' ('+esc(code)+') — '+refs.length+' verses</h3>'
          +(list?'<div class="ws-occ-list">'+list+'</div>':'<p class="dim">No other occurrences indexed.</p>');
      }catch(err){
        rootBody.innerHTML='<p class="dim">Could not load occurrences for '+esc(code)+'.</p>';
      }
      return;
    }
    if(e.target.closest('.ws-back')){
      rootEl.hidden=true;
      mainEl.hidden=false;
    }
  });
  activeWords={panel};
}
