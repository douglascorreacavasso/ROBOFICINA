import * as m from '../web/estado_robos.js';
async function testar(m){
 let ok=0,fail=0;const t=(n,v)=>{if(v)ok++;else fail++;return {n,ok:!!v};};const casos=[];
 const ator=(lugar,n)=>({R:{id:'eilik'},lugarPersistente:lugar,emocao:{exportar:()=>({n})},conversa:{exportar:()=>({nome:n})},estado:{n}});
 const e=m.importarEstados({eilik:{conversa:{nome:'legado'}}});
 casos.push(t('estado legado',m.lerAtor(e,'eilik','principal').conversa.nome==='legado'));
 const a=ator('principal','A'),b=ator('secundario','B');
 m.guardarAtor(e,a);m.guardarAtor(e,b);
 casos.push(t('mesmo modelo separado',m.lerAtor(e,'eilik','principal').conversa.nome==='A'&&m.lerAtor(e,'eilik','secundario').conversa.nome==='B'));
 a.estado.n='alterado';casos.push(t('snapshot independente',m.lerAtor(e,'eilik','principal').estado.n==='A'));
 const copia=m.lerAtor(e,'eilik','secundario');copia.estado.n='C';casos.push(t('leitura não altera salvo',m.lerAtor(e,'eilik','secundario').estado.n==='B'));
 const imp=m.importarEstados(JSON.parse('{"__proto__":{"x":1},"constructor":{"x":1},"eilik":{"estado":{}}}'));
 casos.push(t('chaves reservadas ignoradas',Object.keys(imp).length===1&&Object.keys(imp)[0]==='eilik'));
 let rejeitou=false;try{m.chaveEstado('../a');}catch{rejeitou=true;}casos.push(t('chave inválida',rejeitou));
 let soltar,gravados=[];const gravar=m.gravadorSerial(async d=>{gravados.push(d.n);if(d.n===1)await new Promise(r=>{soltar=r;});});
 const p=gravar({n:1});await Promise.resolve();const q=gravar({n:2});gravar({n:3});soltar();await Promise.all([p,q]);
 casos.push(t('ordem e coalescência',JSON.stringify(gravados)==='[1,3]'));
 let erro=false,falha=true;const outro=m.gravadorSerial(async()=>{if(falha)throw Error('simulado');});
 try{await outro({n:1});}catch{erro=true;}falha=false;await outro({n:2});casos.push(t('nova tentativa após falha',erro));
 return {ok,fail,casos};
}
const r=await testar(m);console.log(JSON.stringify(r,null,2));if(r.fail)process.exitCode=1;
