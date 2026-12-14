import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../web/acoes.js',import.meta.url),'utf8');
const A=new Function('Cancelado',src.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn ACOES;')(class extends Error{});
let ok=0,fail=0;
for(let i=0;i<3000;i++){
 const k=i%6,calls=[];
 const a={R:{quadrisExperimentais:k!==1},token:0,falar:async()=>{if(k===3)a.token++},j:(n,v)=>calls.push([n,v]),voz:{motor(){}},esperar:async()=>{if(k===4)a.token++},zerar:()=>calls.push(['zerar',0])};
 let canceled=false;try{await A[k===2||k===5?'andar_bmo_experimental':'andar_bmo'](a)}catch{canceled=true}
 const pernas=calls.filter(([n,v])=>n.startsWith('perna')&&v!==0).length,bracos=calls.filter(([n])=>n.startsWith('braco')).length,zerou=calls.some(([n])=>n==='zerar');
 const pass=k===3?canceled&&!calls.length:k===4?canceled&&!pernas&&bracos===2&&!zerou:k===0?!canceled&&!pernas&&bracos===16&&zerou:!canceled&&pernas===16&&bracos===16&&zerou;
 pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail}));if(fail)process.exitCode=1;
