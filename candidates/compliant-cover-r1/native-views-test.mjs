import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {articularDorso} from './carcaca-canina.mjs';
// Execute the checked-in native view/registration functions verbatim. Only
// the HUD text node and the actor context are supplied by this synthetic test.
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,`Missing native section: ${a}`);return s.slice(i,j)};
const peca=slice(read('../../PROGRAMA/nucleo/web/pecas.js'),'export function peca(','export function caixa(').replace('export function peca','function peca');
const robo=slice(read('../../PROGRAMA/web/robos.js'),'function novoRobo(','function sensorToque(');
const app=slice(read('../../PROGRAMA/web/app.js'),'function clonarMaterialVista(','function contarPecas(R)');
const {novoRobo,add,junta}=new Function('THREE',peca+robo+'return {novoRobo,add,junta};')(T);
const apply=new Function('THREE','R','mode','fator','highlight','filter',`const ator={R},modoVista=mode,fatorExplode=fator,passoMontagem=99,destaque=highlight,ponte={filtroPeca:filter},hud={};const $=n=>{if(n!=='#hudModo')throw Error('unexpected DOM access');return hud};${app}aplicarVista();R.grupo.updateMatrixWorld(true);return hud.textContent;`).bind(null,T);
const r=novoRobo('generic-view-regression',{nome:'Synthetic registered shell'});
r.sequencias=[];r.passos=[];
const mesh=(name,pos,scale,cat='estrutura')=>{const o=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:0x729bbf}));o.position.set(...pos);o.scale.set(...scale);return add(r,o,r.corpo,1,{nome:name,categoria:cat,imprimivel:false})};
const front=mesh('Cabin',[0,30,40],[26,30,42]),rear=mesh('Rear',[0,31,-29],[24,25,40]),core=mesh('Core',[0,30,7],[15,16,38]);
const lid=mesh('Lid',[0,60,-30],[10,3,8]),fin=mesh('LidFin',[3,61,-30],[1,4,3]),port=mesh('Port',[0,58,-30],[2,2,2]);
const watches=[front,rear,core,lid,fin,port],oldMount=watches.map(o=>o.userData.posMontada.clone());
const mounts=['rearLeft','rearRight','tail'];for(const name of mounts)junta(r,name,r.corpo,name==='rearLeft'?-18:name==='rearRight'?18:0,30,-35,'x',-15,15);
const trunk=articularDorso(r,junta,add,{front:'Cabin',rear:'Rear',core:'Core',joint:'flex',pivotY:30,pivotZ:4,gap:10,limit:6,coreZ:25,coreRadius:16,hatchOffset:8,rearJoints:mounts,rearExact:['Lid','LidFin','Port'],rearPrefixes:[],hatch:'Lid',hatchFinPrefix:'LidFin',hatchPort:'Port'});
const expected=watches.map(o=>o.position.clone());const check=()=>watches.forEach((o,i)=>{assert(o.visible);assert(o.position.distanceTo(expected[i])<1e-7);assert(o.userData.posMontada.distanceTo(expected[i])<1e-7)});
assert(expected.some((p,i)=>p.distanceTo(oldMount[i])>10));
assert.match(apply(r,'montado',1,null,null),/^montado/);check();
assert.match(apply(r,'raiox',1,null,null),/^raio-X/);check();assert(trunk.bridge.mesh.material.transparent);
apply(r,'montado',1,null,null);check();assert.equal(trunk.bridge.mesh.material.transparent,false);
front.userData.peca.explode=[3,4,5];apply(r,'explodido',2,null,null);
assert(front.position.distanceTo(expected[0].clone().add(new T.Vector3(3,4,5).multiplyScalar(2*1.4)))<1e-7);
front.userData.peca.explode=[0,0,0];apply(r,'montado',1,null,null);check();
apply(r,'montado',1,null,p=>p!==front);assert(!front.visible);apply(r,'montado',1,null,null);check();
for(let i=0;i<25;i++){r.juntas.flex.obj.rotation.x=6*Math.PI/180*Math.sin(2*Math.PI*i/24);r.grupo.updateMatrixWorld(true);for(const mode of ['montado','raiox','montado']){apply(r,mode,1,null,null);check()}assert.equal(trunk.bridge.measure().foldback,0)}
// Demonstrate that native view application exposes a stale registration.
front.userData.posMontada.copy(oldMount[0]);apply(r,'montado',1,null,null);assert(front.position.distanceTo(expected[0])>10);
front.userData.posMontada.copy(expected[0]);apply(r,'montado',1,null,null);check();
console.log({synthetic:true,registeredParts:watches.length,reappliedPoses:25,mounted:'PASS',xray:'PASS',explodedRestore:'PASS',filter:'PASS',staleRegistrationDetected:true,physical:false,actualAppRender:false});
