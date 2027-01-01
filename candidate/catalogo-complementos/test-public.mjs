import test from 'node:test';import assert from 'node:assert/strict';
import {projetarComplementos,selecionarPrincipais,painelComplementos,anexarComplementos} from './catalogo-complementos.mjs';
const c=[
{id:'dog-reference',nome:'Quadrúpede de exemplo - estudo visual',complementoDe:'dog-main',papelCatalogo:'referencia_complementar',tipoReferencia:'captura_virtual'},
{id:'dog-main',nome:'Quadrúpede de exemplo · patas e tração'},
{id:'dancer-reference',nome:'Humanoide de exemplo - referência',complementoDe:'dancer-main',papelCatalogo:'referencia_complementar',tipoReferencia:'captura_virtual'},
{id:'dancer-main',nome:'Humanoide · eixos'},
{id:'donor',nome:'Doador separado de exemplo'},
{id:'other',nome:'Quadrúpede de exemplo · patas e tração'} // similar name must not hide a real project
];
const dims=[[500,410,490,170],[440,740,690,350],[60,20,210,110],[120,30,200,160],[25,20,15,8],[1,2,3,4]];
const f=c.map((r,i)=>({id:r.id,nome:r.nome,palavras:r.nome,med:{l:dims[i][0],p:dims[i][1],a:dims[i][2]},pecas:dims[i][3],g:{},at:{servos:i}}));
const proj=()=>projetarComplementos(c,f);
test('two pairs become two canonical cards, donor/other remain',()=>assert.deepEqual(proj().principais.map(r=>r.id),['dog-main','dancer-main','donor','other']));
test('document/reference distinct and preserves dims/count independently',()=>{const p=proj();assert.equal(p.links.get('dog-main')[0].ficha.pecas,170);assert.equal(p.principais[0].pecas,350);assert.equal(p.links.get('dancer-main')[0].ficha.med.a,210);assert.equal(p.principais[1].med.a,200)});
test('search solely reference text finds principal only',()=>assert.deepEqual(selecionarPrincipais(proj(),()=>true,'estudo visual').map(r=>r.id),['dog-main']));
test('accent/case/mixed primary and supplemental word search',()=>assert.deepEqual(selecionarPrincipais(proj(),()=>true,'HUMANOIDE exemplo eixos').map(r=>r.id),['dancer-main']));
test('technical filters evaluate only principal',()=>assert.equal(selecionarPrincipais(proj(),r=>r.at.servos===0,'estudo visual').length,0));
test('no auto merge by same title',()=>assert.ok(proj().principais.some(r=>r.id==='other')));
test('missing target leaves reference visible',()=>{const p=projetarComplementos(c.filter(r=>r.id!=='dog-main'),f.filter(r=>r.id!=='dog-main'));assert.ok(p.principais.some(r=>r.id==='dog-reference'));assert.ok(p.unresolved.includes('dog-reference'))});
test('cycle and nested chain never hide',()=>{const rows=[{id:'a',papelCatalogo:'referencia_complementar',complementoDe:'b'},{id:'b',papelCatalogo:'referencia_complementar',complementoDe:'a'}];const p=projetarComplementos(rows,rows);assert.equal(p.principais.length,2)});
test('ambiguous duplicate id fails closed',()=>{const p=projetarComplementos([...c,c[1]],f);assert.ok(p.principais.some(r=>r.id==='dog-reference'));assert.ok(p.unresolved.includes('dog-reference'))});
test('reference marker mandatory',()=>{const rows=[{...c[0],papelCatalogo:'donor'},...c.slice(1)];assert.ok(projetarComplementos(rows,f).principais.some(r=>r.id==='dog-reference'))});
test('projection does not mutate either native input',()=>{const before=JSON.stringify([c,f]);proj();assert.equal(JSON.stringify([c,f]),before)});
class N{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';}append(...e){this.children.push(...e);} }
global.document={createElement:tag=>new N(tag)};
test('actual panel buttons route separately, no geometry operation',()=>{const calls=[],refs=proj().links.get('dog-main');const panel=painelComplementos(refs,{abrir:id=>calls.push(['view',id]),documento:id=>calls.push(['doc',id]),evidencia:id=>calls.push(['evidence',id])});assert.equal(panel.tag,'details');const row=panel.children.at(-1);assert.equal(row.dataset.ref,'dog-reference');for(const b of row.children.filter(n=>n.tag==='button'))b.onclick({stopPropagation(){}});assert.deepEqual(calls,[['view','dog-reference'],['doc','dog-reference'],['evidence','dog-reference']]);assert.ok(row.children.some(n=>n.textContent.includes('170 peças')));assert.ok(!row.children.some(n=>n.textContent.includes('350 peças')));});
test('card/table mount exactly one details per primary even with duplicate buttons',()=>{const target=new N('cell');const card={querySelector:q=>q==='td'?target:null};const b={dataset:{ab:'c:dog-main'},closest:()=>card};const root={querySelectorAll:()=>[b,b,{dataset:{ab:'c:dog-reference'},closest:()=>card}]};const mounted=anexarComplementos(root,proj(),{});assert.equal(mounted.size,1);assert.equal(target.children.length,1)});
