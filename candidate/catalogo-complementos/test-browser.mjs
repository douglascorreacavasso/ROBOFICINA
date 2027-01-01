import {createRequire} from 'node:module';
import fs from 'node:fs';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const code=fs.readFileSync(new URL('./catalogo-complementos.mjs',import.meta.url),'utf8');
const host=`import {projetarComplementos,selecionarPrincipais,anexarComplementos} from './catalogo-complementos.mjs';
const rows=[
{id:'a-ref',nome:'Referência Alfa estudo visual',complementoDe:'a-main',papelCatalogo:'referencia_complementar',tipoReferencia:'captura_virtual'},
{id:'a-main',nome:'Projeto Alfa editável'},
{id:'b-ref',nome:'Referência Beta desenho',complementoDe:'b-main',papelCatalogo:'referencia_complementar',tipoReferencia:'captura_virtual'},
{id:'b-main',nome:'Projeto Beta editável'},
{id:'donor',nome:'Doador físico independente'}];
const f=rows.map((x,i)=>({...x,palavras:x.nome,med:{l:100+i,p:200+i,a:300+i},pecas:10+i}));
const p=projetarComplementos(rows,f),root=document.querySelector('#list');
let table=false; window.calls=[];
function render(){
 root.replaceChildren();
 const target=document.createElement(table?'tbody':'div');root.append(target);
 for(const r of selecionarPrincipais(p,()=>true,document.querySelector('#q').value)){
  const a=document.createElement(table?'tr':'article');
  const cell=document.createElement(table?'td':'div');a.append(cell);
  const h=document.createElement('h3');h.textContent=r.nome;cell.append(h);
  const b=document.createElement('button');b.dataset.ab='c:'+r.id;b.textContent='Abrir projeto';b.onclick=()=>window.calls.push(['main',r.id]);cell.append(b);target.append(a);
 }
 anexarComplementos(root,p,{abrir:id=>window.calls.push(['ref',id]),documento:id=>window.calls.push(['doc',id]),evidencia:id=>window.calls.push(['evidence',id])});
}
document.querySelector('#q').oninput=render;document.querySelector('#table').onclick=()=>{table=!table;render()};render();window.ready=true;
`;
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://fixture.invalid/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')await route.fulfill({contentType:'text/html',body:'<input id="q"><button id="table">Tabela</button><div id="list"></div><script type="module" src="/host.js"></script>'});
  else if(path==='/host.js')await route.fulfill({contentType:'text/javascript',body:host});
  else if(path==='/catalogo-complementos.mjs')await route.fulfill({contentType:'text/javascript',body:code});
  else await route.fulfill({status:404});
 });
 await page.goto('http://fixture.invalid/');await page.waitForFunction(()=>window.ready===true);
 assert.equal(await page.locator('article').count(),3);
 assert.equal(await page.locator('article details').count(),2);
 assert.equal(await page.locator('[data-ab="c:a-ref"]').count(),0);
 await page.locator('#q').fill('estudo visual');assert.equal(await page.locator('article').count(),1);
 await page.locator('summary').click();
 assert.ok(await page.getByText('Referência Alfa estudo visual',{exact:true}).isVisible());
 await page.getByRole('button',{name:'Abrir referência separada'}).click();
 await page.getByRole('button',{name:'Documento da referência'}).click();
 await page.getByRole('button',{name:'Consultar evidência virtual'}).click();
 assert.deepEqual(await page.evaluate(()=>window.calls),[['ref','a-ref'],['doc','a-ref'],['evidence','a-ref']]);
 await page.locator('#q').fill('Referência Beta');await page.locator('#table').click();
 assert.equal(await page.locator('tr').count(),1);assert.equal(await page.locator('tr details').count(),1);
 await page.locator('summary').click();await page.getByRole('button',{name:'Abrir referência separada'}).click();
 assert.deepEqual(await page.evaluate(()=>window.calls),[['ref','a-ref'],['doc','a-ref'],['evidence','a-ref'],['ref','b-ref']]);
 await page.locator('#q').fill('');assert.equal(await page.locator('tr').count(),3);assert.deepEqual(errors,[]);
 console.log('PASS real Chromium synthetic host; two grouped pairs, donor preserved, supplementary search and separate reference/doc/evidence controls, card/table no ghost rows.');
}finally{await browser.close();}
