import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newIndustry,validIndustry,deposit,queue,advanceIndustry} from '../src/simulation/industry.mjs';
test('deposit transfers cargo once',()=>{const s=newIndustry(),p={cargo:40};assert.equal(deposit(s,p),40);assert.equal(deposit(s,p),0);assert.equal(s.ore,40)});
test('refining conserves modeled mass and cannot complete twice',()=>{const s=newIndustry(),p={credits:0};s.ore=20;assert.ok(queue(s,p,'refine'));assert.equal(s.ore,0);assert.equal(advanceIndustry(s,11),false);assert.equal(s.metal,0);assert.equal(advanceIndustry(s,1),true);assert.equal(s.metal+s.waste,20);assert.equal(advanceIndustry(s,12),false)});
test('fabrication requires inputs and a free work slot',()=>{const s=newIndustry(),p={credits:80};assert.equal(queue(s,p,'fabricate'),false);s.metal=12;assert.ok(queue(s,p,'fabricate'));assert.equal(s.metal,0);assert.equal(p.credits,0);assert.equal(queue(s,p,'fabricate'),false);assert.equal(s.kitImports,1)});
test('active job survives JSON checkpoint',()=>{const s=newIndustry(),p={credits:80};s.metal=12;queue(s,p,'fabricate');advanceIndustry(s,10);const restored=JSON.parse(JSON.stringify(s));assert.ok(validIndustry(restored));assert.equal(advanceIndustry(restored,14),false);assert.equal(advanceIndustry(restored,1),true);assert.equal(restored.droneKits,1)});
test('reject malformed industrial save',()=>{assert.equal(validIndustry({...newIndustry(),ore:-1}),false);assert.equal(validIndustry({...newIndustry(),job:{kind:'unknown',remaining:5}}),false)});
