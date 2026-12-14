import {readFileSync} from 'node:fs';
const ler=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const P=new Function(ler('../web/bmo_apoio.js').replace(/^export /gm,'')+'\nreturn PERFIS;')();
const F=new Function('PERFIS',ler('../web/bmo_adaptador.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn calcularAdaptador;')(P);
let ok=0,fail=0,err=0;
for(let i=0;i<10000;i++){
 const a=i%401/10,folga=i%51/10,q=F(a,folga),nome=i%2?'perna_e':'perna_d',p=P[nome],m=q.membros.find(x=>x.nome===nome),t=(2*((i*73)%1001)/1000-1)*a*Math.PI/180;
 let min=Infinity,max=-Infinity;
 for(const [y,z] of p.h){const v=p.pivot[0]+(y-p.pivot[0])*Math.cos(t)-(z-p.pivot[1])*Math.sin(t);min=Math.min(min,v);max=Math.max(max,v);}
 const e=Math.max(0,m.min-min,max-m.max,max-q.deslocamento-(q.plano-folga));err=Math.max(err,e);e<1e-9?ok++:fail++;
}
let poses=0,violacoes=0;const casos=[];
for(const nome of ['perna_e','perna_d']){
 const j=JSON.parse(ler('../web/modelos/bmo_oficial/'+nome+'.visor.json')),b=Buffer.from(j.posicoes,'base64');
 if(b.length!==j.n_vertices*12)throw Error('Malha inválida');
 const p=new Float32Array(b.length/4);for(let i=0;i<p.length;i++)p[i]=b.readFloatLE(i*4);
 for(const amplitude of [0,10,20,25,30,40]){
  const q=F(amplitude,.5);let min=Infinity,max=-Infinity,n=0;
  for(let g=-amplitude;g<=amplitude;g++){const t=g*Math.PI/180,c=Math.cos(t),s=Math.sin(t);for(let i=0;i<p.length;i+=3){const v=12+(p[i+1]-12)*c-p[i+2]*s-q.deslocamento;min=Math.min(min,v);max=Math.max(max,v);}n++;}
  poses+=n;if(max>8.5+1e-8)violacoes++;casos.push({nome,amplitude,deslocamento:q.deslocamento,min,max,folgaMin:9-max});
 }
}
for(const args of [[-1,.5],[41,.5],[25,-1],[25,6],[NaN,.5],[25,Infinity]]){let rejeitou=false;try{F(...args)}catch{rejeitou=true}if(!rejeitou)fail++;}
console.log(JSON.stringify({ok,fail,err,poses,violacoes,casos},null,2));if(fail||violacoes)process.exitCode=1;
