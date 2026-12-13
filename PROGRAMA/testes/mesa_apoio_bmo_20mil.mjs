import {readFileSync} from 'node:fs';
const ler=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const src=ler('../web/bmo_apoio.js');
const {PERFIS,minimoMembro,apoioBMO}=new Function(src.replace(/^export /gm,'')+'\nreturn {PERFIS,minimoMembro,apoioBMO};')();
const Ator=new Function(ler('../web/mundo.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn Ator;')();
const orig={},keys=Object.keys(PERFIS);
for(const k of keys){const j=JSON.parse(ler('../web/modelos/bmo_oficial/'+k+'.visor.json')),b=Buffer.from(j.posicoes,'base64');if(b.length!==j.n_vertices*12)throw Error('Malha inválida');orig[k]=new Float32Array(b.length/4);for(let i=0;i<orig[k].length;i++)orig[k][i]=b.readFloatLE(4*i);}
let ok=0,fail=0,maxErr=0,penetracoes=0,maior=0;
for(let i=0;i<10000;i++){const nome=keys[i%4],lim=nome.startsWith('braco')?70:40,ang=(Math.floor(i/4)/2499*2-1)*lim*Math.PI/180,[y,z]=PERFIS[nome].pivot,co=Math.cos(ang),si=Math.sin(ang);let m=Infinity;const p=orig[nome];for(let j=0;j<p.length;j+=3)m=Math.min(m,y+(p[j+1]-y)*co-(p[j+2]-z)*si);const err=Math.abs(minimoMembro(nome,ang)-m);maxErr=Math.max(maxErr,err);if(m<0){penetracoes++;maior=Math.max(maior,-m)}const joints=Object.fromEntries(keys.map(k=>[k,{obj:{rotation:{x:k===nome?ang:0}}}]));const shift=apoioBMO(joints);(err<1e-8&&m+shift>=-1e-8&&Math.abs(shift-Math.max(0,-m))<1e-8)?ok++:fail++;}
const v=()=>({set(x,y,z){Object.assign(this,{x,y,z})}});
let posOk=0,posFail=0;
for(let i=0;i<10000;i++){const k=i%5,apoio=i%27,altura=i%170,grupo={position:v(),rotation:v()},R={grupo,medidas:{a:187},...(k===0?{}:{apoioMesa:()=>k===1?NaN:apoio})};const a=Object.assign(Object.create(Ator.prototype),{R,pos:{x:10,y:20},altura,ang:.2,virado:k===3?1:0,tremor:0});a.aplicarPosicao();a.aplicarPosicao();const expected=altura+(k===3?187:k>=2?apoio:0);(grupo.position.y===expected&&a.altura===altura&&grupo.position.x===10)?posOk++:posFail++;}
console.log(JSON.stringify({geometria:{ok,fail,maxErr,penetracoesAntes:penetracoes,maiorPenetracaoMm:maior},posicao:{ok:posOk,fail:posFail}},null,2));
if(fail||posFail)process.exitCode=1;
