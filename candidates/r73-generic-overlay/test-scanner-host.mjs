// Opt-in integration test: reads only one explicitly supplied transformed source file.
// No private receipt, images, model, network or data. Native API responses are synthetic.
import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';
import {resolveStudy,verifyStudyReceipt} from './candidate/PROGRAMA/web/estudio/r75/native-study-identity.mjs';
import {buildCatKinematicPlan,renderCatPlanInExistingScanner} from './candidate/PROGRAMA/web/estudio/r75/kinematic-plan.mjs';
const source=process.argv[2];assert.ok(source,'pass explicit transformed fixture source');
class El{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this.style={};this.attr={};this.value='';this.textContent='';this.isConnected=true;}append(...ns){for(const n of ns)if(n&&typeof n==='object')n.parent=this;this.children.push(...ns)}replaceChildren(...n){this.children=n}remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}setAttribute(k,v){this.attr[k]=v}addEventListener(k,v){this[k]=v}walk(){return [this,...this.children.flatMap(x=>x?.walk?x.walk():[])]}querySelector(q){return this.walk().find(x=>q==='.tools'?x.className==='tools':q==='[data-r67-cat]'?x.dataset.r67Cat:undefined)||null}}
const doc={createElement:t=>new El(t,doc),createTextNode:s=>String(s)};
const h=x=>createHash('sha256').update(x).digest('hex');
const make=role=>{const shaPacote=h(role);return{id:'imp'+shaPacote.slice(0,24),importado:{estudo:true,proveniencia:{id:role,privado:true,shaPacote}}}};
const cat=make('robocat-sentado'),d=make('robocat-estendido'),base=cat.id,donor=d.id;
let index=[{id:base}],read=0,requests=0,mounted=0,navigated=null,unsafe=false;
const lm=['shoulder_left','shoulder_right','front_elbow_left','front_elbow_right','hip_left','hip_right','rear_knee_left','rear_knee_right','neck_pitch_centre','head_yaw_centre','tail_base_centre'];
const receipt={schema:'roboficina.robocat-adapted-review/1',active_variant:'seated',power_allowed:false,manufacture_allowed:false,mechanics_validated:false,evidence:{seated:{project_id:base,meshes:[{sha256:h('mesh1')}]},extended:{project_id:donor,meshes:[{sha256:h('mesh2')}]}},map:lm.map(id=>({id,axis_inferred:'X',seated:{center_raw:[0,0,0]},extended:{center_raw:[1,1,1]}})),images:{extended:'fixture',seated:'fixture'}};
const api=async(path,o)=>{read++;assert.equal(path,'/api/estado/ler');return {estado:o.slot==='estudos_roboticos_v1'?{schema:'roboficina.estudos/1',conjuntos:[cat.importado.proveniencia,d.importado.proveniencia]}:o.slot==='projetos'?{projetos:index}:(o.slot==='prj_'+base?cat:assert.fail('unrelated slot'))}};
const sandbox=vm.createContext({document:doc,fetch:async(url,o)=>{requests++;assert.equal(url,'/api/oficina/analise_robocat_r67');assert.equal(JSON.parse(o.body).project_id,base);return{ok:true,json:async()=>unsafe?{...receipt,power_allowed:true}:receipt}}});
const synthetic=exports=>new vm.SyntheticModule(Object.keys(exports),function(){for(const [k,v] of Object.entries(exports))this.setExport(k,v)},{context:sandbox});
const mods={'./base.js':synthetic({api}),'./nucleo.js':synthetic({E:{ir:(...x)=>navigated=x}}),'./r75/native-study-identity.mjs':synthetic({resolveStudy,verifyStudyReceipt}),'./r75/kinematic-plan.mjs':synthetic({buildCatKinematicPlan,renderCatPlanInExistingScanner}),'./r75/native-scanner.mjs':synthetic({installNativeAssistedScanner:async(host,req)=>{mounted++;assert.equal(req.projectId,base);assert.equal(req.receipt,receipt);if(mounted===2)throw Error('fixture unavailable')}})};
const src=fs.readFileSync(source,'utf8');assert.ok(!/\bimp[a-f0-9]{24}\b/.test(src));const mod=new vm.SourceTextModule(src,{context:sandbox});await mod.link(s=>mods[s]);await mod.evaluate();
const panel=new El('section',doc),tools=new El('div',doc);tools.className='tools';panel.append(tools);
mod.namespace.installRobocatScannerR67(panel);mod.namespace.installRobocatScannerR67(panel);
assert.equal(panel.walk().filter(x=>x.dataset.r67Cat).length,1);console.log('PASS existing host button singleton');
const b=panel.walk().find(x=>x.dataset.r67Cat);await b.onclick();assert.equal(requests,1);assert.equal(read,5);assert.equal(panel.walk().filter(x=>x.tag==='img').length,2);assert(panel.walk().some(x=>x.dataset.catKinematicPlan==='r75d'));console.log('PASS actual R67 host resolves synthetic native seated ID and appends plan');
panel.walk().find(x=>x.textContent==='Fábrica de mecanismos').onclick();assert.equal(navigated[0],'mot');assert.equal(navigated[1].factoryProjectId,base);console.log('PASS native factory route uses seated only');
await b.onclick();assert(panel.walk().some(x=>x.textContent.includes('HOLD da prévia assistida')));console.log('PASS auxiliary missing preserves original review');
index=[];await b.onclick();assert.equal(requests,2);assert.ok(panel.walk().some(x=>x.textContent.includes('HOLD')));console.log('PASS missing active registration blocks review before provider');
index=[{id:base}];unsafe=true;await b.onclick();assert.equal(requests,3);assert.equal(mounted,2);console.log('PASS unsafe receipt rejected before plan/worker');
