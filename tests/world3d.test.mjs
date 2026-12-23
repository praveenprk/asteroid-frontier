import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCamera,quatZ} from '../src/presentation/world3d/camera.mjs';
import {buildMeshes,rockMesh,STRIDE} from '../src/presentation/world3d/meshes.mjs';
import {PALETTES} from '../src/presentation/world3d/palettes.mjs';
import {Batch,noiseVolume} from '../src/presentation/world3d/renderer.mjs';
import {SECTORS} from '../src/simulation/expeditions.mjs';
import {MODULES} from '../src/simulation/local-industry.mjs';
test('camera keeps screen axes aligned with controls and picking inverts projection',()=>{
 const c=makeCamera({x:120,y:-80,tilt:.5,dist:1400,w:1440,h:900}),o=c.project(120,-80);
 assert.ok(Math.abs(o.x-720)<1e-6&&Math.abs(o.y-450)<1e-6);assert.ok(c.project(220,-80).x>o.x);assert.ok(c.project(120,20).y>o.y);assert.ok(c.project(120,-80,90).y<o.y);
 for(const yaw of [0,.7,2.4]){const k=makeCamera({x:9,y:4,yaw,tilt:.9,dist:900,w:800,h:600}),q=k.project(150,-60),b=k.unproject(q.x,q.y);assert.ok(Math.hypot(b.x-150,b.y+60)<1e-6)}
 assert.deepEqual(quatZ(0),[0,0,0,1]);
});
test('every model is finite, has unit normals and stays within budget',()=>{
 const m=buildMeshes();for(const [name,v] of Object.entries(m)){assert.equal(v.length%(STRIDE*3),0,name);assert.ok(v.length/STRIDE/3<16000,name+' '+v.length/STRIDE/3);for(let i=0;i<v.length;i+=STRIDE){for(let k=0;k<STRIDE;k++)assert.ok(Number.isFinite(v[i+k]),name);assert.ok(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-3,name)}}
 for(const kind of ['hub','refinery','fabricator','shipyard','habitat','support','workshop','museum','solar','commons','gateway',...Object.keys(MODULES)])assert.ok(m[kind],kind);
 const r=rockMesh(3,3);assert.ok(r.indices.every(i=>i<r.vertices.length/STRIDE));assert.deepEqual(rockMesh(3,3).vertices,r.vertices);
});
test('every region has a sky; batches grow without losing data',()=>{
 for(const k of ['kepler',...Object.keys(SECTORS)])assert.ok(PALETTES[k],k);
 const b=new Batch(18,2);for(let i=0;i<9;i++)b.mesh(i,0,0,1,[0,0,0,1],[1,1,1,0],[0,1,0,0]);assert.equal(b.count,9);assert.equal(b.data[8*18],8);assert.equal(b.data[0],0);
 const n=noiseVolume(8);assert.equal(n.length,8*8*8*4);assert.ok(Math.max(...n)<=255);
});
