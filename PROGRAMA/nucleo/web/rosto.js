// rosto.js — desenha o rosto de tela dos robozinhos (ROBOFICINA e XODÓ).
// Escrito pelo Claude em 16/11/2026 (infraestrutura). Cada estilo segue o rosto visto nos vídeos:
//   emo   : dois olhos quadrados arredondados ciano, fundo preto (EMO, Living.AI)
//   eilik : olhos ciano inclinados em OLED 128x64 (Eilik, Energize Lab)
//   aibi  : olhos verdes ovais em tela pequena (AIBI Pocket, Living.AI)
//   loona : olhos amarelo-laranja grandes (Loona, KEYi Tech)
//   looi  : olhos azuis em meia-lua na tela do celular (LOOI, TangibleFuture)
//   bmo   : olhinhos pretos e boca de traço em tela verde-clara (BMO caseiro do Bren Poly)
//   walle : olhos turquesa quadrados + linha de texto embaixo (mini WALL-E do HVT Lab)
//   xodo  : rosto do bichinho do XODÓ (muda com o estágio)
// O rosto é um conjunto de parâmetros contínuos; as emoções são misturas desses parâmetros
// (assim dá para fazer expressões novas que não existem nos robôs originais).

import { desenharCaraBmo, CARA_DA_EXPRESSAO } from './bmo_caras.js';
export const ESTILOS = {
  emo:   { fundo: '#05070a', olho: '#2ffaf2', brilho: '#9ffffb', semPonto: true, forma: 'quadrado', largura: 0.262, altura: 0.31, sep: 0.055, y: 0.5, raio: 0.26, boca: 'nenhuma' },
  eilik: { fundo: '#0b0c0f', olho: '#26f0fc', brilho: '#c8fbff', semPonto: true, forma: 'desenho', largura: 0.275, altura: 0.217, sep: 0.0867, y: 0.536, raio: 0.5, boca: 'nenhuma', pixel: 4,
    desenho: [[-0.498,-0.0],[-0.485,-0.077],[-0.464,-0.151],[-0.431,-0.22],[-0.394,-0.286],[-0.349,-0.349],[-0.294,-0.404],[-0.23,-0.452],[-0.159,-0.489],[-0.079,-0.5],[0.0,-0.5],[0.076,-0.482],[0.145,-0.447],[0.211,-0.414],[0.261,-0.359],[0.313,-0.313],[0.357,-0.259],[0.387,-0.197],[0.415,-0.135],[0.435,-0.069],[0.457,0.0],[0.476,0.075],[0.493,0.16],[0.5,0.255],[0.492,0.357],[0.443,0.443],[0.362,0.499],[0.235,0.46],[0.138,0.423],[0.062,0.388],[0.0,0.388],[-0.062,0.39],[-0.132,0.407],[-0.217,0.426],[-0.309,0.426],[-0.388,0.388],[-0.446,0.324],[-0.481,0.245],[-0.5,0.162],[-0.5,0.079]] },
  aibi:  { fundo: '#06080a', olho: '#5bff5b', brilho: '#d9ffd0', forma: 'pilula', largura: 0.12, altura: 0.34, sep: 0.13, y: 0.50, raio: 0.5, boca: 'nenhuma' },
  loona: { fundo: '#0a0603', olho: '#ffb21c', brilho: '#fff1b8', forma: 'quadrado', largura: 0.19, altura: 0.27, sep: 0.11, y: 0.48, raio: 0.36, boca: 'nenhuma' },
  // LOOI: azul-claro chapado com sombra azul-escura deslocada para baixo e para a direita (fotos oficiais); meia-lua no neutro, bola quando olha atento
  looi:  { fundo: '#040607', olho: '#58dffb', brilho: '#ffffff', semPonto: true, estiloSemBrilho: true, sombra: '#0a10c0', forma: 'meialua', largura: 0.20, altura: 0.27, sep: 0.075, y: 0.46, raio: 0.5, boca: 'nenhuma' },
  bmo:   { fundo: '#bff2c8', olho: '#101810', brilho: '#101810', forma: 'ponto', largura: 0.035, altura: 0.06, sep: 0.13, y: 0.42, raio: 0.5, boca: 'traco', corBoca: '#101810' },
  // BMO do Brux (v09): tela BRANCA com rosto de meme de olhos meio fechados e sorriso de lado (foto q_0058), não o rosto verde do BMO
  bmo_brux: { fundo: '#f4f6f4', olho: '#202020', brilho: '#202020', forma: 'meialua', largura: 0.14, altura: 0.08, sep: 0.12, y: 0.40, raio: 0.5, boca: 'traco', corBoca: '#202020' },
  // BMO oficial (Bren Poly, MIT): rostos PNG do repositório be-more-agent (idle, listening, thinking, speaking, error, capturing, warmup), escolhidos pelo estado
  bmo_oficial: { fundo: '#bff2c8', olho: '#101810', brilho: '#101810', forma: 'ponto', largura: 0.035, altura: 0.06, sep: 0.13, y: 0.42, raio: 0.5, boca: 'traco', corBoca: '#101810', imagens: '/modelos/bmo_oficial/faces/' },
  walle: { fundo: '#06090b', olho: '#55dcb4', brilho: '#cffff2', semPonto: true, estiloSemBrilho: true, sombra3d: '#2fa586', forma: 'quadrado', largura: 0.27, altura: 0.235, sep: 0.083, y: 0.265, raio: 0.24, boca: 'nenhuma', texto: true },
  eilik_dq: { fundo: '#050403', olho: '#f7e002', brilho: '#fffbd0', semPonto: true, forma: 'desenho', largura: 0.266, altura: 0.284, sep: 0.0912, y: 0.572, raio: 0.5, boca: 'nenhuma', corFixa: true,
    desenho: [[-0.5,-0.0],[-0.487,-0.077],[-0.483,-0.157],[-0.473,-0.241],[-0.457,-0.332],[-0.417,-0.417],[-0.353,-0.485],[-0.255,-0.5],[-0.158,-0.485],[-0.072,-0.454],[0.0,-0.418],[0.063,-0.395],[0.119,-0.365],[0.171,-0.335],[0.222,-0.306],[0.276,-0.276],[0.332,-0.241],[0.383,-0.195],[0.434,-0.141],[0.478,-0.076],[0.494,0.0],[0.485,0.077],[0.461,0.15],[0.424,0.216],[0.393,0.286],[0.348,0.348],[0.295,0.406],[0.229,0.449],[0.158,0.485],[0.079,0.5],[0.0,0.5],[-0.079,0.5],[-0.158,0.485],[-0.232,0.456],[-0.303,0.417],[-0.359,0.359],[-0.41,0.298],[-0.442,0.225],[-0.471,0.153],[-0.48,0.076]] },
  umi:   { fundo: '#070414', olho: '#f6f7ff', brilho: '#ffffff', semPonto: true, estiloSemBrilho: true, forma: 'anel', largura: 0.155, altura: 0.44, sep: 0.095, y: 0.50, raio: 0.5, boca: 'nenhuma' },
  // robô-aranha azul: olhos em anel cortado no meio e sorriso curto (medidas da foto do Douglas)
  aranha_azul: { fundo: '#02040a', olho: '#0cf0ff', brilho: '#0cf0ff', semPonto: true, forma: 'anelCortado', largura: 0.264, altura: 0.485, sep: 0.143, y: 0.44, raio: 0.5, boca: 'traco', corBoca: '#0cf0ff', bocaY: 0.79, bocaL: 0.205, bocaCurva: 0.2, bocaTraco: 0.036, bocaBase: 0.75 },
  aranha_metal: { fundo: '#000000', olho: '#2ab4ff', brilho: '#d8fbff', semPonto: true, forma: 'desenho', contorno: true, largura: 0.246, altura: 0.475, sep: 0.183, y: 0.510, raio: 0.5, boca: 'nenhuma', desenho: [[-0.139, -0.5], [-0.361, -0.384], [-0.492, -0.163], [-0.5, 0.098], [-0.413, 0.333], [-0.195, 0.476], [0.153, 0.5], [0.436, 0.468], [0.5, 0.357], [0.441, 0.137], [0.321, -0.088], [0.169, -0.299], [0.016, -0.455]] },
  xodo:  { fundo: '#120a1e', olho: '#ffd36b', brilho: '#ffffff', forma: 'oval', largura: 0.18, altura: 0.26, sep: 0.15, y: 0.46, raio: 0.5, boca: 'traco', corBoca: '#ffd36b' },
};

