import * as T from 'three';

// Medidas em mm. As interfaces internas são propostas para as réplicas.
const portas = {
  looi:[0,19,-52], eilik:[0,3,-55], eilik_dq:[0,3,-55],
  ortomi_umi:[0,19,-30], linkiki:[0,20,-37], pophie:[0,7,-37],
  bmo:[46,102,-36], kata:[0,38,-64], walle:[0,20,-26]
};
const cobre=0xe69f46, pcb=0x168579, cinza=0x424b60;
export function energia(R,add,junta){
  const id=R.id, corpo=R.corpo, emo=id.startsWith('emo');
  function parte(pai,nome,x,y,z,l,h,p,cor,categoria='eletronica',redondo=false){
    const geo=redondo?new T.CylinderGeometry(l/2,l/2,h,40):new T.BoxGeometry(l,h,p);
    const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:cor,metalness:.35,roughness:.42}));
    o.position.set(x,y,z);
    return add(R,o,pai,2,{nome,categoria,acessorio:pai===R.estacao,spec:'Proposta de réplica • dimensões estimadas',explode:[0,-20,-25]});
  }
  function usb(p,x,y,z){
    const u=parte(p,'Porta USB-C de alimentação',x,y,z,9,3.4,5,0xb9c4ce);
    const slot=new T.Mesh(new T.BoxGeometry(7.8,2.4,.6),new T.MeshStandardMaterial({color:0x161920}));
    slot.position.z=-2.4;u.add(slot);
  }
  function controle(p,x,y,z){
    parte(p,'Placa de carga e proteção da bateria',x,y,z,12,1,7,pcb,'placa');
    parte(p,'Controlador de carga',x,y+1.15,z,4,1.2,4,0x232633);
  }
  let via='USB-C', circuito='Entrada → proteção → controlador de carga → bateria → regulador → placa';
  if(portas[id]){
    const [x,y,z]=portas[id];
    if(id!=='looi') usb(corpo,x,y,z);
    if(id!=='walle') controle(corpo,x,y-.8,z+8);
  }
  if(id==='bmo'){
    for(const s of [-1,1]) parte(corpo,'Guia lateral do berço removível',s*35,41,-23,2,24,16,cinza,'estrutura');
    parte(corpo,'Berço da bateria pela escotilha',0,29,-22,72,2,18,cinza,'estrutura');
    R.passos?.push(['Manutenção','Retire a porta deslizante traseira e acesse o berço da bateria. Preservados os eixos dos membros e a refrigeração ativa do Pi.']);
  }
  if(id==='aibi'){
    const moveis=corpo.children.slice(4);
    const mesa=junta(R,'giro_base',corpo,0,0,0,'y',-180,180,70,'plataforma motorizada da base');
    const unidade=R.unidadeAibi=new T.Group();mesa.add(unidade);
    moveis.forEach(o=>unidade.add(o));
    parte(corpo,'Motor de giro da base',0,4.5,0,12,8,12,cinza,'motor',true);
    const prato=R.pecas[2];
    mesa.add(prato);
    prato.userData.peca.spec='Prato giratório com contatos e ímã, ligado ao eixo do motor';
    prato.scale.set(1.2,2.8,1.2);
    prato.position.y=9.95;
    prato.userData.posMontada.copy(prato.position);
    for(const x of [-4,4]) parte(unidade,'Contato inferior do AIBI',x,11,0,2,.4,2,cobre);
    parte(corpo,'Placa da base e driver do motor',0,4,-15,14,1,9,pcb,'placa');
    controle(unidade,0,17,0);
    via='Base USB-C • encaixe manual'; circuito='USB-C → placa da base → motor do prato e contatos → controlador no AIBI → bateria';
  }
  if(emo||id==='loona'||id==='moflin'){
    const d=R.estacao=new T.Group();R.grupo.add(d);
    const lo=id==='loona', mo=id==='moflin';
    if(id==='emo_original'){
      for(const o of R.pecas.slice(0,3))d.add(o);
      R.alturaDock=corpo.position.y;corpo.position.y=0;
    }else {
      R.alturaDock=emo?5:0;
      parte(d,lo?'Estação Loona':mo?'Ninho de carga':'Home Station',0,lo?3:mo?5:2.5,0,lo?118:mo?114:140,lo?6:mo?10:5,lo?45:mo?172:88,cinza,'estrutura');
    }
    if(lo){
      const inc=R.juntas.corpo_inclina.obj;
      parte(d,'Coluna de alinhamento',0,36,5,55,60,15,cinza,'estrutura');
      for(const x of [-9,9]){
        parte(inc,'Contato de peito '+(x<0?'A':'B'),x-inc.position.x,65-inc.position.y,38-inc.position.z,6,7,3,cobre);
        parte(d,'Pino de mola da estação',x,65,-7,4,4,14,cobre);
      }
    }else if(emo){
      parte(d,'Bobina transmissora • marca esquerda',-24,R.alturaDock-.6,-2,19,1,19,cobre,'eletronica',true);
      controle(corpo,0,68,-17);
    }else{
      for(const x of [-3.2,3.2]){
        parte(d,'Contato do ninho',x,11,-40,5,2,5,cobre);
        parte(corpo,'Contato inferior',x,13.25,-40,5,2.5,5,cobre);
      }
      controle(corpo,0,15,-40);
    }
    usb(d,0,emo&&id==='emo'?2.5:4,lo?-21:mo?-85:id==='emo'?-43:-34);
    parte(d,'Placa de alimentação da estação',0,2,lo?14:-22,19,1,9,pcb,'placa');
    // A estação é um conjunto elétrico separado. Nunca desenhar cabo atravessando o ar até o robô.
    const placa=d.children.find(o=>o.userData.peca.nome.startsWith('Placa de alimentação'));
    for(const o of [...d.children]){
      if(!/USB-C|Pino de mola|Bobina|Contato do ninho/.test(o.userData.peca.nome))continue;
      for(const lado of (lo&&o.position.y>20||mo&&o.position.y>8?[Math.sign(o.position.x)]:[-1,1])){
        const a=placa.position.clone(),b=o.position.clone();a.x+=lado*2;b.x+=lado*.6;
        const curva=new T.CatmullRomCurve3([a,new T.Vector3(b.x,2,lo?4:b.z*.72),...(lo&&b.y>20?[new T.Vector3(b.x,b.y-4,4)]:[]),b]);
        const fio=new T.Mesh(new T.TubeGeometry(curva,20,.32,6,false),new T.MeshStandardMaterial({color:lado===1?0xc94736:0x222635}));
        d.add(fio);

      }
    }
    for(const o of d.children)if(o.userData.peca)o.userData.peca.acessorio=true;
    R.distDock=lo?53:0;
    const z=lo?190:mo?220:162;
    R.doca=new T.Vector3(0,0,z);
    R.sincronizarBase=()=>{
      R.grupo.updateMatrix();
      d.matrix.copy(R.grupo.matrix).invert().multiply(new T.Matrix4().makeTranslation(...R.doca.toArray()));
      d.matrixAutoUpdate=false;d.matrixWorldNeedsUpdate=true;
    };
    R.sincronizarBase();
    via=lo?'Dois contatos no peito':mo?'Ninho • colocação manual':'Indução • pé esquerdo';
    circuito='USB-C → placa da estação → '+(emo?'bobina transmissora ⇢ receptor no pé esquerdo':lo?'pinos de mola ⇢ contatos do peito':'contatos do ninho ⇢ receptor inferior')+' → controle de carga → bateria';
  }
  if(id==='kata'){
    const d=R.estacao=new T.Group(); R.grupo.add(d);
    parte(d,'Ninho KATA',0,1,0,180,2,188,cinza,'estrutura');
    parte(d,'Módulo traseiro do ninho',0,22,-89,55,40,10,cinza,'estrutura');
    parte(d,'Placa do ninho',0,30,-89,38,1,8,pcb,'placa');
    parte(d,'Acoplador da cauda',0,38,-74,10,4,20,cobre);
    usb(d,0,20,-94);
    for(const o of d.children)o.userData.peca.acessorio=true;
    R.doca=new T.Vector3(0,0,-128);R.distDock=0;R.alturaDock=2;
    R.sincronizarBase=()=>{
      R.grupo.updateMatrix();d.matrix.copy(R.grupo.matrix).invert().multiply(new T.Matrix4().makeTranslation(...R.doca.toArray()));
      d.matrixAutoUpdate=false;d.matrixWorldNeedsUpdate=true;
    };
    R.sincronizarBase();
    via='Ninho KATA • encaixe traseiro proposto';circuito='USB-C → placa do ninho → acoplador na cauda → controle de carga → bateria';
  }
  if(id==='aranha_azul'||id==='aranha_meped'){
    via='Pilhas removíveis';circuito=id==='aranha_azul'?'3 AA no topo da cabeça → chave → placa de som e luz → motores. Sem recarga interna.':'4 AA removíveis → chave → placa. Recarga externa apenas de células recarregáveis.';
  }else if(id.startsWith('aranha')){
    via='Pack removível';circuito='Pack → conector polarizado → proteção → regulador → servos. Recarga externa.';
    const bat=R.pecas.find(o=>o.userData.peca.categoria==='bateria');
    if(bat)parte(bat.parent,'Conector de bateria removível',bat.position.x+24,bat.position.y,bat.position.z,6,5,6,cobre);
  }
  R.capacidades=(R.capacidades||[]).filter(([k])=>k!=='balancar'&&!(R.semDirecao&&k==='girar'));
  R.energia={via,circuito};
  R.passos?.push([via,circuito]);
}


