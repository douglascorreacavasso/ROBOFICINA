// bmo_caras.js — as caras do BMO de Hora de Aventura desenhadas como na série (06/12/2026, Claude).
// Pedido do doug (feedback do arquivo 20): "olha quantas expressões ele me deu; olha quantas você rastreou". Referências: as 4 folhas que ele mandou
// (MATERIAL_BASE\bmo_brenpoly\expressoes_doug): grade de 18, folha com LOADING / SLEEP JAM / BACK IN 5 MINUTES / D: / YOU LOSE, 6 caras em vidro com degradê
// e a folha plana de 30. Cada cara é uma combinação de olhos + boca + extras (lágrimas, rubor, suor, sobrancelhas); o fundo pode ser vidro (degradê e brilho),
// plano ou preto. Fonte do desenho: fã, referência pessoal e não comercial (personagem © Cartoon Network / Warner Bros. Discovery).
'use strict';

const PRETO = '#0c1210', VERDE = '#3d8c60', VERDE_CLARO = '#63b784', DENTE = '#e8fff8', LAGRIMA = '#5fe3a8';

// id: [nome em português, fundo, olhos, boca, extras[]]
export const CARAS = {
  sorriso_leve:   ['sorriso leve (BMO calmo)', 'vidro', 'ponto', 'sorriso', []],
  sorriso_marota: ['sorriso de canto', 'vidro', 'ponto', 'canto', []],
  aberta:         ['feliz, boca aberta', 'vidro', 'ponto', 'aberta', []],
  aberta_grande:  ['muito feliz, boca grande', 'vidro', 'ponto', 'aberta_grande', []],
  riso_fechado:   ['rindo de olhos fechados', 'vidro', 'arco', 'aberta_grande', ['cilios']],
  contente:       ['contente, olhos fechados', 'vidro', 'arco', 'sorriso_canto', []],
  fofo:           ['fofo, olhos fechados e boquinha', 'plano', 'u', 'sorriso_pequeno', []],
  surpreso_o:     ['surpreso, boca em O', 'vidro', 'ponto', 'o', []],
  surpreso_cone:  ['espantado, boca em cone', 'plano', 'arco_aberto', 'cone', []],
  assustado:      ['assustado, olhos brancos', 'plano', 'branco', 'o', ['suor']],
  triste:         ['triste', 'plano', 'ponto', 'triste', []],
  chorando:       ['chorando, lágrimas', 'plano', 'arco_triste', 'aberta_pequena', ['lagrimas']],
  choro_forte:    ['chorando muito', 'plano', 'arco_triste', 'aberta_pequena', ['rios']],
  tímido:         ['tímido, vermelho de vergonha', 'plano', 'ponto_pequeno', 'sorriso_pequeno', ['rubor_verde']],
  envergonhado:   ['envergonhado', 'plano', 'u', 'linha_pequena', ['rubor']],
  bravo:          ['bravo, dentes cerrados', 'plano', 'ponto', 'dentes', ['sobrancelha_bravo']],
  irritado:       ['irritado, cara fechada', 'plano', 'linha_olho', 'triste', ['sobrancelha_bravo']],
  emburrado:      ['emburrado', 'plano', 'ponto', 'triste_grande', ['sobrancelha_bravo']],
  furioso:        ['furioso, dentes e olhos em X', 'plano', 'x', 'dentes', []],
  nojo:           ['enjoado, boca verde ondulada', 'plano', 'diagonal', 'onda', ['suor']],
  doente:         ['doente', 'plano', 'diagonal', 'onda', ['rubor_verde']],
  desconfiado:    ['desconfiado, olho de lado', 'plano', 'lado', 'linha', []],
  sono:           ['com sono', 'plano', 'sono', 'sorriso_pequeno', []],
  dormindo:       ['dormindo (z z z)', 'plano', 'u', 'linha_pequena', ['zzz']],
  entediado:      ['entediado, olhos de traço', 'plano', 'linha_olho', 'linha', []],
  neutro:         ['neutro', 'plano', 'ponto', 'linha', []],
  serio:          ['sério', 'plano', 'cantos_serio', 'linha', []],
  piscada:        ['piscando', 'plano', 'piscada', 'sorriso_canto', []],
  brilhante:      ['olhos brilhantes (fofo)', 'plano', 'brilhante', 'o_pequeno', ['rubor']],
  coracoes:       ['apaixonado, olhos de coração', 'plano', 'coracao', 'ponto_boca', ['tremor_cabelo']],
  estrelas:       ['olhos de estrela', 'plano', 'estrela', 'aberta', []],
  faiscas:        ['olhos de faísca', 'plano', 'faisca', 'o_pequeno', []],
  espiral:        ['tonto, olhos em espiral', 'plano', 'espiral', 'onda_pequena', []],
  xx:             ['nocauteado X_X', 'plano', 'x', 'linha_pequena', []],
  maior_menor:    ['> _ <  (esforço)', 'plano', 'cantos', 'tres', []],
  bravo_x:        ['bravo, sobrancelhas em X (capinha)', 'plano', 'ponto', 'triste_grande', ['sobrancelha_x']],
  riso_preto:     ['rindo, boca preta (capinha)', 'plano', 'arco', 'preta', []],
  boca_preta:     ['feliz, boca preta de pontos', 'plano', 'ponto', 'preta', []],
  inflada:        ['bochechas infladas (emburrado fofo)', 'plano', 'u', 'inflada', []],
  detetive:       ['detetive, olhos de traço', 'plano', 'traco_inclinado', 'triste', []],
  fofo_sorriso:   ['fofo, olhos fechados e sorriso', 'plano', 'arco_suave', 'sorriso', []],
  d_dois:         ['D:', 'texto', null, null, []],
  dois_d:         [':D', 'texto', null, null, []],
  pixel_sorriso:  ['sorriso de pixels', 'texto', null, null, []],
  pixel_serio:    ["'_'", 'texto', null, null, []],
  carregando:     ['LOADING...', 'texto', null, null, []],
  sleep_jam:      ['SLEEP JAM (música)', 'texto', null, null, []],
  volto_5min:     ['BACK IN 5 MINUTES', 'texto', null, null, []],
  voce_perdeu:    ['YOU LOSE', 'preto', null, null, []],
};

