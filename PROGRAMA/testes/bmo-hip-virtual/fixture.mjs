
import * as THREE from "three";
import {criarMundo,Ator} from "/mundo.js";
import {Rosto} from "/nucleo/rosto.js";
import {REFS,toArenaReport,parseObservation} from "/virtual-bmo-arena.mjs";
import {bindExistingBmo} from "/virtual-bmo-native-binding.mjs";
function julgar(rel){
 if(!rel)return {ok:false,motivo:'o jogo não gerou relatório',falhas:[],erros:[]}
 const provas=rel.provas||[],falhas=provas.filter(x=>!x.ok),erros=(rel.erros||[]).filter(e=>e.doMod),outros=(rel.erros||[]).filter(e=>!e.doMod)
 const ok=!!rel.fim&&provas.length>0&&!falhas.length&&!erros.length
 return {ok,total:provas.length,certas:provas.length-falhas.length,falhas,erros,outros,motivo:ok?'':!rel.fim?'parou na etapa "'+rel.etapa+'"':falhas.length?falhas.length+' prova(s) falharam':erros.length?erros.length+' erro(s) vindos do mod':'nenhuma prova rodou'}
}
const out=document.getElementById("result");
const b=document.getElementById("world");
let checks=0;
function ok(cond,label){if(!cond)throw Error(label);checks++}
try{
 const world=criarMundo(b,{leve:true,foto:true});
 world.renderer.setSize(640,400,false);world.camera.aspect=640/400;world.camera.updateProjectionMatrix();
 const gl=world.renderer.getContext();ok(gl&&gl.getParameter(gl.VERSION).includes("WebGL"),"Contexto WebGL não foi criado");
 const rosto=new Rosto("bmo",256,192);
 rosto.proxPiscar=1000;
 const tex=new THREE.CanvasTexture(rosto.canvas);
 const display=new THREE.Mesh(new THREE.PlaneGeometry(108,80),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
 display.position.y=81;
 const group=new THREE.Group();group.add(display);world.cena.add(group);
 // Only a display carrier, not the official robot mesh/electronics. Silent profile prevents voice probing.
 const actor=new Ator({id:"bmo",nome:"BMO",voz:"arena-silenciosa",grupo:group,rostos:[rosto],arenaFaceTextures:[tex],locomocao:"fixo"},world,null,{x:0,z:40});
 actor.voz.ligada=false;
 actor.expr("neutro");
 const captionNode=document.getElementById("caption");
 const hub=bindExistingBmo({world,actor,optIn:true,isolatedSession:true,captionNode});
 const p={schema:"hip.bmo.scenario.v1",scenario_id:"bmo-native-webgl",seed:71,budget:{ticks:12,wall_ms:8000},stop:"completed_or_budget",avatar:"bmo",
 world_ref:{repo:REFS.repo,commit:REFS.commit,path:REFS.path},
 steps:[{at_tick:0,op:"set_visual_expression",arg:"curioso"},{at_tick:2,op:"show_scripted_caption",arg:"oi"},{at_tick:3,op:"look_at_decor",arg:"vaso"},{at_tick:4,op:"observe_visual_state"},{at_tick:6,op:"set_visual_expression",arg:"feliz"},{at_tick:7,op:"observe_visual_state"}]};
 const json=JSON.stringify(p),r=await hub.execute(json);
 ok(r.status==="completed","Ocorrência do adaptador: "+r.status);
 ok(r.ticks===8&&r.observations.length===6,"Teto/observações não conferem");
 ok(r.observations.every(x=>x.rendered)&&world.renderer.info.render.calls>0,"Não encontrei quadros renderizados");
 ok(actor.exprAtual==="feliz"&&rosto.nome==="feliz","Camada original de expressão não atualizou");
 ok(captionNode.textContent==="Olá! Sou o BMO.","Legenda roteirizada não constou");
 const judged=toArenaReport(JSON.stringify(r),julgar,json);
 ok(judged.ok&&judged.certas===4,"Juiz HIP não reconheceu o cenário permitido");
 ok(parseObservation(JSON.stringify(r)).provenance.world_commit===REFS.commit,"Proveniência inválida");
 // Extra proof for unsupported travel instead of inventing a locomotion backend.
 const q=structuredClone(p);q.steps=[{at_tick:0,op:"walk_virtual",arg:{x:20,z:20}}];
 const u=await hub.execute(JSON.stringify(q));ok(u.status==="unsupported"&&u.metrics.steps===0,"Ações sem porta auditada não devem executar");
 const img=rosto.ctx.getImageData(0,0,rosto.canvas.width,rosto.canvas.height).data;
 const colors=new Set;for(let i=0;i<img.length;i+=4)if(img[i+3])colors.add((img[i]<<16)+(img[i+1]<<8)+img[i+2]);
 ok(colors.size>2,"LCD da fixture não pintou pixels");
 const report={checks,virtual_world_reused:true,webgl:gl.getParameter(gl.VERSION),draw_calls:world.renderer.info.render.calls,
  lcd_colors:colors.size,observation:r,arenaJudgment:judged,unavailable_walk:u.status,full_bmo_mesh:false,voice_calls:0,hardware:false,dungeon_runner:false};
 out.textContent=JSON.stringify(report);
}catch(e){out.textContent=JSON.stringify({error:String(e),checks});}
