
import {REFS,runVirtualScenario} from "./virtual-bmo-arena-v11.mjs";
/**
 * Bind the already-mounted ROBOFICINA virtual world/Ator only.
 * The caller must attest sandbox ownership and explicit operator opt-in.
 * Nothing touches Voz, Aprendiz, action dispatch, accounts, or physical controls.
 */
export function bindExistingBmo({world,actor,optIn=false,isolatedSession=false,captionNode=null,now=()=>performance.now()}={}){
 if(optIn!==true||isolatedSession!==true)throw new TypeError("Sessão virtual isolada e opt-in necessários");
 if(!world?.renderer||!world.cena||!world.camera||!world.controles||typeof actor?.expr!=="function"||
    !["bmo","bmo_oficial","bmo_brux"].includes(actor?.R?.id)||!Array.isArray(actor.R.rostos)||!actor.R.rostos.length)
      throw new TypeError("Mundo e ator BMO já montados necessários");
 if(actor.R.grupo?.parent!==world.cena)throw new TypeError("Ator não pertence ao mundo desta sessão");
 const h={avatar:actor.R.id,realm:"isolated-robo-world",worldCommit:REFS.commit,proofKind:(typeof WebGL2RenderingContext!=="undefined"&&world.renderer.isWebGLRenderer===true&&world.renderer.getContext() instanceof WebGL2RenderingContext)?"virtual-world-browser":"instrumented-host-fixture",now,
    setVisualExpression:name=>{actor.expr(name,0,null)},
    readVisualExpression:()=>actor.exprAtual||actor.R.rostos[0]?.nome,
    spectatorCamera:key=>{
     const obj=world.objetos?.[key]?.obj;
     if(!obj?.getWorldPosition)throw new TypeError("Peça decorativa indisponível");
     world.controles.target.copy(obj.getWorldPosition(world.controles.target.clone()));
     world.controles.update();
    },
    frame:()=>{
     const renderer=world.renderer,ctx=renderer.getContext();
     if(ctx.isContextLost())return false;
     // Display only: use original Rosto, avoid Ator.tick() or audio/action queues.
     for(const face of actor.R.rostos)face.passo?.(1/60);
     for(const texture of actor.R.arenaFaceTextures||[])texture.needsUpdate=true;
     world.controles.update();
     renderer.render(world.cena,world.camera);
     return renderer.info.render.calls>0&&!ctx.isContextLost();
    }
 };
 if(captionNode&&captionNode.nodeType===1)h.showCaption=text=>{captionNode.textContent=text};
 // Deliberately no locomotion capability; walk_virtual is unsupported here.
 return {execute:(json,{signal}={})=>runVirtualScenario(json,h,{optIn:true,signal})};
}

