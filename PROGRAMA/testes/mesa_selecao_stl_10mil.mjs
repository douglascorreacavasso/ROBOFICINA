import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const ini=app.indexOf('function selecionarPecasSTL('),fim=app.indexOf('\nconst pastaStl',ini);
if(ini<0||fim<0)throw Error('Contrato de seleção não encontrado');
const fn=new Function(app.slice(ini,fim)+'\nreturn selecionarPecasSTL;')();
let ok=0,fail=0;
for(let i=0;i<10000;i++){
 const imp=[{userData:{peca:{nome:'normal'}}},{userData:{peca:{nome:'pendente',auditoriaSTL:'defeito'}}}];
 const d=!!(i&1),checked=!!(i&2),disabled=!!(i&4);
 const c=[{checked:true,dataset:{stl:'0'}},{checked,disabled,dataset:{stl:'1'}},{checked:true,dataset:{stl:'999'}},{checked:true,dataset:{stl:''}}];
 const got=fn(imp,c,d);
 const pass=got.length===1+Number(d&&checked&&!disabled)&&got[0]===imp[0];pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail}));if(fail)process.exitCode=1;
