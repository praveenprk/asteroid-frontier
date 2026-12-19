import test from 'node:test';
import assert from 'node:assert/strict';
import {TimingWindow} from '../src/presentation/performance.mjs';
test('bounded timing window under extended sampling',()=>{const w=new TimingWindow(240);for(let i=0;i<100000;i++)w.add(i);w.add(NaN);assert.equal(w.report().samples,240);assert.equal(w.report().p95,99987);assert.equal(w.report().mean,99879.5)});
