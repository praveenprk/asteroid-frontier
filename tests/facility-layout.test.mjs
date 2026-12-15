import {test} from 'node:test';
import assert from 'node:assert/strict';
import {facilityPosition,facilityAt} from '../src/simulation/facility-layout.mjs';
test('stable distinct facility positions',()=>{const points=Array.from({length:32},(_,i)=>facilityPosition(i+1));for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>=149);assert.deepEqual(points[0],facilityPosition(1))});
test('selection resolves existing facility',()=>{const f={id:3},p=facilityPosition(3);assert.equal(facilityAt([f],p.x,p.y),f);assert.equal(facilityAt([f],0,0),null)});
