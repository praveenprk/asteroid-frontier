import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newMetrics,advanceMetrics,recordDrone,validMetrics} from '../src/simulation/operations-metrics.mjs';
test('cargo fill stops at capacity and resets after sale',()=>{
 const m=newMetrics(0,10);advanceMetrics(m,2,0,5,10);advanceMetrics(m,3,5,10,10);advanceMetrics(m,5,10,10,10);
 assert.equal(m.lastFill.seconds,5);assert.equal(m.fillElapsed,5);
 advanceMetrics(m,0,10,0,10);assert.equal(m.fillElapsed,0);assert.equal(m.lastFill.seconds,5);
});
test('drone delivery excludes recharge and preserves totals',()=>{
 const m=newMetrics(),step=(dt,state,cargo,next,n)=>recordDrone(m,'D1',dt,{state,cargo},{state:next,cargo:n});
 step(1,'IDLE',0,'OUTBOUND',0);step(2,'OUTBOUND',0,'MINING',0);step(3,'MINING',0,'RETURN',6);step(4,'RETURN',6,'UNLOAD',6);step(1,'UNLOAD',6,'RECHARGE',0);step(5,'RECHARGE',0,'IDLE',0);
 assert.equal(m.drones.D1.lastTrip,10);assert.equal(m.drones.D1.delivered,6);assert.equal(m.drones.D1.trips,1);assert.equal(m.drones.D1.tripSeconds,0);assert.ok(validMetrics(JSON.parse(JSON.stringify(m))));
});
test('older save with no metrics is distinguishable',()=>assert.equal(Boolean(validMetrics(undefined)),false));
