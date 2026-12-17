// Benchmark manual isolado: comparar duas versões de app.js e bmo_agente.js.
// O relatório R1 guarda amostras observadas com os commits exatos; não mede áudio.
import {readFileSync} from 'node:fs';
const [appAntes,bmoAntes,appDepois,bmoDepois]=process.argv.slice(2);
if(!bmoDepois)throw Error('Uso: node benchmark_bmo_v5.mjs app_antes.js bmo_antes.js app_depois.js bmo_depois.js');
function ciclo(ap,bp){
 const b=readFileSync(bp,'utf8'),s=readFileSync(ap,'utf8');
 const m=new Function(b.replace(/^export /gm,'')+'\nreturn {AgenteBMO,Memoria,EXPRESSAO_DO_ESTADO,TEXTOS};')();
 const a=s.indexOf('  async cicloBmo(a, texto'),z=s.indexOf('  abrirJogoBmo',a);
 return new Function('AgenteBMO','Memoria','EXPRESSAO_DO_ESTADO','TEXTOS_BMO','ator','ator2','guardarTudo','return ({'+s.slice(a,z).trim().replace(/,$/,'')+'}).cicloBmo;')(m.AgenteBMO,m.Memoria,m.EXPRESSAO_DO_ESTADO,m.TEXTOS,null,null,()=>{});
}
const pares=[['before',ciclo(appAntes,bmoAntes)],['after',ciclo(appDepois,bmoDepois)]],stats={before:[],after:[]};
for(let i=0;i<3;i++)for(const [label,run] of pares){
 const inicio=Date.now();let firstMs=null;
 const a={token:0,expr(){},voz:{bipes(){}},esperar:ms=>new Promise(r=>setTimeout(r,ms)),falar:async s=>{if(s.includes('Resposta completa'))firstMs=Date.now()-inicio;}};
 await run(a,'Resposta completa. Mais uma frase','oi');
 stats[label].push({firstMs,totalMs:Date.now()-inicio});
}
console.log(JSON.stringify(stats,null,2));
