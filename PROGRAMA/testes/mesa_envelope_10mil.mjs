import {readFileSync} from 'node:fs';
const ler=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=ler('../web/app.js'),robos=ler('../web/robos.js');
const ini=app.indexOf('function dimensoesEnquadramento('),fim=app.indexOf('function enquadrar(',ini);
if(ini<0||fim<0)throw Error('Função ausente');
const fn=new Function(app.slice(ini,fim)+'\nreturn dimensoesEnquadramento;')();
const m=Object.values(JSON.parse(ler('../web/modelos/bmo_oficial/_medidas.json')));
const span=[0,1,2].map(k=>Math.max(...m.map(p=>p.max[k]))-Math.min(...m.map(p=>p.min[k])));
const match=robos.match(/envelope: \{ l: ([\d.]+), p: ([\d.]+), a: ([\d.]+)/);
if(!match||[span[0],span[2],span[1]].some((v,i)=>Math.abs(v-Number(match[i+1]))>.011))throw Error('Envelope BMO divergente dos metadados');
let ok=0,fail=0;
for(let i=0;i<10000;i++){
 const a=60+i%200,l=60+i%300,p=60+i%50,k=i%4,R={medidas:{l,p,a}};
 if(k===1)R.envelope={l:l+100,p:p+10,a:a-5};
 if(k===2)R.envelope={l:NaN,p:Infinity,a:-10};
 if(k===3)R.envelope={l:l-1,p:p-1,a:a-1};
 const x=fn(R),v=Math.max(a,l,p,k===1?l+100:0,k===1?p+10:0)*2.3+40;
 (x.a===a&&Math.abs(x.d-v)<1e-10)?ok++:fail++;
}
console.log(JSON.stringify({ok,fail,envelope_mm:{l:span[0],p:span[2],a:span[1]}}));if(fail)process.exitCode=1;
