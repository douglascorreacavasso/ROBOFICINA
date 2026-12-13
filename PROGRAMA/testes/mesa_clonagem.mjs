// Testa a função real de análise de imagem com canvas sintético.
import {readFileSync} from 'node:fs';
function mesaClonagem(fonte) {
  let lastCanvas=null;
  const document={createElement(){const cv={width:0,height:0,getContext(){return {drawImage(im){cv.im=im},getImageData(){const W=cv.width,H=cv.height,d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,fg=x>W*.2&&x<W*.8&&y>H*.2&&y<H*.8;let c=cv.im.tipo==='transparente'?(fg?[0,0,0,255]:[0,0,0,0]):cv.im.tipo==='vazio'?[255,255,255,255]:fg?[30,90,120,255]:[255,255,255,255];d.set(c,k)}return {data:d}}}}};lastCanvas=cv;return cv}};
  const analisar=new Function('document',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn analisarImagem;')(document);
  const res={opaco:{ok:0,fail:0},transparente:{ok:0,fail:0},vazio:{ok:0,fail:0},dimensoes:{ok:0,fail:0}};
  for(let k=0;k<6;k++)for(const tipo of Object.keys(res)){
    let ok=false;
    try{const img=tipo==='dimensoes'?{width:[0,-1,100,1,NaN,Infinity][k],height:[100,100,5000,100,100,100][k],tipo:'opaco'}:{width:60+k*20,height:60+k*14,tipo};const r=analisar(img);ok=tipo==='dimensoes'||tipo==='vazio'?r===null:!!r&&r.medidas.proporcao>0&&r.caixa.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&lastCanvas.height<=800&&(tipo!=='transparente'||r.p.cor==='#000000');}catch(e){}
    res[tipo][ok?'ok':'fail']++;
  }
  return res;
}
const r=mesaClonagem(readFileSync(new URL('../web/criador.js',import.meta.url),'utf8')); console.log(JSON.stringify(r,null,2)); if(Object.values(r).some(x=>x.fail))process.exitCode=1;
