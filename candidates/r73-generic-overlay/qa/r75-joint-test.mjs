import assert from 'node:assert/strict';import {reviewJointNative} from '../candidate/PROGRAMA/web/estudio/r75/joint-native.mjs';
const h='a'.repeat(64),part=(id,movable)=>({id,movable,sourceRole:'base',revisionHash:h,vertices:new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]),faces:new Uint32Array([0,1,2,0,1,3,0,2,3,1,2,3])});
const F=()=>({unit:'mm',explicitReview:true,revisionHash:h,joint:{id:'giro',pinId:'pino',holeId:'furo',point:[0,0,0],axis:[0,0,1],min:-20,max:20,motor:'fake'},parts:[part('pino',true),part('furo',false)]});
const result=()=>({aprovado:true,total:{atravessa:0,'bate ao girar':0,'sem eixo':0,solta:0},problemas:[],juntas:[{nome:'giro',gira:true,pino:'pino',furo:'furo',diametro_mm:4,folga_diametral_mm:.79,apoio_mm:4,livre_graus:[-20,20]}]});
let n=0;const t=async(s,fn)=>{await fn();console.log('PASS '+s);n++};
const run=(req,r=result())=>reviewJointNative({verifyPart:()=>true,api:(path,payload)=>{assert.equal(path,'/api/motor');assert.equal(payload.nome,'encaixe');assert.equal(payload.entrada.juntas[0].motor,undefined);return r;}},req);
await t('native pipeline no motor shortcut',async()=>{const r=await run(F());assert.equal(r.status,'GEOMETRY_REVIEW_REQUIRED');assert.equal(r.gif_allowed,false);assert.equal(r.physicalValidated,false)});
await t('motor shortcut denied',async()=>{const r=result();r.juntas[0].por_motor=true;assert.equal((await run(F(),r)).status,'HOLD')});
await t('zero support denied',async()=>{const r=result();r.juntas[0].apoio_mm=0;assert.equal((await run(F(),r)).status,'HOLD')});
await t('limited course denied',async()=>{const r=result();r.juntas[0].livre_graus=[-10,20];assert.equal((await run(F(),r)).status,'HOLD')});
await t('collision denied',async()=>{const r=result();r.total['bate ao girar']=1;assert.equal((await run(F(),r)).status,'HOLD')});
await t('missing pin denied',async()=>{const q=F();q.parts=q.parts.slice(1);await assert.rejects(()=>run(q))});
await t('donor denied',async()=>{const q=F();q.parts[0].sourceRole='doador';await assert.rejects(()=>run(q))});
await t('unknown scale denied',async()=>await assert.rejects(()=>run({...F(),unit:null})));
await t('untrusted receipt denied',async()=>await assert.rejects(()=>reviewJointNative({verifyPart:()=>false,api:()=>result()},F())));
console.log(n+' joint gate tests passed')
