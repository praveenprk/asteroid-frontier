import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeCheckpoint,decodeCheckpoint} from '../src/platform/checkpoint-codec.mjs';
test('lossless checkpoint encoding compresses repeated actual-style state',async()=>{
 const snapshot={schema:1,events:Array.from({length:250},(_,i)=>({time:i*12,category:'production',source:'Station 1',message:'refinery production complete'})),rocks:Array.from({length:96},(_,i)=>({ore:i,a:i*.12}))};
 const raw=new TextEncoder().encode(JSON.stringify(snapshot)).length;
 const encoded=await encodeCheckpoint(snapshot);const decoded=await decodeCheckpoint({revision:42,...encoded});assert.deepEqual(decoded.snapshot,snapshot);assert.equal(decoded.revision,42);assert.ok(encoded.bytes<raw/4);
 assert.deepEqual(await decodeCheckpoint({revision:1,snapshot}),{revision:1,snapshot});
 console.log('Representative checkpoint:',raw,'bytes →',encoded.bytes,'bytes');
});
