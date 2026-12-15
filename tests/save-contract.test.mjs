import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateSave} from '../src/persistence/save-contract.mjs';
const fixture={"schema":1,"player":{"x":0,"y":0,"vx":0,"vy":0,"a":0,"hull":100,"cap":40,"cargo":5,"credits":20,"laser":1,"drones":1},"rocks":[{"ore":8,"a":0}],"fleet":[{"x":0,"y":0,"a":0,"state":"MINING","target":0,"cargo":2,"energy":80,"clock":0}],"stage":1,"delivered":20,"seed":1,"time":5,"mineClock":0,"docked":false};
test('round trip',()=>assert.deepEqual(validateSave(JSON.parse(JSON.stringify(fixture)),[10]),fixture));
for(const [name,patch] of Object.entries({future:{schema:2},ore:{rocks:[{ore:11,a:0}]},cargo:{player:{...fixture.player,cargo:41}},target:{fleet:[{...fixture.fleet[0],target:1}]},missingTarget:{fleet:[{...fixture.fleet[0],target:null}]}}))test(name,()=>assert.throws(()=>validateSave({...fixture,...patch},[10])));