// Parâmetros de rosto: abertura (0 fechado..1), escala, inclinação das sobrancelhas (-1 triste .. +1 bravo),
// olharX/olharY (-1..1), boca (-1 triste..1 sorriso), bocaAberta (0..1), pupila (0..1 tamanho do brilho),
// tremor (0..1), cor (opcional), efeito (desenho por cima).
export const EXPRESSOES = {
  neutro:       { abertura: 1.0, escala: 1.00, incl: 0.0,  olharX: 0,    olharY: 0,    boca: 0.15, bocaAberta: 0,   pupila: 0.5 },
  feliz:        { abertura: 0.55, escala: 1.05, incl: 0.0, olharX: 0,    olharY: -0.1, boca: 0.8,  bocaAberta: 0.2, pupila: 0.6, arco: 1 },
  muito_feliz:  { abertura: 0.35, escala: 1.15, incl: 0.0, olharX: 0,    olharY: -0.2, boca: 1.0,  bocaAberta: 0.6, pupila: 0.7, arco: 1, efeito: 'estrelas' },
  rindo:        { abertura: 0.18, escala: 1.10, incl: 0.0, olharX: 0,    olharY: -0.1, boca: 1.0,  bocaAberta: 0.9, pupila: 0.3, arco: 1, tremor: 0.5 },
  triste:       { abertura: 0.75, escala: 0.92, incl: -0.8, olharX: 0,   olharY: 0.35, boca: -0.7, bocaAberta: 0,   pupila: 0.4, efeito: 'lagrimas' },
  bravo:        { abertura: 0.65, escala: 1.00, incl: 0.9, olharX: 0,    olharY: 0.05, boca: -0.5, bocaAberta: 0.3, pupila: 0.2, cor: '#ff4040', efeito: 'raiva' },
  furioso:      { abertura: 0.55, escala: 1.05, incl: 1.0, olharX: 0,    olharY: 0.0,  boca: -0.8, bocaAberta: 0.6, pupila: 0.1, cor: '#ff2a1a', tremor: 0.8, efeito: 'fogo' },
  medo:         { abertura: 1.15, escala: 0.82, incl: -0.5, olharX: 0,   olharY: 0.1,  boca: -0.4, bocaAberta: 0.4, pupila: 0.2, tremor: 0.9, efeito: 'suor' },
  surpreso:     { abertura: 1.30, escala: 1.12, incl: -0.2, olharX: 0,   olharY: -0.1, boca: 0.0,  bocaAberta: 1.0, pupila: 0.3, efeito: 'exclamacao' },
  sono:         { abertura: 0.12, escala: 1.00, incl: -0.2, olharX: 0,   olharY: 0.4,  boca: 0.0,  bocaAberta: 0.1, pupila: 0.0, efeito: 'zzz' },
  dormindo:     { abertura: 0.02, escala: 1.00, incl: 0.0, olharX: 0,    olharY: 0.4,  boca: 0.05, bocaAberta: 0,   pupila: 0.0, efeito: 'zzz' },
  curioso:      { abertura: 1.05, escala: 1.00, incl: 0.0, olharX: 0.55, olharY: -0.2, boca: 0.1,  bocaAberta: 0.1, pupila: 0.8, assim: 0.35, efeito: 'interrogacao' },
  apaixonado:   { abertura: 0.9, escala: 1.10, incl: 0.0, olharX: 0,     olharY: 0,    boca: 0.7,  bocaAberta: 0.1, pupila: 1.0, coracao: 1, cor: '#ff5ca8', efeito: 'coracoes' },
  tonto:        { abertura: 0.8, escala: 1.00, incl: 0.0, olharX: 0,     olharY: 0,    boca: -0.2, bocaAberta: 0.2, pupila: 0.0, espiral: 1, efeito: 'estrelas_tontura' },
  nojo:         { abertura: 0.45, escala: 0.95, incl: 0.4, olharX: -0.3, olharY: 0.2,  boca: -0.6, bocaAberta: 0.2, pupila: 0.2, assim: 0.4, cor: '#9be23a' },
  desconfiado:  { abertura: 0.38, escala: 1.00, incl: 0.5, olharX: 0.7,  olharY: 0,    boca: -0.1, bocaAberta: 0,   pupila: 0.6, assim: 0.5 },
  orgulhoso:    { abertura: 0.45, escala: 1.08, incl: 0.3, olharX: 0,    olharY: -0.3, boca: 0.6,  bocaAberta: 0,   pupila: 0.6, arco: 0.6 },
  entediado:    { abertura: 0.40, escala: 1.00, incl: -0.1, olharX: -0.4, olharY: 0.3, boca: -0.1, bocaAberta: 0,   pupila: 0.2 },
  doente:       { abertura: 0.50, escala: 0.95, incl: -0.6, olharX: 0,   olharY: 0.3,  boca: -0.5, bocaAberta: 0.2, pupila: 0.0, cor: '#9fd36a', efeito: 'espirro' },
  envergonhado: { abertura: 0.55, escala: 0.95, incl: -0.3, olharX: -0.6, olharY: 0.4, boca: 0.3,  bocaAberta: 0,   pupila: 0.5, bochecha: 1 },
  determinado:  { abertura: 0.60, escala: 1.05, incl: 0.6, olharX: 0,    olharY: -0.1, boca: 0.2,  bocaAberta: 0,   pupila: 0.9, efeito: 'brilho' },
  confuso:      { abertura: 0.85, escala: 1.00, incl: 0.0, olharX: 0.2,  olharY: 0,    boca: -0.15, bocaAberta: 0.1, pupila: 0.3, assim: 0.6, efeito: 'interrogacao' },
  faminto:      { abertura: 0.85, escala: 1.05, incl: -0.3, olharX: 0,   olharY: -0.3, boca: 0.2,  bocaAberta: 0.5, pupila: 1.0, efeito: 'baba' },
  ouvindo:      { abertura: 1.0, escala: 1.05, incl: 0.0, olharX: 0,     olharY: -0.15, boca: 0.2, bocaAberta: 0,   pupila: 0.8, efeito: 'ondas' },
  pensando:     { abertura: 0.75, escala: 1.00, incl: 0.1, olharX: 0.5,  olharY: -0.6, boca: 0.0,  bocaAberta: 0,   pupila: 0.5, efeito: 'pontinhos' },
  falando:      { abertura: 0.95, escala: 1.00, incl: 0.0, olharX: 0,    olharY: 0,    boca: 0.4,  bocaAberta: 0.5, pupila: 0.6, falar: 1 },
  arcoiris:     { abertura: 0.20, escala: 1.00, incl: 0.0, olharX: 0,    olharY: 0,    boca: 0.0,  bocaAberta: 1.0, pupila: 0.0, efeito: 'arcoiris', espiral: 1 },
  musica:       { abertura: 0.40, escala: 1.05, incl: 0.0, olharX: 0,    olharY: -0.2, boca: 0.8,  bocaAberta: 0.3, pupila: 0.6, arco: 1, efeito: 'musica' },
  baleado:      { abertura: 0.32, escala: 1.0, incl: -0.35, olharX: 0.15, olharY: 0.55, boca: 0.0, bocaAberta: 0, pupila: 0.0, efeito: 'tiro' },
  aniversario:  { abertura: 0.40, escala: 1.10, incl: 0.0, olharX: 0,    olharY: -0.2, boca: 1.0,  bocaAberta: 0.5, pupila: 0.7, arco: 1, efeito: 'bolo' },
  sol:          { abertura: 0.7, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.5, bocaAberta: 0, pupila: 0.6, efeito: 'tempo_sol' },
  chuva:        { abertura: 0.7, escala: 1.0, incl: -0.3, olharX: 0, olharY: 0.2, boca: -0.2, bocaAberta: 0, pupila: 0.6, efeito: 'tempo_chuva' },
  raio:         { abertura: 0.6, escala: 1.0, incl: 0.9, olharX: 0, olharY: 0, boca: -0.4, bocaAberta: 0.4, pupila: 0.1, cor: '#ffe14a', efeito: 'raio' },
  coelho:       { abertura: 0.6, escala: 1.05, incl: 0, olharX: 0, olharY: 0, boca: 0.6, bocaAberta: 0.1, pupila: 0.8, arco: 0.5, efeito: 'orelhas' },
  carregando:   { abertura: 0.3, escala: 1.0, incl: 0, olharX: 0, olharY: 0.3, boca: 0.1, bocaAberta: 0, pupila: 0, efeito: 'bateria' },
  foto:         { abertura: 1.0, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.3, bocaAberta: 0, pupila: 0.6, efeito: 'flash' },
  chorando:     { abertura: 0.5, escala: 1.0, incl: -0.8, olharX: 0, olharY: 0.3, boca: -0.7, bocaAberta: 0.3, pupila: 0.2, efeito: 'lagrimas' },
  choro_forte:  { abertura: 0.3, escala: 1.0, incl: -0.9, olharX: 0, olharY: 0.4, boca: -0.8, bocaAberta: 0.6, pupila: 0.1, efeito: 'lagrimas', tremor: 0.4 },
  estrelas:     { abertura: 1.0, escala: 1.1, incl: 0, olharX: 0, olharY: -0.1, boca: 0.7, bocaAberta: 0.4, pupila: 1.0, efeito: 'brilho' },
  faiscas:      { abertura: 1.0, escala: 1.1, incl: 0, olharX: 0, olharY: 0, boca: 0.1, bocaAberta: 0.2, pupila: 1.0, efeito: 'brilho' },
  xx:           { abertura: 0.3, escala: 1.0, incl: 0, olharX: 0, olharY: 0.2, boca: 0, bocaAberta: 0, pupila: 0.0 },
  d_dois:       { abertura: 1.0, escala: 1.1, incl: -0.3, olharX: 0, olharY: 0, boca: -0.6, bocaAberta: 0.8, pupila: 0.3 },
  dois_d:       { abertura: 0.6, escala: 1.1, incl: 0, olharX: 0, olharY: -0.1, boca: 1.0, bocaAberta: 0.9, pupila: 0.6, arco: 1 },
  emburrado:    { abertura: 0.6, escala: 1.0, incl: 0.5, olharX: 0, olharY: 0.1, boca: -0.4, bocaAberta: 0, pupila: 0.2 },
  piscada:      { abertura: 0.5, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.5, bocaAberta: 0, pupila: 0.5, assim: 0.6 },
  sleep_jam:    { abertura: 0.2, escala: 1.0, incl: 0, olharX: 0, olharY: 0.2, boca: 0.2, bocaAberta: 0, pupila: 0, efeito: 'musica' },
  volto_5min:   { abertura: 0.3, escala: 1.0, incl: 0, olharX: 0, olharY: 0.2, boca: 0.1, bocaAberta: 0, pupila: 0 },
  voce_perdeu:  { abertura: 0.3, escala: 1.0, incl: -0.4, olharX: 0, olharY: 0.3, boca: -0.5, bocaAberta: 0, pupila: 0 },
  assustado:    { abertura: 1.2, escala: 0.9, incl: -0.4, olharX: 0, olharY: 0.1, boca: -0.4, bocaAberta: 0.5, pupila: 0.2, tremor: 0.9, efeito: 'suor' },
  enjoado:      { abertura: 0.5, escala: 0.95, incl: 0.3, olharX: -0.3, olharY: 0.2, boca: -0.6, bocaAberta: 0.2, pupila: 0.2, cor: '#9be23a' },
  timido:       { abertura: 0.6, escala: 0.95, incl: -0.3, olharX: -0.5, olharY: 0.4, boca: 0.3, bocaAberta: 0, pupila: 0.5, bochecha: 1 },
  brilhante:    { abertura: 1.0, escala: 1.15, incl: 0, olharX: 0, olharY: -0.1, boca: 0.3, bocaAberta: 0.2, pupila: 1.0, bochecha: 1 },
  esforco:      { abertura: 0.4, escala: 1.0, incl: 0.4, olharX: 0, olharY: 0, boca: 0, bocaAberta: 0.1, pupila: 0.2 },
  pixel_sorriso:{ abertura: 0.8, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.8, bocaAberta: 0, pupila: 0.5 },
  pixel_serio:  { abertura: 0.8, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0, bocaAberta: 0, pupila: 0.5 },
  contente:     { abertura: 0.4, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.7, bocaAberta: 0, pupila: 0.5, arco: 1 },
  fofo:         { abertura: 0.5, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.5, bocaAberta: 0, pupila: 0.5 },
  irritado:     { abertura: 0.5, escala: 1.0, incl: 0.7, olharX: 0, olharY: 0.1, boca: -0.4, bocaAberta: 0, pupila: 0.2 },
  serio:        { abertura: 0.7, escala: 1.0, incl: 0.2, olharX: 0, olharY: 0, boca: 0, bocaAberta: 0, pupila: 0.5 },
  bravo_x:      { abertura: 0.6, escala: 1.0, incl: 0.9, olharX: 0, olharY: 0, boca: -0.5, bocaAberta: 0.2, pupila: 0.2, cor: '#ff4040' },
  riso_preto:   { abertura: 0.2, escala: 1.1, incl: 0, olharX: 0, olharY: -0.1, boca: 1.0, bocaAberta: 0.9, pupila: 0.3, arco: 1 },
  boca_preta:   { abertura: 0.8, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.9, bocaAberta: 0.7, pupila: 0.5 },
  inflada:      { abertura: 0.5, escala: 1.0, incl: 0.2, olharX: 0, olharY: 0.1, boca: -0.1, bocaAberta: 0, pupila: 0.3 },
  detetive:     { abertura: 0.4, escala: 1.0, incl: 0.4, olharX: 0, olharY: 0, boca: -0.3, bocaAberta: 0, pupila: 0.3 },
  fofo_sorriso: { abertura: 0.4, escala: 1.0, incl: 0, olharX: 0, olharY: 0, boca: 0.6, bocaAberta: 0, pupila: 0.5, arco: 1 },
  magica:       { abertura: 0.5, escala: 1.1, incl: 0.2, olharX: 0, olharY: -0.2, boca: 0.7, bocaAberta: 0.2, pupila: 0.9, efeito: 'magica' },
  preocupado:    { abertura: 0.82, escala: 0.96, incl: -0.65, olharX: 0.15, olharY: 0.18, boca: -0.38, bocaAberta: 0.08, pupila: 0.55 },
  aliviado:      { abertura: 0.28, escala: 1.02, incl: -0.1, olharX: 0, olharY: 0.1, boca: 0.62, bocaAberta: 0, pupila: 0.35, arco: 0.8 },
  chorando:      { abertura: 0.58, escala: 0.94, incl: -0.9, olharX: 0, olharY: 0.42, boca: -0.85, bocaAberta: 0.38, pupila: 0.25, efeito: 'lagrimas' },
  chocado:       { abertura: 1.42, escala: 0.88, incl: -0.45, olharX: 0, olharY: 0, boca: 0, bocaAberta: 1, pupila: 0.15, tremor: 0.35, efeito: 'exclamacao' },
  malicioso:     { abertura: 0.34, escala: 1.04, incl: 0.42, olharX: 0.55, olharY: 0.05, boca: 0.72, bocaAberta: 0, pupila: 0.42, assim: 0.45 },
  concentrado:   { abertura: 0.58, escala: 1.02, incl: 0.52, olharX: 0, olharY: -0.15, boca: 0.02, bocaAberta: 0, pupila: 0.85 },
  sonolento:     { abertura: 0.18, escala: 0.98, incl: -0.28, olharX: -0.25, olharY: 0.42, boca: -0.05, bocaAberta: 0.14, pupila: 0.08, efeito: 'zzz' },
  piscando:      { abertura: 0.06, escala: 1.04, incl: 0, olharX: 0.15, olharY: 0, boca: 0.52, bocaAberta: 0, pupila: 0.3, assim: 0.9 },
  cantando:      { abertura: 0.48, escala: 1.08, incl: 0, olharX: 0, olharY: -0.18, boca: 0.78, bocaAberta: 0.82, pupila: 0.55, arco: 0.72, efeito: 'musica' },
  sem_graca:     { abertura: 0.46, escala: 0.94, incl: -0.25, olharX: -0.62, olharY: 0.34, boca: 0.08, bocaAberta: 0, pupila: 0.38, bochecha: 0.75 },
  esperancoso:   { abertura: 1.12, escala: 1.04, incl: -0.18, olharX: 0, olharY: -0.48, boca: 0.48, bocaAberta: 0.08, pupila: 1, efeito: 'brilho' },
  assustado:     { abertura: 1.34, escala: 0.84, incl: -0.62, olharX: -0.3, olharY: 0.1, boca: -0.28, bocaAberta: 0.72, pupila: 0.12, tremor: 0.72, efeito: 'suor' },
  cansado:       { abertura: 0.25, escala: 0.94, incl: -0.38, olharX: 0, olharY: 0.45, boca: -0.22, bocaAberta: 0.08, pupila: 0.12 },
  irritado:      { abertura: 0.42, escala: 1.02, incl: 0.78, olharX: -0.35, olharY: 0.08, boca: -0.58, bocaAberta: 0.12, pupila: 0.18, efeito: 'raiva' },
  admirado:      { abertura: 1.2, escala: 1.08, incl: -0.2, olharX: 0, olharY: -0.2, boca: 0.35, bocaAberta: 0.55, pupila: 1, efeito: 'estrelas' },
};

