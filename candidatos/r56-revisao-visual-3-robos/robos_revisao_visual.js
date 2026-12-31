// R56: visual, articulated reference study for three civilian robots.
import * as T from 'three';
import {novoRobo,junta,add,sensorToque} from './robos.js';
const D=Math.PI/180,PI=Math.PI;
const M=(color,metalness=.35,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness});
const blue=M(0x225da6,.58,.25),azure=M(0x4798dc,.37,.28),pearl=M(0xc5e2f8,.38,.26),silver=M(0xa9bfcf,.75,.27),navy=M(0x132b4b,.54,.30),black=M(0x10151c,.22,.52),steel=M(0x566779,.75,.31);
const amber=new T.MeshStandardMaterial({color:0xffb841,emissive:0xff8e12,emissiveIntensity:1.8,roughness:.31});
const ice=new T.MeshStandardMaterial({color:0xb9efff,emissive:0x33aafc,emissiveIntensity:1.25,roughness:.26});
const V=a=>new T.Vector3(...a);
function part(R,p,name,g,m,xyz=[0,0,0],cat='casca'){
 const o=new T.Mesh(g,m);o.position.set(...xyz);o.castShadow=true;o.receiveShadow=true;
 return add(R,o,p,cat==='articulacao'?2:3,{nome:name,categoria:cat,imprimivel:false,spec:'Estudo visual articulado R56; geometria sem tolerancia, torque ou resistencia validados.'});
}
function ell(R,p,n,xyz,s,m,c='casca'){
 const o=part(R,p,n,new T.SphereGeometry(1,40,28),m,xyz,c);o.scale.set(...s);return o;
}
function tube(R,p,n,a,b,r,m,c='estrutura',r2=r){
 const A=V(a),B=V(b),delta=B.clone().sub(A);
 const o=part(R,p,n,new T.CylinderGeometry(r2,r,delta.length(),36),m,A.clone().lerp(B,.5).toArray(),c);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
}
function disc(R,p,n,xyz,r,h,m,axis='x',c='articulacao'){
 const g=new T.CylinderGeometry(r,r,h,40);
 if(axis==='x')g.rotateZ(PI/2);if(axis==='z')g.rotateX(PI/2);
 return part(R,p,n,g,m,xyz,c);
}
function ring(R,p,n,xyz,r,t,m,axis='z',c='casca'){
 const g=new T.TorusGeometry(r,t,10,48);
 if(axis==='x')g.rotateY(PI/2);if(axis==='y')g.rotateX(PI/2);
 return part(R,p,n,g,m,xyz,c);
}
// Smooth anatomical shells swept along a shaped axis. Rows: [y,rx,rz,cx,cz].
function shell(R,p,n,rows,m,c='casca'){
 const pts=[],idx=[],N=48,S=rows.length,curves=[];
 // Piecewise cubic interpolation of cross sections, clamped to prevent negative radii.
 for(let i=0;i<S-1;i++)for(let j=0;j<5;j++){
  const t=j/5,a=rows[Math.max(0,i-1)],b=rows[i],cc=rows[i+1],dd=rows[Math.min(S-1,i+2)];
  const v=b.map((x,k)=>.5*((2*x)+(-a[k]+cc[k])*t+(2*a[k]-5*x+4*cc[k]-dd[k])*t*t+(-a[k]+3*x-3*cc[k]+dd[k])*t*t*t));
  v[1]=Math.max(.001,v[1]);v[2]=Math.max(.001,v[2]);curves.push(v);
 }
 curves.push(rows[S-1]);
 for(const [y,rx,rz,cx=0,cz=0] of curves)for(let k=0;k<N;k++){
  const a=2*PI*k/N;pts.push(cx+rx*Math.cos(a),y,cz+rz*Math.sin(a));
 }
 for(let j=0;j<curves.length-1;j++)for(let k=0;k<N;k++){
  const a=j*N+k,b=j*N+(k+1)%N,c0=(j+1)*N+k,d=(j+1)*N+(k+1)%N;
  idx.push(a,c0,b,b,c0,d);
 }
 const end0=pts.length/3;pts.push(rows[0][3]||0,rows[0][0],rows[0][4]||0);
 const end1=pts.length/3;pts.push(rows[S-1][3]||0,rows[S-1][0],rows[S-1][4]||0);
 for(let k=0;k<N;k++){idx.push(end0,k,(k+1)%N);const b=(curves.length-1)*N;idx.push(end1,b+(k+1)%N,b+k);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();return part(R,p,n,g,m,[0,0,0],c);
}
function limb(R,p,n,a,b,r,m){
 const A=V(a),B=V(b),d=B.clone().sub(A),L=d.length();
 const o=shell(R,p,n,[[0,r*.55,r*.5,0,0],[L*.12,r*.88,r*.78,0,0],[L*.35,r,r*.80,0,0],[L*.70,r*.83,r*.69,0,0],[L*.92,r*.58,r*.52,0,0],[L,r*.4,r*.39,0,0]],m);
 o.position.copy(A);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
}
function J(R,p,n,xyz,axis,lo,hi,label=n){return junta(R,n,p,...xyz,axis,lo,hi,120,label);}
function hub(R,p,n,xyz,r,axis='x',side=1){
 disc(R,p,n+' alojamento',xyz,r,r*.75,navy,axis);
 const v=xyz.slice();v[axis==='x'?0:axis==='y'?1:2]+=side*r*.44;
 disc(R,p,n+' flange',v,r*.84,r*.19,silver,axis);
 const w=v.slice();w[axis==='x'?0:axis==='y'?1:2]+=side*r*.14;
 disc(R,p,n+' centro',w,r*.65,r*.17,black,axis);
 ring(R,p,n+' anel',w,r*.68,r*.048,azure,axis);
 return w;
}
function start(id,nome,medidas,resumo,locomocao){
 const R=novoRobo(id,{nome,fabricante:'ROBOFICINA – estudo R56 a partir das referencias fornecidas',tipo:'conceito',medidas,locomocao,estiloRosto:'',voz:'',personalidade:'',resumo});
 evidence(R);return R;
}
function evidence(R){
 R.evidencia={conceitoVirtual:true,revisaoVisual:'R56',fonte:'Referencias visuais fornecidas pelo Douglas; vista oculta interpretada',fabricacao:false,atuacaoFisica:false,medidas:'Escala e encaixes virtuais, sem medicao fisica',circuito:'Nao harmonizado com a revisao; nenhuma escolha de acionamento homologada'};
 R.stlFicha=null;R.energia={via:'Nao definida nesta revisao visual',circuito:'O CAD visual nao determina circuito, alimentacao ou atuadores.'};
}
function finish(R,poses,seqs){
 R.posesVirtuais=poses;
 R.aplicarPoseVirtual=n=>{
  if(!Object.hasOwn(poses,n))throw Error('Pose desconhecida');
  for(const [name,j] of Object.entries(R.juntas)){
   const v=(poses[n][name]||0)*D;
   if(v<j.min-1e-8||v>j.max+1e-8||!Number.isFinite(v))throw Error('Limite virtual: '+name);
   j.obj.rotation[j.eixo]=j.valor=j.alvo=v;
  }
  R.grupo.position.y=0;R.grupo.updateMatrixWorld(true);
  R.grupo.position.y=-new T.Box3().setFromObject(R.grupo,true).min.y;R.grupo.updateMatrixWorld(true);
 };
 R.sequencias=seqs.map(([t,s,n])=>({t,s,alvo:[],pose:u=>Object.fromEntries(Object.entries(poses[n]).map(([name,value])=>[name,value*D*Math.sin(PI*u)**2]))}));
 R.poseFoto={...poses[seqs[0]?.[2]||'neutra']};
 R.aplicarPoseVirtual('neutra');
 const atualizarEnvelope=()=>{
  // Normalize the body to the virtual table once geometry arrives, without changing its mesh shapes.
  R.grupo.position.y=0;R.grupo.updateMatrixWorld(true);
  let b=new T.Box3().setFromObject(R.grupo,true);
  R.corpo.position.y-=b.min.y;R.grupo.updateMatrixWorld(true);
  b=new T.Box3().setFromObject(R.grupo,true);
  const size=b.getSize(new T.Vector3());
  Object.assign(R.medidas,{l:Math.ceil(size.x),a:Math.ceil(size.y),p:Math.ceil(size.z),peso:0,fonte:'Envelope da malha virtual em pose neutra; dimensoes absolutas propostas'});
 };
 atualizarEnvelope();
 // Native base parts are loaded asynchronously; refresh the envelope once, not every frame.
 const cargas=[];R.grupo.traverse(o=>{if(o.userData.carga)cargas.push(o.userData.carga);});
 if(cargas.length)Promise.all(cargas).then(atualizarEnvelope);
 // Native actor uses this geometric table support; this is not a stability or force calculation.
 R.apoioMesa=()=>{R.grupo.updateMatrixWorld(true);const b=new T.Box3().setFromObject(R.grupo);return Number.isFinite(b.min.y)?Math.max(0,R.grupo.position.y-b.min.y):0;};
 R.passos=[['Referencia visual','Revisao R56: compare silhueta, articulacoes e proporcoes nas vistas. As superficies ocultas foram interpretadas.'],['Conjuntos','Cada grupo e junta possui hierarquia virtual e nome. O inventario descreve volumes de estudo; nao e uma lista de compras.'],['Movimentos','As poses utilizam eixos e limites virtuais. Colisoes, equilibrio, carga, acionamento e folgas ainda precisam de engenharia.'],['Fabricacao bloqueada','Nenhum projeto de fabricacao, circuito definitivo ou programa de motor esta homologado. Os documentos e STLs anteriores permanecem como historicos.']];
 R.capacidades=seqs.map(([t,s,n])=>['pose_'+n,t,'estudo virtual']);
 return R;
}
function ear(R,p,n,s){
 const outline=new T.Shape();outline.moveTo(0,10);outline.bezierCurveTo(s*12,19,s*31,12,s*49,-1);outline.bezierCurveTo(s*55,-17,s*45,-53,s*31,-64);outline.bezierCurveTo(s*18,-60,s*3,-12,0,10);
 const g=new T.ExtrudeGeometry(outline,{depth:7,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:4,bevelThickness:3,curveSegments:18});g.translate(0,0,-3.5);
 return part(R,p,n,g,azure,[0,0,0]);
}
function paw(R,p,n,xyz,front=true){
 const p0=new T.Group();p0.position.set(...xyz);p.add(p0);
 ell(R,p0,'Pata '+n,[0,15,10],[31,20,36],pearl);
 ell(R,p0,'Almofada '+n,[0,3,9],[29,5,34],black);
 for(let k=0;k<4;k++){const x=(k-1.5)*16;ell(R,p0,'Dedo '+(k+1)+' '+n,[x,13,40-Math.abs(k-1.5)*2],[8,12,13],azure);ell(R,p0,'Separador escuro '+(k+1)+' '+n,[x,2,42],[7,4,11],navy);}
 return p0;
}
export function caoReferencia(){
 const R=start('cao_azul_grande','Cao robo azul – referencia R56',{l:320,p:600,a:550,peso:0},'Silhueta de filhote robotico: cranio expressivo, orelhas caidas, focinho curto, olhos ambar, peito arredondado, patas com dedos e cauda curva. Cor azul em duas tonalidades. Postura baixa em repouso.','pernas');
 const P=R.corpo;
 // compact rounded chest, segmented rear body, no external spherical wheels
 const b=ell(R,P,'Carcaca peitoral arredondada',[0,194,48],[106,108,127],pearl);
 const cp=part(R,P,'Painel superior do peito',new T.SphereGeometry(1,48,32,0,2*PI,0,1.05),blue,[0,194,48]);cp.scale.set(107.2,109.2,128.2);
 ell(R,P,'Articulacao entre modulos',[0,187,-98],[93,97,68],navy);
 ell(R,P,'Modulo traseiro',[0,192,-167],[103,90,103],azure);
 const dp=part(R,P,'Tampa traseira',new T.SphereGeometry(1,48,32,0,2*PI,0,1.02),blue,[0,192,-167]);dp.scale.set(104.2,91.2,104.2);
 ring(R,P,'Anel do conjunto abdominal',[0,193,-103],90,4.3,steel,'z');
 disc(R,P,'Rebaixo do indicador peito',[0,192,171],35,9,navy,'z');
 ring(R,P,'Indicador circular azul',[0,192,178],24,4.0,ice,'z','eletronica');
 disc(R,P,'Centro escuro indicador',[0,192,180],16,5,black,'z','eletronica');
 sensorToque(R,'barriga',[b]);
 // neck ribbing, articulated head with facial plates
 const neck=J(R,P,'pescoco',[0,276,86],'x',-25,25,'Inclinacao cervical');
 tube(R,neck,'Coluna cervical',[0,-1,0],[0,81,20],28,navy);
 for(let i=0;i<10;i++){const r=34-i*.55;disc(R,neck,'Fole cervical '+i,[0,7+i*7.5,3+i*1.7],r,5.2,black,'y');}
 const head=J(R,neck,'cabeca',[0,80,24],'y',-40,40,'Giro da cabeca');
 ell(R,head,'Casco do cranio',[0,63,0],[101,107,88],pearl);
 // two-tone asymmetrical face: use curved shell patch on skull rather than flat texture
 const g=new T.SphereGeometry(1,36,24,PI/2,PI/2,.025,PI-.05);
 const mask=part(R,head,'Painel facial azul assimetrico',g,blue,[0,63,0]);mask.scale.set(102.2,108.2,89.2);
 for(const s of [-1,1]){
  const n=s<0?'e':'d';
  const eye=ell(R,head,'Orbita '+n,[s*45,82,77],[23,24,8.5],navy,'sensor');eye.rotation.y=s*.24;
  const face=new T.Group();head.add(face);face.position.set(s*45,82,83);face.rotation.y=s*.18;
  disc(R,face,'Lente ocular '+n,[0,0,0],13,5,black,'z','sensor');
  ring(R,face,'Aro mecanico ocular '+n,[0,0,3.9],11.7,1.7,silver,'z');
  ell(R,face,'Emissor ambar '+n,[0,0,4.6],[8.6,8.6,3.3],amber,'eletronica');
  const ep=J(R,head,'orelha_'+n,[s*79,137,7],'z',-28,28,'Orelha articulada '+n);
  hub(R,ep,'Articulacao auricular '+n,[0,-3,0],24,'z',1);
  ear(R,ep,'Orelha flexionada '+n,s).rotation.y=-s*.24;
 }
 ell(R,head,'Focinho curto',[0,22,72],[58,38,43],pearl);
 const nose=ell(R,head,'Nariz preto',[0,30,111],[25,15,10],black,'sensor');
 for(const s of [-1,1])ell(R,head,'Rebaixo narina '+s,[s*11,30,121],[7,4.5,2.9],navy,'sensor');
 const jaw=J(R,head,'mandibula',[0,7,51],'x',0,20);
 ell(R,jaw,'Mandibula',[0,-2,34],[39,12,27],pearl);
 tube(R,head,'Linha central focinho',[0,19,118],[0,5,113],1.2,black);
 for(const side of [-1,1])tube(R,head,'Linha de boca '+side,[0,5,113],[side*17,2,105],1.1,black);
 // discrete whisker perforation-like details on the muzzle (visual only)
 for(const s of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<3;j++)ell(R,head,'Marca focinho '+s+' '+i+' '+j,[s*(24+i*6),15+j*10,113-i*3],[1.7,1.7,1.1],navy);
 sensorToque(R,'cabeca',[nose]);
 for(const side of [-1,1]){const x=side*92;for(let i=0;i<3;i++)disc(R,head,'Fixador da mascara '+side+' '+i,[x,42+i*16,43-i*4],2.2,2,silver,'x');}
 for(const side of [-1,1])ring(R,P,'Painel lateral do peito '+side,[side*102,210,65],33,2.1,steel,'x');
 // paws in crouched reference silhouette; two articulated segments per foot,
 // proximal lateral joint and foot joint retained in the native hierarchy.
 R.pes={};
 for(const front of [true,false])for(const s of [-1,1]){
  const n=(front?'frente':'tras')+'_'+(s<0?'e':'d'),y=front?205:181,z=front?68:-158;
  const shoulder=J(R,P,'abertura_'+n,[s*(front?102:91),y,z],'z',-18,18);
  const hip=J(R,shoulder,'anca_'+n,[s*11,0,0],'x',-44,44);
  hub(R,hip,'Disco lateral '+n,[s*9,0,0],front?38:32,'x',s);
  const a=[0,front?-130:-89,front?-12:-16];
  limb(R,hip,'Carcaca superior '+n,[0,-6,0],a,front?35:31,front?pearl:azure);
  const knee=J(R,hip,'joelho_'+n,a,'x',-50,60);
  hub(R,knee,'Articulacao joelho '+n,[s*8,0,0],25,'x',s);
  const end=front?[0,-51,128]:[0,-70,22];
  limb(R,knee,'Carcaca inferior '+n,[0,-5,0],end,front?30:23,pearl);
  const foot=J(R,knee,'pata_'+n,end,'x',-25,25);
  R.pes[n]=paw(R,foot,n,[0,-12,0]);
 }
 const tail=J(R,P,'cauda',[0,219,-254],'x',-30,45,'Cauda');
 const c=new T.CatmullRomCurve3([[0,0,0],[0,28,-16],[0,66,-21],[0,87,-3],[0,106,12]].map(V));
 part(R,tail,'Cauda curva',new T.TubeGeometry(c,36,6,12,false),navy);
 for(let i=1;i<12;i++){const q=c.getPoint(i/12),d=c.getTangent(i/12),o=ring(R,tail,'Anel cauda '+i,q.toArray(),6.1,1.1,steel);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d);}
 const poses={neutra:{},atento:{pescoco:-11,cabeca:16,orelha_e:14,orelha_d:-13,cauda:19},curioso:{cabeca:-23,orelha_e:-8,orelha_d:18,mandibula:8},apoio:{anca_frente_e:10,joelho_frente_e:-14,pata_frente_e:6}};
 return finish(R,poses,[['Escuta','Giro, inclinacao e orelhas', 'atento'],['Curiosidade','Cabeca e mandibula', 'curioso'],['Ajuste de apoio','Pose virtual de uma pata; marcha nao validada','apoio']]);
}
export function bailarinaReferencia(){
 const R=start('bailarina_22','Bailarina humanoide – referencia R56',{l:100,p:42,a:220,peso:0},'Humanoide esguia sem saia: torax metalico, cintura mecanica exposta, pelve integrada, pernas e bracos finos, juntas circulares e sapatilhas pontudas. Articulacao virtual para poses de ballet.','fixo');
 const P=R.corpo;
 const pelvis=shell(R,P,'Bacia metalica',[[-.1+89,9,7,0,0],[94,15,10,0,0],[100,18,10.6,0,0],[106,13,8.3,0,0],[109,9,7,0,0]],navy);
 const waist=J(R,P,'cintura',[0,108,0],'z',-35,35,'Flexao lateral da cintura');
 hub(R,P,'Cubo da cintura',[0,107,0],6.2,'z');
 ell(R,waist,'Acoplamento da cintura',[0,2,0],[6,4,5],steel,'articulacao');
 const trunk=J(R,waist,'torax',[0,4,0],'x',-28,28,'Inclinacao do torax');
 tube(R,trunk,'Haste da coluna',[0,0,0],[0,23,0],3.5,steel);
 for(let i=0;i<4;i++)disc(R,trunk,'Anel vertebral '+i,[0,3+i*4.8,0],6.4-i*.35,2.1,black,'y');
 for(const s of [-1,1]){
  tube(R,trunk,'Tirante abdominal '+s,[s*6,2,3],[s*10,23,6],1.25,silver);
  tube(R,trunk,'Tirante posterior '+s,[s*5,0,-5],[s*9,24,-5],1.1,steel);
 }
 shell(R,trunk,'Torax esculpido',[ [19,7.5,6.5,0,0],[23,11,8.3,0,0],[31,17.5,10.8,0,0],[40,19.5,10.4,0,0],[43,17,8.5,0,0],[48,8,6,0,0] ],silver);
 for(const s of [-1,1]){
  tube(R,trunk,'Filete do torax '+s,[s*7,23,6.4],[s*14,39,7.4],.52,steel);
  tube(R,trunk,'Clavicula '+s,[s*5,46,0],[s*19,39,0],2.2,steel);
 }
 const neck=J(R,trunk,'pescoco',[0,48,0],'z',-30,30);
 tube(R,neck,'Pescoço metalico',[0,-1,0],[0,12,0],3,steel);
 for(const s of [-1,1])tube(R,neck,'Tendon cervical '+s,[s*2,0,-2],[s*3.7,11,-4],.85,black);
 const head=J(R,neck,'cabeca',[0,11,0],'y',-45,45);
 shell(R,head,'Cabeca humanoide',[ [0,4,4,0,3],[3,6.7,6.7,0,2],[9,9.2,8.2,0,1],[18,10.3,9.5,0,-.5],[24,6.4,6,0,-.5],[26,1,.8,0,-.5] ],silver);
 ell(R,head,'Placa facial',[0,11,8],[6.9,9,1.7],pearl);
 ell(R,head,'Naso',[0,8,10.4],[1.0,1.9,1.3],silver);
 for(const s of [-1,1]){
  hub(R,head,'Disco auricular '+s,[s*9,13,0],4.8,'x',s);
  ell(R,head,'Fenda ocular '+s,[s*3.2,13,9.8],[1.9,.55,.35],navy,'sensor');
 }
 for(const s of [-1,1]){
  const n=s<0?'e':'d';
  const h=J(R,P,'quadril_'+n,[s*10,95,0],'z',-105,105,'Abducao quadril '+n);
  hub(R,h,'Rotor quadril '+n,[s*3,0,0],7,'x',s);
  const hx=J(R,h,'flexao_quadril_'+n,[0,0,0],'x',-95,100,'Flexao quadril '+n);
  limb(R,hx,'Coxa afilada '+n,[0,-5,0],[0,-42,0],6.2,azure);
  tube(R,hx,'Longarina femoral '+n,[0,-3,0],[0,-42,0],2,navy);
  const k=J(R,hx,'joelho_'+n,[0,-43,0],'x',-5,135);
  hub(R,k,'Rotor joelho '+n,[0,0,0],5.7,'x',s);
  limb(R,k,'Canela esculpida '+n,[0,-3,0],[0,-38,0],4.8,silver);
  tube(R,k,'Tibia '+n,[0,-1,0],[0,-39,0],1.65,navy);
  const ankle=J(R,k,'tornozelo_'+n,[0,-39,0],'x',-45,70);
  hub(R,ankle,'Tornozelo '+n,[0,0,0],3.9,'x',s);
  shell(R,ankle,'Sapatilha pontuda '+n,[[-15,1.7,2.7,0,8],[-11,3.8,4.5,0,5],[-5,4.3,5.2,0,2],[0,3.2,3.2,0,0]],navy);
  const sh=J(R,trunk,'ombro_'+n,[s*21,39,0],'z',-175,175);
  hub(R,sh,'Rotor ombro '+n,[0,0,0],6.4,'z',1);
  const sx=J(R,sh,'flexao_ombro_'+n,[0,0,0],'x',-100,115);
  limb(R,sx,'Braco superior afilado '+n,[0,-4,0],[0,-31,0],3.9,azure);
  const el=J(R,sx,'cotovelo_'+n,[0,-31,0],'z',-125,125);
  hub(R,el,'Rotor cotovelo '+n,[0,0,0],3.7,'z',1);
  limb(R,el,'Antebraco afilado '+n,[0,-3,0],[0,-29,0],3.1,silver);
  const wrist=J(R,el,'pulso_'+n,[0,-29,0],'x',-65,65);
  hub(R,wrist,'Junta do pulso '+n,[0,0,0],2.1,'x',s);
  tube(R,wrist,'Acoplamento da mao '+n,[0,0,0],[0,-2.8,0],1.6,steel,'articulacao');
  ell(R,wrist,'Palma '+n,[0,-4,0],[3.5,4.6,1.7],azure);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*1.7;const end=[x+(.4*i-0.6),-14+Math.abs(i-1.5),2];
   tube(R,wrist,'Falange '+n+' '+i,[x,-7,0],[end[0],-10.2,1.2],.72,silver);
   tube(R,wrist,'Dedo '+n+' '+i,[end[0],-10.2,1.2],end,.62,steel);
  }
  tube(R,wrist,'Polegar '+n,[s*2.3,-3,0],[s*5,-8,1.2],.89,silver);
 }
 // Keep the prior requested 220 mm neutral envelope, by scaling only the model.
 R.grupo.updateMatrixWorld(true);
 const sz=new T.Box3().setFromObject(R.grupo,true).getSize(new T.Vector3());
 R.corpo.scale.setScalar(220/sz.y);
 const poses={neutra:{},arabesque:{quadril_d:84,cintura:-8,torax:12,ombro_e:-58,ombro_d:142,pescoco:-9,tornozelo_e:4,pulso_e:-18,pulso_d:20},bracosAltos:{ombro_e:-157,ombro_d:157,cotovelo_e:15,cotovelo_d:-15,pulso_e:20,pulso_d:-20},passe:{quadril_d:32,flexao_quadril_d:-35,joelho_d:105,tornozelo_d:-25,ombro_e:-95,ombro_d:95}};
 return finish(R,poses,[['Arabesque','Perna horizontal e bracos assimetricos', 'arabesque'],['Quinta posicao','Bracos elevados','bracosAltos'],['Passe','Quadril e joelho flexionados','passe']]);
}
export function aranhaReferencia(R){
 // R is built by the current native arachnid constructor: preserve exact six original curved leg meshes and joints.
 const P=R.corpo;
 evidence(R);
 for(const o of R.pecas) if(o.userData.peca) o.userData.peca.imprimivel=false;
 R.nome='Arachnid Pro – referencia R56';
 R.resumo='Seis pernas originais azuis e curvas, tronco humanoide inclinavel com cintura segmentada, cabeça pequena e dois bracos curtos com cotovelo e pinça. Uso civil de manipulacao em estudo virtual.';
 const waist=J(R,P,'vertebra_1',[0,64,0],'x',-20,40,'Cintura inclinavel');
 disc(R,P,'Base do pivô da cintura',[0,64,0],11,35,steel,'x');
 shell(R,waist,'Modulo cervical inferior',[[0,10,8,0,0],[5,14,10,0,0],[17,13,10,0,0],[22,10,8,0,0]],blue);
 const upper=J(R,waist,'vertebra_2',[0,23,0],'x',-16,25,'Inclinacao da coluna');
 hub(R,upper,'Pivo da coluna',[0,0,0],6,'x');
 shell(R,upper,'Cintura superior',[[0,10,7,0,0],[7,13,9,0,0],[18,16,10,0,0]],navy);
 for(const s of [-1,1])tube(R,upper,'Tirante coluna '+s,[s*8,0,0],[s*11,17,5],1.5,steel);
 const chest=J(R,upper,'vertebra_3',[0,18,0],'x',-14,14,'Flexao toracica');
 shell(R,chest,'Carcaca toracica em V',[[0,13,9,0,0],[8,16,12,0,0],[25,25,13,0,0],[41,28,13,0,0],[47,23,11,0,0]],blue);
 for(const s of [-1,1]){
  tube(R,chest,'Longarina toracica frontal '+s,[s*12,6,8],[s*32,39,7],2.55,silver);
  tube(R,chest,'Longarina escapular '+s,[s*12,7,-9],[s*32,39,-7],2.5,steel);
  tube(R,chest,'Travessa escápula '+s,[s*9,41,-5],[s*35,38,-5],3.1,steel);
  const sh=new T.Shape();sh.moveTo(s*5,10);sh.lineTo(s*13,13);sh.lineTo(s*27,35);sh.lineTo(s*20,40);sh.lineTo(s*5,36);sh.closePath();
  const pg=new T.ExtrudeGeometry(sh,{depth:1.7,bevelEnabled:true,bevelSize:.75,bevelThickness:.7,bevelSegments:3,steps:1});part(R,chest,'Placa do torax '+s,pg,azure,[0,0,13]);
 }
 disc(R,chest,'Painel central',[0,26,16],8,3,navy,'z');
 ring(R,chest,'Indicador ciano',[0,26,18],6,1.1,ice,'z','eletronica');
 const head=J(R,chest,'cabeca',[0,51,0],'y',-45,45,'Giro da cabeca');
 tube(R,chest,'Coluna pescoço',[0,44,0],[0,54,0],4.9,steel);
 shell(R,head,'Cabeca compacta humanoide',[[0,6,7,0,3],[4,11,10,0,2],[13,14,12,0,0],[22,13,11,0,0],[28,6,6,0,0],[30,.8,.8,0,0]],azure);
 ell(R,head,'Visor pequeno',[0,15,10.3],[10.2,4.8,3.1],black,'sensor');
 for(const s of [-1,1]){hub(R,head,'Orelha lateral '+s,[s*13.5,15,0],4.4,'x',s);ell(R,head,'Olho ciano '+s,[s*4.8,15,13.4],[2.2,2.0,.8],ice,'eletronica');}
 for(const s of [-1,1]){
  const n=s<0?'e':'d';
  const sh=J(R,chest,'braco_'+n,[s*37,37,0],'x',-100,60,'Ombro '+n);
  hub(R,sh,'Rotor ombro '+n,[s*3,0,0],9,'x',s);
  limb(R,sh,'Carcaca braco '+n,[0,-5,0],[0,-37,3],6.5,azure);
  const el=J(R,sh,'cotovelo_'+n,[0,-39,3],'x',-115,40,'Cotovelo '+n);
  hub(R,el,'Rotor cotovelo '+n,[0,0,0],6.5,'x',s);
  limb(R,el,'Carcaca antebraco '+n,[0,-4,0],[0,-34,0],5.9,blue);
  const w=J(R,el,'pulso_'+n,[0,-35,0],'y',-45,45,'Pulso '+n);
  hub(R,w,'Junta do pulso '+n,[0,0,0],3.4,'y',-1);
  tube(R,w,'Acoplamento pinca '+n,[0,0,0],[0,-4.5,0],2.5,steel,'articulacao');
  ell(R,w,'Base compacta da pinca '+n,[0,-3,0],[8,6,7],navy);
  for(const side of [-1,1]){
   const k='pinca_'+n+(side===-1?'_a':'_b'),f=J(R,w,k,[side*5,-6,0],'z',-28,28,'Dedo da pinça '+n);
   tube(R,f,'Falange '+k,[0,0,0],[side*4,-11,0],2.4,silver);
   tube(R,f,'Ponta de garra '+k,[side*4,-11,0],[-side*1.5,-19,0],2.2,navy);
   ell(R,f,'Almofada de agarre '+k,[-side*1.7,-19,0],[2.5,2.1,2.6],black);
  }
 }
 const poses={neutra:{braco_e:-20,braco_d:-20,cotovelo_e:-24,cotovelo_d:-24},inclinar:{vertebra_1:26,vertebra_2:12,braco_e:-28,braco_d:-28,cotovelo_e:-36,cotovelo_d:-36},abrir:{braco_e:-36,braco_d:-36,cotovelo_e:-30,cotovelo_d:-30,pinca_e_a:-22,pinca_e_b:22,pinca_d_a:-22,pinca_d_b:22},recolher:{braco_e:18,braco_d:18,cotovelo_e:-75,cotovelo_d:-75,pinca_e_a:8,pinca_e_b:-8,pinca_d_a:8,pinca_d_b:-8}};
 return finish(R,poses,[['Inclinar tronco','Flexao virtual dos segmentos da coluna','inclinar'],['Abrir pinças','Abre os dois pares de dedos','abrir'],['Recolher braços','Ombros e cotovelos','recolher']]);
}

