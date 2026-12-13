import fs from 'node:fs';
import {localizarDefeitos} from './localizar_defeitos_bmo.mjs';
const dir=new URL('../web/modelos/bmo_oficial/',import.meta.url);
const medidas=JSON.parse(fs.readFileSync(new URL('_medidas.json',dir),'utf8'));
const ler=(s,T)=>{const b=Buffer.from(s,'base64');if(b.length%4)throw Error('Dados desalinhados');const a=new T(b.length/4);for(let i=0;i<a.length;i++)a[i]=T===Float32Array?b.readFloatLE(i*4):b.readUInt32LE(i*4);return a;};
let ok=0,fail=0;
for(let i=0;i<10000;i++){const n=1+i%100,p=[0,0,0,n,0,0,0,n,0,0,0,n],closed=[0,2,1,0,1,3,1,2,3,2,0,3],k=i%4,f=k===0?closed:k===1?closed.slice(0,9):k===2?[...closed,0,2,1]:[...closed,0,0,1];const a=localizarDefeitos(p,f),c=a.contagem;const pass=k===0?c.abertas===0&&c.naoManifold===0&&c.orientacao===0:k===1?c.abertas===3&&a.componentes[0]?.tipo==='ciclo':k===2?c.duplicados===1&&c.naoManifold===3:c.degenerados===1&&c.abertas===0;pass?ok++:fail++;}
const pecas={};
for(const nome of Object.keys(medidas)){
 const j=JSON.parse(fs.readFileSync(new URL(nome+'.visor.json',dir),'utf8'));
 const pos=ler(j.posicoes,Float32Array),idx=ler(j.indices,Uint32Array);
 if(pos.length!==j.n_vertices*3||idx.length!==j.n_triangulos*3)throw Error('Contagem incompatível: '+nome);
 pecas[nome]=localizarDefeitos(pos,idx,{planoFrontal:nome==='placa_frente'?27:null});
}
const reprovadas=Object.keys(pecas).filter(n=>Object.values(pecas[n].contagem).some(v=>v>0));
console.log(JSON.stringify({testes:{ok,fail},reprovadas,pecas},null,2));
if(fail||reprovadas.length)process.exitCode=1;
