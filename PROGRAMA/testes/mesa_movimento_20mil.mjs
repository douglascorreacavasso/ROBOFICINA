import {readFileSync} from 'node:fs';
async function mesa(fonte) {
  let agora=0, fila=[];
  class V {constructor(x=0,y=0){this.x=x;this.y=y} subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;return this} length(){return Math.hypot(this.x,this.y)} copy(a){this.x=a.x;this.y=a.y;return this}}
  const THREE={Vector2:V,MathUtils:{degToRad:x=>x*Math.PI/180,clamp:(x,l,h)=>Math.max(l,Math.min(h,x))}};
  const Ator=new Function('THREE','EXPRESSOES','performance','setTimeout',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn Ator;')(THREE,{}, {now:()=>agora}, fn=>{fila.push(fn)});
  const novo=()=>Object.assign(Object.create(Ator.prototype),{R:{juntas:{},rodas:[],esteiras:[],rostos:[],telas:[],luzes:[],locomocao:'rodas',medidas:{l:50,p:50}},pos:new V(),ang:0,alvo:null,velMax:160,andando:0,altura:0,alturaAlvo:0,tremor:0,token:0,ocupado:true,emocao:{passo(){}},aplicarPosicao(){},esperar:async()=>{}});
  const drenar=()=>{const f=fila;fila=[];for(const fn of f)fn()};
  const res=Object.fromEntries(['chegada','substituicao','interrupcao','token','limite','giro_invalido','giro_cancelado','borda'].map(k=>[k,{ok:0,fail:0}]));
  for(let i=0;i<20000;i++){
    const k=Object.keys(res)[i%8], a=novo();agora=0;fila=[];let ok=false;
    const z=20+i%100;
    try{
      if(k==='chegada'){const p=a.andarPara(0,z);for(let j=0;j<20&&a.alvo;j++)a.tick(.1,0);drenar();ok=(await p)===true;}
      if(k==='substituicao'){const p=a.andarPara(0,z);const q=a.andarPara(0,z+1);for(let j=0;j<20&&a.alvo;j++)a.tick(.1,0);drenar();ok=(await p)===false&&(await q)===true;}
      if(k==='interrupcao'){const p=a.andarPara(0,z);a.alvo=null;drenar();ok=(await p)===false;}
      if(k==='token'){a.token=1;const p=a.andarPara(0,z,0).then(()=>false,()=>true);ok=a.alvo===null&&await p;}
      if(k==='limite'){const p=a.andarPara(0,z);agora=120001;drenar();if(!a.alvo)ok=(await p)===false&&a.andando===0;}
      if(k==='giro_invalido'){const d=[NaN,Infinity,-Infinity,3601][Math.floor(i/8)%4];const v=await a.girar(d);ok=v===false&&a.ang===0;}
      if(k==='giro_cancelado'){a.token=1;ok=await a.girar(30,0).then(()=>false,()=>a.ang===0);}
      if(k==='borda'){a.pos.y=284;const p=a.andarPara(0,400);a.tick(.1,0);drenar();ok=(await p)===false;}
    }catch{}
    res[k][ok?'ok':'fail']++;
  }
  return res;
}
const r=await mesa(readFileSync(new URL('../web/mundo.js',import.meta.url),'utf8'));console.log(JSON.stringify(r,null,2));if(Object.values(r).some(v=>v.fail))process.exitCode=1;
