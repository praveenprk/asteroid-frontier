import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SimulationClock,STEP} from '../src/simulation/clock.mjs';
test('delayed wake recovers elapsed simulation time',()=>{const c=new SimulationClock(0);let t=0;c.advance(5000,dt=>t+=dt);c.advance(5000,dt=>t+=dt);assert.ok(Math.abs(t-5)<1e-8);assert.ok(c.debt<STEP)});
test('duplicate wake never double counts',()=>{const c=new SimulationClock(0);assert.equal(c.advance(1000,()=>{}),30);assert.equal(c.advance(1000,()=>{}),0)});
test('long suspension is capped and work budget bounded',()=>{const c=new SimulationClock(0);assert.equal(c.advance(900000,()=>{},10),10);assert.equal(c.dropped,600);assert.ok(c.debt<300)});
test('reset excludes time before resume',()=>{const c=new SimulationClock(0);c.reset(100000);assert.equal(c.advance(101000,()=>{}),30)});
