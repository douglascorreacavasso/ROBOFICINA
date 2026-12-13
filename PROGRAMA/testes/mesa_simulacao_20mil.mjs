// Testes numéricos do Ator real com doubles gráficos, não renderização WebGL.
import {readFileSync} from 'node:fs';
function mesaSimulacao(fonte) {
  const THREE = { MathUtils: {clamp:(x,l,u)=>Math.min(u,Math.max(l,x)),degToRad:x=>x*Math.PI/180}, Vector2: class {constructor(x,y){this.x=x;this.y=y}} };
  const Ator=new Function('THREE','EXPRESSOES',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn Ator;')(THREE,{});
  const res={juntas:{ok:0,fail:0},entradas:{ok:0,fail:0},calibracao:{ok:0,fail:0},passo:{ok:0,fail:0},cancelamento:{ok:0,fail:0}};
  let seed=0xB1A0;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<20000;i++){
    const key=Object.keys(res)[i%5],k=Math.floor(i/5);let ok=false;
    const lo=0.1+rnd(),hi=lo+0.2+rnd(),j={min:lo,max:hi,alvo:lo,valor:lo,vel:0.1+rnd(),base:0,eixo:'x',obj:{rotation:{x:0}}};
    const a=Object.assign(Object.create(Ator.prototype),{R:{juntas:{a:j},rodas:[],esteiras:[],rostos:[],telas:[],luzes:[],locomocao:'fixo'},alvo:null,velMax:0,andando:0,altura:0,alturaAlvo:0,tremor:0,token:0,ocupado:true,emocao:{passo(){}},aplicarPosicao(){}});
    try {
      if(key==='juntas'){const v=(rnd()-.5)*2000;ok=a.j('a',v)&&j.alvo>=lo&&j.alvo<=hi;}
      if(key==='entradas'){const v=[NaN,Infinity,-Infinity,undefined,'abc'][k%5];ok=a.j('a',v)===false&&j.alvo===lo&&!a.tem('constructor')&&!a.tem('__proto__');}
      if(key==='calibracao'){a.zerar();ok=j.alvo===lo;}
      if(key==='passo'){j.alvo=hi;const d=[NaN,-1,Infinity,0.2,0.025][k%5];a.tick(d,0);const expected=Number.isFinite(d)&&d>=0?Math.min(hi,lo+j.vel*Math.min(d,.1)):lo;ok=Number.isFinite(j.valor)&&Math.abs(j.valor-expected)<1e-10;}
      if(key==='cancelamento'){a.andando=1;a.alvo={};a.cancelar();ok=a.andando===0&&a.alvo===null&&a.token===1&&!a.ocupado;}
    }catch(e){}
    res[key][ok?'ok':'fail']++;
  }return res;
}
const res=mesaSimulacao(readFileSync(new URL('../web/mundo.js',import.meta.url),'utf8')); console.log(JSON.stringify(res,null,2)); if(Object.values(res).some(x=>x.fail))process.exitCode=1;
