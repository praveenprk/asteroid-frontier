import test from 'node:test';
import assert from 'node:assert/strict';
import {newResonance,advanceResonance,strike,rateFactor,fractureYield,PERIOD,COMBO_MAX} from '../src/simulation/resonance.mjs';
import {newContracts,refreshOffers,acceptContract,abandonContract,advanceContracts,deliverContract,validContracts} from '../src/simulation/contracts.mjs';
import {DISCOVERIES,newDiscoveries,sectorSites,sitePosition,claimDiscovery,validDiscoveries} from '../src/simulation/discoveries.mjs';
import {emptyMaterials,validMaterials} from '../src/simulation/materials.mjs';
import {SECTORS} from '../src/simulation/expeditions.mjs';
const totals={iron:4000,nickel:900,silicate:3000,ice:700,carbon:600};
const player=(m={})=>{const materials={...emptyMaterials(),...m};return {x:0,y:0,credits:0,cargo:Object.values(materials).reduce((a,b)=>a+b,0),materials}};
test('resonance rewards timing and resets on a miss',()=>{
 const r=newResonance();assert.equal(strike(r),null);
 advanceResonance(r,PERIOD*.77,1);assert.equal(strike(r),'perfect');assert.equal(r.combo,1);
 advanceResonance(r,PERIOD*.69,1);assert.equal(strike(r),'good');assert.ok(rateFactor(r)>1);
 advanceResonance(r,PERIOD*.2,1);assert.equal(strike(r),'miss');assert.equal(r.combo,0);assert.equal(strike(r),null);
 for(let i=0;i<20;i++){advanceResonance(r,1,1);r.phase=.77;r.lock=0;r.missed=0;strike(r)}assert.equal(r.combo,COMBO_MAX);
 advanceResonance(r,PERIOD*2.1,1);assert.equal(r.combo,0);
});
test('fracture never exceeds the deposit or the hold',()=>{
 assert.equal(fractureYield('perfect',5,8,3,100),3);assert.equal(fractureYield('perfect',5,8,100,2),2);assert.equal(fractureYield('miss',5,8,100,100),0);
 assert.ok(fractureYield('perfect',1,0,99,99)>fractureYield('good',1,0,99,99));
});
test('contracts are deterministic, bounded and conserve cargo',()=>{
 const a=newContracts(),b=newContracts();refreshOffers(a,40,totals);refreshOffers(b,40,totals);assert.deepEqual(a,b);assert.equal(a.offers.length,3);assert.ok(validContracts(a));
 const o=a.offers[0];assert.ok(acceptContract(a,o.id));assert.equal(acceptContract(a,a.offers[0].id),false);
 const p=player({[o.kind]:o.amount-1,mixed:7}),before=p.cargo,first=deliverContract(a,p);assert.equal(first.done,false);assert.equal(p.cargo,before-first.qty);assert.ok(validMaterials(p.materials,p.cargo));assert.equal(p.materials.mixed,7);assert.ok(validContracts(a));
 const last=deliverContract(a,player({[o.kind]:50}));assert.equal(last.qty,1);assert.equal(last.bonus,o.bonus);assert.equal(a.completed,1);assert.equal(a.active,null);assert.ok(validContracts(a));
});
test('contracts expire without taking anything and scarce ore is never requested',()=>{
 const s=newContracts();refreshOffers(s,40,totals);acceptContract(s,s.offers[0].id);assert.equal(advanceContracts(s,1e4,40,totals).type,'expired');assert.equal(s.expired,1);assert.ok(validContracts(s));
 const e=newContracts();refreshOffers(e,40,{iron:5});assert.equal(e.offers.length,0);assert.equal(abandonContract(e),false);
 assert.equal(validContracts({...newContracts(),offers:[{id:9}]}),false);assert.equal(validContracts(null),false);
});
test('discoveries are unique, reachable, paid once and sector-bound',()=>{
 assert.equal(new Set(DISCOVERIES.map(d=>d.id)).size,DISCOVERIES.length);
 for(const d of DISCOVERIES){assert.ok(d.sector==='kepler'||Object.hasOwn(SECTORS,d.sector));const q=sitePosition(d),r=Math.hypot(q.x,q.y);assert.ok(r>=699&&r<=3001);assert.ok((d.title+' — '+d.text).length<=250,d.id)}
 for(const s of Object.keys(SECTORS))assert.ok(DISCOVERIES.some(d=>d.sector===s),s);
 const s=newDiscoveries(),p=player(),d=sectorSites(s,'kepler')[0];assert.equal(claimDiscovery(s,p,d.id,'kepler'),null);
 Object.assign(p,{x:d.x,y:d.y});assert.equal(claimDiscovery(s,p,d.id,'mars'),null);assert.equal(claimDiscovery(s,p,d.id,'kepler').id,d.id);assert.equal(p.credits,d.reward);assert.equal(claimDiscovery(s,p,d.id,'kepler'),null);
 assert.ok(validDiscoveries(s));assert.equal(validDiscoveries({found:['nope']}),false);assert.equal(validDiscoveries({found:['k1','k1']}),false);
});
