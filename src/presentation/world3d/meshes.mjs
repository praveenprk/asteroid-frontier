// Procedural geometry. Every ship, station and rock is original and generated in code; no asset files.
// Vertex: position 3, normal 3, colour 3, material 1.
export const STRIDE=10;
export const MAT=Object.freeze({hull:0,glow:1,glass:2,solar:3,engine:4,foil:5,window:6,dark:7});
const TAU=Math.PI*2;
const C={white:[.62,.66,.68],steel:[.36,.41,.45],mid:[.2,.245,.285],dark:[.085,.105,.13],gold:[.62,.42,.17],orange:[.8,.29,.07],glass:[.05,.16,.22],solar:[.03,.07,.2],teal:[.25,1,.82],amber:[1,.58,.2],blue:[.3,.75,1],green:[.12,.42,.2],red:[1,.16,.1]};
export {C as COLORS};
class Geo{
 constructor(){this.v=[];this.stack=[[1,0,0,0,1,0,0,0,1,0,0,0]]}
 get m(){return this.stack[this.stack.length-1]}
 // Nested local frame: translate, rotate (x,y,z order applied z*y*x), uniform scale.
 at({x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1},fn){
  const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
  const l=[cz*cy,sz*cy,-sy,cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx,cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx].map(v=>v*s);
  const m=this.m,o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=m[r]*l[c*3]+m[3+r]*l[c*3+1]+m[6+r]*l[c*3+2];
  for(let r=0;r<3;r++)o[9+r]=m[r]*x+m[3+r]*y+m[6+r]*z+m[9+r];
  this.stack.push(o);fn(this);this.stack.pop();return this;
 }
 ring(n,fn){for(let i=0;i<n;i++)this.at({rz:i*TAU/n},g=>fn(g,i));return this}
 P(p){const m=this.m;return [m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11]]}
 N(p){const m=this.m,o=[m[0]*p[0]+m[3]*p[1]+m[6]*p[2],m[1]*p[0]+m[4]*p[1]+m[7]*p[2],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]],l=Math.hypot(...o)||1;return o.map(v=>v/l)}
 tri(a,b,c,col,k,na,nb,nc){
  const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...n);if(l<1e-12)return;n=n.map(v=>v/l);
  // Winding always agrees with the supplied normals, so culling is safe under any transform.
  if(na&&n[0]*na[0]+n[1]*na[1]+n[2]*na[2]<0){[b,c]=[c,b];[nb,nc]=[nc,nb]}
  for(const [p,q] of [[a,na??n],[b,nb??n],[c,nc??n]])this.v.push(...this.P(p),...this.N(q),col[0],col[1],col[2],k);
 }
 quad(a,b,c,d,col,k,n){this.tri(a,b,c,col,k,n,n,n);this.tri(a,c,d,col,k,n,n,n)}
 // Convex polygon extruded along z with chamfered edges.
 slab(poly,z0,z1,bevel,col,k=0,topCol=col,topK=k){
  const n=poly.length,cx=poly.reduce((s,p)=>s+p[0],0)/n,cy=poly.reduce((s,p)=>s+p[1],0)/n;
  const inset=poly.map(([x,y])=>{const d=Math.hypot(x-cx,y-cy)||1,f=Math.max(0,1-bevel*1.3/d);return [cx+(x-cx)*f,cy+(y-cy)*f]}),h=Math.min(bevel,(z1-z0)*.45);
  const layers=[[inset,z0],[poly,z0+h],[poly,z1-h],[inset,z1]];
  for(let l=0;l<3;l++)for(let i=0;i<n;i++){const j=(i+1)%n,[A,za]=layers[l],[B,zb]=layers[l+1];
   const a=[...A[i],za],b=[...A[j],za],c=[...B[j],zb],d=[...B[i],zb],mx=(A[i][0]+A[j][0])/2-cx,my=(A[i][1]+A[j][1])/2-cy;
   const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let nn=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
   if(nn[0]*mx+nn[1]*my+nn[2]*(l-1)*10<0)nn=nn.map(v=>-v);const q=Math.hypot(...nn)||1;this.quad(a,b,c,d,col,k,nn.map(v=>v/q));}
  for(let i=1;i<n-1;i++){this.tri([...inset[0],z1],[...inset[i],z1],[...inset[i+1],z1],topCol,topK,[0,0,1],[0,0,1],[0,0,1]);this.tri([...inset[0],z0],[...inset[i],z0],[...inset[i+1],z0],col,k,[0,0,-1],[0,0,-1],[0,0,-1])}
  return this;
 }
 box(x,y,z,sx,sy,sz,col,k=0,bevel=Math.min(sx,sy,sz)*.12){return this.slab([[x-sx/2,y-sy/2],[x+sx/2,y-sy/2],[x+sx/2,y+sy/2],[x-sx/2,y+sy/2]],z,z+sz,bevel,col,k)}
 // Surface of revolution about z. profile: [radius,z] bottom to top.
 lathe(x,y,z,profile,seg,col,k=0,smooth=true){
  for(let i=0;i<profile.length-1;i++){const [r0,z0]=profile[i],[r1,z1]=profile[i+1],dz=z1-z0,dr=r1-r0,l=Math.hypot(dz,dr)||1;
   for(let j=0;j<seg;j++){const a=j*TAU/seg,b=(j+1)*TAU/seg,m=(a+b)/2,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const nr=dz/l,nz=-dr/l,n=t=>[Math.cos(t)*nr,Math.sin(t)*nr,nz];
    const A=[x+ca*r0,y+sa*r0,z+z0],B=[x+cb*r0,y+sb*r0,z+z0],D=[x+cb*r1,y+sb*r1,z+z1],E=[x+ca*r1,y+sa*r1,z+z1],na=smooth?n(a):n(m),nb=smooth?n(b):n(m);
    this.tri(A,B,D,col,k,na,nb,nb);this.tri(A,D,E,col,k,na,nb,na)}}
  return this;
 }
 cyl(x,y,z,r,h,col,k=0,seg=20,r2=r){const b=Math.min(r,h)*.12;return this.lathe(x,y,z,[[0,0],[Math.max(.001,r-b),0],[r,b],[r2,h-b],[Math.max(.001,r2-b),h],[0,h]],seg,col,k)}
 dome(x,y,z,r,h,col,k=0,seg=20,rows=6){return this.lathe(x,y,z,Array.from({length:rows+1},(_,i)=>[r*Math.cos(i/rows*Math.PI/2),h*Math.sin(i/rows*Math.PI/2)]),seg,col,k)}
 ball(x,y,z,r,col,k=0,seg=16){return this.lathe(x,y,z,Array.from({length:9},(_,i)=>[r*Math.sin(i/8*Math.PI),-r*Math.cos(i/8*Math.PI)]),seg,col,k)}
 torus(R,r,z,seg,sides,col,k=0,flat=1){
  for(let i=0;i<seg;i++)for(let j=0;j<sides;j++){const p=(a,b)=>[Math.cos(a)*(R+r*Math.cos(b)),Math.sin(a)*(R+r*Math.cos(b)),z+r*flat*Math.sin(b)],n=(a,b)=>[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)/flat];
   const a=i*TAU/seg,b=(i+1)*TAU/seg,c=j*TAU/sides,d=(j+1)*TAU/sides;
   this.tri(p(a,c),p(b,c),p(b,d),col,k,n(a,c),n(b,c),n(b,d));this.tri(p(a,c),p(b,d),p(a,d),col,k,n(a,c),n(b,d),n(a,d))}
  return this;
 }
 // Cylinder along local +x.
 tube(x,y,z,r,len,col,k=0,seg=14,r2=r){return this.at({x,y,z,ry:Math.PI/2},g=>g.cyl(0,0,0,r,len,col,k,seg,r2))}
 done(){return new Float32Array(this.v)}
}
const mirror=(fn)=>{fn(1);fn(-1)};
function playerShip(){const g=new Geo();
 g.slab([[27,0],[21,-3.4],[4,-6.6],[-14,-6],[-17,-3],[-17,3],[-14,6],[4,6.6],[21,3.4]],-3.2,3,1.6,C.white);
 g.slab([[14,0],[9,-2.8],[-2,-3.4],[-6,-2],[-6,2],[-2,3.4],[9,2.8]],2.4,5.8,1.5,C.glass,MAT.glass);
 g.box(-10,0,2.4,9,6,2.4,C.mid);g.box(-10,0,4.4,6,1.2,1,C.orange);
 mirror(s=>{
  g.slab([[3,s*5],[-4,s*17],[-13,s*19.5],[-15,s*17],[-12,s*5]],-1.2,.8,.6,C.steel);
  g.slab([[-3,s*12.2],[-6.5,s*16.2],[-13,s*17.6],[-13,s*15.4]],.7,1.5,.3,C.orange);
  g.tube(-19,s*10,-.4,3.5,17,C.white,0,16,2.6);g.tube(-21.4,s*10,-.4,2.4,3.4,C.dark,MAT.dark,16,3.1);
  g.tube(-21.9,s*10,-.4,2,1.2,C.blue,MAT.engine,14);g.tube(-6,s*10,-.4,3.75,2.2,C.orange,0,16,3.6);
  g.box(10,s*5.4,-2.4,9,1.6,2,C.dark,MAT.dark);g.tube(13,s*5.4,-1.5,.5,6,C.steel);
  g.box(-2,s*18.2,-.6,5,.7,1,s>0?[.2,1,.45]:C.red,MAT.glow);g.box(-13,s*3,3,2,1.4,3.6,C.steel);
 });
 g.tube(20,0,-3.4,1.5,8,C.dark,MAT.dark,12,1);g.tube(27.4,0,-3.4,.85,1.4,C.teal,MAT.glow,10);
 g.box(-4,0,-6,13,8,3,C.mid);for(let i=-1;i<2;i++)g.box(-4+i*4.2,0,-6.4,3,8.6,3.6,C.gold,MAT.foil);
 return g.done()}
