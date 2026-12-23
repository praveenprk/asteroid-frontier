import {MESH_VS,SHADOW_VS,SHADOW_FS,HULL_FS,ROCK_FS,SPRITE_VS,SPRITE_FS,FULL_VS,SKY_FS,WARP_FS,DOWN_FS,UP_FS,FINAL_FS} from './shaders.mjs';
import {buildMeshes,rockMesh,ROCK_VARIANTS,STRIDE} from './meshes.mjs';
import {sunMatrix} from './camera.mjs';
export const INSTANCE_FLOATS=18,SPRITE_FLOATS=12;
// Reusable growable typed array: no per-frame allocation once warm.
export class Batch{
 constructor(stride,capacity=64){this.stride=stride;this.data=new Float32Array(stride*capacity);this.count=0}
 reset(){this.count=0}
 slot(){const o=this.count++*this.stride;if(o+this.stride>this.data.length){const d=new Float32Array(this.data.length*2);d.set(this.data);this.data=d}return o}
 mesh(x,y,z,scale,q,tint,param){const o=this.slot(),d=this.data;d[o]=x;d[o+1]=y;d[o+2]=z;if(typeof scale==='number'){d[o+3]=d[o+4]=d[o+5]=scale}else{d[o+3]=scale[0];d[o+4]=scale[1];d[o+5]=scale[2]}for(let i=0;i<4;i++){d[o+6+i]=q[i];d[o+10+i]=tint[i];d[o+14+i]=param[i]}}
 sprite(ax,ay,az,bx,by,bz,w,type,r,g,b,a){const o=this.slot(),d=this.data;d[o]=ax;d[o+1]=ay;d[o+2]=az;d[o+3]=bx;d[o+4]=by;d[o+5]=bz;d[o+6]=w;d[o+7]=type;d[o+8]=r;d[o+9]=g;d[o+10]=b;d[o+11]=a}
}
// Tileable noise volume: r low-frequency fbm, g mid-frequency fbm, b cellular distance.
export function noiseVolume(n=64){
 const out=new Uint8Array(n*n*n*4);let s=9137;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const grid=f=>{const g=new Float32Array(f*f*f);for(let i=0;i<g.length;i++)g[i]=rnd();return g};
 const sample=(g,f,x,y,z)=>{x*=f;y*=f;z*=f;const X=x|0,Y=y|0,Z=z|0;let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const X1=(X+1)%f,Y1=((Y+1)%f)*f,Z1=((Z+1)%f)*f*f,Y0=Y*f,Z0=Z*f*f;
  const a=g[X+Y0+Z0]*(1-u)+g[X1+Y0+Z0]*u,b=g[X+Y1+Z0]*(1-u)+g[X1+Y1+Z0]*u,c=g[X+Y0+Z1]*(1-u)+g[X1+Y0+Z1]*u,d=g[X+Y1+Z1]*(1-u)+g[X1+Y1+Z1]*u;return (a*(1-v)+b*v)*(1-w)+(c*(1-v)+d*v)*w};
 const A=[4,8,16].map(f=>[grid(f),f]),B=[5,10,20,32].map(f=>[grid(f),f]),cells=5,pts=grid(cells),pty=grid(cells),ptz=grid(cells);
 let o=0;for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,z=k/n;let a=0,b=0,w=.5;for(const [g,f] of A){a+=sample(g,f,x,y,z)*w;w*=.5}w=.5;for(const [g,f] of B){b+=sample(g,f,x,y,z)*w;w*=.55}
  let m=9;const cx=x*cells,cy=y*cells,cz=z*cells,X=cx|0,Y=cy|0,Z=cz|0;for(let c=-1;c<2;c++)for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const id=(X+p+cells)%cells+((Y+q+cells)%cells)*cells+((Z+c+cells)%cells)*cells*cells,dx=X+p+pts[id]-cx,dy=Y+q+pty[id]-cy,dz=Z+c+ptz[id]-cz,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}
  out[o++]=Math.min(255,a/.875*255);out[o++]=Math.min(255,b/1.11*255);out[o++]=Math.min(255,Math.sqrt(m)*230);out[o++]=255}
 return out;
}
export const TIERS=Object.freeze([
 {name:'high',scale:1,msaa:4,shadow:true,bloom:true,pixels:5e6},
 {name:'medium',scale:.8,msaa:4,shadow:true,bloom:true,pixels:2.4e6},
 {name:'low',scale:.62,msaa:0,shadow:false,bloom:true,pixels:1.2e6},
 {name:'minimal',scale:.42,msaa:0,shadow:false,bloom:false,pixels:4e5}
]);
export class Renderer{
 static create(canvas,onLost=()=>{}){
  try{const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
   return new Renderer(gl,canvas,onLost)}catch(error){console.warn('3D view unavailable:',error.message);return null}
 }
 constructor(gl,canvas,onLost){
  this.gl=gl;this.canvas=canvas;this.tier=0;this.w=this.h=0;this.lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;onLost()});
  this.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  this.samples=this.hdr?Math.max(0,...(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)??[0])):gl.getParameter(gl.MAX_SAMPLES);
  this.prog={hull:this.program(MESH_VS,HULL_FS),rock:this.program(MESH_VS,ROCK_FS),shadow:this.program(SHADOW_VS,SHADOW_FS),sprite:this.program(SPRITE_VS,SPRITE_FS),sky:this.program(FULL_VS,SKY_FS),warp:this.program(FULL_VS,WARP_FS),down:this.program(FULL_VS,DOWN_FS),up:this.program(FULL_VS,UP_FS),final:this.program(FULL_VS,FINAL_FS)};
  this.empty=gl.createVertexArray();this.meshes={};
  for(const [name,data] of Object.entries(buildMeshes()))this.meshes[name]=this.upload(data,null);
  for(let i=0;i<ROCK_VARIANTS;i++){const m=rockMesh(i+1,4);this.meshes['rock'+i]=this.upload(m.vertices,m.indices);const l=rockMesh(i+1,2);this.meshes['far'+i]=this.upload(l.vertices,l.indices)}
  this.spriteVao=this.spriteBuffers();
  this.noise=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,this.noise);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,noiseVolume(64));gl.generateMipmap(gl.TEXTURE_3D);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,v);
  this.shadow=this.shadowTarget(2048);
  const e=gl.getError();if(e)throw Error('WebGL setup error '+e);
 }
 program(vs,fs){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error('Shader: '+gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Link: '+gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const a=gl.getActiveUniform(p,i);u[a.name]={l:gl.getUniformLocation(p,a.name),t:a.type}}return {p,u}}
 set(pr,values){const gl=this.gl;for(const [k,v] of Object.entries(values)){const q=pr.u[k];if(!q)continue;switch(q.t){case gl.FLOAT:gl.uniform1f(q.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(q.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(q.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(q.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(q.l,false,v);break;default:gl.uniform1i(q.l,v)}}}
 upload(vertices,indices){
  const gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for(const [l,n,o] of [[0,3,0],[1,3,3],[2,3,6],[3,1,9]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,STRIDE*4,o*4)}
  if(indices){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)}
  const inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(const [l,n,o] of [[4,3,0],[5,3,3],[6,4,6],[7,4,10],[8,4,14]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,INSTANCE_FLOATS*4,o*4);gl.vertexAttribDivisor(l,1)}
  gl.bindVertexArray(null);return {vao,inst,count:indices?indices.length:vertices.length/STRIDE,indexed:!!indices};
 }
 spriteBuffers(){const gl=this.gl,vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
  const inst=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(const [l,n,o] of [[4,3,0],[5,3,3],[6,2,6],[7,4,8]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,SPRITE_FLOATS*4,o*4);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);return {vao,inst}}
 texture(w,h,hdr=this.hdr){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,w,h);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
 shadowTarget(n){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow target unavailable');gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {t,f,n}}
 setTier(i){const n=Math.max(0,Math.min(TIERS.length-1,i));if(n!==this.tier){this.tier=n;this.w=0}}
 resize(cssW,cssH,dpr){
  const t=TIERS[this.tier],s=Math.min(dpr*t.scale,Math.sqrt(t.pixels/Math.max(1,cssW*cssH))),w=Math.max(2,Math.round(cssW*s)),h=Math.max(2,Math.round(cssH*s));if(w===this.w&&h===this.h)return;
  const gl=this.gl,x=this.targets;if(x){for(const q of [x.color,x.single,...x.mips.map(m=>m.t)])if(q)gl.deleteTexture(q);for(const q of [x.fbo,x.resolve,...x.mips.map(m=>m.f)])if(q)gl.deleteFramebuffer(q);for(const q of [x.ms,x.depth])if(q)gl.deleteRenderbuffer(q)}
  this.w=this.canvas.width=w;this.h=this.canvas.height=h;const msaa=Math.min(t.msaa,this.samples),fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer(),single=this.texture(w,h);let ms=null,resolve=null;
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  if(msaa>1){gl.renderbufferStorageMultisample(gl.RENDERBUFFER,msaa,gl.DEPTH_COMPONENT24,w,h);ms=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,ms);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,msaa,this.hdr?gl.RGBA16F:gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,ms)}
  else{gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,single,0)}
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){if(this.hdr){this.hdr=false;this.targets={fbo,depth,ms,single,mips:[]};this.w=0;return this.resize(cssW,cssH,dpr)}this.lost=true;return}
  if(ms){resolve=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,resolve);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,single,0)}
  const mips=[];if(t.bloom)for(let i=1,W=w,H=h;i<=6;i++){W=Math.max(2,W>>1);H=Math.max(2,H>>1);const tex=this.texture(W,H),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);mips.push({t:tex,f,w:W,h:H})}
  this.targets={fbo,depth,ms,single,resolve,mips};gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 bind(unit,target,tex){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tex)}
 full(){const gl=this.gl;gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3)}
 draw(name,batch,upload){const gl=this.gl,m=this.meshes[name];gl.bindVertexArray(m.vao);if(upload){gl.bindBuffer(gl.ARRAY_BUFFER,m.inst);gl.bufferData(gl.ARRAY_BUFFER,batch.data.subarray(0,batch.count*INSTANCE_FLOATS),gl.DYNAMIC_DRAW)}if(m.indexed)gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,batch.count);else gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,batch.count)}
 // scene: {camera, batches:Map<name,Batch>, sprites, palette, time, fade, warp, hit, shadowHalf, shake, ca, flash, planetScale}
 render(s){
  if(this.lost||!this.targets)return;const gl=this.gl,t=this.targets,tier=TIERS[this.tier],pal=s.palette,cam=s.camera;
  const L=[-.6,-.5,.62],l=Math.hypot(...L),sun=L.map(v=>v/l),sunVP=sunMatrix(sun,s.focus[0],s.focus[1],s.shadowHalf,s.shadowDepth??2200),used=[...s.batches].filter(([k,b])=>b.count&&this.meshes[k]),shadows=tier.shadow&&!s.warp;
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
  for(const [k,b] of used){const m=this.meshes[k];gl.bindBuffer(gl.ARRAY_BUFFER,m.inst);gl.bufferData(gl.ARRAY_BUFFER,b.data.subarray(0,b.count*INSTANCE_FLOATS),gl.DYNAMIC_DRAW)}
  if(shadows){gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadow.f);gl.viewport(0,0,this.shadow.n,this.shadow.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(this.prog.shadow.p);this.set(this.prog.shadow,{uSunVP:sunVP});for(const [k,b] of used)if(!k.startsWith('far'))this.draw(k,b);gl.disable(gl.POLYGON_OFFSET_FILL);gl.enable(gl.CULL_FACE)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.viewport(0,0,this.w,this.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  this.bind(0,gl.TEXTURE_3D,this.noise);this.bind(1,gl.TEXTURE_2D,this.shadow.t);
  gl.depthMask(false);gl.disable(gl.CULL_FACE);const sky=s.warp?this.prog.warp:this.prog.sky;gl.useProgram(sky.p);
  this.set(sky,{uNoise:0,uRes:[this.w,this.h],uCam:s.skyCam,uTime:s.time,uZoom:s.zoom,uFade:s.fade,uN1:pal.n1,uN2:pal.n2,uBase:pal.base,uP1:pal.p[0],uP2:pal.p[1],uP3:pal.p[2],uAtm:pal.atm,uSun:sun,uSunCol:pal.sun,uPlanet:pal.planet?[pal.planet[0]*this.w/this.h/1.6+(s.planetShift??0),pal.planet[1]+(s.planetShift??0)*.4,pal.planet[2]*(s.planetScale??1),1]:[0,0,0,0],uKind:[pal.kind,pal.ring,s.planetLight??1,pal.seed],uSunPos:[pal.sunPos[0]*this.w/this.h/1.6,pal.sunPos[1],pal.sunPos[2]]});this.full();
  gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW);
  const light={uVP:cam.vp,uSunVP:sunVP,uEye:cam.eye,uSun:sun,uSunCol:pal.sun.map(v=>v*2.7),uSky:pal.n1.map((v,i)=>v*.9+pal.n2[i]*.5+.055),uGround:pal.n2.map(v=>v*.35+.018),uTime:s.time,uShadowOn:shadows?1:0,uShadow:1,uNoise:0,uFade:s.fade};
  for(const kind of ['hull','rock']){const pr=this.prog[kind];gl.useProgram(pr.p);this.set(pr,{...light,uHit:s.hit??[0,0,0,0],uHitCol:s.hitCol??[1,.5,.2]});for(const [k,b] of used)if((k.startsWith('rock')||k.startsWith('far'))===(kind==='rock')){if(kind==='hull')this.set(pr,{uPanel:s.panel(k)});this.draw(k,b)}}
  gl.frontFace(gl.CCW);
  if(s.sprites.count){gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.useProgram(this.prog.sprite.p);this.set(this.prog.sprite,{uVP:cam.vp,uAspect:this.w/this.h,uK:cam.scale,uTime:s.time,uFade:s.fade});gl.bindVertexArray(this.spriteVao.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.spriteVao.inst);gl.bufferData(gl.ARRAY_BUFFER,s.sprites.data.subarray(0,s.sprites.count*SPRITE_FLOATS),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s.sprites.count);gl.depthMask(true)}
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  if(t.resolve){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,t.fbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,t.resolve);gl.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
  if(t.mips.length){const d=this.prog.down;gl.useProgram(d.p);let src=t.single,sw=this.w,sh=this.h;for(const [i,m] of t.mips.entries()){gl.bindFramebuffer(gl.FRAMEBUFFER,m.f);gl.viewport(0,0,m.w,m.h);this.bind(0,gl.TEXTURE_2D,src);this.set(d,{uTex:0,uPx:[1/sw,1/sh],uFirst:i?0:1});this.full();src=m.t;sw=m.w;sh=m.h}
   const u=this.prog.up;gl.useProgram(u.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=t.mips.length-1;i>0;i--){const a=t.mips[i],b=t.mips[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);this.bind(0,gl.TEXTURE_2D,a.t);this.set(u,{uTex:0,uPx:[.5/a.w,.5/a.h],uGain:.72});this.full()}gl.disable(gl.BLEND)}
  const f=this.prog.final;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.w,this.h);gl.useProgram(f.p);this.bind(0,gl.TEXTURE_2D,t.single);this.bind(1,gl.TEXTURE_2D,t.mips[0]?.t??t.single);this.set(f,{uTex:0,uBloom:1,uRes:[this.w,this.h],uTime:s.time,uCA:s.ca??0,uBloomOn:t.mips.length?1:0,uFlash:s.flash??0});this.full();gl.bindVertexArray(null);
 }
}
