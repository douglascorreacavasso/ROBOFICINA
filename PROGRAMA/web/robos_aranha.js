// robos_aranha.js — os 4 robôs-aranha das fotos do Douglas (23/12) e a versão melhorada do azul.
// Formas medidas nas fotos (modelagem/aranhas); mecanismo interno: "provável" quando o fabricante não publica, "publicado" quando há projeto aberto.
import * as THREE from 'three';
import { Rosto } from '/nucleo/rosto.js';
import { CORES, mat, caixa, cilindro, grupo, pos, rot, placa, servo, motorN20, altoFalante, pecaModelo, engrenagem, fioCurvo } from '/nucleo/pecas.js';
import { novoRobo, junta, add, sensorToque } from './robos.js';

const G = Math.PI / 180, br = v => String(v).replace('.', ',');
const M = (id, n) => `/modelos/${id}/${n}.visor.json`;
const luz = (cor, brilho = 1) => mat(0x000000, { emissivo: cor, brilho, rugosidade: 0.4, corViva: true });
// pintura/adesivo: plano dobrado sobre uma superfície z = f(x, y)
function decalque(w, h, desenhar, ponto, nx = 24, ny = 8, k = 12) {
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); desenhar(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...ponto(p.getX(i), p.getY(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 2; return m;
}
const pilhaAA = () => grupo(rot(cilindro(7.2, 7.2, 48.5, mat(0x2a2e33, { metal: 0.3, rugosidade: 0.4 }), 24), 0, 0, Math.PI / 2), pos(rot(cilindro(7.25, 7.25, 12, mat(0xc98a3a, { metal: 0.6, rugosidade: 0.35 }), 24), 0, 0, Math.PI / 2), 18.3, 0, 0), pos(rot(cilindro(2.6, 2.6, 2, mat(CORES.aco, { metal: 0.9 }), 16), 0, 0, Math.PI / 2), 25.2, 0, 0));

// micro servo sem a paleta e sem o fio (para dentro de cascas); k = tamanho em relação ao SG90
function servoSeco(nome, spec, k = 1, cor = CORES.servo_azul) { const s = servo(nome, cor, spec); for (const f of [s.children[5], s.children[4]]) s.remove(f); s.scale.setScalar(k); return s; }

// marcha de n pernas: metade anda, metade apoia. Cada perna tem [junta de giro, junta de levantar] e um lado (+1/-1) para andar em frente
function marchar(R, pernas, { passo, alto }) {
  R.marcha = (a, fase, ativo) => {
    for (const [i, p] of pernas.entries()) {
      const f = fase + (i % 2) * Math.PI, s = Math.sin(f), c = Math.cos(f);
      if (p.giro) a.j(p.giro, ativo ? passo * s * p.lado : 0);
      if (p.sobe) a.j(p.sobe, ativo ? (p.base || 0) + alto * Math.max(0, c) : p.base || 0);
    }
  };
}

// ================================================================ 1. Aranha azul (brinquedo de 6 pernas)
const E = 160 / 177.4;                 // o ajuste da foto está em outra unidade; aqui vira mm com os 160 mm de altura informados
const AZUL = 0x0630f2, PRETO = 0x111318, CIANO = 0x12a8ff;
export function aranhaAzul(v = 'original') {
  const mais = v === 'mais', id = mais ? 'aranha_azul_plus' : 'aranha_azul', P = n => M('aranha_azul', n), Q = n => M(id, n);
  const T = mais ? { y: 95 + 30, xp: 41.3, dyCab: 30, ec: 0.74, yc0: 104.6 } : { y: 95, xp: 41.3, dyCab: 0, ec: 1, yc0: 104.6 };
  const R = novoRobo(id, {
    nome: mais ? 'Aranha azul melhorada' : 'Robô-aranha azul', fabricante: mais ? 'ROBOFICINA, a partir das pernas do original' : 'brinquedo musical de 6 pernas (marca não identificada)', tipo: mais ? 'criado' : 'comercial',
    medidas: mais ? { l: 142, p: 142, a: 171, peso: 520, fonte: 'pernas e base iguais às do original; da cintura para cima desenho ROBOFICINA' }
      : { l: 142, p: 142, a: 160, peso: 330, fonte: 'altura de 16 cm informada pelo Douglas; largura tirada das proporções da foto. Um brinquedo parecido é vendido com 12,8 × 13,5 × 18 cm' },
    locomocao: 'pernas', estiloRosto: 'aranha_azul', voz: 'emo', personalidade: 'brincalhao',
    resumo: mais ? 'As 6 pernas do robô azul com um corpo de robozinho: tronco mais alto, cabeça menor e braços mais longos com cotovelo. Cada perna ganha 2 servos (gira e levanta), então ela anda para qualquer lado.'
      : 'Cabeça grande com visor preto e olhos em anel, dois canhões de luz que sobem e descem, base redonda e 6 pernas em casca. O original usa um único motor para movimentar as pernas (confirmado por desmontagem); a transmissão e o acionamento dos braços ainda não foram verificados. A marcha mostrada é ilustrativa.',
  });
  const az = mat(AZUL, { rugosidade: 0.24, metal: 0.1, corViva: true, reflexo: 1.1 }), pt = mat(PRETO, { rugosidade: 0.35 }), cr = mat(0x8d8a88, { metal: 0.9, rugosidade: 0.28 }), li = luz(CIANO);
  const pm = (url, m, d = [0, 0, 0]) => { const g = new THREE.Group(); g.add(pecaModelo(url, m, null, d.map(v => v * E))); return g; };
  const base = mais ? Q : P;
  const casca = { imprimivel: true, material: 'PLA azul brilhante' };
  const luzes = (o) => { o.traverse(x => { if (x.isMesh) x.castShadow = false; }); return o; };
  // base
  add(R, pm(base('chassi'), pt), R.corpo, 1, { nome: 'Chassi preto: placa de cima, colunas e disco de baixo', imprimivel: true, material: 'PLA preto', explode: [0, -20, 0], spec: `Ø${br((68 * E).toFixed(0))} mm no disco` });
  add(R, luzes(pm(P('luz_base'), li)), R.corpo, 1, { nome: 'Anel de luz da base', categoria: 'eletronica', spec: 'difusor + LEDs azuis', explode: [0, -8, 0] });
  add(R, pm(P('anel_base'), az), R.corpo, 1, { nome: 'Anel azul da cintura', ...casca, spec: `Ø${br((80.4 * E).toFixed(1))} × ${br((10.6 * E).toFixed(1))} mm`, explode: [0, 6, 0] });
  const pernas = [];
  for (let k = 0; k < 6; k++) {
    const ang = 30 + 60 * k, n = k + 1, q = new THREE.Group(); q.rotation.y = ang * G; R.corpo.add(q);
    const piv = [0, 57, 45], j = junta(R, `perna_${n}`, q, 0, piv[1] * E, piv[2] * E, 'x', -12, 14, 260, `perna ${n} (abre e fecha)`); R.juntas[`perna_${n}`].sinal = 1;
    let pai = j; if (mais) { pai = junta(R, `perna_giro_${n}`, j, 0, 0, 0, 'y', -22, 22, 260, `perna ${n} (gira para o lado)`); }
    pernas.push({ sobe: `perna_${n}`, giro: mais ? `perna_giro_${n}` : null, lado: ang < 180 ? 1 : -1, base: 0, pai });
    const ex = [0, 0, 26];
    add(R, pm(P('braco_perna'), pt, piv), pai, 2, { nome: 'Alavanca da perna', imprimivel: true, material: 'PLA preto', explode: [0, 0, 14] });
    const cx = add(R, pm(P('coxa'), az, piv), pai, 2, { nome: 'Casca de cima da perna', ...casca, explode: ex }); sensorToque(R, 'perna', [cx]);
    add(R, luzes(pm(P('coxa_marca'), mat(0xffffff, { rugosidade: 0.4, corViva: true }), piv)), pai, 2, { nome: 'Marca branca da perna (pintura)', categoria: 'casca', spec: 'acabamento', explode: ex });
    add(R, pm(P('pe'), az, piv), pai, 2, { nome: 'Casca de baixo da perna', ...casca, explode: [0, -12, 26] });
    add(R, pm(P('ponta'), pt, piv), pai, 2, { nome: 'Sapata preta', imprimivel: true, material: 'TPU preto', explode: [0, -20, 26] });
    add(R, luzes(pm(P('luz_pe'), luz(0xbdf8ff), piv)), pai, 2, { nome: 'Luz do pé', categoria: 'eletronica', spec: 'LED branco-azulado', explode: [0, -20, 34] });
  }
  marchar(R, pernas, { passo: 14, alto: 10 });
  // por dentro da base
  if (!mais) {
    add(R, pos(rot(motorN20(100), -Math.PI / 2, 0, 0), 0, 39.5 * E, 0), R.corpo, 3, { nome: 'Motor das pernas com redução (provável)', spec: 'motor DC pequeno com caixa de redução, 3 a 4,5 V; provável: brinquedos desta família andam com um motor só', explode: [0, -34, 0] });
    const came = grupo(pos(cilindro(12.5 * E, 12.5 * E, 2.2, mat(0xe8e2d0), 48), 0, 0, 0), ...[0, 120, 240].map(a => pos(cilindro(3, 3, 3.4, mat(0xe8e2d0), 18), Math.sin(a * G) * 9.4 * E, 2.4, Math.cos(a * G) * 9.4 * E)));
    add(R, pos(came, 0, 30.5 * E, 0), R.corpo, 3, { nome: 'Disco de cames: hipótese visual não homologada', categoria: 'engrenagem', imprimivel: true, material: 'PETG ou nylon', spec: 'relação real entre rotação e passos não medida', explode: [0, -26, 0] });
  } else for (let k = 0; k < 6; k++) {
    const q = new THREE.Group(); q.rotation.y = (30 + 60 * k) * G; R.corpo.add(q);
    const s = servoSeco('Servo que gira a perna', 'SG90, 23 × 12,2 × 22,7 mm, 9 g'); s.rotation.set(0, -Math.PI / 2, 0); s.position.set(0, 32.5, 27.5); add(R, s, q, 3, { explode: [0, -34, 10] });
    const l = servoSeco('Micro servo que levanta a perna', 'servo de 3,7 g (cerca de 18 × 9 × 20 mm), dentro da casca; haste curta até o pivô', 0.78); l.rotation.set(0, 0, -Math.PI / 2); l.position.set(-2.6, -15, 16.5); add(R, l, pernas[k].pai, 3, { explode: [0, 0, 12] });
  }
  // tronco
  const y0=69, cint=new THREE.Group(), D=[0,y0,0];
  cint.position.y=y0*E; R.corpo.add(cint);
  const tr = add(R, pm(Q('tronco'), az, D), cint, 4, { nome: 'Tronco (casca)', ...casca, explode: [0, 14, -30] }); sensorToque(R, 'barriga', [tr]);
  add(R, pm(Q('painel'), mat(0x0b0d11, { rugosidade: 0.18 }), D), cint, 4, { nome: 'Painel preto do peito', imprimivel: true, material: 'PLA preto brilhante', explode: [0, 14, 30] });
  add(R, pm(Q('pescoco'), pt, D), cint, 4, { nome: 'Pescoço', imprimivel: true, material: 'PLA preto', explode: [0, 26, 0] });
  // superfície da frente do tronco (mesma conta de azul.py / azul_plus.py)
  const H = mais ? 66 : 36, frente = (x, y, fora) => { const t = Math.min(1, Math.max(0, (y - 69) / H)), w = mais ? 34 - 30 * t + 90 * t * t - 62 * t ** 3 : 39 - 5 * t, d = mais ? w * 0.86 : 37 - 6 * t; return d * Math.max(0, 1 - Math.abs(x / w) ** 2.35) ** (1 / 2.35) + fora; };
  const naFrente = (cx, cy, fora) => (x, y) => [(cx + x / E) * E, (cy + y / E - y0) * E, frente(cx + x / E, cy + y / E, fora) * E];
  const dy = mais ? 15.5 : 0;
  const emb = decalque(23 * E, 23 * E, (c, W) => {
    const m = W / 2, u = W / 23; c.strokeStyle = '#7ff3ff'; c.shadowColor = '#12b8ff'; c.shadowBlur = u * 1.2; c.lineCap = 'butt';
    for (const [r, l] of [[10.3, 1.0], [7.9, 1.15]]) for (let q = 0; q < 4; q++) { const a = -Math.PI / 2 + q * Math.PI / 2; c.lineWidth = l * u; c.beginPath(); c.arc(m, m, r * u, a + 0.05, a + Math.PI / 2 - 0.05); c.stroke(); }
    c.fillStyle = '#7ff3ff'; c.font = `800 ${9.4 * u}px "Segoe UI", "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('R', m, m + u * 0.5);
  }, naFrente(-0.6, 85.9 + dy, 0.02)); cint.add(emb); if (!mais) {
    cint.add(decalque(13 * E, 7.4 * E, (c, W, h) => { c.fillStyle = '#eef6ff'; c.textBaseline = 'alphabetic'; c.font = `800 ${h * 0.86}px "Segoe UI", "DejaVu Sans", sans-serif`; c.fillText('WA', 0, h * 0.64, W * 0.86); c.font = `700 ${h * 0.24}px "Segoe UI", "DejaVu Sans", sans-serif`; c.fillText('COOPERATION', W * 0.06, h * 0.93, W * 0.94); }, naFrente(21.4, 96.6, 0.15)));
  }
  for (const [L, s] of [['e', -1], ['d', 1]]) {
    const nl = L === 'e' ? 'esquerdo' : 'direito', o = junta(R, `braco_${L}`, cint, s * T.xp * E, (T.y - y0) * E, 1.7 * E, 'x', -55, mais ? 170 : 40, 220, `braço ${nl} (sobe e desce)`); R.juntas[`braco_${L}`].sinal = -1;
    add(R, pm(P('junta_ombro_' + L), pt), o, 5, { nome: `Junta preta do ombro ${nl}`, imprimivel: true, material: 'PLA preto', explode: [s * 14, 10, 0] });
    add(R, pm(P('ombro_' + L), az), o, 5, { nome: `Ombro ${nl}`, ...casca, explode: [s * 28, 10, 0] });
    add(R, luzes(pm(P('ombro_luz_' + L), luz(0xbdf8ff))), o, 5, { nome: `Anel de luz do ombro ${nl}`, categoria: 'eletronica', spec: 'difusor + LED', explode: [s * 36, 10, 0] });
    let mao = new THREE.Group(); mao.rotation.y = s * 0.09; o.add(mao);
    if (mais) {   // braço mais longo, com cotovelo
      add(R, pm(Q('braco_' + L), az), o, 5, { nome: `Braço ${nl}`, ...casca, explode: [s * 28, 0, 6] }); add(R, pm(Q('cotovelo_' + L), pt), o, 5, { nome: `Cotovelo ${nl}`, imprimivel: true, material: 'PLA preto', explode: [s * 28, -8, 6] });
      mao = junta(R, `cotovelo_${L}`, o, -s * 1.5 * E, -38 * E, 0, 'x', -100, 20, 220, `cotovelo ${nl}`); R.juntas[`cotovelo_${L}`].sinal = -1; const g = new THREE.Group(); g.position.set(s * 1.5 * E, 12.3 * E, 0); mao.add(g); mao = g;
    }
    add(R, pm(P('canhao_' + L), az), mao, 5, { nome: `Canhão ${nl}`, ...casca, spec: `Ø${br((28.8 * E).toFixed(1))} mm`, explode: [s * 28, 0, 18] });
    add(R, pm(P('bicos_' + L), mat(0x2fb6ff, { emissivo: 0x0588e8, brilho: 0.45, rugosidade: 0.1, metal: 0.55, corViva: true, reflexo: 1.6 })), mao, 5, { nome: `4 bicos transparentes ${L === 'e' ? 'esquerdos' : 'direitos'}`, imprimivel: true, material: 'PETG transparente com LED azul dentro', explode: [s * 28, 0, 36] });
    if (L === 'd') { const e9 = decalque(10 * E, 7 * E, (c, W, h) => { c.fillStyle = '#fff'; c.font = `900 ${h * 1.12}px "Segoe UI", "DejaVu Sans", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('E9', W / 2, h * 0.56, W); }, (x, y) => { const a = y / E / 13.6 + 0.12, r = 14.1 * E; return [(-1.5 * E) + r * Math.cos(a), -12.3 * E + r * Math.sin(a), 10.5 * E - x]; }); mao.add(e9); }
  }
  // por dentro do tronco
  const yb = (mais ? 80 : 77.5) - y0;
  if (!mais) {

    add(R, pos(motorN20(60), 0, (T.y - y0) * E, -4), cint, 3, { nome: 'Hipótese antiga de atuador dos braços (não confirmado)', spec: 'não representa um segundo motor comprovado; transmissão dos braços não verificada', explode: [0, 16, -20] });
    add(R, pos(rot(altoFalante(28, 5, 'Alto-falante (provável)', '8 Ω 0,5 W, atrás do tronco'), Math.PI / 2, 0, 0), 0, (92 - y0) * E, -22), cint, 3, { explode: [0, 10, -54] });
  } else {
    add(R, pos(caixa(38, 37, 19, mat(CORES.bateria, { metal: 0.3 }), 2), 0, (91 - y0) * E, 2), cint, 3, { nome: 'Bateria 2S (2 × 18350)', categoria: 'bateria', spec: 'Li-ion 7,4 V 1200 mAh, com proteção; conversor de 5 V e 6 A para os servos', explode: [0, 0, -44] });
    add(R, pos(rot(placa(34, 40, 'Placa principal ESP32-S3', CORES.pcb_preto, [[0, 4, 18, 14, 2.4, 0xb8bec6], [0, -11, 8, 6]], 'ESP32-S3-WROOM-1 N16R8'), Math.PI / 2, 0, 0), 0, (95 - y0) * E, 20), cint, 3, { explode: [0, 0, 34] });
    add(R, pos(rot(placa(26, 40, 'PCA9685 (16 canais de servo)', CORES.pcb_azul, [[0, 0, 7, 9]], '12 canais para as pernas, 2 para os ombros e 2 para os cotovelos; I2C 0x40'), Math.PI / 2, 0, 0), 0, (92 - y0) * E, -15), cint, 3, { explode: [0, 0, -30] });
    for (const s of [-1, 1]) { const sv = servoSeco(`Servo do ombro ${s < 0 ? 'esquerdo' : 'direito'}`, 'MG90S, 2,2 kg·cm'); sv.rotation.set(Math.PI / 2, 0, -s * Math.PI / 2); sv.position.set(s * 12, (T.y - y0) * E, 1.7 * E + 5.5 * s); add(R, sv, cint, 3, { explode: [s * 10, 20, 0] }); }
    add(R, pos(rot(altoFalante(20, 4, 'Alto-falante', '8 Ω 1 W com MAX98357A'), Math.PI / 2, 0, 0), 0, (88 - y0) * E, -21), cint, 3, { explode: [0, -4, 40] });
  }
  // cabeça
  const yp = 109, cab = mais ? junta(R, 'cabeca', cint, 0, (yp + T.dyCab - y0) * E, 0, 'y', -40, 40, 200, 'giro da cabeça') : new THREE.Group(), C0 = [0, yp, 0], hc = new THREE.Group(); hc.scale.setScalar(T.ec); cab.add(hc);
  if(!mais){
    cab.position.y=(yp-y0)*E; cint.add(cab);
    const h=137-yp*E;
    for(const z of [-16,0,16]) add(R,pos(pilhaAA(),0,h,z),hc,6,{nome:'Pilha AA da cabeça',categoria:'bateria',spec:'3 AA em série, removíveis. Sem recarga interna.',explode:[0,50,z]});
    add(R,pos(caixa(54,1.5,48,pt),0,h-8.4,0),hc,6,{nome:'Bandeja das pilhas da cabeça',categoria:'estrutura',explode:[0,30,0]});
    for(const x of [-26,27])add(R,pos(caixa(1,12,46,pt),x,h,0),hc,6,{nome:'Retentor do suporte AA',categoria:'estrutura',explode:[0,42,0]});
    const marcha=R.marcha, came=R.pecas.find(o=>o.userData.peca.nome.startsWith('Disco de cames'));
    R.marcha=(a,f,on)=>{came.rotation.y=on?f:0;marcha(a,f,on)};
    R.semDirecao=true;
  }
  const cm = add(R, pm(P('cabeca'), az, C0), hc, 6, { nome: 'Cabeça (casca)', ...casca, explode: [0, 40, -10] }); sensorToque(R, 'cabeca', [cm]);
  add(R, pm(P('bloco_topo'), az, C0), hc, 6, { nome: 'Bloco do topo', ...casca, explode: [0, 60, 10] });
  add(R, pm(P('aro_visor'), mat(0x05070c, { rugosidade: 0.3 }), C0), hc, 6, { nome: 'Aro preto do visor', imprimivel: true, material: 'PLA preto', explode: [0, 40, 24] });
  add(R, pm(P('moldura'), cr, C0), hc, 6, { nome: 'Friso cromado do visor', imprimivel: true, material: 'PLA prateado', explode: [0, 40, 30] });
  add(R, pm(P('vidro'), mat(0x030508, { rugosidade: 0.08, metal: 0.2 }), C0), hc, 6, { nome: 'Visor preto', categoria: 'casca', material: 'acrílico preto de 2 mm', explode: [0, 40, 36] });
  for (const L of ['e', 'd']) {
    const s = L === 'e' ? -1 : 1, nl = L === 'e' ? 'esquerdo' : 'direito';
    add(R, pm(P('aleta_' + L), mat(0x4a4a4e, { metal: 0.75, rugosidade: 0.35 }), C0), hc, 6, { nome: `Aleta ${L === 'e' ? 'esquerda' : 'direita'}`, imprimivel: true, material: 'PLA grafite', explode: [s * 26, 48, -14] });
    add(R, luzes(pm(P('aleta_luz_' + L), luz(0x1c8dff), C0)), hc, 6, { nome: `Luz da aleta ${L === 'e' ? 'esquerda' : 'direita'}`, categoria: 'eletronica', spec: 'LED azul', explode: [s * 30, 48, -14] });
    add(R, pm(P('ouvido_aro_' + L), cr, C0), hc, 6, { nome: `Aro cromado do ouvido ${nl}`, imprimivel: true, material: 'PLA prateado', explode: [s * 22, 40, 0] });
    add(R, pm(P('ouvido_cone_' + L), az, C0), hc, 6, { nome: `Fone ${nl}`, ...casca, explode: [s * 32, 40, 0] });
    add(R, luzes(pm(P('ouvido_luz_' + L), luz(0xbdf8ff), C0)), hc, 6, { nome: `Anel de luz do ouvido ${nl}`, categoria: 'eletronica', spec: 'difusor + LED', explode: [s * 40, 40, 0] });
  }
  const ro = new Rosto('aranha_azul', 640, Math.round(640 * 42.8 / 92.4)); ro.mascaraRaio = 136; R.rostos.push(ro);
  const tx = new THREE.CanvasTexture(ro.canvas); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(92.4 * E, 42.8 * E), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); tl.position.set(-0.9 * E, (131.2 - yp) * E, 35.4 * E); tl.userData.textura = tx; R.telas.push({ grupo: tl, malha: tl, textura: tx });
  add(R, tl, hc, 6, { nome: mais ? 'Tela do rosto' : 'Rosto de LED atrás do visor', categoria: 'tela', spec: mais ? 'IPS 1,9" ST7789 170×320 (SPI)' : 'máscara com LEDs ciano; as expressões vêm do programa, no original o desenho é fixo (provável)', explode: [0, 40, 42] });
  if (!mais) add(R, pos(rot(placa(52, 30, 'Placa de som e luz (provável)', CORES.pcb_verde, [[0, 0, 7, 7, 1.6], [14, 4, 5, 4], [-15, -5, 6, 4]], 'chip de som do tipo bolha + transistores do motor e dos LEDs'), Math.PI / 2, 0, 0), 0, (131 - yp) * E, 24), hc, 3, { explode: [0, 40, -6] });
  else { const s = servoSeco('Servo da cabeça', 'SG90'); s.rotation.z = Math.PI; s.position.set(5.5, 15, -2); add(R, s, cab, 3, { explode: [0, 24, -30] }); }
  R.capacidades = [['dancar', 'Dança com música e luzes', 'embalagem'], ['andar', 'Anda com as 6 pernas', 'foto'], ['acenar', 'Sobe e desce os canhões', 'foto'], ['carinho', 'Carinho na cabeça', 'ROBOFICINA'], ['dormir', 'Dormir', 'ROBOFICINA'], ...(mais ? [['bola', 'Correr atrás da bolinha', 'ROBOFICINA'], ['piada', 'Conta piada', 'ROBOFICINA']] : [])];
  R.passos = mais ? [['Base e pernas', 'Imprima 6 pernas iguais; prenda um servo SG90 na raiz de cada uma e o chassi preto.'], ['Tronco', 'Bateria atrás, placa na frente, PCA9685 no meio; os 2 servos dos ombros ficam deitados no alto.'], ['Braços', 'Ombro, braço, cotovelo e canhão; passe o fio do LED por dentro.'], ['Cabeça', 'Servo do pescoço, tela atrás do visor, friso e fones.'], ['Programa', 'Calibre os servos em 90° antes de fechar e grave o programa pela mesa 5.']]
    : [['Base', 'Um motor movimenta as pernas; transmissão real pendente de levantamento físico. O disco apresentado é hipótese, não instrução de montagem.'], ['Pernas', 'Encaixe as 6 alavancas nas colunas e depois as cascas.'], ['Tronco', 'Acionamento dos braços e posição dos componentes ainda não comprovados.'], ['Braços', 'Ligação mecânica dos ombros ainda não verificada; canhão com os bicos transparentes.'], ['Cabeça', '3 pilhas AA na bandeja superior, placa de som e luz, máscara do rosto, visor, friso cromado e fones.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\' + id;
  R.poseFoto = mais ? {cabeca:-11.5,braco_e:-4,braco_d:20} : {};
  return R;
}

// ================================================================ 2. Aranha metálica de 8 pernas (a imagem enviada é uma ilustração 3D)
export function aranhaMetal() {
  const S = 2, id = 'aranha_metal', P = n => M(id, n), DISCO = 13 * S;
  const R = novoRobo(id, {
    nome: 'Robô-aranha metálico', fabricante: 'ilustração 3D (autor não identificado)', tipo: 'comercial',
    medidas: { l: 171 * S, p: 171 * S, a: 121 * S, peso: 620, fonte: 'proporções da imagem; a escala é escolha da ROBOFICINA (a imagem não traz medida): tamanho em que 16 micro servos de 3,7 g cabem' },
    locomocao: 'pernas', estiloRosto: 'aranha_metal', voz: 'walle', personalidade: 'marrento',
    resumo: 'Cabeça em esfera com olhos de luz azul, farol no peito, duas antenas com luzes verdes e 8 pernas de metal com ponta de cobre. Fica sobre um disco de exposição.',
  });
  const met = mat(0x766a60, { metal: 0.72, rugosidade: 0.34, reflexo: 1.5 }), esc = mat(0x2e3038, { metal: 0.6, rugosidade: 0.42 }), ouro = mat(0xd9a441, { metal: 0.85, rugosidade: 0.3 }), cobre = mat(0xdc9a58, { metal: 0.5, rugosidade: 0.38 }), azulado = mat(0x5f6890, { metal: 0.75, rugosidade: 0.34, reflexo: 1.4 });
  const pm = (n, m, d = [0, 0, 0]) => pecaModelo(P(n), m, null, d.map(v => v * S)), verde = luz(0x35ffa0), imp = { imprimivel: true, material: 'PLA com pintura metálica' };
  const B = new THREE.Group(); B.position.y = DISCO; R.corpo.add(B);
  const disco = add(R, pm('disco', mat(0x6a625c, { metal: 0.8, rugosidade: 0.22, reflexo: 1.4 })), B, 1, { nome: 'Disco de exposição', imprimivel: true, material: 'PLA grafite (em 4 partes)', spec: `Ø${171 * S} mm; o robô anda sem ele`, explode: [0, -40, 0] });
  add(R, pm('corpo', met), B, 2, { nome: 'Corpo (casca oval)', ...imp, explode: [0, 0, 0] }); add(R, pm('soquete', esc), B, 2, { nome: 'Encaixe do farol', ...imp, explode: [0, 0, 30] });
  add(R, pm('lente', met), B, 2, { nome: 'Tubo do farol', ...imp, explode: [0, -4, 44] }); add(R, pm('lente_vidro', mat(0x061c90, { emissivo: 0x0630c8, brilho: 0.55, rugosidade: 0.08 })), B, 2, { nome: 'Lente azul do farol', categoria: 'casca', material: 'acrílico azul', explode: [0, -6, 58] });
  add(R, pm('lente_luz', luz(0x7fefff)), B, 2, { nome: 'LED do farol', categoria: 'eletronica', spec: 'LED branco frio de 1 W com difusor', explode: [0, -8, 70] });
  add(R, pm('dorso', mat(0x6d6a86, { metal: 0.7, rugosidade: 0.35 })), B, 2, { nome: 'Caixa das costas (bateria)', ...imp, spec: 'só um canto dela aparece na imagem; o resto é estimado', explode: [0, 10, -44] });
  add(R, pm('apoio', cobre), B, 2, { nome: 'Ponta de apoio de trás', ...imp, spec: 'aparece embaixo do corpo na imagem', explode: [0, -24, -10] });
  add(R, pm('pescoco', esc), B, 5, { nome: 'Anel do pescoço', ...imp, explode: [0, 14, 0] });
  const pernas = [], AZ = [37, 88, 118, 138], pose = [6, -9, 3, 14];
  for (const s of [-1, 1]) for (const [k, az] of AZ.entries()) {
    const n = pernas.length + 1, q = new THREE.Group(); q.rotation.y = s * az * G; q.position.set(0, 46 * S, 0); B.add(q);
    const g = junta(R, `giro_${n}`, q, 0, 0, 24 * S, 'y', -28, 28, 260, `perna ${n}: gira`), h = [0, 46, 24], f = junta(R, `coxa_${n}`, g, 0, 0, 7 * S, 'x', -35, 35, 260, `perna ${n}: levanta`); R.juntas[`coxa_${n}`].sinal = -1;
    const H = [0, 46, 31], j = junta(R, `joelho_${n}`, f, 0, 19.5 * S, 20.5 * S, 'x', -35, 45, 260, `perna ${n}: joelho`), J = [0, 65.5, 51.5];
    add(R, pm('quadril', esc, h), g, 3, { nome: 'Junta do quadril', ...imp, explode: [0, 0, 12] }); add(R, pm('femur', az > 100 ? azulado : met, H), f, 3, { nome: 'Coxa', ...imp, explode: [0, 8, 20] });
    add(R, pm('pino', esc, H), f, 3, { nome: 'Eixo do joelho', ...imp, explode: [0, 14, 26] }); add(R, pm('ouro', ouro, H), f, 3, { nome: 'Parafuso dourado do joelho', categoria: 'parafuso', spec: 'M3 cabeça redonda', qtd: 2, explode: [0, 14, 26] });
    add(R, pm('bulbo', met, J), j, 3, { nome: 'Casca do joelho (leva o servo)', ...imp, explode: [0, 6, 34] }); add(R, pm('capa', met, J), j, 3, { nome: 'Tampa redonda do joelho', ...imp, explode: [0, 4, 46] });
    add(R, pm('canela', met, J), j, 3, { nome: 'Canela', ...imp, explode: [0, -10, 36] }); add(R, pm('anel_pe', esc, J), j, 3, { nome: 'Anel do pé', ...imp, explode: [0, -16, 36] });
    add(R, pm('cobre', cobre, J), j, 3, { nome: 'Ponta de cobre', imprimivel: true, material: 'PLA cobre', explode: [0, -22, 36] }); add(R, pm('bico', mat(0x141416), J), j, 3, { nome: 'Ponteira de borracha', imprimivel: true, material: 'TPU preto', explode: [0, -28, 36] });
    const sv = servoSeco(`Servo que gira a perna ${n}`, 'micro servo de 3,7 g deitado dentro do corpo (proposta)', 0.78); sv.rotation.set(0, -Math.PI / 2, 0); sv.position.set(0, (k % 2 ? -14 : -3) * S, 26); add(R, sv, q, 4, { explode: [0, 0, -14] });
    const sj = servoSeco(`Servo do joelho ${n}`, 'micro servo de 3,7 g dentro da casca do joelho (proposta)', 0.78); sj.rotation.set(-0.98, 0, -Math.PI / 2, 'XYZ'); sj.position.set(-2, -9.2 * S, 6.2 * S); add(R, sj, j, 4, { explode: [0, 0, 20] });
    pernas.push({ giro: `giro_${n}`, sobe: `coxa_${n}`, lado: s, base: 0 });
  }
  marchar(R, pernas, { passo: 16, alto: 14 }); const anda = R.marcha; R.marcha = (a, f, ativo) => { disco.visible = !ativo; B.position.y = ativo ? 0 : DISCO; anda(a, f, ativo); };
  // cabeça
  const cab = junta(R, 'cabeca', B, 0, 55 * S, 4 * S, 'y', -60, 60, 220, 'giro da cabeça'), C0 = [0, 55, 4];
  const c = add(R, pm('cabeca', met, C0), cab, 6, { nome: 'Cabeça (esfera)', ...imp, spec: `Ø${53 * S} mm`, explode: [0, 40, 0] }); sensorToque(R, 'cabeca', [c]);
  for (const [n, nome, m, e] of [['faixa', 'Faixa do topo', met, 56], ['faixa_borda', 'Friso dourado da faixa', mat(0xb98a4a, { metal: 0.85, rugosidade: 0.3 }), 62], ['marcas', 'Marcas douradas', luz(0xf2dc96), 68], ['alca', 'Alça de trás', esc, 60]]) add(R, pm(n, m, C0), cab, 6, { nome, ...imp, explode: [0, e, 6] });
  const sc = servoSeco('Servo da cabeça', 'micro servo de 3,7 g no pescoço (proposta)', 0.78); sc.position.set(-4.3, 55 * S - 14, 8); add(R, sc, B, 5, { explode: [0, 20, 0] });
  // antenas presas no corpo
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 29.3 * S, 0, 0); B.add(a);
    add(R, pm('antena', esc), a, 5, { nome: `Antena ${s < 0 ? 'esquerda' : 'direita'}`, ...imp, explode: [s * 20, 20, 0] }); add(R, pm(s < 0 ? 'luzes3' : 'luzes4', verde), a, 5, { nome: `Luzes verdes da antena ${s < 0 ? 'esquerda (3)' : 'direita (4)'}`, categoria: 'eletronica', spec: 'LEDs verdes de 3 mm', explode: [s * 20, 20, 10] });
    add(R, pm(s < 0 ? 'fio' : 'haste', s < 0 ? mat(0x15161a) : mat(0x57493c, { metal: 0.7, rugosidade: 0.35 })), a, 5, { nome: s < 0 ? 'Cabo espiral da antena esquerda' : 'Haste da antena direita', ...imp, explode: [s * 14, 10, 0] });
  }
  // olhos: contorno medido na imagem, dobrado sobre a esfera
  const ro = new Rosto('aranha_metal', 640, 480); R.rostos.push(ro); const tx = new THREE.CanvasTexture(ro.canvas); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const gx = new THREE.PlaneGeometry(40, 30, 40, 30), p = gx.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 78, z = Math.sqrt(Math.max(1, 26.62 ** 2 - x * x - (y - 80.5) ** 2)); p.setXYZ(i, x * S, (y - 55) * S, z * S); } gx.computeVertexNormals();
  const tl = new THREE.Mesh(gx, new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); tl.userData.textura = tx; tl.renderOrder = 3; R.telas.push({ grupo: tl, malha: tl, textura: tx });
  add(R, tl, cab, 6, { nome: 'Olhos de luz', categoria: 'tela', spec: 'dois contornos de LED azul atrás de acrílico; matriz fina para as expressões (proposta)', explode: [0, 40, 24] });
  add(R, pos(rot(placa(52, 30, 'Placa principal ESP32-S3', CORES.pcb_preto, [[0, 0, 18, 25, 2.4, 0xb8bec6], [18, 0, 8, 7]], 'ESP32-S3-WROOM-1 N16R8 (proposta)'), 0, 0, 0), 0, 20 * S, 4), cab, 7, { explode: [0, 40, -20] });
  add(R, pos(placa(62, 26, 'PCA9685 (16 canais de servo)', CORES.pcb_azul, [[0, 0, 7, 9]], '8 servos de giro + 8 dos joelhos; I2C 0x40'), 0, 12 * S, 4), cab, 7, { explode: [0, 34, -20] });
  add(R, pos(rot(altoFalante(28, 5, 'Alto-falante', '8 Ω 1 W com MAX98357A'), Math.PI / 2, 0, 0), 0, 30 * S, -20 * S), cab, 7, { explode: [0, 40, -40] });
  for (const y of [-1, 1]) add(R, pos(rot(cilindro(9, 9, 50, mat(0x2f7fd0, { rugosidade: 0.4 }), 28), 0, 0, Math.PI / 2), 0, (52 + y * 4.7) * S, -23.5 * S), B, 7, { nome: 'Bateria 18500', categoria: 'bateria', spec: 'Li-ion 3,7 V; 2 em série = 7,4 V 1600 mAh, com conversor de 5 V e 8 A (proposta)', explode: [0, 0, -60] });
  R.capacidades = [['andar', 'Anda com as 8 pernas', 'ROBOFICINA'], ['olhar', 'Vira a cabeça e segue você', 'ROBOFICINA'], ['dancar', 'Dança com as luzes', 'ROBOFICINA'], ['carinho', 'Carinho na cabeça', 'ROBOFICINA'], ['dormir', 'Dormir', 'ROBOFICINA']];
  R.passos = [['Corpo', 'Imprima o corpo em duas metades e prenda os 8 servos em estrela, 4 em cima e 4 embaixo.'], ['Pernas', 'Um servo dentro de cada joelho; a coxa e a canela são ocas para passar o fio.'], ['Cabeça', 'Placa e PCA9685 dentro da esfera; o fio desce pelo pescoço.'], ['Luzes', 'Farol, antenas e olhos ligados a transistores.'], ['Bateria', 'Duas 18500 na caixa das costas.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\' + id; R.poseFoto = {}; for (const i of [0, 4]) AZ.forEach((_, k) => { R.poseFoto[`coxa_${i + k + 1}`] = pose[k]; R.poseFoto[`joelho_${i + k + 1}`] = pose[k] * 0.9; });
  return R;
}

// ================================================================ 3. Hexápode preto impresso em 3D, 18 servos
const bat18650 = (nome, spec, cor = 0x2f7fd0) => { const b = rot(cilindro(9.2, 9.2, 65, mat(cor, { rugosidade: 0.4 }), 28), 0, 0, Math.PI / 2); return grupo(b, pos(rot(cilindro(3, 3, 1.4, mat(CORES.aco, { metal: 0.9 }), 16), 0, 0, Math.PI / 2), 33, 0, 0)); };
export function hexapodePreto() {
  const S = 1.4, id = 'aranha_hexapode', P = n => M(id, n);
  const R = novoRobo(id, {
    nome: 'Hexápode preto', fabricante: 'projeto de fã impresso em 3D (autor não identificado)', tipo: 'comercial',
    medidas: { l: 283, p: 256, a: 86, peso: 680, fonte: 'proporções da foto; a escala vem do micro servo de 12,2 mm que cabe na coxa (estimativa, ±10%)' },
    locomocao: 'pernas', estiloRosto: 'nenhum', voz: 'emo', personalidade: 'marrento',
    resumo: 'Seis pernas com garras curvas, 3 servos em cada uma, tampa sextavada e antena atrás. Os 18 servos são os motores visíveis na foto.',
  });
  const pr = mat(0x26272b, { rugosidade: 0.55, metal: 0.05 }), pt = mat(0x302f2f, { rugosidade: 0.62 }), aco = mat(0xd5d8dc, { metal: 0.9, rugosidade: 0.25 }), imp = { imprimivel: true, material: 'PLA ou PETG preto' };
  const pm = (n, m, d = [0, 0, 0]) => pecaModelo(P(n), m, null, d.map(v => v * S)), B = R.corpo;
  add(R, pm('base', pr), B, 1, { nome: 'Base com os 6 suportes de servo', ...imp, explode: [0, 0, 0] }); add(R, pm('tampa', pt), B, 7, { nome: 'Tampa sextavada', ...imp, spec: 'o letreiro da foto não dá para ler; foi copiado só como relevo', explode: [0, 60, 0] });
  add(R, pm('antena', pr), B, 7, { nome: 'Antena', categoria: 'eletronica', spec: 'antena de 2,4 GHz com conector (visível na foto)', explode: [0, 74, 0] });
  const pernas = [], nomes = ['frente', 'meio', 'trás'], sv = (nome, spec) => servo(nome, CORES.servo_preto, spec), MG = 'MG90S: 23 × 12,2 × 22,7 mm, 13,4 g, 2,2 kg·cm em 6 V (tipo provável pelo tamanho e pelos fios)';
  for (const s of [-1, 1]) for (const [k, az] of [35, 90, 145].entries()) {
    const n = pernas.length + 1, rotulo = `${nomes[k]} ${s < 0 ? 'esquerda' : 'direita'}`, q = new THREE.Group(); q.rotation.y = s * az * G; B.add(q);
    const PV = [0, 32.2, 41.5], QD = [0, 16.4, 55.5], JO = [0, 50.3, 57.2], mm = (a, b) => a.map((v, i) => (v - b[i]) * S);
    const g = junta(R, `giro_${n}`, q, 0, PV[1] * S, PV[2] * S, 'y', -40, 40, 300, `perna ${rotulo}: gira`), c = junta(R, `coxa_${n}`, g, ...mm(QD, PV), 'x', -45, 45, 300, `perna ${rotulo}: levanta`), j = junta(R, `joelho_${n}`, c, ...mm(JO, QD), 'x', -50, 60, 300, `perna ${rotulo}: joelho`); R.juntas[`coxa_${n}`].sinal = -1;
    const s1 = sv(`Servo do giro ${n}`, MG); for (const i of [5, 4]) s1.remove(s1.children[i]); s1.rotation.y = -Math.PI / 2; s1.position.set(0, 32.2 * S - 19.4, PV[2] * S - 5.5); add(R, s1, q, 3, { explode: [0, 0, -20] });
    add(R, pm('giro', pr, PV), g, 4, { nome: 'Suporte do giro', ...imp, explode: [0, 10, 10] }); add(R, pm('par_giro', aco, PV), g, 4, { nome: 'Parafusos do giro', categoria: 'parafuso', spec: 'M2 × 6', qtd: 3, explode: [0, 24, 10] }); add(R, pm('par_quadril', aco, PV), g, 4, { nome: 'Parafusos do quadril', categoria: 'parafuso', spec: 'M2 × 6', qtd: 4, explode: [18, 0, 10] });
    add(R, pm('coxa', pr, QD), c, 5, { nome: 'Coxa (leva 2 servos)', ...imp, explode: [0, 6, 24] });
    const s2 = sv(`Servo do quadril ${n}`, MG), s3 = sv(`Servo do joelho ${n}`, MG); for (const x of [s2, s3]) for (const i of [5, 4]) x.remove(x.children[i]);
    s2.rotation.z = -Math.PI / 2; s2.position.set(-3, 5.5, 0.3 * S); add(R, s2, c, 5, { explode: [-24, 0, 24] }); s3.rotation.z = Math.PI / 2; s3.position.set(3, (50.3 - 16.4) * S - 5.5, 0.3 * S); add(R, s3, c, 5, { explode: [24, 0, 24] });
    const f = fioCurvo([[-4, 53, -3], [-9, 57.5, 0], [-10.5, 57, 6], [-10, 50, 10.4], [-9, 41, 9.4], [-8, 33, 6.4]], 0xd8722a, 0.75), f2 = fioCurvo([[-4, 53, -3.6], [-8, 56.4, -1], [-9.4, 55.8, 5], [-9, 48.6, 9.4], [-8, 40, 8.6]], 0x7a3d20, 0.7); add(R, grupo(f, f2), c, 5, { nome: `Fio do servo do joelho ${n}`, categoria: 'cabo', spec: '3 vias: marrom, vermelho e laranja', explode: [0, 14, 30] });
    add(R, pm('tibia', pr, JO), j, 6, { nome: 'Garra curva (canela)', ...imp, explode: [0, 8, 44] }); add(R, pm('disco_j', pt, JO), j, 6, { nome: 'Discos do joelho', ...imp, qtd: 2, explode: [0, 14, 36] }); add(R, pm('par_joelho', aco, JO), j, 6, { nome: 'Parafusos do joelho', categoria: 'parafuso', spec: 'M2 × 6', qtd: 4, explode: [20, 8, 44] });
    pernas.push({ giro: `giro_${n}`, sobe: `coxa_${n}`, lado: s, base: 0 });
  }
  for (const [s, a] of [[-1, 0], [1, 0]]) add(R, fioCurvo([[s * 24, 14, 34], [s * 26, 12, 46], [s * 32, 5, 50], [s * 44, 9, 52], [s * 52, 14, 58]], 0xc4622a, 0.8), B, 3, { nome: 'Fios dos servos', categoria: 'cabo', spec: 'aparecem soltos embaixo na foto', explode: [0, -10, 0] });
  marchar(R, pernas, { passo: 18, alto: 20 });
  for (const z of [-10, 10]) add(R, pos(bat18650(), 0, 17, z), B, 2, { nome: 'Bateria 18650', categoria: 'bateria', spec: 'Li-ion 3,7 V de alta descarga; 2 em série = 7,4 V (provável)', explode: [0, 20, 0] });
  add(R, pos(placa(62, 26, 'PCA9685 nº 1 (16 canais)', CORES.pcb_azul, [[0, 0, 7, 9]], 'I2C 0x40 (provável)'), 0, 31, -15), B, 2, { explode: [0, 34, 0] }); add(R, pos(placa(62, 26, 'PCA9685 nº 2 (16 canais)', CORES.pcb_azul, [[0, 0, 7, 9]], 'I2C 0x41: 18 servos passam de 16 canais (provável)'), 0, 31, 15), B, 2, { explode: [0, 34, 0] });
  add(R, pos(placa(51, 28, 'ESP32 com antena externa', CORES.pcb_preto, [[-12, 0, 18, 25, 2.4, 0xb8bec6], [16, 0, 8, 7]], 'ESP32-WROOM-32U: a versão com conector combina com a antena da foto (provável)'), 0, 41, -8), B, 2, { explode: [0, 46, 0] });
  add(R, pos(placa(43, 21, 'Conversor de 6 V e 10 A', CORES.pcb_verde, [[-8, 0, 12, 12, 7, 0x2b2b2b], [10, 0, 8, 8, 6, 0xb0b4b8]], 'alimenta os servos; pico de 18 servos passa de 10 A se todos travarem (provável)'), 0, 41, 18), B, 2, { explode: [0, 46, 0] });
  R.capacidades = [['andar', 'Anda em tripé: 3 pernas apoiam, 3 andam', 'ROBOFICINA'], ['dancar', 'Dança com as garras', 'ROBOFICINA'], ['dormir', 'Abaixa e dorme', 'ROBOFICINA']];
  R.passos = [['Base', 'Parafuse os 6 servos de giro nos suportes, com o eixo para cima.'], ['Coxas', 'Cada coxa leva 2 servos: um embaixo (quadril) e um em cima (joelho).'], ['Garras', 'Encaixe a garra no servo do joelho com os dois discos.'], ['Eletrônica', 'Baterias no fundo, as duas PCA9685 no meio, ESP32 em cima.'], ['Ajuste', 'Ponha os 18 servos em 90° antes de apertar os parafusos.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\' + id; R.poseFoto = { giro_1: -2, giro_3: -5, giro_4: 2, giro_6: 3, joelho_3: -10, joelho_6: 2 };
  return R;
}

// ================================================================ 4. mePed v2 de madeira (projeto aberto: 8 micro servos, pernas em paralelogramo, Arduino)
export function mePedMadeira() {
  const id = 'aranha_meped', P = n => M(id, n), Q0 = 58.2, RB = 20.56, YB = 45.6, YA = 62.7, DR = 56.49 * Math.cos(0.82), DY = 56.49 * Math.sin(0.82);
  const R = novoRobo(id, {
    nome: 'mePed v2 de madeira', fabricante: 'SpierceTech (projeto aberto)', tipo: 'open-source',
    medidas: { l: 214, p: 214, a: 113, peso: 420, fonte: 'medido na foto com a escala do sensor HC-SR04 (45 mm de largura); peças confirmadas no projeto aberto mePed v2' },
    locomocao: 'pernas', estiloRosto: 'nenhum', voz: 'walle', personalidade: 'timido',
    resumo: 'Quadrúpede de chapa de madeira cortada a laser. Cada perna tem 1 servo que gira e 1 que levanta; o paralelogramo mantém a canela sempre em pé.',
  });
  const mad = mat(0xe3bd85, { rugosidade: 0.75 }), mad2 = mat(0xd3a669, { rugosidade: 0.75 }), quei = mat(0x3a2113, { rugosidade: 0.9 }), aco = mat(0xc9ccd0, { metal: 0.9, rugosidade: 0.3 }), imp = { imprimivel: true, material: 'MDF ou compensado de 3 mm (tem DXF para laser e STL para imprimir)' };
  const pm = (n, m, d = [0, 0, 0]) => { const g = new THREE.Group(); g.add(pecaModelo(P(n), m, null, d), pecaModelo(P(n + '_borda'), quei, null, d)); return g; }, B = R.corpo;
  const paraf = (L, eixo = 'y', r = 1.5, cab = 2.8) => grupo(...L.map(([x, y, z, c]) => { const p = grupo(pos(cilindro(r, r, c, aco, 14), 0, -c / 2, 0), pos(cilindro(cab, cab, 1.6, aco, 20), 0, 0.8, 0), pos(caixa(cab * 1.5, 0.5, 0.6, 0x55585c), 0, 1.45, 0)); if (eixo === 'z') p.rotation.x = Math.PI / 2; if (eixo === 'x') p.rotation.z = -Math.PI / 2; p.position.set(x, y, z); return p; }));
  add(R, pm('corpo_baixo', mad), B, 1, { nome: 'Chapa de baixo do corpo', ...imp, explode: [0, -30, 0] }); add(R, pm('corpo_cima', mad), B, 1, { nome: 'Chapa de cima do corpo', ...imp, explode: [0, 16, 0] });
  for (const s of [-1, 1]) { const g = new THREE.Group(); if (s < 0) g.rotation.y = Math.PI; B.add(g); add(R, pm('parede', mad2), g, 1, { nome: s > 0 ? 'Parede da frente' : 'Parede de trás', ...imp, explode: [0, -8, 24] }); add(R, paraf([[0, 45.2, 46, 12], [0, 53.4, 46, 12]], 'z'), g, 1, { nome: 'Parafusos da parede', categoria: 'parafuso', spec: 'M3 × 12', qtd: 2, explode: [0, -8, 40] }); }
  const AZ = [[-1, 1, -30], [1, 1, 45], [1, -1, 152], [-1, -1, -138]], nomes = ['frente esquerda', 'frente direita', 'trás direita', 'trás esquerda'], pernas = [], branco = 0xeeebe2, MG = 'SG90 ou MG90S: 23 × 12,2 × 22,7 mm (publicado: o projeto usa 8)';
  R.poseFoto = {};
  AZ.forEach(([sx, sz, foto], i) => {
    const n = i + 1, q = new THREE.Group(), base = Math.atan2(sx, sz) / G; q.position.set(sx * Q0, 0, sz * Q0); q.rotation.y = base * G; B.add(q); R.poseFoto[`giro_${n}`] = foto - base;
    const s1 = servo(`Servo do giro ${n}`, branco, MG); for (const k of [5, 4]) s1.remove(s1.children[k]); s1.rotation.y = Math.PI / 2 * -1; s1.position.set(0, 76 - 18.4, -5.5); add(R, s1, q, 2, { explode: [0, 40, 0] });
    const g = junta(R, `giro_${n}`, q, 0, 0, 0, 'y', -45, 45, 300, `perna ${nomes[i]}: gira`);
    add(R, pm('modulo_cima', mad), g, 3, { nome: 'Chapa de cima da perna', ...imp, explode: [0, 44, 0] }); add(R, pm('modulo_baixo', mad), g, 3, { nome: 'Chapa de baixo da perna', ...imp, explode: [0, -44, 0] });
    add(R, pos(caixa(6, 1.5, 22, 0xf3f3f0, 0.7), 0, 76.8, -5), g, 3, { nome: 'Braço do servo do giro', categoria: 'plastico', spec: 'vem com o servo', explode: [0, 56, 0] });
    add(R, pm('lateral', mad2), g, 3, { nome: 'Lateral que segura o servo', ...imp, explode: [-14, 0, 14] }); add(R, pm('lateral_2', mad2), g, 3, { nome: 'Lateral de dentro', ...imp, explode: [8, 0, 14] });
    add(R, paraf([[5.5, 76, 28.5, 48], [-13.5, 76, 28.5, 48], [0, 76, -22, 46]]), g, 3, { nome: 'Parafusos da perna', categoria: 'parafuso', spec: 'M3 × 16 com porcas', qtd: 3, explode: [0, 64, 0] });
    const s2 = servo(`Servo que levanta ${n}`, branco, MG); for (const k of [5, 4]) s2.remove(s2.children[k]); const mq = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)); s2.quaternion.setFromRotationMatrix(mq); s2.position.set(-15.4, YB, RB - 5.5); add(R, s2, g, 2, { explode: [-40, 0, 14] });
    add(R, grupo(...[0xd8722a, 0xc23a20, 0x7a3d20].map((k, m) => fioCurvo([[-26, YB - 2 + m, 6], [-32 - m, 38, 4], [-34 - m, 18, -2], [-28, 14 + m, -12], [-20, 30, -20 + m], [-12, 60, -22 + m]], k, 0.75))), g, 6, { nome: `Fio do servo que levanta ${n}`, categoria: 'cabo', spec: 'fica pendurado, como na foto', explode: [-40, 0, 0] });
    const c = junta(R, `coxa_${n}`, g, 0, YB, RB, 'x', -40, 30, 300, `perna ${nomes[i]}: levanta`); R.juntas[`coxa_${n}`].sinal = -1;
    add(R, pm('biela_baixo', mad), c, 4, { nome: 'Braço de baixo (preso no servo)', ...imp, explode: [16, -6, 20] });
    const b2 = new THREE.Group(); b2.position.set(0, YA, RB); g.add(b2); b2.updateMatrix = function () { this.rotation.x = c.rotation.x; THREE.Object3D.prototype.updateMatrix.call(this); };      // paralelogramo: o braço de cima repete o ângulo do de baixo
    add(R, pm('biela_cima', mad), b2, 4, { nome: 'Braço de cima (livre)', ...imp, explode: [16, 8, 20] }); add(R, paraf([[6, 0, 0, 16]], 'x'), b2, 4, { nome: 'Pino do braço de cima', categoria: 'parafuso', spec: 'M3 × 16 com porca travante', explode: [30, 8, 20] });
    const pe = new THREE.Group(); pe.position.set(0, DY, DR); c.add(pe); pe.updateMatrix = function () { this.rotation.x = -c.rotation.x; THREE.Object3D.prototype.updateMatrix.call(this); };
    const O = [0, YB + DY, RB + DR]; add(R, pm('canela', mad, O), pe, 5, { nome: 'Canela', ...imp, explode: [0, 0, 40] }); add(R, paraf([[6, 0, 0, 12], [6, 17.1, 0, 12]], 'x'), pe, 5, { nome: 'Pinos da canela', categoria: 'parafuso', spec: 'M3 × 12 com porca travante', qtd: 2, explode: [26, 0, 40] });
    // o pivô de cima fica 17,1 mm acima do de baixo nas duas pontas
    pernas.push({ giro: `giro_${n}`, sobe: `coxa_${n}`, lado: sx, base: 0 });
    const cor = [0xd8722a, 0xc23a20, 0x7a3d20]; add(R, grupo(...cor.map((k, m) => fioCurvo([[sx * (Q0 - 8), 58 + m, sz * (Q0 - 14)], [sx * 46, 72 + m * 2, sz * 38], [sx * (33 + m), 92, sz * 26], [sx * (24 - m), 112 + m, sz * 18 - 8], [sx * (18 - m * 2), 103, sz * 12 - 8]], k, 0.75))), B, 6, { nome: `Fios da perna ${nomes[i]}`, categoria: 'cabo', spec: '3 vias por servo', explode: [0, 40, 0] });
  });
  marchar(R, pernas, { passo: 20, alto: 20 });
  // eletrônica à vista
  const uno = grupo(placa(53.4, 68.6, 'x', 0x1c5fa8, [[-10, -29, 12, 16, 10.5, 0xc4c8cc], [17, -30, 9, 13.5, 10.5, 0x17181a], [8, 8, 9, 34, 3.6]]), pos(caixa(2.6, 8.5, 38, 0x141416), -24.4, 5, 8), pos(caixa(2.6, 8.5, 46, 0x141416), 24.4, 5, 4)); add(R, pos(uno, 0, 80, -2), B, 6, { nome: 'Arduino UNO', categoria: 'eletronica', spec: 'ATmega328P, 5 V (publicado para o mePed)', explode: [0, 60, 0] });
  const sh = grupo(placa(53.4, 60, 'x', 0x2f8f58, [[0, 12, 38, 20, 5, 0xe9e6da], [-14, -16, 10, 20, 7, 0x141416], [12, -18, 16, 10, 8, 0x2f7fd0]])); for (let k = 0; k < 8; k++) for (let m = 0; m < 3; m++) { const x = caixa(0.7, 8, 0.7, mat(CORES.ouro, { metal: 0.8 })); x.position.set(-20 + k * 2.54, 5, -8 + m * 2.54); sh.add(x); }
  add(R, pos(sh, 0, 93.5, -2), B, 6, { nome: 'Placa de cima (fiação dos 8 servos)', categoria: 'eletronica', spec: 'só parte dela aparece na foto; o desenho é aproximado', explode: [0, 84, 0] });
  add(R, pm('suporte_sensor', mad), B, 6, { nome: 'Suporte do sensor', ...imp, spec: 'escondido na foto (estimado)', explode: [0, 20, 40] });
  const hc = grupo(rot(placa(45, 20, 'x', 0x2456b8, []), Math.PI / 2, 0, 0)); for (const s of [-1, 1]) { hc.add(pos(rot(cilindro(8, 8, 12, mat(0xb9bdc2, { metal: 0.85, rugosidade: 0.35 }), 36), Math.PI / 2, 0, 0), s * 13, 0, 6.8), pos(rot(cilindro(6.6, 6.6, 0.6, mat(0x141518, { rugosidade: 0.8 }), 32), Math.PI / 2, 0, 0), s * 13, 0, 12.7), pos(rot(cilindro(2, 2, 0.8, mat(0x3a3d42), 20), Math.PI / 2, 0, 0), s * 13, 0, 13)); } hc.add(pos(caixa(10, 4, 3, 0xc9ccd0, 1), 0, 5.5, 2.2));
  add(R, pos(rot(hc, 0, 0, -0.03), 0, 101, 49.6), B, 6, { nome: 'Sensor de distância HC-SR04', categoria: 'sensor', spec: 'ultrassom, 2 a 400 cm, 45 × 20 mm', explode: [0, 30, 60] });
  add(R, pos(grupo(...[-1, 0, 1, 2].map(k => pos(pilhaAA(), 0, 0, (k - 0.5) * 15))), 0, 48.5, 0), B, 2, { nome: '4 pilhas AA recarregáveis', categoria: 'bateria', spec: '4 × 1,2 V = 4,8 V, entre as duas chapas (provável; não aparece na foto)', explode: [0, -14, 0] });
  R.capacidades = [['andar', 'Anda com 4 pernas', 'mePed v2'], ['desviar', 'Desvia de obstáculos com ultrassom', 'mePed v2'], ['dancar', 'Dança', 'mePed v2'], ['dormir', 'Abaixa e dorme', 'ROBOFICINA']];
  R.passos = [['Corte', 'Corte as chapas no laser com os DXF, ou imprima os STL.'], ['Corpo', 'Monte as duas chapas com as paredes e os 4 servos do giro.'], ['Pernas', 'Prenda o servo que levanta na lateral e monte o paralelogramo com porcas travantes, sem apertar demais.'], ['Eletrônica', 'Arduino, placa dos servos e sensor na frente.'], ['Ajuste', 'Ponha os 8 servos em 90° e só então prenda os braços.']];
  R.fontes = ['https://hackaday.io/project/12116-meped', 'https://github.com/tdorssers/mePed']; R.stlFicha = 'SAIDA\\STL_impressao\\' + id; return R;
}
