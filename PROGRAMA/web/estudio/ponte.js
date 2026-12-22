// ponte.js: o que o laço 3D (app.js) e as telas novas (estudio/*) combinam entre si.
// app.js continua dono do robô, da voz, da conversa e do estado; as telas só leem e pedem por aqui.
export const ponte = {
  visivel: false,        // a cena 3D está na tela? (fora dela o laço não desenha)
  alternativa: null,     // { cena, camera, controles, tick(dt) } quando a mesa usa outra cena (carcaça, leito de impressão)
  toque: true,           // clicar no robô faz carinho; as mesas de edição desligam
  proativo: true,        // depois de 40 s parado ele se entretém sozinho
  estudio: true,         // piso de grade no lugar da mesa de madeira
  raioXEstudio: true,    // raio-X com a casca verde-água translúcida
  filtroPeca: null,      // (objeto, dadosDaPeca) => false esconde a peça
  aoTrocarRobo: [],      // (ator) depois de montar outro robô
  aoIrPara: null,        // (aba) quando uma ação pede um painel (jogo da velha, conversa…)
  aoFalar: [],           // (ator, texto)
  aoQuadro: [],          // (dt, agora) a cada quadro desenhado
  aoRedimensionar: [],
};
