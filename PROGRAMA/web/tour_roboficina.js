// ROBOFICINA · passo a passo com balões (refeito em 22/12/2026 para as telas novas). Texto curto: "primeiro faça isto, depois isto".
'use strict';
(() => {
  const tela = nome => async () => { if (window.__estudio.tela !== nome) await window.__estudio.ir(nome); };
  Tour.registrar({
    nome: 'principal', titulo: 'Passo a passo da ROBOFICINA', passos: [
      { alvo: '#gr', titulo: 'Primeiro, escolha o robô', texto: 'Cada cartão é um robô do catálogo ou um projeto seu. Clique para abrir o projeto inteiro. O original fica protegido: editar cria uma cópia.', antes: tela('hub') },
      { alvo: '#tela .pn', titulo: 'Visão Geral: o robô completo', texto: 'Aqui ficam a ficha, a mecânica, os sensores, a placa e o programa dele. Clique em cada parte para ver os detalhes.', antes: tela('visao') },
      { alvo: '#pc', titulo: 'Mexa com o robô', texto: 'Arraste para girar, use a roda para aproximar e clique nele para fazer carinho.' },
      { alvo: '#nt', titulo: 'Ensine com 👍 e 👎', texto: 'Depois de ele fazer algo, diga se gostou. Isso fica guardado no aprendizado do programa.' },
      { alvo: '#topo [data-ir=m1]', titulo: '1. Corpo', texto: 'A carcaça: forma, espessura da parede, furos e medidas.', antes: tela('m1') },
      { alvo: '#topo [data-ir=m2]', titulo: '2. Mecânica', texto: 'Motores e juntas, com o ângulo máximo e a força que cada um precisa fazer.', antes: tela('m2') },
      { alvo: '#topo [data-ir=m3]', titulo: '3. Sensores', texto: 'Escolha o sensor, veja o que ele enxerga e como o robô deve reagir.', antes: tela('m3') },
      { alvo: '#topo [data-ir=m4]', titulo: '4. Circuitos', texto: 'As ligações entre a placa e cada peça. O programa avisa quando dois fios usam o mesmo pino.', antes: tela('m4') },
      { alvo: '#topo [data-ir=m5]', titulo: '5. Programação', texto: 'Monte com blocos, veja o código do Arduino ou descreva em português.', antes: tela('m5') },
      { alvo: '#topo [data-ir=m6]', titulo: '6. Bancada 3D', texto: 'Solte o robô numa pista, num labirinto ou numa rampa e veja se ele dá conta.', antes: tela('m6') },
      { alvo: '#topo [data-ir=fab]', titulo: '7. Fabricação', texto: 'As peças arrumadas na mesa da impressora, com tempo e filamento estimados.', antes: tela('fab') },
      { alvo: '#topo [data-ir=elab]', titulo: 'Bancada E-Lab', texto: 'Para qualquer eletrônica. Desenhe um circuito ou use a foto de uma placa, simule e deixe o detetive dizer onde pôr o multímetro.', antes: tela('elab') },
      { alvo: '#topo [data-aj]', titulo: 'Quando precisar de ajuda', texto: 'Os atalhos do teclado e este passo a passo ficam aqui.' },
    ],
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tour]'); if (b) Tour.iniciar(b.dataset.tour);
    const m = ev.target.closest('[data-manual]');
    if (m) fetch('/api/abrir_pasta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ qual: 'programa' }) }).catch(() => {});
  });
})();
