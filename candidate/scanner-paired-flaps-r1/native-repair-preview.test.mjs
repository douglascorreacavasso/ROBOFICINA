import assert from 'node:assert/strict';
import test from 'node:test';
import {previewPairedFlaps,indexedDigest} from './paired-flaps-preview.mjs';
import {nativeRepairPreview,verifyDerivativeKernel} from './native-repair-preview.mjs';
import Module from '../../PROGRAMA/web/estudio/terceiros/manifold.js';
const K=await Module();K.setup();
const sha='a'.repeat(64),src=()=>({role:'base',unit:'mm',sha256:sha,vertices:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1,.7,.2,.2]),faces:new Uint32Array([0,2,1,0,1,3,0,3,2,1,2,3,0,1,4,1,2,4])});
const request={reviewPattern:true,measurementBasis:'fixture escala mm',surfaceBudgetMm:2};
const active=(s=src())=>({source:s,projectId:'fixture_only',meshIndex:0,generation:1,expectedBaseHash:sha});
async function result(s=src()){return previewPairedFlaps(s,{...request,expectedBaseHash:sha,expectedIndexedDigest:await indexedDigest(s.vertices,s.faces)})}
test('own repo Manifold kernel verifies closed derivative, but no physical or self intersection approval',async()=>{const r=await verifyDerivativeKernel(K,await result());assert.equal(r.closedKernel,true);assert.equal(r.shellCount,1);assert.ok(Math.abs(r.volumeMm3-1/6)<1e-6);assert.equal(r.cutAllowed,false);assert.equal(r.selfIntersectionIndependent,false);assert.equal(r.originalPhysicalVolumeKnown,false)});
test('native callbacks actual Manifold and one preview render only, original preserved',async()=>{const a=active(),v=a.source.vertices.slice(),f=a.source.faces.slice();let shown=0;const r=await nativeRepairPreview({getActiveBase:async()=>a,verifyActiveBase:async()=>a,iniciarCAD:async()=>K,showNativePreview:async x=>{shown++;assert.equal(x.saveAllowed,false);assert.equal(x.cutAllowed,false);assert.equal(x.removedPatch.length,18)}},request);assert.equal(shown,1);assert.equal(r.kernel.shellCount,1);assert.deepEqual(a.source.vertices,v);assert.deepEqual(a.source.faces,f)});
test('stale context denies render',async()=>{const a=active();await assert.rejects(nativeRepairPreview({getActiveBase:async()=>a,verifyActiveBase:async()=>({...a,generation:2}),iniciarCAD:async()=>K,showNativePreview:async()=>assert.fail('must not render')},request),/mudou/)});
test('modified derivative denied',async()=>{const r=await result();r.vertices[0]=10;await assert.rejects(verifyDerivativeKernel(K,r),/divergente/)});
test('no kernel denies render',async()=>{const a=active();await assert.rejects(nativeRepairPreview({getActiveBase:async()=>a,verifyActiveBase:async()=>a,iniciarCAD:async()=>null,showNativePreview:async()=>assert.fail()},request),/Kernel/)});
test('overlapping disjoint topological shells denied',async()=>{const s=src(),v=s.vertices.slice();for(let i=0;i<v.length;i+=3)v[i]+=.1;s.vertices=new Float32Array([...s.vertices,...v]);s.faces=new Uint32Array([...s.faces,...s.faces.map(x=>x+5)]);await assert.rejects(verifyDerivativeKernel(K,await result(s)),/kernel|cascas|volume|interseção/i)});
test('separated shells independently decompose',async()=>{const s=src(),v=s.vertices.slice();for(let i=0;i<v.length;i+=3)v[i]+=4;s.vertices=new Float32Array([...s.vertices,...v]);s.faces=new Uint32Array([...s.faces,...s.faces.map(x=>x+5)]);const r=await verifyDerivativeKernel(K,await result(s));assert.equal(r.shellCount,2);assert.equal(r.overlapVolumeMm3,0);assert.equal(r.cutAllowed,false)});

