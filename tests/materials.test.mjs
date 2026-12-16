import {test} from 'node:test';import assert from 'node:assert/strict';import {emptyMaterials,migrateMaterials,moveMaterials,validMaterials,refineMaterials,materialFor} from '../src/simulation/materials.mjs';
test('legacy ore migrates without loss',()=>{const m=migrateMaterials(undefined,1090);assert.equal(m.mixed,1090);assert.ok(validMaterials(m,1090))});
test('transfer and refining conserve mass',()=>{const a={...emptyMaterials(),ice:10,iron:10},b=emptyMaterials();moveMaterials(a,b,20);assert.ok(validMaterials(a,0));assert.ok(validMaterials(b,20));const out=refineMaterials(b);assert.equal(out.water,7);assert.equal(out.metal,8);assert.equal(Object.values(out).reduce((a,b)=>a+b),20)});
test('material profile deterministic',()=>assert.equal(materialFor('psyche',{x:0,y:0}),'iron'));
