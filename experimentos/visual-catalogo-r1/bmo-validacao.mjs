import fs from 'node:fs';import path from 'node:path';import{pathToFileURL}from'node:url';
const [topology,validator,original,candidate]=process.argv.slice(2);
const m=await import(pathToFileURL(topology).href),v=await import(pathToFileURL(validator).href);
const results=[];
for(const file of fs.readdirSync(candidate).filter(x=>x.endsWith('.visor.json'))){
 const p0=m.lerVisor(JSON.parse(fs.readFileSync(path.join(original,file),'utf8'))),p1=m.lerVisor(JSON.parse(fs.readFileSync(path.join(candidate,file),'utf8')));
 const a=m.repararMalha(p0.pos,p0.idx,{fecharTriangulosAte:0}),b=m.repararMalha(p1.pos,p1.idx,{fecharTriangulosAte:0});
 const sameTopology=p0.idx.length===p1.idx.length&&p0.idx.every((x,i)=>x===p1.idx[i]);
 results.push({part:file,baseline:a.antes,candidate:b.antes,sameTopology,baselineBounds:v.boundsFromPositions(p0.pos),candidateBounds:v.boundsFromPositions(p1.pos)});
}
console.log(JSON.stringify({parts:results,joints:'indeterminado_sem_medidas_de_furos_e_pinos',approvedPhysical:false},null,2));
