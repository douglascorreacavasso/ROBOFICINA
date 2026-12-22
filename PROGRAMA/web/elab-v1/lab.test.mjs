import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,comparePlayback,FIXTURE,benchSummary} from './lab.mjs';
test('DC analítico com unidades, sem SPICE',()=>{const x=solve(FIXTURE);assert.equal(x.status,'inferida');assert.equal(x.values.nodeV,2.5);assert.equal(x.values.currentMa,2.5);assert.equal(x.values.powerR1Mw,6.25);assert.equal(solve({...FIXTURE,volts:127}).values,null);assert.equal(solve({...FIXTURE,r1:0}).values,null);});
test('observação sintética distinta de real e vínculos sem inferir',()=>{assert.equal(comparePlayback(FIXTURE,{source:'virtual-fixture-generated',nodeV:2.5}).classification,'coerente');assert.equal(comparePlayback(FIXTURE,{source:'virtual-fixture-generated',nodeV:2}).classification,'divergente');assert.equal(comparePlayback(FIXTURE,{source:'meter-real',nodeV:2}).status,'desconhecida');assert.equal(benchSummary({}).erc,'desconhecida');});
