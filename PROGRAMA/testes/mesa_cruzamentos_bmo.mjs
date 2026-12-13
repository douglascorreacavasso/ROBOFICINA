import {readFileSync} from 'node:fs';
import {cruzamento,prepararMalha,girarX,auditarCruzamentos} from './bmo_cruzamentos.mjs';
const ler=p=>readFileSync(new URL(p,import.meta.url),'utf8');
let ok=0,fail=0;
for(let i=0;i<10000;i++){
 const d=1+(i%97)/10,A=[[0,0,0],[d,0,0],[0,d,0]],k=i%4;
 const B=k===0?[[d*.2,d*.2,-d],[d*.2,d*.2,d],[d*.8,d*.2,d]]:k===1?[[0,0,d],[d,0,d],[0,d,d]]:k===2?[[0,0,0],[d,0,0],[0,d,0]]:[[d*2,d*2,-d],[d*2,d*2,d],[d*3,d*2,d]];
 const p=cruzamento(A,B),q=auditarCruzamentos(prepararMalha(A.flat(),[0,1,2]),B.flat(),[0,1,2]);
 (!!p===(k===0)&&q.completo&&q.cruzamentos===Number(k===0))?ok++:fail++;
}
function malha(n){const j=JSON.parse(ler('../web/modelos/bmo_oficial/'+n+'.visor.json'));const dec=(s,T)=>{const b=Buffer.from(s,'base64'),a=new T(b.length/4);for(let i=0;i<a.length;i++)a[i]=T===Float32Array?b.readFloatLE(i*4):b.readUInt32LE(i*4);return a;};return {p:dec(j.posicoes,Float32Array),i:dec(j.indices,Uint32Array)};}
const b=malha('corpo'),fixa=prepararMalha(b.p,b.i),rows={};
const fonte=ler('../web/robos.js'),oficial=fonte.slice(fonte.indexOf('function bmoOficial()'));
const lim=oficial.match(/junta\(R, \x60braco_\$\{L\}\x60, R\.corpo, \.\.\.om, 'x', (-?\d+), (\d+),/);
if(!lim||Number(lim[1])!==-35||Number(lim[2])!==35)throw Error('Limites BMO divergentes');
for(const n of ['braco_e','braco_d','perna_e','perna_d']){
 const m=malha(n),braco=n.startsWith('braco'),pivot=braco?[48.1,-6.9]:[12,0],angles=braco?[-70,...Array.from({length:15},(_,i)=>-35+i*5),70]:[-40,-20,0,20,40];
 rows[n]=angles.map(ang=>({ang,...auditarCruzamentos(fixa,girarX(m.p,...pivot,ang*Math.PI/180),m.i)}));
 if(rows[n].some(q=>!q.completo||braco&&Math.abs(q.ang)<=35&&q.cruzamentos))fail++;
}
const THREE={MathUtils:{clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),degToRad:x=>x*Math.PI/180}};
const Ator=new Function('THREE',ler('../web/mundo.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn Ator;')(THREE);
let juntaOk=0,juntaFail=0;
for(let i=0;i<10000;i++){const nome=i%2?'braco_e':'braco_d',j={min:-35*Math.PI/180,max:35*Math.PI/180,alvo:0};const a=Object.assign(Object.create(Ator.prototype),{R:{juntas:{[nome]:j}}});const g=(i%1001)-500;const v=a.j(nome,g);const expected=Math.max(-35,Math.min(35,g))*Math.PI/180;(v&&Math.abs(j.alvo-expected)<1e-12)?juntaOk++:juntaFail++;}
console.log(JSON.stringify({ok,fail,juntaOk,juntaFail,rows},null,2));if(fail||juntaFail)process.exitCode=1;
