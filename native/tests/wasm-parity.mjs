import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {extractAmount,nativeKernel} from '../../src/simulation/core-kernel.mjs';
const create=(await import(pathToFileURL(resolve(process.argv[2])).href)).default;
const kernel=nativeKernel(await create());
for(const a of [-1,0,1,20,240,2147483647])for(const b of [0,1,10,100,2147483647])for(const c of [0,1,20,240,2147483647])assert.equal(kernel.extractAmount(a,b,c),extractAmount(a,b,c));
console.log('WASM parity passed');
