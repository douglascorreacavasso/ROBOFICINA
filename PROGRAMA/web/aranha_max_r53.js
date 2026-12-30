// ROBOFICINA: Aranha MAX independente. Conceito mecanico e anatomico, nao fabricar.
import * as THREE from 'three';
import { criarAranhaOriginalR52,faseOriginalR52 } from './aranha_original_r52.js';
import { junta,add } from './robos.js';
import { Rosto } from '/nucleo/rosto.js';
import { tela,camera } from '/nucleo/pecas.js';
const TAU=2*Math.PI, rad=d=>d*Math.PI/180;
const M=color=>new THREE.MeshStandardMaterial({color,roughness:.46,metalness:.14});
const OR=M(0xf7660b), G=M(0x252a2d), S=M(0x78858d), C=M(0x39a7d1);
export function faseBracosMax(theta){
 if(!Number.isFinite(theta))throw Error('fase invalida');
 const f=((theta%TAU)+TAU)%TAU, up=.5-.5*Math.cos(f), close=.5+.5*Math.sin(f);
 // Um motor de bracos, uma fase; ombros/cotovelos/garras sao seguidores dependentes.
 // Cursos e relacoes sao proposta, sem mecanismos internos medidos.
 const joints={};
 for(const k of ['e','d']){
  joints['braco_'+k]=-24*up;
  joints['cotovelo_'+k]=-10*up;
  joints['garra_'+k+'_esq']=18*close;
  joints['garra_'+k+'_dir']=-18*close;
 }
 return {theta:f,joints,armMotor:1,grip:close,lift:up};
}
export function criarAranhaMaxR53(){
 // Nova instancia: apenas reaproveita a base de estudo, nunca altera a original existente.
 const R=criarAranhaOriginalR52();R.id='aranha_max_r53_estudo';R.grupo.name=R.id;R.nome='Aranha Max - Estudo R53 (montagem reprovada)';
 R.tipo='conceito';R.fabricante='ROBOFICINA - estudo conceitual';R.medidas={l:164,p:176,a:170,peso:0,fonte:'dimensoes unicamente propostas para visualizacao; medir antes de projetar'};
 R.resumo='Aranha Max independente: base seis pernas movida por um motor; segundo motor exclusivo dos bracos maiores, garras passivas por acoplamento, cabeca compacta, tela e camera propostas como componentes fisicos.';
 R.energia={via:'alimentacao de dois motores e eletronica: a dimensionar',circuito:'Nenhum circuito escolhido ou hardware autorizado. Requisitos de corrente e torque em aberto.'};
 // Remove so da instancia Max as cascas, cabeca, LED, bracos e eletronica antigos da instancia clonada.
 const remove=R.pecas.filter(o=>o.userData.peca.passo>=4);
 for(const o of remove)o.removeFromParent();
 R.pecas=R.pecas.filter(o=>!remove.includes(o));
 for(const n of ['braco_e','braco_d']){R.juntas[n].obj.removeFromParent();delete R.juntas[n];}
 const P=R.corpo;
 function mesh(p,n,geo,col,x,y,z,step,cat='estrutura',spec='dimensao e material a definir'){
  const o=new THREE.Mesh(geo,col);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;
  return add(R,o,p,step,{nome:n,categoria:cat,imprimivel:false,material:'visual; sem material validado',spec:spec+'; nao fabricar',explode:[x*.2,(step-3)*12,z*.2]});
 }
 const ell=(p,n,x,y,z,rx,ry,rz,col,step,cat,spec)=>{
  const a=mesh(p,n,new THREE.SphereGeometry(1,24,16),col,x,y,z,step,cat,spec);a.scale.set(rx,ry,rz);return a;};
 const box=(p,n,x,y,z,a,b,c,col,step,cat,spec)=>mesh(p,n,new THREE.BoxGeometry(a,b,c),col,x,y,z,step,cat,spec);
 const rod=(p,n,A,B,r,col,step,spec)=>{
  const a=new THREE.Vector3(...A), b=new THREE.Vector3(...B),D=b.clone().sub(a),q=a.clone().add(b).multiplyScalar(.5),o=mesh(p,n,new THREE.CylinderGeometry(r,r,D.length(),20),col,...q.toArray(),step,'estrutura',spec);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize());return o;};
 ell(P,'Corpo Max alongado (envelope)',0,87,0,28,46,21,OR,4,'casca','corpo mais longo que estudo original; interior e fixacao a modelar');
 box(P,'Motor exclusivo dos bracos (envelope)',0,102,-4,18,23,16,S,4,'motor','segundo motor requerido; tipo, corrente, reducao, torque e transmissao a definir');
 box(P,'Placa de controle/tela/camera (reserva)',0,82,-12,18,4,24,G,4,'eletronica','volume reservado; nao é circuito');
 box(P,'Reserva de energia (envelope)',0,65,12,28,13,16,G,4,'bateria','capacidade, tensao, protecao e corrente nao dimensionadas');
 const head=ell(P,'Cabeca Max menor (envelope)',0,147,0,28,20,18,OR,6,'casca','56 x 40 x 36 mm propostos, original visual 84 x 64 x 50 mm');
 const ro=new Rosto('emo',320,160);R.rostos.push(ro);
 const screen=tela(38,20,ro.canvas,'Tela fisica proposta Max','LCD/OLED real a selecionar; area visivel 38 x 20 mm de proposta; canvas apenas visualizacao',1.8,0x111111,2.5);
 screen.grupo.position.set(0,145,17);R.telas.push(screen);add(R,screen.grupo,P,6,{imprimivel:false,material:'modulo fisico a selecionar; envelope'});
 const cam=camera('Camera fisica proposta Max','modulo optico real a selecionar; sem captura ou comando',8);cam.rotation.x=Math.PI/2;cam.position.set(0,159,14);add(R,cam,P,6,{imprimivel:false,material:'modulo fisico a selecionar; envelope'});
 const ends=[];
 for(const [side,sg] of [['e',-1],['d',1]]){
  const shoulder=junta(R,'braco_'+side,P,sg*39,105,18,'x',-24,0,120,'Ombro seguidor '+side);
  ell(shoulder,'Alojamento ombro '+side,0,0,0,7,7,7,S,5,'estrutura','pivo e mancal a modelar');
  rod(shoulder,'Braco maior '+side,[0,-3,2],[0,-36,24],6,OR,5,'segmento proposto, carga a dimensionar');
  const elbow=junta(R,'cotovelo_'+side,shoulder,0,-40,26,'x',-10,0,120,'Cotovelo seguidor '+side);
  ell(elbow,'Alojamento cotovelo '+side,0,0,0,6,6,6,S,5,'estrutura','pivo e mancal a modelar');
  rod(elbow,'Antebraco longo '+side,[0,-3,2],[0,-35,29],5,OR,5,'segmento proposto, carga a dimensionar');
  const wrist=new THREE.Group();wrist.position.set(0,-39,32);elbow.add(wrist);
  box(wrist,'Palma garra '+side,0,0,0,14,9,12,G,5,'mecanica','envelope; mecanismo real de pinça e abertura a definir');
  for(const [jaw,jsg] of [['esq',-1],['dir',1]]){
   const j=junta(R,'garra_'+side+'_'+jaw,wrist,jsg*7,-5,0,'z',jaw==='esq'?0:-18,jaw==='esq'?18:0,120,'Mandibula seguidora '+side+' '+jaw);
   rod(j,'Dedo garra '+side+' '+jaw,[0,0,0],[jsg*3,-10,6],3,S,5,'garra proposta de manipulacao, nao peça final');
   rod(j,'Ponta garra '+side+' '+jaw,[jsg*3,-10,6],[-jsg*2,-19,10],2.5,OR,5,'garra proposta de manipulacao, nao peça final');
   const endpoint=new THREE.Object3D();endpoint.name='tip_'+side+'_'+jaw;endpoint.position.set(-jsg*2,-19,10);j.add(endpoint);ends.push(endpoint);
  }
 }
 const drive=R.juntas.disco_fase.obj;R.sentidoVirtualR52=1;
 const set=(n,g)=>{const j=R.juntas[n];if(!j)throw Error('junta desconhecida '+n);const v=rad(g);if(v<j.min-1e-8||v>j.max+1e-8)throw Error('limite '+n);j.obj.rotation[j.eixo]=v;j.valor=j.alvo=v;};
 R.poseMarchaMax=(theta,active=true,setter=set)=>{
  const q=faseOriginalR52(active?theta:0);for(const l of q.legs){setter('perna_giro_'+l.id,active?l.yawGraus:0);setter('perna_'+l.id,active?l.pitchGraus:0);}drive.rotation.y=active?q.theta:0;R.grupo.updateMatrixWorld(true);return q;
 };
 R.poseBracosMax=(theta,active=true,setter=set)=>{
  const q=faseBracosMax(active?theta:0);for(const [n,v] of Object.entries(q.joints))setter(n,active?v:0);R.grupo.updateMatrixWorld(true);return {phase:q,tipPositions:ends.map(e=>e.getWorldPosition(new THREE.Vector3()).toArray())};
 };
 // Marcha independente: nunca envia comando para os bracos.
 R.marcha=(a,f,on)=>R.poseMarchaMax(f*R.sentidoVirtualR52,on,(n,v)=>a.j(n,v));
 R.poseFaseR52=undefined;
 R.evidencia={conceitoVirtual:true,versao:'Max R53 distinta da original, Pro e Plus',motoresAtivosPropostos:2,doFAtuados:2,passivas:'12 juntas das pernas; 2 ombros, 2 cotovelos, 4 mandíbulas, todas acopladas por suas fases; nao sao servos independentes',original:'base de estudo R52, montagem reprovada, nao substitui origem',cabeca:{originalEnvelope_mm:[84,64,50],maxEnvelope_mm:[56,40,36],telaFisicaProposta:true,cameraFisicaProposta:true},controleBracos:'garras e bracos seguem uma unica fase propria; mecanismo de engrenagens/cames/haste nao dimensionado',fabricacao:false,acionamento:false,homologado:false,encaixe:{estado:'reprovado',pecas:64,atravessa:68,sem_eixo:20,solta:8},incertezas:['torque, cargas, capacidade de agarrar','perfil mecanico dos seguidores e transmissao do segundo motor','alcance fisico, folgas, estabilidadade e centro de massa real','selecao de tela, camera e alimentacao','montagem original de base ainda reprovada']};
 R.stlFicha=null;R.capacidades=[['andar','Tripes em fase de um motor','hipotese R52'],['manipular','Bracos e garras do segundo motor','cinematica acoplada proposta'],['ver','Camera fisica proposta','componente nao acionado'],['expressar','Tela fisica proposta','canvas de preview']];
 R.passos=[['Base','Herda a arquitetura de estudo R52, sem copiar uma montagem fisica ainda nao validada.'],['Corpo e cabeca','Corpo alongado; cabeca menor com volumes reservados de tela e camera.'],['Bracos','Segundo motor dedicado com duas fases acopladas; projeção de transmissao, eixos e mancais requer medicao e projeto.'],['Garras','Abertura/fechamento dependente do mesmo motor; confirmar forca e alcance ao solo antes de fabricar.'],['Seguranca','Sem autorizacao de fabricacao, bateria ou acionamento.']];
 R.poseMarchaMax(0,false);R.poseBracosMax(0,false);
 return R;
}
