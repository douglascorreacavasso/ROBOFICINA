import test from 'node:test';import assert from 'node:assert/strict';
import {installNativeAssistedScanner} from './r75/native-scanner.mjs';
import {sha,extra,pkg} from './foco-estudo-local.mjs';
class Element{
 constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this.value='';this.handlers={};this.attributes={};this.isConnected=true;this.checked=false}
 append(...children){for(const c of children){if(c && typeof c==='object'){c.parent=this;this.children.push(c);if(this.tagName==='select'&&c.tagName==='option'&&this.children.length===1)this.value=c.value}}}
 setAttribute(k,v){this.attributes[k]=v}addEventListener(e,f){this.handlers[e]=f}
 querySelector(s){const m=s.match(/^\[data-([a-z-]+)(?:="([^"]+)")?\]$/);if(!m)return null;const k=m[1].replace(/-([a-z])/g,(_,x)=>x.toUpperCase());return find(this,x=>k in x.dataset&&(m[2]===undefined||x.dataset[k]===m[2]))[0]||null}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
}
function find(n,f){return [ ...(f(n)?[n]:[]), ...n.children.flatMap(x=>find(x,f)) ]}
const doc={createElement:t=>new Element(t,doc),createTextNode:s=>s};
const mesh=(s,name,index)=>({shaOrigem:s,nome:name,triangulos:4,arquivo:'projetos/malhas/testcat01_'+index+'.stl'});
const base=()=>({id:'testcat01',nome:'Synthetic fixture',importado:{estudo:true,zParaCima:true,proveniencia:{privado:true,shaPacote:pkg},malhas:[mesh(extra,'extra synthetic',0),mesh(sha,'main synthetic',1)]}});
const receipt={schema:'roboficina.robocat-adapted-review/1',mechanics_validated:false,active_variant:'seated',evidence:{seated:{project_id:'testcat01'},extended:{project_id:'donor'}}};
function fixture(project=base(),r=receipt,connected=true){const host=new Element('div',doc);host.isConnected=connected;let reads=0,globalReads=0;const PJ={carregarIndice:async()=>{globalReads++;throw Error('global index must remain untouched')},lerProjeto:async()=>{reads++;return project},indice:{projetos:[]}};let slots=0;const api=async(path,data)=>{assert.equal(path,'/api/estado/ler');assert.equal(data.slot,'projetos');slots++;return {estado:{projetos:[{id:project.id}]}}};return {host,PJ,stats:()=>({reads,globalReads,slots}),run:()=>installNativeAssistedScanner(host,{receipt:r,projectId:project.id,importNative:async()=>({PJ,CAD:{iniciarCAD:async()=>{throw Error('no kernel invocation merely mounting')}},T:{},api})})}}
test('native fixture mounted inside existing host, only main choice, preserved original cut + repair controls',async()=>{const f=fixture(),p=await f.run();assert.equal(p.parent,f.host);assert.equal(p.dataset.nativeAssist,'r75');const choose=find(p,x=>x.attributes['aria-label']==='Malha base a pré-visualizar')[0];assert.equal(choose.children.length,1);assert.equal(choose.value,'1');assert.ok(p.querySelector('[data-assisted-cut="r75"]'));assert.ok(p.querySelector('[data-paired-flaps-preview]'));assert.deepEqual(f.stats(),{reads:1,globalReads:0,slots:1});assert.equal(await f.run(),p);assert.equal(f.host.children.length,1);
 const stale=new Element('div',doc);stale.dataset.nativeRepairViewer='r1';let disposed=false;stale.disposeNativePreview=()=>disposed=true;const previewHost=p.children.find(x=>x.tagName==='div');previewHost.append(stale);choose.handlers.change();assert.equal(disposed,true);assert.equal(previewHost.children.includes(stale),false);
});
test('absent focus/refused donor/host closed/mismatched inventory cannot mount',async()=>{
 const absent=base();absent.id='notplan01';const rr={...receipt,evidence:{...receipt.evidence,seated:{project_id:'notplan01'}}};const fa=fixture(absent,rr);await assert.rejects(fa.run(),/plano de foco/);assert.equal(fa.host.children.length,0);
 const fb=fixture(base(),{...receipt,active_variant:'extended'});await assert.rejects(fb.run(),/sentado/);assert.equal(fb.host.children.length,0);
 const fc=fixture(base(),receipt,false);await assert.rejects(fc.run(),/bancada foi fechada/);assert.equal(fc.host.children.length,0);
 const changed=base();changed.importado.malhas[1].triangulos=5;const fd=fixture(changed);await assert.rejects(fd.run(),/divergente/);assert.equal(fd.host.children.length,0)
});
test('DOM selection cannot bypass principal; stale native metadata is denied before fetch',async()=>{
 const project=base(),f=fixture(project),p=await f.run();
 const byLabel=(r,l)=>find(r,x=>x.attributes['aria-label']===l)[0];
 const select=byLabel(p,'Malha base a pré-visualizar'),scale=byLabel(p,'Escala física confirmada em milímetros por unidade'),basis=byLabel(p,'Fonte da escala');
 scale.value='1';basis.value='synthetic measured fixture';const confirm=find(p,x=>x.type==='checkbox')[0];confirm.checked=true;
 const cut=p.querySelector('[data-assisted-cut="r75"]'),off=byLabel(cut,'Distância do plano ao ponto zero, em mm');off.value='0';
 const cb=find(cut,x=>x.tagName==='button')[0],msg=find(cut,x=>x.attributes.role==='status')[0];
 select.value='0';await cb.onclick();assert.match(msg.textContent,/fora da malha principal/);assert.equal(f.stats().reads,1);
 const repair=p.querySelector('[data-paired-flaps-preview]'),budget=byLabel(repair,'Limite superior de desvio de superfície em mm');budget.value='1';find(repair,x=>x.type==='checkbox')[0].checked=true;
 const rb=find(repair,x=>x.tagName==='button')[0],rm=find(repair,x=>x.attributes.role==='status')[0];await rb.onclick();assert.match(rm.textContent,/fora da malha principal/);assert.equal(f.stats().reads,1);
 select.value='1';project.importado.malhas[1].triangulos=5;await cb.onclick();assert.match(msg.textContent,/divergente/);assert.deepEqual(f.stats(),{reads:2,globalReads:0,slots:2})
});
