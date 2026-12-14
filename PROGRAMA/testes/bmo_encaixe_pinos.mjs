// Medição de anéis de referência em malha oficial, não estima tolerância de impressão.
export function medirAnel(pos,{x,y,z,raioBusca=3.5,tolY=.015}){
 if(pos.length%3||![x,y,z,raioBusca,tolY].every(Number.isFinite)||raioBusca<=0||tolY<=0)throw Error('Entrada inválida');
 let n=0,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
 for(let i=0;i<pos.length;i+=3){const a=pos[i],b=pos[i+1],c=pos[i+2];
 if(![a,b,c].every(Number.isFinite))throw Error('Vértice inválido');
 if(Math.abs(b-y)>tolY||Math.hypot(a-x,c-z)>raioBusca)continue;
 n++;lo=[Math.min(lo[0],a),Math.min(lo[1],c)];hi=[Math.max(hi[0],a),Math.max(hi[1],c)];
 }
 if(n<8)throw Error('Anel insuficiente');
 const diametros=hi.map((v,k)=>v-lo[k]);
 if(diametros.some(v=>v<=0))throw Error('Anel degenerado');
 return {n,centro:lo.map((v,k)=>(v+hi[k])/2),diametros};
}
export function compararAnel(pino,furo){
 const delta=furo.diametros.map((v,k)=>v-pino.diametros[k]);
 return {folgaDiametral:delta,desalinhamento:Math.hypot(...pino.centro.map((v,k)=>v-furo.centro[k]))};
}
