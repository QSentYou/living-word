import {drawLivingFx,sceneFxEnabled,sceneFxScale,sceneFxVisible} from './livingfx.js?v=0.1.140-1bd7c1c8';
import {I} from './icons.js?v=0.1.140-1bd7c1c8';import {drawFigure} from './rig.js?v=0.1.140-1bd7c1c8';import {linkCaptionPlaces} from './placelinks.js?v=0.1.140-1bd7c1c8';
/* kids mode (SIC, Fred 7:12 PM): kids is the default; adult only when chosen in Settings. In kids mode the replace beats show no adult painting until a kids painting passes art QA, and their beat sound is muted. */
const KIDS_HIDE={'gen-4-cain-abel':['b4','b5'],'1sam-17-david-goliath':['b8','b9'],'matt-26-27-crucifixion':['b3','b4'],'exod-14-red-sea':['b7','b8'],'exod-19-32-sinai-golden-calf':['b11'],'gen-37-45-joseph':['b6'],'exod-7-12-plagues-passover':['b6'],'dan-6-daniel':['b10'],'josh-6-jericho':['b8','b10'],'josh-7-8-ai':['b2','b7','b8','b10','b11','b12'],'judg-13-16-samson':['b3','b5','b6','b10','b12'],'judg-6-7-gideon':['b11','b12'],'judg-4-5-deborah':['b7','b9','b10','b12'],'1kgs-3-8-solomon':['b5'],'1kgs-18-elijah-carmel':['b6','b11'],'esth-2-8-esther':['b10'],'dan-3-fiery-furnace':['b7','b8']};
export function kidsOn(){try{return localStorage.getItem('lw.audience')!=='adult'}catch(e){return true}}
const kidsHide=(def,s)=>kidsOn()&&!!(def&&KIDS_HIDE[def.id]&&KIDS_HIDE[def.id].includes(s.id));
/* kids sample (SIC): gen-4-cain-abel b5 kids painting; in kids mode its red bloom #ff5040 and red spirit #ff9a80 layers are dropped */
const KIDS_ART={'dan-6-daniel':{b10:'art/kids/dan-6-daniel-b10-kids.jpg'},'gen-4-cain-abel':{b4:'art/kids/gen-4-cain-abel-b4-kids.jpg',b5:'art/kids/gen-4-cain-abel-b5-kids.jpg'},'1sam-17-david-goliath':{b8:'art/kids/1sam-17-david-goliath-b8-kids.jpg',b9:'art/kids/1sam-17-david-goliath-b9-kids.jpg'},'matt-26-27-crucifixion':{b3:'art/kids/matt-26-27-crucifixion-b3-kids.jpg',b4:'art/kids/matt-26-27-crucifixion-b4-kids.jpg'},'exod-14-red-sea':{b7:'art/kids/exod-14-red-sea-b7-kids.jpg',b8:'art/kids/exod-14-red-sea-b8-kids.jpg'},'exod-19-32-sinai-golden-calf':{b11:'art/kids/exod-19-32-sinai-golden-calf-b11-kids.jpg'},'gen-37-45-joseph':{b6:'art/kids/gen-37-45-joseph-b6-kids.jpg'},'exod-7-12-plagues-passover':{b6:'art/kids/exod-7-12-plagues-passover-b6-kids.jpg'},'josh-6-jericho':{b8:'art/kids/josh-6-jericho-b8-kids.jpg',b10:'art/kids/josh-6-jericho-b10-kids.jpg'},'josh-7-8-ai':{b2:'art/kids/josh-7-8-ai-b2-kids.jpg',b7:'art/kids/josh-7-8-ai-b7-kids.jpg',b8:'art/kids/josh-7-8-ai-b8-kids.jpg',b10:'art/kids/josh-7-8-ai-b10-kids.jpg',b11:'art/kids/josh-7-8-ai-b11-kids.jpg',b12:'art/kids/josh-7-8-ai-b12-kids.jpg'},'judg-13-16-samson':{b3:'art/kids/judg-13-16-samson-b3-kids.jpg',b5:'art/kids/judg-13-16-samson-b5-kids.jpg',b6:'art/kids/judg-13-16-samson-b6-kids.jpg',b10:'art/kids/judg-13-16-samson-b10-kids.jpg',b12:'art/kids/judg-13-16-samson-b12-kids.jpg'},'judg-6-7-gideon':{b11:'art/kids/judg-6-7-gideon-b11-kids.jpg',b12:'art/kids/judg-6-7-gideon-b12-kids.jpg'},'judg-4-5-deborah':{b7:'art/kids/judg-4-5-deborah-b7-kids.jpg',b9:'art/kids/judg-4-5-deborah-b9-kids.jpg',b10:'art/kids/judg-4-5-deborah-b10-kids.jpg',b12:'art/kids/judg-4-5-deborah-b12-kids.jpg'},'1kgs-3-8-solomon':{b5:'art/kids/solomon-b5-kids.jpg'},'1kgs-18-elijah-carmel':{b6:'art/kids/elijah-carmel-b6-kids.jpg',b11:'art/kids/elijah-carmel-b11-kids.jpg'},'esth-2-8-esther':{b10:'art/kids/esther-b10-kids.jpg'},'dan-3-fiery-furnace':{b7:'art/kids/fiery-furnace-b7-kids.jpg',b8:'art/kids/fiery-furnace-b8-kids.jpg'}};
const kidsArt=(def,s)=>kidsHide(def,s)?(KIDS_ART[def.id]||{})[s.id]:null;
const KIDS_CALM=new Set(['embers','sparks','lightning','smoke','incense','flame']);/* FX-PREEM-22: fire/storm/smoke FX stay off kids-mode hidden beats */
const kidsLayer=(def,s,L)=>!(kidsArt(def,s)&&((L.kit==='bloom'&&L.color==='#ff5040')||(L.kit==='spirit'&&L.color==='#ff9a80')))&&!(kidsHide(def,s)&&KIDS_CALM.has(L.kit));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, cl=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgba=(h,a)=>{const[r,g,b]=hex(h);return 'rgba('+r+','+g+','+b+','+cl(a,0,1)+')'};
const sprites={};function sprite(col){if(sprites[col])return sprites[col];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,rgba(col,1));g.addColorStop(.25,rgba(col,.5));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,64,64);return sprites[col]=c}
const XF=1.8;
// Shared kits (reusable for every scene)
export const KITS={
 image(c,L,E){if(!E.img)return;const m=E.cam.feather&&E.pl&&E.pl.featherOf(E.img);if(m)c.drawImage(m,E.cam.x,E.cam.y,E.cam.dw,E.cam.dh);else c.drawImage(E.img,E.cam.x,E.cam.y,E.cam.dw,E.cam.dh)},/* 0.1.54 soft edges */
 bloom(c,L,E){const k=L.grow?cl(E.lt/L.grow,0,1):1;const p=E.P(L.x,L.y);const r=L.r*Math.max(E.W,E.H)*(.6+.4*k)*(1+(L.pulse||0)*Math.sin(E.lt*1.3));c.globalCompositeOperation='lighter';const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,rgba(L.color,L.intensity*k));g.addColorStop(.3,rgba(L.color,L.intensity*.3*k));g.addColorStop(1,rgba(L.color,0));c.fillStyle=g;c.fillRect(p.x-r,p.y-r,2*r,2*r)},
 rays(c,L,E){/* 0.1.55: clip light shafts to the art rectangle so they never spill onto the blurred surround */c.save();c.beginPath();c.rect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh);c.clip();const k=cl(E.lt/(L.grow||2),0,1);if(!k){c.restore();return}const p=E.P(L.x,L.y),R=rnd(L.seed||11),len=Math.hypot(E.W,E.H)*1.2*ease(k);c.globalCompositeOperation='lighter';for(let i=0;i<L.count;i++){const a=Math.PI*(.05+.9*R())+Math.sin(E.lt*.08+i)*.04,w=.015+R()*.045,al=L.intensity*(.35+.65*R())*(.7+.3*Math.sin(E.lt*.7+i*1.9))*k;c.save();c.translate(p.x,p.y);c.rotate(a);const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,rgba(L.color,al));g.addColorStop(1,rgba(L.color,0));c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(len,-len*w);c.lineTo(len,len*w);c.fill();c.restore()}c.restore()},
 water(c,L,E){const R=rnd(L.seed||5),s=sprite(L.color);c.globalCompositeOperation='lighter';for(let i=0;i<(L.count||220);i++){const u=R(),d=Math.pow(R(),1.7),v=L.horizon+(1-L.horizon)*d,ph=R()*6.3,sp=1.2+R()*3,p=E.P((u+E.lt*.003*(R()-.5)+1)%1,v),tw=Math.max(0,Math.sin(E.lt*sp+ph));const w=(4+d*40)*E.cam.sc,h=w*.12;c.globalAlpha=E.a*L.intensity*tw*tw;c.drawImage(s,p.x-w/2,p.y-h/2,w,h)}c.globalAlpha=E.a},
 dust(c,L,E){const R=rnd(L.seed||3),s=sprite(L.color);c.globalCompositeOperation='lighter';for(let i=0;i<L.count;i++){const d=.4+R()*1.2,x=((R()*E.W+E.lt*(6+R()*14)*d)%(E.W+40))-20,y=((R()*E.H-E.lt*(4+R()*8)*d)%E.H+E.H)%E.H+Math.sin(E.lt*.6+i)*8,r=(2+R()*5)*d*Math.min(1.6,E.W/700+.6);c.globalAlpha=E.a*(.25+.6*Math.abs(Math.sin(E.lt*(.5+R())+i)));c.drawImage(s,x-r,y-r,2*r,2*r)}c.globalAlpha=E.a},
 mist(c,L,E){const R=rnd(L.seed||9),s=sprite(L.color);c.globalCompositeOperation='screen';for(let i=0;i<L.count;i++){const r=(.3+R()*.4)*E.W,x=((R()*1.4-.2)*E.W+E.lt*(8+R()*10))%(E.W*1.4)-E.W*.2,y=(.3+R()*.6)*E.H;c.globalAlpha=E.a*L.alpha*(.6+.4*Math.sin(E.lt*.2+i));c.drawImage(s,x-r,y-r*.4,2*r,r*.8)}c.globalAlpha=E.a},
 spirit(c,L,E){const R=rnd(L.seed||21),s=sprite(L.color);c.globalCompositeOperation='lighter';const k=cl(E.lt/4,0,1);for(let i=0;i<L.count;i++){const sp=.6+R(),u=((R()+E.lt*.018*sp)%1.3)-.15,j=(R()-.5),v=L.y+.05*Math.sin(u*7+E.lt*.35+j*3)+j*.07,p=E.P(u,v),r=(1.5+R()*4)*Math.min(1.6,E.W/700+.6);c.globalAlpha=E.a*k*(.2+.6*Math.abs(Math.sin(E.lt*(.4+R())+i)));c.drawImage(s,p.x-r,p.y-r,2*r,2*r)}c.globalAlpha=E.a},
 stars(c,L,E){const R=rnd(L.seed||31),s=sprite(L.color||'#fff6e0');c.globalCompositeOperation='lighter';const k=cl(E.lt/3,0,1);for(let i=0;i<L.count;i++){const p=E.P(L.u0+(L.u1-L.u0)*R(),L.v0+(L.v1-L.v0)*Math.pow(R(),1.3)),r=(.6+Math.pow(R(),3)*3.5)*Math.min(1.5,E.W/700+.5),tw=.55+.45*Math.sin(E.lt*(1+R()*3)+R()*6.3);c.globalAlpha=E.a*k*tw;c.drawImage(s,p.x-r*2,p.y-r*2,r*4,r*4)}c.globalAlpha=E.a},
 birds(c,L,E){const R=rnd(L.seed||41);c.strokeStyle=L.color||'#2b2a2e';c.lineCap='round';for(let i=0;i<L.count;i++){const sp=.6+R()*.8,u=((R()+E.lt*.012*sp)%1.25)-.12,v=L.v0+(L.v1-L.v0)*R()+.012*Math.sin(E.lt*.7+i),p=E.P(u,v),z=(4+R()*9)*E.cam.sc*1.6,f=Math.sin(E.lt*(7+R()*3)+i*2)*.6;c.globalAlpha=E.a*.75;c.lineWidth=Math.max(1,z*.12);c.beginPath();c.moveTo(p.x-z,p.y-z*f*.6);c.quadraticCurveTo(p.x-z*.45,p.y-z*(.25+f*.3),p.x,p.y);c.quadraticCurveTo(p.x+z*.45,p.y-z*(.25+f*.3),p.x+z,p.y-z*f*.6);c.stroke()}c.globalAlpha=E.a},
 character(c,L,E){const rec=E.pl.people[L.person];if(!rec)return;const st=rec.lifeStages.find(s=>s.id===L.stage)||rec.lifeStages[0];const at=L.atCap!=null&&E.s.caps[L.atCap]?E.s.caps[L.atCap].at:(L.at||0);const a=cl((E.lt-at)/(L.fade||3),0,1);if(a<=0)return;
  /* Placement rule: feet on the beat's ground line, height from the DB height stat at a fixed screen scale, perspective from ground.far */
  const G=E.s.ground||{y:L.y??.8},mk=L.to?cl((E.lt-at)/(L.moveDur||20),0,1):0,y0=L.y??G.y,ux=lerp(L.x,L.to?L.to.x:L.x,mk),uy=lerp(y0,L.to&&L.to.y!=null?L.to.y:y0,mk),far=G.far||{y:G.y-.3,s:.5},ps=cl(1+(uy-G.y)/(far.y-G.y)*(far.s-1),far.s,1.2),p=E.P(ux,uy),fh=FIG_K*E.H*((st.heightCm||178)/178)*ps*(G.scale||1);
  c.save();c.globalAlpha=E.a*a*.6;c.translate(p.x,p.y);c.scale(1,.18);const g=c.createRadialGradient(0,0,0,0,0,fh*.24);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,fh*.24,0,7);c.fill();c.restore();
  (E.pl._fg||(E.pl._fg={}))[E.s.id+L.person+L.stage]={x:p.x,y:p.y,h:fh,bt:bandTop(E)};c.globalAlpha=E.a*a;drawFigure(c,st,p.x,p.y,fh,E.lt+(L.phase||0),{rim:L.rim,dark:L.dark})},
 flame(c,L,E){const k=cl(E.lt/(L.grow||2),0,1),p=E.P(L.x,L.y),len=L.len*E.cam.dw,s=sprite(L.color);c.globalCompositeOperation='lighter';for(const o of[0,Math.PI]){c.save();c.translate(p.x,p.y);c.rotate(E.lt*L.speed+o);const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,rgba(L.color,.5*k));g.addColorStop(1,rgba(L.color,0));c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(len,-len*.05);c.lineTo(len,len*.05);c.fill();c.restore()}const R=rnd(L.seed||17);for(let i=0;i<L.count;i++){const u=L.x+(R()-.5)*L.spread,ph=(E.lt*(.12+R()*.2)+R())%1,q=E.P(u,L.y+.05-ph*L.rise),r=(2+R()*5)*Math.min(1.6,E.W/700+.6);c.globalAlpha=E.a*k*(1-ph)*(.5+.5*Math.sin(E.lt*5+i));c.drawImage(s,q.x-r,q.y-r,2*r,2*r)}c.globalAlpha=E.a},
 /* FX-PREEM-22: embers/sparks, rain/storm, lightning, smoke/incense. Restrained alpha, additive/screen, seeded, time-based (frame-rate independent). */
 embers(c,L,E){const R=rnd(L.seed||61),s=sprite(L.color||'#ffb060'),k=cl(E.lt/(L.grow||2),0,1);if(!k)return;c.globalCompositeOperation='lighter';const sc=Math.min(1.6,E.W/700+.6),y0=L.y??1,rise=L.rise??.55;
  for(let i=0;i<(L.count||40);i++){const side=R(),u0=L.x!=null?L.x+(R()-.5)*(L.spread??.3):(side<.5?R()*.34:.66+R()*.34),sp=.5+R()*.9,ph=(E.lt*(.05+R()*.06)*sp+R())%1,sway=Math.sin(E.lt*(.6+R()*.8)+i*1.7)*(.012+R()*.02)+ph*(R()-.5)*.08;
   const p=E.P(u0+sway,y0-ph*rise*(.7+R()*.5)),life=Math.sin(Math.PI*ph),fl=.55+.45*Math.sin(E.lt*(5+R()*6)+i*2.3),r=(1.1+R()*2.4)*sc;
   c.globalAlpha=E.a*k*life*fl*(L.intensity??.7);c.drawImage(s,p.x-r*2.4,p.y-r*2.4,r*4.8,r*4.8);c.globalAlpha=E.a*k*life*fl*(L.intensity??.7)*.9;c.fillStyle=rgba(L.core||'#fff0c8',1);c.beginPath();c.arc(p.x,p.y,r*.45,0,7);c.fill()}c.globalAlpha=E.a},
 rain(c,L,E){const R=rnd(L.seed||67),k=cl(E.lt/(L.grow||1.5),0,1);if(!k)return;const sl=L.slant??.22,len=(L.len??.035),col=L.color||'#cfd8e6',hz=L.horizon??1;c.save();c.beginPath();c.rect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh);c.clip();c.lineCap='round';c.strokeStyle=rgba(col,1);
  for(let i=0;i<(L.count||160);i++){const d=.35+R()*.65,sp=(.9+R()*.5)*d,ph=(E.lt*sp*(.55+R()*.3)+R())%1,u=R()*1.2-.1+ph*sl*.6*hz,v=ph*1.1*hz-.05,p=E.P(u,v),q=E.P(u-sl*len*d,v-len*d*1.6);
   c.globalAlpha=E.a*k*(L.alpha??.22)*(.35+.65*d);c.lineWidth=Math.max(.6,(.5+d*.9)*E.cam.sc);c.beginPath();c.moveTo(q.x,q.y);c.lineTo(p.x,p.y);c.stroke()}
  if(L.splash!==false){const s=sprite(col);c.globalCompositeOperation='screen';for(let i=0;i<Math.round((L.count||160)*.18);i++){const u=R(),ph=(E.lt*(1.6+R())+R())%1,p=E.P(u,.86+R()*.14*hz),r=(2+ph*7)*E.cam.sc;c.globalAlpha=E.a*k*(L.alpha??.22)*(1-ph)*.5;c.drawImage(s,p.x-r*1.6,p.y-r*.4,r*3.2,r*.8)}}
  c.restore();c.globalAlpha=E.a},
 lightning(c,L,E){/* rare distant sheet lightning: at most one soft swell per period (>=6 s), smooth rise/decay, sky band only */const per=Math.max(6,L.period??9),R=rnd(L.seed||71),n=Math.floor(E.lt/per),off=1.2+R()*Math.max(0,per-4)+ (n*0),t0=n*per+ (1.2+((Math.sin(n*12.9898+(L.seed||71))*43758.5453)%1+1)%1*(per-4)),dt=E.lt-t0,dur=L.dur??1.6;if(dt<0||dt>dur)return;
  const env=Math.pow(Math.sin(Math.PI*dt/dur),2)*(.82+.18*Math.sin(dt*9)),a=(L.intensity??.16)*env;if(a<=.002)return;c.save();c.beginPath();c.rect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh);c.clip();c.globalCompositeOperation='lighter';const col=L.color||'#dfe6ff',band=L.band??.45;
  const g=c.createLinearGradient(0,E.cam.y,0,E.cam.y+E.cam.dh*band);g.addColorStop(0,rgba(col,a));g.addColorStop(.6,rgba(col,a*.35));g.addColorStop(1,rgba(col,0));c.globalAlpha=E.a;c.fillStyle=g;c.fillRect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh*band);
  const cx=E.cam.x+E.cam.dw*(L.x??.5),rg=c.createRadialGradient(cx,E.cam.y,0,cx,E.cam.y,E.cam.dw*.45);rg.addColorStop(0,rgba('#f4f6ff',a*.8));rg.addColorStop(1,rgba(col,0));c.fillStyle=rg;c.fillRect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh*band);c.restore();c.globalAlpha=E.a},
 smoke(c,L,E){const R=rnd(L.seed||79),s=sprite(L.color||'#cfc6ba'),k=cl(E.lt/(L.grow||3),0,1);if(!k)return;c.save();c.beginPath();c.rect(E.cam.x,E.cam.y,E.cam.dw,E.cam.dh);c.clip();c.globalCompositeOperation=L.blend||'screen';const x0=L.x??.5,y0=L.y??.8,rise=L.rise??.5;
  for(let i=0;i<(L.count||16);i++){const sp=.6+R()*.6,ph=(E.lt*(.035+R()*.03)*sp+R())%1,curl=Math.sin(ph*5+i*1.3+E.lt*.15)*(.02+ph*.07)+(R()-.5)*.04*(1+ph),p=E.P(x0+curl+ph*(L.drift??.06),y0-ph*rise),r=(.025+ph*.09)*(L.size??1)*Math.max(E.cam.dw,E.cam.dh)*(0.7+R()*.6),life=Math.sin(Math.PI*Math.min(1,ph*1.05));
   c.globalAlpha=E.a*k*life*(L.alpha??.12)*(.7+.3*R());c.drawImage(s,p.x-r,p.y-r*1.15,r*2,r*2.3)}c.restore();c.globalAlpha=E.a}};
