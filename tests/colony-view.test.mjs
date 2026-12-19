import test from 'node:test';
import assert from 'node:assert/strict';
import {colonyLayout,colonyProjection,pickColony} from '../src/presentation/colony-view.mjs';
test('colony displays actual station assets and construction, without mutating save',()=>{
 const home={facilities:[{id:1,kind:'refine',job:{remaining:4}}]};
 const site={local:{modules:[{id:1,kind:'shipyard',remaining:30}]},habitation:{habitats:[{remaining:0}],support:[{remaining:15}]},civilWorks:{workshop:true,job:{kind:'museum',remaining:21600},droids:2}};
 const before=JSON.stringify(site),layout=colonyLayout(home,site);
 assert.deepEqual(layout.map(b=>b.kind),['hub','shipyard','habitat','support','workshop','museum']);
 assert.equal(layout.find(b=>b.kind==='museum').progress,.5);
 assert.equal(layout.find(b=>b.kind==='shipyard').progress,.5);
 assert.equal(colonyLayout(home,null)[1].active,true);
 assert.equal(JSON.stringify(site),before);
 const p=colonyProjection(layout,800,600);assert.ok(p.scale>0);assert.equal(p.point(0,0).length,2);
 assert.equal(pickColony([{id:'a',x:0,y:0,w:10,h:10}],5,5),'a');
});
test('camera rotates, pans and preserves world position',()=>{const points=Array.from({length:4},(_,turn)=>colonyProjection([],800,600,1,{turn}).point(2,0));assert.equal(new Set(points.map(String)).size,4);const a=colonyProjection([],800,600).point(0,0),b=colonyProjection([],800,600,1,{panX:30,panY:-20}).point(0,0);assert.deepEqual(b,[a[0]+30,a[1]-20])});
