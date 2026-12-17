import * as m from '../web/malha_topologia_v5.js';
function testar(m){
 const p=new Float32Array([0,0,0,.1,0,0,0,.1,0,0,0,.1]),closed=[0,2,1,0,1,3,0,3,2,1,2,3],bad=[0,1,2,...closed.slice(3),0,0,1,0,1,3];
 const out=m.repararMalha(p,new Uint32Array(bad)),hole=m.repararMalha(p,new Uint32Array(closed.slice(0,9)),{fecharTriangulosAte:1}),open=m.repararMalha(p,new Uint32Array(closed.slice(0,9))),non=m.repararMalha(new Float32Array([...p,0,0,-1]),new Uint32Array([...closed,0,1,4]));
 let invalid=false;try{m.repararMalha(p,new Uint32Array([0,1,9]));}catch{invalid=true;}
 const checks=[['degenerada/duplicada',out.antes.degeneradas===1&&out.antes.duplicadas===1],['orientação',out.aprovadoTopologia&&out.depois.faces===4&&out.invertidas>0],['fechamento explícito',hole.fechadas===1&&hole.aprovadoTopologia],['não fecha por padrão',open.fechadas===0&&open.depois.arestasAbertas===3&&!open.aprovadoTopologia],['não manifold',non.depois.arestasNaoManifold>0&&!non.aprovadoTopologia],['índice inválido',invalid],['base64',m.enc64(m.dec64(m.enc64(p)))===m.enc64(p)],['original preservado',bad.length===18&&p.length===12]];
 return {ok:checks.filter(x=>x[1]).length,fail:checks.filter(x=>!x[1]).length,checks};
}
const r=testar(m);console.log(JSON.stringify(r,null,2));if(r.fail)process.exitCode=1;
