import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {projetarReferencias,buscarReferencias,lerReferencias} from './catalogo-referencias-integradas.mjs';
import {selecionarFoco,confirmarLimites,verificarBytes} from './foco-estudo.mjs';
let passed=0;const ok=(x,msg)=>{assert.ok(x,msg);passed++};const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);passed++};
const sha=b=>createHash('sha256').update(b).digest('hex');
const sample=(i,format)=>{let digest=sha('ref'+i);return{id:'robodk-'+digest,sha256:digest,nome:'Referência '+i,formato:format,grupo:i%2?'Estação':'Braço',licenca:'fixture de consulta',fonte:'https://cdn.robodk.com/example.fixture'}};
const formats=[...Array(43).fill('.robot'),...Array(6).fill('.rdka'),...Array(21).fill('.tool'),...Array(17).fill('.rdk'),...Array(4).fill('.sld')];
const rows=formats.map((f,i)=>sample(i,f)),acervo={fichas:rows},before=JSON.stringify(acervo);
const pr=projetarReferencias(acervo);
eq(pr.rows.length,91);eq(new Set(pr.rows.map(r=>r.id)).size,91);eq(JSON.stringify(acervo),before);ok(pr.rows.every(r=>!r.editable&&!r.manufacture));
eq(buscarReferencias(pr,'referencia 90','todos').length,1);eq(buscarReferencias(pr,'estacao','referencias').length,45);eq(buscarReferencias(pr,'','meus').length,0);eq(buscarReferencias(pr,'','todos',true).length,0);
const conflict=projetarReferencias({fichas:[rows[0],rows[0],rows[1],{...rows[2],sha256:'invalid'}]},[rows[1].id]);
eq(conflict.rows.length,0);eq(conflict.conflicts.length,2);
let reads=0;const live=await lerReferencias(async(path,body)=>{eq(path,'/api/estado/ler');eq(body.slot,'acervo_robodk');reads++;return{estado:acervo}});
eq(reads,1);eq(live.rows.length,91);eq((await lerReferencias(async()=>{throw Error('offline')})).available,false);
// Synthetic binary STL, unknown original unit, explicit target 300 mm.
const coords=new Float32Array([10,20,30,20,20,30,10,40,60,20,20,30,20,40,60,10,40,60]);const bytes=new ArrayBuffer(184),dv=new DataView(bytes);dv.setUint32(80,2,true);for(let i=0;i<2;i++)for(let j=0;j<9;j++)dv.setFloat32(84+i*50+12+j*4,coords[i*9+j],true);
const digest=sha(Buffer.from(bytes)),dup=sha('duplicate'),extra=sha('unrelated'),pkg=sha('package');
const p={id:'fixture-cat',importado:{estudo:true,zParaCima:true,proveniencia:{shaPacote:pkg},malhas:[{nome:'test spiral',arquivo:'projetos/malhas/x.stl',shaOrigem:extra,triangulos:1},{nome:'seated primary',arquivo:'projetos/malhas/y.stl',shaOrigem:digest,triangulos:2},{nome:'seated duplicate',arquivo:'projetos/malhas/z.stl',shaOrigem:dup,triangulos:2}]}};
const plan={schema:'roboficina.study-focus/1',projectId:p.id,packageSha:pkg,heightMm:300,sourceUnit:'unknown',principalSha:digest,principalBounds:{min:[10,20,30],max:[20,40,60]},rows:[{sha:extra,role:'excluded_unrelated',name:'test spiral',triangles:1,bytes:134},{sha:digest,role:'principal',name:'seated primary',triangles:2,bytes:184},{sha:dup,role:'duplicate_translation',name:'seated duplicate',triangles:2,bytes:184,residual:0.00001}]};
const snapshot=JSON.stringify(p);const focus=selecionarFoco(p,[plan]);eq(focus.mesh.shaOrigem,digest);eq(focus.scale,10);eq(focus.excluded,2);eq(JSON.stringify(p),snapshot);ok(!focus.manufacture&&!focus.mechanicalVerified&&!focus.electronicsVerified);eq(confirmarLimites(coords,focus).height,300);ok(await verificarBytes(bytes,focus,b=>webcrypto.subtle.digest('SHA-256',b)));
eq(selecionarFoco({...p,id:'other'},[plan]),null);
for(const bad of [{...plan,packageSha:'a'.repeat(64)},{...plan,principalSha:dup},{...plan,rows:plan.rows.slice(0,2)},{...plan,rows:plan.rows.map(r=>r.role==='duplicate_translation'?{...r,residual:1}:r)},{...plan,principalBounds:{min:[10,20,30],max:[10,40,60]}}]){assert.throws(()=>selecionarFoco(p,[bad]),/HOLD/);passed++}
assert.throws(()=>selecionarFoco(p,[plan,plan]),/HOLD/);passed++;
let badCoords=coords.slice();badCoords[0]=9;assert.throws(()=>confirmarLimites(badCoords,focus),/HOLD/);passed++;
let badBytes=bytes.slice(0);new Uint8Array(badBytes)[0]=2;await assert.rejects(()=>verificarBytes(badBytes,focus,b=>webcrypto.subtle.digest('SHA-256',b)),/HOLD/);passed++;
console.log('PASS',passed,'catalogue/focus/identity tests');
