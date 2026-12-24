/* 0.1.43 shared pan and zoom for scrollable viewports: drag for every pointer type (6 px tap slop), inertia after a fling, smooth continuous pinch, ctrl-wheel zoom. The viewport must have touch-action:none. */
export function panZoom(vp,o){if(vp.dataset.pzk)return;vp.dataset.pzk='1';
 const pts=new Map();let drag=null,pinch=null,raf=0,vx=0,vy=0,moved=false,zq=null;
 const stop=()=>{cancelAnimationFrame(raf);raf=0};
 const GL=()=>o.getL?o.getL():vp.scrollLeft,GT=()=>o.getT?o.getT():vp.scrollTop,SL=x=>{if(o.setL)o.setL(x);else vp.scrollLeft=x},ST=y=>{if(o.setT)o.setT(y);else vp.scrollTop=y};const fling=()=>{let px=vx*16,py=vy*16;const step=()=>{px*=.93;py*=.93;SL(GL()-px);ST(GT()-py);o.onpan&&o.onpan();if(Math.abs(px)+Math.abs(py)>.35)raf=requestAnimationFrame(step);else raf=0};raf=requestAnimationFrame(step)};
 const zoomTo=(z,cx,cy)=>{zq=[z,cx,cy];if(zq.busy)return;requestAnimationFrame(()=>{const q=zq;zq=null;if(q)o.setZ(q[0],q[1],q[2])})};
 vp.addEventListener('pointerdown',e=>{if(o.ignore&&e.target.closest(o.ignore))return;stop();pts.set(e.pointerId,{x:e.clientX,y:e.clientY},{passive:true});
  if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:o.getZ()};drag=null;moved=true;return}
  drag={x:e.clientX,y:e.clientY,l:GL(),t:GT(),lx:e.clientX,ly:e.clientY,ts:performance.now()};moved=false;vx=vy=0});
 vp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY},{passive:true});
  if(pinch&&pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);zoomTo(pinch.z*d/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2);return}
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!moved&&Math.hypot(dx,dy)<6)return;if(!moved){moved=true;try{vp.setPointerCapture(e.pointerId)}catch(z){}}
  SL(drag.l-dx);ST(drag.t-dy);const now=performance.now(),dt=Math.max(1,now-drag.ts);vx=.8*vx+.2*(e.clientX-drag.lx)/dt;vy=.8*vy+.2*(e.clientY-drag.ly)/dt;drag.lx=e.clientX;drag.ly=e.clientY;drag.ts=now;o.onpan&&o.onpan()});
 const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(pts.size<2)pinch=null;
  if(pts.size===1){const [a]=[...pts.values()];drag={x:a.x,y:a.y,l:GL(),t:GT(),lx:a.x,ly:a.y,ts:performance.now()};return}
  if(drag&&moved&&performance.now()-drag.ts<90)fling();drag=null;if(moved){vp.dataset.drag='1';setTimeout(()=>{delete vp.dataset.drag},0)}};
 vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
 vp.addEventListener('click',e=>{if(vp.dataset.drag){e.stopPropagation();e.preventDefault()}},true);
 vp.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||o.wheelZoom){e.preventDefault();o.setZ(o.getZ()*(e.deltaY<0?1.12:1/1.12),e.clientX,e.clientY)}},{passive:false});
}
/* animate a zoom from the current value to z (buttons), about 220 ms */
export function tweenZ(o,z,cx,cy){const z0=o.getZ(),t0=performance.now();const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce){o.setZ(z,cx,cy);return}
 const step=t=>{const k=Math.min(1,(t-t0)/220),e=1-Math.pow(1-k,3);o.setZ(z0*Math.pow(z/z0,e),cx,cy);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
