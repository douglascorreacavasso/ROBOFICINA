// ROBOFICINA R52: estudo independente, baseado em observacao e relato do proprietario.
// Nao representa copia dimensional, projeto de fabricacao, nem comando de hardware.
import * as THREE from 'three';
import { novoRobo,junta,add } from './robos.js';
export const evidenciasR52 = Object.freeze({
  motorAtivo:1, pernas:6,tripes:[[1,3,5],[2,4,6]],bracosPassivos:2,
  rosto:'visor fixo + cone assimetrico + LED; nao tela',
  cicloDiscoSegundosObservado:[1.2,1.4],
  medidas:'mm de proposta visual; capa de perna ~50 mm nas fotos; disco estimado ~55-65 mm, sem retificacao de perspectiva',
  incertezas:['perfil e fase exatos do came','relacao da reducao e dentes','eixos internos ocultos','materiais','curso medido','folgas e sequencia exata','torque e alimentacao nominal'],
  fabricacao:false,acionamento:false,encaixe:{estado:'reprovado',pecas:53,atravessa:58,sem_eixo:14,solta:8}
});
const TAU=2*Math.PI;
const normalize=t=>((t%TAU)+TAU)%TAU;
// Fase do disco apos reducao, nao revolucao do eixo rapido do motor.
export function faseOriginalR52(t){
  if(!Number.isFinite(t))throw Error('fase invalida');
  const p=normalize(t), s=Math.sin(p), c=Math.cos(p), C=Math.abs(c)<1e-10?0:c;
  const legs=Array.from({length:6},(_,i)=>{
    const group=i%2===0?'A':'B', sign=i%2===0?1:-1, lift=Math.max(0,sign*C);
    return {id:i+1,grupo:group,yawGraus:sign*8*s,pitchGraus:-10*lift,apoioIdeal:lift<1e-9};
  });
  // A alavanca gira no plano horizontal e toca seguidor uma vez por volta.
  // Largura, fase e amplitude abaixo sao hipoteses; somente contagem documentada.
  const center=Math.PI/2, distance=Math.abs(Math.atan2(Math.sin(p-center),Math.cos(p-center)));
  const contact=distance<Math.PI/10, pulse=contact?0.5+0.5*Math.cos(distance*10):0;
  return {theta:p,legs,armContact:contact,armGraus:12*pulse,camGraus:p*180/Math.PI};
}
const material=(color)=>new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.07});
const OR=material(0xf7660b),BL=material(0x151b22),WT=material(0xe7ebdd),GR=material(0x747d85),CY=material(0x45a8db),GN=material(0x27ae97);
export function criarAranhaOriginalR52(){
 const R=novoRobo('aranha_original_r52_estudo',{nome:'Aranha original laranja - Estudo R52 (montagem reprovada)',fabricante:'Brinquedo de referencia, marca nao confirmada',tipo:'conceito',medidas:{l:164,p:164,a:160,peso:0,fonte:'escala visual aproximada, nao medidas de fabricacao'},locomocao:'pernas',estiloRosto:'',voz:'',personalidade:'',resumo:'Um unico motor reversivel, seis pernas em dois tripes, bracos passivos e rosto fixo. Modelo de arquitetura, dimensoes e transmissoes ocultas pendentes.'});
 R.evidencia=evidenciasR52; R.stlFicha=null;R.energia={via:'3 lugares de pilhas observados; formato e tensao nominal nao confirmados',circuito:'Somente arquitetura visual; nenhuma ligacao ou energizacao autorizada.'};
 R.capacidades=[['andar','Fase virtual sincronizada','hipotese demonstrativa'],['acenar','Toque passivo por volta','relato do proprietario']];
 const P=R.corpo;
 function m(parent,name,g,mat,x,y,z,stage,ev,category='estrutura'){
  let o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;
  return add(R,o,parent,stage,{nome:name,categoria:category,imprimivel:false,spec:ev+'; nao fabricar',material:'visual, nao material real',explode:[x*.25,(stage-3)*14,z*.25]});
 }
 const ell=(p,n,x,y,z,rx,ry,rz,col,stage,ev,category)=>{
  const o=m(p,n,new THREE.SphereGeometry(1,24,16),col,x,y,z,stage,ev,category);o.scale.set(rx,ry,rz);return o;};
 const box=(p,n,x,y,z,a,b,c,col,stage,ev,category)=>m(p,n,new THREE.BoxGeometry(a,b,c),col,x,y,z,stage,ev,category);
 const cyl=(p,n,x,y,z,rt,rb,h,col,stage,ev,category)=>m(p,n,new THREE.CylinderGeometry(rt,rb,h,40),col,x,y,z,stage,ev,category);
 const fixed='parte visivel nas fotografias; geometria aproximada';
 const hypothesis='volume/eixo ou dimensao hipoteticos; medir antes de validar';
 cyl(P,'Disco inferior preto',0,27,0,29,29,4,BL,1,fixed);
 cyl(P,'Disco superior preto',0,35,0,28,28,4,BL,1,fixed);
 cyl(P,'Difusor inferior (forma facial simplificada)',0,23,0,17,17,3,CY,1,fixed,'eletronica');
 for(let i=0;i<6;i++){
  const n=i+1,q=new THREE.Group(); q.rotation.y=i*TAU/6;P.add(q);
  let y=junta(R,'perna_giro_'+n,q,0,31,30,'y',-8,8,160,'Giro passivo '+n);
  let j=junta(R,'perna_'+n,y,0,0,0,'x',-10,0,160,'Elevacao passiva '+n);
  const core=box(j,'Alavanca preta '+n,0,-9,19,8,5,37,BL,2,fixed);core.rotation.x=.44;
  const c=ell(j,'Capa laranja '+n,0,-16,31,9,7,18,OR,2,fixed,'casca');c.rotation.x=.44;
  const foot=ell(j,'Ponta preta '+n,0,-25,48,8,5,9,BL,2,fixed);foot.rotation.x=.44;
  for(const k of [-1,1]) {const p=box(P,'Suporte externo '+n+' '+k,Math.sin(i*TAU/6)*29,31,Math.cos(i*TAU/6)*29,1.5,5,1.5,GR,1,hypothesis);p.position.x+=Math.cos(i*TAU/6)*k*6;p.position.z-=Math.sin(i*TAU/6)*k*6;}
 }
 // Apenas UM volume motor. Caixas e discos representam o que e visivel, sem inventar dentes.
 cyl(P,'Motor DC central unico (envelope)',0,51,0,9,9,20,GR,3,'motor central observado; dimensoes e enrolamento nao medidos','motor');
 box(P,'Caixa de reducao (envelope)',0,41,-3,18,10,24,BL,3,hypothesis);
 const cam=junta(R,'disco_fase',P,0,41,0,'y',-180,180,360,'Fase comum do disco');R.juntas.disco_fase.virtual=true;
 cyl(cam,'Disco do mecanismo comum',0,0,0,13,13,2,WT,3,hypothesis);
 box(cam,'Alavanca verde rotativa',0,4,7,5,2,19,GN,3,fixed);
 for(const [i,s] of [[1,-1],[2,1]])cyl(P,'Engrenagem branca '+i+' (envelope sem dentes)',s*11,42,-17,9,9,3,WT,3,'engrenagens visiveis; modulo, dentes e relacao nao medidos','mecanica');
 // Recipiente e carcasas: superficies simplificadas sem pretender espessuras reais.
 ell(P,'Tronco laranja (envelope)',0,76,0,31,34,22,OR,4,fixed,'casca');
 ell(P,'Cabeca laranja (envelope)',0,122,0,42,32,25,OR,6,fixed,'casca');
 ell(P,'Visor escuro FIXO',0,122,22,37,25,6,BL,6,fixed,'casca');
 const cone=cyl(P,'Cone optico assimetrico inclinado (envelope)',0,122,13,32,6,21,BL,6,'cone inclinado observado; inclinacao e encaixe exatos nao medidos','casca');cone.rotation.x=Math.PI/2+.13;
 ell(P,'LED do rosto fixo',0,122,0,2.5,2.5,2.5,CY,6,'LED unico referido pelo proprietario; local exato de encaixe pendente','eletronica');
 box(P,'Compartimento com tres lugares de pilhas (envelope)',0,145,-6,41,12,32,BL,6,fixed,'bateria');
 box(P,'Placa eletrica (envelope)',0,64,-15,17,3,24,GN,4,fixed,'eletronica');
 box(P,'Chave liga/desliga (envelope)',12,99,-19,8,5,5,BL,5,fixed,'eletronica');
 for(const [name,sg] of [['e',-1],['d',1]]){
   const j=junta(R,'braco_'+name,P,sg*34,84,0,'x',0,12,120,'Braco passivo '+name);
   ell(j,'Braco passivo '+name,0,-10,4,8,8,15,GR,5,fixed);
   ell(j,'Ponta luminosa '+name,0,-10,16,7,7,5,CY,5,fixed,'eletronica');
   box(j,'Alavanca interna do braco '+name,-sg*8,0,-2,14,3,3,BL,5,'alavanca interna observada; contato exato pendente');
 }
 R.passos=[
 ['Base','Conferir os discos, as seis alavancas, eixos e guias; trios alternados de 60 graus.'],
 ['Transmissao','Motor unico e reducao. Perfil dos cames e acoplamentos ocultos a verificar antes de copiar a montagem.'],
 ['Bracos','A alavanca verde gira e toca os seguidores passivos; nao ha um segundo motor.'],
 ['Cabeca','Visor fixo, cone assimetrico inclinado, LED e suporte das pilhas. Orientar o cone junto ao suporte antes de fechar ambas as metades.'],
 ['Fechamento','Chave, placa e guias alinhadas; parafusos apos encaixe. Sequencia exata ainda nao confirmada.']];
 R.sentidoVirtualR52=1;
 R.definirSentidoVirtualR52=s=>{if(![-1,1].includes(s))throw Error('sentido invalido');R.sentidoVirtualR52=s;};
 R.poseFaseR52=(theta,ativo=true,setter=null)=>{
   const q=faseOriginalR52(ativo?theta:0);
   const set=setter || ((n,v)=>{const j=R.juntas[n];j.obj.rotation[j.eixo]=THREE.MathUtils.degToRad(v);j.valor=j.alvo=j.obj.rotation[j.eixo];});
   for(const l of q.legs){set('perna_giro_'+l.id,ativo?l.yawGraus:0);set('perna_'+l.id,ativo?l.pitchGraus:0);}
   set('braco_e',ativo?q.armGraus:0);set('braco_d',ativo?q.armGraus:0);
   cam.rotation.y=ativo?q.theta:0;
   R.grupo.updateMatrixWorld(true);return q;
 };
 R.semDirecao=true;
 R.marcha=(a,f,on)=>R.poseFaseR52(f*R.sentidoVirtualR52,on,(n,v)=>a.j(n,v));
 R.poseFaseR52(0,false);
 return R;
}
