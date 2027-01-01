// Minimal DOM contract; no WebView2, no external render. Actual module event handlers.
import assert from 'node:assert/strict';import {mountMovementFactory} from '../candidate/PROGRAMA/web/estudio/motion-factory/native-panel.mjs';
class El{
 constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.attr={};this.dataset={};this.value='';this.textContent='';this.handlers={};}
 append(...nodes){this.children.push(...nodes);if(this.tag==='select'&&!this.value&&nodes[0]?.tag==='option')this.value=nodes[0].value}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attr[k]=v}
 addEventListener(k,v){this.handlers[k]=v}
 querySelector(q){return this.walk().find(x=>q==='[data-movement-factory="r76"]'&&x.dataset.movementFactory==='r76')||null}
 walk(){return [this,...this.children.flatMap(x=>x.walk?x.walk():[])]}
}
const doc={createElement:t=>new El(t,doc)},host=new El('div',doc);
let calls=0;const api=(path,q)=>{calls++;assert.equal(path,'/api/oficina/grafo_estudos');return {schema:'roboficina.design-conhecimento/1',estado:'consultado',revisao:'ativo',aplicacao_automatica:false,feedback_alterado:false,grafo_alterado:false,fisico:false,sha256:'b'.repeat(64),regras:[{id:'design_envelope',descricao:'curso e eixo',nivel:'documental',nao_e_aprovacao:true,referencias_total:1,referencias:[{fonte:'Engrenagens fixture',hash:'a'.repeat(64),localizador:{paginas:[1]}}]}]}};
const panel=mountMovementFactory(host,{api,projectId:'fixture-cat'});assert.equal(host.children.length,1);assert.equal(mountMovementFactory(host,{api,projectId:'fixture-cat'}),panel);console.log('PASS same native host and no duplicate panel');
const lookup=label=>panel.walk().find(x=>x.attr['aria-label']===label),button=panel.walk().find(x=>x.tag==='button'&&x.textContent==='Consultar grafo e comparar alternativas'),status=panel.walk().find(x=>x.attr.role==='status');
assert.equal(calls,0);await button.onclick();assert.equal(calls,0);assert(status.textContent.startsWith('HOLD:'));console.log('PASS incomplete finite target no graph call');
lookup('Movimento desejado').value='continuous';await button.onclick();assert.equal(calls,2);assert(status.textContent.includes('sem atuador dimensionado'));assert.equal(panel.walk().filter(x=>x.tag==='summary').length,7);assert(panel.walk().some(x=>x.textContent==='Came e seguidor — rejected'));console.log('PASS continuous request graph + seven alternative cards; cam rejected');
lookup('Unidade dos ângulos').handlers.change();assert.equal(panel.walk().filter(x=>x.tag==='summary').length,0);console.log('PASS changed input invalidates stale proposal');
