import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newCapitalFleet,dispatchCapital,advanceCapital,validCapital,sendCapitalHome,recallCapital,capitalLocation} from '../src/simulation/capital-fleet.mjs';
import {newExpeditions,dispatchShip,advanceExpeditions,validExpeditions,setExpeditionHome,upgradeExpedition} from '../src/simulation/expeditions.mjs';
import {emptyMaterials,validMaterials} from '../src/simulation/materials.mjs';
import {routePosition} from '../src/simulation/logistics.mjs';
import {SECTORS} from '../src/simulation/expeditions.mjs';
const site=(id,sector)=>({id,sector,construction:0,ore:0,materials:emptyMaterials(),metal:80,station:{remaining:0},local:{modules:[{kind:'shipyard',remaining:0}]}});
const cruiser=()=>({...newCapitalFleet(),nextId:2,ships:[{id:1,kind:'freighter',phase:'idle',sector:null,remaining:0,cargo:0,materials:emptyMaterials(),repeat:true,trips:0,deliverySite:1}]});
const player=(n=0)=>({credits:800,cargo:n,materials:{...emptyMaterials(),iron:n}});
const stock=()=>({ore:0,materials:emptyMaterials(),metal:0});
const roundtrip=x=>JSON.parse(JSON.stringify(x));
test('remote delivery locks destination, conserves typed ore and repeats from actual berth',()=>{
 let f=cruiser(),p=player(1200),i=stock(),o=site(1,'trojans'),sites=[o];dispatchCapital(f,1,'psyche');
 advanceCapital(f,p,i,28,'psyche',true,()=>{},sites);
 advanceCapital(f,p,i,1,'psyche',true,()=>{},sites);
 assert.equal(f.ships[0].phase,'return');assert.equal(f.ships[0].legTo,'trojans');assert.equal(p.cargo,0);assert.equal(o.ore,0);assert.ok(validCapital(f));
 f=roundtrip(f);f.ships[0].deliverySite=null;advanceCapital(f,p,i,40,'psyche',true,()=>{},sites);
 assert.equal(o.ore,1200);assert.equal(o.materials.iron,1200);assert.equal(i.ore,0);assert.equal(capitalLocation(f.ships[0]),'trojans');assert.equal(f.ships[0].lastDelivery.destination,'Station 1');
 advanceCapital(f,p,i,1,'psyche',true,()=>{},sites);assert.equal(f.ships[0].legFrom,'trojans');assert.equal(f.ships[0].legTo,'psyche');assert.ok(validCapital(f));assert.equal(routePosition(f.ships[0],'outbound',SECTORS).fraction,0);
});
test('manual partial delivery goes to configured station and recall stops repeat',()=>{
 const f=cruiser(),p=player(100),i=stock(),o=site(1,'ceres'),sites=[o];dispatchCapital(f,1,'mars');advanceCapital(f,p,i,18,'mars',true,()=>{},sites);advanceCapital(f,p,i,1,'mars',true,()=>{},sites);assert.ok(recallCapital(f,1,false,sites));assert.equal(f.ships[0].repeat,false);advanceCapital(f,p,i,24,'mars',false,()=>{},sites);assert.equal(o.ore,100);assert.equal(i.ore,0);assert.ok(validCapital(f));
});
test('legacy return remains Kepler-bound even when legacy local delivery setting exists',()=>{
 const f=cruiser(),v=f.ships[0],p=player(),i=stock(),o=site(1,'trojans');Object.assign(v,{phase:'return',sector:'mars',remaining:4,cargo:10,materials:{...emptyMaterials(),ice:10},repeat:false});assert.ok(validCapital(f));advanceCapital(f,p,i,4,'mars',false,()=>{},[o]);assert.equal(i.ore,10);assert.equal(o.ore,0);assert.equal(capitalLocation(v),'kepler');
});
test('miner unloads at selected home, refits using local metal and repeats directly',()=>{
 let e=newExpeditions(),p=player(),i=stock(),o=site(1,'trojans'),sites=[o];e.nextId=2;e.ships.push({id:1,engine:0,state:'idle',sector:null,remaining:0,cargo:0,work:0,trips:0,repeatSector:'psyche'});assert.ok(setExpeditionHome(e,1,1,sites));dispatchShip(e,1,'psyche');advanceExpeditions(e,i,28,()=>{},sites);advanceExpeditions(e,i,60,()=>{},sites);assert.equal(e.ships[0].legTo,'trojans');assert.equal(e.deposits.psyche,15760);e=roundtrip(e);assert.ok(validExpeditions(e));advanceExpeditions(e,i,40,()=>{},sites);assert.equal(o.ore,240);assert.ok(validMaterials(o.materials,240));assert.equal(i.ore,0);assert.equal(e.ships[0].lastDestination,'Station 1');assert.ok(upgradeExpedition(e,1,p,i,sites));assert.equal(o.metal,0);advanceExpeditions(e,i,1,()=>{},sites);assert.equal(e.ships[0].legFrom,'trojans');assert.ok(validExpeditions(e));
});
test('station pickup retains reserve and crosses sectors without generating ore',()=>{
 const f=cruiser(),p=player(),i=stock(),d=site(1,'trojans'),o=site(2,'psyche');o.ore=1300;o.materials.ice=1300;f.ships[0].source='station:2';dispatchCapital(f,1,'psyche');advanceCapital(f,p,i,28,'kepler',false,()=>{},[d,o]);advanceCapital(f,p,i,1,'kepler',false,()=>{},[d,o]);advanceCapital(f,p,i,40,'kepler',false,()=>{},[d,o]);assert.equal(o.ore,100);assert.equal(d.ore,1200);assert.equal(d.materials.ice,1200);assert.equal(i.ore,0);
});
