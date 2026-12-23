import fs from 'node:fs';
import path from 'node:path';
import {boundsFromPositions,auditarPino,auditarApoio,minYRodado} from '../web/estudio/validacao_juntas.mjs';
// Read only exactly the supplied visual model folders. No file is modified.
const web=process.argv[2],saida=process.argv[3];
if(!web||!saida)throw Error('Passe duas pastas autorizadas de visor EMO');
function read(dir,n){
 const d=JSON.parse(fs.readFileSync(path.join(dir,n+'.visor.json'),'utf8')),raw=Buffer.from(d.posicoes,'base64');
 if(raw.length!==d.n_vertices*12)throw Error('vertex count inconsistente');
 const v=new Float32Array(raw.length/4);for(let i=0;i<v.length;i++)v[i]=raw.readFloatLE(i*4);
 return {v,tri:d.n_triangulos,bounds:boundsFromPositions(v)};
}
function format(x){return JSON.parse(JSON.stringify(x));}
const out={modelo:'EMO original',escopo:'visor local; nenhuma modificação; medidas em mm; pinos são representação do projeto, não medidas de hardware',partes:[],juntas:[]};
for(const side of ['e','d']){
 const sign=side==='e'?-1:1,plate=read(web,'perna_'+side),base=read(web,'pe_base_'+side),sole=read(web,'pe_sola_'+side);
 for(const n of ['perna_'+side,'pe_base_'+side,'pe_sola_'+side]){
   const a=read(web,n),b=read(saida,n);
   out.partes.push({id:n,web:{vertices:a.v.length/3,bounds:format(a.bounds)},saida:{vertices:b.v.length/3,bounds:format(b.bounds)}});
 }
 const pin={centro:[sign*13.8,12,-2.1],eixo:'x',comprimento:22,diametro:3};
 const pinCheck=auditarPino({pino:pin,apoios:[{id:'perna_'+side,bounds:plate.bounds},{id:'pe_base_'+side,bounds:base.bounds}]});
 const pivo=[sign*20.5,12,-2.1],floor=auditarApoio({positions:sole.v,pivo,eixo:'x',minGraus:-30,maxGraus:30,offsetY:6.4,planoY:0,passoGraus:2});
 out.juntas.push({id:'tornozelo_'+side,pino:pinCheck,planoMundial:floor,neutro: minYRodado(sole.v,pivo,'x',0),angulo18:minYRodado(sole.v,pivo,'x',18),angulo30:minYRodado(sole.v,pivo,'x',30)});
}
console.log(JSON.stringify(out,null,2));

