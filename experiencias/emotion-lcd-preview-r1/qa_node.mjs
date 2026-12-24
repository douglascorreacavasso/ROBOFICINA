import './native/lcd.js';
import {previewRecipe,parseRecipe} from './preview.mjs';
import * as THREE from 'three';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const sha=b=>createHash('sha256').update(b).digest('hex');
const checks={}, add=(k,v)=>{checks[k]=Boolean(v);if(!v)throw Error(k)};
const ts=performance.now();
const raster=async(svg,bg)=>{
 const c=createCanvas(320,240),g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,320,240);
 const im=await loadImage(Buffer.from(svg));g.drawImage(im,0,0,320,240);return c;
};
const base={schema:'emotion.lcd.preview/1',source:'synthetic-authorial',target:'roboficina.simulated-display',shape:'retangular',recipe:{...LCD.recipe('curiosidade',1),name:'Curiosidade sintética',id:'QA-NEW-C',eye:.82,mouth:.24,style:'oval',look:.12,color:'#b9f075',background:'#142c3d',blink:0,layers:[{type:'circle',x:80,y:85,w:9,h:6,color:'#ffa4bd',opacity:1}]}};
const catBefore=JSON.stringify(LCD.catalog()),input=JSON.stringify(base);
const a=await previewRecipe(input,raster);
add('native_svg_exact',a.svg===LCD.svg(base.recipe,'retangular',[],320,240));
add('native_texture_canvas',a.screen.textura.image===a.canvas&&a.screen.malha.material.map===a.screen.textura&&a.screen.textura instanceof THREE.CanvasTexture);
add('native_plane',a.screen.malha.geometry.type==='PlaneGeometry'&&a.screen.grupo.children.length===2);
add('dimensions',a.canvas.width===320&&a.canvas.height===240);
const independent=await raster(LCD.svg(base.recipe,'retangular',[],320,240),base.recipe.background);
const px=x=>x.getContext('2d').getImageData(0,0,320,240).data;
const x=px(independent),y=px(a.canvas);
add('every_native_pixel_exact',x.length===y.length&&x.every((v,i)=>v===y[i]));
const p=(a,b)=>Array.from(y.slice((b*320+a)*4,(b*320+a)*4+4));
add('background_rgb',p(10,10).join()==='20,44,61,255');
add('visible_layer',p(242,191).join()==='255,164,189,255');
const changed=structuredClone(base);changed.recipe.id='QA-NEW-D';changed.recipe.color='#73a7ef';changed.recipe.mouth=-.48;
const b=await previewRecipe(JSON.stringify(changed),raster);add('changed_recipe_changes_pixels',px(b.canvas).some((v,i)=>v!==y[i]));add('new_texture_no_live_mutation',a.screen.textura!==b.screen.textura);
for(const [label,mutate] of Object.entries({
   target:v=>v.target='serial',shape:v=>v.shape='oval',unknown:v=>v.recipe.hardware='move',range:v=>v.recipe.eye=2,style:v=>v.recipe.style='path',color:v=>v.recipe.color='url(https://example.invalid)',extra_layer:v=>v.recipe.layers[0].src='https://example.invalid',outside:v=>v.recipe.layers[0].x=99,provenance:v=>v.source='third-party',name:v=>v.recipe.name='<script>',schema:v=>v.schema='unknown',family:v=>v.recipe.family='other'})){
  let z=structuredClone(base);mutate(z);let refused=false;try{parseRecipe(JSON.stringify(z))}catch{refused=true}add('refuse_'+label,refused)
}
let refused=false;try{parseRecipe('x'.repeat(16001))}catch{refused=true}add('refuse_oversized',refused);
add('native_catalog_unchanged',catBefore===JSON.stringify(LCD.catalog()));
add('input_unchanged',JSON.stringify(base)===input);
const artifacts={};
for(const [n,f] of [['preview-c.png',a],['preview-d.png',b]]){
 const bytes=f.canvas.toBuffer('image/png');writeFileSync(n,bytes,{flag:'wx'});artifacts[n]={sha256:sha(bytes),bytes:bytes.length};
}
const before=a.screen.textura.version;a.dispose();b.dispose();
add('texture_disposable',before>0);
const proof={schema:'roboficina.emotion.preview.qa/1',fixture:'synthetic-authorial; static visual only',backend:'native LCD SVG + Skia canvas + native ROBOFICINA tela/Three.js CanvasTexture; no WebGL/browser',checks,artifacts,elapsed_sec:Math.round((performance.now()-ts)*1000)/1e6,webgl:'blocked: Chromium launcher without binary, Playwright cache absent'};
writeFileSync('proof-node.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(proof)); 
