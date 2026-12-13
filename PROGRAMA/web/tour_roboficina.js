// ROBOFICINA · passo a passo com balões (02/12/2026; padrão de todos os programas: E:\PROJETOS\_COMUM\TOUR_GUIADO). Texto curto: "primeiro faça isto, depois isto".
'use strict';
(() => {
  const aba = nome => () => { const b = document.querySelector(`#fita [data-aba="${nome}"]`); if (b) b.click(); };
  Tour.registrar({
    nome: 'principal', titulo: 'Passo a passo da ROBOFICINA', passos: [
      { alvo: '#listaRobos', titulo: 'Primeiro, escolha o robô', texto: 'Clique no nome de um dos 15 robôs dos vídeos. O BMO é o modelo aberto do Bren Poly, feito dos arquivos de impressão do próprio criador.', antes: aba('capacidades') },
      { alvo: '#vistas', titulo: 'Montado, explodido ou raio-X', texto: 'Montado mostra o robô inteiro. Explodido separa as peças. Raio-X deixa a casca transparente e mostra a placa, os servos e os fios por dentro.' },
      { alvo: '#cameras', titulo: 'Escolha o ângulo', texto: 'Frente, lado, 3/4, cima, trás ou perto. Dá também para arrastar a cena com o mouse e usar a roda para aproximar.' },
      { alvo: '#cena', titulo: 'Mexa com o robô', texto: 'Clique nele para fazer carinho (cabeça, barriga ou costas), dê dois cliques para cutucar e arraste para movê-lo na mesa.' },
      { alvo: '#lateral .grade', titulo: 'Sacudir, levantar, virar…', texto: 'Estes botões fazem coisas com o robô: sacudir, tirar da mesa, virar de cabeça para baixo, jogar uma bolinha, tocar música e fazer barulho.' },
      { alvo: '#painel', titulo: 'Capacidades: o que ele faz', texto: 'Aqui fica a lista do que o robô real faz, cada uma com o minuto do vídeo de onde veio. Clique numa capacidade para ele fazer.', antes: aba('capacidades') },
      { alvo: '#bGostei', titulo: 'Ensine com 👍 e 👎', texto: 'Depois de ele fazer algo, diga se gostou. Isso vira peso no aprendizado do próprio programa (o grafo da ROBOFICINA).' },
      { alvo: '#painel', titulo: 'Conversa', texto: 'Escreva e aperte Enter (ex.: "que horas são", "me conta uma piada"). No BMO, "Ei, BMO" acorda o agente: ele escuta, pensa e fala, com o rosto de cada estado.', antes: aba('conversa') },
      { alvo: '#painel', titulo: 'Emoções', texto: 'Escolha uma expressão ou misture duas: o rosto muda na tela do robô.', antes: aba('emocoes') },
      { alvo: '#painel', titulo: 'Peças', texto: 'A lista de todas as peças, com material, medida e o que é impresso. Clique numa para destacá-la no robô.', antes: aba('pecas') },
      { alvo: '#painel', titulo: 'Montagem', texto: 'O passo a passo para montar o robô de verdade. Mova o controle para ver as peças entrando em ordem.', antes: aba('montagem') },
      { alvo: '#painel', titulo: 'Juntas', texto: 'Cada articulação com seu limite em graus. Mexa nas barras para ver o robô se movendo.', antes: aba('juntas') },
      { alvo: '#painel', titulo: 'Mesa com vários', texto: 'Ponha um segundo robô na mesa para ver os dois reagindo um ao outro.', antes: aba('mesa') },
      { alvo: '#painel', titulo: 'Criar robô', texto: 'Três jeitos: clone por imagem (foto ou esboço), réplica (olhando o real) e do zero (o programa pergunta e você aponta).', antes: aba('criar') },
      { alvo: '#painel', titulo: 'Circuito', texto: 'A parte de dentro: pino por pino de cada peça e a lógica do que ele faz em cada situação.', antes: aba('circuito') },
      { alvo: '#painel', titulo: 'Oficinas: montar, hardware, programar, dirigir', texto: 'Quatro oficinas. Montagem é a mesa do Arduino: você puxa cada fio da peça até o pino da placa. Hardware escolhe as peças reais, solda e responde se funcionaria na vida real. Programação escreve em português e vira código de Arduino. Bancada põe o robô na mesa com física e você dirige pelo controle remoto, na velocidade que o circuito dá.', antes: aba('oficinas') },
      { alvo: '#painel', titulo: 'Impressão 3D', texto: 'As peças em STL, já em milímetros. O BMO oficial traz os arquivos do criador (uso pessoal, não comercial, com crédito).', antes: aba('imprimir') },
      { alvo: '#painel', titulo: 'Aprendizado', texto: 'O que o programa registrou e aprendeu: episódios, notas suas e as regras, fórmulas e receitas que ele minerou.', antes: aba('aprendizado') },
      { alvo: '#bLetra', titulo: 'Letra maior', texto: 'O botão A+ aumenta a letra em três tamanhos.' },
      { alvo: '#fita [data-aba=ajuda]', titulo: 'Quando precisar de ajuda', texto: 'Abra a Ajuda. Lá também fica o botão para abrir a pasta com o manual em documento.', antes: aba('ajuda') },
    ],
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-tour]'); if (b) Tour.iniciar(b.dataset.tour);
    const m = ev.target.closest('[data-manual]');
    if (m) fetch('/api/abrir_pasta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ qual: 'programa' }) }).catch(() => {});
  });
})();
