import * as THREE from 'three';
import {criarMundo,Ator} from '../mundo.js';
import {Rosto} from '/nucleo/rosto.js';
import {projectSummary} from '../inspecao-v1/project.mjs';
import {bindExistingBmo} from './bind-existing-bmo-v11.mjs';
import {REFS,parseObservation} from './virtual-bmo-arena-v11.mjs';
const $=id=>document.getElementById(id),canvas=$('arena'),id=new URLSearchParams(location.search).get('id')||'bmo',m=projectSummary(id);
const supported=['bmo','bmo_brux'].includes(id);
$('variante').textContent=m?.nome||'Modelo não identificado';$('voltar').href='../inspecao-v1/?id='+encodeURIComponent(m?.id||'');
let world,actor,bridge,raf,last,seq=0,running=false;
if(!supported){$('iniciar').disabled=true;$('estado').textContent='Tela de demonstração disponível só para BMO e Brux nesta candidata.'}
const vec=v=>v.toArray().map(x=>Number(x.toFixed(4)));
function frame(){
 if(!running)return;
 world.renderer.render(world.cena,world.camera);
}
function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function cameraReset(){world.controles.target.set(0,55,0);world.camera.position.set(185,140,270);world.controles.update()}
function plan(op,arg){return JSON.stringify({schema:'hip.bmo.scenario.v1.1',scenario_id:'studio-m6-'+(++seq),seed:0,budget:{ticks:1,wall_ms:3000},stop:'completed_or_budget',avatar:id,world_ref:{repo:REFS.repo,commit:REFS.commit,path:REFS.path},steps:[{at_tick:0,op,...(arg===undefined?{}:{arg})}]})}
async function step(op,arg){
 const local=bridge;if(!running||!local)return;
 const targetBefore=vec(world.controles.target),json=plan(op,arg);
 const obs=parseObservation(JSON.stringify(await local.execute(json)));
 if(!running||local!==bridge)return;
 const camera={before:targetBefore,after:vec(world.controles.target)};
 const drawCalls=world.renderer.info.render.calls;
 last={schema:'roboficina.studio.arena.receipt.v1',scope:'native-world-and-lcd-only',scenario:JSON.parse(json),observation:obs,spectator_camera:camera,webgl_draw_calls:drawCalls};
 const dl=$('telemetria');dl.replaceChildren();
 for(const [k,v] of Object.entries({'Variante montada':obs.avatar,'Estado':obs.status,'Expressão observada':obs.observations.at(-1)?.expression||'não disponível','Draw calls no quadro':drawCalls,'Alvo da câmera':camera.after.join(', ')})){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=String(v);dl.append(dt,dd)}
 $('recibo').disabled=!(obs.status==='completed'&&obs.provenance.fixture_kind==='virtual-world-browser'&&obs.observations.some(e=>e.rendered));
}
function stop(){
 running=false;cancelAnimationFrame(raf);world?.controles.removeEventListener('change',redraw);world?.controles.dispose();world?.cena.traverse(obj=>{obj.geometry?.dispose();for(const mat of [obj.material].flat().filter(Boolean)){mat.map?.dispose();mat.dispose()}});
 world?.cena.environment?.dispose();world?.pmrem.dispose();world?.renderer.dispose();
 world=actor=bridge=null;for(const k of ['vaso','som','foco','parar'])$(k).disabled=true;$('iniciar').disabled=!supported;
}
$('iniciar').onclick=async()=>{
 $('iniciar').disabled=true;$('recibo').disabled=true;last=null;
 try{
  world=criarMundo(canvas,{leve:true});world.renderer.setSize(518,364,false);world.camera.aspect=740/520;world.camera.updateProjectionMatrix();
  const face=new Rosto(id==='bmo'?'bmo':'bmo_brux',800,480), texture=new THREE.CanvasTexture(face.canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const grupo=new THREE.Group(),display=new THREE.Mesh(new THREE.PlaneGeometry(88,52.8),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  display.position.set(0,64,0);grupo.add(display);world.cena.add(grupo);
  actor=new Ator({id,nome:m.nome,grupo,juntas:{},rostos:[face],arenaFaceTextures:[texture],locomocao:'fixo',voz:'arena-silenciosa'},world,null);
  actor.voz.ligada=false;cameraReset();bridge=bindExistingBmo({world,actor,optIn:true,isolatedSession:true});running=true;world.controles.enableDamping=false;world.controles.addEventListener('change',redraw);
  frame();for(const k of ['vaso','som','foco','parar'])$(k).disabled=false;$('estado').textContent='Rodando: mundo nativo e LCD isolado. Áudio desabilitado.';
  await step('set_visual_expression','neutro');
 }catch{stop();$('estado').textContent='WebGL ou fixture indisponível. A Arena não executou.'}
};
$('vaso').onclick=()=>step('spectator_camera','vaso');$('som').onclick=()=>step('set_visual_expression','feliz');
$('foco').onclick=async()=>{if(running){cameraReset();await step('observe_visual_state')}};
$('parar').onclick=()=>{stop();$('estado').textContent='Arena parada. Nenhuma simulação ativa.'};
$('recibo').onclick=()=>{if(!last)return;const u=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='arena-recibo.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
addEventListener('pagehide',stop);