function droneMesh(){const g=new Geo();
 g.slab([[11,0],[6,-5],[-6,-6],[-9,-3],[-9,3],[-6,6],[6,5]],-2.5,2.5,1.2,C.amber.map(v=>v*.62));
 g.dome(3,0,2.2,3.4,2.6,C.glass,MAT.glass,14,4);g.box(-5,0,2.2,5,5,1.6,C.dark,MAT.dark);
 mirror(s=>{g.tube(-10,s*7.4,0,2.3,8,C.steel,0,12);g.tube(-11,s*7.4,0,1.7,1.4,C.blue,MAT.engine,10);g.box(-3,s*6,-.6,4,3,1.2,C.mid);g.tube(6,s*3.4,-2,.6,8,C.dark,MAT.dark,8);g.box(14,s*3.4,-2.4,1.4,1,.9,C.amber,MAT.glow)});
 return g.done()}
function haulerMesh(){const g=new Geo();
 g.box(18,0,-5,11,13,10,C.white);g.slab([[25,-4],[25,4],[22,6],[22,-6]],-1,3.4,.6,C.glass,MAT.glass);
 g.box(-3,0,-1.4,34,3,2.8,C.dark,MAT.dark);
 for(let i=0;i<3;i++)mirror(s=>g.box(7-i*9.6,s*6,-4,8.6,8,8,[C.orange,C.steel,C.gold][i]));
 g.box(-22,0,-5,7,14,10,C.mid);mirror(s=>{g.tube(-29,s*4,0,2.6,5,C.steel,0,12);g.tube(-29.8,s*4,0,2,1.2,C.blue,MAT.engine,12)});
 return g.done()}
