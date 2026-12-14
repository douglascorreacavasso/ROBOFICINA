import {readFileSync} from 'node:fs';
import {medirAnel,compararAnel} from './bmo_encaixe_pinos.mjs';
const ler=n=>{const j=JSON.parse(readFileSync(new URL('../web/modelos/bmo_oficial/'+n+'.visor.json',import.meta.url),'utf8'));const b=Buffer.from(j.posicoes,'base64');if(b.length!==j.n_vertices*12)throw Error('Malha inválida');const p=new Float32Array(b.length/4);for(let i=0;i<p.length;i++)p[i]=b.readFloatLE(4*i);return p;};
const corpo=ler('corpo'),rows={};
for(const [l,x] of [['e',-35],['d',35]]){
 const p=ler('perna_'+l),spec={x,z:-5.577};
 const pino=medirAnel(p,{...spec,y:9.812}),topo=medirAnel(p,{...spec,y:14.94}),furo=medirAnel(corpo,{...spec,y:9}),furoInterno=medirAnel(corpo,{...spec,y:10.5});
 const comparacao=compararAnel(pino,furo);rows[l]={pino,topo,furo,furoInterno,...comparacao};
 if(comparacao.desalinhamento>1e-5||comparacao.folgaDiametral.some(v=>Math.abs(v)>1e-5)||pino.diametros.some(v=>Math.abs(v-5)>1e-5))throw Error('Encaixe oficial divergente');
}
let ok=0,fail=0;
for(let i=0;i<4000;i++){
 const x=i%20,z=-i%31,y=9,rad=2+(i%40)/100,pts=[];
 for(let k=0;k<32;k++){const a=k*Math.PI/16;pts.push(x+rad*Math.cos(a),y,z+rad*Math.sin(a))}
 const f=medirAnel(pts,{x,y,z}),p=medirAnel(pts,{x,y,z}),c=compararAnel(p,f);
 const pass=Math.abs(f.diametros[0]-rad*2)<1e-10&&Math.abs(f.diametros[1]-rad*2)<1e-10&&c.desalinhamento===0&&c.folgaDiametral.every(v=>v===0);pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail,rows},null,2));if(fail)process.exitCode=1;
