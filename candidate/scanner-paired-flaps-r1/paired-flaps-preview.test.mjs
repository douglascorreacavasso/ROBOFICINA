import assert from 'node:assert/strict';
import test from 'node:test';
import {indexedDigest,previewPairedFlaps} from './paired-flaps-preview.mjs';
const SHA='a'.repeat(64);
function make(){return {role:'base',unit:'mm',sha256:SHA,vertices:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1,.7,.2,.2]),faces:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3,0,1,4,1,2,4])}}
async function req(s,extra={}){return {expectedBaseHash:SHA,expectedIndexedDigest:await indexedDigest(s.vertices,s.faces),reviewPattern:true,measurementBasis:'fixture mm declared',surfaceBudgetMm:2,...extra}}
async function run(s=make(),extra={}){return previewPairedFlaps(s,await req(s,extra))}
test('two dangling flaps only, valid closed positive tetra, no mutation or fabrication',async()=>{const s=make(),vf=s.vertices.slice(),ff=s.faces.slice(),r=await run(s);assert.equal(r.metrics.boundaryBefore,2);assert.equal(r.metrics.nonmanifoldBefore,2);assert.equal(r.metrics.boundaryAfter,0);assert.equal(r.metrics.nonmanifoldAfter,0);assert.equal(r.metrics.shells.length,1);assert.ok(Math.abs(r.metrics.shells[0].signedVolume-1/6)<1e-12);assert.deepEqual([...r.removedFaces],[4,5]);assert.deepEqual(r.faces,ff.slice(0,12));assert.deepEqual(r.vertices,vf.slice(0,12));assert.deepEqual(s.vertices,vf);assert.deepEqual(s.faces,ff);assert.equal(r.cutAllowed,false);assert.equal(r.manufactureAllowed,false);assert.equal(r.powerAllowed,false);assert.equal(r.metrics.physicalVolumeComparison,null);assert.match(r.status,/HOLD/)});
for(const [name,extra,rx] of [['unreviewed',{reviewPattern:false},/revisão/],['wrong base',{expectedBaseHash:'b'.repeat(64)},/base/],['stale digest',{expectedIndexedDigest:'c'.repeat(64)},/índice/],['tiny budget',{surfaceBudgetMm:.01},/desvio/],['missing basis',{measurementBasis:''},/revisão/],['negative budget',{surfaceBudgetMm:-1},/revisão/]]) test(name,async()=>assert.rejects(run(make(),extra),rx));
test('no flap no correction',async()=>{const s=make();s.faces=s.faces.slice(0,12);await assert.rejects(run(s),/abas pareadas/)});
test('single flap rejected',async()=>{const s=make();s.faces=s.faces.slice(0,15);await assert.rejects(run(s),/abas pareadas/)});
test('degree 4 nonmanifold rejected',async()=>{const s=make();s.faces=new Uint32Array([...s.faces,0,1,3]);await assert.rejects(run(s),/três faces/)});
test('degenerate rejected',async()=>{const s=make();s.faces[12]=s.faces[13];await assert.rejects(run(s),/degenerado/)});
test('orientation conflict rejected',async()=>{const s=make();[s.faces[0],s.faces[1]]=[s.faces[1],s.faces[0]];await assert.rejects(run(s),/orientação/)});
test('donor blocked',async()=>{const s=make();s.role='donor';await assert.rejects(run(s),/base/)});
test('negative shell rejected',async()=>{const s=make();for(let i=0;i<s.faces.length;i+=3)[s.faces[i],s.faces[i+1]]=[s.faces[i+1],s.faces[i]];await assert.rejects(run(s),/volume/)});
test('nonfinite coords blocked',async()=>{const s=make();s.vertices[0]=NaN;await assert.rejects(run(s),/coordenadas/)});
test('two disjoint copies, 2 separate volumes and no merged vertices',async()=>{const s=make(),vv=s.vertices.slice();for(let i=0;i<vv.length;i+=3)vv[i]+=5;s.vertices=new Float32Array([...s.vertices,...vv]);s.faces=new Uint32Array([...s.faces,...s.faces.map(i=>i+5)]);const r=await run(s);assert.equal(r.metrics.shells.length,2);assert.equal(r.removedFaces.length,4)});