// BMO oficial: expressões que usam um rosto fixo do be-more-agent (feliz = olhinhos de ponto e sorriso, como na foto do vídeo)
const FACE_FIXA = { feliz: 'speaking_01.png', muito_feliz: 'speaking_03.png', rindo: 'speaking_03.png', musica: 'speaking_02.png', aniversario: 'speaking_03.png', apaixonado: 'listen_02.png', orgulhoso: 'listen_02.png', coelho: 'listen_02.png', magica: 'listen_02.png' };

export const NOMES_PT = {
  neutro: 'neutro', feliz: 'feliz', muito_feliz: 'muito feliz', rindo: 'rindo', triste: 'triste', bravo: 'bravo', furioso: 'furioso',
  medo: 'com medo', surpreso: 'surpreso', sono: 'com sono', dormindo: 'dormindo', curioso: 'curioso', apaixonado: 'apaixonado',
  tonto: 'tonto', nojo: 'com nojo', desconfiado: 'desconfiado', orgulhoso: 'orgulhoso', entediado: 'entediado', doente: 'doente',
  envergonhado: 'envergonhado', determinado: 'determinado', confuso: 'confuso', faminto: 'com fome', ouvindo: 'ouvindo',
  pensando: 'pensando', falando: 'falando', arcoiris: 'vomitando arco-íris', musica: 'curtindo música', aniversario: 'festa de aniversário',
  sol: 'previsão: sol', chuva: 'previsão: chuva', raio: 'soltando raios', coelho: 'fantasia de coelho', carregando: 'carregando',
  foto: 'tirando foto', magica: 'show de mágica', baleado: 'levou um tiro (cena)',
  chorando: 'chorando', choro_forte: 'chorando muito', estrelas: 'olhos de estrela', faiscas: 'olhos de faísca', xx: 'nocauteado (X_X)', d_dois: 'D:', dois_d: ':D', emburrado: 'emburrado', piscada: 'piscando', sleep_jam: 'SLEEP JAM', volto_5min: 'volto em 5 minutos', voce_perdeu: 'você perdeu', assustado: 'assustado', enjoado: 'enjoado', timido: 'tímido', brilhante: 'olhos brilhantes', esforco: 'esforço (> _ <)', pixel_sorriso: 'sorriso de pixels', pixel_serio: 'sério de pixels', contente: 'contente', fofo: 'fofo', irritado: 'irritado', serio: 'sério', bravo_x: 'bravo (sobrancelhas em X)', riso_preto: 'rindo (boca preta)', boca_preta: 'feliz (boca preta)', inflada: 'bochechas infladas', detetive: 'detetive', fofo_sorriso: 'fofo sorrindo',
  preocupado: 'preocupado', aliviado: 'aliviado', chorando: 'chorando', chocado: 'chocado', malicioso: 'malicioso',
  concentrado: 'concentrado', sonolento: 'sonolento', piscando: 'piscando', cantando: 'cantando', sem_graca: 'sem graça',
  esperancoso: 'esperançoso', assustado: 'assustado', cansado: 'cansado', irritado: 'irritado', admirado: 'admirado',
};

