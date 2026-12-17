import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as m from '../web/malha_topologia_v5.js';
const args=process.argv.slice(2),entrada=path.resolve(args.find(x=>!x.startsWith('--'))||path.join(path.dirname(fileURLToPath(import.meta.url)),'../web/modelos'));
const dest=args.find(x=>x.startsWith('--candidatos='))?.split('=')[1],fechamento=Number(args.find(x=>x.startsWith('--fechar-triangulos-mm='))?.split('=')[1]||0);
function listar(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?listar(path.join(d,x.name)):x.name.endsWith('.visor.json')?[path.join(d,x.name)]:[]);}
if(dest&&(path.resolve(dest)===entrada||path.resolve(dest).startsWith(entrada+path.sep)))throw Error('Candidatos devem ficar fora das originais');
const rel=[];for(const p of listar(entrada)){const arquivo=path.relative(entrada,p);try{const j=JSON.parse(fs.readFileSync(p,'utf8')),v=m.lerVisor(j),r=m.repararMalha(v.pos,v.idx,{fecharTriangulosAte:fechamento}),{pos,idx,...res}=r;rel.push({arquivo,...res});if(dest&&r.depois&&(r.antes.degeneradas||r.antes.duplicadas||r.invertidas||r.fechadas)){const out=path.join(path.resolve(dest),arquivo);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({nome:j.nome,n_vertices:pos.length/3,n_triangulos:idx.length/3,posicoes:m.enc64(pos),indices:m.enc64(idx),fonte:'Candidato diagnóstico; original preservado',auditoria:res}),{flag:'wx'});}}catch(e){rel.push({arquivo,erro:String(e.message)});}}
console.log(JSON.stringify({entrada,escopo:'topologia do visor; não fabricação',pecas:rel},null,2));if(rel.some(x=>x.erro))process.exitCode=1;
