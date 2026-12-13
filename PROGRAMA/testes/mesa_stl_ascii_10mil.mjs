import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const ini=app.indexOf('function conferirSTLAscii('),fim=app.indexOf('// Seleção de exportação:',ini);
if(ini<0||fim<0)throw Error('Validador não localizado');
const fn=new Function(app.slice(ini,fim)+'\nreturn conferirSTLAscii;')();
const face=(n=1)=>'facet normal 0 0 1\n outer loop\n vertex 0 0 0\n vertex '+n+' 0 0\n vertex 0 1 0\n endloop\nendfacet';
let ok=0,fail=0;
for(let i=0;i<10000;i++){
 let k=i%10,t='solid exported\n'+face(i%99+1)+'\nendsolid exported',n=1;
 if(k===1)t=t.replace('vertex 0 0 0','vertex NaN 0 0');
 if(k===2)t=t.replace('vertex 0 0 0','vertex 1e999 0 0');
 if(k===3)t=t.replace('endloop','');
 if(k===4)t=t.replace('endsolid exported','');
 if(k===5)n=2;
 if(k===6)t='solid a\n'+face(0)+'\nendsolid a';
 if(k===7)t=t.replace('normal 0 0 1','normal 0 0');
 if(k===8)t=t.replace(/\n/g,'\r\n');
 if(k===9)t=t.replace('vertex 0 0 0','vertex 0x0 0 0');
 let pass;try{const q=fn(t,n);pass=[0,6,8].includes(k)&&q.faces===1&&q.degeneradas===Number(k===6);}catch{pass=![0,6,8].includes(k)}
 pass?ok++:fail++;
}
console.log(JSON.stringify({ok,fail}));if(fail)process.exitCode=1;