function cruiserMesh(){const g=new Geo();
 g.slab([[62,0],[48,-9],[30,-12],[30,12],[48,9]],-7,8,3,C.white);g.box(44,0,8,14,10,6,C.steel);g.box(49,0,11,6,9.4,1.8,C.teal,MAT.window);
 g.box(-6,0,-3,74,7,6,C.dark,MAT.dark);
 for(let i=0;i<4;i++)mirror(s=>{g.box(20-i*17,s*12.5,-8,15.4,15,16,i%2?C.steel:C.mid);g.box(20-i*17,s*12.5,8,11,3,.9,i%2?C.orange:C.gold)});
 g.box(-48,0,-9,15,32,18,C.steel);g.box(-46,0,9,9,16,4,C.white);
 mirror(s=>{g.tube(-63,s*9.5,0,6,10,C.mid,0,18,5);g.tube(-64.4,s*9.5,0,5,1.8,C.blue,MAT.engine,18);g.box(20,s*20.4,-1,50,.7,1.2,C.teal,MAT.glow)});
 g.tube(-50,0,14,.5,14,C.steel);return g.done()}
function heavyMesh(){const g=new Geo();
 g.slab([[92,0],[74,-16],[42,-20],[42,20],[74,16]],-10,12,4,C.white);g.box(62,0,12,22,18,9,C.steel);g.box(70,0,17,8,17,2.2,C.teal,MAT.window);
 g.box(-8,0,-5,112,14,12,C.dark,MAT.dark);
 for(let i=0;i<5;i++)mirror(s=>{g.box(28-i*20,s*21,-13,18,27,26,i%2?C.mid:C.steel);g.box(28-i*20,s*21,13,12,4,1.2,i%2?C.gold:C.orange);g.box(28-i*20,s*35,-3,12,1,1.6,C.teal,MAT.glow)});
 g.box(-74,0,-15,24,58,30,C.steel);g.box(-70,0,15,14,30,6,C.white);
 for(const y of [-20,0,20]){g.tube(-97,y,0,8.4,14,C.mid,0,20,7);g.tube(-98.6,y,0,7,2,C.blue,MAT.engine,20)}
 return g.done()}
