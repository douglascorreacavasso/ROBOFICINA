// Opt-in actual Hub host test: explicit source file, synthetic DOM and native data responses only.
import vm from 'node:vm';import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import * as U from './candidate/PROGRAMA/web/estudio/catalogo-unificado.mjs';
const source=process.argv[2];assert.ok(source,'pass exact candidate Hub source');
const hash=x=>createHash('sha256').update(x).digest('hex');
const nodes=new Map();const buttons=[];
class N{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.classList={toggle:()=>{}};this.style={};this.hidden=false;this.value='';this.textContent='';}
 append(...x){this.children.push(...x)}appendChild(x){this.append(x);return x}querySelector(q){if(q==='.cartoes'||q==='tbody')return this.grid; if(q.startsWith('#'))return nodes.get(q.slice(1));return null}
 querySelectorAll(){return []}setAttribute(){} addEventListener(){} removeEventListener(){}scrollIntoView(){}
 set innerHTML(s){this.html=s;for(const [,id] of s.matchAll(/id="([^"]+)"/g))if(!nodes.has(id))nodes.set(id,new N('control'));if(this.tag==='ls'||this===nodes.get('ls'))this.grid=new N('grid');}
 get innerHTML(){return this.html||''}}
global.document={createElement:t=>new N(t)};
const root=new N('root');const doc=global.document;let opened=0,saves=0,modal=0,acervoReads=0;
const names=Array.from({length:25},(_,i)=>'Robo '+i);const acervo={fichas:names.map(nome=>({id:'robodk-'+hash(nome),sha256:hash(nome),nome,formato:'robot'}))};
const docs=Array.from({length:19},(_,i)=>({id:'ref-'+i,nome:'Estudo '+i,grupo:'fixture',origem:'fixture'}));
const sets=Array.from({length:4},(_,i)=>({referencia:docs[i].id,shaPacote:hash(docs[i].id)}));
const projects=sets.map((s,i)=>({id:'imp'+s.shaPacote.slice(0,24),nome:'Projeto '+i,tipo:'robo',desc:'fixture',atualizado:'2027-01-01'}));
projects.push(...['Gato sentado','CyberDuck','Projeto independente'].map((nome,i)=>({id:'fixture-project-'+i,nome,tipo:'robo',desc:'fixture',atualizado:'2027-01-01'})));
const api=async(path,body)=>{assert.equal(path,'/api/estado/ler');return {estado:body.slot==='acervo_robodk'?(acervoReads++,acervo):{conjuntos:sets}}};
const $=(q,r)=>r?.querySelector(q)||nodes.get(q.slice(1));const $$=()=>[];
const pj={CATALOGO:[],fichaRapida:()=>{},LOCO:{},indice:{projetos:projects,favoritos:[]},versoesDe:()=>[],guardarIndice:()=>saves++};
const sandbox=vm.createContext({document:doc,fetch:async()=>({ok:false}),console});
const synth=o=>new vm.SyntheticModule(Object.keys(o),function(){for(const [k,v] of Object.entries(o))this.setExport(k,v)},{context:sandbox});
const op={...U,projetar:(a,s,p)=>U.projetar(a,s,p,docs)};
const mods={
 './base.js':synth({$, $$,ic:()=>'',esc:s=>String(s??''),num:n=>n,avisar:()=>{},janela:()=>{modal++;return{el:{querySelector:()=>new N('modal')}}},confirmar:()=>{},menu:()=>{},escolherArquivos:()=>{},salvar:()=>saves++,arquivoSeguro:x=>x,api,NIVEL:10}),
 './nucleo.js':synth({E:{rodape:()=>{},abrirProjeto:()=>opened++,abrirCatalogo:()=>opened++}}),'./projeto.js':synth(pj),
 './acervo_robodk.js':synth({abrir:async(el,opt)=>{assert.equal(opt.semRobos,true);assert.equal(opt.acervo,acervo);return{count:66,setQuery:()=>{}}}}),
 './catalogo-unificado.mjs':synth(op),'./importar.js':synth({importarArquivos:()=>assert.fail('import not requested')}),'./documento.js':synth({feitos:async()=>new Set(),abrir:()=>{}})};
const mod=new vm.SourceTextModule(fs.readFileSync(source,'utf8'),{context:sandbox});await mod.link(k=>mods[k]);await mod.evaluate();await mod.namespace.abrir(root);
const list=nodes.get('ls');assert.equal(list.grid.children.length,40);assert.ok(nodes.get('qt').textContent.includes('47 resultados (40 referências)'));assert.equal(acervoReads,1);console.log('PASS actual Hub host: 7 active projects, 25 RoboDK, 15 document cards, 4 linked docs in projection; one acervo query');
nodes.get('bq').oninput({target:{value:'Robo 24'}});assert.equal(list.grid.children.length,1);assert.equal(list.grid.children[0].children[0].textContent,'Robo 24');console.log('PASS actual Hub global search filters reference');
list.grid.children[0].children.find(x=>x.tag==='button').onclick();assert.equal(modal,1);assert.equal(opened,0);assert.equal(saves,0);console.log('PASS reference modal not project open/write');
nodes.get('bq').oninput({target:{value:'Gato sentado'}});assert.equal(list.grid.children.length,0);assert.ok(list.innerHTML.includes('Gato sentado'));console.log('PASS existing seated project stays in native local cards');
