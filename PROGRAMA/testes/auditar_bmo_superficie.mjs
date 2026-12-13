// Audita as malhas BMO oficiais sem modificar vértices ou arquivos STL.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir=path.join(root,'web','modelos','bmo_oficial');
const medidas=JSON.parse(fs.readFileSync(path.join(dir,'_medidas.json'),'utf8'));
function auditar(j,medida){
  const p=Buffer.from(j.posicoes,'base64'),q=Buffer.from(j.indices,'base64');
  if(p.length!==j.n_vertices*12||q.length!==j.n_triangulos*12)throw Error('tamanho binário incompatível');
  const a=Array.from({length:p.length/4},(_,i)=>p.readFloatLE(i*4));
  const b=Array.from({length:q.length/4},(_,i)=>q.readUInt32LE(i*4));
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],weld=new Uint32Array(j.n_vertices),map=new Map(),edges=new Map();
  let invalid=0,deg=0,front=0,frontBad=0;
  for(let i=0;i<a.length;i+=3){const key=a.slice(i,i+3).map(v=>Math.round(v*10000)).join(',');if(!map.has(key))map.set(key,map.size);weld[i/3]=map.get(key);for(let k=0;k<3;k++){const v=a[i+k];if(!Number.isFinite(v))invalid++;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}}
  for(let i=0;i<b.length;i+=3){const [u,v,w]=b.slice(i,i+3);if(Math.max(u,v,w)>=j.n_vertices){invalid++;continue}const x=u*3,y=v*3,z=w*3,A=[a[y]-a[x],a[y+1]-a[x+1],a[y+2]-a[x+2]],B=[a[z]-a[x],a[z+1]-a[x+1],a[z+2]-a[x+2]],N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(Math.hypot(...N)<1e-9){deg++;continue}
    if(j.nome==='placa_frente'&&[a[x+2],a[y+2],a[z+2]].every(z=>Math.abs(z-27)<1e-4)){front++;if(N[2]<=0)frontBad++}
    const f=[weld[u],weld[v],weld[w]];for(let k=0;k<3;k++){const h=f[k],l=f[(k+1)%3],key=h<l?h+','+l:l+','+h,e=edges.get(key)||[0,0];e[0]++;e[1]+=h<l?1:-1;edges.set(key,e);}
  }
  const c=[...edges.values()],delta=Math.max(...min.map((v,k)=>Math.abs(v-medida.min[k])),...max.map((v,k)=>Math.abs(v-medida.max[k])));
  return {vertices:j.n_vertices,triangulos:j.n_triangulos,invalid,deg,front,frontBad,min,max,delta,abertas:c.filter(e=>e[0]===1).length,naoManifold:c.filter(e=>e[0]>2).length,orientacao:c.filter(e=>e[0]===2&&e[1]!==0).length};
}
const pecas={};for(const [nome,medida] of Object.entries(medidas))pecas[nome]=auditar(JSON.parse(fs.readFileSync(path.join(dir,nome+'.visor.json'),'utf8')),medida);
const reprovadas=Object.entries(pecas).filter(([,r])=>r.invalid||r.deg||r.frontBad||r.abertas||r.naoManifold||r.orientacao||r.delta>.01).map(([n])=>n);
console.log(JSON.stringify({criterio:'agrupamento a 0,0001 mm; degenerados excluídos da análise de arestas',pecas,reprovadas},null,2));
if(reprovadas.length)process.exitCode=1;