KITS.sparks=KITS.embers;KITS.storm=KITS.rain;KITS.incense=KITS.smoke;
// Score: original WebAudio pads, swells, bells
const castNames=cast=>{const L=[];const own=new Set(cast.map(c=>c.name));const cnt={};for(const c of cast)for(const a of new Set(c.al||[]))if(!own.has(a))cnt[a]=(cnt[a]||0)+1;for(const c of cast){L.push({n:c.name,id:c.id});for(const a of new Set(c.al||[]))if(!own.has(a)&&cnt[a]===1)L.push({n:a,id:c.id})}return L.sort((a,b)=>b.n.length-a.n.length)};const fixWho=(id,n,cap)=>n==='Mary'&&id==='mary-clopas'&&cap&&cap.bk==='John'&&+cap.ch===20&&+cap.vs===16?'mary-magdalene':id;

/* QF-76: scene captions link the full People index too (not only def.cast). Same verse guard as the Reader: a person links only where the caption verse is in their nameVerses; longest name wins; cast links already placed are never overlapped. */
const foldN=x=>x.replace(/[-\u2010-\u2014]/g,'-');
function linkCapPeople(q,people,cap){if(!q||!people||!people.length||!cap)return;const keys=[];for(let v=cap.vs;v<=Math.max(cap.vs,cap.vs2||0);v++)keys.push(cap.bk+'.'+cap.ch+'.'+v);
 const names=[];for(const p of people){if(!p||!(p._nv?keys.some(k=>p._nv.has(k)):keys.some(k=>(p.nameVerses||[]).includes(k))))continue;for(const n of (p.names&&p.names.length?p.names:[p.name]))if(n&&!names.some(x=>x.n===n&&x.id===p.id))names.push({n,id:p.id})}
 if(!names.length)return;names.sort((a,b)=>b.n.length-a.n.length);
 const dp=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[-\u2010-\u2014]/g,'[-\\u2010-\\u2014]');
 const re=new RegExp('(?<![A-Za-z0-9])('+names.map(x=>dp(x.n)).join('|')+')(?![A-Za-z0-9])','g');
 const nodes=[],w=document.createTreeWalker(q,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const par=n.parentElement;if(par&&!par.closest('.pn,a,button'))nodes.push(n)}
 for(const tn of nodes){const s=tn.nodeValue;re.lastIndex=0;if(!re.test(s))continue;re.lastIndex=0;const frag=document.createDocumentFragment();let last=0,m;
  while((m=re.exec(s))){const hit=names.find(x=>foldN(x.n)===foldN(m[1]));if(!hit)continue;if(m.index>last)frag.appendChild(document.createTextNode(s.slice(last,m.index)));const bt=document.createElement('span');bt.setAttribute('role','button');bt.tabIndex=0;bt.className='pn';bt.dataset.p='who';bt.dataset.id=fixWho(hit.id,m[1],cap);bt.textContent=m[1];frag.appendChild(bt);last=m.index+m[1].length}
  if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));tn.parentNode.replaceChild(frag,tn)}}
