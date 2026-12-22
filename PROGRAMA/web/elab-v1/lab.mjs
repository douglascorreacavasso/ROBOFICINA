export const FIXTURE=Object.freeze({kind:'virtual-resistor-series',volts:5,r1:1000,r2:1000,wire:'ciano'});
export function solve(c){
 const bad=(reason)=>({status:'desconhecida',reason,values:null,engine:'nenhum'});
 if(!c||c.kind!==FIXTURE.kind||!['ciano','ambar','violeta'].includes(c.wire))return bad('fixture ou cor inválida');
 if(!Number.isFinite(c.volts)||c.volts<0||c.volts>5||![c.r1,c.r2].every(x=>Number.isFinite(x)&&x>=100&&x<=100000))return bad('fora da faixa da fixture: 0–5 V e 100–100000 Ω');
 const a=c.volts/(c.r1+c.r2); const node=a*c.r2;
 return {status:'inferida',engine:'analitico-dc-serie',reason:'modelo ideal sintético; não é SPICE',values:{currentMa:1000*a,nodeV:node,voltageR1:c.volts-node,powerR1Mw:1000*a*a*c.r1,powerR2Mw:1000*a*a*c.r2}};
}
export function comparePlayback(c,sample){
 const model=solve(c);
 if(model.values===null||!sample||sample.source!=='virtual-fixture-generated'||!Number.isFinite(sample.nodeV)||sample.nodeV<0||sample.nodeV>5)return {status:'desconhecida',reason:'sem amostra sintética verificável'};
 const deviation=sample.nodeV-model.values.nodeV;
 return {status:'observada',source:'reprodução sintética',deviation,classification:Math.abs(deviation)<=.05?'coerente':'divergente',reason:'não identifica componente real; divergência não prova causa'};
}
export function benchSummary(project){
 const p=project&&typeof project==='object'?project:{};
 return {name:typeof p.nome==='string'?p.nome:typeof p.name==='string'?p.name:'Sem projeto selecionado',
   revision:typeof p.revision==='string'?p.revision:null, mesh:p.mesh?'referência registrada':'desconhecida',
   layout:'desconhecida',erc:'desconhecida',timeline:'apresentação sintética',firmware:'não avaliado'};
}