import {bindR75RepairAdapters} from './r75-repair-adapters.mjs';
import {digest,indexSTL} from './r75-native-access.mjs';
async function r75Fixture(){
 const s=src(),n=s.faces.length/3,buffer=new ArrayBuffer(84+50*n),d=new DataView(buffer);d.setUint32(80,n,true);
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)d.setFloat32(84+50*i+12+12*j+4*k,s.vertices[s.faces[3*i+j]*3+k],true);
 const hash=await digest(buffer),packageHash='b'.repeat(64),projectId='fixture123',meshIndex=0;
 const p={id:projectId,importado:{estudo:true,proveniencia:{privado:true,shaPacote:packageHash},malhas:[{arquivo:'projetos/malhas/fixture123_0.stl',shaOrigem:hash,triangulos:n}]}};
 const selection={projectId,meshIndex,packageHash,role:'base',unitConfirmed:true,measurementBasis:request.measurementBasis,mmPerRaw:1,generation:1};
 let fetches=0,shown=0;
 const PJ={carregarIndice:async()=>{},indice:{projetos:[{id:projectId}]},lerProjeto:async()=>p};
 const options={PJ,getSelection:()=>selection,iniciarCAD:async()=>K,showNativePreview:async()=>{shown++},fetcher:async(url,opts)=>{assert.equal(url,'/saida/projetos/malhas/fixture123_0.stl');assert.equal(opts.method,'GET');fetches++;return new Response(buffer.slice(0))},indexer:indexSTL,calculatePreview:previewPairedFlaps};
 return {selection,options,counts:()=>({fetches,shown}),hash};
}
test('real R75 readActiveBase twice plus native kernel against binary STL fixture',async()=>{const f=await r75Fixture();const r=await nativeRepairPreview(bindR75RepairAdapters(f.options),request);assert.equal(r.result.sourceSha256,f.hash);assert.deepEqual(f.counts(),{fetches:2,shown:1});assert.equal(r.kernel.cutAllowed,false)});
test('scale change without generation increment rejected',async()=>{const f=await r75Fixture();const old=f.options.calculatePreview;f.options.calculatePreview=async(...a)=>{const r=await old(...a);f.selection.mmPerRaw=2;return r};await assert.rejects(nativeRepairPreview(bindR75RepairAdapters(f.options),request),/mudou/);assert.equal(f.counts().shown,0)});
test('source package or donor invalid before fetch',async()=>{const f=await r75Fixture();f.selection.role='donor';await assert.rejects(nativeRepairPreview(bindR75RepairAdapters(f.options),request),/base/);assert.equal(f.counts().fetches,0)});

test('worker cannot reassign retained vertex coordinates even with recomputed derivative digest',async()=>{const a=active();await assert.rejects(nativeRepairPreview({getActiveBase:async()=>a,verifyActiveBase:async()=>a,iniciarCAD:async()=>K,showNativePreview:async()=>assert.fail(),calculatePreview:async(s,req)=>{const r=await previewPairedFlaps(s,req);r.vertices[0]=.25;r.derivativeIndexedDigest=await indexedDigest(r.vertices,r.faces);return r}},request),/coordenada/)});
import * as T from '../../PROGRAMA/nucleo/web/vendor/three/three.module.min.js';
import {buildNativeRepairPreview} from './native-repair-viewer.mjs';
test('native Three preview shows retained mesh and orange removal map only, no source mutation',async()=>{const a=active();let built;await nativeRepairPreview({getActiveBase:async()=>a,verifyActiveBase:async()=>a,iniciarCAD:async()=>K,showNativePreview:async packet=>{built=buildNativeRepairPreview(T,packet)}},request);assert.equal(built.group.children.length,2);assert.equal(built.group.children[0].geometry.index.count,12);assert.equal(built.removed.geometry.attributes.position.count,6);assert.equal(built.removed.material.color.getHex(),0xff732a);assert.equal(built.bounds.max.x,1);assert.equal(a.source.faces.length,18);for(const m of built.group.children){m.geometry.dispose();m.material.dispose()}});
