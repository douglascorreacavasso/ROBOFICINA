import {readFileSync} from 'node:fs';
const fonte=readFileSync(new URL('../web/acoes.js',import.meta.url),'utf8');
const A=new Function('THREE',fonte.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'')+'\nreturn ACOES;')({Vector2:class{constructor(x,y){this.x=x;this.y=y}}});
let ok=0,fail=0;
for(let i=0;i<3000;i++){
 const modo=i%3,chegou=!!(i%2);let falas=[],giros=0;
 const a={falar:async t=>falas.push(t),conversa:{frase:()=>''},expr(){},andarPara:async()=>chegou,estado:{carregando:false},pos:{x:0,y:0},frente:()=>({x:0,y:1}),girar:async()=>{giros++}};
 const M={mostrarCasa:()=>({userData:{luz:{material:{emissive:{setHex(){}}}}},position:{x:0,z:0}}),camera:{position:{x:0,z:0}}};
 await A[['voltar_casa','vir','frente_girar'][modo]](a,M);
 const pass=modo===0?a.estado.carregando===chegou:modo===1?falas.at(-1).startsWith(chegou?'Cheguei':'Não consegui'):giros===Number(chegou);
 pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail}));if(fail)process.exitCode=1;
