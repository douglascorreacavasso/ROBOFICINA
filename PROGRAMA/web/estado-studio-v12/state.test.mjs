import test from 'node:test';import assert from 'node:assert/strict';
import {key,create,change,projects,sourceSummary,diff} from './state.mjs';
const id='8aaa2b3c-4aaa-4aaa-8aaa-8aaa2b3c4aaa';
const store=()=>{const d=new Map;return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
test('source scopes do not imply manufacturing',()=>{
 const m=sourceSummary('bmo');
 assert.equal(m.bom.length,3);assert.equal(m.manufacturingBom,null);
 assert.equal(sourceSummary('bmo_brux').bom,null);assert.equal(sourceSummary('bmo_brux').proof[0].scope,'lcd-fixture-only');
});
test('deep isolated editing, diff and append-only rollback',()=>{
 const s=store(),before=sourceSummary('bmo');const p=create(s,'bmo','Plano',id);
 const editor={name:'Plano 2',notes:'Nota',rows:[{name:'Papel',quantity:2}]};
 const v=change(s,id,1,editor);editor.rows[0].quantity=6;
 assert.equal(projects(s)[0].history[1].data.rows[0].quantity,2);
 assert.equal(diff(p.history[0].data,v.history[1].data).length,3);
 assert.throws(()=>change(s,id,1,editor));assert.throws(()=>change(s,id,2,null,2));
 const r=change(s,id,2,null,1);assert.equal(r.history.length,3);
 assert.equal(r.history.at(-1).data.name,'Plano');assert.equal(r.history[1].data.name,'Plano 2');assert.deepEqual(sourceSummary('bmo'),before);
});
test('bad existing storage and payload are not overwritten',()=>{
 const s=store();s.setItem(key,'{');assert.throws(()=>create(s,'bmo','ok',id));assert.equal(s.getItem(key),'{');
 const t=store();create(t,'bmo','ok',id);assert.throws(()=>change(t,id,1,{name:'X',notes:'',rows:[],mesh:'external'}));
 assert.equal(projects(t)[0].history.length,1);
});
