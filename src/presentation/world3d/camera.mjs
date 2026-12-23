// Perspective camera for a y-down game plane with z towards the viewer. Pure maths; no browser APIs.
export const FOV=34*Math.PI/180;
export function makeCamera({x=0,y=0,z=0,yaw=0,tilt=.5,dist=1500,w=1,h=1,near,far,shiftY=0}={}){
 const st=Math.sin(tilt),ct=Math.cos(tilt),sy=Math.sin(yaw),cy=Math.cos(yaw);
 const eye=[x+dist*st*sy,y+dist*st*cy,z+dist*ct];
 const right=[cy,-sy,0],up=[-ct*sy,-ct*cy,st],back=[st*sy,st*cy,ct];
 const n=near??Math.max(.05,dist*.08),f=far??dist*9,t=1/Math.tan(FOV/2),aspect=w/h;
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const view=[right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1];
 const proj=[t/aspect,0,0,0,0,t,0,0,0,shiftY,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
 const vp=multiply(proj,view);
 return {x,y,z,yaw,tilt,dist,w,h,eye,right,up,back,vp,scale:t,
  // World point to CSS pixels. null when behind the camera.
  project(px,py,pz=0){const cw=vp[3]*px+vp[7]*py+vp[11]*pz+vp[15];if(cw<=n*.5)return null;return {x:((vp[0]*px+vp[4]*py+vp[8]*pz+vp[12])/cw*.5+.5)*w,y:(.5-(vp[1]*px+vp[5]*py+vp[9]*pz+vp[13])/cw*.5)*h,k:t/cw*h*.5}},
  // CSS pixels to the z=plane point under the cursor.
  unproject(sx,sy2,plane=0){
   const nx=(sx/w*2-1)*aspect/t,ny=(1-sy2/h*2+shiftY)/t,d=[0,1,2].map(i=>right[i]*nx+up[i]*ny-back[i]);
   if(Math.abs(d[2])<1e-6)return null;const k=(plane-eye[2])/d[2];return k>0?{x:eye[0]+d[0]*k,y:eye[1]+d[1]*k}:null;
  }};
}
export function multiply(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
export function sunMatrix(sun,x,y,half,depth=2200){
 const l=Math.hypot(...sun),b=sun.map(v=>v/l),rl=Math.hypot(b[1],b[0])||1,r=[-b[1]/rl,b[0]/rl,0],u=[b[1]*r[2]-b[2]*r[1],b[2]*r[0]-b[0]*r[2],b[0]*r[1]-b[1]*r[0]];
 const texel=half*2/2048,snap=v=>Math.round(v/texel)*texel,c=[x,y,0],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
 return [r[0]/half,u[0]/half,-b[0]/depth,0,r[1]/half,u[1]/half,-b[1]/depth,0,r[2]/half,u[2]/half,-b[2]/depth,0,-snap(dot(r,c))/half,-snap(dot(u,c))/half,dot(b,c)/depth,1];
}
export const quatZ=(a,roll=0,pitch=0)=>{
 // yaw about z, then pitch about y, then roll about x (local ship axes)
 const cz=Math.cos(a/2),sz=Math.sin(a/2),cx=Math.cos(roll/2),sx=Math.sin(roll/2),cy=Math.cos(pitch/2),sy=Math.sin(pitch/2);
 return [cz*cy*sx-sz*sy*cx,cz*sy*cx+sz*cy*sx,sz*cy*cx-cz*sy*sx,cz*cy*cx+sz*sy*sx];
};
export const quatAxis=(x,y,z,a)=>{const l=Math.hypot(x,y,z)||1,s=Math.sin(a/2)/l;return [x*s,y*s,z*s,Math.cos(a/2)]};
export const quatMul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
