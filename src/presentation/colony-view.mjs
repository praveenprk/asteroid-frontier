import {HABITAT,SUPPORT} from '../simulation/habitation.mjs';
import {constructionStatus,projectSpecs,civicPower} from '../simulation/construction.mjs';
import {MODULES} from '../simulation/local-industry.mjs';
const clamp=n=>Math.max(0,Math.min(1,n));
const progress=(remaining,total)=>clamp(1-(remaining||0)/Math.max(1,total));
const names={hub:'Command hub',refinery:'Refinery',fabricator:'Fabricator',shipyard:'Shipyard',habitat:'Habitat',support:'Life support',workshop:'Construction workshop',museum:'Orbital museum',solar:'Civic solar array',commons:'Civilian commons',gateway:'Earth passenger terminal'};
export function colonyLayout(industry,site){
 const blocks=[{id:'hub',kind:'hub',name:names.hub,x:0,y:0,progress:1,active:true}];
 const add=(kind,id,x,y,p=1,active=false,eta=0)=>blocks.push({id:kind+'-'+id,kind,name:names[kind]+' '+(typeof id==='number'?id:''),x,y,progress:p,active,eta});
 const facilities=site?site.local?.modules??[]:industry.facilities??[];
 for(const [i,f] of facilities.entries()){
  const kind=f.kind==='refine'?'refinery':f.kind==='fabricate'?'fabricator':f.kind;
  const row=Math.floor(i/5),col=i%5;
  const remaining=site?f.remaining:f.construction?.remaining;
  const fraction=site?progress(remaining,MODULES[kind]?.seconds??30):f.construction?(f.construction.phase==='outbound'?0:f.construction.phase==='return'?1:progress(remaining,24)):1;
  add(kind,f.id,-3+col*1.5,1.7+row*1.55,fraction,!!f.job||(kind==="shipyard"&&!!site?.local?.shipJob&&f===facilities.find(m=>m.kind==="shipyard"&&!m.remaining)),remaining);
 }
 if(site){
  for(const [key,kind,spec,x] of [['habitats','habitat',HABITAT,-2.9],['support','support',SUPPORT,2.9]])
   for(const [i,m] of (site.habitation?.[key]??[]).entries())add(kind,i+1,x+(key==='habitats'?-1:1)*Math.floor(i/3)*1.5,-1.5-(i%3)*1.55,progress(m.remaining,spec.seconds),!m.remaining,m.remaining);
  const s=constructionStatus(site);
  for(const [i,kind] of ['workshop','museum','solar','commons','gateway'].entries()){
   if(site.civilWorks?.[kind]||s.job?.kind===kind){
    const building=s.job?.kind===kind;
    add(kind,'civil',-.8+(i%2)*1.7,-3-Math.floor(i/2)*1.65,building?progress(s.job.remaining,projectSpecs[kind].work):1,building?!!s.workers:kind==='commons'?civicPower(site).commonsOnline:true,building?s.job.remaining/Math.max(1,s.rate):0);
   }
  }
 }
 return blocks;
}
export function colonyProjection(blocks,w,h,zoom=1,camera={}){
 const minX=Math.min(-5,...blocks.map(b=>b.x-.9)),maxX=Math.max(5,...blocks.map(b=>b.x+.9)),minY=Math.min(-4.5,...blocks.map(b=>b.y-.9)),maxY=Math.max(4,...blocks.map(b=>b.y+.9));
 const corners=[[minX,minY],[minX,maxY],[maxX,minY],[maxX,maxY]];
 const turn=((camera.turn??0)%4+4)%4;const rotate=(x,y)=>[[x,y],[-y,x],[-x,-y],[y,-x]][turn];const rotated=corners.map(([x,y])=>rotate(x,y));
 const xs=rotated.map(([x,y])=>x-y),ys=rotated.map(([x,y])=>(x+y)*.48);
 const scale=Math.max(8,Math.min(w*.88/(Math.max(...xs)-Math.min(...xs)),h*.73/(Math.max(...ys)-Math.min(...ys)+2)))*zoom;
 const cx=w*.5-(Math.min(...xs)+Math.max(...xs))*scale/2,cy=h*.53-(Math.min(...ys)+Math.max(...ys))*scale/2;
 return {scale,minX,maxX,minY,maxY,point:(x,y,z=0)=>{const [u,v]=rotate(x,y);return [cx+(u-v)*scale+(camera.panX??0),cy+(u+v)*scale*.48-z*scale+(camera.panY??0)]}};
}
function polygon(c,points,fill,stroke){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function box(c,p,x,y,z,a,b,height,colors){
 const A=p(x,y,z),B=p(x+a,y,z),C=p(x+a,y+b,z),D=p(x,y+b,z),E=p(x,y,z+height),F=p(x+a,y,z+height),G=p(x+a,y+b,z+height),H=p(x,y+b,z+height);
 const faces=[[A,B,F,E],[B,C,G,F],[C,D,H,G],[D,A,E,H]],center=(A[1]+C[1])/2;for(const [i,face] of faces.entries())if((face[0][1]+face[1][1])/2>center)polygon(c,face,colors[1+i%2],'#142733');polygon(c,[E,F,G,H],colors[0],'#9fb6be55');
}
function cylinder(c,p,x,y,z,r,h,colors){
 const ring=(Z)=>Array.from({length:24},(_,i)=>p(x+Math.cos(i*Math.PI/12)*r,y+Math.sin(i*Math.PI/12)*r,Z));
 const top=ring(z+h),bottom=ring(z);
 for(let i=0;i<24;i++)if((bottom[i][1]+bottom[(i+1)%24][1])/2>p(x,y,z)[1])polygon(c,[bottom[i],bottom[(i+1)%24],top[(i+1)%24],top[i]],i<8?colors[1]:colors[2]);
 polygon(c,top,colors[0],'#a9bbc477');
}
const steel=['#a5b5bb','#425768','#657e89'],dark=['#516d7b','#223747','#344d5d'],gold=['#d8bc89','#725f45','#a38b62'],glass=['#71acbb','#234e64','#38778a'],light=['#c9d1cf','#596c76','#82959a'];
export function colonyTraffic(ships,siteId,region){
 const port=siteId||null;
 return ships.filter(v=>v.phase==='return'&&(v.legSite??null)===port&&v.legTo===region&&v.cargo>0).map(v=>({id:v.id,cargo:v.cargo,fraction:1-clamp(v.remaining/Math.max(.001,v.legDuration??v.remaining))})).slice(0,12);
}
export function renderColony(c,w,h,blocks,{zoom=1,selected='',time=0,workers=0,droids=0,region='kepler',camera={},traffic=[]}={}){
 const P=colonyProjection(blocks,w,h,zoom,camera),p=P.point,s=P.scale;
 const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#172c40');bg.addColorStop(1,'#050a15');c.fillStyle=bg;c.fillRect(0,0,w,h);
 for(let i=0;i<180;i++){const x=((i*7919)%10007)/10007*w,y=((i*3571)%9973)/9973*h;c.fillStyle=i%11===0?'#dae8f5':'#8199af66';c.fillRect(x,y,i%11===0?1.5:1,i%11===0?1.5:1)}
 // A distant, stylised planetary limb. Pure rendering; no world-state changes.
 const radius=Math.max(w,h)*.61,px=w*.89,py=h*.0;
 const atmosphere=c.createRadialGradient(px,py,radius*.88,px,py,radius*1.05);
 atmosphere.addColorStop(0,'#4e7e9e00');atmosphere.addColorStop(.83,'#67a3c22e');atmosphere.addColorStop(.94,'#73bdda45');atmosphere.addColorStop(1,'#73bdda00');
 c.fillStyle=atmosphere;c.beginPath();c.arc(px,py,radius*1.05,0,Math.PI*2);c.fill();
 const planet=c.createRadialGradient(px-radius*.53,py+radius*.15,radius*.12,px,py,radius);
 planet.addColorStop(0,region==='trojans'?'#b9a38a':'#668eaa');planet.addColorStop(.62,region==='trojans'?'#5b585f':'#28465f');planet.addColorStop(1,'#101e30');
 c.fillStyle=planet;c.beginPath();c.arc(px,py,radius,0,Math.PI*2);c.fill();
 c.save();c.clip();for(let i=0;i<12;i++){c.fillStyle=i%2?'#e7ccb80f':'#14243623';c.fillRect(px-radius,py-radius+i*radius/6,radius*2,radius/12)}c.restore();
 const deck=[P.minX,P.minY,P.maxX-P.minX,P.maxY-P.minY];
 box(c,p,deck[0],deck[1],-.25,deck[2],deck[3],.25,['#263b47','#13232e','#1e303b']);
 for(let x=Math.ceil(P.minX);x<P.maxX;x++){polygon(c,[p(x,P.minY),p(x+.014,P.minY),p(x+.014,P.maxY),p(x,P.maxY)],'#66809133')}
 for(let y=Math.ceil(P.minY);y<P.maxY;y++){polygon(c,[p(P.minX,y),p(P.maxX,y),p(P.maxX,y+.014),p(P.minX,y+.014)],'#66809133')}
 // Pressurised service corridors are a schematic architectural layer, not resource pipes.
 for(const b of blocks){if(b.kind==='hub')continue;const x=b.x,y=b.y;box(c,p,Math.min(0,x),-.09,.025,Math.abs(x),.18,.045,dark);box(c,p,x-.09,Math.min(0,y),.025,.18,Math.abs(y),.045,dark)}
 // Exterior docking fingers, structural ribs and decorative photovoltaic wings.
 for(const side of [-1,1]){
  const x=side===-1?-4.7:4.0;
  box(c,p,x,-.35,0,.7,.7,.22,steel);
  box(c,p,x+.1,-.24,.22,.5,.48,.07,glass);
  for(let i=0;i<4;i++)box(c,p,x+i*.17,-.27,.31,.035,.54,.025,gold);
  const wx=side===-1?-4.9:3.7;
  box(c,p,wx,-3.8,.12,1.2,.12,.11,steel);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(c,p,wx+i*.39,-3.65+j*.22,.18,.35,.18,.035,['#326889','#203e59','#4a8399']);
 }
 // Incoming freighters reflect real loaded return legs, not generated resource traffic.
 for(const [i,ship] of traffic.entries()){
  const f=ship.fraction, x=P.maxX+.2+(1-f)*3,y=-.6+i*.15+(1-f)*1.5;
  box(c,p,x-.18,y-.10,.2,.36,.2,.13,steel);box(c,p,x-.13,y-.08,.34,.26,.16,.06,glass);
  const [sx,sy]=p(x,y,.52);c.fillStyle='#aef7e6';c.font='10px system-ui';c.textAlign='center';c.fillText('C'+ship.id+' · '+ship.cargo,sx,sy);
 }
 const hit=[];
 for(const b of [...blocks].sort((a,b)=>p(a.x,a.y)[1]-p(b.x,b.y)[1])){
  const {x,y,kind}=b,construction=b.progress<1;
  box(c,p,x-.68,y-.68,0,1.36,1.36,.1,b.id===selected?glass:dark);
  const z=.1, height=construction?Math.max(.08,b.progress):1;
  const B=(dx,dy,a,bb,h,col=steel,Z=z)=>box(c,p,x+dx,y+dy,Z,a,bb,h*height,col);
  const T=(dx,dy,r,h,col=steel,Z=z)=>cylinder(c,p,x+dx,y+dy,Z,r,h*height,col);
  if(kind==='hub'){T(0,0,.56,.84,steel);T(0,0,.37,.27,glass,.84);B(-.1,-.1,.2,.2,.55,gold,1.1)}
  if(kind==='refinery'){B(-.55,-.48,1.1,.96,.16,dark);for(let i=-1;i<=1;i++){T(i*.34,0,.145,.72,steel);T(i*.34,0,.08,.06,gold,.72*height+z)}}
  if(kind==='fabricator'){B(-.53,-.45,1.06,.9,.42,steel);B(-.38,-.32,.76,.64,.12,dark,.42*height+z);B(-.48,-.42,.16,.85,.28,gold,.42*height+z)}
  if(kind==='shipyard'){B(-.56,-.55,1.12,1.1,.15,dark);for(const k of [-1,1]){B(k*.44-.07,-.5,.14,1,.85,gold);B(-.5,k*.44-.07,1,.14,.12,steel,.80*height+z)}B(-.25,-.35,.5,.7,.26,glass)}
  if(kind==='habitat'){T(-.25,-.12,.27,1.05,light);T(.27,.12,.23,.84,light);T(-.25,-.12,.25,.08,glass,.8*height+z);T(.27,.12,.22,.08,glass,.63*height+z)}
  if(kind==='support'){B(-.54,-.4,1.08,.8,.26,glass);for(let i=-1;i<=1;i++)T(i*.32,0,.14,.68,light)}
  if(kind==='workshop'){B(-.55,-.48,1.1,.96,.43,gold);B(-.4,-.30,.8,.6,.18,dark,.43*height+z);B(.25,-.38,.14,.76,.25,steel,.43*height+z)}
  if(kind==='gateway'){B(-.6,-.48,1.2,.96,.3,steel);B(-.48,-.33,.96,.66,.37,glass,.3*height+z);B(-.55,-.05,1.1,.1,.1,gold,.7*height+z);T(.38,-.28,.14,.85,light)}
  if(kind==='solar'){B(-.55,-.48,1.1,.96,.2,dark);for(let i=0;i<3;i++)for(let j=0;j<2;j++)B(-.51+i*.34,-.37+j*.37,.29,.32,.12,glass,.36*height+z)}
  if(kind==='commons'){B(-.58,-.5,1.16,1,.16,dark);T(0,0,.43,.45,glass);T(0,0,.28,.09,['#75b99b','#31594a','#4d8068'],.45*height+z)}
  if(kind==='museum'){B(-.58,-.48,1.16,.96,.25,light);B(-.5,-.36,1,.72,.43,light,.25*height+z);T(0,0,.41,.38,glass,.68*height+z);B(-.52,.34,1.04,.12,.12,gold)}
  if(!construction){
   // Raised hatches, surface ribs and illuminated service panels.
   for(let i=0;i<3;i++)box(c,p,x-.49+i*.34,y+.45,.13,.18,.09,.035,light);
   if(kind==='habitat'||kind==='museum'||kind==='hub')for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const [wx,wy]=p(x+Math.cos(a)*.45,y+Math.sin(a)*.45,.39);c.fillStyle='#b9e5e7';c.fillRect(wx-2,wy-1,4,2)}
  }
  const [sx,sy]=p(x,y,0),top=p(x,y,1.4)[1];
  hit.push({id:b.id,x:sx-s*.8,y:top,w:s*1.6,h:sy-top+s*.65});
  if(b.active){const [lx,ly]=p(x+.4,y+.4,.2);c.fillStyle='#6effd6';c.beginPath();c.arc(lx,ly,Math.max(2,s*.035),0,Math.PI*2);c.fill()}
  if(construction){
   // A structural skeleton is visible before completion; activity reflects the real workforce.
   const scaffold=['#b4a183','#554c3c','#786b52'];
   for(const dx of [-.58,.58])for(const dy of [-.58,.58])box(c,p,x+dx-.025,y+dy-.025,.1,.05,.05,1.15,scaffold);
   for(const dy of [-.58,.58])box(c,p,x-.58,y+dy,.72,1.16,.045,.045,scaffold);
   for(const dx of [-.58,.58])box(c,p,x+dx,y-.58,.72,.045,1.16,.045,scaffold);
   const civil=Object.hasOwn(projectSpecs,kind);
   if(civil&&workers>0){
    for(let i=0;i<Math.min(droids,16);i++){
     const a=time*.65+i*2.399,dx=Math.cos(a)*.75,dy=Math.sin(a)*.75;
     box(c,p,x+dx-.065,y+dy-.065,.11,.13,.13,.12,gold);
     if(Math.sin(time*7+i*3)> .75){const [lx,ly]=p(x+dx,y+dy,.26);c.fillStyle='#ffe2a0';c.fillRect(lx-1,ly-2,3,3)}
    }
    for(let i=0;i<Math.min(workers,24);i++){
     const a=time*.28+i*2.399,dx=Math.cos(a)*.93,dy=Math.sin(a)*.93;
     const [lx,ly]=p(x+dx,y+dy,.16);c.fillStyle='#d3e8e7';c.fillRect(lx-1,ly-3,2,4);c.fillStyle='#facb8d';c.fillRect(lx-1,ly-4,2,2);
    }
   }
  }
  if(b.active&&!construction&&kind==='refinery'){
   for(let i=0;i<3;i++){const [lx,ly]=p(x+(i-1)*.34,y,.8);c.fillStyle='rgba(255,192,105,'+(.35+.30*Math.sin(time*3+i))+')';c.beginPath();c.arc(lx,ly,Math.max(2,s*.065),0,Math.PI*2);c.fill()}
  }
  if(b.active&&!construction&&kind==='shipyard'){
   // Crane motion is a presentation of the real ship-construction job.
   B(-.53,-.52,.08,.08,1.12,gold); B(-.53,-.52,.9,.07,.07,steel,1.17);
   B(-.5+(.5+.5*Math.sin(time*1.8))*.75,-.52,.05,.05,.6,steel,.58);
   B(-.27,-.34,.55,.68,.32,steel);
  }
  if(b.active&&!construction&&kind==='fabricator'){
   const [lx,ly]=p(x+Math.sin(time*2)*.3,y,.65);c.fillStyle='#8df4e1';c.fillRect(lx-2,ly-2,4,4);
  }
  if(construction){const label=p(x,y,1.32);c.fillStyle='#ffc274';c.font='600 11px system-ui';c.textAlign='center';c.fillText(Math.floor(b.progress*100)+'%',...label)}
 }
 return hit;
}
export function pickColony(hits,x,y){return [...hits].reverse().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.id??null}