function mothershipMesh(){const g=new Geo();
 g.slab([[78,0],[60,-13],[-34,-19],[-52,-12],[-52,12],[-34,19],[60,13]],-9,9,4,C.white);
 g.slab([[52,0],[38,-8],[-10,-11],[-18,-6],[-18,6],[-10,11],[38,8]],9,15,3,C.steel);g.box(22,0,14.4,17,9,7,C.white);g.box(29,0,17.6,4,8.4,2.4,C.teal,MAT.window);
 mirror(s=>{g.slab([[26,s*15],[14,s*44],[-26,s*52],[-34,s*44],[-26,s*15]],-3,3,1.4,C.mid);g.slab([[12,s*24],[6,s*38],[-16,s*43],[-18,s*30]],2.6,5,1,C.dark,MAT.dark);
  for(let i=0;i<3;i++)g.box(4-i*9,s*(31+i*2.6),4.6,4,9,.8,C.amber,MAT.window);
  g.box(-8,s*48,-4,40,7,8,C.steel);g.box(13,s*48,-2,4,5,4,C.orange);g.tube(-34,s*48,0,3.6,7,C.mid,0,14);g.tube(-35.2,s*48,0,3,1.6,C.blue,MAT.engine,14);
  g.tube(-65,s*9,0,7.4,14,C.steel,0,20,6.4);g.tube(-66.6,s*9,0,6.2,2,C.blue,MAT.engine,20);g.box(40,s*13.6,2,24,1,1.4,C.teal,MAT.glow)});
 g.tube(66,0,-11,3,18,C.dark,MAT.dark,14,2);g.tube(83.6,0,-11,1.8,1.6,C.amber,MAT.glow,12);
 return g.done()}
function stationSpin(){const g=new Geo();
 g.torus(92,9,0,72,14,C.white,0,.9);g.torus(92,9.35,0,72,4,C.mid,0,.35);g.torus(74,2.4,0,60,8,C.steel);
 g.ring(24,(q)=>q.box(101,0,-1.6,1.4,7,3.2,[1,.82,.5],MAT.window));
 g.ring(48,(q,i)=>q.box(92,0,8,4.6,2.6,.9,i%3?C.mid:[.7,.9,1],i%3?0:MAT.glow));
 g.ring(8,(q,i)=>{q.box(94,0,-12,26,27,24,i%2?C.steel:C.white);q.box(94,0,12,17,17,4,C.dark,MAT.dark);q.box(94,0,15.6,11,3,.9,i%2?C.amber:C.teal,MAT.glow);q.box(107,0,-6,1.4,15,11,[1,.85,.55],MAT.window);
  q.box(54,0,-3.4,52,7,6.8,C.mid);q.box(54,0,3.2,46,2,1,C.steel);for(let k=0;k<4;k++)q.box(36+k*11,0,-4,2,9.6,8,C.steel)});
 return g.done()}
