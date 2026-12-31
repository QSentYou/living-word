/* Render-time removal of commentary that restates an already displayed passage.
   Neither Scripture nor content data is changed. */
const STOP = new Set(('a an the and or but of to in on at by for with from as is are was were be been being am it its this that these those he him his she her they them their we us our you your ye thou thee thy thine i me my mine me which who whom what unto into upon also then there all so do does did not no hath has have had will shall would should can could may might let o oh').split(' '));
const CANON = {
 thou:'you',thee:'you',ye:'you',thy:'your',thine:'your',hath:'has',doth:'does',dost:'do',hast:'have',art:'are',wast:'were',
 spake:'speak',spoke:'speak',spoken:'speak',said:'say',saith:'say',told:'tell',came:'come',given:'give',gave:'give',
 hathgiven:'give',men:'man',children:'child',brethren:'brother',went:'go',gone:'go',feared:'fear',
 timotheus:'timothy',arose:'arise',laid:'lay',knew:'know',seen:'see',saw:'see',unto:'to'
};
function norm(w){
 let s=String(w).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']s$/g,'').replace(/[’']/g,'');
 s=CANON[s]||s;
 if(s.length>4){
  if(s.endsWith('ies'))s=s.slice(0,-3)+'y';
  else if(s.endsWith('eth'))s=s.slice(0,-3);
  else if(s.endsWith('ing'))s=s.slice(0,-3);
  else if(s.endsWith('ed'))s=s.slice(0,-2);
  else if(s.endsWith('es')&&/(ch|sh|ss|x)es$/.test(s))s=s.slice(0,-2);
  else if(s.endsWith('s')&&!s.endsWith('ss'))s=s.slice(0,-1);
 }
 if(s.length>3&&s.endsWith('e'))s=s.slice(0,-1);
 if(s.length>3&&s[s.length-1]===s[s.length-2]&&!/[ls]/.test(s[s.length-1]))s=s.slice(0,-1);
 return s;
}
const words=s=>(String(s||'').match(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)?/gu)||[]).map(norm);
const isContent=w=>!STOP.has(w)&&!/^\d+$/.test(w);
const content=s=>words(s).filter(isContent);
const CITATION=/\s*\((?:[1-3]\s?)?[A-Z][A-Za-z]*\.?\s?(?:\.)?\d+(?:[.:]\d+(?:[-–]\d+)?)?(?:[;,][^()]*)?\)/g;
const QUOTE=/(?:["“]([^"“”]+)["”]|‘([^‘’]+)’)/g;

function sentences(text){
 const out=[];let start=0,quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"')quoted=!quoted;
  else if(ch==='“')quoted=true;
  else if(ch==='”')quoted=false;
  if(ch==='\n'){
   let j=i;while(j<text.length&&/\s/.test(text[j]))j++;
   out.push({text:text.slice(start,i),sep:text.slice(i,j)});start=j;i=j-1;continue;
  }
  if(!/[.!?]/.test(ch))continue;
  let end=i+1;
  while(end<text.length&&/[.!?]/.test(text[end]))end++;
  while(end<text.length&&/["”]/.test(text[end])){
   if(text[end]==='"')quoted=!quoted;else quoted=false;
   end++;
  }
  if(quoted){i=end-1;continue;}
  let j=end;
  // A citation immediately after the closing quote belongs to this sentence.
  const tail=/^\s*\([^()]*\d[^()]*\)[.!?]?/.exec(text.slice(end));
  if(tail&&end>i+1){end+=tail[0].length;j=end;}
  if(j<text.length&&!/\s/.test(text[j])){i=end-1;continue;}
  while(j<text.length&&/\s/.test(text[j]))j++;
  // Trailing attribution such as: "..." said Paul.
  if(j<text.length&&/[a-z]/.test(text[j])){i=end-1;continue;}
  out.push({text:text.slice(start,end),sep:text.slice(end,j)});
  start=j;i=j-1;
 }
 if(start<text.length)out.push({text:text.slice(start),sep:''});
 return out;
}

const SPEECH=/\b(said|says|say|saith|told|tells|promised|promises|wrote|writes|written|declared|declares|declares|cried|replied|answered|answers|asked|asks|prayed|prays|called|calls|reminds|reminded|assures|assured|warned|warns|charged|commanded|proclaimed|sang|spoke|speaks|announced|adds|added|remembers)\b/i;
const REPORT=/(?:said|says|saith|told|tells|promised|promises|wrote|writes|declared|declares|cried|cries|replied|answered|answers|asked|asks|ask|prayed|adds|added|announced|proclaimed|sang|spoke|speaks|saying|pleaded|warned|assured|called)/i;
function trimPunct(s){return String(s||'').replace(/^[\s,;:—–]+|[\s,;:—–]+$/g,'').trim()}
function finish(s){let t=trimPunct(s);if(!t)return '';t=t[0].toUpperCase()+t.slice(1);return /[.!?…]["”]?$/.test(t)?t:t+'.';}
function connector(s){return /^[\s,;:.!?—–-]*(?:(?:and|also|or|then)[\s,;:.!?—–-]*)*$/i.test(String(s||'').replace(CITATION,''));}
function splitOutside(s,delims){
 const out=[];let start=0,q=false,paren=0;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"')q=!q;else if(c==='“')q=true;else if(c==='”')q=false;
  else if(c==='(')paren++;else if(c===')')paren=Math.max(0,paren-1);
  if(!q&&!paren&&delims.includes(c)&&(/\s/.test(s[i+1]||''))){
   out.push({text:s.slice(start,i).trim(),delim:c});start=i+1;
  }
 }
 out.push({text:s.slice(start).trim(),delim:''});
 return out.filter(x=>x.text);
}
function attributionOnly(s){
 const t=trimPunct(String(s||'').replace(CITATION,''));
 if(connector(t))return true;
 const comma=t.lastIndexOf(',');
 if(comma>0&&/^(?:because of (?:that|this)|therefore|so|then|here|also|in response|likewise)$/i.test(t.slice(0,comma))&&attributionOnly(t.slice(comma+1)))return true;
 if(/^(?:then comes|here is|here are|this is)\s+(?:the |his |her )?(?:promise|words|verse)$/i.test(t))return true;
 if(/[,;:]/.test(t)||words(t).length>10)return false;
 const m=new RegExp('\\b('+REPORT.source+')\\b','i').exec(t);
 if(!m)return false;
 const before=t.slice(0,m.index).trim(),after=t.slice(m.index+m[0].length).trim().replace(/^to speak/i,'');
 if(words(before).length>5||words(after).length>4)return false;
 if(/\b(?:after|before|when|while|during|near|with|in|at|as|because|without|from)\b/i.test(before))return false;
 if(after&&/\b(?:that|is|was|were|are|will|would|shall|not)\b/i.test(after))return false;
 return true;
}

export function dedupeCommentary(note,passages){
 const original=String(note??'');
 if(!original.trim())return original;
 const passage=(passages||[]).filter(Boolean).map(String).join(' ');
 const pw=words(passage);
 if(!pw.length)return original;
 const set=new Set(pw),pc=pw.filter(isContent),pairs=new Set();
 for(const a of [pw,pc])for(let i=0;i+1<a.length;i++)pairs.add(a[i]+' '+a[i+1]);
 function score(s){
  const ws=words(String(s).replace(CITATION,'')),cs=ws.filter(isContent);
  const novel=cs.filter(w=>!set.has(w));
  let seq=0;
  for(const a of [ws,cs])for(let i=0;i+1<a.length;i++)if(pairs.has(a[i]+' '+a[i+1]))seq++;
  return {ratio:cs.length?(cs.length-novel.length)/cs.length:0,count:cs.length,seq,novel};
 }
 function distinct(s){
  const sc=score(s),novel=sc.novel.filter(w=>!new RegExp('^(?:'+REPORT.source+')$','i').test(w));
  return sc.count>=2&&novel.length>=2&&sc.ratio<.68;
 }
 function quoteDuplicate(q){
  const sc=score(q);
  if(sc.count<2)return false;
  return (sc.ratio>=.8&&(sc.seq>0||sc.count<=2))||(sc.count>=4&&sc.ratio>=.72&&sc.seq>=2);
 }
 function sentenceDuplicate(s){
  const sc=score(s);
  if(sc.count<3)return sc.count>0&&words(String(s).replace(CITATION,'')).join(' ')===pw.join(' ');
  if(words(s).some(w=>['mean','means','show','shows','today','feeling','explain','explains'].includes(w)&&!set.has(w)))return false;
  // Preserve interpretive statements that introduce a new assertion.
  const contrast=/\b(?:is|are|was|were)\s+not\b(.*)$/i.exec(s);
  if(contrast&&content(contrast[1]).some(w=>!set.has(w)))return false;
  if(sc.ratio>=.78&&sc.seq>=1)return true;
  return sc.count>=5&&sc.ratio>=.68&&sc.seq>=3;
 }
 // Keep a contextual opening clause when the rest of the sentence repeats Scripture.
 function openingContext(s){
  const parts=splitOutside(s,[',',':']);
  if(parts.length<2)return '';
  const first=parts[0].text;
  if(!/^(?:after|before|when|while|during|with|in|at|near|as)\b/i.test(first)||!distinct(first))return '';
  const next=parts[1].text;
  // Preserve context as a complete sentence by combining it with the original speaker phrase.
  // Dependent openings are retained together with their main clause only if that clause is short.
  const m=new RegExp('^(.+?)\\s+(?:and\\s+)?\\b('+REPORT.source+')\\b(.*)$','i').exec(next);
  if(m&&m[1]&&words(m[1]).length<=5){
   const action=m[1].replace(/[\s,]+$/,'');
   if(/\b(?:and)\s+\S+$/i.test(action))return '';
   // "After losing ..., Job worshipped and said" -> "After losing ..., Job worshipped."
   const andAction=/^(.+?)\s+and$/i.exec(action);
   if(andAction)return finish(first+', '+andAction[1]);

  }
  return first;
 }

 function processSentence(s){
  if(sentenceDuplicate(s)){
   const ctx=openingContext(s);
   if(ctx){
    // Avoid leaving noun-phrase fragments; contextual prepositional clauses can stand
    // naturally only when combined with a main clause, as done above.
    if(/^[A-Z]/.test(ctx)&&/,/.test(ctx)&&/[.!?]$/.test(ctx))return ctx;
    if(/^(?:with|after|before|during|near)\b/i.test(ctx)){
      const parts=splitOutside(s,[',',':']);
      const next=parts[1]?.text||'';
      if(attributionOnly(next))return finish(ctx+', '+next);
    }
   }
   return '';
  }

  const quotes=[...s.matchAll(QUOTE)];
  const dups=quotes.filter(q=>quoteDuplicate(q[1]||q[2]));
  if(dups.length){
   const chunks=[];let pos=0;
   for(const q of dups){chunks.push(s.slice(pos,q.index));pos=q.index+q[0].length;}
   chunks.push(s.slice(pos));
   const before=chunks[0].trim();
   const out=[];
   if(!connector(before)&&!attributionOnly(before)){
     if(sentenceDuplicate(before)){
       const ctx=openingContext(before);if(ctx&&/[.!?]$/.test(ctx))out.push(ctx);
     }else{
       let lead=trimPunct(before);
       // Remove a trailing speech verb and its immediately redundant connector.
       lead=lead.replace(/(?:,?\s+)(?:and\s+)?(?:said|says|saying|asked|asks|ask|adds|added|cries|cried|replied|pleaded)$/i,'').trim();
       lead=lead.replace(/,?\s+and\s+(?:beginning|starting|going)\s+.*$/i,'').trim();
       if(distinct(lead)||score(lead).ratio<.68){
         if(lead)out.push(finish(lead));
       }
     }
   }
   for(let i=1;i<chunks.length;i++){
     let rest=chunks[i].trim();
     if(connector(rest))continue;
     rest=trimPunct(rest.replace(CITATION,''));
     if(/^[.!?]+$/.test(rest)||connector(rest))continue;
     rest=rest.replace(/^(?:and|also)\s+/i,'');
     if(i<chunks.length-1){
       if(attributionOnly(rest)||new RegExp('^(?:'+REPORT.source+')\\b','i').test(rest))continue;
       rest=rest.replace(/(?:,?\s+)(?:and\s+)?(?:said|says|saying|asked|adds|added)$/i,'').trim();
     }
     if(rest&&!sentenceDuplicate(rest)&&!attributionOnly(rest))out.push(finish(rest));
   }
   return out.join(' ');
  }

  const clauses=splitOutside(s,[';',':']);
  if(clauses.length>1&&clauses.some(c=>sentenceDuplicate(c.text))){
   const kept=clauses.filter(c=>!sentenceDuplicate(c.text)&&!attributionOnly(c.text));
   if(!kept.length)return '';
   // Preserve original separators between adjacent surviving clauses.
   let out='';
   clauses.forEach((c,i)=>{
     if(!kept.includes(c))return;
     if(out){
       const prev=clauses[i-1];
       out=kept.includes(prev)?out+prev.delim+' '+c.text:finish(out)+' '+c.text[0].toUpperCase()+c.text.slice(1);
     }else out=c.text;
   });
   return finish(out);
  }
  return s;
 }

 let changed=false;
 const result=[];
 for(const part of sentences(original)){
   const out=processSentence(part.text);
   if(out!==part.text)changed=true;
   if(out)result.push({text:out,sep:part.sep});
 }
 if(!changed)return original;
 for(const p of result)p.text=p.text.replace(/\s+and\s+(?:said|says|saying)[.]$/i,'.');
 return result.map((p,i)=>p.text+(i<result.length-1?(p.sep.includes('\n')?p.sep:' '):'')).join('').trim();
}
