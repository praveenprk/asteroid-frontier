import {Renderer,Batch,INSTANCE_FLOATS,SPRITE_FLOATS,TIERS} from './renderer.mjs';
import {makeCamera,quatZ,quatAxis,quatMul} from './camera.mjs';
import {paletteFor} from './palettes.mjs';
import {ROCK_VARIANTS} from './meshes.mjs';
import {facilityPosition} from '../../simulation/facility-layout.mjs';
import {materialFor} from '../../simulation/materials.mjs';
import {COLORS} from '../../simulation/resource-command.mjs';
import {stationOnline} from '../../simulation/stations.mjs';
import {siteSector} from '../../simulation/outposts.mjs';
import {CLASSES,capitalLocation,capitalBerth} from '../../simulation/capital-fleet.mjs';
import {expeditionCapacity} from '../../simulation/expeditions.mjs';
import {shipScale} from '../../simulation/shipyard.mjs';
import {WINDOW} from '../../simulation/resonance.mjs';
import {SCAN} from '../../simulation/discoveries.mjs';
// Read-only presentation of live state. It owns camera smoothing and effects, never simulation data.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},fr=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const NONE=[1,1,1,0],PLAIN=[0,1,0,0],TINT={iron:[1,.5,.24],nickel:[.62,.76,1],silicate:[1,.78,.2],ice:[.3,.8,1],carbon:[.36,1,.46]};
const PANEL={player:.3,drone:.36,hauler:.24,freighter:.17,heavy:.14,mothership:.15,stationSpin:.14,stationHub:.16,outpost:.17,derelict:.16,probe:.2,crystal:.2,cube:3,corridor:3,droid:8,tile:2,scaffold:4};
const FONT='"Space Grotesk",system-ui,sans-serif',CELL=100,LIFT=74;
const SITE_COLOR={probe:[.35,1,.85],derelict:[1,.55,.3],crystal:[.5,.85,1]};
export class WorldView{
 static create(canvas,{reduced=false}={}){const v=new WorldView();v.reduced=reduced;v.renderer=Renderer.create(canvas,()=>{v.failed=true});return v.renderer?v:null}
 constructor(){this.batches=new Map();this.sprites=new Batch(SPRITE_FLOATS,1024);this.cam={x:0,y:200,zoom:1,vx:0,vy:0,init:false};this.zoomTarget=1;this.fx=[];this.shards=[];this.trail=[];this.meta=new WeakMap();this.bank=new WeakMap();this.time=0;this.shake=0;this.flash=0;this.scan=null;this.hit=[0,0,0,0];this.hitCol=[1,.5,.2];this.throttle=0;this.boost=0;this.warp=0;this.fade=0;this.intro=1;this.auto=true;this.samples=[];this.failed=false;this.colonyYaw=0;this.camera=null;this.reduced=false}
 batch(k){let b=this.batches.get(k);if(!b)this.batches.set(k,b=new Batch(INSTANCE_FLOATS,16));return b}
 begin(){for(const b of this.batches.values())b.reset();this.sprites.reset()}
 setQuality(q){this.auto=q==='auto';this.samples=[];this.renderer.setTier(q==='high'?0:q==='low'?2:this.auto?this.renderer.tier:0)}
 // Adaptive resolution: only steps down, so it cannot oscillate.
 measure(ms){if(!this.auto||ms>1500||document.hidden)return;this.samples.push(ms);if(this.samples.length<(ms>120?10:75))return;const a=this.samples.sort((x,y)=>x-y),median=a[a.length>>1];this.samples=[];if(median>23&&this.renderer.tier<TIERS.length-1)this.renderer.setTier(this.renderer.tier+1);else if(median>170&&this.renderer.tier===TIERS.length-1)this.failed=true}
 zoomBy(f){this.zoomTarget=clamp(this.zoomTarget*f,.42,1.9)}
 light(x,y,z,size,c,a){this.sprites.sprite(x,y,z,x,y,z,size,0,c[0],c[1],c[2],a)}
 beamLine(a,b,w,c,i,type=3){this.sprites.sprite(a[0],a[1],a[2],b[0],b[1],b[2],w,type,c[0],c[1],c[2],i)}
 // --- effects -------------------------------------------------------------------------------
 spark(x,y,z,n,c,{speed=60,size=3,life=.7,up=30,drag=2}={}){if(this.fx.length>1400)return;for(let i=0;i<n;i++){const a=Math.random()*TAU,v=speed*(.25+Math.random());this.fx.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:(Math.random()-.3)*up,life:life*(.5+Math.random()*.7),max:life,size:size*(.5+Math.random()),c,drag})}}
 emit(kind,x,y,o={}){
  const c=o.material?TINT[o.material]:[1,.62,.3];
  if(kind==='fracture'){const n=o.perfect?46:22;this.spark(x,y,20,n,c,{speed:o.perfect?230:150,size:4.5,life:1.1,up:180});this.ring(x,y,o.perfect?190:120,c,.6);for(let i=0;i<(o.perfect?14:7);i++){const a=Math.random()*TAU,v=60+Math.random()*130;this.shards.push({x:x+Math.cos(a)*(o.rad??30)*.6,y:y+Math.sin(a)*(o.rad??30)*.6,z:10,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:(Math.random()-.2)*120,s:2.5+Math.random()*6,a:Math.random()*9,w:(Math.random()-.5)*9,life:2.2,k:Math.floor(Math.random()*ROCK_VARIANTS),c:TINT[o.material]??[.6,.6,.6]})}this.shake=Math.max(this.shake,o.perfect?9:4.5);if(o.perfect)this.flash=.05}
  if(kind==='miss')this.spark(x,y,16,10,[1,.2,.12],{speed:90,size:3});
  if(kind==='collision'){this.spark(x,y,10,26,[1,.7,.4],{speed:200,size:3.5,up:120});this.shake=Math.max(this.shake,11)}
  if(kind==='scan'){this.scan={x,y,r:0,t:0};this.ring(x,y,150,[.35,1,.86],.5)}
  if(kind==='discover'){this.spark(x,y,20,70,[.4,1,.85],{speed:190,size:5,life:1.7,up:220});for(let i=0;i<3;i++)this.ring(x,y,150+i*110,[.4,1,.85],.9+i*.3);this.flash=.12}
  if(kind==='deliver'){for(let i=0;i<2;i++)this.ring(x,y,200+i*90,[1,.8,.35],.8+i*.3);this.spark(x,y,70,40,[1,.8,.35],{speed:140,size:4,life:1.4,up:160})}
  if(kind==='arrive')this.flash=.9;
 }
 ring(x,y,r,c,life){this.fx.push({ring:true,x,y,z:4,r,life,max:life,c})}
 stepFx(dt){
  for(const q of this.fx){q.life-=dt;if(q.ring)continue;const k=Math.exp(-dt*q.drag);q.vx*=k;q.vy*=k;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}
  this.fx=this.fx.filter(q=>q.life>0);for(const q of this.shards){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.w*dt}this.shards=this.shards.filter(q=>q.life>0).slice(-120);
  this.shake*=Math.exp(-dt*7);this.flash*=Math.exp(-dt*4.5);
  for(const q of this.fx){const t=q.life/q.max;if(q.ring){const s=1-t;this.sprites.sprite(q.x,q.y,q.z,.16,0,0,q.r*(1-(1-s)*(1-s)),2,q.c[0],q.c[1],q.c[2],t*t*1.3)}else this.sprites.sprite(q.x,q.y,q.z,q.x-q.vx*.035,q.y-q.vy*.035,q.z-q.vz*.035,q.size*(.4+t*.6),0,q.c[0],q.c[1],q.c[2],Math.min(1,t*1.6)*1.7)}
  for(const q of this.shards)this.batch('far'+q.k).mesh(q.x,q.y,q.z,q.s*Math.min(1,q.life),quatAxis(.4,.7,.5,q.a),[...q.c,.9],[q.k*.17,.25,0,1]);
 }
 // --- frame ---------------------------------------------------------------------------------
 tick(dt){dt=Math.min(dt,.1);this.time+=dt;return dt}
 flight(s,ctx){
  const dt=this.tick(s.dt),cam=this.cam,p=s.p,ease=k=>1-Math.exp(-dt*k);
  this.begin();
  if(s.transit)return this.transit(s,ctx,dt);
  this.intro=s.playing?Math.max(0,this.intro-dt*.42):1;const introK=smooth(this.intro);
  if(!cam.init||Math.hypot(cam.x-p.x,cam.y-p.y)>1500){cam.x=p.x;cam.y=p.y;cam.init=true;this.trail=[];if(this.warp>.2)this.emit('arrive',p.x,p.y);this.warp=0}
  const tx=p.x+clamp(p.vx*.34,-190,190)+(s.docked&&s.W>900?170:0),ty=p.y+clamp(p.vy*.3,-120,120);cam.x+=(tx-cam.x)*ease(3.6);cam.y+=(ty-cam.y)*ease(3.6);
  this.throttle+=((s.thrust?1:0)-this.throttle)*ease(9);this.boost+=((s.thrust&&s.boost?1:0)-this.boost)*ease(5);
  const auto=s.docked?1.35:1-this.boost*.13;cam.zoom+=(this.zoomTarget*auto-cam.zoom)*ease(3.2);this.fade=Math.min(1,this.fade+dt*1.2);
  const jx=(Math.random()-.5)*this.shake,jy=(Math.random()-.5)*this.shake,units=clamp(s.H*.92,640,1000)/cam.zoom,dist=units/2/Math.tan(17*Math.PI/180);
  const view=introK>0?{x:mix(cam.x+jx,0,introK),y:mix(cam.y+jy,20,introK),z:mix(0,-10,introK),yaw:introK*(this.reduced?.7:this.time*.035+.7),tilt:mix(.5,1.12,introK),dist:mix(dist,520,introK)}:{x:cam.x+jx,y:cam.y+jy,tilt:.5,dist};
  const camera=this.camera=makeCamera({...view,w:s.W,h:s.H});
  const near=(x,y,m=170)=>{const q=camera.project(x,y,0);return !!q&&q.x>-m*q.k-60&&q.x<s.W+m*q.k+60&&q.y>-m*q.k-60&&q.y<s.H+m*q.k+60};
  if(this.scan){const q=this.scan;q.t+=dt;q.r+=dt*SCAN.speed;if(q.r<SCAN.range*1.15){const f=clamp(1.2-q.r/SCAN.range,0,1);this.sprites.sprite(q.x,q.y,2,.09,0,0,q.r,2,.3,1,.84,f*1.1);this.sprites.sprite(q.x,q.y,2,.4,0,0,q.r,2,.1,.5,.45,f*.35)}if(q.t>9)this.scan=null}
  this.rocks(s,near,camera);this.backdrop(cam,introK);
  if(s.sector==='kepler')this.kepler(s,near);else this.beacon(s);
  this.sites(s,near);this.fleets(s,near,dt);if(introK<.98||s.playing)this.player(s,dt,introK);this.discoveries(s,near);this.dust(cam,p,introK);this.stepFx(dt);
  this.present(s,camera,dt,{focus:[view.x,view.y],shadowHalf:clamp(units*1.05,500,1500),skyCam:[cam.x,cam.y],zoom:cam.zoom,ca:this.reduced?0:.002+this.boost*.008,planetLight:introK,planetScale:(.8+.2*introK)*(s.W<s.H?.62:1),planetShift:.06*(1-introK)});
  ctx.setTransform(s.dpr,0,0,s.dpr,0,0);ctx.clearRect(0,0,s.W,s.H);if(s.playing&&introK<.35){ctx.globalAlpha=1-introK/.35;this.overlay(ctx,s,camera);ctx.globalAlpha=1}
 }
 present(s,camera,dt,o){const r=this.renderer;r.resize(s.W,s.H,s.dpr);r.render({camera,batches:this.batches,sprites:this.sprites,palette:paletteFor(s.sector),time:this.time,fade:this.fade,hit:this.hit,hitCol:this.hitCol,flash:this.reduced?0:this.flash,panel:k=>o.cell?(PANEL[k]&&['cube','corridor','droid','tile','scaffold'].includes(k)?PANEL[k]:5.5):PANEL[k]??5.5,...o})}
 info(s,a){let m=this.meta.get(a);if(!m){const n=fr(a.x*.37+a.y*.91),material=materialFor(s.sector,a);m={material,tint:TINT[material]??[.7,.7,.7],seed:n,k:Math.floor(fr(n*77)*ROCK_VARIANTS),ax:[fr(n*13)-.5,fr(n*29)-.5,fr(n*51)-.2],glow:0};this.meta.set(a,m)}return m}
 rocks(s,near,camera){
  const p=s.p;let hitting=false;
  for(const a of s.rocks){if(!near(a.x,a.y,a.rad*1.4))continue;const m=this.info(s,a),d=Math.hypot(a.x-p.x,a.y-p.y);let lit=0;
   if(this.scan&&a.ore>0){const q=this.scan,rd=Math.hypot(a.x-q.x,a.y-q.y);if(rd<q.r&&rd<SCAN.range)lit=clamp(1.35-(q.r-rd)/3600,0,1)}
   if(a.ore>0&&d<a.rad+135)lit=Math.max(lit,.3);
   if(a===s.beam){hitting=true;lit=Math.max(lit,.4)}
   this.batch('rock'+m.k).mesh(a.x,a.y,0,a.rad*(a.ore>0?.99:.86),quatAxis(...m.ax,a.a*2.2),[...m.tint,a.ore/Math.max(1,a.max)],[m.seed,lit,a.type,1]);
  }
  if(hitting){const a=s.beam,p0=s.p,m=this.info(s,a),ang=Math.atan2(p0.y-a.y,p0.x-a.x);this.hit=[a.x+Math.cos(ang)*a.rad*.86,a.y+Math.sin(ang)*a.rad*.86,a.rad*.3,1];this.hitCol=m.tint}else this.hit[3]*=.86;
 }
 backdrop(cam,introK){const X=8200,Y=6200;for(let i=0;i<96;i++){const z=-300-fr(i*3.1)*1000,wrap=(v,c,L)=>((v-c)%L+L*1.5)%L-L/2+c,x=wrap(fr(i*1.7)*X,cam.x,X),y=wrap(fr(i*2.9)*Y,cam.y-300,Y),r=9+Math.pow(fr(i*5.3),3)*64;this.batch('far'+i%ROCK_VARIANTS).mesh(x,y,z,r,quatAxis(fr(i),fr(i+9)-.5,fr(i+4)-.5,this.time*(fr(i*7)-.5)*.18+i),[.4,.4,.45,0],[fr(i*1.3),0,i%3?0:1,.8])}}
 dust(cam,p,introK){if(introK>.5)return;const X=1900,Y=1300,vx=p.vx*.026,vy=p.vy*.026,a=.16+Math.min(.34,Math.hypot(p.vx,p.vy)/900);for(let i=0;i<120;i++){const wrap=(v,c,L)=>((v-c)%L+L*1.5)%L-L/2+c,x=wrap(fr(i*1.9)*X+this.time*4,cam.x,X),y=wrap(fr(i*3.7)*Y,cam.y,Y),z=-160+fr(i*5.9)*560;this.sprites.sprite(x,y,z,x-vx,y-vy,z,1.1+fr(i*8)*1.1,0,.6,.8,1,a)}}
 lift(s,x,y){let t=0;const add=(X,Y,R)=>{const d=Math.hypot(x-X,y-Y);t=Math.max(t,smooth((R-d)/70))};if(s.sector==='kepler'){add(0,0,205);for(const f of s.industry.facilities??[]){const q=facilityPosition(f.id);add(q.x,q.y,105)}}for(const o of s.sites)add(o.x,o.y,150);return 12+t*LIFT}
 plume(x,y,z,a,lx,ly,len,w,c,i){if(i<=.02)return;const ca=Math.cos(a),sa=Math.sin(a),X=x+ca*lx-sa*ly,Y=y+sa*lx+ca*ly;this.sprites.sprite(X,Y,z,X-ca*len,Y-sa*len,z,w,4,c[0],c[1],c[2],i);this.light(X,Y,z,w*1.9,c,i*.5)}
 player(s,dt,introK){
  const p={...s.p},k=1.6*shipScale(p),z=this.lift(s,p.x,p.y);this.z=this.z===undefined?z:mix(this.z,z,1-Math.exp(-dt*8));
  // Nose follows the beam while drifting; purely visual.
  const aim=s.beam&&!s.thrust?1:0;this.aim=mix(this.aim??0,aim,1-Math.exp(-dt*9));if(s.beam)this.aimAt=Math.atan2(s.beam.y-p.y,s.beam.x-p.x);if(this.aim>.01&&this.aimAt!==undefined)p.a+=Math.atan2(Math.sin(this.aimAt-p.a),Math.cos(this.aimAt-p.a))*this.aim;
  let turn=(p.a-(this.lastA??p.a));turn=Math.atan2(Math.sin(turn),Math.cos(turn))/Math.max(dt,.001);this.lastA=p.a;this.roll=mix(this.roll??0,clamp(turn*.16,-.75,.75),1-Math.exp(-dt*7));
  const T=this.throttle,B=this.boost,flick=.9+Math.random()*.2;
  this.batch('player').mesh(p.x,p.y,this.z,k,quatZ(p.a,-this.roll,0),NONE,[.12+T*.85+B*.5,1,.3,.12]);
  for(const e of [-10,10])this.plume(p.x,p.y,this.z,p.a,-22*k,e*k*Math.cos(this.roll),(14+T*58+B*90)*k*flick*.9,(3.4+B*1.6)*k,B>.3?[.62,.72,1]:[.3,.72,1],(.12+T*1.15+B*.8));
  const blink=(this.time*1.1)%1<.12?1:0;this.light(p.x+Math.cos(p.a+Math.PI/2)*18*k,p.y+Math.sin(p.a+Math.PI/2)*18*k,this.z+2,5,[.2,1,.45],.25+blink);this.light(p.x-Math.cos(p.a+Math.PI/2)*18*k,p.y-Math.sin(p.a+Math.PI/2)*18*k,this.z+2,5,[1,.2,.15],.25+blink);
  // Ribbon trail
  const last=this.trail[0];if(!last||Math.hypot(last.x-p.x,last.y-p.y)>9){this.trail.unshift({x:p.x-Math.cos(p.a)*22*k,y:p.y-Math.sin(p.a)*22*k,z:this.z,t:this.time,i:T+B});if(this.trail.length>70)this.trail.pop()}
  for(let i=1;i<this.trail.length;i++){const a=this.trail[i-1],b=this.trail[i],age=(this.time-b.t)/1.5;if(age>1)break;this.sprites.sprite(a.x,a.y,a.z,b.x,b.y,b.z,(5+age*7)*k,3,.16,.42,.8,(1-age)*(1-age)*.26*b.i)}
  if(s.beam){const a=s.beam,c=this.info(s,a).tint,n=[p.x+Math.cos(p.a)*31*k,p.y+Math.sin(p.a)*31*k,this.z-3],h=this.hit,pulse=1+(s.resonance?.combo??0)*.07;
   this.beamLine(n,h,9*pulse,[.35,1,.86],1.5);this.beamLine(n,h,2.6,[.9,1,1],2.4);this.light(n[0],n[1],n[2],13,[.4,1,.88],1.2);this.light(h[0],h[1],h[2]+6,34*pulse,c,1.1);this.light(h[0],h[1],h[2]+6,13,[1,1,.95],1.3);
   if(Math.random()<dt*75)this.spark(h[0],h[1],h[2]+4,2,c,{speed:95,size:3.4,life:.75,up:90});
   // Loose ore streams back along the beam.
   for(let i=0;i<7;i++){const t=((this.time*1.15+i/7)%1),w=Math.sin(t*9+i*2)*7*(1-t);this.light(mix(h[0],n[0],t)+w,mix(h[1],n[1],t)+w,mix(h[2],n[2],t),2.6+2*(1-t),c,1.3*Math.sin(t*Math.PI))}}
 }
 kepler(s,near){
  const t=s.time;if(near(0,0,260)){this.batch('stationSpin').mesh(0,0,0,1,quatZ(t*.055),NONE,[0,1,.2,.16]);this.batch('stationHub').mesh(0,0,0,1,quatZ(.39),NONE,[0,1,.6,.14]);
   for(let i=0;i<8;i++){const a=t*.055+i*TAU/8,on=((t*.5+i/8)%1)<.14;this.light(Math.cos(a)*111,Math.sin(a)*111,10,on?12:5,i%2?[1,.45,.2]:[.3,1,.85],on?1.6:.4)}this.light(0,0,75,9,[1,.2,.12],(t%1.6)<.2?2:.25);this.light(0,0,30,70,[.2,.8,.9],.13)}
  for(const f of s.industry.facilities??[]){const q=facilityPosition(f.id);if(!near(q.x,q.y,110))continue;const ref=f.kind==='refine',kind=ref?'refinery':'fabricator',a=Math.atan2(q.y,q.x)-Math.PI/2;
   if(f.construction){const c=f.construction,ratio=c.phase==='outbound'?1-c.remaining/3:c.phase==='return'?c.remaining/3:1,x=q.x*ratio,y=q.y*ratio,z=this.lift(s,x,y),pr=c.phase==='outbound'?0:c.phase==='return'?1:1-c.remaining/24;this.batch('scaffold').mesh(q.x,q.y,-26,46,quatZ(a),NONE,PLAIN);this.batch(kind).mesh(q.x,q.y,-26,46,quatZ(a),NONE,[0,clamp(pr,.03,1),.2,.2]);this.batch('drone').mesh(x+40*(c.phase==='build'?1:0),y,z,1.1,quatZ(Math.atan2(q.y,q.x)+(c.phase==='return'?Math.PI:0)),NONE,[.9,1,0,.1]);if(c.phase==='build'&&Math.sin(t*23)>.1){const sx=q.x+Math.sin(t*3.1)*24,sy=q.y+Math.cos(t*2.3)*24;this.light(sx,sy,-10+pr*50,26,[.7,.85,1],1.7);if(Math.random()<.2)this.spark(sx,sy,pr*50-10,2,[1,.7,.3],{speed:50,size:2})}continue}
   if(f.shipment){const ratio=f.shipment.remaining/f.shipment.duration;this.hauler(s,q.x*ratio,q.y*ratio,Math.atan2(-q.y,-q.x),.62)}
   this.batch(kind).mesh(q.x,q.y,-26,46,quatZ(a),NONE,[f.job?.5+.15*Math.sin(t*4+f.id):.08,1,f.id*.13,.22]);this.beamLine([q.x*.52,q.y*.52,-18],[q.x*.86,q.y*.86,-18],1.6,ref?[1,.55,.2]:[.25,1,.8],f.job?.8:.14,1);
   if(f.job){if(ref)for(let i=0;i<3;i++){const u=((t*.45+i/3)%1);this.light(q.x+(i-1)*16*Math.cos(a),q.y+(i-1)*16*Math.sin(a),30+u*46,6+u*20,[1,.5,.2],(1-u)*.55)}else this.light(q.x+Math.sin(t*2.6)*16,q.y,14,15,[.3,1,.85],.9)}
  }
 }
 hauler(s,x,y,a,k){const z=this.lift(s,x,y);this.batch('hauler').mesh(x,y,z,k,quatZ(a),NONE,[1,1,0,.12]);for(const e of [-4,4])this.plume(x,y,z,a,-30*k,e*k,46*k,3*k,[.35,.75,1],.9)}
 beacon(s){const t=s.time;this.batch('probe').mesh(0,0,-6,2.1,quatZ(t*.2),NONE,[0,1,0,.2]);this.light(0,0,34,26,[.3,1,.85],.5+.5*Math.max(0,Math.sin(t*2)));const u=(t*.3)%1;this.sprites.sprite(0,0,-4,.05,0,0,60+u*260,2,.2,.8,.75,(1-u)*.5)}
 sites(s,near){
  const t=s.time;for(const o of s.sites){
   if(o.shipment&&siteSector(o)==='kepler'){const r=o.shipment.remaining/o.shipment.duration;this.hauler(s,o.x*r,o.y*r,Math.atan2(-o.y,-o.x),.75)}
   if(near(o.x,o.y,150)){const building=o.construction>0,pr=building?1-o.construction/60:1;
    if(stationOnline(o)){this.batch('stationSpin').mesh(o.x,o.y,0,.78,quatZ(t*.06+o.id),NONE,[0,1,o.id*.1,.16]);this.batch('stationHub').mesh(o.x,o.y,0,.78,quatZ(o.id),NONE,[0,1,.4,.14])}
    else this.batch('outpost').mesh(o.x,o.y,0,.9,quatZ(o.id),NONE,[.5,building?mix(-.1,30,pr)/1:1.01,.4,.16]);
    this.light(o.x,o.y,52,8,[1,.2,.12],(t%1.4)<.2?1.8:.2);if(building&&Math.sin(t*19)>0)this.light(o.x+Math.sin(t*2)*40,o.y+Math.cos(t*3)*40,16,24,[.7,.85,1],1.4)}
   for(const m of o.local?.modules??[]){const a=m.id*2.399963,r=210+Math.floor((m.id-1)/6)*110,x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;if(!near(x,y,90))continue;const kind=m.kind==='refine'?'refinery':m.kind==='fabricate'?'fabricator':m.kind;if(m.remaining)this.batch('scaffold').mesh(x,y,-26,44,quatZ(a),NONE,PLAIN);if(this.renderer.meshes[kind])this.batch(kind).mesh(x,y,-26,44,quatZ(a),NONE,[m.job?.9:.08,m.remaining?.45:1,m.id*.2,.22])}
  }
 }
 pose(id,x,y,a,dt){return a}
 fleets(s,near,dt){
  for(const d of s.fleet){if(!near(d.x,d.y,40))continue;const parked=Math.hypot(d.x-s.p.x,d.y-s.p.y)<16&&d.state!=='MINING';if(parked)continue;const z=this.lift(s,d.x,d.y)+4,mv=d.state==='OUTBOUND'||d.state==='RETURN'?1:.15;
   this.batch('drone').mesh(d.x,d.y,z,.82,quatZ(d.a),NONE,[mv,1,0,.2]);for(const e of [-6,6])this.plume(d.x,d.y,z,d.a,-9,e,24*mv+3,2,[.35,.78,1],mv*.85);
   if(d.state==='MINING'&&d.target){const g=d.target,c=this.info(s,g).tint,hx=mix(g.x,d.x,g.rad*.8/Math.max(1,Math.hypot(g.x-d.x,g.y-d.y))),hy=mix(g.y,d.y,g.rad*.8/Math.max(1,Math.hypot(g.x-d.x,g.y-d.y)));this.beamLine([d.x+Math.cos(d.a)*11,d.y+Math.sin(d.a)*11,z],[hx,hy,12],3.6,[1,.62,.25],1.2);this.light(hx,hy,16,13+3*Math.sin(s.time*31),c,.9);if(Math.random()<dt*9)this.spark(hx,hy,16,1,c,{speed:55,size:2.4,up:40})}}
  for(const v of s.expeditions){const {q}=v;if(!near(q.x,q.y,110))continue;this.batch('mothership').mesh(q.x,q.y,16,.86,quatZ(q.a),NONE,[v.ship.state==='mining'?.55:.12,1,.2,.14]);if(v.ship.state==='mining')for(const e of [-9,9])this.plume(q.x,q.y,16,q.a,-57,e*.86,44,6,[.35,.72,1],.5);this.light(q.x,q.y,36,8,[.3,1,.85],(s.time%1.8)<.2?1.5:.3)}
  for(const v of s.capital){if(!near(v.x,v.y,120))continue;const heavy=v.ship.kind==='heavy',k=heavy?.86:.82,mv=v.ship.follow&&s.thrust?1:.1;this.batch(heavy?'heavy':'freighter').mesh(v.x,v.y,14,k,quatZ(v.a),NONE,[mv,1,.2,.12]);for(const e of heavy?[-20,0,20]:[-9.5,9.5])this.plume(v.x,v.y,14,v.a,(heavy?-99:-65)*k,e*k,20+mv*50,(heavy?6:4.6)*k,[.35,.72,1],.12+mv*.8)}
 }
 discoveries(s,near){
  for(const d of s.found){const rd=Math.hypot(d.x-s.p.x,d.y-s.p.y);if(!near(d.x,d.y,80))continue;const t=s.time,c=SITE_COLOR[d.kind],mesh=d.kind;this.batch(mesh).mesh(d.x,d.y,mesh==='crystal'?-8:14+Math.sin(t*.7)*3,mesh==='derelict'?1.25:mesh==='probe'?1.35:1.15,quatMul(quatZ(t*.05+d.x),quatAxis(1,.4,0,mesh==='crystal'?0:.35)),NONE,[.32+.2*Math.sin(t*2),1,0,.1]);
   this.light(d.x,d.y,20,70,c,.16+.1*Math.sin(t*2));if(rd<SCAN.reach*1.5)this.sprites.sprite(d.x,d.y,1,.035,0,0,SCAN.reach,2,c[0],c[1],c[2],.7);
   if(s.investigate?.id===d.id&&s.investigate.t>0){this.beamLine([s.p.x,s.p.y,this.z??12],[d.x,d.y,18],7,c,.8);const f=s.investigate.t/SCAN.hold;this.sprites.sprite(d.x,d.y,2,.06,0,0,SCAN.reach*(1-f*.75),2,c[0],c[1],c[2],1.2)}}
 }
 transit(s,ctx,dt){
  this.warp=Math.min(1,this.warp+dt*1.5);this.fade=Math.min(1,this.fade+dt*2);this.cam.init=false;this.throttle=mix(this.throttle,1,dt*3);this.trail=[];this.intro=0;
  const w=this.warp,camera=this.camera=makeCamera({x:Math.sin(this.time*.6)*8,y:-34,tilt:.92,dist:mix(170,330,w),w:s.W,h:s.H}),k=1.36*shipScale(s.p),a=-Math.PI/2+Math.sin(this.time*.8)*.03,z=Math.sin(this.time*1.3)*3,sx=Math.sin(this.time*17)*.5;
  this.batch('player').mesh(sx,0,z,k,quatZ(a,Math.sin(this.time*.9)*.1),NONE,[1.4,1,0,.25]);for(const e of [-10,10]){this.plume(sx,0,z,a,-22*k,e*k,150*k*(.9+Math.random()*.2),6*k,[.45,.7,1],1.5)}
  for(const [i] of s.fleet.slice(0,8).entries()){const side=i%2?1:-1,r=1+Math.floor(i/2),x=side*(38+r*20),y=22+r*20;this.batch('drone').mesh(x,y,Math.sin(this.time*1.7+i)*3,.8,quatZ(a),NONE,[1,1,0,.2]);this.plume(x,y,0,a,-9,0,50,3,[.45,.75,1],.9)}
  this.stepFx(dt);this.present(s,camera,dt,{focus:[0,0],shadowHalf:300,skyCam:[0,0],zoom:1,warp:true,ca:this.reduced?0:.03,fade:this.fade});
  ctx.setTransform(s.dpr,0,0,s.dpr,0,0);ctx.clearRect(0,0,s.W,s.H);this.text(ctx,s.W/2,s.H*.8,s.transit.name,{size:26});this.text(ctx,s.W/2,s.H*.8+26,'Arrival in '+Math.ceil(s.transit.remaining)+' s',{size:15,weight:500,color:'#c5edf5'});
  const bw=Math.min(320,s.W*.6),f=1-s.transit.remaining/s.transit.duration;ctx.fillStyle='#ffffff22';ctx.fillRect(s.W/2-bw/2,s.H*.8+42,bw,3);ctx.fillStyle='#7ff5df';ctx.fillRect(s.W/2-bw/2,s.H*.8+42,bw*clamp(f,0,1),3);
 }
 // --- 2D annotation -------------------------------------------------------------------------
 text(ctx,x,y,t,{size=12,weight=600,color='#dff3f7',align='center'}={}){ctx.font=weight+' '+size+'px '+FONT;ctx.textAlign=align;ctx.lineWidth=3;ctx.strokeStyle='#03070ccc';ctx.lineJoin='round';ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y)}
 label(ctx,cam,x,y,z,title,sub,color='#dff3f7'){const q=cam.project(x,y,z);if(!q||q.x<-80||q.x>cam.w+80||q.y<-40||q.y>cam.h+40)return;this.text(ctx,q.x,q.y-(sub?15:3),title,{color});if(sub)this.text(ctx,q.x,q.y,sub,{size:11,weight:500,color:'#9fbac6'})}
 waypoint(ctx,s,cam,x,y,z,title,color,always=false){
  const q=cam.project(x,y,z),mx=70,top=90,bot=150,inside=q&&q.x>mx&&q.x<s.W-mx&&q.y>top&&q.y<s.H-bot,d=Math.round(Math.hypot(x-s.p.x,y-s.p.y))+' m';
  if(inside){if(always)this.text(ctx,q.x,q.y,title+' · '+d,{size:11,color});return}
  const c=cam.project(cam.x,cam.y,0)??{x:s.W/2,y:s.H/2},a=Math.atan2((y-cam.y)*.88,x-cam.x),ca=Math.cos(a),sa=Math.sin(a),kx=ca>0?(s.W-mx-c.x)/ca:(mx-c.x)/ca,ky=sa>0?(s.H-bot-c.y)/sa:(top-c.y)/sa,k=Math.min(Math.abs(kx),Math.abs(ky)),X=c.x+ca*k,Y=c.y+sa*k;
  ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(1,-7);ctx.lineTo(4,0);ctx.lineTo(1,7);ctx.fill();ctx.restore();this.text(ctx,X-ca*6,Y+(sa>.5?-14:22),title+' · '+d,{size:11,color});
 }
 overlay(ctx,s,cam){
  const p=s.p,roomy=this.cam.zoom>.62;
  if(s.sector==='kepler'){this.label(ctx,cam,0,-128,0,'Station Kepler',null,'#b9f7ea');if(roomy)for(const f of s.industry.facilities??[]){const q=facilityPosition(f.id),name=(f.kind==='refine'?'Refinery ':'Fabricator ')+f.id,c=f.construction;this.label(ctx,cam,q.x,q.y+52,0,name,c?(c.phase==='build'?'Building · '+Math.ceil(c.remaining)+' s':c.phase==='outbound'?'Crew en route':'Finishing'):f.job?'Running · '+Math.ceil(f.job.remaining)+' s':f.shipment?'Shipping · '+Math.ceil(f.shipment.remaining)+' s':'Standby',c?'#ffc98a':f.job?'#ffe0b8':'#c4d6df')}}
  else this.label(ctx,cam,0,-70,0,s.sectorName,'Arrival beacon','#b9f7ea');
  for(const o of s.sites){this.label(ctx,cam,o.x,o.y-118,0,(stationOnline(o)?'Station ':'Outpost ')+o.id,o.construction?'Building · '+Math.ceil(o.construction)+' s':o.station?.remaining>0?'Upgrading · '+Math.ceil(o.station.remaining)+' s':o.refine?'Refining':'Online',o.construction?'#ffc98a':'#b9f7ea');if(roomy)for(const m of o.local?.modules??[]){const a=m.id*2.399963,r=210+Math.floor((m.id-1)/6)*110;this.label(ctx,cam,o.x+Math.cos(a)*r,o.y+Math.sin(a)*r+50,0,m.kind[0].toUpperCase()+m.kind.slice(1)+' '+m.id,m.remaining?'Building':m.job?'Working':'Online')}}
  if(roomy){for(const v of s.expeditions)this.label(ctx,cam,v.q.x,v.q.y+76,0,'Mothership '+v.ship.id,(v.ship.state==='idle'?'Berthed':'Mining')+' · '+v.ship.cargo+' / '+expeditionCapacity(v.ship));for(const v of s.capital)this.label(ctx,cam,v.x,v.y+(v.ship.kind==='heavy'?96:74),0,'Cruiser '+v.ship.id,v.ship.cargo+' / '+CLASSES[v.ship.kind].capacity)}
  for(const d of s.found)if(s.revealed.has(d.id))this.waypoint(ctx,s,cam,d.x,d.y,50,'Unknown signal','#8ff5e0',true);
  // Mining reticle: the ring is the resonance timing meter.
  const a=s.near;if(a&&!s.docked){const q=cam.project(a.x,a.y,0),m=this.info(s,a);if(q){const r=(a.rad+20)*q.k,hot=s.beam===a,R=s.resonance;ctx.lineWidth=1.5;ctx.strokeStyle=COLORS[m.material]+(hot?'55':'99');ctx.setLineDash(hot?[]:[3,8]);ctx.beginPath();ctx.arc(q.x,q.y,r,0,TAU);ctx.stroke();ctx.setLineDash([]);
    if(hot&&R){const at=f=>-Math.PI/2+f*TAU;ctx.lineCap='butt';ctx.lineWidth=7;ctx.strokeStyle='#ffffff66';ctx.beginPath();ctx.arc(q.x,q.y,r+7,at(WINDOW.from),at(WINDOW.to));ctx.stroke();ctx.strokeStyle='#7dffe3';ctx.beginPath();ctx.arc(q.x,q.y,r+7,at(WINDOW.perfectFrom),at(WINDOW.perfectTo));ctx.stroke();const inWin=R.phase>=WINDOW.from&&R.phase<=WINDOW.to;ctx.lineWidth=4;ctx.strokeStyle=R.lock>0?'#ff6b52':inWin?'#ffffff':COLORS[m.material];ctx.beginPath();ctx.arc(q.x,q.y,r+7,at(0),at(R.phase));ctx.stroke();const e=at(R.phase);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q.x+Math.cos(e)*(r+7),q.y+Math.sin(e)*(r+7),inWin?6:4,0,TAU);ctx.fill();if(inWin&&s.hints)this.text(ctx,q.x,q.y+r+34,'F',{size:20,weight:700,color:'#7dffe3'});if(R.combo>1)this.text(ctx,q.x+r+30,q.y+6,'×'+R.combo,{size:22,weight:700,color:'#ffe08a'})}
    this.text(ctx,q.x,q.y-r-20,m.material[0].toUpperCase()+m.material.slice(1)+'  '+a.ore,{size:13,color:COLORS[m.material]})}}
  for(const f of s.floaters){const q=cam.project(f.x,f.y,30);if(q){ctx.globalAlpha=clamp(f.life*1.6,0,1);this.text(ctx,q.x,q.y-50-(1.3-f.life)*46,f.text,{size:f.big?22:16,weight:700,color:f.color});ctx.globalAlpha=1}}
  if(!s.docked){if(s.station)this.waypoint(ctx,s,cam,s.station.x,s.station.y,0,s.station.name,'#9fe8dc');if(s.resource)this.waypoint(ctx,s,cam,s.resource.x,s.resource.y,s.resource.rad+30,s.resource.name,s.resource.color,true)}
 }
 // --- colony --------------------------------------------------------------------------------
 colony(s,ctx,blocks,o){
  const dt=this.tick(s.dt);this.begin();this.intro=0;const want=(o.camera.turn??0)*Math.PI/2;let d=want-this.colonyYaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.colonyYaw+=d*(1-Math.exp(-dt*7));this.fade=Math.min(1,this.fade+dt*2);
  const minX=Math.min(-5,...blocks.map(b=>b.x-1)),maxX=Math.max(5,...blocks.map(b=>b.x+1)),minY=Math.min(-4.5,...blocks.map(b=>b.y-1)),maxY=Math.max(4,...blocks.map(b=>b.y+1)),U=CELL,cx=(minX+maxX)/2,cy=(minY+maxY)/2,span=Math.max(maxX-minX,(maxY-minY)*1.25,((maxX-minX)*1.15)/(s.W/s.H));
  const drift=this.reduced?0:Math.sin(this.time*.08)*.05,yaw=this.colonyYaw+.5+drift,dist=span*U*1.4/o.zoom,ppu=s.H/(2*dist*Math.tan(17*Math.PI/180)),px=(o.camera.panX??0)/ppu,py=(o.camera.panY??0)/ppu*1.7,cam=this.camera=makeCamera({x:cx*U-Math.cos(yaw)*px-Math.sin(yaw)*py,y:cy*U+Math.sin(yaw)*px-Math.cos(yaw)*py,z:30,yaw,tilt:.98,dist,w:s.W,h:s.H});
  for(let x=Math.floor(minX);x<=Math.ceil(maxX);x++)for(let y=Math.floor(minY);y<=Math.ceil(maxY);y++)this.batch('tile').mesh(x*U,y*U,0,U,quatZ(Math.floor(fr(x*7+y*13)*4)*Math.PI/2),NONE,[0,1,fr(x+y*9),.04]);
  const box=(x,y,z,sx,sy,sz,c,g=.12)=>this.batch('cube').mesh(x*U,y*U,z*U,[sx*U,sy*U,sz*U],quatZ(0),c,[0,1,.3,g]);
  for(const b of blocks){if(b.kind==='hub')continue;if(Math.abs(b.x)>.1)this.batch('corridor').mesh(b.x/2*U,0,0,[Math.abs(b.x)*U,U,U],quatZ(0),NONE,PLAIN);if(Math.abs(b.y)>.1)this.batch('corridor').mesh(b.x*U,b.y/2*U,0,[Math.abs(b.y)*U,U,U],quatZ(Math.PI/2),NONE,PLAIN)}
  for(const sd of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=(sd<0?minX-1.4-i*.92:maxX+1.4+i*.92),y=cy-1.1+j*2.2;this.batch('solar').mesh(x*U,y*U,-30,U*.8,quatZ(0),NONE,PLAIN)}
  for(const sd of [-1,1]){box(sd<0?minX-2.2:maxX+2.2,cy,-.2,3.4,.14,.14,[.3,.32,.36,.8]);for(let i=0;i<4;i++)this.light((sd<0?minX-.5:maxX+.5)*U,(minY+(maxY-minY)*i/3)*U,8,13,i%2?[1,.5,.2]:[.3,1,.85],((this.time*.6+i*.25)%1)<.2?1.4:.35)}
  const hits=[];
  for(const b of blocks){const building=b.progress<1,sel=b.id===o.selected,x=b.x*U,y=b.y*U,mesh=this.renderer.meshes[b.kind]?b.kind:'hub';
   if(building)this.batch('scaffold').mesh(x,y,0,U,quatZ(0),NONE,PLAIN);this.batch(mesh).mesh(x,y,0,U,quatZ(0),sel?[.25,1,.85,-.5]:NONE,[b.active?.42+.12*Math.sin(this.time*3+b.x):.06,building?Math.max(.05,b.progress):1,fr(b.x*3+b.y),.2]);
   if(sel)this.sprites.sprite(x,y,14,.06,0,0,U*.98,2,.3,1,.85,1.1);
   if(b.active&&!building&&b.kind==='refinery')for(let i=0;i<3;i++){const u=(this.time*.4+i/3)%1;this.light(x+(i-1)*36,y-8,112+u*60,9+u*26,[1,.55,.22],(1-u)*.5)}
   if(b.active&&!building&&b.kind==='shipyard'&&Math.sin(this.time*21)>0)this.light(x+Math.sin(this.time*1.7)*18,y+Math.cos(this.time)*34,46,22,[.7,.86,1],1.5);
   if(building&&Math.sin(this.time*17+b.x)>.2)this.light(x+Math.sin(this.time*2.1+b.y)*50,y+Math.cos(this.time*1.7)*50,b.progress*110+10,24,[.75,.88,1],1.3);
   if(building&&o.workers>0)for(let i=0;i<Math.min(o.droids,16);i++){const a=this.time*.5+i*2.4;this.batch('droid').mesh(x+Math.cos(a)*86,y+Math.sin(a)*86,0,U,quatZ(a+Math.PI/2),NONE,PLAIN)}
   const lo=cam.project(x,y,0),hi=cam.project(x,y,125);if(lo&&hi){const w=lo.k*U*.78;hits.push({id:b.id,x:lo.x-w,y:hi.y,w:w*2,h:lo.y-hi.y+w*.7,depth:lo.k})}
  }
  // Residents stroll the corridors of an inhabited station.
  for(let i=0;i<Math.min(o.residents??0,40);i++){const b=blocks[1+i%Math.max(1,blocks.length-1)]??blocks[0],t=((this.time*.05*(1+fr(i))+fr(i*3))%2),u=t>1?2-t:t,x=b.x*Math.min(1,u*2),y=b.y*Math.max(0,u*2-1);this.light(x*U+fr(i*5)*8-4,y*U+fr(i*7)*8-4,18,3.6,[1,.85,.6],1.3)}
  for(const [i,q] of o.traffic.entries()){const f=q.fraction,x=(maxX+.8+(1-f)*9)*U,y=(cy+i*1.1-1)*U,z=60+(1-f)*160;this.batch('freighter').mesh(x,y,z,1.1,quatZ(Math.PI),NONE,[.8,1,0,.2]);for(const e of [-9,9])this.plume(x,y,z,Math.PI,-70,e,80*(1-f)+16,6,[.35,.72,1],.9)}
  this.stepFx(dt);this.present({...s,sector:o.region},cam,dt,{focus:[cx*U,cy*U],shadowHalf:span*U*.95,shadowDepth:3000,skyCam:[-yaw*9000+6000,-2200],zoom:1.2,cell:true,ca:0});
  ctx.setTransform(s.dpr,0,0,s.dpr,0,0);ctx.clearRect(0,0,s.W,s.H);
  for(const b of blocks){const building=b.progress<1,q=cam.project(b.x*U,b.y*U,building?150:b.kind==='hub'?215:150);if(!q)continue;if(building)this.text(ctx,q.x,q.y,b.name.trim()+' · '+Math.floor(b.progress*100)+'%',{color:'#ffc98a'});else if(b.id===o.selected||o.zoom>1.15||s.W>900)this.text(ctx,q.x,q.y,b.name.trim(),{size:b.id===o.selected?14:11,color:b.id===o.selected?'#fff':b.active?'#b9f7ea':'#a5bcc7'})}
  return hits.sort((a,b)=>a.depth-b.depth);
 }
}
