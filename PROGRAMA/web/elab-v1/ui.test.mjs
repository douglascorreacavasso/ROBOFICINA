import {test} from 'node:test';
import assert from 'node:assert/strict';
function el(tag,namespaceURI){return {tag,namespaceURI,children:[],textContent:'',append(x){this.children.push(x)},setAttribute(){},addEventListener(k,f){this[k]=f},get valueAsNumber(){return Number(this.value)}}}
const collect=(x,tag)=>[...(x.tag===tag?[x]:[]),...x.children.flatMap(c=>collect(c,tag))];
test('DOM headless E-Lab, M4 and M5 rendering and controls',async()=>{
 for(const mesa of ['elab','4','5']){
  const desk=el('main'); globalThis.location={search:'?mesa='+mesa};
  globalThis.document={querySelector:()=>desk,querySelectorAll:()=>[],createElement:tag=>el(tag),createElementNS:(ns,tag)=>el(tag,ns)};
  await import('./ui.mjs?mesa='+mesa);
  assert.ok(collect(desk,'h1')[0].textContent.length>5);
  if(mesa==='5'){const slider=collect(desk,'input')[0];slider.value='2';slider.input();assert.ok(collect(desk,'p').some(p=>p.textContent.includes('2 s')));}
  else{
   const buttons=collect(desk,'button');buttons[0].onclick();assert.match(collect(desk,'pre')[0].textContent,/"nodeV": 2.5/);
   buttons[1].onclick();assert.ok(collect(desk,'p').some(p=>p.textContent.includes('"classificacao"')||p.textContent.includes('divergente')));
  }
 }
});
