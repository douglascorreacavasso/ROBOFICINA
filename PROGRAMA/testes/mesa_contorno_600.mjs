import {readFileSync} from 'node:fs';
function mesa(fonte){
 let canvas;
 const document={createElement(){return canvas={width:0,height:0,getContext(){return {drawImage(img){canvas.img=img},getImageData(){const W=canvas.width,H=canvas.height,d=new Uint8ClampedArray(W*H*4),im=canvas.img;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let u=(x+.5)/W,v=(y+.5)/H,fg=u>.25&&u<.75&&v>.2&&v<.8, c=im.tipo==='escuro'?[12,15,18,255]:[30,120,160,255];
 if(im.tipo==='vazio')fg=false;
 if(im.tipo==='ruido'&&x===2&&y===2)fg=true;
 d.set(fg?c:im.tipo==='alpha'?[0,0,0,0]:[255,255,255,255],(y*W+x)*4);
 }return {data:d}}}}}}};
 const fn=new Function('document',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn analisarImagem;')(document);
 const res={};const tipos=['ruido','escuro','alpha','vazio','estreito','largo'];
 for(let i=0;i<600;i++){let tipo=tipos[i%6],w=60+i%71,h=80+i%53;if(tipo==='estreito'){w=10;h=180}if(tipo==='largo'){w=180;h=10}
 let ok=false;try{const a=fn({width:w,height:h,tipo});if(tipo==='vazio')ok=a===null;else {const ratio=w/h*.5/.6;ok=!!a&&Math.abs(a.medidas.proporcao-ratio)/ratio<.25&&a.caixa[0]>.20&&a.caixa[1]>.15&&a.caixa[2]<.80&&a.caixa[3]<.85;if(tipo==='escuro')ok=ok&&a.p.cor==='#0c0f12';if(tipo==='estreito'||tipo==='largo')ok=ok&&Math.abs(canvas.width/canvas.height-w/h)/(w/h)<.1;}}catch{}
 (res[tipo]??={ok:0,fail:0})[ok?'ok':'fail']++;
 }return res;
}
const r=mesa(readFileSync(new URL('../web/criador.js',import.meta.url),'utf8'));console.log(JSON.stringify(r,null,2));if(Object.values(r).some(v=>v.fail))process.exitCode=1;