class Score{static seq=0;constructor(){this.n=[];this.muted=(window.LW_LS||{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v)}).get('lw.mute')==='1'}
 ensure(){if(!this.c){const c=this.c=new (window.AudioContext||window.webkitAudioContext)();this.m=c.createGain();this.m.gain.value=this.muted?0:.9;const comp=c.createDynamicsCompressor(),rev=c.createConvolver(),wet=c.createGain(),dry=c.createGain();this.bus=c.createGain();const n=c.sampleRate*4.5,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}rev.buffer=b;wet.gain.value=.7;dry.gain.value=.5;this.bus.connect(dry);this.bus.connect(rev);rev.connect(wet);dry.connect(comp);wet.connect(comp);comp.connect(this.m);this.m.connect(c.destination)}if(this.c.state==='suspended')this.c.resume()}
 mute(v){this.muted=v;(window.LW_LS||{get:k=>localStorage.getItem(k),set:(k,v)=>localStorage.setItem(k,v)}).set('lw.mute',v?'1':'0');if(this.m)this.m.gain.setTargetAtTime(v?0:.9,this.c.currentTime,.1)}
 osc(type,f,w,end,dst,g=1,det=0){const o=this.c.createOscillator(),og=this.c.createGain();o.type=type;o.frequency.value=f;o.detune.value=det;og.gain.value=g;o.connect(og);og.connect(dst);o.start(w);o.stop(end);this.n.push(o);return o}
 pad(ch,w,dur){const c=this.c,f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.setValueAtTime(350,w);f.frequency.linearRampToValueAtTime(2200,w+dur*.5);f.frequency.linearRampToValueAtTime(600,w+dur+3);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(.09,w+3);g.gain.setValueAtTime(.09,w+Math.max(3.1,dur-1));g.gain.linearRampToValueAtTime(0,w+dur+3);f.connect(g);g.connect(this.bus);for(const m of ch){const fr=440*Math.pow(2,(m-69)/12),k=1/ch.length;this.osc('sawtooth',fr,w,w+dur+3.2,f,.35*k,-7);this.osc('sawtooth',fr,w,w+dur+3.2,f,.35*k,7);this.osc('triangle',fr/2,w,w+dur+3.2,f,.8*k);this.osc('sine',fr*2,w,w+dur+3.2,f,.12*k,3)}}
 swell(w){const c=this.c,n=c.sampleRate*7,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(200,w);f.frequency.exponentialRampToValueAtTime(2600,w+5);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(.05,w+4.5);g.gain.linearRampToValueAtTime(0,w+7);s.connect(f);f.connect(g);g.connect(this.bus);s.start(w);this.n.push(s)}
 boom(w){const c=this.c,g=c.createGain();g.gain.setValueAtTime(.0001,w);g.gain.exponentialRampToValueAtTime(.5,w+.08);g.gain.exponentialRampToValueAtTime(.0001,w+6);g.connect(this.bus);const o=this.osc('sine',62,w,w+6.5,g);o.frequency.setValueAtTime(62,w);o.frequency.exponentialRampToValueAtTime(34,w+5)}
 bells(w){[74,78,81,86,90,93].forEach((m,i)=>{const t=w+i*.7,f=440*Math.pow(2,(m-69)/12),g=this.c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+4);g.connect(this.bus);this.osc('sine',f,t,t+4.2,g);this.osc('sine',f*2.76,t,t+2,g,.25)})}
 pluck(w,a){const n=a.n||8,st=a.step||.55;for(let k=0;k<n;k++){const m=a.notes[k%a.notes.length]+(k%a.notes.length===0&&k>0?12:0),f=440*Math.pow(2,(m-69)/12),t=w+k*st,g=this.c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a.vol||.05,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+3.2);g.connect(this.bus);this.osc('triangle',f,t,t+3.4,g);this.osc('sine',f*2,t,t+1.5,g,.3)}}
 play(shots,t){this.ensure();const c=this.c,now=c.currentTime+.05;this.gen=(this.gen||0)+1;const gen=this.gen;this.voices=this.voices||[];
  /* Bed runs: consecutive beats whose lead sfx cue (at 0) shares one src play as ONE looping source on the scene clock, so the music carries across beats */
  const runs=[];let run=null;for(const s of shots){const a=(s.audio||[]).find(a=>a.cue==='sfx'&&!(a.at>0));if(a){if(run&&run.src===a.src)run.end=s.start+s.dur;else{run={src:a.src,vol:a.vol||.2,start:s.start,end:s.start+s.dur};runs.push(run)}}else run=null}
  const cur=runs.find(r=>t>=r.start&&t<r.end)||null;let keep=null;
  for(const v of this.voices){if(!keep&&cur&&v.run.src===cur.src&&v.run.start===cur.start&&v.run.end===cur.end&&v.src===cur.src&&!v.stopped&&v.node&&v.node.context===c&&v.st<=c.currentTime)keep=v}
  for(const v of this.voices)if(v!==keep)this.fadeVoice(v,.45);
  this.voices=keep?[keep]:[];
  for(const o of this.n)if(!keep||o!==keep.node)try{o.stop()}catch(e){}
  this.n=keep&&keep.node?[keep.node]:[];
  if(keep&&keep.node){/* a seek moved the scene clock: re-time the kept source's end fade/stop to the run end */const dd=keep.run.end-t,n=c.currentTime,fo=Math.min(2.5,dd/3),g=keep.g.gain;try{g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);if(dd>fo+.05)g.setValueAtTime(keep.run.vol,n+dd-fo);g.linearRampToValueAtTime(0,n+Math.max(.05,dd));keep.node.stop(n+Math.max(.05,dd)+.1)}catch(e){}}
  for(const r of runs){if((keep&&r.src===keep.run.src&&r.start===keep.run.start&&r.end===keep.run.end)||r.end<=t)continue;const v={id:++Score.seq,src:r.src,run:r,node:null,g:null,stopped:false,pending:true};this.voices.push(v);const off=Math.max(0,t-r.start),w=now+Math.max(0,r.start-t),d=r.end-Math.max(r.start,t);
   this.get(r.src).then(buf=>{if(v.stopped||!buf||!this.voices.includes(v))return;const st=Math.max(w,c.currentTime),lag=st-w,dd=d-lag;if(dd<.3){v.stopped=true;return}const src=c.createBufferSource();src.buffer=buf;src.loop=true;const g=c.createGain(),fi=Math.min(2.5,dd/4),fo=Math.min(2.5,dd/3);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(r.vol,st+fi);g.gain.setValueAtTime(r.vol,st+Math.max(fi,dd-fo));g.gain.linearRampToValueAtTime(0,st+dd);src.connect(g);g.connect(this.m);src.start(st,(off+lag)%buf.duration);src.stop(st+dd+.1);v.node=src;v.g=g;v.st=st;v.off=(off+lag)%buf.duration;v.dur=buf.duration;v.pending=false;this.n.push(src)})}
  /* One-shot / delayed sfx (at>0) and synth cues keep their per-beat scheduling */
  for(const s of shots)for(const a of s.audio||[]){const at=s.start+(a.at||0);if(a.cue==='pad'){const end=s.start+s.dur;if(end<=t)continue;this.pad(a.chord,now+Math.max(0,at-t),end-Math.max(at,t))}else if(a.cue==='sfx'&&!(a.at>0)){continue}else if(a.cue==='sfx'&&kidsHide(this.def,s)){continue}else if(a.cue==='sfx'){const end=s.start+(a.to!=null?a.to:s.dur);if(end<=t)continue;const d=end-Math.max(at,t);if(at>=t)this.sfx(now+at-t,a,0,d);else this.sfx(now,a,t-at,d)}else if(at>=t)this[a.cue](now+at-t,a)}}
 fadeVoice(v,sec){if(v.stopped)return;v.stopped=true;if(!v.node)return;const c=this.c,n=c.currentTime;try{const g=v.g.gain;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(0,n+sec);v.node.stop(n+sec+.05)}catch(e){try{v.node.stop()}catch(_){}}}
 stop(fade){this.gen=(this.gen||0)+1;for(const v of this.voices||[])this.fadeVoice(v,fade||.25);this.voices=[];for(const o of this.n)try{o.stop(this.c.currentTime+(fade||.25)+.05)}catch(e){try{o.stop()}catch(_){}}this.n=[]}
 /* Inspection: active bed track, source instance id, elapsed playback offset (scene clock) */
 info(t){const vs=(this.voices||[]).filter(v=>!v.stopped);const started=vs.filter(v=>v.node&&this.c&&v.st<=this.c.currentTime);const v=(t!=null?started.find(v=>t>=v.run.start&&t<v.run.end):null)||(t!=null?null:started[started.length-1])||null;return {src:v?v.src:null,id:v?v.id:null,offset:v?+((v.off+Math.max(0,this.c.currentTime-v.st))%v.dur).toFixed(3):null,pending:vs.filter(v=>v.pending).length,voices:vs.length,scheduled:vs.map(v=>({id:v.id,src:v.src,start:v.run.start,end:v.run.end,pending:v.pending})),muted:this.muted,gain:this.m?+this.m.gain.value.toFixed(3):null,t}}
 get(src){this.bufs=this.bufs||{};return this.bufs[src]||(this.bufs[src]=fetch(src).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>this.c.decodeAudioData(b,ok,no))).catch(()=>null))}
 /* Recorded ambience (CC0 / public domain, see CREDITS.md), looped under the score through the master (mute) gain */
 sfx(w,a,off,d){const c=this.c,id=this.gen;this.get(a.src).then(buf=>{if(id!==this.gen||!buf)return;const st=Math.max(w,c.currentTime),lag=st-w,dd=d-lag;if(dd<1)return;const src=c.createBufferSource();src.buffer=buf;src.loop=true;const g=c.createGain(),v=a.vol||.2,fi=Math.min(2.5,dd/4);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(v,st+fi);g.gain.setValueAtTime(v,st+Math.max(fi,dd-2.5));g.gain.linearRampToValueAtTime(0,st+dd);src.connect(g);g.connect(this.m);src.start(st,(off+lag)%buf.duration);src.stop(st+dd+.1);this.n.push(src)})}}