function stationHub(){const g=new Geo();
 g.lathe(0,0,-46,[[0,0],[7,0],[9,14],[22,20],[27,34],[27,54],[21,62],[21,72],[14,78],[0,78]],36,C.white);
 g.lathe(0,0,0,[[27.6,-6],[27.6,2]],36,C.orange);g.lathe(0,0,0,[[27.4,-1],[27.4,0]],36,C.teal,MAT.glow);
 g.dome(0,0,32,13,11,C.glass,MAT.glass,28,7);g.torus(16,1.2,31,40,6,C.teal,MAT.glow);
 g.ring(4,(q,i)=>{q.box(0,25,14,7,5,12,C.steel);q.box(0,28,17,4,.8,6,[1,.85,.55],MAT.window)});
 g.at({x:0,y:0,z:42},q=>{q.cyl(0,0,0,1.1,30,C.steel,0,8);q.cyl(5,0,0,.6,18,C.steel,0,6);q.ball(0,0,31,1.7,C.red,MAT.glow,8)});
 // Stationary photovoltaic wings beneath the spinning ring.
 g.ring(2,q=>{q.box(130,0,-40,206,4,4,C.steel);for(let i=0;i<5;i++)mirror(s=>{q.box(142+i*22,s*20,-38.6,20,32,1.1,C.solar,MAT.solar,.1);q.box(142+i*22,s*2.6,-39.4,18,1.2,2,C.gold,MAT.foil)})});
 return g.done()}
function outpostMesh(){const g=new Geo();
 g.cyl(0,0,-8,30,16,C.steel,0,8);g.cyl(0,0,8,20,9,C.white,0,8,17);g.dome(0,0,17,12,8,C.glass,MAT.glass,20,5);g.torus(31,1.2,0,8,5,C.amber,MAT.glow);
 g.ring(4,(q,i)=>{q.box(42,0,-4,28,7,8,C.mid);q.box(62,0,-10,18,22,20,i%2?C.white:C.steel);q.box(62,0,10,10,12,2,C.dark,MAT.dark);q.box(71.5,0,-4,1,14,8,[1,.8,.5],MAT.window)});
 g.at({rz:Math.PI/4},q=>q.ring(2,w=>{w.box(54,0,-14,56,2.4,2.4,C.steel);for(let i=0;i<2;i++)mirror(s=>w.box(56+i*20,s*12,-13,18,19,.9,C.solar,MAT.solar,.1))}));
 g.cyl(0,0,24,.8,20,C.steel,0,6);g.ball(0,0,45,1.5,C.red,MAT.glow,8);return g.done()}