function arredondado(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function fundo(ctx, W, H, tipo) {
  if (tipo === 'preto') { ctx.fillStyle = '#1c1f21'; ctx.fillRect(0, 0, W, H); return; }
  if (tipo === 'vidro') {   // degradê da série: verde mais escuro em cima, ciano claro embaixo, borda clara de vidro
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6bbf92'); g.addColorStop(0.38, '#86d3ae'); g.addColorStop(0.72, '#8ef0dc'); g.addColorStop(1, '#8dfdf6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const r = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 0.95);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(210,255,248,0.55)');
    ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(235,255,250,0.75)'; ctx.lineWidth = H * 0.025; arredondado(ctx, 0, 0, W, H, H * 0.04); ctx.stroke();
    return;
  }
  ctx.fillStyle = tipo === 'texto' ? '#9de8c1' : '#c3ead0'; ctx.fillRect(0, 0, W, H);   // plano (folhas 1, 2 e 4)
}

function olho(ctx, x, y, rx, ry, cor = PRETO) { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function traco(ctx, pts, larg, cor = PRETO, fecha = false) { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (fecha) ctx.closePath(); ctx.stroke(); }
function coracao(ctx, x, y, s, cor = '#e0202a') {
  ctx.fillStyle = cor; ctx.strokeStyle = PRETO; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.4); ctx.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); ctx.fill(); ctx.stroke();
}
function estrela(ctx, x, y, r, cor = '#f2b51a', pontas = 5, interno = 0.45) {
  ctx.fillStyle = cor; ctx.strokeStyle = cor === '#f2b51a' ? '#c88300' : PRETO; ctx.lineWidth = r * 0.1; ctx.beginPath();
  for (let i = 0; i < pontas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pontas, rr = i % 2 ? r * interno : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
function espiral(ctx, x, y, r, larg) { ctx.strokeStyle = PRETO; ctx.lineWidth = larg; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 70; i++) { const a = i * 0.32, rr = r * i / 70; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.stroke(); }

// boca aberta da série: lábio de cima reto, queixo redondo, fundo verde, fileira de dentes brancos e língua clara
function bocaAberta(ctx, cx, cy, w, h, larg) {
  ctx.fillStyle = VERDE; ctx.strokeStyle = PRETO; ctx.lineWidth = larg; ctx.lineJoin = 'round';
  const p = new Path2D();
  p.moveTo(cx - w / 2, cy); p.quadraticCurveTo(cx, cy - h * 0.12, cx + w / 2, cy);
  p.bezierCurveTo(cx + w * 0.5, cy + h * 0.9, cx + w * 0.2, cy + h * 1.05, cx, cy + h * 1.05); p.bezierCurveTo(cx - w * 0.2, cy + h * 1.05, cx - w * 0.5, cy + h * 0.9, cx - w / 2, cy);
  p.closePath(); ctx.fill(p);
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = DENTE; arredondado(ctx, cx - w * 0.4, cy + h * 0.06, w * 0.8, h * 0.2, h * 0.1); ctx.fill();
  ctx.fillStyle = VERDE_CLARO; ctx.beginPath(); ctx.ellipse(cx + w * 0.12, cy + h * 0.95, w * 0.3, h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.stroke(p);
}
function dentesCerrados(ctx, cx, cy, w, h, larg) {
  ctx.fillStyle = VERDE; ctx.strokeStyle = PRETO; ctx.lineWidth = larg; arredondado(ctx, cx - w / 2, cy - h / 2, w, h, h * 0.35); ctx.fill(); ctx.stroke();
  ctx.fillStyle = DENTE; arredondado(ctx, cx - w * 0.42, cy - h * 0.32, w * 0.84, h * 0.64, h * 0.2); ctx.fill();
  traco(ctx, [[cx - w * 0.42, cy], [cx + w * 0.42, cy]], larg * 0.6); for (let i = -3; i <= 3; i++) traco(ctx, [[cx + i * w * 0.12, cy - h * 0.3], [cx + i * w * 0.12, cy + h * 0.3]], larg * 0.55);
}

function olhos(ctx, tipo, W, H, t) {
  const y = H * 0.34, xe = W * 0.31, xd = W * 0.69, rx = W * 0.026, ry = H * 0.078, L = Math.max(4, W * 0.009);
  switch (tipo) {
    case 'ponto': olho(ctx, xe, y, rx, ry); olho(ctx, xd, y, rx, ry); break;
    case 'ponto_pequeno': olho(ctx, xe, y, rx * 0.7, ry * 0.7); olho(ctx, xd, y, rx * 0.7, ry * 0.7); break;
    case 'arco': for (const x of [xe, xd]) { ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + ry * 0.4, rx * 2.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } break;
    case 'arco_aberto': for (const x of [xe, xd]) { ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.2; ctx.beginPath(); ctx.arc(x, y + ry * 0.6, rx * 1.9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } break;
    case 'arco_triste': for (const x of [xe, xd]) { ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - ry * 0.1, rx * 2.1, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); } break;
    case 'u': for (const x of [xe, xd]) { ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y - ry * 0.2, rx * 1.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); } break;
    case 'branco': for (const x of [xe, xd]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.beginPath(); ctx.arc(x, y, ry * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); olho(ctx, x, y, rx * 0.45, ry * 0.45); } break;
    case 'brilhante': for (const x of [xe, xd]) { olho(ctx, x, y, rx * 2.4, ry * 1.9); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - rx * 0.8, y - ry * 0.6, rx * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x + rx * 0.9, y + ry * 0.5, rx * 0.45, 0, Math.PI * 2); ctx.fill(); } break;
    case 'linha_olho': for (const x of [xe, xd]) { traco(ctx, [[x - rx * 2.4, y], [x + rx * 2.4, y]], L * 1.3); olho(ctx, x, y + ry * 0.5, rx * 0.7, rx * 0.7); } break;
    case 'x': for (const x of [xe, xd]) { const s = ry * 0.9; traco(ctx, [[x - s, y - s], [x + s, y + s]], L * 1.5); traco(ctx, [[x - s, y + s], [x + s, y - s]], L * 1.5); } break;
    case 'cantos': { const s = ry * 0.9; traco(ctx, [[xe - s, y - s], [xe + s, y], [xe - s, y + s]], L * 1.5); traco(ctx, [[xd + s, y - s], [xd - s, y], [xd + s, y + s]], L * 1.5); } break;
    case 'cantos_serio': for (const x of [xe, xd]) { traco(ctx, [[x - rx * 1.6, y - ry * 0.4], [x + rx * 1.6, y - ry * 0.4]], L * 1.2); olho(ctx, x, y + ry * 0.1, rx * 0.8, ry * 0.6); } break;
    case 'diagonal': olho(ctx, xe, y, rx * 0.9, ry * 0.6); traco(ctx, [[xd - rx * 1.5, y - ry * 0.5], [xd + rx * 1.5, y + ry * 0.4]], L * 1.5); break;
    case 'lado': olho(ctx, xe - rx * 0.5, y, rx * 0.7, ry * 0.7); olho(ctx, xd + rx * 0.5, y, rx * 0.7, ry * 0.7); traco(ctx, [[xe - rx * 2, y - ry * 1.1], [xe + rx * 1.5, y - ry * 0.8]], L); break;
    case 'sono': for (const x of [xe, xd]) { traco(ctx, [[x - rx * 1.8, y - ry * 0.2], [x + rx * 1.8, y - ry * 0.2]], L * 1.2); olho(ctx, x, y + ry * 0.45, rx * 0.5, rx * 0.5); } break;
    case 'piscada': olho(ctx, xe, y, rx, ry); { ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(xd, y + ry * 0.4, rx * 2.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } break;
    case 'traco_inclinado': traco(ctx, [[xe - rx * 2.2, y - ry * 0.4], [xe + rx * 2.2, y + ry * 0.1]], L * 1.5); traco(ctx, [[xd - rx * 2.2, y + ry * 0.1], [xd + rx * 2.2, y - ry * 0.4]], L * 1.5); olho(ctx, xe + rx, y + ry * 0.5, rx * 0.6, rx * 0.6); olho(ctx, xd - rx, y + ry * 0.5, rx * 0.6, rx * 0.6); break;
    case 'arco_suave': for (const x of [xe, xd]) { ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + ry * 0.5, rx * 1.8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } break;
    case 'coracao': coracao(ctx, xe, y, ry * 1.2); coracao(ctx, xd, y, ry * 1.2); break;
    case 'estrela': estrela(ctx, xe, y, ry * 1.5); estrela(ctx, xd, y, ry * 1.5); break;
    case 'faisca': estrela(ctx, xe, y, ry * 1.7, '#f4a51a', 4, 0.25); estrela(ctx, xd, y, ry * 1.7, '#f4a51a', 4, 0.25); break;
    case 'espiral': espiral(ctx, xe, y, ry * 1.5, L); espiral(ctx, xd, y, ry * 1.5, L); break;
  }
}

function bocaDesenho(ctx, tipo, W, H) {
  const cx = W / 2, cy = H * 0.64, L = Math.max(4, W * 0.009);
  switch (tipo) {
    case 'sorriso': ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.09, cy); ctx.quadraticCurveTo(cx, cy + H * 0.16, cx + W * 0.09, cy); ctx.stroke(); break;
    case 'sorriso_pequeno': ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.05, cy); ctx.quadraticCurveTo(cx, cy + H * 0.1, cx + W * 0.05, cy); ctx.stroke(); break;
    case 'canto': ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.09, cy - H * 0.02); ctx.quadraticCurveTo(cx - W * 0.02, cy + H * 0.1, cx + W * 0.13, cy + H * 0.02); ctx.stroke(); traco(ctx, [[cx - W * 0.09, cy - H * 0.04], [cx - W * 0.095, cy + H * 0.01]], L * 1.2); break;
    case 'sorriso_canto': ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.1, cy - H * 0.03); ctx.quadraticCurveTo(cx - W * 0.04, cy + H * 0.12, cx + W * 0.15, cy + H * 0.03); ctx.stroke(); break;
    case 'aberta': bocaAberta(ctx, cx, cy - H * 0.05, W * 0.26, H * 0.24, L); break;
    case 'aberta_grande': bocaAberta(ctx, cx, cy - H * 0.08, W * 0.32, H * 0.34, L); break;
    case 'aberta_pequena': bocaAberta(ctx, cx, cy, W * 0.1, H * 0.12, L); break;
    case 'o': ctx.fillStyle = VERDE_CLARO; ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.beginPath(); ctx.ellipse(cx + W * 0.0, cy + H * 0.03, W * 0.022, H * 0.06, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case 'o_pequeno': ctx.fillStyle = VERDE_CLARO; ctx.strokeStyle = PRETO; ctx.lineWidth = L * 0.8; ctx.beginPath(); ctx.ellipse(cx, cy + H * 0.04, W * 0.014, H * 0.04, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case 'cone': ctx.fillStyle = VERDE; ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.beginPath(); ctx.moveTo(cx - W * 0.09, cy - H * 0.03); ctx.quadraticCurveTo(cx, cy - H * 0.1, cx + W * 0.09, cy - H * 0.03); ctx.quadraticCurveTo(cx + W * 0.05, cy + H * 0.14, cx, cy + H * 0.14); ctx.quadraticCurveTo(cx - W * 0.05, cy + H * 0.14, cx - W * 0.09, cy - H * 0.03); ctx.fill(); ctx.stroke(); break;
    case 'triste': ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.07, cy + H * 0.08); ctx.quadraticCurveTo(cx, cy - H * 0.02, cx + W * 0.07, cy + H * 0.08); ctx.stroke(); break;
    case 'triste_grande': ctx.strokeStyle = PRETO; ctx.lineWidth = L * 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - W * 0.1, cy + H * 0.12); ctx.quadraticCurveTo(cx, cy - H * 0.06, cx + W * 0.1, cy + H * 0.12); ctx.stroke(); break;
    case 'linha': traco(ctx, [[cx - W * 0.07, cy + H * 0.04], [cx + W * 0.07, cy + H * 0.04]], L * 1.2); break;
    case 'linha_pequena': traco(ctx, [[cx - W * 0.035, cy + H * 0.04], [cx + W * 0.035, cy + H * 0.04]], L); break;
    case 'dentes': dentesCerrados(ctx, cx, cy + H * 0.04, W * 0.2, H * 0.17, L); break;
    case 'onda': ctx.strokeStyle = PRETO; ctx.fillStyle = VERDE_CLARO; ctx.lineWidth = L; ctx.beginPath(); ctx.moveTo(cx - W * 0.09, cy + H * 0.05); for (let i = 0; i <= 6; i++) ctx.lineTo(cx - W * 0.09 + i * W * 0.03, cy + H * (i % 2 ? 0.1 : 0.03)); ctx.fill(); ctx.stroke(); break;
    case 'onda_pequena': ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.beginPath(); ctx.moveTo(cx - W * 0.05, cy + H * 0.06); for (let i = 0; i <= 4; i++) ctx.lineTo(cx - W * 0.05 + i * W * 0.025, cy + H * (i % 2 ? 0.1 : 0.05)); ctx.stroke(); break;
    case 'preta': ctx.fillStyle = PRETO; ctx.beginPath(); ctx.moveTo(cx - W * 0.075, cy - H * 0.03); ctx.quadraticCurveTo(cx, cy - H * 0.08, cx + W * 0.075, cy - H * 0.03); ctx.bezierCurveTo(cx + W * 0.07, cy + H * 0.2, cx - W * 0.07, cy + H * 0.2, cx - W * 0.075, cy - H * 0.03); ctx.fill(); ctx.fillStyle = '#e88a8a'; ctx.beginPath(); ctx.ellipse(cx, cy + H * 0.11, W * 0.03, H * 0.04, 0, 0, Math.PI * 2); ctx.fill(); break;
    case 'inflada': ctx.strokeStyle = PRETO; ctx.lineWidth = L; ctx.lineCap = 'round'; for (const lado of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + lado * W * 0.025, cy + H * 0.05, W * 0.025, lado < 0 ? Math.PI * 1.1 : Math.PI * 1.9, lado < 0 ? Math.PI * 0.4 : Math.PI * 0.6, lado > 0); ctx.stroke(); } break;
    case 'tres': ctx.fillStyle = PRETO; ctx.font = `bold ${Math.round(H * 0.2)}px "Segoe UI", Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('3', cx, cy + H * 0.2); break;
    case 'ponto_boca': ctx.fillStyle = VERDE; ctx.strokeStyle = PRETO; ctx.lineWidth = L * 0.7; ctx.beginPath(); ctx.arc(cx, cy + H * 0.06, W * 0.011, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
  }
}

function extras(ctx, lista, W, H, t) {
  const y = H * 0.34, xe = W * 0.31, xd = W * 0.69, L = Math.max(4, W * 0.009);
  for (const e of lista) {
    if (e === 'sobrancelha_bravo') { traco(ctx, [[xe - W * 0.06, y - H * 0.16], [xe + W * 0.05, y - H * 0.07]], L * 1.5); traco(ctx, [[xd + W * 0.06, y - H * 0.16], [xd - W * 0.05, y - H * 0.07]], L * 1.5); }
    else if (e === 'sobrancelha_x') { traco(ctx, [[xe - W * 0.09, y - H * 0.19], [xe + W * 0.06, y - H * 0.04]], L * 1.3); traco(ctx, [[xe - W * 0.09, y - H * 0.04], [xe + W * 0.06, y - H * 0.19]], L * 1.3); traco(ctx, [[xd + W * 0.09, y - H * 0.19], [xd - W * 0.06, y - H * 0.04]], L * 1.3); traco(ctx, [[xd + W * 0.09, y - H * 0.04], [xd - W * 0.06, y - H * 0.19]], L * 1.3); }
    else if (e === 'cilios') { traco(ctx, [[xe - W * 0.07, y - H * 0.02], [xe - W * 0.1, y - H * 0.06]], L * 0.8); traco(ctx, [[xd + W * 0.07, y - H * 0.02], [xd + W * 0.1, y - H * 0.06]], L * 0.8); }
    else if (e === 'lagrimas') { for (const x of [xe, xd]) { ctx.fillStyle = LAGRIMA; ctx.strokeStyle = '#2f9a6c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + H * 0.08); ctx.quadraticCurveTo(x + W * 0.035, y + H * 0.2, x, y + H * 0.24); ctx.quadraticCurveTo(x - W * 0.035, y + H * 0.2, x, y + H * 0.08); ctx.fill(); ctx.stroke(); } }
    else if (e === 'rios') { for (const x of [xe, xd]) { ctx.fillStyle = LAGRIMA; ctx.strokeStyle = '#2f9a6c'; ctx.lineWidth = 2; arredondado(ctx, x - W * 0.035, y + H * 0.04, W * 0.07, H * 0.5, W * 0.03); ctx.fill(); ctx.stroke(); } }
    else if (e === 'suor') { ctx.fillStyle = LAGRIMA; ctx.beginPath(); ctx.moveTo(W * 0.86, H * 0.12); ctx.quadraticCurveTo(W * 0.9, H * 0.24, W * 0.86, H * 0.27); ctx.quadraticCurveTo(W * 0.82, H * 0.24, W * 0.86, H * 0.12); ctx.fill(); }
    else if (e === 'rubor') { ctx.fillStyle = 'rgba(255,130,150,0.55)'; for (const x of [W * 0.2, W * 0.8]) { ctx.beginPath(); ctx.ellipse(x, H * 0.52, W * 0.05, H * 0.05, 0, 0, Math.PI * 2); ctx.fill(); } }
    else if (e === 'rubor_verde') { ctx.fillStyle = 'rgba(110,180,100,0.7)'; for (const x of [W * 0.2, W * 0.8]) { ctx.beginPath(); ctx.ellipse(x, H * 0.52, W * 0.055, H * 0.055, 0, 0, Math.PI * 2); ctx.fill(); } }
    else if (e === 'zzz') { ctx.fillStyle = PRETO; ctx.font = `bold ${Math.round(H * 0.12)}px "Segoe UI", sans-serif`; ctx.fillText('z', W * 0.78, H * 0.3); ctx.font = `bold ${Math.round(H * 0.17)}px "Segoe UI", sans-serif`; ctx.fillText('Z', W * 0.84, H * 0.2); }
    else if (e === 'tremor_cabelo') { traco(ctx, [[W * 0.07, H * 0.55], [W * 0.1, H * 0.5], [W * 0.13, H * 0.55]], L * 0.7); traco(ctx, [[W * 0.87, H * 0.55], [W * 0.9, H * 0.5], [W * 0.93, H * 0.55]], L * 0.7); }
  }
}

function texto(ctx, W, H, id) {
  const cor = '#1e5a3f', pixel = `bold ${Math.round(H * 0.17)}px "Lucida Console", Consolas, monospace`;
  ctx.textAlign = 'center'; ctx.fillStyle = cor;
  if (id === 'carregando') { ctx.font = pixel; ctx.fillText('LOADING...', W / 2, H * 0.55); }
  else if (id === 'sleep_jam') {
    ctx.font = pixel; ctx.textAlign = 'left'; ctx.fillText('SLEEP', W * 0.28, H * 0.42); ctx.fillText('JAM', W * 0.4, H * 0.62);
    ctx.font = `bold ${Math.round(H * 0.3)}px "Segoe UI Symbol", Arial`; ctx.fillText('♪', W * 0.72, H * 0.42); ctx.fillText('♫', W * 0.08, H * 0.72);
  } else if (id === 'volto_5min') { ctx.font = pixel; ctx.fillText('BACK', W / 2, H * 0.3); ctx.fillText('IN', W / 2, H * 0.52); ctx.fillText('5 MINUTES', W / 2, H * 0.74); }
  else if (id === 'voce_perdeu') { ctx.fillStyle = '#9de8c1'; ctx.font = `bold ${Math.round(H * 0.2)}px "Lucida Console", Consolas, monospace`; ctx.fillText('YOU', W / 2, H * 0.42); ctx.fillText('LOSE', W / 2, H * 0.68); }
  else if (id === 'd_dois') { ctx.fillStyle = PRETO; ctx.font = `${Math.round(H * 0.62)}px "Segoe UI", Arial, sans-serif`; ctx.fillText('D:', W / 2, H * 0.72); }
  else if (id === 'dois_d') { ctx.fillStyle = PRETO; ctx.font = `${Math.round(H * 0.62)}px "Segoe UI", Arial, sans-serif`; ctx.fillText(':D', W / 2, H * 0.72); }
  else if (id === 'pixel_sorriso') { ctx.fillStyle = PRETO; const q = H * 0.07; for (const [x, y] of [[-3, 0], [3, 0], [-3, 1], [3, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]]) ctx.fillRect(W / 2 + x * q - q / 2, H * 0.32 + y * q * 1.3, q, q); }
  else if (id === 'pixel_serio') { ctx.fillStyle = PRETO; const q = H * 0.06; for (const [x, y] of [[-3, 0], [3, 0], [-3, 1], [3, 1]]) ctx.fillRect(W / 2 + x * q * 1.3 - q / 2, H * 0.28 + y * q * 1.3, q, q * 1.2); for (let x = -2; x <= 2; x++) ctx.fillRect(W / 2 + x * q - q / 2, H * 0.62, q, q * 0.8); }
}

// desenha a cara `id` no canvas (W×H). Devolve true se desenhou.
export function desenharCaraBmo(ctx, W, H, id, t = 0) {
  const c = CARAS[id]; if (!c) return false;
  const [, fnd, ol, bc, ex] = c;
  ctx.save(); fundo(ctx, W, H, fnd);
  if (fnd === 'texto' || fnd === 'preto') texto(ctx, W, H, id);
  else { olhos(ctx, ol, W, H, t); extras(ctx, ex, W, H, t); bocaDesenho(ctx, bc, W, H); }
  ctx.restore(); return true;
}

// expressão do programa -> cara da série
export const CARA_DA_EXPRESSAO = {
  neutro: 'neutro', feliz: 'aberta', muito_feliz: 'aberta_grande', rindo: 'riso_fechado', triste: 'triste', bravo: 'bravo', furioso: 'furioso', medo: 'assustado', surpreso: 'surpreso_o',
  sono: 'sono', dormindo: 'dormindo', curioso: 'desconfiado', apaixonado: 'coracoes', tonto: 'espiral', nojo: 'nojo', desconfiado: 'desconfiado', orgulhoso: 'contente', entediado: 'entediado',
  doente: 'doente', envergonhado: 'envergonhado', determinado: 'serio', confuso: 'surpreso_cone', faminto: 'brilhante', ouvindo: 'sorriso_leve', pensando: 'sorriso_marota', falando: 'aberta',
  arcoiris: 'estrelas', musica: 'sleep_jam', baleado: 'xx', aniversario: 'aberta_grande', sol: 'contente', chuva: 'triste', raio: 'faisca', coelho: 'fofo', carregando: 'carregando', foto: 'brilhante',
  magica: 'estrelas', chorando: 'chorando', choro_forte: 'choro_forte', estrelas: 'estrelas', faiscas: 'faisca', xx: 'xx', d_dois: 'd_dois', dois_d: 'dois_d', emburrado: 'emburrado', piscada: 'piscada',
  sleep_jam: 'sleep_jam', volto_5min: 'volto_5min', voce_perdeu: 'voce_perdeu', assustado: 'assustado', enjoado: 'nojo', timido: 'tímido', brilhante: 'brilhante', esforco: 'maior_menor',
  pixel_sorriso: 'pixel_sorriso', pixel_serio: 'pixel_serio', contente: 'contente', fofo: 'fofo', irritado: 'irritado', serio: 'serio', bravo_x: 'bravo_x', riso_preto: 'riso_preto', boca_preta: 'boca_preta', inflada: 'inflada', detetive: 'detetive', fofo_sorriso: 'fofo_sorriso',
};