const T0=p=>p.q?p.q.textContent.length:0,cap0=p=>{const c=p.el.querySelector('.p-cap');return c?c.offsetHeight:0};
const H0=el=>el.getBoundingClientRect().bottom;
/* Browser cache refresh for replacement artwork; scene JSON stays unchanged. */
const ART_REV={"art/eden/e7-r35c.jpg":"3a83fb5d","art/noah/n3-enter.jpg":"7064e3c4","art/baptism-temptation/baptism-temptation-b10.jpg":"a3346055","art/passion/cx7-burial.jpg":"40ef752c","art/ephesus/ep6-clerk.jpg":"cdd3bae2","art/sinai/sg12-gate-g.jpg":"7908a612","art/noah/n1-corrupt-p.jpg":"a6f55838","art/noah/n2-build-p.jpg":"9900e8cc","art/resurrection/rz1-dawn.jpg":"8346d480","art/resurrection/rz2-angel.jpg":"ef9c7a41","art/resurrection/rz3-linen.jpg":"f1cdde0a","art/resurrection/rz6-thomas.jpg":"68dab5a7","art/resurrection/rz7-ascension.jpg":"5259037e","art/gideon/judg-6-7-gideon-b3.jpg":"985267bd","art/gideon/judg-6-7-gideon-b4.jpg":"b236a381","art/gideon/judg-6-7-gideon-b6.jpg":"1852ed7e","art/gideon/judg-6-7-gideon-b7.jpg":"ca94da63","art/gideon/judg-6-7-gideon-b8.jpg":"8376d635","art/gideon/judg-6-7-gideon-b9.jpg":"dd6b46c5","art/gideon/judg-6-7-gideon-b10.jpg":"7e8f1b06","art/gideon/judg-6-7-gideon-b11.jpg":"58378cd7","art/gideon/judg-6-7-gideon-b12.jpg":"6fb0e47f","art/passion/cx1-arrest.jpg":"96444f9b","art/passion/cx3-simon.jpg":"3d7ba34d","art/passion/cx5-darkness.jpg":"60331233","art/noah/n10-rainbow-r32.jpg":"02149ca8","art/noah/n4-door.jpg":"3b13f64a","art/noah/n6-waters.jpg":"b590ca73","art/noah/n7-dove.jpg":"01356097","art/esther/esther-b3.jpg":"7e7a4cc8","art/babel/k4-descend.jpg":"c91294ad","art/peniel/pn2-wrestle.jpg":"fdc71efb","art/feeding-walking-water/feeding-walking-water-b6.jpg":"629584e1","art/feeding-walking-water/feeding-walking-water-b7.jpg":"46981506","art/feeding-walking-water/feeding-walking-water-b8.jpg":"b358c49b","art/feeding-walking-water/feeding-walking-water-b9.jpg":"bbf2901b","art/feeding-walking-water/feeding-walking-water-b10.jpg":"1c3d0cf7"};
export class ScenePlayer{
 constructor(def,o){this.def=def;this.o=o;this.t=0;this.playing=false;this.score=new Score();this.score.def=def;this.img={};
  const el=this.el=document.createElement('div');el.className='player';if(this.def&&this.def.id)el.dataset.scene=this.def.id;/* 0.1.46 */
  el.innerHTML='<canvas></canvas><div class="p-side" hidden></div><div class="p-title"></div><div class="p-cap"><q></q><cite></cite></div><div class="p-top"><button class="pi" data-p="mute" aria-label="Sound"></button></div><button class="x" data-p="close" aria-label="Close">'+I.x+'</button><div class="p-days"></div><div class="p-bot"><button class="pi" data-p="toggle" aria-label="Play or pause"></button><div class="prog"><i></i></div></div><div class="p-rot" hidden role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3.5 15.5A9 9 0 0 0 15 20.5"/><path d="M15.5 17.5l-.5 3 3 .6"/></svg><span>Best viewed in landscape</span></div><div class="p-start"><div><p class="eyebrow">'+def.ref+'</p><h1 class="display">'+def.title+'</h1><div class="rule"></div><button class="btn gold" data-p="begin">'+I.play+' Begin</button><p class="hint">Best with sound on</p></div></div><div class="p-pop" hidden><div class="ppc" role="dialog"><button class="x" data-p="popx" aria-label="Close">'+I.x+'</button><div class="ppb"></div></div></div><div class="p-end" hidden><div><p class="eyebrow">'+(def.end?def.end.eyebrow:'Genesis 1:1 – 2:3')+'</p><h1 class="display" style="font-size:44px">'+(def.end?def.end.title:'It was very good')+'</h1><div class="rule"></div><div class="row"><button class="btn gold" data-p="replay">Watch again</button><button class="btn" data-p="close">'+(def.end?def.end.read:'Read Genesis 1')+'</button></div>'+(def.cast&&def.cast.length?'<p class="eyebrow pcast-h">People in this scene</p><div class="pcast">'+def.cast.map(c=>'<a href="#/person/'+c.id+(c.st?'/'+c.st:'')+'">'+(c.img?'<img src="'+c.img+'" alt="">':'<i>'+(c.nm||c.name)[0]+'</i>')+'<span>'+(c.nm||c.name)+'</span></a>').join('')+'</div>':'')+'</div></div>';
  document.body.appendChild(el);document.body.classList.add('playing');
  this.cv=el.querySelector('canvas');this.ctx=this.cv.getContext('2d');this.q=el.querySelector('q');this.cite=el.querySelector('cite');this.ttl=el.querySelector('.p-title');this.bar=el.querySelector('.prog i');
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.p-rot')){e.stopPropagation();e.preventDefault();this.hideHint()}},true);/* 0.1.58: touch taps pick the nearest step from the raw finger point (ties go to the earlier step), before Chrome's touch adjustment can retarget the tap */el.addEventListener('pointerup',e=>{this._tp=null;if(e.pointerType==='mouse')return;const D0=el.querySelector('.p-days');if(!D0||!D0.offsetWidth)return;const dr=D0.getBoundingClientRect();if(e.clientY<dr.top-6||e.clientY>dr.bottom+6||e.clientX<dr.left-2||e.clientX>dr.right+2)return;const bs=[...D0.querySelectorAll('button')];if(!bs.length)return;const ds=bs.map(b=>{const r=b.getBoundingClientRect(),dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom);return Math.hypot(dx,dy)+Math.abs(e.clientX-(r.left+r.width/2))*1e-3});let k=0;for(let j=1;j<bs.length;j++)if(ds[j]<ds[k]-1.05)k=j;else if(ds[j]<ds[k]&&j!==k+1)k=j;this._tp={b:bs[k],t:performance.now()}},true);el.addEventListener('click',e=>{const tp=this._tp;if(!tp||performance.now()-tp.t>1200)return;this._tp=null;const b=e.target.closest&&e.target.closest('.p-days button');if(e.target.closest&&e.target.closest('.p-days')||b||e.target===el){if(b!==tp.b){e.stopPropagation();e.preventDefault();tp.b.click()}}},true);el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.pn[role=button]')){e.preventDefault();e.target.click()}});/* QF-76: a place link in the caption pauses the scene before the tap opens the place card (or the Free preview card) */el.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.p-cap a.plk')){this._plWas=this.playing;this.pause()}},true);/* 0.1.63 inline person names */el.addEventListener('click',e=>{const D0=el.querySelector('.p-days'),dr=D0.getBoundingClientRect();if((!e.target.closest('[data-p]')||e.target.closest('.p-bot'))&&e.clientY>=dr.top-6&&e.clientY<=dr.bottom+6&&e.clientX>=dr.left&&e.clientX<=dr.right){const bs=[...D0.querySelectorAll('button')];const ds=bs.map(b=>{const r=b.getBoundingClientRect(),dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom);return Math.hypot(dx,dy)});const bd=Math.min(...ds);let best=null;for(let k=0;k<bs.length;k++){if(ds[k]<=bd+0.75){best=bs[k];break}}if(best&&bd<=24){e.stopPropagation();best.click()}return}if(e.target.closest('.p-rot')){e.stopPropagation();e.preventDefault();return}const pl=e.target.closest('a.plk');if(pl&&this.el.contains(pl)){e.preventDefault();this.pause();this._plOpen=true;if(this.o.onPlace)this.o.onPlace(pl.getAttribute('href').slice(6).split('/')[0]);return}/* QF-76 */const b=e.target.closest('[data-p]');if(!b){if(!e.target.closest('button,a,.p-start,.p-end'))this._skipReq=true;return}const a=b.dataset.p;if(a==='close')o.onClose();if(a==='ref'){this.pause();if(this.o.onRef)this.o.onRef({b:b.dataset.b,c:+b.dataset.c,v:+b.dataset.v,v2:+(b.dataset.v2||0)},this.t)}if(a==='popx'){this.closePop();return}if(a==='who'){this.openPop(b.dataset.id);return}if(a==='begin'){el.querySelector('.p-start').hidden=true;this.play();this.showHint()}if(a==='replay'){el.querySelector('.p-end').hidden=true;this.seek(0);this.play()}if(a==='day'){el.querySelector('.p-start').hidden=true;el.querySelector('.p-end').hidden=true;this.jump(+b.dataset.i);if(!this.playing)this.play();this.showHint()}if(a==='toggle')this.playing?this.pause():this.play();if(a==='mute'){this.score.mute(!this.score.muted);this.icons()}});
  this.onR=()=>this.resize();addEventListener('resize',this.onR);{const cap=el.querySelector('.p-cap'),days=el.querySelector('.p-days'),bot=el.querySelector('.p-bot');const fit=()=>{if(!cap||!days)return;if(this.lay)return;/* 0.1.54: layout() places the caption */const pr=el.getBoundingClientRect(),H=pr.bottom;const dr=days.getBoundingClientRect(),br=bot.getBoundingClientRect();const top=Math.min(dr.height?dr.top:br.top,br.top);if(cap.style.top&&cap.style.top!=='auto'){const ch=cap.offsetHeight,ct=parseFloat(cap.style.top)||0;if(ct+ch>top-pr.top-10){cap.style.top=Math.max(56,Math.round(top-pr.top-10-ch))+'px'}if(parseFloat(cap.style.top)+ch>top-pr.top-10){cap.style.top='';cap.style.bottom=Math.max(0,Math.round(H-top+10))+'px'}}else cap.style.bottom=Math.max(0,Math.round(H-top+10))+'px'};this._fitCap=fit;if(window.ResizeObserver){this._ro=new ResizeObserver(fit);this._ro.observe(days);this._ro.observe(cap);this._ro.observe(el)}requestAnimationFrame(fit)}this.resize();this.icons();
  this.grain=document.createElement('canvas');this.grain.width=this.grain.height=200;const gx=this.grain.getContext('2d'),id=gx.createImageData(200,200);for(let i=0;i<id.data.length;i+=4){const v=Math.random()*255;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=22}gx.putImageData(id,0,0);
  this.ready=this.load();const loop=ts=>{if(this.dead)return;const dt=this.last?Math.min(.1,(ts-this.last)/1000):0;this.last=ts;if(this.playing&&this.shots){this.t+=dt;if(this.t>=this.total){this.t=this.total;this.pause();el.querySelector('.p-end').hidden=false;window.lw?.ach?.emit('scene:watched',{id:this.def&&this.def.id})}}if(this.shots)this.render(this.t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
 icons(){this.el.querySelector('[data-p=mute]').innerHTML=this.score.muted?I.mute:I.sound;this.el.querySelector('[data-p=toggle]').innerHTML=this.playing?I.pause:I.play}
 async load(){const arts=[...new Set(this.def.shots.flatMap(s=>[s.art,s.artPortrait,kidsArt(this.def,s)].filter(Boolean)))];await Promise.all(arts.map(src=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=ART_REV[src]?src+'?v='+ART_REV[src]:src;this.img[src]=i})));/* 0.1.59: each caption uses the book in its own ref (string or {ref,red}); red-letter spans from data/red/kjv */const B0=this.def.book||'Gen',bn=this.def.bookName||'Genesis',bks={},reds={};const cref=e=>typeof e==='string'?e:e.ref;const useRed=!!this.o.loadRed&&(!this.o.redOn||this.o.redOn());await Promise.all([...new Set([B0,...this.def.shots.flatMap(s=>(s.captions||[]).map(e=>cref(e).split('.')[0]))])].map(async b=>{bks[b]=await this.o.loadBook('kjv',b);try{reds[b]=useRed?await this.o.loadRed('kjv',b):{}}catch(e){reds[b]={}}}));let start=0;this.shots=this.def.shots.map(s=>{let at=s.capStart??3;const caps=s.captions.map(e=>{const ref=cref(e);const[b,c,v]=ref.split('.');const text=bks[b].ch[c-1][v-1];const d=cl(text.length/15+1.8,4.5,12);const nm=b===B0?bn:(this.o.bname?this.o.bname(b):(bks[b].name||b));const rg=!useRed?null:(typeof e==='object'&&'red' in e?(e.red||null):((((reds[b]||{})[c]||{})[v])||null));const cap={ref:nm+' '+c+':'+v,bk:b,ch:+c,vs:+v,vs2:(typeof e==='object'&&+(e.to||0)>+v)?+e.to:0,text,red:rg,at,dur:d};at+=d+.5;return cap});const sh={...s,start,dur:Math.max(s.dur||0,at+1),caps};start+=sh.dur;return sh});this.total=start;const ppl=[...new Set(this.def.shots.flatMap(s=>s.layers.filter(l=>l.person).map(l=>l.person)))];this.people={};await Promise.all(ppl.map(async id=>{const r=await fetch('data/people/'+id+'.json');this.people[id]=await r.json()}));
  this.el.querySelector('.p-days').innerHTML=this.shots.map((s,i)=>'<button data-p="day" data-i="'+i+'" aria-label="'+s.label+'">'+(this.def.picker==='beats'?i+1:(i?i:'✦'))+'</button>').join('');if(this.o.day!=null&&this.shots[this.o.day]){this.jump(this.o.day);this.el.querySelector('.p-start .eyebrow').textContent=this.shots[this.o.day].sub;this.el.querySelector('.p-start h1').textContent=this.shots[this.o.day].label}else if(this.playing&&!this.dead){try{this.score.play(this.shots,this.t)}catch(e){}}}
 next(){/* 0.1.57: Next on the last beat opens the end card */const i=this.cut!=null?this.cut:0;if(i<this.shots.length-1){this.jump(i+1);return}this.t=this.total;this.pause();this.el.querySelector('.p-end').hidden=false;window.lw?.ach?.emit('scene:watched',{id:this.def&&this.def.id})}
 prev(){const i=this.cut||0;if(i>0)this.jump(i-1)}
 jump(i){this.cv.style.transform='';this.cv.style.scale='';this.ttl.style.transform='';{const hh=this.el&&this.el.querySelector('.p-rot');if(hh&&!hh.hidden)hh.style.visibility='hidden'}/* 0.1.58: re-placed by render() for the new beat before it shows */this.cut=i;this.seek(this.shots[i].start+.01)}
 resize(){const d=Math.min(2,devicePixelRatio||1);this.W=innerWidth;this.H=innerHeight;this.cv.width=this.W*d;this.cv.height=this.H*d;this.ctx.setTransform(d,0,0,d,0,0)}
 cam(s,p){/* Fixed stage: use cover without cropping faces. */
  const im=this.img[this.artOf(s)],iw=im&&im.naturalWidth||1920,ih=im&&im.naturalHeight||1080,L=this.lay(),st=L.stage;
  const cover=Math.max(st.w/iw,st.h/ih),contain=Math.min(st.w/iw,st.h/ih);
  const b=(this.subjOf(s)||[0,0,100,100]).map(v=>v/100);
  /* Rare portrait paintings keep their whole composition inside the same fixed stage. */
  const mismatch=iw<ih&&st.w>st.h;
  const S=mismatch?contain:cover,DW=iw*S,DH=ih*S;
  const axis=(start,size,drawn,at,span)=>{
   if(drawn<=size)return start+(size-drawn)/2;
   let v=start+(size-drawn)/2;
   const lo=at*drawn,hi=(at+span)*drawn;
   if(lo+v<start)v=start-lo;
   if(hi+v>start+size)v=start+size-hi;
   return cl(v,start+size-drawn,start);
  };
  const X=axis(st.x,st.w,DW,b[0],b[2]),Y=axis(st.y,st.h,DH,b[1],b[3]);
  this._imgTop=st.y;this._imgBot=st.y+st.h;
  return{x:X,y:Y,dw:DW,dh:DH,sc:S,mode:mismatch?'contain':'cover',feather:mismatch,box:[X+b[0]*DW,Y+b[1]*DH,b[2]*DW,b[3]*DH],L}}

 /* The stage depends only on the viewport, never on the beat, title or caption.
    Matching the artwork's widescreen ratio preserves faces in both orientations. */
 lay(){const W=this.W,H=this.H,el=this.el,q=n=>el.querySelector(n);
  const sa=this._sa||(this._sa=(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.appendChild(d);const c=getComputedStyle(d),r={t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0};d.remove();return r})());
  const port=H>=W,L={port,sa};
  const aw=W-sa.l-sa.r;
  if(port){
   const titleTop=sa.t+58,titleH=W>=700?112:78;
   const available=Math.max(80,H-sa.b-titleTop-titleH-120);
   const w=Math.min(aw,available*16/9),h=w*9/16;
   const y=Math.max(titleTop+titleH,Math.min(H*.22,H-sa.b-h-260));
   L.stage={x:sa.l+(aw-w)/2,y,w,h};
   L.title={x:sa.l,y:y-titleH,w:aw,h:titleH};
  }else{
   L.mode='band';L.short=false;
   const titleH=H<=480?40:64;
   const ah=H-sa.t-sa.b-titleH;
   const w=Math.min(aw,ah*16/9),h=w*9/16;
   L.stage={x:sa.l+(aw-w)/2,y:sa.t+titleH+(ah-h)/2,w,h};
   L.title={x:sa.l+8,y:L.stage.y-titleH,w:Math.max(120,aw-116),h:titleH};
  }
  return this._lay=L}

 featherOf(im){if(!im.naturalWidth)return null;this._fm=this._fm||new Map();if(this._fm.has(im.src))return this._fm.get(im.src);
  const k=Math.min(1,640/im.naturalWidth),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0,w,h);
  const f=Math.max(4,Math.round(Math.min(w,h)*.05));x.globalCompositeOperation='destination-in';
  let g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(f/w,'#000');g.addColorStop(1-f/w,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(f/h,'#000');g.addColorStop(1-f/h,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  this._fm.set(im.src,c);return c}

 blurOf(im){this._bm=this._bm||new Map();if(this._bm.has(im.src))return this._bm.get(im.src);let r=null;try{const w=96,h=Math.max(1,Math.round(96*im.naturalHeight/im.naturalWidth)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.filter='blur(5px) brightness(.62)';x.drawImage(im,-6,-6,w+12,h+12);r=c}catch(e){}this._bm.set(im.src,r);return r}
 subjOf(s){return s.subject}
 artOf(s){return kidsHide(this.def,s)?(kidsArt(this.def,s)||''):s.art}/* 0.1.55: one master image per beat in both orientations; portrait -v variants ignored */
 shot(s,lt,a){const c=this.ctx,cam=this.cam(s,lt/s.dur);c.setTransform(this.cv.width/this.W,0,0,this.cv.height/this.H,0,0);c.globalCompositeOperation='source-over';c.filter='none';{const im=this.img[this.artOf(s)];if(im&&im.naturalWidth){c.save();c.globalAlpha=a;const bg=this.blurOf(im);const bs=Math.max(this.W/im.naturalWidth,this.H/im.naturalHeight)*1.12,bw=im.naturalWidth*bs,bh=im.naturalHeight*bs;if(bg)c.drawImage(bg,(this.W-bw)/2,(this.H-bh)/2,bw,bh);else{c.filter='blur(22px) brightness(.55)';c.drawImage(im,(this.W-bw)/2,(this.H-bh)/2,bw,bh)}c.restore();c.save();c.globalAlpha=a*.28;c.fillStyle='#000';c.fillRect(0,0,this.W,this.H);c.restore()}}const E={W:this.W,H:this.H,lt,cam,a,pl:this,s,img:this.img[this.artOf(s)],P:(u,v)=>({x:cam.x+u*cam.dw,y:cam.y+v*cam.dh})};for(const L of s.layers){if(!kidsLayer(this.def,s,L))continue;c.save();c.setTransform(this.cv.width/this.W,0,0,this.cv.height/this.H,0,0);const st=cam.L.stage;c.beginPath();c.rect(st.x,st.y,st.w,st.h);c.clip();c.globalAlpha=a;KITS[L.kit]?.(c,L,E);c.restore()}if(s.fx&&E.img&&sceneFxEnabled()&&sceneFxVisible(this.cv))this.livingFx(s,lt,a,cam);}
 livingFx(s,lt,a,cam){
  const tags=Array.isArray(s.fx)?s.fx:[s.fx];
  const im=this.img[this.artOf(s)],st=cam.L.stage;
  if(!im)return;
  const x0=Math.max(st.x,cam.x),y0=Math.max(st.y,cam.y);
  const x1=Math.min(st.x+st.w,cam.x+cam.dw),y1=Math.min(st.y+st.h,cam.y+cam.dh);
  const w=Math.max(1,x1-x0),h=Math.max(1,y1-y0);
  const scale=sceneFxScale(devicePixelRatio),pw=Math.ceil(w*scale),ph=Math.ceil(h*scale);
  const ov=this._livingFx||(this._livingFx=document.createElement('canvas'));
  if(ov.width!==pw||ov.height!==ph){ov.width=pw;ov.height=ph}
  const c=ov.getContext('2d');
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,pw,ph);
  c.setTransform(pw/w,0,0,ph/h,0,0);
  for(const tag of tags){
   if(kidsHide(this.def,s)&&['embers','flame','lightning','rain'].includes(tag))continue;
   drawLivingFx(c,{W:w,H:h,a:1},Math.max(0,lt),tag);
  }
  c.globalCompositeOperation='destination-out';c.globalAlpha=1;
  const erase=(cx,cy,rx,ry)=>{
   c.save();c.translate(cx,cy);c.scale(Math.max(1,rx),Math.max(1,ry));
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.65,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  erase(w/2,h/2,w*.42,h*.62);
  const b=this.subjOf(s);
  if(b){
   const sx=cam.x+b[0]/100*cam.dw-x0,sy=cam.y+b[1]/100*cam.dh-y0;
   const sw=b[2]/100*cam.dw,sh=b[3]/100*cam.dh;
   erase(sx+sw/2,sy+sh*.35,Math.max(w*.3,sw*.55),Math.max(h*.35,sh*.55));
  }
  c.globalCompositeOperation='source-over';
  const main=this.ctx;main.save();main.globalAlpha=a*.72;main.globalCompositeOperation='source-over';
  main.drawImage(ov,x0,y0,w,h);main.restore();
 }
 render(t){const c=this.ctx,W=this.W,H=this.H;c.setTransform(this.cv.width/W,0,0,this.cv.height/H,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,W,H);let i=this.shots.findIndex(s=>t<s.start+s.dur);if(i<0)i=this.shots.length-1;const s=this.shots[i],lt=t-s.start;
  if(i!==this.cut&&this.cut!=null&&lt>XF)this.cut=null;if(i>0&&lt<XF&&this.cut!==i){this.shot(this.shots[i-1],t-this.shots[i-1].start,1);this.shot(s,lt,ease(lt/XF))}else this.shot(s,lt,1);
  if(s.transition==='light'&&lt<2.6){const k=lt<.45?lt/.45:1-(lt-.45)/2.15;c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,238,200,'+(.9*k)+')';c.fillRect(0,0,W,H)}
  c.globalCompositeOperation='source-over';const v=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.72)');c.fillStyle=v;c.fillRect(0,0,W,H);
  c.globalCompositeOperation='overlay';c.fillStyle=c.createPattern(this.grain,'repeat');c.save();c.translate((t*977)%200,(t*613)%200);c.fillRect(-200,-200,W+400,H+400);c.restore();c.globalCompositeOperation='source-over';
  const fi=this.cut===i&&lt<1.4?1-lt/1.4:t<2.5?1-t/2.5:t>this.total-2.5?(t-(this.total-2.5))/2.5:0;if(fi>0){c.fillStyle='rgba(0,0,0,'+fi+')';c.fillRect(0,0,W,H)}
  this._capS=s;const cap=s.caps.find(x=>lt>=x.at&&lt<x.at+x.dur);if(cap){const k=Math.min(1,(lt-cap.at)/.8,(cap.at+cap.dur-lt)/.8);if(this.q.textContent!==cap.text||this._cq!==cap||this._citeShot!==s){this._citeShot=s;this._cq=cap;this._cap=cap;this.setCap(cap.text,cap.red);this.setCite(cap)}this.q.parentNode.style.opacity=k;this.q.parentNode.style.transform='translateX(-50%) translateY('+(1-k)*8+'px)'}else this.q.parentNode.style.opacity=0;
  if(this._skipReq){s._skipAt=lt;this._skipReq=false}if(s._skipAt!=null&&lt<s._skipAt)s._skipAt=null;const tw=(s.label+' '+s.sub).trim().split(/\s+/).length,tIn=.6,tOut=.8,tDelay=.25,thold=Math.min(Math.max(4.2,3.6+.12*tw),Math.max(2.5,(s.dur||8)-tDelay-tIn-tOut-.2)),tEnd=tDelay+tIn+thold+tOut;let tk=lt<tDelay?0:Math.min(1,(lt-tDelay)/tIn,(tEnd-lt)/tOut);if(s._skipAt!=null)tk=Math.min(tk,1-(lt-s._skipAt)/.5);const th='<small>'+s.sub+'</small><b>'+this.nb(s.label)+'</b>';if(this._titleHTML!==th||!this.ttl.querySelector('b')){this._titleHTML=th;this.ttl.innerHTML=th;this._titleFit=null;}const endOn=!this.el.querySelector('.p-end').hidden,startOn=!this.el.querySelector('.p-start').hidden;if(endOn||startOn)tk=0;tk=Math.max(0,tk);this.ttl.style.opacity=tk;this.ttl.style.visibility=tk>0.005?'visible':'hidden';this.q.parentNode.style.visibility=endOn?'hidden':'';this.el.classList.toggle('pendon',!!endOn);{const b=this.subjOf(s);const sd=this._sideLock||(this._sideLock=s.panelSide||(b&&(b[0]+b[2]/2)>55?'left':'right'));/* 0.1.58: one side for the whole scene */if(sd!==this._side){this._side=sd;this._lay=null}}this.layout(s,lt);
  this.bar.style.width=(100*t/this.total)+'%';if(this.di!==i){this.di=i;this.el.querySelectorAll('.p-days button').forEach((b,j)=>b.classList.toggle('on',j===i))}}
 play(){this.playing=true;if(window.LW_themes)window.LW_themes.onSceneStart();try{this.score.ensure();if(this.shots)this.score.play(this.shots,this.t)}catch(e){}this.icons()}
 pause(){this.playing=false;this.score.stop();this.icons()}
 seek(t){this.t=t;if(this.playing)this.score.play(this.shots,t)}

 layout(s,lt){
  const L=this.lay(),T=this.ttl,C=this.el.querySelector('.p-cap'),st=L.stage;
  this.el.dataset.lay=L.port?'port':'band';
  const q2=n=>this.el.querySelector(n),Dd=q2('.p-days'),Bt=q2('.p-bot'),Pn=q2('.p-side');
  this.unshort();this.el.classList.remove('pshort');Pn.hidden=true;
  for(const e of [Dd,Bt]){e.style.left='';e.style.right='';e.style.width='';e.style.bottom=''}
  const set=(e,o)=>{for(const k in o)e.style[k]=o[k]};
  const W=this.W,H=this.H,short=!L.port&&H<=480;
  const tw=L.title.w;
  set(T,{top:L.title.y+'px',bottom:'auto',left:L.title.x+'px',right:'auto',width:Math.max(120,tw)+'px',height:L.title.h+'px',transform:''});
  const tk=s.id+'|'+T.innerHTML+'|'+W+'x'+H;
  if(this._titleFit!==tk){
   this._titleFit=tk;const bt=T.querySelector('b');
   if(bt){let fs=L.port?cl(W*.065,23,36):short?22:cl(W*.036,26,44);
    bt.style.webkitLineClamp='unset';bt.style.display='block';bt.style.minWidth=L.port?'':'auto';
    bt.style.whiteSpace=L.port?'normal':'nowrap';bt.style.flex='none';
    const apply=()=>bt.style.setProperty('font-size',fs+'px','important');
    apply();
    const sm=T.querySelector('small');
    const need=()=>{
     const bh=bt.getBoundingClientRect().height,sh=sm?sm.getBoundingClientRect().height:0;
     return (L.port?bh+sh:Math.max(bh,sh))+8;
    };
    const overflow=()=>L.port
      ? bt.getBoundingClientRect().height>fs*1.2*2+2||need()>L.title.h
      : bt.getBoundingClientRect().width+(sm?sm.getBoundingClientRect().width:0)+30>T.clientWidth||need()>L.title.h;
    while(fs>12&&overflow()){fs-=1;apply()}
    bt.style.webkitLineClamp='';bt.style.display='';}
  }
  const er=this.el.getBoundingClientRect();
  const ctlTop=Math.min(...[Dd,Bt].map(e=>{const t=e.getBoundingClientRect().top-er.top;return t>0?t:H}));
  const cw=L.port?W:Math.min(980,Math.max(st.w,Math.min(W,640)));
  const bottom=Math.min(ctlTop-10,H-L.sa.b-4);
  set(C,{bottom:'auto',left:(L.port?W/2:W/2)+'px',right:'auto',width:cw+'px'});
  const ck=s.id+'|'+this.q.textContent+'|'+W+'x'+H+'|'+Math.round(bottom);
  if(this._capFit!==ck){
   this._capFit=ck;
   let fs=L.port?cl(W*.055,18,25):short?16:cl(W*.024,18,28);
   const maxH=L.port?Math.max(80,bottom-(st.y+st.h+12)):Math.max(70,bottom-(st.y+L.title.h));
   C.querySelector('q').style.fontSize=fs+'px';
   while(fs>11&&C.offsetHeight>maxH){fs-=1;C.querySelector('q').style.fontSize=fs+'px'}
  }
  const ch=C.offsetHeight||0;
  let cy;
  if(L.port){const below=st.y+st.h+12;cy=below+ch<=bottom?below:Math.max(st.y+st.h+4,bottom-ch);}
  else cy=Math.min(st.y+st.h,bottom)-ch;
  cy=Math.max(L.sa.t,cy);
  C.style.top=cy+'px';L.cap={x:(W-cw)/2,y:cy,w:cw,h:ch};
  this.iconPlace(s,lt,L);
  if(this.hintPlace){this.cam(s,0);this.hintPlace(L)}
  if(window.LW_FRAME_QA){const cm=this.cam(s,lt/s.dur);this.el.dataset.img=[cm.x,cm.y,cm.dw,cm.dh].map(Math.round).join(',');this.el.dataset.stage=[st.x,st.y,st.w,st.h].map(Math.round).join(',');this.el.dataset.subj=cm.box.map(Math.round).join(',');this.el.dataset.beat=s.id}
 }

 iconPlace(s,lt,L){/* 0.1.56: in landscape, the sound button and X move into the panel when they would sit on the subject box */
  const mu0=this.el.querySelector('[data-p=mute]'),mu=mu0&&(mu0.closest('.p-top')||mu0),cl=this.el.querySelector('[data-p=close]');if(!mu||!cl)return;
  const reset=()=>{for(const e of [mu,cl]){e.style.left='';e.style.right='';e.style.top=''}};
  if(L.port||!L.panel||!L.left){reset();return}
  const cm=this.cam(s,lt/(s.dur||1)),bx=cm.box,W=this.W,zx=W-10-92,zy=10,zb=zy+44;
  const hit=bx&&bx[0]<W-10&&bx[0]+bx[2]>zx&&bx[1]<zb&&bx[1]+bx[3]>zy;
  if(!hit){reset();return}
  const pr=L.panel.x+L.panel.w,t=(L.panel.y+4)+'px';
  cl.style.left=(pr-48)+'px';cl.style.right='auto';cl.style.top=t;mu.style.left=(pr-96)+'px';mu.style.right='auto';mu.style.top=t}

 addPlaces(pl){const e=this.el.querySelector('.p-end>div');if(!e||!pl||!pl.length||e.querySelector('.pplaces'))return;e.insertAdjacentHTML('beforeend','<p class="eyebrow pcast-h pplace-h">Places in this scene</p><div class="pplaces">'+pl.map(x=>'<a href="#/map/'+x.id+'">'+x.name+'</a>').join('')+'</div>')}
  nb(h){/* 0.1.55: never break a hyphenated/dashed name such as Ephes-dammim (display only; text nodes only, never inside tags) */return h.split(/(<[^>]*>)/).map(t=>t.charAt(0)==='<'?t:t.replace(/([A-Za-zÀ-ɏ]+)([\-‐‑–])([A-Za-zÀ-ɏ]+)/g,'<span class="nbw">$1$2$3</span>')).join('')}
 setCapRed(t,rg){/* 0.1.59: red-letter caption built with DOM nodes and textContent only */
  const q=this.q;q.replaceChildren();const cast=castNames(this.def.cast||[]);
  const nbRe=/([A-Za-zÀ-ɏ]+)([\-‐‑–])([A-Za-zÀ-ɏ]+)/g;
  const put=(par,txt)=>{let i=0;for(const m of txt.matchAll(nbRe)){if(m.index>i)par.appendChild(document.createTextNode(txt.slice(i,m.index)));const sp=document.createElement('span');sp.className='nbw';sp.textContent=m[0];par.appendChild(sp);i=m.index+m[0].length}if(i<txt.length)par.appendChild(document.createTextNode(txt.slice(i)))};
  const nd=x=>x.replace(/[-\u2010-\u2014]/g,'-'),dp=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[-\u2010-\u2014]/g,'[-\\u2010-\\u2014]');const cre=cast.length?new RegExp('\\b('+cast.map(c=>dp(c.n)).join('|')+')\\b','g'):null;
  const putCast=(par,txt)=>{if(!cre){put(par,txt);return}let i=0;for(const m of txt.matchAll(cre)){if(m.index>i)put(par,txt.slice(i,m.index));const p=cast.find(c=>nd(c.n)===nd(m[1]));const bt=document.createElement('span');bt.setAttribute('role','button');bt.tabIndex=0;bt.className='pn';bt.dataset.p='who';bt.dataset.id=fixWho(p.id,m[1],this._cap);bt.textContent=m[1];par.appendChild(bt);i=m.index+m[1].length}put(par,txt.slice(i))};
  const w=t.split(/(\s+)/);let run='',red=null,wi=0;const fl=()=>{if(run){let par=q;if(red){par=document.createElement('span');par.className='rl';q.appendChild(par)}putCast(par,run)}run=''};
  for(const p of w){if(/^\s*$/.test(p)){run+=p;continue}const r=rg.some(([a,b])=>wi>=a&&wi<b);if(red!==null&&r!==red)fl();red=r;run+=p;wi++}fl();this.linkCap()}
 linkCap(){/* QF-76: full People index, then places */const cap=this._cap;try{const people=this.o.people?this.o.people():null;linkCapPeople(this.q,people,cap);if(this.def.id==='matt-26-27-crucifixion'&&this._capS&&this._capS.id==='b7'){const j=(people||[]).find(p=>p.id==='joseph-arimathea');if(j)linkCapPeople(this.q,[{id:j.id,name:'Joseph',names:['Joseph'],nameVerses:j.nameVerses||[]}],cap)}}catch(e){}try{linkCaptionPlaces(this.q,cap?cap.bk+'.'+cap.ch+'.'+cap.vs:null)}catch(e){}}
 setCite(cap){/* 0.1.61: tappable caption reference, textContent only */
   const c=this.cite,bt=document.createElement('button');bt.type='button';bt.className='cref';bt.dataset.p='ref';if(this._capS&&this._capS.sub)bt.dataset.sceneBeat=this._capS.sub;bt.dataset.b=cap.bk;bt.dataset.c=cap.ch;bt.dataset.v=cap.vs;if(cap.vs2)bt.dataset.v2=cap.vs2;
   bt.textContent=cap.ref+(cap.vs2?'-'+cap.vs2:'');bt.setAttribute('aria-label','Read '+bt.textContent+' in the Reader');c.replaceChildren(bt)}
  setCap(t,rg){if(rg&&rg.length){this.setCapRed(t,rg);return}/* 0.1.59 red letters */const E=x=>x.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));const cast=castNames(this.def.cast||[]);
    if(!cast.length){this.q.innerHTML=this.nb(E(t));this.linkCap();return}
    const nd=x=>x.replace(/[-\u2010-\u2014]/g,'-'),dp=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[-\u2010-\u2014]/g,'[-\\u2010-\\u2014]');const re=new RegExp('\\b('+cast.map(c=>dp(c.n)).join('|')+')\\b','g');let h='',i=0;for(const m of t.matchAll(re)){const p=cast.find(c=>nd(c.n)===nd(m[1]));h+=E(t.slice(i,m.index))+'<span role="button" tabindex="0" class="pn" data-p="who" data-id="'+fixWho(p.id,m[1],this._cap)+'">'+E(m[1])+'</span>';i=m.index+m[1].length}
    this.q.innerHTML=this.nb(h+E(t.slice(i)));this.linkCap()}
  async openPop(id){const pop=this.el.querySelector('.p-pop'),body=pop.querySelector('.ppb');body.dataset.lwPerson=id;this._wasPlaying=this.playing;this.pause();this._skipReq=false;pop.hidden=false;if(!(history.state&&history.state.panel))history.pushState({lw:'app',panel:1,spop:1},'');
    const kp=this.o.people?this.o.people().find(x=>x.id===id):null;let p=(this.def.cast||[]).find(c=>c.id===id)||(kp?{id,name:kp.name,title:kp.title,summary:kp.summary,portrait:kp.portrait||kp.card}:null)||{id,name:id};if(!(kp&&kp.lite)){try{const r=await fetch('data/people/'+id+'.json');if(r.ok)p={...p,...await r.json()}}catch(e){}}/* QF-76: people outside the cast come from the People index */
    const E=x=>String(x||'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
    const img=p.portrait||((this.def.cast||[]).find(c=>c.id===id)||{}).img;
    body.innerHTML=(img?'<img src="'+img+'" alt="">':'')+'<h3>'+E(p.name)+'</h3>'+(p.title||p.role?'<p class="eyebrow">'+E(p.title||p.role)+'</p>':'')+'<p>'+E(p.summary||p.description||p.card||'')+'</p><div class="row"><a class="btn gold" href="#/person/'+id+'">Full profile</a></div>'}
  closePop(noback){const pop=this.el.querySelector('.p-pop');if(pop.hidden)return;pop.hidden=true;if(!noback&&history.state&&history.state.spop)history.back();if(this._wasPlaying)this.play()}
 showHint(){if(this._hintDone)return;this._hintDone=true;const ls=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  if(ls('lw.landHint')==='off')return;const n=+(ls('lw.landHintN')||0);if(n>=3)return;if(innerHeight<innerWidth)return;
  try{localStorage.setItem('lw.landHintN',String(n+1))}catch(e){}
  const h=this.el.querySelector('.p-rot');h.style.visibility='hidden';/* 0.1.58: shown only once render() has placed it for this beat */h.hidden=false;h.classList.remove('out');this._hintOn=true;clearTimeout(this._hintT);this._hintT=setTimeout(()=>this.hideHint(),3000)}
 hideHint(){const h=this.el.querySelector('.p-rot');if(!h||h.hidden)return;this._hintOn=false;h.classList.add('out');clearTimeout(this._hintT);clearTimeout(this._hintT2);this._hintT2=setTimeout(()=>{h.hidden=true},450)}
 hintPlace(L){/* 0.1.55: the hint never sits on the art: gap above, gap below, top bar, else skip */
  const h=this.el.querySelector('.p-rot');if(!h)return;const card=['.p-end','.p-start'].map(q=>this.el.querySelector(q)).find(c=>c&&!c.hidden);if(card){/* end/start card: keep the pill off the eyebrow and title */if(!L.port){if(!h.hidden){h.hidden=true;this._hintOn=false}return}const tx=[...card.querySelectorAll('h1,.eyebrow')].map(t=>t.getBoundingClientRect()).filter(r=>r.height);const top0=tx.length?Math.min(...tx.map(r=>r.top)):null;const er=this.el.getBoundingClientRect();const tb=Math.max(4,(L.sa.t||0)+6);const topbar=Math.max(tb,56);if(top0!=null&&top0-er.top-topbar>=52){h.style.top=Math.round(topbar+(top0-er.top-topbar-44)/2)+'px';this.hintClear(h);h.style.visibility='';if(this._hintOn&&h.hidden&&!h.classList.contains('out'))h.hidden=false}else{h.hidden=true}return}if(!L.port){if(!h.hidden){h.hidden=true;this._hintOn=false}return}
  const st=L.stage,gapTop=st.y,imgTop=this._imgTop,tb=Math.max(4,(L.sa.t||0)+6);let y=null;
  if(L.title&&L.port&&tb+50<=L.title.y)y=tb;
  else if(imgTop!=null&&imgTop-gapTop>=52)y=gapTop+(imgTop-gapTop-44)/2;
  else if(this._imgBot!=null&&L.cap&&L.cap.y-this._imgBot>=52)y=this._imgBot+(L.cap.y-this._imgBot-44)/2;
  else if(imgTop!=null&&tb+50<=imgTop&&tb+50<=gapTop+8)y=tb;
  if(y==null){h.hidden=true;this._hintOn=false;return}/* 0.1.58: also while fading */
  if(this._hintOn&&h.hidden&&!h.classList.contains('out'))h.hidden=false;
  h.style.top=Math.round(y)+'px';this.hintClear(h);h.style.visibility=''}
  hintClear(h){const er=this.el.getBoundingClientRect();for(const c of this.el.querySelectorAll('.p-top,.p-top button,:scope>button.x')){const a=h.getBoundingClientRect(),b=c.getBoundingClientRect();if(!b.width||!b.height)continue;if(a.left<b.right+6&&a.right>b.left-6&&a.top<b.bottom+6&&a.bottom>b.top-6){h.style.top=Math.ceil(b.bottom-er.top+8)+'px'}}}
 shortPanel(L){/* 0.1.55: title + caption in a scroll area inside the panel; stepper and play bar at the panel bottom */
  const el=this.el,pn=L.panel,Pn=el.querySelector('.p-side'),Dd=el.querySelector('.p-days'),Bt=el.querySelector('.p-bot'),T=this.ttl,C=el.querySelector('.p-cap');
  let tx=el.querySelector('.p-text');if(!tx){tx=document.createElement('div');tx.className='p-text';Pn.after(tx)}
  if(T.parentNode!==tx)tx.appendChild(T);if(C.parentNode!==tx)tx.appendChild(C);
  const bh=Bt.offsetHeight||44,dh=Dd.offsetHeight||34,pad=6;
  Bt.style.cssText='left:'+(pn.x+pad)+'px;right:auto;width:'+(pn.w-2*pad)+'px;bottom:'+(L.sa.b+4)+'px';
  Dd.style.cssText='left:'+(pn.x+2)+'px;right:auto;width:'+(pn.w-4)+'px;bottom:'+(L.sa.b+4+bh+2)+'px';
  const top=pn.y+6,bot=H0(el)-L.sa.b-4-bh-2-dh-6;
  tx.style.cssText='left:'+(pn.x+6)+'px;top:'+top+'px;width:'+(pn.w-12)+'px;height:'+Math.max(40,bot-top)+'px';
  for(const e of [T,C]){for(const p of ['position','left','right','top','bottom','width','height','max-width','max-height'])e.style.removeProperty(p)}/* 0.1.58: keep render()'s opacity and fades */}
 unshort(){const el=this.el,tx=el.querySelector('.p-text');if(!tx)return;const an=tx.nextSibling;while(tx.firstChild)el.insertBefore(tx.firstChild,an);tx.remove();el.classList.remove('pshort')}
 destroy(){clearTimeout(this._hintT);clearTimeout(this._hintT2);this.dead=true;if(this._ro)this._ro.disconnect();this.score.stop(.3);const _ac=this.score.c;if(_ac)setTimeout(()=>{try{_ac.close()}catch(e){}},450);removeEventListener('resize',this.onR);this.el.remove();document.body.classList.remove('playing');if(window.LW_themes)window.LW_themes.onSceneEnd()}}

/* Keep figures clear of the caption + picker band at the bottom of the player */
function bandTop(E){const s=E.s;if(s._bt&&s._btW===E.W+'x'+E.H)return s._bt;const mx=Math.max(...s.caps.map(x=>x.text.length)),fs=Math.min(30,Math.max(19,E.W*.026)),cw=Math.min(860,E.W*.9)-36,lines=Math.ceil(mx/(cw/(fs*.5))),bt=E.H-(104+lines*fs*1.45+44+26+10);s._btW=E.W+'x'+E.H;return s._bt=Math.max(bt,E.H*.3)}

const FIG_K=.14;function gMax(s){if(s._gm!=null)return s._gm;let m=s.ground.y;for(const L of s.layers)if(L.kit==='character')m=Math.max(m,L.y??s.ground.y,L.to&&L.to.y!=null?L.to.y:0);return s._gm=m}
function fxs(s){if(s._fx)return s._fx;const a=[];for(const L of s.layers)if(L.kit==='character'){a.push(L.x);if(L.to&&L.to.x!=null)a.push(L.to.x)}return s._fx=a}