const CAMPOS = ['abertura', 'escala', 'incl', 'olharX', 'olharY', 'boca', 'bocaAberta', 'pupila', 'tremor', 'arco', 'coracao', 'espiral', 'assim', 'bochecha', 'falar'];

export function misturar(a, b, t) {               // mistura duas expressões (t de 0 a 1)
  const r = {};
  for (const c of CAMPOS) r[c] = (a[c] ?? 0) * (1 - t) + (b[c] ?? 0) * t;
  r.cor = t < 0.5 ? a.cor : b.cor;
  r.efeito = t < 0.5 ? a.efeito : b.efeito;
  return r;
}

export function compor(pesos) {                   // { feliz: 0.6, surpreso: 0.4 } -> expressão nova
  const r = {}; let soma = 0;
  for (const c of CAMPOS) r[c] = 0;
  let maior = null, pm = -1;
  for (const [nome, p] of Object.entries(pesos)) {
    const e = EXPRESSOES[nome]; if (!e || !(p > 0)) continue;
    soma += p;
    for (const c of CAMPOS) r[c] += (e[c] ?? (c === 'abertura' || c === 'escala' ? 1 : 0)) * p;
    if (p > pm) { pm = p; maior = e; }
  }
  if (soma <= 0) return { ...EXPRESSOES.neutro };
  for (const c of CAMPOS) r[c] /= soma;
  r.cor = maior?.cor; r.efeito = maior?.efeito;
  return r;
}

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Rosto animado: guarda a expressão atual e vai até a expressão alvo suavemente; pisca sozinho.
export class Rosto {
  constructor(estilo = 'emo', largura = 512, altura = 384) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = largura; this.canvas.height = altura;
    this.ctx = this.canvas.getContext('2d');
    this.estilo = ESTILOS[estilo] ? estilo : 'emo';
    this.atual = { ...EXPRESSOES.neutro };
    this.alvo = { ...EXPRESSOES.neutro };
    this.nome = 'neutro';
    this.t = 0; this.proxPiscar = 2 + Math.random() * 3; this.piscando = 0;
    this.texto = ''; this.textoAte = 0; this.desligado = false; this.velocidade = 6;
    this.limitePiscar = 2;          // nunca piscar efeitos mais de 2x por segundo (WCAG 2.3.1)
    this.extra = null;              // desenho especial (jogo da velha, tempo, etc.)
  }
  definir(nome, extra) {
    const e = typeof nome === 'string' ? EXPRESSOES[nome] : nome;
    if (!e) return false;
    this.alvo = { ...EXPRESSOES.neutro, ...e };
    this.nome = typeof nome === 'string' ? nome : 'mistura';
    if (extra !== undefined) this.extra = extra;
    return true;
  }
  dizer(texto, segundos = 4) { this.texto = String(texto || '').slice(0, 140); this.textoAte = this.t + segundos; }
  passo(dt) {
    dt = Math.min(Math.max(dt || 0, 0), 0.1);
    this.t += dt;
    const k = 1 - Math.exp(-this.velocidade * dt);
    for (const c of CAMPOS) this.atual[c] = (this.atual[c] ?? 0) + ((this.alvo[c] ?? 0) - (this.atual[c] ?? 0)) * k;
    this.atual.cor = this.alvo.cor; this.atual.efeito = this.alvo.efeito;
    if (this.t > this.proxPiscar && this.atual.abertura > 0.2) { this.piscando = 0.16; this.proxPiscar = this.t + 2.5 + Math.random() * 4; }
    if (this.piscando > 0) this.piscando -= dt;
    this.desenhar();
  }
  desenhar() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height, E = ESTILOS[this.estilo], a = this.atual;
    ctx.save();
    ctx.fillStyle = this.desligado ? '#000' : E.fundo; ctx.fillRect(0, 0, W, H);
    if (this.desligado) { ctx.restore(); return; }
    if (this.extra && this.extra.tipo) { this._desenharExtra(ctx, W, H, E); ctx.restore(); return; }
    if (E.imagens) {                                   // BMO oficial: rostos PNG do criador só nos estados do agente (ouvindo, pensando, falando, foto); o resto é desenhado como na série
      const estadoAgente = ['ouvindo', 'pensando', 'falando', 'foto'].includes(this.nome) || (a.falar || 0) > 0.5;
      if (!estadoAgente) {
        const cara = CARA_DA_EXPRESSAO[this.nome] || 'neutro';
        if (desenharCaraBmo(ctx, W, H, cara, this.t)) {
          if (this.texto && this.t < this.textoAte) { ctx.fillStyle = '#101810'; ctx.font = `${Math.round(H * 0.07)}px Consolas, monospace`; quebrar(ctx, '> ' + this.texto, W * 0.86).slice(0, 3).forEach((l, i) => ctx.fillText(l, W * 0.07, H * 0.80 + i * H * 0.085)); }
          ctx.restore(); return;
        }
      }
      const im = this._faceImagem(E);
      if (im) {
        ctx.drawImage(im, 0, 0, W, H);
        if (this.texto && this.t < this.textoAte) {
          ctx.fillStyle = '#101810'; ctx.font = `${Math.round(H * 0.07)}px Consolas, monospace`;
          quebrar(ctx, '> ' + this.texto, W * 0.86).slice(0, 3).forEach((l, i) => ctx.fillText(l, W * 0.07, H * 0.80 + i * H * 0.085));
        }
        ctx.restore(); return;
      }
    }
    const cor = (E.corFixa ? null : a.cor) || E.olho;   // corFixa: o robô real não muda a cor do olho (Eilik DQ bravo continua amarelo, foto do doug)
    const trem = (a.tremor || 0) * Math.sin(this.t * 60) * W * 0.006;
    const pisc = this.piscando > 0 ? Math.max(0.06, Math.abs(this.piscando - 0.08) / 0.08) : 1;
    const ab = Math.max(0.02, (a.abertura ?? 1) * pisc);
    const esc = a.escala || 1;
    const ew = E.largura * W * esc, ehBase = E.altura * H * esc;
    const cy = (E.y + (a.olharY || 0) * 0.07) * H;
    const desloc = (a.olharX || 0) * W * 0.07;
    // 30/11 (doug reprovou o item 6): o Eilik RINDO da foto tem os olhos como duas linhas finas inclinadas para o centro e uma BOCA GRANDE
    // cheia (feijão largo, topo levemente côncavo) ocupando a metade de baixo da viseira; antes eram arcos e uma boquinha inclinada.
    if ((this.estilo === 'eilik' || this.estilo === 'eilik_dq') && (a.arco || 0) > 0.6 && (a.bocaAberta || 0) > 0.7) {
      ctx.shadowColor = cor; ctx.shadowBlur = W * 0.03; ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineCap = 'round';
      // medidas tiradas da foto dos dois Eiliks: olhos em arco fino e boca de feijão com cantos redondos
      const ey = H * 0.40; ctx.lineWidth = Math.max(4, W * 0.017);
      for (const lado of [-1, 1]) {
        const xo = W / 2 + lado * W * 0.36, xi = W / 2 + lado * W * 0.10;
        ctx.beginPath(); ctx.moveTo(xo, ey - H * 0.005); ctx.quadraticCurveTo(W / 2 + lado * W * 0.24, ey - H * 0.075, xi, ey + H * 0.03); ctx.stroke();
      }
      const k = 0.9 + 0.1 * Math.min(1, a.bocaAberta), hw = W * 0.245 * k, X = f => W / 2 + f * hw, Y = f => H * (0.476 + 0.29 * f);
      ctx.beginPath(); ctx.moveTo(X(0), Y(0.17));
      ctx.bezierCurveTo(X(0.35), Y(0.17), X(0.45), Y(0), X(0.68), Y(0)); ctx.bezierCurveTo(X(0.9), Y(0), X(1), Y(0.2), X(1), Y(0.42));
      ctx.bezierCurveTo(X(1), Y(0.85), X(0.6), Y(1), X(0), Y(1)); ctx.bezierCurveTo(X(-0.6), Y(1), X(-1), Y(0.85), X(-1), Y(0.42));
      ctx.bezierCurveTo(X(-1), Y(0.2), X(-0.9), Y(0), X(-0.68), Y(0)); ctx.bezierCurveTo(X(-0.45), Y(0), X(-0.35), Y(0.17), X(0), Y(0.17));
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.restore();
      if (this.mascaraElipse) { ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W / 2 - 1, H / 2 - 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      return;
    }
    ctx.shadowColor = cor; ctx.shadowBlur = E.estiloSemBrilho ? 0 : W * 0.03;
    for (const lado of [-1, 1]) {
      const cx = W / 2 + lado * (E.sep * W + ew / 2) * (E.forma === 'ponto' ? 1 : 0.95) + desloc + trem;
      const assim = 1 + (a.assim || 0) * (lado > 0 ? -0.5 : 0.25);
      const eh = Math.max(2, ehBase * ab * assim);
      ctx.fillStyle = cor;
      if ((a.coracao || 0) > 0.5) { this._coracao(ctx, cx, cy, ew * 0.55); continue; }
      if ((a.espiral || 0) > 0.5) { this._espiral(ctx, cx, cy, ew * 0.5, cor, lado); continue; }
      const arcoOk = (a.arco || 0) > 0.6 && ab < 0.7 && !(E.forma === 'ponto' && ab > 0.3);   // BMO: feliz = olhinhos abertos
      if (arcoOk) {          // olho feliz em arco ( ^ ^ )
        ctx.lineWidth = Math.max(4, ew * 0.22); ctx.strokeStyle = cor; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy + ew * 0.25, ew * 0.42, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else if (E.forma === 'quadrado') {
        if (E.sombra3d) { ctx.fillStyle = E.sombra3d; rr(ctx, cx - ew * 0.55, cy - eh * 0.46, ew, eh, Math.min(ew, eh) * E.raio); ctx.fill(); ctx.fillStyle = cor; }
        rr(ctx, cx - ew / 2, cy - eh / 2, ew, eh, Math.min(ew, eh) * E.raio);
        ctx.fill();
      } else if (E.forma === 'pilula') {
        rr(ctx, cx - ew / 2, cy - eh / 2, ew, eh, ew / 2); ctx.fill();
      } else if (E.forma === 'meialua' && E.sombra) {
        const cheia = (a.abertura || 0) > 1.02, meia = dx => { ctx.beginPath(); if (cheia) ctx.ellipse(cx + dx * 0.4, cy + dx * 1.4, ew * 0.47, Math.max(2, ehBase * 0.66 * ab), 0, 0, Math.PI * 2); else { const w2 = ew / 2, h2 = Math.max(4, ehBase * ab), y0 = cy + ehBase * 0.45 + dx * 1.5, x0 = cx + dx * 0.6, q = Math.min(w2, h2) * 0.13; ctx.moveTo(x0 - w2 + q, y0); ctx.quadraticCurveTo(x0 - w2, y0, x0 - w2, y0 - q); ctx.bezierCurveTo(x0 - w2, y0 - h2 * 0.75, x0 - w2 * 0.55, y0 - h2, x0, y0 - h2); ctx.bezierCurveTo(x0 + w2 * 0.55, y0 - h2, x0 + w2, y0 - h2 * 0.75, x0 + w2, y0 - q); ctx.quadraticCurveTo(x0 + w2, y0, x0 + w2 - q, y0); } ctx.closePath(); ctx.fill(); };
        ctx.fillStyle = E.sombra; meia(W * 0.012); ctx.fillStyle = cor; meia(0);
      } else if (E.forma === 'meialua') {
        ctx.beginPath(); ctx.ellipse(cx, cy + ehBase * 0.25, ew / 2, Math.max(2, ehBase * ab), 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      } else if (E.forma === 'anel') {                // Ortomi Umi: olhos ovais vazados (contorno branco)
        const g = 0.14;                                    // anel fino, inclinado, mais grosso embaixo e à esquerda, com um ponto de luz no alto
        ctx.beginPath(); ctx.ellipse(cx, cy, ew / 2, eh / 2, g, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = E.fundo; ctx.beginPath(); ctx.ellipse(cx + ew * 0.012, cy - eh * 0.01, ew / 2 * 0.79, Math.max(1, eh / 2 * 0.86), g, 0, Math.PI * 2); ctx.fill();
        if (ab > 0.4) { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(cx + ew * 0.17, cy - eh * 0.27, ew * 0.085, 0, Math.PI * 2); ctx.fill(); }
      } else if (E.forma === 'anelCortado') {         // aranha azul: dois meios anéis com uma fresta no meio
        const e = ew * 0.125, f = Math.min(eh * 0.3, ew * 0.035); ctx.strokeStyle = cor; ctx.lineWidth = e; ctx.lineCap = 'butt';
        for (const m of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx, cy + m * f, ew / 2 - e / 2, Math.max(1, eh / 2 - e / 2), 0, m > 0 ? 0 : Math.PI, m > 0 ? Math.PI : Math.PI * 2); ctx.stroke(); }
      } else if (E.forma === 'desenho') {             // contorno copiado da foto (olho esquerdo; o direito é espelhado)
        ctx.beginPath(); E.desenho.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](cx - lado * x * ew, cy + y * eh)); ctx.closePath();
        if (E.contorno) { ctx.lineJoin = 'round'; ctx.save(); ctx.globalAlpha = 0.07; ctx.shadowBlur = 0; ctx.fill(); ctx.restore(); ctx.shadowBlur = W * 0.035; for (const [l, k, al] of [[0.034, cor, 0.55], [0.022, cor, 1], [0.009, E.brilho, 1]]) { ctx.globalAlpha = al; ctx.lineWidth = W * l; ctx.strokeStyle = k; ctx.stroke(); } ctx.globalAlpha = 1; } else ctx.fill();
      } else if (E.forma === 'ponto') {
        ctx.beginPath(); ctx.ellipse(cx, cy, ew / 2, Math.max(1.5, eh / 2), 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(cx, cy, ew / 2, eh / 2, 0, 0, Math.PI * 2); ctx.fill();
      }
      // sobrancelha "cortando" o olho (bravo/triste), no estilo dos robôs de tela
      const inc = a.incl || 0;
      if (Math.abs(inc) > 0.08 && E.forma !== 'ponto' && !arcoOk) {
        ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = E.fundo;
        const topo = cy - eh / 2 - 2, alt = eh * 0.55 * Math.min(1, Math.abs(inc));
        ctx.beginPath();
        const interno = -lado;                                 // lado de dentro (perto do nariz)
        const xIn = cx + interno * (ew / 2 + 4), xOut = cx - interno * (ew / 2 + 4);
        if (inc > 0) { ctx.moveTo(xIn, topo + alt); ctx.lineTo(xOut, topo - 2); ctx.lineTo(xOut, topo - 40); ctx.lineTo(xIn, topo - 40); }
        else { ctx.moveTo(xOut, topo + alt); ctx.lineTo(xIn, topo - 2); ctx.lineTo(xIn, topo - 40); ctx.lineTo(xOut, topo - 40); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      // brilho do olho
      if (!E.semPonto && (a.pupila || 0) > 0.05 && E.forma !== 'ponto' && eh > 10 && !arcoOk) {
        ctx.save(); ctx.shadowBlur = 0; ctx.globalAlpha = 0.85; ctx.fillStyle = E.brilho;
        const r = Math.min(ew, eh) * 0.13 * (0.6 + a.pupila);
        ctx.beginPath(); ctx.arc(cx - ew * 0.18 + desloc * 0.2, cy - eh * 0.2, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.shadowBlur = 0;
    if (a.bochecha > 0.3) {
      ctx.fillStyle = 'rgba(255,110,150,0.55)';
      for (const lado of [-1, 1]) { ctx.beginPath(); ctx.ellipse(W / 2 + lado * W * 0.33, cy + ehBase * 0.55, W * 0.06, H * 0.035, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // boca (BMO, XODÓ) ou boca de expressão forte nos outros
    const temBoca = E.boca === 'traco' || Math.abs(a.bocaAberta || 0) > 0.55;
    if (temBoca) {
      const by = E.bocaY ? H * E.bocaY : cy + ehBase * 0.85 + H * 0.06, bw = E.bocaL ? W * E.bocaL : W * 0.14 * (E.boca === 'traco' ? 1 : 0.7);
      ctx.strokeStyle = E.corBoca || cor; ctx.fillStyle = E.corBoca || cor; ctx.lineWidth = Math.max(3, W * (E.bocaTraco || 0.012)); ctx.lineCap = 'round';
      const fala = a.falar > 0.5 ? (0.3 + 0.7 * Math.abs(Math.sin(this.t * 14))) : 1;
      const ab2 = (a.bocaAberta || 0) * fala;
      if (ab2 > 0.7 && (a.arco || 0) > 0.6) {            // gargalhada: boca grande em "D" (como o Eilik rindo na foto)
        const lb = W * 0.2, hb = H * 0.2 * ab2;
        ctx.beginPath(); ctx.moveTo(W / 2 - lb / 2, by - hb * 0.25); ctx.quadraticCurveTo(W / 2, by - hb * 0.45, W / 2 + lb / 2, by - hb * 0.25);
        ctx.quadraticCurveTo(W / 2 + lb * 0.45, by + hb, W / 2, by + hb); ctx.quadraticCurveTo(W / 2 - lb * 0.45, by + hb, W / 2 - lb / 2, by - hb * 0.25); ctx.fill();
      } else if (ab2 > 0.25) {
        ctx.beginPath(); ctx.ellipse(W / 2, by, bw * 0.55, H * 0.05 * ab2 + 2, 0, 0, Math.PI * 2);
        if (E.boca === 'traco') { ctx.fill(); } else { ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; }
      } else {
        const curva = Math.max(-1, Math.min(1.15, (a.boca || 0) + (E.bocaBase && a.boca >= 0 ? E.bocaBase : 0))) * H * (E.bocaCurva || 0.06);
        ctx.beginPath(); ctx.moveTo(W / 2 - bw / 2, by - curva * 0.2); ctx.quadraticCurveTo(W / 2, by + curva, W / 2 + bw / 2, by - curva * 0.2); ctx.stroke();
      }
    }
    this._efeito(ctx, W, H, a.efeito, cor);
    if (E.texto || (this.texto && this.t < this.textoAte)) {
      if (E.texto && !(this.texto && this.t < this.textoAte) && this.legendaFixa) { this.texto = this.legendaFixa; this.textoAte = this.t + 1; }   // tela do WALL-E sempre com legenda
      if (this.texto && this.t < this.textoAte) {
        ctx.fillStyle = this.estilo === 'bmo' ? '#101810' : '#d8fff4'; ctx.font = `${Math.round(H * 0.07)}px Consolas, monospace`;
        const linhas = quebrar(ctx, '> ' + this.texto, W * 0.86).slice(0, 3);
        linhas.forEach((l, i) => ctx.fillText(l, W * 0.07, H * (E.texto ? 0.70 : 0.86) + i * H * 0.085));
      }
    }
    ctx.restore();
    if (this.mascaraRaio) {             // tela de cantos arredondados (AIBI, LOOI): cantos transparentes
      ctx.save(); ctx.globalCompositeOperation = 'destination-in'; rr(ctx, 0, 0, W, H, this.mascaraRaio); ctx.fill(); ctx.restore();
    }
    if (this.mascaraElipse) {            // tela oval (viseira do Eilik): fora da elipse fica transparente
      ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, W / 2 - 1, H / 2 - 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  _faceImagem(E) {   // 01/12/2026: estado do agente BMO -> PNG do be-more-agent (troca no máximo ~3x por segundo)
    const a = this.atual, n = this.nome;
    let pasta, q;
    if (n === 'ouvindo') { pasta = 'listen'; q = 2; }
    else if (n === 'pensando') { pasta = 'thinking'; q = 4; }
    else if (n === 'falando' || (a.falar || 0) > 0.5) { pasta = 'speaking'; q = 3; }
    else if (n === 'foto') { pasta = 'capturing'; q = 1; }
    else if (n === 'carregando') { pasta = 'warmup'; q = 1; }
    else if (['tonto', 'baleado', 'doente', 'medo', 'nojo'].includes(n)) { pasta = 'error'; q = 1; }
    else if (FACE_FIXA[n]) { pasta = null; q = 1; }
    else if (n === 'neutro') { pasta = 'idle'; q = 1; }
    // Emoções sem PNG no projeto aberto não devem cair silenciosamente no
    // mesmo rosto neutro. O desenhador paramétrico abaixo cria uma expressão
    // realmente distinta e mantém os PNG oficiais apenas onde eles existem.
    else return null;
    const idx = 1 + (q > 1 ? Math.floor(this.t * 2.5) % q : 0);
    const nome = pasta ? `${pasta}_0${idx}.png` : FACE_FIXA[n];
    const cache = (Rosto._faces ||= new Map());
    let im = cache.get(nome);
    if (!im) { im = new Image(); im.src = E.imagens + nome; cache.set(nome, im); }
    return im.complete && im.naturalWidth > 0 ? im : null;
  }
  _coracao(ctx, x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.6);
    ctx.bezierCurveTo(x - s * 1.3, y - s * 0.2, x - s * 0.5, y - s * 1.1, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.3, y - s * 0.2, x, y + s * 0.6); ctx.fill();
  }
  _espiral(ctx, x, y, r, cor, lado) {
    ctx.strokeStyle = cor; ctx.lineWidth = Math.max(3, r * 0.14); ctx.beginPath();
    for (let i = 0; i < 60; i++) { const ang = i * 0.35 * lado + this.t * 6 * lado, rr2 = r * i / 60; ctx.lineTo(x + Math.cos(ang) * rr2, y + Math.sin(ang) * rr2); }
    ctx.stroke();
  }
  _efeito(ctx, W, H, ef, cor) {
    if (!ef) return;
    const t = this.t;
    ctx.save(); ctx.shadowBlur = 0;
    const emoji = (txt, x, y, s) => { ctx.font = `${Math.round(s)}px "Segoe UI Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(txt, x, y); };
    switch (ef) {
      case 'zzz': ctx.fillStyle = '#cfe6ff'; ctx.font = `bold ${Math.round(H * 0.09)}px sans-serif`;
        for (let i = 0; i < 3; i++) { const f = ((t * 0.5 + i / 3) % 1); ctx.globalAlpha = 1 - f; ctx.fillText('z', W * (0.72 + f * 0.12), H * (0.32 - f * 0.22)); } break;
      case 'lagrimas': ctx.fillStyle = '#5ab8ff'; for (const lado of [-1, 1]) { const f = (t * 0.8) % 1; ctx.beginPath(); ctx.ellipse(W / 2 + lado * W * 0.27, H * (0.62 + f * 0.3), W * 0.015, H * 0.03, 0, 0, Math.PI * 2); ctx.fill(); } break;
      case 'suor': ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.ellipse(W * 0.84, H * (0.22 + (t * 0.4 % 0.3)), W * 0.02, H * 0.045, 0, 0, Math.PI * 2); ctx.fill(); break;
      case 'coracoes': for (let i = 0; i < 4; i++) { const f = (t * 0.35 + i / 4) % 1; ctx.globalAlpha = 1 - f; ctx.fillStyle = '#ff5ca8'; this._coracao(ctx, W * (0.15 + i * 0.23), H * (0.95 - f * 0.8), W * 0.03); } break;
      case 'estrelas': case 'estrelas_tontura': ctx.fillStyle = '#ffe66b';
        for (let i = 0; i < 5; i++) { const ang = t * 3 + i * 1.256; emoji('★', W / 2 + Math.cos(ang) * W * 0.38, H * 0.14 + Math.sin(ang) * H * 0.06, H * 0.07); } break;
      case 'raiva': ctx.fillStyle = '#ff3b3b'; emoji('💢', W * 0.85, H * 0.2, H * 0.12); break;
      case 'fogo': for (let i = 0; i < 6; i++) emoji('🔥', W * (0.1 + i * 0.16), H * (0.97 - 0.04 * Math.abs(Math.sin(t * 8 + i))), H * 0.12); break;
      case 'raio': if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = '#ffe14a'; emoji('⚡', W * 0.15, H * 0.22, H * 0.16); emoji('⚡', W * 0.85, H * 0.22, H * 0.16); } break;
      case 'exclamacao': ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(H * 0.16)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', W * 0.88, H * 0.24); break;
      case 'interrogacao': ctx.fillStyle = cor; ctx.font = `bold ${Math.round(H * 0.15)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', W * 0.88, H * (0.24 + 0.02 * Math.sin(t * 4))); break;
      case 'espirro': if ((t % 3) < 0.4) emoji('💦', W * 0.5, H * 0.92, H * 0.12); else emoji('🤧', W * 0.86, H * 0.2, H * 0.1); break;
      case 'baba': ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.ellipse(W * 0.56, H * (0.82 + (t % 1) * 0.08), W * 0.012, H * 0.03, 0, 0, Math.PI * 2); ctx.fill(); emoji('🍩', W * 0.86, H * 0.2, H * 0.1); break;
      case 'ondas': ctx.strokeStyle = cor; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const f = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - f; ctx.beginPath(); ctx.arc(W * 0.9, H * 0.5, 10 + f * W * 0.08, -0.8, 0.8); ctx.stroke(); } break;
      case 'pontinhos': ctx.fillStyle = cor; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.3 + 0.7 * ((Math.floor(t * 3) % 3) === i ? 1 : 0); ctx.beginPath(); ctx.arc(W * (0.44 + i * 0.06), H * 0.88, W * 0.015, 0, Math.PI * 2); ctx.fill(); } break;
      case 'arcoiris': { const cores = ['#ff3b3b', '#ff9a1a', '#ffe14a', '#4ce36b', '#3aa8ff', '#9a5cff']; cores.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(W * 0.42 + i * W * 0.027, H * 0.62, W * 0.027, H * (0.38 * (0.6 + 0.4 * Math.sin(t * 6 + i)))); }); break; }
      case 'musica': ctx.fillStyle = cor; for (let i = 0; i < 3; i++) { const f = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - f; emoji(i % 2 ? '♪' : '♫', W * (0.12 + i * 0.38), H * (0.9 - f * 0.6), H * 0.11); } break;
      case 'bolo': emoji('🎂', W * 0.5, H * 0.97, H * 0.2); break;
      case 'tempo_sol': emoji('☀️', W * 0.85, H * 0.24, H * 0.16); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(H * 0.07)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(this.textoTempo || '28°C', W * 0.5, H * 0.94); break;
      case 'tempo_chuva': emoji('🌧️', W * 0.85, H * 0.24, H * 0.16); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(H * 0.07)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(this.textoTempo || '19°C', W * 0.5, H * 0.94); break;
      case 'orelhas': emoji('🐰', W * 0.86, H * 0.2, H * 0.12); break;
      case 'bateria': { ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 4; ctx.strokeRect(W * 0.38, H * 0.8, W * 0.22, H * 0.1); ctx.fillStyle = '#7dff8a'; ctx.fillRect(W * 0.385, H * 0.81, W * 0.21 * ((t * 0.25) % 1), H * 0.08); break; }
      case 'flash': if ((t % 2) < 0.12) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(0, 0, W, H); } emoji('📷', W * 0.86, H * 0.2, H * 0.1); break;
      case 'magica': for (let i = 0; i < 6; i++) { const ang = t * 2 + i; emoji('✨', W / 2 + Math.cos(ang) * W * 0.4, H / 2 + Math.sin(ang) * H * 0.38, H * 0.08); } emoji('🎩', W * 0.5, H * 0.18, H * 0.13); break;
      case 'tiro': {                                   // marca de bala no vidro (cena do tiro do EMO)
        const x0 = W * 0.27, y0 = H * 0.24, r0 = W * 0.035;
        ctx.strokeStyle = 'rgba(160,230,255,0.85)'; ctx.lineWidth = Math.max(2, W * 0.006);
        for (let i = 0; i < 9; i++) { const ang = i * 0.7 + 0.3, l = W * (0.05 + 0.04 * ((i * 37) % 5) / 4); ctx.beginPath(); ctx.moveTo(x0 + Math.cos(ang) * r0, y0 + Math.sin(ang) * r0);
          ctx.lineTo(x0 + Math.cos(ang + 0.15) * (r0 + l * 0.5), y0 + Math.sin(ang + 0.15) * (r0 + l * 0.5)); ctx.lineTo(x0 + Math.cos(ang - 0.1) * (r0 + l), y0 + Math.sin(ang - 0.1) * (r0 + l)); ctx.stroke(); }
        ctx.fillStyle = 'rgba(90,170,220,0.9)'; ctx.beginPath(); ctx.arc(x0, y0, r0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d8f6ff'; ctx.beginPath(); ctx.arc(x0, y0, r0 * 0.45, 0, Math.PI * 2); ctx.fill(); break; }
      case 'brilho': ctx.fillStyle = '#fff'; emoji('✦', W * 0.86, H * 0.2, H * 0.1); break;
    }
    ctx.restore();
  }
  _desenharExtra(ctx, W, H, E) {
    const x = this.extra;
    ctx.fillStyle = E.olho; ctx.strokeStyle = E.olho; ctx.lineWidth = Math.max(3, W * 0.012);
    if (x.tipo === 'velha') {                  // jogo da velha na tela (EMO tem esse jogo)
      const s = H * 0.26, ox = W / 2 - s * 1.5, oy = H / 2 - s * 1.5;
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + 3 * s); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + 3 * s, oy + i * s); ctx.stroke(); }
      (x.casas || []).forEach((v, i) => { if (!v) return; const cx = ox + (i % 3 + 0.5) * s, cy = oy + (Math.floor(i / 3) + 0.5) * s;
        ctx.font = `bold ${Math.round(s * 0.7)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = v === 'X' ? '#ff6b9a' : E.olho; ctx.fillText(v, cx, cy); });
    } else if (x.tipo === 'texto') {
      ctx.font = `bold ${Math.round(H * (x.tam || 0.16))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(x.texto, W / 2, H / 2);
    } else if (x.tipo === 'relogio') {
      const d = new Date(); ctx.font = `bold ${Math.round(H * 0.3)}px Consolas, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, W / 2, H / 2);
    } else if (x.tipo === 'imagem' && x.img) {
      ctx.drawImage(x.img, 0, 0, W, H);
    }
  }
}

function quebrar(ctx, texto, largura) {
  const palavras = texto.split(/\s+/), linhas = []; let l = '';
  for (const p of palavras) { const t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > largura && l) { linhas.push(l); l = p; } else l = t; }
  if (l) linhas.push(l);
  return linhas;
}
