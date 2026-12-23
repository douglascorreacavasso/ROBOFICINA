// Validação geométrica independente para juntas. Não modela hardware interno.
// Bounds e vértices em mm, pivôs em coordenadas mundiais da peça em repouso.
const eixoIndex=e=>({x:0,y:1,z:2})[e];
const fin=Number.isFinite;
const vet=v=>Array.isArray(v)&&v.length===3&&v.every(fin);
const dist=(x,a,b)=>Math.max(a-x,0,x-b);
function exige(ok,m){if(!ok)throw new TypeError(m);}
export function boundsFromPositions(v){
 exige((Array.isArray(v)||ArrayBuffer.isView(v))&&v.length>=3&&v.length%3===0,'vertices invalidos');
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<v.length;i++){const k=i%3,x=v[i];exige(fin(x),'vertice não finito');min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);}
 return {min,max};
}
function validBounds(b){return b&&vet(b.min)&&vet(b.max)&&b.min.every((x,i)=>x<=b.max[i]);}
export function auditarPino({pino,apoios,folgaMin=0,folgaMax=.5,tolerancia=.001}){
 exige(pino&&vet(pino.centro)&&eixoIndex(pino.eixo)!==undefined&&fin(pino.comprimento)&&pino.comprimento>0&&fin(pino.diametro)&&pino.diametro>0,'pino invalido');
 exige(Array.isArray(apoios)&&apoios.length>=2&&fin(folgaMin)&&fin(folgaMax)&&folgaMin>=0&&folgaMax>=folgaMin&&fin(tolerancia)&&tolerancia>=0,'apoios/folgas invalidos');
 const k=eixoIndex(pino.eixo),perp=[0,1,2].filter(i=>i!==k),r=pino.diametro/2;
 const start=pino.centro[k]-pino.comprimento/2,end=pino.centro[k]+pino.comprimento/2;
 const partes=apoios.map(a=>{
   exige(a&&typeof a.id==='string'&&validBounds(a.bounds),'apoio invalido');
   const b=a.bounds,radialDistance=Math.hypot(...perp.map(i=>dist(pino.centro[i],b.min[i],b.max[i])));
   const gapRadial=Math.max(0,radialDistance-r),gapAxial=Math.max(0,b.min[k]-end,start-b.max[k]);
   const overlapAxial=Math.max(0,Math.min(end,b.max[k])-Math.max(start,b.min[k]));
   const base={id:a.id,gapRadialMm:gapRadial,gapAxialMm:gapAxial,sobreposicaoAxialMm:overlapAxial};
   if(gapRadial>tolerancia||gapAxial>tolerancia)return {...base,estado:'desconectado_aabb'};
   if(!a.furo)return {...base,estado:'indeterminado_sem_furo_medido'};
   const f=a.furo;
   exige(vet(f.centro)&&eixoIndex(f.eixo)!==undefined&&fin(f.diametro)&&f.diametro>0&&fin(f.comprimento)&&f.comprimento>0,'furo invalido');
   const same=f.eixo===pino.eixo;
   const distanciaEixo=Math.hypot(...perp.map(i=>f.centro[i]-pino.centro[i]));
   const folga=f.diametro-pino.diametro;
   const overlapFuro=Math.max(0,Math.min(end,f.centro[k]+f.comprimento/2)-Math.max(start,f.centro[k]-f.comprimento/2));
   const ok=same&&distanciaEixo<=tolerancia&&folga>=folgaMin-tolerancia&&folga<=folgaMax+tolerancia&&overlapFuro>tolerancia;
   return {...base,distanciaEixoMm:distanciaEixo,folgaDiametralMm:folga,sobreposicaoFuroMm:overlapFuro,estado:ok?'geometria_declarada_compativel':'furo_incompativel'};
 });
 const bad=partes.some(x=>['desconectado_aabb','furo_incompativel'].includes(x.estado));
 return {estado:bad?'reprovado':partes.every(x=>x.estado==='geometria_declarada_compativel')?'compativel_geometria_declarada':'pendente',partes,
  aviso:'AABB separado comprova vão; AABB sobreposto não comprova encaixe. Furo declarado exige medida e inspeção da malha.'};
}
export function auditarServos({juntas,servos,esperados=4}){
 exige(Array.isArray(juntas)&&Array.isArray(servos)&&Number.isInteger(esperados)&&esperados>=0,'representacao invalida');
 const erros=[],ids=new Set(),sids=new Set(),vinculos=new Set();
 for(const s of servos){if(typeof s.id!=='string'||sids.has(s.id))erros.push('servo duplicado/invalido');sids.add(s.id);}
 for(const j of juntas){
   if(typeof j.id!=='string'||ids.has(j.id))erros.push('junta duplicada/invalida');ids.add(j.id);
   if(j.visual===true){if(j.servoId)erros.push('junta visual atribuida a servo');continue;}
   if(!vet(j.pivo)||eixoIndex(j.eixo)===undefined)erros.push('pivo/eixo invalido '+j.id);
   const s=servos.find(a=>a.id===j.servoId);
   if(!s||s.juntaId!==j.id||vinculos.has(j.servoId))erros.push('servo ausente, repetido ou sem vinculo '+j.id);
   else vinculos.add(j.servoId);
 }
 if(vinculos.size!==esperados||servos.length!==esperados)erros.push('quantidade de servos representados diferente do esperado');
 return {estado:erros.length?'reprovado':'representacao_coerente',servosRepresentados:vinculos.size,juntasVisuais:juntas.filter(j=>j.visual===true).length,erros,
  aviso:'Representação virtual; não confirma peças internas ou cinemática do fabricante.'};
}
export function minYRodado(positions,pivo,eixo,graus){
 exige(vet(pivo)&&eixoIndex(eixo)!==undefined&&fin(graus),'pivo/angulo invalido');
 // validation ensures no NaNs from a mesh before using it.
 boundsFromPositions(positions);
 const t=graus*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
 let min=Infinity;
 for(let i=0;i<positions.length;i+=3){
   const x=positions[i]-pivo[0],y=positions[i+1]-pivo[1],z=positions[i+2]-pivo[2];
   const nov=eixo==='x'?y*c-z*s:eixo==='z'?x*s+y*c:y;
   min=Math.min(min,pivo[1]+nov);
 }
 return min;
}
export function auditarApoio({positions,pivo,eixo,minGraus,maxGraus,passoGraus=2,planoY=0,offsetY=0,tolerancia=.05}){
 exige([minGraus,maxGraus,passoGraus,planoY,offsetY,tolerancia].every(fin)&&maxGraus>=minGraus&&passoGraus>0&&tolerancia>=0,'curso invalido');
 const n=Math.ceil((maxGraus-minGraus)/passoGraus);exige(n<=720,'curso excede amostragem');
 let pior={graus:minGraus,minY:Infinity};
 for(let i=0;i<=n;i++){const a=n?minGraus+(maxGraus-minGraus)*i/n:minGraus,y=minYRodado(positions,pivo,eixo,a)+offsetY;if(y<pior.minY)pior={graus:a,minY:y};}
 const aprofundamento=Math.max(0,planoY-pior.minY);
 return {...pior,amostras:n+1,penetracaoMm:aprofundamento,estado:aprofundamento>tolerancia?'interferencia_amostrada':'sem_interferencia_amostrada',
 aviso:'Plano e offset fornecidos; não simula aderência, torque, estabilidade nem contato contínuo. Não elevar skate junto para resolver penetração relativa.'};
}
// SAT exato bidimensional para retângulos rígidos no plano de uma articulação.
// A varredura é discreta: um resultado negativo não prova ausência de choque entre amostras.
function rect(r,pivot,theta){
 exige(r&&Array.isArray(r.centro)&&r.centro.length===2&&r.centro.every(fin)&&Array.isArray(r.half)&&r.half.length===2&&r.half.every(x=>fin(x)&&x>0),'retangulo invalido');
 const c=Math.cos(theta),s=Math.sin(theta),dx=r.centro[0]-pivot[0],dy=r.centro[1]-pivot[1];
 return {c:[pivot[0]+c*dx-s*dy,pivot[1]+s*dx+c*dy],h:r.half,ax:[[c,s],[-s,c]]};
}
function overlap2(A,B){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],d=[B.c[0]-A.c[0],B.c[1]-A.c[1]];
 return [...A.ax,...B.ax].every(e=>{const ra=A.ax.reduce((v,a,i)=>v+Math.abs(dot(a,e))*A.h[i],0),rb=B.ax.reduce((v,a,i)=>v+Math.abs(dot(a,e))*B.h[i],0);return ra+rb-Math.abs(dot(d,e))>1e-9;});
}
export function varrerRetangulos({movel,fixo,pivo,minGraus,maxGraus,passoGraus=2}){
 exige(Array.isArray(pivo)&&pivo.length===2&&pivo.every(fin)&&[minGraus,maxGraus,passoGraus].every(fin)&&maxGraus>=minGraus&&passoGraus>0,'varredura invalida');
 const n=Math.ceil((maxGraus-minGraus)/passoGraus);exige(n<=720,'limite amostras');
 const B=rect(fixo,[0,0],0),colisoes=[];
 for(let i=0;i<=n;i++){const gra=n?minGraus+(maxGraus-minGraus)*i/n:minGraus;if(overlap2(rect(movel,pivo,gra*Math.PI/180),B))colisoes.push(gra);}
 return {amostras:n+1,colisoes,extremosColidem:colisoes.includes(minGraus)||colisoes.includes(maxGraus),estado:colisoes.length?'interferencia_amostrada':'sem_interferencia_amostrada'};
}
