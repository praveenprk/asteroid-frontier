import {COLORS} from '../simulation/resource-command.mjs';
// Local tactical scope. Draws in a fixed 180-unit space; caller scales for device pixels.
export function drawRadar(r,{size,p,rocks,material,selected,sites,ships,sector,found,revealed,time,range=1150,scan}){
 const c=size/2,R=c-3,k=R/range,tau=Math.PI*2,put=(x,y,fn)=>{const X=c+(x-p.x)*k,Y=c+(y-p.y)*k,d=Math.hypot(X-c,Y-c);if(d<R-2)fn(X,Y,false);else fn(c+(X-c)/d*(R-5),c+(Y-c)/d*(R-5),true)};
 r.clearRect(0,0,size,size);r.save();r.beginPath();r.arc(c,c,R,0,tau);r.clip();const bg=r.createRadialGradient(c,c,0,c,c,R);bg.addColorStop(0,'#0c2730e6');bg.addColorStop(1,'#050d14e6');r.fillStyle=bg;r.fillRect(0,0,size,size);
 const a=time*1.1;if(r.createConicGradient){const g=r.createConicGradient(a,c,c);g.addColorStop(0,'#5ff5d600');g.addColorStop(.86,'#5ff5d600');g.addColorStop(1,'#5ff5d638');r.fillStyle=g;r.fillRect(0,0,size,size)}
 r.strokeStyle='#7fc9c92b';r.lineWidth=1;for(const f of [.33,.66]){r.beginPath();r.arc(c,c,R*f,0,tau);r.stroke()}
 if(scan){r.strokeStyle='#7dffe3aa';r.beginPath();r.arc(c+(scan.x-p.x)*k,c+(scan.y-p.y)*k,scan.r*k,0,tau);r.stroke()}
 for(const q of rocks)put(q.x,q.y,(x,y,edge)=>{if(edge)return;const on=selected(q);r.globalAlpha=q.ore?(on?1:.28):.25;r.fillStyle=q.ore?COLORS[material(q)]:'#4a5a64';r.beginPath();r.arc(x,y,Math.max(1.4,q.rad*k*.9),0,tau);r.fill();r.globalAlpha=1});
 for(const q of ships)put(q.x,q.y,(x,y,edge)=>{if(!edge){r.fillStyle='#a8f0e2';r.fillRect(x-2,y-2,4,4)}});
 const base=(x,y,color)=>put(x,y,(X,Y)=>{r.strokeStyle=color;r.lineWidth=2;r.beginPath();r.moveTo(X,Y-5);r.lineTo(X+5,Y);r.lineTo(X,Y+5);r.lineTo(X-5,Y);r.closePath();r.stroke()});
 for(const o of sites)base(o.x,o.y,'#ffc98a');if(sector==='kepler')base(0,0,'#7dffe3');
 for(const d of found)if(revealed.has(d.id))put(d.x,d.y,(x,y)=>{const u=(time*.8)%1;r.strokeStyle='rgba(143,245,224,'+(1-u)+')';r.lineWidth=1.5;r.beginPath();r.arc(x,y,3+u*8,0,tau);r.stroke();r.fillStyle='#8ff5e0';r.beginPath();r.arc(x,y,2.4,0,tau);r.fill()});
 r.save();r.translate(c,c);r.rotate(p.a);r.fillStyle='#fff';r.beginPath();r.moveTo(7,0);r.lineTo(-5,-4.5);r.lineTo(-2.5,0);r.lineTo(-5,4.5);r.fill();r.restore();r.restore();
 r.strokeStyle='#7fc9c966';r.lineWidth=1.5;r.beginPath();r.arc(c,c,R,0,tau);r.stroke();
}
