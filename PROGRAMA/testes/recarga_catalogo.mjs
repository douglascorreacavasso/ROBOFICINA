// Executar no navegador da bancada, com importmap do Estúdio.
export async function verificarCatalogo() {
  const [{Ator},{CATALOGO,criarRobo,add},{aplicar,exportar},{cenasAcoes},{logicaDe},{E},programa,T]=await Promise.all([
    import('/mundo.js'),import('/robos.js'),import('/correcoes.js'),import('/estudio/movimentos.js'),
    import('/estudio/ficha.js'),import('/estudio/nucleo.js'),import('/estudio/programa.js'),import('three')
  ]);
  const falhas=[],resultado=[];
  const original=E.A;
  if(CATALOGO.length!==19||CATALOGO.some(c=>c.id==='bmo_brux'))falhas.push('Catálogo duplicado ou incompleto');
  try {
    for(const {id} of CATALOGO) {
      const R=criarRobo(id,true),cargas=[],check=(ok,m)=>{if(!ok)falhas.push(id+' • '+m)};
      R.grupo.traverse(o=>{if(o.userData.carga)cargas.push(o.userData.carga)});
      await Promise.all(cargas);
      await aplicar(R,id,add);
      const a=new Ator(R,{},null);E.A={ator:a};
      const cenas=cenasAcoes(R), l=logicaDe(R);
      check(!!R.energia?.via,'Sem informação de alimentação');
      check(!programa.conferir(l.blocos,R).r.some(([x])=>x==='er'),'Bloco inválido');
      check(a.velMax||!cenas.some(c=>c.anda||c.vira),'Deslocamento de robô fixo');
      if(!a.velMax)check(!await a.girar(90)&&!await a.andarPara(0,10),'Comando em base fixa');
      if(id==='ortomi_umi')check(!R.juntas.balanco,'Balanço do Umi');
      if(id==='aranha_azul'){
        const pilhas=R.pecas.filter(p=>p.userData.peca.nome.startsWith('Pilha AA'));
        check(pilhas.length===3&&pilhas.every(p=>p.getWorldPosition(new T.Vector3()).y>120),'Posição das pilhas');
        check(!R.juntas.cabeca&&!R.juntas.cintura&&!await a.girar(90),'Giro da aranha');
      }
      if(id==='aibi')check(R.juntas.giro_base.max-R.juntas.giro_base.min>6.28,'Curso do prato');
      if(R.estacao) {
        const indices=new Set(exportar(R).pecas.map(p=>p.ip));
        check(!R.estacao.children.some(o=>indices.has(R.pecas.indexOf(o))),'Estação unida ao corpo');
        const base=R.estacao.getWorldPosition(new T.Vector3());
        for(let i=0;i<80;i++){
          a.pos.set(35*Math.sin(i),80*Math.cos(i));a.ang=i*.13;a.aplicarPosicao();
          check(base.distanceTo(R.estacao.getWorldPosition(new T.Vector3()))<.001,'Estação mudou de lugar');
        }
      }
      for(const sensor of [false,true]){
        const pl=programa.planejar(l.blocos.slice(1),{vel:a.velMax,vars:{},sensor:k=>k==='dist'?(sensor?8:120):sensor},6);
        check(a.velMax||!pl.ev.some(x=>x.k==='andar'||x.k==='virar'),'Blocos de tração sem motor');
      }
      resultado.push([id,R.correcao?.depois?.resumo||'pendente',cenas.length]);
      R.grupo.traverse(o=>o.geometry?.dispose());
    }
  } finally { E.A=original }
  return {resultado,falhas};
}
