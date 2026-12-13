// Character rig: draws a person from their DB life-stage record (rig params), backlit with rim light.
const mix=(h,k)=>{const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return 'rgb('+(r*(1-k)+8*k|0)+','+(g*(1-k)+6*k|0)+','+(b*(1-k)+5*k|0)+')'};
function shape(c,R,ox,oy,h,t,C){const X=v=>ox+v*h,Y=v=>oy-v*h,sh=R.shoulder/2,wa=R.waist/2,hp=R.hip/2,hr=R.headR,b=Math.sin(t*1.1)*.002;
 if(R.hairLen>0){c.fillStyle=C.hair;const r2=hr*1.12*R.hairVol;c.beginPath();c.moveTo(X(-r2),Y(.915));c.quadraticCurveTo(X(-r2*1.3),Y(.91-R.hairLen*.5),X(-r2-.012),Y(.9-R.hairLen));c.lineTo(X(r2+.012),Y(.9-R.hairLen));c.quadraticCurveTo(X(r2*1.3),Y(.91-R.hairLen*.5),X(r2),Y(.915));c.arc(X(0),Y(.915+b),r2*h,0,Math.PI,true);c.fill()}
 c.fillStyle=C.skin;c.beginPath();c.moveTo(X(-hp+.01),Y(.48));c.lineTo(X(-.065),Y(.01));c.lineTo(X(-.02),Y(0));c.lineTo(X(-.004),Y(.4));c.lineTo(X(.004),Y(.4));c.lineTo(X(.02),Y(0));c.lineTo(X(.065),Y(.01));c.lineTo(X(hp-.01),Y(.48));c.fill();
 c.beginPath();c.moveTo(X(-sh),Y(.815+b));c.quadraticCurveTo(X(-wa-.01),Y(.68),X(-wa),Y(.6));c.quadraticCurveTo(X(-hp-.005),Y(.53),X(-hp),Y(.47));c.lineTo(X(hp),Y(.47));c.quadraticCurveTo(X(hp+.005),Y(.53),X(wa),Y(.6));c.quadraticCurveTo(X(wa+.01),Y(.68),X(sh),Y(.815+b));c.quadraticCurveTo(X(.05),Y(.84+b),X(.025),Y(.865+b));c.lineTo(X(-.025),Y(.865+b));c.quadraticCurveTo(X(-.05),Y(.84+b),X(-sh),Y(.815+b));c.fill();
 c.strokeStyle=C.skin;c.lineCap='round';c.lineJoin='round';c.lineWidth=h*.048;for(const s of[-1,1]){c.beginPath();c.moveTo(X(s*(sh-.02)),Y(.79+b));c.quadraticCurveTo(X(s*(sh+.025)),Y(.62),X(s*(sh+.005)),Y(.43));c.stroke()}
 c.beginPath();c.ellipse(X(0),Y(.915+b),hr*h,hr*1.2*h,0,0,7);c.fill();
 if(R.beard>0){c.beginPath();c.ellipse(X(0),Y(.875+b),hr*.78*h,(R.beard*.05+hr*.4)*h,0,0,7);c.fillStyle=C.hair;c.fill()}
 if(R.garment&&R.garment!=='none'){c.fillStyle=C.garm;c.beginPath();const lo=R.garment==='robe'?.03:.27,fl=R.garment==='robe'?.07:.03;if(R.garment==='skins'){c.moveTo(X(-sh),Y(.8));c.lineTo(X(sh*.3),Y(.835));c.lineTo(X(sh+.005),Y(.63));c.lineTo(X(hp+.03),Y(.27));c.lineTo(X(-hp-.03),Y(.29));c.lineTo(X(-hp-.01),Y(.55))}else{c.moveTo(X(-sh-.005),Y(.815));c.lineTo(X(sh+.005),Y(.815));c.lineTo(X(hp+fl),Y(lo));c.lineTo(X(-hp-fl),Y(lo))}c.fill()}
 if(R.headCover){c.fillStyle=C.garm;c.beginPath();c.moveTo(X(-sh*.8),Y(.78));c.quadraticCurveTo(X(-hr*1.6),Y(.98),X(0),Y(.915+hr*1.45));c.quadraticCurveTo(X(hr*1.6),Y(.98),X(sh*.8),Y(.78));c.fill()}
 if(R.staff){c.strokeStyle=C.garm;c.lineWidth=h*.018;c.beginPath();c.moveTo(X(sh+.04),Y(1.04));c.lineTo(X(sh+.05),Y(0));c.stroke()}}
export function drawFigure(ctx,st,x,y,h,t=0,o={}){const R={shoulder:.25,waist:.16,hip:.19,headR:.062,hairLen:.1,hairVol:1,beard:0,garment:'none',skin:'#8d5a3b',hairColor:'#1d140e',garmentColor:'#8a6a48',...(st&&st.rig)};
 const k=o.dark??.84,pad=h*.25,w=Math.ceil(h*.8+pad*2),hh=Math.ceil(h*1.1+pad*2),ox=w/2,oy=hh-pad,mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=hh;return c};
 const f=mk();shape(f.getContext('2d'),R,ox,oy,h,t,{skin:mix(R.skin,k),hair:mix(R.hairColor,k),garm:mix(R.garmentColor,k)});
 const rim=o.rim||'#ffdca0',m=mk();shape(m.getContext('2d'),R,ox,oy,h,t,{skin:rim,hair:rim,garm:rim});
 const e=mk(),ex=e.getContext('2d');ex.drawImage(m,0,0);ex.globalCompositeOperation='destination-out';ex.drawImage(m,(o.lightX||0)*h*.01,h*.013);
 const X0=x-ox,Y0=y-oy;ctx.save();ctx.globalCompositeOperation='lighter';ctx.filter='blur('+Math.max(2,h*.045)+'px)';ctx.globalAlpha*=.5;ctx.drawImage(m,X0,Y0);ctx.restore();
 ctx.drawImage(f,X0,Y0);ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(e,X0,Y0);ctx.filter='blur(1.5px)';ctx.drawImage(e,X0,Y0);ctx.restore()}
