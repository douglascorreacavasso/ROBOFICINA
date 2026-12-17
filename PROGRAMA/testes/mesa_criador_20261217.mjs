import {readFileSync} from 'node:fs';
function bateria(fonte){
 const m=new Function(fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn {PADRAO,aplicarPedido,validarVisorIA};')();
 const casos=[
  ['sem rodas',{locomocao:'rodas'},{locomocao:'fixo'}],
  ['sem rodas',{locomocao:'pernas'},{locomocao:'pernas'}],
  ['rodas, não pernas',{}, {locomocao:'rodas'}],
  ['quero rodas e sem braços',{}, {locomocao:'rodas',bracos:false}],
  ['rodas maiores',{locomocao:'rodas'}, {largura:70,alturaCabeca:60,locomocao:'rodas'}],
  ['sem base',{locomocao:'base'},{locomocao:'fixo'}],
  ['sem antena',{orelhas:'antena'},{orelhas:'nenhuma'}],
  ['cabeça não redonda',{cabeca:'caixa'},{cabeca:'caixa'}],
  ['cabeça maior',{}, {largura:84,alturaCabeca:72}],
  ['cor verde-água',{}, {cor:'#62d2bd'}],
  ['não quero rodas',{}, {locomocao:'pernas'}],
  ['corpo grande',{}, {corpo:'grande'}],
  ['sem fones',{orelhas:'fones'},{orelhas:'nenhuma'}]
 ];
 let ok=0,fail=0,detalhes=[];
 const add=(nome,passou)=>{passou?ok++:fail++;detalhes.push({nome,passou});};
 for(const [nome,ini,esp] of casos){const p={...m.PADRAO,...ini};m.aplicarPedido(p,nome);add(nome,Object.entries(esp).every(([k,v])=>p[k]===v));}
 const enc=a=>Array.from(new Uint8Array(a.buffer),v=>String.fromCharCode(v)).join('');
 for(const [nome,pos,idx,esperado] of [
  ['malha válida',[0,0,0,1,0,0,0,1,0],[0,1,2],true],
  ['índices repetidos',[0,0,0,1,0,0,0,1,0],[0,0,2],false],
  ['colinear',[0,0,0,1,0,0,2,0,0],[0,1,2],false],
  ['coordenada excessiva',[0,0,0,1e38,0,0,0,1,0],[0,1,2],false],
  ['índice inválido',[0,0,0,1,0,0,0,1,0],[0,1,3],false],
  ['coordenada NaN',[0,0,0,1,0,0,0,NaN,0],[0,1,2],false],
  ['malha pequena válida',[0,0,0,.001,0,0,0,.001,0],[0,1,2],true],
 ]){let aceita=true;try{m.validarVisorIA({posicoes:enc(new Float32Array(pos)),indices:enc(new Uint32Array(idx))},s=>s);}catch{aceita=false;}add(nome,aceita===esperado);}
 return {ok,fail,detalhes};
}
const r=bateria(readFileSync(new URL('../web/criador.js',import.meta.url),'utf8'));
console.log(JSON.stringify(r,null,2));if(r.fail)process.exitCode=1;
