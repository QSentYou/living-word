/* Shared living-scene effects for Share and the Scenes player. */
function hash(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export const LOOP_S = 6;
export const MOOD_FX = { 'peace': 'ripples', 'hope': 'birds', 'doubt-faith': 'rays', 'strength': 'embers', 'fear-courage': 'embers', 'grief-comfort': 'rain', 'loneliness': 'rain', 'joy-gratitude': 'dust', 'love': 'dust', 'guilt-forgiveness': 'petals', 'anxiety-worry': 'ripples', 'anxiety': 'ripples', 'weariness-rest': 'stars', 'anger': 'mist', 'temptation': 'mist' };
function rnd(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function drawLoopFx(c, S, tl){
  const { W, H } = S, fx = S.fx || MOOD_FX[S.mood] || 'dust', u = tl / LOOP_S, TAU = Math.PI * 2;
  const R = rnd(hash(S.mood) .split('').reduce((a, ch) => a + ch.charCodeAt(0), 7));
  const k = S.fxScale || W / 1080;
  c.save();
  if (fx === 'ripples') {
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < (sceneFxLowEnd ? 3 : 5); i++) {
      const ph = (u + i / 5) % 1, y = H * (0.70 + i * 0.05), rx = W * (0.08 + 0.42 * ph), ry = rx * 0.16;
      c.strokeStyle = 'rgba(220,230,235,' + (0.16 * (1 - ph) * Math.sin(Math.PI * ph) * 2).toFixed(3) + ')'; c.lineWidth = 2 * k;
      c.beginPath(); c.ellipse(W * (0.3 + i * 0.1), y, rx, ry, 0, 0, TAU); c.stroke();
    }
    const sh = c.createLinearGradient(0, H * 0.62, 0, H); sh.addColorStop(0, 'rgba(180,200,220,0)'); sh.addColorStop(1, 'rgba(180,200,220,' + (0.05 + 0.03 * Math.sin(TAU * u)).toFixed(3) + ')');
    c.fillStyle = sh; c.fillRect(0, H * 0.62, W, H * 0.38);
  } else if (fx === 'birds') {
    c.strokeStyle = 'rgba(20,14,10,0.55)'; c.lineWidth = 3 * k; c.lineCap = 'round';
    for (let i = 0; i < (sceneFxLowEnd ? 2 : 4); i++) {
      const ph = (u + i * 0.25) % 1, x = -W * 0.1 + ph * W * 1.2, y = H * (0.12 + i * 0.045) + Math.sin(TAU * (u * 2 + i)) * H * 0.008;
      const s = (16 + i * 3) * k, flap = Math.sin(TAU * (u * 12 + i)) * s * 0.45;
      c.beginPath(); c.moveTo(x - s, y - flap); c.quadraticCurveTo(x - s * 0.5, y - s * 0.35, x, y); c.quadraticCurveTo(x + s * 0.5, y - s * 0.35, x + s, y - flap); c.stroke();
    }
  } else if (fx === 'rays') {
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < (sceneFxLowEnd ? 2 : 4); i++) {
      const a = 0.10 + 0.07 * Math.sin(TAU * (u + i / 4)), x = W * (0.15 + i * 0.24) + Math.sin(TAU * u + i) * W * 0.04;
      const g = c.createLinearGradient(x, 0, x + W * 0.2, H); g.addColorStop(0, 'rgba(255,226,160,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.10, 0); c.lineTo(x + W * 0.34, H); c.lineTo(x + W * 0.12, H); c.closePath(); c.fill();
    }
  } else if (fx === 'embers' || fx === 'dust' || fx === 'stars' || fx === 'petals' || fx === 'rain') {
    const N = Math.max(6,Math.round((fx === 'rain' ? 70 : fx === 'stars' ? 60 : 34)*sceneFxDensity));
    for (let i = 0; i < N; i++) {
      const x0 = R(), y0 = R(), sp = 1 + Math.floor(R() * 2), ph = R(), sz = R();
      if (fx === 'rain') {
        const y = ((y0 + u * sp * 2) % 1) * (H + 40) - 20, x = x0 * W - y * 0.08;
        c.strokeStyle = 'rgba(200,216,236,0.20)'; c.lineWidth = 1.4 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 * k, y - 18 * k); c.stroke();
      } else if (fx === 'stars') {
        const tw = 0.5 + 0.5 * Math.sin(TAU * (u * sp + ph)); c.fillStyle = 'rgba(240,236,220,' + (0.15 + 0.45 * tw).toFixed(3) + ')';
        c.beginPath(); c.arc(x0 * W, y0 * H * 0.7, (0.8 + sz * 1.4) * k, 0, TAU); c.fill();
      } else if (fx === 'petals') {
        const y = ((y0 + u * sp) % 1) * (H + 30) - 15, x = x0 * W + Math.sin(TAU * (u * sp + ph)) * 30 * k;
        c.save(); c.translate(x, y); c.rotate(TAU * (u * sp + ph)); c.fillStyle = 'rgba(232,150,166,0.55)'; c.beginPath(); c.ellipse(0, 0, (5 + sz * 4) * k, (3 + sz * 2) * k, 0, 0, TAU); c.fill(); c.restore();
      } else {
        const up = fx === 'embers' || fx === 'dust';
        const y = ((y0 - u * sp * (fx === 'embers' ? 1 : 0.5)) % 1 + 1) % 1 * (H + 20) - 10, x = x0 * W + Math.sin(TAU * (u * sp + ph)) * 18 * k;
        const tw = 0.6 + 0.4 * Math.sin(TAU * (u * 2 + ph)), r = (1 + sz * (fx === 'embers' ? 1.6 : 2)) * k;
        const col = fx === 'embers' ? '255,170,80' : '255,220,150';
        const g = c.createRadialGradient(x, y, 0, x, y, r * 4); g.addColorStop(0, 'rgba(' + col + ',' + (0.55 * tw).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4, 0, TAU); c.fill();
      }
    }
  } else { /* mist */
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const x = ((i / 3 + u) % 1) * (W * 1.4) - W * 0.2, y = H * (0.55 + i * 0.14);
      const g = c.createRadialGradient(x, y, 0, x, y, W * 0.45); g.addColorStop(0, 'rgba(210,200,190,0.10)'); g.addColorStop(1, 'rgba(210,200,190,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }
  c.restore();
}

export function drawLivingFx(c,S,t,effect){
 const W=S.W,H=S.H;
 c.save();
 if(['ripples','birds','rays','embers','dust','stars','petals','rain','mist','haze'].includes(effect)){
  drawLoopFx(c,{...S,mood:'scene-'+effect,fx:effect==='haze'?'mist':effect,fxScale:Math.max(.45,Math.min(1.4,W/640))},t);
 }else if(effect==='spray'||effect==='wind'){
  c.strokeStyle=effect==='spray'?'rgba(220,238,240,.34)':'rgba(240,226,194,.22)';
  c.fillStyle='rgba(225,240,240,.40)';c.lineWidth=1;
  const n=Math.round((effect==='spray'?32:18)*sceneFxDensity);
  for(let i=0;i<n;i++){
   const left=i%2===0,f=((i*37)%101)/101,g=((i*61)%103)/103;
   const ph=(f+t*(effect==='wind'?.12:.20))%1;
   const x=left?W*(.02+.20*ph):W*(.98-.20*ph);
   const y=H*(effect==='spray'?.55+.40*g:.15+.75*g)+Math.sin(t+i)*3-(effect==='spray'?Math.sin(ph*Math.PI)*H*.12:0);
   c.globalAlpha=S.a*(.35+.65*Math.sin(ph*Math.PI));
   if(effect==='spray'){c.beginPath();c.arc(x,y,1+(i%3)*.45,0,Math.PI*2);c.fill()}
   else{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y-3,x+24+W*.025,y-2);c.stroke()}
  }
 }else if(effect==='flame'){
  c.globalCompositeOperation='screen';
  for(let i=0;i<2;i++){
   const x=i?W*.96:W*.04,y=H*.88,rad=W*(.20+.015*Math.sin(t*3+i));
   const g=c.createRadialGradient(x,y,0,x,y,rad);
   g.addColorStop(0,'rgba(255,174,76,.30)');g.addColorStop(1,'rgba(255,140,50,0)');
   c.fillStyle=g;c.fillRect(0,0,W,H);
  }
 }else if(effect==='lightning'){
  const ph=t%9,flash=ph>6&&ph<6.7?Math.sin((ph-6)/.7*Math.PI):0;
  if(flash>0){
   c.globalCompositeOperation='screen';c.fillStyle='rgba(190,207,235,'+(.16*flash)+')';c.fillRect(0,0,W,H);
  }
 }
 c.restore();
}
export const sceneFxMotion=matchMedia('(prefers-reduced-motion: reduce)');
export function sceneFxEnabled(){
 if(sceneFxMotion.matches)return false;
 try{return localStorage.getItem('lw.sceneFx')!=='off'}catch(e){return true}
}
/* QF-107: low-end devices (few cores, or little memory on a high-DPR screen) draw fewer particles; the overlay is also rendered at 1x there. */
export const sceneFxLowEnd=(()=>{try{const hc=navigator.hardwareConcurrency||8,dm=navigator.deviceMemory||8,dpr=devicePixelRatio||1;return hc<=4||(dm<=2&&dpr>=2)}catch(e){return false}})();
export const sceneFxDensity=sceneFxLowEnd?.45:1;
export function sceneFxScale(dpr){return sceneFxLowEnd?1:Math.min(1.5,dpr||1)}
/* Offscreen canvases pause: hidden tab or player canvas not intersecting the viewport. */
const fxVis=new WeakMap();
export function sceneFxVisible(cv){
 if(typeof document!=='undefined'&&document.hidden)return false;
 if(!cv||typeof IntersectionObserver==='undefined')return true;
 let v=fxVis.get(cv);
 if(v===undefined){v=true;fxVis.set(cv,true);try{new IntersectionObserver(es=>{for(const e of es)fxVis.set(cv,e.isIntersecting)},{threshold:0}).observe(cv)}catch(e){}}
 return v;
}
