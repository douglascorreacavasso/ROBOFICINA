import * as THREE from 'three';
import {previewRecipe} from './preview.mjs';
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setSize(440,360,false);renderer.setClearColor(0x172933,1);$('scene').append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2.75,2.75,2.25,-2.25,.1,100);camera.position.set(0,0,9);camera.lookAt(0,0,0);
scene.add(new THREE.AmbientLight(0xffffff,1.2));
let current=null,busy=false;
const sample=()=>({schema:'emotion.lcd.preview/1',source:'synthetic-authorial',target:'roboficina.simulated-display',shape:'retangular',recipe:{...LCD.recipe('alegria',2),id:'QA-PREVIEW-A',name:'Sorriso sintético A',eye:.62,mouth:.68,look:-.1,color:'#e9b95e',background:'#17283b',blink:0,layers:[{type:'rect',x:10,y:81,w:18,h:5,color:'#a6e5cd',opacity:.8}]}});
$('example').addEventListener('click',()=>{$('recipe').value=JSON.stringify(sample(),null,2)});
$('preview').addEventListener('click',async()=>{
 if(busy)return;busy=true;$('preview').disabled=true;
 try{
  const next=await previewRecipe($('recipe').value);
  if(current){scene.remove(current.screen.grupo);current.dispose()}
  current=next;scene.add(current.screen.grupo);$('lcd').replaceChildren(current.canvas);
  renderer.render(scene,camera);$('status').textContent='Prévia estática validada: '+current.recipeId;
 }catch(e){$('status').textContent='Recusado: '+e.message}
 finally{busy=false;$('preview').disabled=false}
});
$('example').click();$('preview').click();
