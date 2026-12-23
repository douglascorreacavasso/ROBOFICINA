import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {apoioPeNoPlano} from './apoio_emo_candidato.mjs';
import {auditarPino,auditarServos,boundsFromPositions} from './validacao_juntas.mjs';
const dir=process.argv[2];if(!dir)throw Error('provide candidate output directory');
const v=n=>Array.from(new Float32Array(Uint8Array.from(Buffer.from(JSON.parse(fs.readFileSync(path.join(dir,n+'.visor.json'))).posicoes,'base64')).buffer));
const rig=JSON.parse(fs.readFileSync(path.join(dir,'rig_candidato.json')));
assert.equal(auditarServos(rig).estado,'representacao_coerente');
for(const [side,sign] of [['d',1],['e',-1]]){
 const candidate=rig.pinos[sign>0?0:1],pivo=[sign*13.8,12,11];
 const furo=(x,c)=>({centro:[sign*x,12,11],eixo:'x',diametro:3.4,comprimento:c});
 const leg=v('perna_'+side),base=v('pe_base_'+side);
 // Geometry's ear X intervals are explicitly isolated by design.
 const parts=[{id:'perna',bounds:boundsFromPositions(leg),furo:furo(13.8,13.8)},
 {id:'orelha interna',bounds:boundsFromPositions(base.filter((_,i)=>{let x=base[i-i%3]*sign;return x>=4.849&&x<=6.401;})),furo:furo(5.625,1.55)},
 {id:'orelha externa',bounds:boundsFromPositions(base.filter((_,i)=>{let x=base[i-i%3]*sign;return x>=21.199&&x<=36.151;})),furo:furo(28.675,14.95)}];
 let result=auditarPino({pino:candidate,apoios:parts,folgaMin:.3,folgaMax:.5});assert.equal(result.estado,'compativel_geometria_declarada');
 const sole=v('pe_sola_'+side);
 for(let a=-30;a<=30;a+=.5){
  let t=a*Math.PI/180,c=Math.cos(t),s=Math.sin(t),w=sole.slice();
  for(let i=0;i<w.length;i+=3){let y=w[i+1]-12,z=w[i+2]-11;w[i+1]=12+y*c-z*s;w[i+2]=11+y*s+z*c;}
  const plane=6.4; const world=w.map((x,i)=>i%3===1?x+plane:x);
  const r=apoioPeNoPlano({pes:[world,world],planoY:plane});
  assert.ok(r.minY+r.ajusteRoboY>=plane-1e-8);
 }
}
console.log('COMPATIBLE: 4 represented servos, 2 proposed pin interfaces, 242 sampled fixed-plane foot corrections.');
