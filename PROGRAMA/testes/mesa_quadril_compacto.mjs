import {readFileSync} from 'node:fs';
import {prepararMalha,girarX,auditarCruzamentos} from './bmo_cruzamentos.mjs';
const ler=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const P=new Function(ler('../web/bmo_apoio.js').replace(/^export /gm,'')+'\nreturn PERFIS;')();
const src=ler('../web/bmo_adaptador.js').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const F=new Function('PERFIS',src+'\nreturn {perfilQuadril,QUADRIL_COMPACTO};')(P);
let ok=0,fail=0,maxErr=0;
for(let i=0;i<10000;i++){
 const n=i%2?'perna_e':'perna_d',a=(i%301-150)/10,q=F.perfilQuadril(n,a,true),p=P[n],rad=a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
 const err=Math.max(...q.pontos.map(([y,z],k)=>{const [Y,Z]=p.h[k];return Math.max(Math.abs(y-((Y-12)*c-(Z-16)*s)),Math.abs(z-(16+(Y-12)*s+(Z-16)*c)));}));maxErr=Math.max(maxErr,err);
 const old=F.perfilQuadril(n,a,false),d=points=>Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]);
 (err<1e-10&&Math.abs(d(old.pontos)-d(q.pontos))<1e-10&&q.pivot[0]===0&&q.pivot[1]===16)?ok++:fail++;
}
const app=ler('../web/app.js'),ini=app.indexOf('function desenhoPerfilQuadril('),fim=app.indexOf('function resumoEncaixeQuadril(',ini);
if(ini<0||fim<0)throw Error('Desenho ausente');
const desenho=new Function('PERFIS',src+app.slice(ini,fim)+'\nreturn desenhoPerfilQuadril;')(P);
let svgOk=0,svgFail=0;
for(let g=-15;g<=15;g++){const h=desenho(g);(/<svg/.test(h)&&!/(NaN|Infinity|undefined)/.test(h)&&(h.match(/<polygon/g)||[]).length===2)?svgOk++:svgFail++;}
function malha(n){
 const j=JSON.parse(ler('../web/modelos/bmo_oficial/'+n+'.visor.json'));
 const decode=(s,T)=>{const b=Buffer.from(s,'base64'),a=new T(b.length/4);for(let i=0;i<a.length;i++)a[i]=T===Float32Array?b.readFloatLE(i*4):b.readUInt32LE(i*4);return a;};
 return {p:decode(j.posicoes,Float32Array),i:decode(j.indices,Uint32Array)};
}
const fixas=['corpo','placa_frente'].map(n=>{const m=malha(n);return prepararMalha(m.p,m.i)});
let poses=0,violacoes=0,incompletos=0;
for(const n of ['perna_e','perna_d']){const m=malha(n);for(let ang=-15;ang<=15;ang++){
 const q=girarX(m.p,...F.QUADRIL_COMPACTO.pivot,ang*Math.PI/180);
 for(let j=1;j<q.length;j+=3)q[j]-=F.QUADRIL_COMPACTO.deslocamento;
 const z=fixas.map(t=>auditarCruzamentos(t,q,m.i));poses++;if(z.some(v=>v.cruzamentos))violacoes++;if(z.some(v=>!v.completo))incompletos++;
}}
console.log(JSON.stringify({ok,fail,maxErr,svgOk,svgFail,poses,violacoes,incompletos}));if(fail||svgFail||violacoes||incompletos)process.exitCode=1;
