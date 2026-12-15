import {test} from 'node:test';
import assert from 'node:assert/strict';
import {miningCapacity,miningPosition,reserveMiningSlot,normalizeReservations} from '../src/simulation/mining-slots.mjs';
const rock=()=>({x:100,y:0,rad:30,ore:100});
test('capacity follows size',()=>assert.deepEqual([30,45,65].map(rad=>miningCapacity({rad})),[2,4,6]));
test('slots are separated',()=>{const a=rock(),p=miningPosition(a,0),q=miningPosition(a,1);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>90)});
test('reservations count outbound drones and redirect overflow',()=>{const a=rock(),p={x:0,y:0},fleet=Array.from({length:3},()=>({x:0,y:0,state:'IDLE',target:null}));for(const d of fleet){const task=reserveMiningSlot(d,p,[a],fleet);if(task)Object.assign(d,task,{state:'OUTBOUND'})}assert.equal(fleet.filter(d=>d.target).length,2);assert.notEqual(fleet[0].slot,fleet[1].slot)});
test('legacy crowded saves preserve cargo and release excess assignments',()=>{const a=rock(),fleet=Array.from({length:3},()=>({state:'MINING',target:a,cargo:3,energy:80}));normalizeReservations(fleet);assert.equal(fleet[2].state,'RETURN');assert.equal(fleet[2].cargo,3);assert.notEqual(fleet[0].slot,fleet[1].slot)});