// Buildings share one unit footprint (about 1.3 wide) for both flight and colony views.
const pad=g=>{g.box(0,0,0,1.36,1.36,.1,C.mid,0,.03);mirror(s=>{g.box(s*.6,0,.1,.03,1.1,.012,C.amber,MAT.glow,.002)});return g};
const BUILD={
 hub(g){g.lathe(0,0,.1,[[0,0],[.6,0],[.6,.16],[.5,.24],[.5,.7],[.58,.76],[.58,.92],[.4,1.02],[0,1.02]],32,C.white);g.lathe(0,0,.1,[[.505,.36],[.505,.44]],32,[1,.85,.55],MAT.window);g.lathe(0,0,.1,[[.505,.52],[.505,.6]],32,[1,.85,.55],MAT.window);g.lathe(0,0,.1,[[.585,.82],[.585,.86]],32,C.teal,MAT.glow);g.dome(0,0,1.12,.34,.26,C.glass,MAT.glass,24);g.cyl(0,0,1.36,.018,.6,C.steel,0,6);g.ball(0,0,1.97,.035,C.red,MAT.glow,8);g.ring(4,q=>q.box(.6,0,.1,.18,.24,.34,C.steel))},
 refinery(g){g.box(0,0,.1,1.16,1,.16,C.dark,MAT.dark);for(let i=-1;i<2;i++){g.lathe(i*.36,-.08,.24,[[0,0],[.16,0],[.16,.5],[.1,.6],[.1,.78],[.13,.8],[.13,.86],[0,.86]],20,i?C.steel:C.white);g.lathe(i*.36,-.08,.24,[[.165,.2],[.165,.25]],20,C.orange);g.cyl(i*.36,-.08,1.09,.085,.02,C.amber,MAT.engine,16)}g.at({x:-.5,y:.36,z:.36},q=>q.tube(0,0,0,.05,1,C.gold,MAT.foil,10));for(let i=-1;i<2;i++)g.cyl(i*.36,.36,.24,.035,.14,C.gold,MAT.foil,8);g.box(.0,.5,.12,.9,.03,.1,C.amber,MAT.glow,.004)},
 fabricator(g){g.box(0,0,.1,1.1,.94,.44,C.steel);g.box(0,.08,.53,.8,.62,.1,C.dark,MAT.dark);g.box(-.44,0,.54,.14,.86,.3,C.orange);g.box(.44,0,.54,.14,.86,.3,C.orange);g.box(0,-.34,.78,.92,.1,.1,C.gold,MAT.foil);g.box(0,.1,.62,.42,.34,.03,C.teal,MAT.engine,.01);g.box(0,.476,.24,.8,.02,.12,[1,.85,.55],MAT.window,.002);for(let i=-1;i<2;i++)g.cyl(i*.26,-.42,.5,.06,.36,C.mid,0,10)},
 shipyard(g){g.box(0,0,.1,1.2,1.2,.12,C.dark,MAT.dark);mirror(s=>{g.box(s*.5,-.4,.2,.12,.12,.95,C.gold,MAT.foil);g.box(s*.5,.4,.2,.12,.12,.95,C.gold,MAT.foil);g.box(s*.5,0,1.1,.12,1.05,.1,C.steel)});g.box(0,-.2,1.14,1.1,.1,.09,C.orange);g.box(0,.24,1.14,1.1,.07,.07,C.steel);g.box(0,-.02,.26,.3,.72,.16,C.white);g.slab([[-.15,.3],[.15,.3],[0,.52]],.26,.42,.03,C.white);g.box(0,-.2,.42,.18,.22,.09,C.glass,MAT.glass);mirror(s=>g.box(s*.3,0,.22,.04,1,.012,C.teal,MAT.glow,.002))},
 habitat(g){for(const [x,y,r,h] of [[-.27,-.16,.29,1.12],[.3,.14,.25,.84],[-.2,.4,.19,.5]]){g.cyl(x,y,.1,r,h,C.white,0,24);for(let z=.24;z<h-.08;z+=.17)g.lathe(x,y,z,[[r*1.012,0],[r*1.012,.07]],24,[1,.84,.52],MAT.window);g.dome(x,y,.1+h,r*.86,.14,C.glass,MAT.glass,20,5)}g.box(.05,-.02,.5,.4,.12,.1,C.steel)},
 support(g){g.box(0,0,.1,1.12,.86,.24,C.steel);for(let i=-1;i<2;i++){g.cyl(i*.35,-.06,.3,.15,.5,C.white,0,20);g.dome(i*.35,-.06,.8,.15,.12,C.white,0,20,5);g.lathe(i*.35,-.06,.5,[[.154,0],[.154,.06]],20,C.blue,MAT.glow)}g.at({x:-.45,y:.32,z:.42},q=>q.tube(0,0,0,.05,.9,C.blue.map(v=>v*.4),0,10))},
 workshop(g){g.box(0,0,.1,1.14,1,.46,C.gold.map(v=>v*.8));g.slab([[-.5,-.4],[.5,-.4],[.5,.4],[-.5,.4]],.55,.76,.12,C.mid);g.box(0,.505,.14,.5,.02,.34,C.amber,MAT.window,.002);g.cyl(.4,-.36,.5,.07,.5,C.steel,0,12);g.box(-.3,-.05,.75,.34,.22,.06,C.solar,MAT.solar,.01)},
 museum(g){g.box(0,0,.1,1.24,1.06,.14,C.white);g.box(0,0,.22,1.06,.86,.4,C.white);for(let i=0;i<6;i++)g.cyl(-.5+i*.2,.47,.24,.035,.4,C.white,0,10);g.box(0,.44,.62,1.14,.14,.08,C.gold,MAT.foil);g.dome(0,0,.62,.4,.4,C.glass,MAT.glass,28,7);g.torus(.41,.025,.63,32,6,C.gold,MAT.foil);g.box(0,.435,.3,.8,.01,.26,[1,.82,.5],MAT.window,.001)},
 solar(g){g.box(0,0,.1,.3,.3,.3,C.steel);g.at({z:.52,rx:-.35},q=>{for(let i=-1;i<2;i++)for(let j=0;j<2;j++)q.box(i*.42,(j-.5)*.54,0,.39,.5,.025,C.solar,MAT.solar,.004);q.box(0,0,-.05,1.24,.05,.05,C.gold,MAT.foil)})},
 commons(g){g.cyl(0,0,.1,.62,.2,C.white,0,32);g.cyl(0,0,.29,.5,.03,C.green,0,28);for(let i=0;i<9;i++){const a=i*2.4,r=.12+.035*i;g.ball(Math.cos(a)*r,Math.sin(a)*r,.38,.06,[.1,.5,.18],0,8)}g.dome(0,0,.3,.56,.5,C.glass,MAT.glass,28,7);g.torus(.57,.03,.31,36,6,C.teal,MAT.glow)},
 gateway(g){g.box(0,0,.1,1.26,1,.28,C.steel);g.box(0,-.04,.38,1.02,.66,.34,C.glass,MAT.glass);g.slab([[-.62,-.44],[.62,-.44],[.62,.36],[-.62,.36]],.7,.78,.03,C.white);g.box(0,.5,.16,1,.02,.14,[1,.85,.55],MAT.window,.002);g.cyl(.42,-.3,.7,.11,.6,C.white,0,16);g.lathe(.42,-.3,1.16,[[.113,0],[.113,.07]],16,C.teal,MAT.window)}
};
function tile(){const g=new Geo();g.box(0,0,-.16,.985,.985,.16,[.085,.11,.135],MAT.dark,.02);g.box(0,0,-.3,.6,.6,.16,C.dark,MAT.dark,.02);g.box(.3,.3,0,.2,.12,.02,C.steel,0,.005);g.box(-.36,-.1,0,.07,.4,.012,C.dark,MAT.dark,.003);return g.done()}
function scaffold(){const g=new Geo(),s=[.75,.5,.2];for(const x of [-.62,.62])for(const y of [-.62,.62])g.box(x,y,.1,.035,.035,1.25,s,MAT.foil,.004);for(const z of [.55,1.3]){mirror(k=>{g.box(k*.62,0,z,.03,1.24,.03,s,MAT.foil,.004);g.box(0,k*.62,z,1.24,.03,.03,s,MAT.foil,.004)})}return g.done()}
function derelict(){const g=new Geo();g.slab([[30,-4],[22,-11],[-18,-12],[-24,-3],[-12,2],[-20,10],[18,11],[28,5]],-6,6,2.5,C.steel);g.box(-2,0,5,18,11,5,C.dark,MAT.dark);g.at({x:-34,y:6,rz:.5,rx:.3},q=>{q.box(0,0,-5,14,16,10,C.mid);q.tube(-14,0,0,4.6,8,C.steel)});g.box(16,-2,6,7,6,2.4,C.glass,MAT.glass);g.box(4,11.4,-1,9,1,1.6,C.red,MAT.glow);g.at({x:8,y:20,rz:1,rx:.5},q=>q.box(0,0,0,15,8,.8,C.solar,MAT.solar,.1));return g.done()}
function probe(){const g=new Geo();g.cyl(0,0,-6,7,12,C.gold,MAT.foil,8);g.lathe(0,0,6,[[1,0],[5,2],[11,7],[11.6,7.6],[10.4,7.2],[4.4,3],[0,1.6]],28,C.white);g.cyl(0,0,7,.5,9,C.steel,0,6);g.ring(2,q=>{q.box(18,0,-.5,22,1,1,C.steel);q.box(23,0,0,17,12,.7,C.solar,MAT.solar,.1)});g.ball(0,0,17,1.2,C.teal,MAT.glow,8);return g.done()}
function monolith(){const g=new Geo();for(let i=0;i<9;i++){const a=i*2.4,r=i?7+i*1.5:0,h=i?10+((i*7)%5)*5:44;g.at({x:Math.cos(a)*r,y:Math.sin(a)*r,z:-6,rx:Math.sin(a)*.5*(i?1:0),ry:Math.cos(a)*.5*(i?1:0)},q=>q.lathe(0,0,0,[[0,-h*.4],[i?2.8:5.4,0],[i?2.4:4.6,h*.7],[0,h]],6,[.35,.9,1],MAT.engine,false))}return g.done()}
const cube=()=>new Geo().box(0,0,-.5,1,1,1,C.steel,0,.06).done();
const corridor=()=>{const g=new Geo();g.box(0,0,0,1,.16,.12,C.steel,0,.02);return g.done()};
const droid=()=>{const g=new Geo();g.box(0,0,.03,.15,.12,.09,C.gold,MAT.foil);g.box(.05,0,.12,.05,.08,.05,C.teal,MAT.glow,.004);g.box(-.02,0,.11,.02,.02,.14,C.steel,0,.003);return g.done()};

