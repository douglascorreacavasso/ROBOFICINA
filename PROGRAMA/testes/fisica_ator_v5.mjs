import {readFileSync} from 'node:fs';
import * as physics from '../web/fisica_mesa_v5.js';
async function testar(fonte,physics){
 class V{constructor(x=0,y=0){this.x=x;this.y=y;}set(x,y){this.x=x;this.y=y;return this;}subVectors(a,b){return this.set(a.x-b.x,a.y-b.y);}length(){return Math.hypot(this.x,this.y);}copy(a){return this.set(a.x,a.y);}}
 let now=0,fila=[];const THREE={Vector2:V,MathUtils:{clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),degToRad:x=>x*Math.PI/180}};
 const Ator=new Function('THREE','EXPRESSOES','performance','setTimeout',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn Ator;')(THREE,{}, {now:()=>now},fn=>fila.push(fn));
 function novo(obs){const a=Object.assign(Object.create(Ator.prototype),{R:{juntas:{},rodas:[],esteiras:[],rostos:[],telas:[],luzes:[],locomocao:'rodas',medidas:{l:50,p:50}},pos:new V(0,-100),ang:0,alvo:null,velMax:160,andando:0,altura:0,alturaAlvo:0,tremor:0,token:0,ocupado:true,emocao:{passo(){}},aplicarPosicao(){},mundo:{validarMovimento:(a,prox)=>physics.limitarMovimento({x:a.pos.x,z:a.pos.y},{x:prox.x,z:prox.y},physics.raioRobo(a.R),{l:1100,p:640},obs)}});return a;}
 let ok=0,fail=0,detalhes=[];for(const blocked of [true,false]){
 const a=novo(blocked?[{id:'outro',x:0,z:0,r:40}]:[]);let contact=0;a.aoColisao=()=>contact++;
 const promise=a.andarPara(0,100);for(let i=0;i<30&&a.alvo;i++){a.tick(.1,now);now+=100;}
 const f=fila;fila=[];for(const fn of f)fn();const chegou=await promise;
 const pass=blocked?!chegou&&contact===1&&a.pos.y<-(physics.raioRobo(a.R)+40)+.001:chegou&&contact===0&&Math.abs(a.pos.y-100)<4;
 pass?ok++:fail++;detalhes.push({blocked,chegou,contact,z:a.pos.y,pass});}
 return {ok,fail,detalhes};
}
const r=await testar(readFileSync(new URL('../web/mundo.js',import.meta.url),'utf8'),physics);console.log(JSON.stringify(r,null,2));if(r.fail)process.exitCode=1;
