// Regressão determinística do contrato de dados do motor 3D; não executa WebGL.
import {readFileSync} from 'node:fs';
const fonte=readFileSync(new URL('../web/criador.js',import.meta.url),'utf8');
const validar=new Function(fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn validarVisorIA;')();
const enc=a=>Buffer.from(a.buffer).toString('base64');
let ok=0,fail=0;
for(let i=0;i<20000;i++){
 const p=new Float32Array([0,0,0,1+i%100,0,0,0,1,0]), j=new Uint32Array([0,1,2]), c=new Uint8Array(9), k=i%10;
 if(k===1)p[3]=NaN;if(k===2)p[3]=Infinity;if(k===3)j[2]=3;
 let v={posicoes:enc(p),indices:enc(j),cores:enc(c)};
 if(k===4)v.posicoes='';if(k===5)v.indices=enc(new Uint8Array(1));if(k===6)v.cores=enc(new Uint8Array(1));if(k===7)v=null;if(k===8)delete v.cores;if(k===9)v.indices=enc(new Uint32Array([0,1]));
 let pass;try{const z=validar(v);pass=(k===0||k===8)&&z.indices.length===3;}catch{pass=k!==0&&k!==8;}
 pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail}));if(fail)process.exitCode=1;