// Rocks: displaced icospheres, with colour.r holding relief for ambient occlusion.
function hash(n){const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)}
function vnoise(x,y,z,seed){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z),h=(i,j,k)=>hash((X+i)*1.13+(Y+j)*57.7+(Z+k)*113.9+seed*7.31),l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),v),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),v),w)}
export function icosphere(detail){
 const t=(1+Math.sqrt(5))/2,norm=p=>{const l=Math.hypot(...p);return p.map(v=>v/l)};
 const verts=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm);
 let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let d=0;d<detail;d++){const cache=new Map(),mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!cache.has(k)){verts.push(norm(verts[a].map((v,i)=>v+verts[b][i])));cache.set(k,verts.length-1)}return cache.get(k)};
  faces=faces.flatMap(([a,b,c])=>{const x=mid(a,b),y=mid(b,c),z=mid(c,a);return [[a,x,z],[b,y,x],[c,z,y],[x,y,z]]})}
 return {verts,faces};
}
export function rockMesh(seed,detail=4){
 const {verts,faces}=icosphere(detail),craters=Array.from({length:9},(_,i)=>{const z=hash(seed*3.7+i*1.9)*2-1,a=hash(seed*5.1+i*2.3)*TAU,r=Math.sqrt(1-z*z);return {d:[r*Math.cos(a),r*Math.sin(a),z],r:.17+hash(seed+i*4.4)*.3}});
 const sq=[1,.78+hash(seed*2.2)*.2,.72+hash(seed*9.1)*.22];
 const relief=[],pos=verts.map(v=>{const n=(vnoise(v[0]*1.5+5,v[1]*1.5+5,v[2]*1.5+5,seed)-.5)*.5+(vnoise(v[0]*3.4+9,v[1]*3.4+9,v[2]*3.4+9,seed+3)-.5)*.24+(vnoise(v[0]*8+9,v[1]*8+9,v[2]*8+9,seed+5)-.5)*.075;
  let c=0;for(const k of craters){const d=Math.acos(Math.max(-1,Math.min(1,v[0]*k.d[0]+v[1]*k.d[1]+v[2]*k.d[2])))/k.r;if(d<1.35)c+=k.r*(d<1?-.36*(1-d*d*d):0)+k.r*.13*Math.exp(-Math.pow((d-1)*5,2))}
  relief.push(Math.max(0,Math.min(1,.62+c*2.6+n*.55)));const r=.97+n+c;return v.map((q,i)=>q*r*sq[i])});
 const nrm=pos.map(()=>[0,0,0]);for(const [a,b,c] of faces){const A=pos[a],B=pos[b],D=pos[c],e=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],f=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(const i of [a,b,c])for(let k=0;k<3;k++)nrm[i][k]+=n[k]}
 const vertices=new Float32Array(pos.length*STRIDE);pos.forEach((p,i)=>{const l=Math.hypot(...nrm[i])||1;vertices.set([...p,nrm[i][0]/l,nrm[i][1]/l,nrm[i][2]/l,relief[i],0,0,0],i*STRIDE)});
 return {vertices,indices:new Uint16Array(faces.flat())};
}
export const ROCK_VARIANTS=6;
export function buildMeshes(){
 const out={player:playerShip(),drone:droneMesh(),hauler:haulerMesh(),freighter:cruiserMesh(),heavy:heavyMesh(),mothership:mothershipMesh(),stationSpin:stationSpin(),stationHub:stationHub(),outpost:outpostMesh(),tile:tile(),scaffold:scaffold(),derelict:derelict(),probe:probe(),crystal:monolith(),cube:cube(),corridor:corridor(),droid:droid()};
 for(const [k,fn] of Object.entries(BUILD)){const g=new Geo();if(k!=='solar')pad(g);else pad(g);fn(g);out[k]=g.done()}
 return out;
}
