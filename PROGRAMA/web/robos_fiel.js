// robos_fiel.js — réplicas refeitas sobre as fotos oficiais e conferidas com o motor AFERIDOR do MOTRIZ (28/12/2026).
// As formas saem de modelagem/fiel. O que nenhuma foto mostra (por dentro) é marcado como provável.
import * as THREE from 'three';
import { Rosto } from '/nucleo/rosto.js';
import { CORES, mat, caixa, cilindro, grupo, pos, rot, placa, servo, motorN20, bateriaLipo, altoFalante, camera, pecaModelo, engrenagem, fioCurvo, pelagem, ima, peca, servoEM3 } from '/nucleo/pecas.js';
import { novoRobo, junta, add, sensorToque } from './robos.js';

const M = (id, n) => `/modelos/${id}/${n}.visor.json`;
const tubo = (r, l, m) => rot(cilindro(r, r, l, m, 32), 0, 0, Math.PI / 2);          // cilindro deitado, de lado a lado
const casca = (material = 'PETG ou resina') => ({ imprimivel: true, material });
// tela plana ou inclinada com o rosto animado
function telaRosto(R, estilo, w, h, raio, dados, pai, x, y, z, inc = 0, px = 512) {
  const ro = new Rosto(estilo, px, Math.round(px * h / w)); ro.mascaraRaio = raio; R.rostos.push(ro);
  const tex = new THREE.CanvasTexture(ro.canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
  tl.position.set(x, y, z); tl.rotation.x = inc; tl.userData.textura = tex; R.telas.push({ grupo: tl, malha: tl, textura: tex }); add(R, tl, pai, 5, dados); return ro;
}

// letra impressa numa superfície cilíndrica (raio r) ou plana (r = 0)
function letreiro(texto, larg, alt, cor, r = 0, fonte = '600 {}px "Trebuchet MS", sans-serif') {
  const c = document.createElement('canvas'); c.height = 128; c.width = Math.round(128 * larg / alt); const g = c.getContext('2d'); g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = fonte.replace('{}', 96); g.fillText(texto, c.width / 2, 62, c.width * 0.98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const a = r ? larg / r : 0;
  return new THREE.Mesh(r ? new THREE.CylinderGeometry(r, r, alt, 24, 1, true, -a / 2, a) : new THREE.PlaneGeometry(larg, alt), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
}
// dois olhos redondos de tela com íris, pupila e brilho: seguem o olhar, piscam e mudam com a emoção como os outros rostos
class OlhosDeTela extends Rosto {
  constructor(cores, lado = 256) { super('emo', lado * 2, lado); this.cores = cores; }
  desenhar() {
    const c = this.ctx, S = this.canvas.height, a = this.atual, K = this.cores; c.save(); c.fillStyle = K.fundo || '#f4f7ff'; c.fillRect(0, 0, S * 2, S); if (this.desligado) { c.fillStyle = '#20242c'; c.fillRect(0, 0, S * 2, S); c.restore(); return; }
    const pisc = this.piscando > 0 ? Math.abs(this.piscando - 0.08) / 0.08 : 1, ab = Math.max(0, Math.min(1.15, (a.abertura ?? 1) * pisc)), feliz = (a.arco || 0) > 0.6;
    for (const k of [0, 1]) {
      c.save(); c.beginPath(); c.rect(k * S, 0, S, S); c.clip(); c.translate(k * S + S / 2, S / 2); const x = ((a.olharX || 0) * 0.13 + (k ? -1 : 1) * (K.vesgo ?? 0.07)) * S, y = (a.olharY || 0) * 0.12 * S + S * 0.02, r = S * (K.iris ?? 0.37) * (a.escala || 1);
      const g = c.createRadialGradient(x, y + r * 0.35, r * 0.2, x, y, r); g.addColorStop(0, K.claro); g.addColorStop(0.62, K.cor); g.addColorStop(1, K.escuro); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 0.96, r, 0, 0, 7); c.fill();
      if (K.raios) { c.strokeStyle = K.escuro; c.globalAlpha = 0.45; c.lineWidth = S * 0.006; for (let i = 0; i < 44; i++) { const t = i / 44 * Math.PI * 2; c.beginPath(); c.moveTo(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55); c.lineTo(x + Math.cos(t) * r * 0.9, y + Math.sin(t) * r * 0.9); c.stroke(); } c.globalAlpha = 1; }
      c.fillStyle = '#080a12'; c.beginPath(); c.ellipse(x, y - r * 0.04, r * (K.pupila ?? 0.62), r * (K.pupila ?? 0.62) * 1.08, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + r * 0.42, y - r * 0.5, r * 0.22, r * 0.2, -0.5, 0, 7); c.fill(); c.beginPath(); c.arc(x + r * 0.62, y - r * 0.12, r * 0.09, 0, 7); c.fill();
      if (K.cilio) { c.strokeStyle = K.cilio; c.lineCap = 'round'; for (const [r2, a0, a1, w] of [[0.455, 3.45, 5.98, 0.045], [0.465, 0.75, 2.4, 0.02]]) { c.lineWidth = S * w; c.beginPath(); c.arc(0, 0, S * r2, a0, a1); c.stroke(); } }
      // pálpebra: desce ao piscar e fica em arco quando está feliz
      c.fillStyle = K.palpebra || '#20243a'; const h = S * (1 - Math.min(1, ab)) * (feliz ? 0.35 : 1.05); c.beginPath(); c.moveTo(-S, -S); c.lineTo(S, -S); c.lineTo(S, -S * 0.47 + h); c.quadraticCurveTo(0, -S * (K.arco ?? 0.6) + h, -S, -S * 0.47 + h); c.fill();
      if (feliz) { c.beginPath(); c.ellipse(0, S * 0.62, S * 0.62, S * (0.55 - 0.25 * ab), 0, 0, 7); c.fill(); } if ((a.incl || 0) > 0.2) { c.beginPath(); c.moveTo(-S, -S); c.lineTo(S, -S); c.lineTo(S, k ? -S * 0.5 : -S * 0.05); c.lineTo(-S, k ? -S * 0.05 : -S * 0.5); c.fill(); }
      c.restore();
    }
    c.restore();
  }
}
// olhos = [direito de quem olha para o robô... x positivo]: posição, normal da superfície e raio
function olhosDeTela(R, pai, cores, p, n, r, dados, curva = 0) {
  const ro = new OlhosDeTela(cores); R.rostos.push(ro); const tex = new THREE.CanvasTexture(ro.canvas); tex.colorSpace = THREE.SRGBColorSpace;
  for (const lado of [-1, 1]) {
    const g = new THREE.CircleGeometry(r, 48), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + (lado > 0 ? 0.5 : 0)); if (curva) { const q = new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); q.rotateX(Math.PI / 2); q.scale(1, 1, curva); const a = q.attributes.position, b = q.attributes.uv; for (let i = 0; i < a.count; i++) b.setXY(i, (a.getX(i) / r + 1) / 4 + (lado > 0 ? 0.5 : 0), (a.getY(i) / r + 1) / 2); g.copy(q); }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(lado * p[0], p[1], p[2]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(lado * n[0], n[1], n[2]).normalize()); m.userData.textura = tex;
    R.telas.push({ grupo: m, malha: m, textura: tex }); add(R, m, pai, 5, { categoria: 'tela', explode: [lado * 8, 0, 40], ...dados, nome: `${dados.nome} ${lado < 0 ? 'E' : 'D'}` });
  }
  return ro;
}

// ================================================================ Loona (KEYi Tech)
export function loona() {
  // forma: fotos oficiais de frente, lado, costas e três quartos; mecânica: imagem oficial em raio X (dois motores no eixo dos ombros,
  // motor dentro de cada roda, um motor por orelha). A cabeça e o tronco são uma casca só: ela "olha para cima" inclinando o corpo no eixo.
  const R = novoRobo('loona', {
    nome: 'Loona', fabricante: 'KEYi Tech', tipo: 'comercial',
    medidas: { l: 172, p: 210, a: 172, peso: 1100, fonte: 'ficha KEYi Tech (21 × 17,2 × 17,2 cm, 1,1 kg); forma medida nas fotos oficiais de frente, lado e costas' },
    locomocao: 'rodas', estiloRosto: 'loona', voz: 'loona', personalidade: 'brincalhao',
    resumo: 'Pet de chão com 4 rodas: rosto preto oval inclinado, orelhas de ponta branca que giram e duas pernas em arco que levantam as rodas da frente como patas.',
  });
  const P = n => M('loona', n), D = [0, 58.1, -23.1], cinza = mat(0x9da0a5, { rugosidade: 0.42 }), branco = mat(0xf1f2f4, { rugosidade: 0.34 }), borr = mat(0x94979c, { rugosidade: 0.62 }), claro = mat(0xb4b7bb, { rugosidade: 0.4 }), preto = mat(0x050607, { rugosidade: 0.07, metal: 0.25 });
  const pm = (n, m, d) => pecaModelo(P(n), m, null, d), rel = (x, y, z) => [x - D[0], y - D[1], z - D[2]];
  const inc = junta(R, 'corpo_inclina', R.corpo, ...D, 'x', -22, 30, 110, 'corpo e cabeça inclinam no eixo dos ombros');
  const corpo = add(R, pm('corpo', branco, D), inc, 4, { nome: 'Corpo e cabeça (casca branca)', ...casca('PETG ou resina oca 2 mm, em duas metades na emenda'), spec: '79 × 131 × 89 mm', explode: [0, 40, -40] });
  sensorToque(R, 'cabeca', [corpo]);
  add(R, pm('aro_rosto', cinza, D), inc, 5, { nome: 'Aro cinza do rosto', ...casca(), explode: [0, 40, 25] });
  add(R, pm('vidro_rosto', preto, D), inc, 5, { nome: 'Vidro preto oval do rosto', categoria: 'casca', material: 'acrílico preto', explode: [0, 40, 45] });
  const I = 9.62 * Math.PI / 180, ro = telaRosto(R, 'loona', 62, 52, 60, { nome: 'Tela LCD do rosto', categoria: 'tela', spec: 'LCD 2,4" 320×240 atrás do vidro', explode: [0, 40, 60] }, inc, ...rel(0, 129, 43.2), -I); ro.mascaraElipse = true;
  add(R, pos(camera('Câmera RGB 720p', 'HD 720p; na foto fica atrás do vidro, no alto (posição provável)', 6), ...rel(0, 163, 31.5)), inc, 5, { explode: [0, 60, 40] }).rotation.x = Math.PI / 2 - I;
  add(R, pos(placa(35, 44, 'Placa principal', CORES.pcb_verde, [[0, 0, 14, 14], [-16, 11, 8, 8], [15, -11, 10, 6]], 'quad-core Cortex-A53 1,5 GHz + BPU 5 TOPS (ficha KEYi)'), ...rel(0, 132, 18)), inc, 2, { explode: [0, 55, -10] }).rotation.x = Math.PI / 2 - I;
  add(R, pos(placa(30, 36, 'Placa das costas: motores, carga e USB-C', CORES.pcb_azul, [[0, 6, 8, 8], [-9, -10, 6, 6], [10, -12, 5, 5]], 'fica em pé atrás do pescoço, como no raio X'), ...rel(0, 88, -10)), inc, 2, { explode: [0, 10, -60] }).rotation.x = Math.PI / 2;
  add(R, pos(altoFalante(20, 6, 'Alto-falante', '8 Ω 1 W, atrás do sorriso de saídas de ar'), ...rel(0, 128, -20)), inc, 2, { explode: [0, 45, -40] }).rotation.x = -Math.PI / 2;
  add(R, pos(bateriaLipo(44, 16, 30, 'Bateria de lítio', '1.350 mAh a 2.500 mAh conforme a fonte; posição provável'), ...rel(0, 52, 8)), inc, 2, { explode: [0, -30, 30] });
  add(R, pos(placa(14, 14, 'IMU: acelerômetro e giroscópio', CORES.pcb_azul, [[0, 0, 4, 4]], 'MPU-6050 ou similar'), ...rel(0, 72, 6)), inc, 2, { explode: [0, 5, 20] });
  const aco = mat(0xc4c8cd, { metal: 0.9, rugosidade: 0.25 });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', o0 = [lado * 41, 137.2, 12.95];
    const o = junta(R, `orelha_${L}`, inc, ...rel(...o0), 'x', -100, 70, 300, `orelha ${L} (gira no disco)`), po = (n, m) => pm(n + '_' + L, m, o0);
    add(R, po('orelha', cinza), o, 6, { nome: `Orelha ${L}`, ...casca(), explode: [lado * 30, 20, 0], spec: '13 × 42 × 50 mm' });
    add(R, po('orelha_ponta', mat(0xffffff, { rugosidade: 0.35, emissivo: 0xffffff, brilho: 0.25 })), o, 6, { nome: `Ponta branca da orelha ${L}`, ...casca('resina branca translúcida'), explode: [lado * 30, 35, -15] });
    add(R, po('orelha_anel', branco), o, 6, { nome: `Anel branco da orelha ${L}`, ...casca(), explode: [lado * 42, 20, 0] });
    add(R, po('orelha_eixo', mat(0x8f9296, { rugosidade: 0.5 })), o, 6, { nome: `Eixo da orelha ${L}`, ...casca(), explode: [lado * 18, 20, 0] });
    add(R, pos(rot(motorN20(100), 0, lado * Math.PI / 2, 0), ...rel(lado * 24, 137.2, 13)), inc, 2, null).scale.setScalar(0.75);
    // perna em arco: gira inteira no eixo dos ombros
    const q = junta(R, `pata_${L}d`, R.corpo, ...D, 'x', -45, 12, 150, `perna ${L} (levanta a roda da frente)`), pp = (n, m) => pm(n + '_' + L, m, D);
    add(R, pp('perna', cinza), q, 3, { nome: `Perna em arco ${L}`, ...casca(), spec: '45 × 73 × 171 mm', explode: [lado * 40, 0, 0] });
    add(R, pp('painel', branco), q, 3, { nome: `Painel branco da perna ${L}`, ...casca(), explode: [lado * 62, 0, 0] });
    add(R, pp('sensor_lado', mat(0x111215, { rugosidade: 0.08, metal: 0.2 })), q, 3, { nome: `Janela do sensor lateral ${L}`, categoria: 'sensor', spec: 'infravermelho atrás de lente preta', explode: [lado * 75, 0, 0] });
    add(R, pos(tubo(12.5, 27, aco), ...rel(lado * 20, 58.1, -23.1)), inc, 2, { nome: `Motor do ombro ${L} (alumínio, de lado a lado)`, categoria: 'motor', spec: 'motor com redução e encoder no eixo dos ombros, como no raio X oficial', explode: [lado * 15, -20, -20] });
    add(R, pp('eixo_ombro', aco), q, 2, { nome: `Eixo de aço do ombro ${L}`, categoria: 'mecanica', material: 'aço Ø8 mm', spec: 'preso na perna; gira no furo do corpo', explode: [lado * 22, -20, -20] });
    // suporte das rodas: a da frente é vazada e gira em volta de um anel preso na perna; a de trás é um tambor com motor dentro
    add(R, pp('anel_frente', mat(0x8f9296, { rugosidade: 0.5 })), q, 3, { nome: `Anel fixo da roda da frente ${L}`, categoria: 'mecanica', imprimivel: true, material: 'POM ou PETG', spec: 'preso na cunha da perna; a roda gira em volta dele com 0,35 mm de folga', explode: [lado * 14, -25, 0] });
    add(R, pp('eixo_tras', aco), q, 2, { nome: `Eixo de aço da roda de trás ${L}`, categoria: 'mecanica', material: 'aço Ø5 mm', spec: 'fixo na perna; a roda gira nele', explode: [lado * 8, -25, -30] });
    add(R, pp('estator', mat(0x6b7078, { metal: 0.6, rugosidade: 0.45 })), q, 2, { nome: `Estator do motor de trás ${L}`, categoria: 'motor', spec: 'motor sem escovas, 12 dentes, Ø41 mm, fixo no eixo (raio X oficial)', explode: [lado * 28, -25, -30] });
    add(R, pp('bobinas', mat(0xb87333, { metal: 0.7, rugosidade: 0.4 })), q, 2, { nome: `Bobinas de cobre ${L}`, categoria: 'motor', spec: 'fio esmaltado em volta de cada dente', explode: [lado * 28, -25, -30] });
    add(R, pp('tampa_tras', cinza), q, 3, { nome: `Tampa da roda de trás ${L}`, ...casca(), spec: 'presa na perna; esconde o motor', explode: [lado * 34, -25, -30] });
    for (const [n, c, R0, nm, miolo] of [['frente', [59.5, 39.55, 62.65], 39.6, 'da frente', 'aro'], ['tras', [51.5, 29.8, -76.3], 29.8, 'de trás', 'rotor']]) {
      const e = [lado * c[0], c[1], c[2]], g = new THREE.Group(); g.position.set(...rel(...e)); q.add(g); R.rodas.push(g);
      add(R, pm(`pneu_${n}_${L}`, borr, e), g, 3, { nome: `Pneu ${nm} ${L}`, ...casca('TPU 85A'), spec: `Ø${(2 * R0).toFixed(0)} mm`, explode: [lado * 18, -25, 0] });
      add(R, pm(`${miolo}_${n}_${L}`, claro, e), g, 3, { nome: `${miolo === 'aro' ? 'Aro vazado' : 'Tambor com ímãs'} da roda ${nm} ${L}`, categoria: 'mecanica', imprimivel: true, material: 'PETG', explode: [lado * 8, -25, 0] });
    }
  }
  R.capacidades = [
    ['andar', 'Corre pela casa sozinha nas 4 rodas', 'v05 3:37'], ['bola', 'Persegue brinquedos (bola)', 'v05 3:37'], ['gesto', 'Reconhece gestos com a câmera', 'v05 3:42'],
    ['cachorro', 'Reações de cachorrinho/gatinho carente', 'v05 3:47'], ['conversa', 'Conversa por voz', 'v05 3:52'], ['vigiar', 'Monitor de segurança: câmera controlada pelo celular', 'v05 3:56'],
    ['seguir_olhos', 'Segue você com os olhos e inclina a cabeça', 'v10 3:04'], ['chegou', 'Fica empolgada quando você volta', 'v10 3:04'], ['orelhas', 'Gira as orelhas', 'quadros v05'], ['carregar_loona', 'Senta na base para carregar', 'v05 q_0097'],
  ];
  R.passos = [
    ['Imprimir', 'Corpo em duas metades na linha da emenda, aro do rosto, pernas, painéis e orelhas em PETG ou resina; pontas das orelhas em resina translúcida; pneus em TPU.'],
    ['Eixo dos ombros', 'Prenda os dois motores com redução no eixo que atravessa o corpo; a engrenagem de cada lado gira a perna inteira.'],
    ['Pernas e rodas', 'Um motor chato dentro de cada roda DE TRÁS, com os fios por dentro do arco da perna. A roda da frente não tem motor: é vazada e gira solta em volta do anel preso na perna. Depois feche com o painel branco e a janela do sensor.'],
    ['Corpo', 'Bateria embaixo na frente, placa de motores em pé atrás do pescoço com botão e USB-C, alto-falante atrás das saídas de ar.'],
    ['Cabeça', 'Placa principal, tela 2,4" atrás do vidro oval e câmera no alto; aro cinza por cima.'], ['Orelhas', 'Um motorzinho por orelha; encaixe o disco no eixo.'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\loona';
  return R;
}

// ================================================================ KATA (SwitchBot)
export function kata() {
  // forma: fotos oficiais de 3000 px (frente, lado, costas). Por dentro: provável, a SwitchBot não publica.
  const R = novoRobo('kata', {
    nome: 'SwitchBot KATA Friends', fabricante: 'SwitchBot', tipo: 'comercial',
    medidas: { l: 229, p: 152, a: 222, peso: 900, fonte: 'altura estimada em 222 mm pelos quadros do v10; proporções medidas nas fotos oficiais de frente, lado e costas' },
    locomocao: 'rodas', estiloRosto: 'xodo', voz: 'eilik', personalidade: 'timido',
    resumo: 'Bichinho de pelo sobre rodas: corpo de pera, orelhas arredondadas, máscara cinza com dois olhos de tela, câmera no nariz e dois braços que acenam. Muda com o tempo: no começo é curioso e tímido, depois aprende a rotina.',
  });
  const P = n => M('kata', n), pv = [0, 30, 0], cz = mat(0x8d8580, { rugosidade: 0.75 }), prt = mat(0x141312, { rugosidade: 0.08, metal: 0.2 }), br = 0xfbf9f5, L4 = 4.6;
  const pl = (n, cor, d, L = L4, o = {}) => pelagem(P(n), cor, { desloc: d, comprimento: L, densidade: 1.7, camadas: 26, pente: [0, -1.1, 0.05], ...o });
  add(R, pecaModelo(P('base'), cz), R.corpo, 1, { nome: 'Chassi cinza: caixas das rodas e cauda', ...casca('PLA ou PETG cinza'), spec: '122 × 42 × 151 mm', explode: [0, -25, 0] });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', e = [lado * 44, 21, 35.7], g = new THREE.Group(); g.position.set(...e); R.corpo.add(g); R.rodas.push(g);
    add(R, pecaModelo(P('roda_' + L), mat(0x4b4744, { rugosidade: 0.85 }), null, e), g, 1, { nome: `Roda ${L}`, ...casca('TPU 85A'), spec: 'Ø42 × 15 mm, com gomos', explode: [lado * 25, -30, 10] });
    add(R, pos(rot(motorN20(100), 0, lado * Math.PI / 2, 0), lado * 24, 21, 35.7), R.corpo, 1, null);
  }
  add(R, pecaModelo(P('rodinha'), mat(0x4b4744, { rugosidade: 0.7 })), R.corpo, 1, { nome: 'Rodinha boba de trás', categoria: 'mecanica', spec: 'Ø16 mm', explode: [0, -35, -10] });
  add(R, pecaModelo(P('contato'), prt), R.corpo, 1, { nome: 'Janela de carga na cauda', categoria: 'eletronica', spec: 'contatos da base de carga (provável)', explode: [0, 0, -30] });
  const giro = new THREE.Group(), c = giro, dp = d => [d[0] - pv[0], d[1] - pv[1], d[2] - pv[2]];
  R.corpo.add(giro); giro.position.set(...pv); const corpo = add(R, pl('corpo', br, pv, L4, { furos: [[0, 66.8, 14.5, 14.5], [0, 37.9, 13.4, 13.4], [-25.8, 171.6, 12, 12], [25.8, 171.6, 12, 12], [0, 166.4, 6, 6]] }), c, 3, { nome: 'Corpo de pelo (pera com orelhas)', ...casca('casca PLA oca + pelúcia branca'), spec: '151 × 202 × 154 mm', explode: [0, 40, -20] });
  const ms = add(R, pl('mascara', 0xb7aaa0, pv, 3.4, { pente: [0, -0.9, 0.05], furos: [[-25.8, 171.6, 12, 12], [25.8, 171.6, 12, 12], [0, 166.4, 6, 6]] }), c, 4, { nome: 'Máscara cinza do rosto (pelo curto)', categoria: 'casca', material: 'pelúcia cinza de pelo curto', explode: [0, 45, 25] }); sensorToque(R, 'cabeca', [corpo, ms]);
  for (const i of [1, 2]) {
    add(R, pecaModelo(P('aro_' + i), mat(0xb3aba5, { rugosidade: 0.6 }), null, pv), c, 5, { nome: `Aro do ${i === 1 ? 'botão de cima' : 'botão de baixo'}`, ...casca(), explode: [0, 10, 40] });
    add(R, pecaModelo(P('lente_' + i), prt, null, pv), c, 5, { nome: i === 1 ? 'Lente de cima (sensor de distância)' : 'Lente de baixo (sensor de obstáculo)', categoria: 'sensor', spec: 'função provável: ToF atrás da lente preta', explode: [0, 10, 50] });
  }
  add(R, pecaModelo(P('nariz'), prt, null, pv), c, 5, { nome: 'Nariz com a câmera', categoria: 'sensor', spec: 'lente no meio do nariz; câmera OV2640 (proposta)', explode: [0, 45, 55] });
  const n = [0.2919, 0.1769, 0.9399], q = dp([25.8, 171.6, 51.18]);
  for (const lado of [-1, 1]) add(R, pecaModelo(P('olho_aro_' + (lado < 0 ? 'e' : 'd')), mat(0xcfc6be, { rugosidade: 0.55 }), null, pv), c, 5, { nome: `Aro do olho ${lado < 0 ? 'E' : 'D'}`, ...casca(), explode: [lado * 6, 45, 35] });
  olhosDeTela(R, c, { cor: '#2f9fea', claro: '#8fe9ff', escuro: '#1c3f96', fundo: '#eef4ff', palpebra: '#1d1f33', iris: 0.4, pupila: 0.6, vesgo: 0.06 }, q.map((v, i) => v - n[i] * 0.35), n, 9.4, { nome: 'Olho de tela', spec: 'tela redonda 0,71" (proposta)' });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', o = [lado * 50, 122, 3], b = junta(R, 'braco_' + L, c, ...dp(o), 'z', lado > 0 ? -35 : -75, lado > 0 ? 75 : 35, 150, `braço ${L} (acena)`);
    const bc = add(R, pl('braco_' + L, br, o), b, 4, { nome: `Braço de pelo ${L}`, ...casca('miolo PLA + pelúcia branca'), explode: [lado * 40, 0, 0] }); sensorToque(R, 'braco_' + L, [bc]);
    add(R, pos(servo(`Servo do braço ${L}`, CORES.servo_azul, 'SG90 (provável: um por braço)'), ...dp([lado * 36, 122, 0])), c, 2, null).scale.setScalar(0.85);
  }
  add(R, pos(placa(58, 44, 'Placa principal', CORES.pcb_verde, [[0, 0, 12, 12], [-16, 10, 7, 7]], 'proposta: ESP32-S3 com câmera e IMU'), ...dp([0, 150, -14])), c, 2, { explode: [0, 40, -50] }).rotation.x = Math.PI / 2;
  add(R, pos(placa(30, 24, 'Ponte H dos motores das rodas', CORES.pcb_azul, [[0, 0, 6, 6]], 'DRV8833'), 0, 24, -10), R.corpo, 2, { explode: [0, 10, -30] });
  add(R, pos(bateriaLipo(60, 20, 40, 'Bateria de lítio', '3,7 V ~3.000 mAh (proposta)'), ...dp([0, 60, -20])), c, 2, { explode: [0, -10, -60] });
  add(R, pos(rot(altoFalante(28, 7, 'Alto-falante', '4 Ω 3 W (proposta)'), Math.PI / 2, 0, 0), ...dp([0, 100, 30])), c, 2, { explode: [0, 10, 50] });
  R.capacidades = [['evoluir', 'Muda com o passar das semanas (tímido → próximo)', 'v10 5:50'], ['rotina', 'Aprende sua rotina', 'v10 6:00'], ['carinho', 'Carinho na cabeça', 'v10 q_0184'], ['andar', 'Anda pela casa sobre rodas', 'v10 q_0182'], ['chegou', 'Fica animado quando você chega', 'fotos oficiais (braço levantado)']];
  R.passos = [['Chassi', 'Imprima o chassi cinza, coloque um motor N20 em cada caixa de roda, as rodas de TPU e a rodinha boba embaixo da cauda.'], ['Eletrônica', 'Ponte H no chassi, bateria no fundo do corpo, placa principal em pé atrás do rosto e alto-falante no peito.'], ['Casca', 'Corpo de pera em duas metades, forrado de pelúcia branca com o pelo penteado para baixo.'], ['Rosto', 'Máscara de pelúcia cinza curta, dois aros com telas redondas e a câmera no nariz.'], ['Braços e botões', 'Um servo por braço no ombro; aros e lentes pretas na barriga.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\kata'; return R;
}

// ================================================================ POPHIE
export function pophie() {
  // forma: foto oficial de frente (1200 px) e a de cima, com os olhos fechados. Costas e interior são estimados.
  const R = novoRobo('pophie', {
    nome: 'Pophie', fabricante: 'Pophie', tipo: 'comercial',
    medidas: { l: 145, p: 130, a: 155, peso: 865, fonte: 'site oficial: 130 × 145 × 155 mm, 865 g; proporções medidas na foto de frente' },
    locomocao: 'fixo', estiloRosto: 'xodo', voz: 'xodo', personalidade: 'brincalhao',
    resumo: '"Forma de vida de IA": capuz de pelo branco com orelhas de gato, rosto liso com dois olhos de tela estilo anime, câmera no nariz, barriga rosa com uma meia-lua que acende e base redonda.',
  });
  const P = n => M('pophie', n), pv = [0, 15, 0], dp = d => [d[0] - pv[0], d[1] - pv[1], d[2] - pv[2]], liso = (c, r = 0.42) => mat(c, { rugosidade: r });
  const bs = add(R, pecaModelo(P('base'), liso(0xe3dbd0, 0.55)), R.corpo, 1, { nome: 'Base redonda', ...casca('PLA bege'), spec: 'Ø76 × 15 mm', explode: [0, -30, 0] });
  add(R, pos(letreiro('pophie', 20, 7, '#a89d90', 38.1, '700 {}px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'), 0, 7, 0), R.corpo, 1, { nome: 'Nome na base', categoria: 'acabamento', explode: [0, -30, 0] });
  const giro = junta(R, 'cabeca_giro', R.corpo, ...pv, 'y', -60, 60, 90, 'giro do corpo sobre a base'), bal = (function(){const g=new THREE.Group(); giro.add(g); g.position.set(0, 0, 0); return g;})(), c = junta(R, 'cabeca_inclina', bal, 0, 0, 0, 'x', -12, 14, 60, 'inclinação do corpo');
  const pl = (n, cor, d, o) => pelagem(P(n), cor, { desloc: d, comprimento: 3.3, densidade: 2.2, camadas: 26, pente: [0, -0.9, 0.1], ...o });
  const cap = add(R, pl('capuz', 0xfdfbf8, pv, { furos: [[0, 90, 42, 29.8], ...[-1, 1].flatMap(k => [[k * 43.5, 130.5, 42, -4.6], [k * 40.5, 136.5, 43, -5.6], [k * 34, 138.4, 43, -4.6]])] }), c, 3, { nome: 'Capuz de pelo com orelhas', ...casca('casca PLA oca + pelúcia branca'), spec: '122 × 100 × 122 mm', explode: [0, 45, -10] });
  sensorToque(R, 'cabeca', [cap]);
  add(R, pl('barriga', 0xffb6c6, pv, { comprimento: 3.1, furos: [[0, 32, 21.5, 14]] }), c, 3, { nome: 'Barriga de pelo rosa', ...casca('casca PLA oca + pelúcia rosa'), explode: [0, -15, 0] });
  add(R, pecaModelo(P('lua'), mat(0xffffff, { emissivo: 0xf4f2ff, brilho: 0.55, rugosidade: 0.35 }), null, pv), c, 4, { nome: 'Meia-lua que acende', categoria: 'luz', spec: 'difusor branco com LED RGB atrás (provável)', explode: [0, -15, 45] });
  add(R, pecaModelo(P('rosto'), liso(0xebe6df), null, pv), c, 4, { nome: 'Placa lisa do rosto', ...casca('PLA ou resina, creme'), spec: '85 × 61 mm', explode: [0, 10, 40] });
  add(R, pecaModelo(P('nariz'), mat(0x101012, { rugosidade: 0.08 }), null, pv), c, 5, { nome: 'Nariz com a câmera', categoria: 'sensor', spec: 'câmera atrás do nariz preto', explode: [0, 10, 65] });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd'; add(R, pecaModelo(P('aro_' + L), liso(0xf3efe9), null, pv), c, 5, { nome: `Aro do olho ${L}`, ...casca(), explode: [lado * 6, 10, 50] });
    add(R, pecaModelo(P('orelha_' + L), mat(0xe98fa2, { rugosidade: 0.95 }), null, pv), c, 4, { nome: `Feltro rosa da orelha ${L}`, categoria: 'casca', material: 'feltro rosa', explode: [lado * 6, 60, 15] });
    const o = [lado * 54, 82, 6], b = junta(R, 'braco_' + L, c, ...dp(o), 'z', lado > 0 ? -10 : -40, lado > 0 ? 40 : 10, 120, `bracinho ${L} (macio, solto)`), bc = add(R, pl('braco_' + L, 0xfdfbf8, o, { comprimento: 3 }), b, 4, { nome: `Bracinho de pelo ${L}`, ...casca('enchimento macio + pelúcia'), explode: [lado * 30, 0, 0] }); sensorToque(R, 'braco_' + L, [bc]);
  }
  const n = [0.30, 0.02, 0.95];
  olhosDeTela(R, c, { cor: '#a51fc4', claro: '#e37af2', escuro: '#4a0d63', fundo: '#f3f6ff', palpebra: '#c9c7cc', iris: 0.38, pupila: 0.55, cilio: '#2a2550', vesgo: 0.035, raios: true, arco: 0.5 }, dp([20.2, 91.5, 50.6]), n, 12.7, { nome: 'Olho de tela', spec: 'tela redonda 1,09" sob lente curva (proposta: GC9A01)' }, 0.34);
  add(R, pos(servo('Servo do giro (provável)', CORES.servo_azul, 'gira o corpo sobre a base'), 0, 12, 0), R.corpo, 1, { explode: [0, -12, 0] }).scale.setScalar(0.8);
  add(R, pos(rot(servo('Servo da inclinação (provável)', CORES.servo_azul, 'inclina o corpo'), 0, 0, Math.PI / 2), ...dp([10, 42, -6])), c, 2, { explode: [30, 0, -20] }).scale.setScalar(0.85);
  add(R, pos(placa(56, 40, 'Placa principal com as 2 telas', CORES.pcb_verde, [[0, 0, 12, 12], [-16, 8, 7, 7]], 'proposta: ESP32-S3 com câmera, microfone e IMU'), ...dp([0, 92, 12])), c, 2, { explode: [0, 20, -60] }).rotation.x = Math.PI / 2;
  add(R, pos(bateriaLipo(50, 18, 34, 'Bateria de lítio', '3,7 V ~3.000 mAh (proposta)'), ...dp([0, 62, -22])), c, 2, { explode: [0, 0, -60] });
  add(R, pos(rot(altoFalante(28, 7, 'Alto-falante', '4 Ω 3 W (proposta)'), Math.PI / 2, 0, 0), ...dp([0, 58, 34])), c, 2, { explode: [0, -5, 40] });
  R.capacidades = [['carinho', 'Responde ao toque', 'v10 7:15'], ['conversa', 'Conversa no tempo certo', 'v10 7:20'], ['evoluir', 'Vai ficando "mais ela mesma" com o tempo', 'v10 7:25'], ['balancar', 'Inclina e gira o corpo sobre a base', 'fotos oficiais (provável)']];
  R.passos = [['Base', 'Base redonda com o servo de giro no meio e a entrada USB-C atrás.'], ['Corpo', 'Casca oca em duas metades; servo de inclinação, bateria e alto-falante embaixo.'], ['Rosto', 'Placa lisa com dois aros, duas telas redondas e a câmera no nariz.'], ['Pelúcia', 'Capuz branco com orelhas, barriga rosa com o difusor da meia-lua e os dois bracinhos costurados.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\pophie'; return R;
}

// ================================================================ AIBI Pocket (Living.AI)
export function aibi() {
  // forma: fotos da Living.AI (frente com as peças do kit, 3/4 na base e no colar). A base é uma gota, com a ponta para trás.
  const R = novoRobo('aibi', {
    nome: 'AIBI Pocket', fabricante: 'Living.AI', tipo: 'comercial',
    medidas: { l: 37, p: 27, a: 57, peso: 46, fonte: 'cabeça de 37 mm (≈ caixa de fósforos), 46 g; o resto medido na foto de frente em relação à cabeça' },
    locomocao: 'bolso', estiloRosto: 'aibi', voz: 'aibi', personalidade: 'carinhoso',
    resumo: 'Bichinho de bolso: cabeça-tela que gira e inclina, câmera na borda de cima do vidro, alça no topo, corpinho fino com dois bracinhos que são ganchos para prender no bolso, ímã nas costas e base de carga em gota.',
  });
  const P = n => M('aibi', n), pl = (c, r = 0.36) => mat(c, { rugosidade: r }), Y0 = 10.8;
  add(R, pecaModelo(P('dock'), pl(0xe9eaef)), R.corpo, 1, { nome: 'Base de carga em gota', ...casca('PLA oca 1,6 mm'), explode: [0, -22, 0], spec: '44 × 51 × 11 mm; cabo na ponta de trás' });
  const faixa = add(R, pecaModelo(P('dock_anel'), mat(0xa9aeb8, { emissivo: 0x9cc8ee, brilho: 0.25 })), R.corpo, 1, { nome: 'Anel de luz da base (aberto atrás)', categoria: 'eletronica', spec: 'LED com difusor', explode: [0, -14, 0] }); R.luzes.push(faixa);
  add(R, pos(cilindro(7, 7, 0.8, CORES.cobre || 0xb87333, 40), 0, 10.36, 0), R.corpo, 1, { nome: 'Contatos e ímã da base', categoria: 'eletronica', spec: 'contatos de mola e ímã (vistos na foto por cima)', explode: [0, -18, 0] });
  add(R, pecaModelo(P('dock_usb'), mat(0x8f949b, { metal: 0.8, rugosidade: 0.3 })), R.corpo, 1, { nome: 'Porta USB-C da base (atrás)', categoria: 'eletronica', explode: [0, -18, -14] });
  const cp = add(R, pecaModelo(P('corpo'), pl(0xe6e7ed)), R.corpo, 1, { nome: 'Corpo', ...casca('PLA oca 1,4 mm, em duas metades na emenda do lado'), explode: [0, 0, -20], spec: '26,7 × 24 × 16,3 mm' }); sensorToque(R, 'barriga', [cp]);
  add(R, pecaModelo(P('pe'), pl(0xd3d5dc)), R.corpo, 1, { nome: 'Tampa cinza de baixo', ...casca(), explode: [0, -8, -20] });
  for (const L of ['e', 'd']) add(R, pecaModelo(P('aba_' + L), pl(0xd9dbe1)), R.corpo, 3, { nome: `Bracinho-gancho ${L.toUpperCase()}`, ...casca('PETG ou nylon (precisa de mola)'), spec: 'preso no ombro, solto embaixo: vão de 1,5 mm entre ele e o corpo, com um dentinho, para prender no bolso ou na roupa', explode: [(L === 'e' ? -1 : 1) * 10, 0, 12] });
  add(R, pecaModelo(P('janela'), mat(0x141518, { rugosidade: 0.12 })), R.corpo, 3, { nome: 'Janela preta da barriga', categoria: 'eletronica', spec: 'função não divulgada na foto; aqui, sensor de luz', explode: [0, -5, 15] });
  add(R, pecaModelo(P('contatos'), mat(0x4d4f54, { rugosidade: 0.35, metal: 0.4 })), R.corpo, 3, { nome: 'Contatos das costas', categoria: 'eletronica', spec: 'dois retângulos escuros e dois furinhos, vistos na foto oficial de costas', explode: [0, 0, -14] });
  add(R, pos(letreiro('AIBI', 7.6, 2.5, 'rgba(150,156,166,0.55)', 0, '800 {}px "Eurostile", "Trebuchet MS", sans-serif'), 0, Y0 + 14, 8.56), R.corpo, 3, { nome: 'Nome em relevo', categoria: 'acabamento', explode: [0, 0, 14] });
  add(R, pos(ima(8, 1.2), 0, Y0 + 16.5, -5.0), R.corpo, 2, { nome: 'Ímã das costas', explode: [0, 0, -18] }).rotation.x = Math.PI / 2;
  add(R, pos(rot(bateriaLipo(17, 2.8, 12, 'Bateria LiPo', '3,7 V ~200 mAh (não divulgada; 2–4 h)'), Math.PI / 2, 0, 0), 0, Y0 + 14, 5.0), R.corpo, 2, { explode: [0, -10, 20] });
  const microMotor = (nome, comp, spec) => grupo(cilindro(3, 3, comp, mat(0xb9bdc3, { metal: 0.9, rugosidade: 0.3 }), 32), pos(cilindro(0.5, 0.5, 3, mat(0xdadde1, { metal: 0.9, rugosidade: 0.25 }), 16), 0, comp / 2 + 1.5, 0));
  add(R, pos(microMotor('', 13), 0, Y0 + 12.4, 0), R.corpo, 2, { nome: 'Motor do giro (provável)', categoria: 'motor', spec: 'micro motor com redução Ø6 × 13 mm; o eixo entra no pescoço', explode: [0, -10, -10] });
  const p1 = [0, 34, 0], p2 = [0, Y0 + 31.5, 0], ds = (a, b) => a.map((v, i) => v - b[i]);
  const giro = junta(R, 'pescoco_giro', R.corpo, ...p1, 'y', -90, 90, 200, 'giro da cabeça (pan)');
  add(R, pecaModelo(P('pescoco'), pl(0xc5c8cd, 0.45), null, p1), giro, 4, { nome: 'Pescoço giratório', ...casca('POM ou PLA cinza'), spec: 'Ø5,7 mm; gira no furo do corpo, com uma aba por dentro que não o deixa sair', explode: [0, 8, 0] });
  const c = junta(R, 'cabeca_inclina', giro, ...ds(p2, p1), 'x', -18, 18, 160, 'inclinação da cabeça (tilt)'), dp = d => ds(d, p2), aco = mat(0xc9cdd2, { metal: 0.9, rugosidade: 0.25 });
  const cab = [add(R, pecaModelo(P('cabeca'), pl(0xe6e7ed), null, p2), c, 4, { nome: 'Cabeça', ...casca('PLA oca 1,4 mm, em duas metades na emenda'), explode: [0, 25, 0], spec: '37 × 20 × 26 mm; mais alta na frente que atrás' }), add(R, pecaModelo(P('alca'), pl(0xcdd1d9), null, p2), c, 4, { nome: 'Alça do topo (área de carinho)', ...casca(), spec: '16 × 9 × 2 mm', explode: [0, 36, 0] })]; sensorToque(R, 'cabeca', cab);
  add(R, pecaModelo(P('vidro'), mat(0x15171a, { rugosidade: 0.09, metal: 0.25 }), null, p2), c, 5, { nome: 'Vidro preto da frente', categoria: 'casca', material: 'acrílico preto', explode: [0, 25, 20] });
  add(R, pecaModelo(P('camera'), mat(0x050505, { rugosidade: 0.08 }), null, p2), c, 5, { nome: 'Câmera (borda de cima do vidro)', categoria: 'sensor', spec: 'gira junto com a cabeça', explode: [0, 25, 30] });
  telaRosto(R, 'aibi', 27.5, 12.2, 60, { nome: 'Tela do rosto', categoria: 'tela', spec: 'tela colorida (proposta: ST7789 240×135)', explode: [0, 25, 26] }, c, ...dp([0, 45.9, 18.12]), 0, 448);
  add(R, pos(placa(24, 13, 'Placa principal', CORES.pcb_verde, [[0, 0, 6, 6]], 'não divulgada; proposta: ESP32-S3 mini com câmera e microfones'), ...dp([0, 47, 11.6])), c, 2, { explode: [0, 25, 12] }).rotation.x = Math.PI / 2;
  // inclinação: motor deitado na cabeça, com uma engrenagem que anda em volta de outra, presa no pescoço
  add(R, pos(rot(microMotor('', 9), 0, 0, Math.PI / 2), ...dp([9.7, p2[1], 4.65])), c, 2, { nome: 'Motor da inclinação (provável)', categoria: 'motor', spec: 'micro motor com redução Ø6 × 9 mm', explode: [20, 25, 0] });
  add(R, pos(rot(engrenagem(0.3, 10, 1.4, CORES.latao, 0.5), 0, 0, Math.PI / 2), ...dp([3.85, p2[1], 4.65])), c, 2, { nome: 'Engrenagem do motor (10 dentes)', categoria: 'mecanica', spec: 'módulo 0,3 (provável)', explode: [12, 25, 0] });
  add(R, pos(rot(engrenagem(0.3, 21, 1.4, CORES.latao, 0.8), 0, 0, Math.PI / 2), 3.6, p2[1] - p1[1], 0), giro, 2, { nome: 'Engrenagem presa no pescoço (21 dentes)', categoria: 'mecanica', spec: 'módulo 0,3 (provável)', explode: [12, 14, 0] });
  R.ignorar = [['Engrenagem do motor (10 dentes)', 'Engrenagem presa no pescoço (21 dentes)']];
  R.capacidades = [
    ['acordar', 'Acorda com carinho na cabeça', 'v04 1:10'],
    ['carinho', 'Muitas reações ao toque na cabeça', 'v04 1:15'],
    ['toque_duplo', 'Toque duplo: fica irritado e solta raios/bolas de fogo', 'v04 1:20'],
    ['sacudir', 'Sacudido com força: vomita arco-íris', 'v04 1:25'],
    ['virar', 'De cabeça para baixo: reclama', 'v04 1:30'],
    ['hora', 'Diz a hora', 'v04 2:10'], ['tempo', 'Diz o tempo', 'v04 2:05'], ['timer', 'Timer', 'v04 2:15'], ['foto', 'Tira foto', 'v04 2:20'],
    ['cantar', 'Canta e dança (gira)', 'v04 2:40; v03 7:38'],
    ['passeio', 'Passeio no bolso: olha tudo ao redor, conta passos', 'v04 3:00'],
    ['moedas', 'Passos viram moedas e moedas compram comida (donut 2, estrela 1)', 'v04 4:00; 10:40'],
    ['fantasia', 'Fantasias: roupão de mago e orelhas de coelho (animação de coelho)', 'v04 5:30'],
    ['luminaria', 'Acende e apaga a luminária-estrela', 'v04 6:20'],
    ['tarot', 'Lê cartas de tarô', 'v04 4:50'],
    ['briga_emo', 'Briga com o EMO, faz as pazes e dançam juntos', 'v04 7:00'],
    ['lembrete', 'Despertador e lembrete de remédio', 'v05 2:26'],
  ];
  R.passos = [
    ['Imprimir', 'Base, corpo, bracinhos, pescoço, cabeça e alça (bico 0,2 mm, camada 0,08 mm: peças pequenas). Vidro em acrílico.'],
    ['Corpo', 'Bateria, ímã nas costas e motor do giro dentro do corpo; bracinhos colados só no ombro, soltos embaixo.'],
    ['Cabeça', 'Motor de inclinação, placa principal, câmera na borda de cima e a tela atrás do vidro.'],
    ['Juntar', 'Encaixe a cabeça no pescoço giratório.'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\aibi'; return R;
}

// ================================================================ LOOI (TangibleFuture)
export function looi() {
  // forma: fotos oficiais da versão preta (3/4 de 3840 px, 3/4 de frente e frente). O rosto é o celular da pessoa.
  const R = novoRobo('looi', {
    nome: 'LOOI', fabricante: 'TangibleFuture', tipo: 'comercial',
    medidas: { l: 98, p: 110, a: 110, peso: 385, fonte: 'ficha (110 × 98 × 110 mm, 385 g, bateria 6.000 mAh); forma medida nas fotos oficiais' },
    locomocao: 'rodas', estiloRosto: 'looi', voz: 'looi', personalidade: 'timido',
    resumo: 'Base baixa com quatro rodas de borracha embutidas nos cantos, visor preto com barra de luz e uma torre de onde sai um braço articulado com o prato magnético (MagSafe, carga de 10 W): o celular encaixa ali e vira rosto, câmera e cérebro.',
  });
  const P = n => M('looi', n), pl = (c, r = 0.42, metal = 0.15) => mat(c, { rugosidade: r, metal }), aco = mat(0xc9cdd2, { metal: 0.9, rugosidade: 0.25 });
  add(R, pecaModelo(P('corpo'), pl(0x2c2e33)), R.corpo, 1, { nome: 'Base', ...casca('PETG grafite oca 1,8 mm'), explode: [0, -8, 0], spec: '98 × 31 × 110 mm; embaixo, dois furos dos sensores de borda' });
  add(R, pecaModelo(P('frente'), mat(0x050608, { rugosidade: 0.06, metal: 0.3 })), R.corpo, 3, { nome: 'Visor preto da frente', categoria: 'casca', material: 'acrílico preto', spec: 'atrás dele: sensor de distância (ToF)', explode: [0, 0, 24] });
  const luz = add(R, pecaModelo(P('barra_luz'), mat(0x1f8fe8, { emissivo: 0x0f7fe8, brilho: 0.9 })), R.corpo, 3, { nome: 'Barra de luz', categoria: 'casca', material: 'difusor translúcido', spec: 'LED RGB atrás, 25 mm', explode: [0, 0, 32] }); R.luzes.push(luz);
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', NL = L.toUpperCase();
    for (const [n, z, onde] of [['', 42.4, 'da frente'], ['t', -42.4, 'de trás']]) {
      const o = [lado * 36.6, 13.4, z], g = new THREE.Group(), s = Math.sign(z); g.position.set(...o); R.corpo.add(g); R.rodas.push(g);
      add(R, pecaModelo(P(`rolo${n}_${L}`), mat(0x1c1d20, { rugosidade: 0.85 }), null, o), g, 2, { nome: `Pneu ${onde} ${NL}`, categoria: 'mecanica', imprimivel: true, material: 'TPU 85A', spec: 'Ø26 × 15 mm, com frisos', explode: [lado * 8, -6, s * 30] });
      add(R, pecaModelo(P(`cubo${n}_${L}`), pl(0x3a3d43), null, o), g, 2, { nome: `Cubo da roda ${onde} ${NL}`, categoria: 'mecanica', imprimivel: true, material: 'PETG', spec: 'gira no eixo de 3 mm', explode: [lado * 14, -6, s * 30] });
    }
    // tração: motor deitado atrás do eixo, com um par de engrenagens de redução; o eixo gira nos furos da base
    const gf = R.rodas[R.rodas.length - 2];
    add(R, pos(rot(cilindro(1.6, 1.6, 22.2, aco, 24), 0, 0, Math.PI / 2), lado * -1.1, 0, 0), gf, 2, { nome: `Eixo da roda da frente ${NL}`, categoria: 'mecanica', material: 'aço Ø3,2 × 22 mm', spec: 'preso no cubo; gira nos furos da base', explode: [lado * -10, -6, 30] });
    add(R, pos(rot(engrenagem(0.6, 12, 1.8, CORES.latao, 1.6), 0, 0, Math.PI / 2), lado * -11.1, 0, 0), gf, 2, { nome: `Engrenagem do eixo ${NL} (12 dentes)`, categoria: 'mecanica', spec: 'módulo 0,6 (provável)', explode: [lado * -18, -6, 30] });
    add(R, pos(rot(engrenagem(0.6, 28, 1.8, CORES.latao, 1.2), 0, 0, Math.PI / 2), lado * 25.5, 13.4, 30.4), R.corpo, 2, { nome: `Engrenagem do motor ${NL} (28 dentes)`, categoria: 'mecanica', spec: 'módulo 0,6 (provável)', explode: [0, -14, 20] });
    { const m = motorN20(120); m.scale.setScalar(0.8); add(R, pos(rot(m, 0, lado * Math.PI / 2, 0), lado * 7, 13.4, 30.4), R.corpo, 2, { nome: `Motor da roda da frente ${NL} (provável)`, spec: 'micro motor com redução, 9,6 × 8 × 19 mm, eixo 2,4 mm', explode: [0, -14, 10] }); }
    R.ignorar = [...(R.ignorar || []), [`Engrenagem do eixo ${NL} (12 dentes)`, `Engrenagem do motor ${NL} (28 dentes)`]];
    add(R, pos(rot(cilindro(1.5, 1.5, 24, aco, 24), 0, 0, Math.PI / 2), lado * 32, 13.4, -42.4), R.corpo, 2, { nome: `Eixo fixo da roda de trás ${NL}`, categoria: 'mecanica', material: 'aço Ø3 × 24 mm', explode: [0, -14, -30] });
    add(R, pecaModelo(P('painel_' + L), mat(0x55585f, { rugosidade: 0.7, metal: 0.1 })), R.corpo, 2, { nome: `Painel fundo da lateral ${NL}`, ...casca('PETG cinza, textura fina'), explode: [lado * 26, 0, 0] });
    add(R, pecaModelo(P('filete_' + L), pl(0x1b1c20, 0.35)), R.corpo, 2, { nome: `Friso da lateral ${NL}`, categoria: 'casca', imprimivel: true, explode: [lado * 34, 0, 0] });
    add(R, pos(cilindro(2.4, 2.4, 4, mat(0x15161a, { rugosidade: 0.15 }), 24), lado * 16, 6, 42), R.corpo, 2, { nome: `Sensor de borda ${NL} (posição provável)`, categoria: 'sensor', spec: 'infravermelho virado para a mesa: percebe a beirada e para', explode: [0, -24, 20] });
    const t = letreiro('01', 7, 5, '#5b5f66', 0, '700 {}px "Eurostile", "Trebuchet MS", sans-serif'); t.rotation.y = lado * Math.PI / 2; t.rotation.z = 0; t.position.set(lado * 30.6, 53, lado * 0 - 26); add(R, t, R.corpo, 3, null);
  }
  add(R, pecaModelo(P('usb'), mat(0x9a9fa6, { metal: 0.8, rugosidade: 0.3 })), R.corpo, 2, { nome: 'Porta USB-C (atrás)', categoria: 'eletronica', spec: 'carga 9 V 2 A', explode: [0, 0, -30] });
  // torre: vista sem o celular nas fotos da loja oficial e de costas no vídeo oficial
  add(R, pecaModelo(P('torre'), pl(0x26282c, 0.34)), R.corpo, 3, { nome: 'Torre do pescoço', ...casca('PETG preta oca 1,8 mm'), spec: '64 × 38 × 54 mm; guarda o motor do braço', explode: [0, 22, 0] });
  add(R, pecaModelo(P('gola'), mat(0x85888e, { rugosidade: 0.38, metal: 0.55 })), R.corpo, 3, { nome: 'Gola cinza da torre', ...casca('PETG prata'), explode: [0, 14, 0] });
  add(R, pecaModelo(P('painel01'), mat(0xb4b7bd, { rugosidade: 0.35, metal: 0.45 })), R.corpo, 3, { nome: 'Painéis “01” dos lados da torre', ...casca('PETG prata'), explode: [0, 14, -14] });
  add(R, pecaModelo(P('pinos_costas'), pl(0x8d9096)), R.corpo, 3, { nome: 'Ressaltos das costas da torre', ...casca(), explode: [0, 14, -30] });
  R.luzes.push(add(R, pecaModelo(P('anel_luz'), mat(0x9dffc4, { emissivo: 0x38e07a, brilho: 0.9 })), R.corpo, 3, { nome: 'Luz ao pé da torre', categoria: 'casca', material: 'difusor translúcido', spec: 'acende em verde nas fotos', explode: [0, 8, 14] }));
  // marcas impressas no tampo
  const chao = (o, x, z, gira) => { o.rotation.set(-Math.PI / 2, 0, gira); o.position.set(x, 33.12, z); return add(R, o, R.corpo, 3, null); };
  chao(letreiro('LOOI', 12, 4, '#c9ccd2', 0, '700 {}px "Trebuchet MS", sans-serif'), 37, 26, Math.PI * 0.5); chao(letreiro('◄', 3, 3, '#e08a2a'), 37, 34, -Math.PI * 0.5);
  chao(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 14), mat(0xb9bcc2)), 37, 12, 0); chao(letreiro('▬', 15, 5, '#7b7e85'), -37, 20, Math.PI / 2); chao(letreiro('· · · · · · · ·', 11, 1.6, '#aab0b8'), 0, 33, 0); chao(letreiro('///', 7, 5, '#8d9097'), 38, -40, 0);
  add(R, pos(bateriaLipo(60, 12, 46, 'Bateria LiPo', '6.000 mAh (também carrega o celular sem fio, 10 W)'), 0, 11, -10), R.corpo, 2, { explode: [0, -30, -10] });
  add(R, pos(placa(48, 34, 'Placa de controle (motores + Bluetooth)', CORES.pcb_verde, [[0, 0, 7, 7]], 'proposta: ESP32-C3 + driver DRV8833'), 0, 22, -14), R.corpo, 2, { explode: [0, 25, 10] });
  { const m = pos(servoEM3('Motor do braço (provável)', 'servo de 28,5 × 12 × 20 mm; o disco dele encaixa no cubo do braço'), 9.8, 50, -10); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0))); add(R, m, R.corpo, 2, { explode: [26, 26, 0] }); }
  // braço articulado: sai pela fenda da torre e segura o prato magnético
  const p1 = [0, 50, -10], p2 = [0, 89.0456, 0.3053], pesc = junta(R, 'pescoco', R.corpo, ...p1, 'x', -8, 22, 90, 'sobe e desce o braço'), inc = -12 * Math.PI / 180;
  add(R, pecaModelo(P('braco'), pl(0x33363b), null, p1), pesc, 4, { nome: 'Braço do pescoço', categoria: 'mecanica', imprimivel: true, material: 'PETG ou POM', spec: 'gira no eixo dentro da torre', explode: [0, 30, 0] });
  const pr = junta(R, 'prato', pesc, 0, p2[1] - p1[1], p2[2] - p1[2], 'x', -14, 7, 90, 'inclina o celular');
  add(R, pecaModelo(P('prato'), pl(0x2b2d31, 0.5), null, p2), pr, 4, { nome: 'Prato magnético (MagSafe)', ...casca('PETG preta, em duas metades'), spec: '81 × 53 mm, com as duas abas dos lados', explode: [0, 34, 10] });
  add(R, pecaModelo(P('marca_prato'), pl(0xe08a2a), null, p2), pr, 4, { nome: 'Marca laranja do prato', categoria: 'acabamento', explode: [0, 34, 16] });
  const face = new THREE.Group(); face.position.set(0, 91 - p2[1], 9.5 - p2[2]); face.rotation.x = inc; pr.add(face);
  add(R, pos(new THREE.Mesh(new THREE.TorusGeometry(17, 1.1, 12, 60), mat(0xb87333, { metal: 0.7, rugosidade: 0.4 })), 0, 0, -2.6), face, 4, { nome: 'Bobina de carga sem fio', categoria: 'eletronica', spec: 'Qi 10 W, dentro do prato', explode: [0, 34, 4] });
  { const t = letreiro('TangibleFuture', 18, 2.2, '#9ba0a8'); t.position.z = 0.06; add(R, t, face, 4, null); }
  const cg = new THREE.Group(); cg.position.set(0, 0, 3.95); face.add(cg);
  const cel = add(R, caixa(147, 71.5, 7.6, mat(0x9b9a96, { rugosidade: 0.28, metal: 0.8 }), 3.4, 6), cg, 6, { nome: 'Celular (o rosto e o cérebro do LOOI)', categoria: 'eletronica', spec: 'iOS 17+ / Android 12+, o seu celular', explode: [0, 40, 40] });
  { const f = new THREE.Shape(), w = 73.5, h = 35.75, r = 12; f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - r); f.quadraticCurveTo(w, h, w - r, h); f.lineTo(-w + r, h); f.quadraticCurveTo(-w, h, -w, h - r); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h);
    const ge = new THREE.ExtrudeGeometry(f, { depth: 6.6, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelOffset: -0.5, bevelSegments: 3, curveSegments: 16 }); ge.translate(0, 0, -3.8); let ml = null; cel.traverse(o => { if (o.isMesh && !ml) ml = o; }); ml.geometry = ge;
    const vd = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelOffset: -1.4, curveSegments: 16 }), mat(0x050506, { rugosidade: 0.06, metal: 0.3 })); vd.position.z = 3.62; add(R, vd, cg, 6, { nome: 'Vidro do celular', categoria: 'tela', explode: [0, 40, 43] }); }
  sensorToque(R, 'cabeca', [cel]);
  telaRosto(R, 'looi', 141, 65, 46, { nome: 'Tela do celular', categoria: 'tela', spec: 'a tela do seu celular', explode: [0, 40, 45] }, cg, 0, 0, 4.5, 0, 640);
  R.capacidades = [
    ['rosto_celular', 'O celular vira o rosto com emoções', 'v05 0:35'],
    ['conversa', 'Conversa (no original, ChatGPT só em inglês; aqui em português)', 'v05 0:45 (melhoria)'],
    ['seguir', 'Segue o movimento e repara quando você chega perto', 'v10 4:26'],
    ['inclinar', 'Inclina a plataforma do celular (acena com a cabeça)', 'quadros v05'],
    ['relogio', 'Relógio de mesa', 'v05 1:01'],
    ['jogos', 'Jogos', 'v05 1:01'],
    ['carregar', 'Base carrega o celular sem fio (10 W)', 'v05 1:01'],
    ['rotina', 'Memória da rotina', 'v05 0:56'],
  ];
  R.passos = [
    ['Imprimir', 'Base e torre em duas metades, painéis, gola, braço e prato (PETG). Pneus em TPU 85A com frisos.'],
    ['Motores', 'Dois motores N20, um para cada roda da frente; as de trás giram livres em eixos de 3 mm presos na base.'],
    ['Bateria', 'Bateria 6.000 mAh no fundo do corpo.'],
    ['Suporte', 'Servo dentro da torre gira o braço; na ponta, um pino segura o prato magnético com a bobina de carga.'],
    ['Celular', 'Encoste o celular no disco (ímã) e abra o aplicativo do rosto.'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\looi'; return R;
}

// ================================================================ Ortomi Umi
export function ortomiUmi() {
  // forma: quadro do vídeo v10 e uma foto na grama (as únicas achadas). Medidas estimadas.
  const R = novoRobo('ortomi_umi', {
    nome: 'Ortomi Umi', fabricante: 'Ortomi', tipo: 'comercial',
    medidas: { l: 80, p: 62, a: 69, peso: 170, fonte: 'estimado pelas duas fotos (o fabricante não publica a medida): caixa de 80 mm de largura' },
    locomocao: 'fixo', estiloRosto: 'umi', voz: 'loona', personalidade: 'marrento',
    resumo: 'Caixinha azul de frente inclinada, quase toda de vidro preto, com duas orelhas redondas atrás: "o robô mais dramático do mundo", de reações exageradas e opinião própria.',
  });
  const P = n => M('ortomi_umi', n), az = (c = 0x3fb2d3) => mat(c, { rugosidade: 0.48 }), b = R.corpo;
  add(R, pecaModelo(P('base'), mat(0x26282b, { rugosidade: 0.9 })), b, 1, { nome: 'Sapata de borracha', categoria: 'mecanica', material: 'TPU', explode: [0, -20, 0] });
  const cp = add(R, pecaModelo(P('corpo'), az()), b, 1, { nome: 'Corpo (caixa azul)', ...casca('PLA azul oca'), spec: '80 × 59 × 62 mm', explode: [0, 0, -20] }); sensorToque(R, 'cabeca', [cp]);
  add(R, pecaModelo(P('tela_vidro'), mat(0x04050b, { rugosidade: 0.05, metal: 0.3 })), b, 5, { nome: 'Vidro preto da frente', categoria: 'casca', material: 'acrílico preto de borda curva', spec: '74 × 45 mm', explode: [0, 0, 24] });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', o = [lado * 37.4, 30, -14.5], g = junta(R, 'orelha_' + L, b, ...o, 'x', -35, 20, 200, `orelha ${L}`);
    add(R, pecaModelo(P('aleta_' + L), az(0x49b9d9), null, o), g, 4, { nome: `Orelha ${L.toUpperCase()}`, ...casca('PLA azul'), spec: '53 × 30 × 7 mm', explode: [lado * 22, 0, 0] });
    add(R, pos(rot(servo(`Servo da orelha ${L.toUpperCase()} (provável)`, CORES.servo_azul, 'SG90 deitado'), 0, 0, lado * -Math.PI / 2), lado * 24, 30, -14.5), b, 2, { explode: [lado * 10, 0, -20] }).scale.setScalar(0.8);
  }
  telaRosto(R, 'umi', 69, 40, 46, { nome: 'Tela do rosto', categoria: 'tela', spec: 'LCD ~3" (proposta)', explode: [0, 0, 28] }, b, 0, 33.6, 27.9, -9.5 * Math.PI / 180, 512);
  add(R, pos(placa(56, 36, 'Placa principal', CORES.pcb_verde, [[0, 0, 9, 9]], 'proposta: ESP32-S3 com microfone e IMU'), 0, 31, 14), b, 2, { explode: [0, 20, -10] }).rotation.x = Math.PI / 2;
  add(R, pos(bateriaLipo(44, 8, 34, 'Bateria LiPo', '3,7 V ~1.200 mAh (proposta)'), 0, 8, -4), b, 2, { explode: [0, -25, 0] });
  add(R, pos(altoFalante(26, 6, 'Alto-falante', '4 Ω 2 W (proposta)'), 0, 48, -10), b, 2, { explode: [0, 30, -10] });
  R.capacidades = [['drama', 'Reação exagerada e dramática', 'v10 3:47'], ['bravo_umi', 'Diz quando não gostou, com drama', 'v10 3:55'], ['carinho', 'Fica radiante com atenção', 'v10 4:00'], ['piada', 'Piada', 'melhoria']];
  R.passos = [['Corpo', 'Imprima o corpo oco em azul com a frente inclinada 9,5°.'], ['Orelhas', 'Um servo por orelha, no encaixe redondo da lateral.'], ['Eletrônica', 'Bateria no fundo, placa em pé atrás da tela e alto-falante em cima.'], ['Frente', 'Tela colada atrás do vidro preto de borda curva.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\ortomi_umi'; return R;
}

// ================================================================ Linkiki
export function linkiki() {
  // forma: quadro do vídeo v10 (o único achado). Medidas estimadas.
  const R = novoRobo('linkiki', {
    nome: 'Linkiki', fabricante: 'Linke.ai', tipo: 'comercial',
    medidas: { l: 104, p: 98, a: 84, peso: 200, fonte: 'estimado pelo quadro do v10 (mais largo que alto)' },
    locomocao: 'fixo', estiloRosto: 'xodo', voz: 'aibi', personalidade: 'carinhoso',
    resumo: 'Bola de pelo verde-água comprido, com duas orelhinhas lisas e dois olhos redondos que acendem em branco; lembra das conversas e continua de onde parou.',
  });
  const P = n => M('linkiki', n), b = R.corpo;
  const fur = [-1, 1].map(l => [l * 16.4, 32.4, 11.6, 11.6]);
  const cp = add(R, pelagem(P('corpo'), 0x74e8cb, { comprimento: 10.5, densidade: 2.1, camadas: 40, pente: [0, -0.75, 0.25], raiz: 0.6, ponta: 1.12, furos: fur }), b, 1, { nome: 'Corpo de pelo comprido', ...casca('casca PLA oca + pelúcia de 10 mm'), explode: [0, 30, -10] }); sensorToque(R, 'cabeca', [cp]);
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', N = L.toUpperCase();
    add(R, pecaModelo(P('olho_aro_' + L), mat(0x2fbf95, { rugosidade: 0.55 })), b, 4, { nome: `Aro do olho ${N}`, ...casca('silicone verde-água'), explode: [lado * 5, 0, 30] });
    R.luzes.push(add(R, pecaModelo(P('olho_' + L), mat(0xffffff, { emissivo: 0xf6f3ff, brilho: 1.1, rugosidade: 0.2 })), b, 5, { nome: `Olho que acende ${N}`, categoria: 'luz', spec: 'difusor de acrílico com LED RGB atrás', explode: [lado * 5, 0, 42] }));
    add(R, pecaModelo(P('orelha_' + L), mat(0x2fcf98, { rugosidade: 0.75 })), b, 4, { nome: `Orelha lisa ${N}`, ...casca('silicone ou TPU'), explode: [lado * 10, 40, 0] });
    add(R, pos(rot(cilindro(8, 8, 1.4, CORES.pcb_verde, 32), Math.PI / 2, 0, 0), lado * 15.4, 32.4, 31), b, 2, { nome: `Plaquinha do LED ${N}`, categoria: 'eletronica', spec: '4 LEDs WS2812', explode: [lado * 5, 0, 20] });
  }
  add(R, pos(placa(44, 32, 'Placa com microfone e memória', CORES.pcb_verde, [[0, 0, 8, 8]], 'proposta: ESP32-S3 + 8 MB PSRAM + microfone'), 0, 42, -4), b, 2, { explode: [0, 20, -30] });
  add(R, pos(bateriaLipo(44, 9, 34, 'Bateria LiPo', '3,7 V ~1.200 mAh (proposta)'), 0, 14, -4), b, 2, { explode: [0, -20, 0] });
  add(R, pos(altoFalante(26, 6, 'Alto-falante', '4 Ω 2 W (proposta)'), 0, 26, -12), b, 2, { explode: [0, 0, -40] });
  R.capacidades = [['lembrar', 'Lembra o que você contou e continua a conversa', 'v10 5:08'], ['conversa', 'Conversa', 'v10 5:15'], ['carinho', 'Carinho', 'v10']];
  R.passos = [['Casca', 'Casca oca em duas metades, coberta de pelúcia verde-água de 10 mm.'], ['Olhos', 'Aros de silicone, difusores de acrílico e uma plaquinha de LED atrás de cada um.'], ['Eletrônica', 'Bateria e alto-falante no fundo, placa em cima.'], ['Orelhas', 'Duas orelhas lisas de TPU coladas por cima do pelo.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\linkiki'; return R;
}

// ================================================================ Casio Moflin
export function moflin() {
  // medidas da Casio; forma pelo quadro do vídeo v10. A Casio não divulga o interior.
  const R = novoRobo('moflin', {
    nome: 'Casio Moflin', fabricante: 'Casio', tipo: 'comercial',
    medidas: { l: 130, p: 180, a: 90, peso: 260, fonte: 'site oficial da Casio (casio.com/moflin): 130 × 90 × 180 mm, ~260 g' },
    locomocao: 'fixo', estiloRosto: 'xodo', voz: 'eilik', personalidade: 'timido',
    resumo: 'Bichinho de pelo cinza comprido, sem tela e sem aplicativo no corpo: aprende a personalidade pelo jeito que você segura; movimentos suaves, sons baixinhos e calor.',
  });
  const P = n => M('moflin', n), b = R.corpo, c = junta(R, 'cabeca_inclina', b, 0, 30, -20, 'x', -5, 6, 40, 'levanta e abaixa a frente'), g = junta(R, 'cabeca_giro', c, 0, 0, 0, 'y', -8, 8, 40, 'vira a frente'), o = [0, 30, -20];
  const cp = add(R, pelagem(P('corpo'), 0xcfcecb, { desloc: o, comprimento: 15, densidade: 1.35, camadas: 44, pente: [0, -0.55, -0.75], raiz: 0.5, ponta: 1.12, falha: 0.1, furos: [-1, 1].map(l => [l * 30, 47.5, 72, -9.5]) }), g, 1, { nome: 'Corpo de pelo comprido', ...casca('casca PLA oca + pelúcia de 16 mm'), explode: [0, 40, 0] }); sensorToque(R, 'cabeca', [cp]);
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', N = L.toUpperCase();
    add(R, pecaModelo(P('aro_' + L), mat(0x8b8987, { rugosidade: 0.85 }), null, o), g, 4, { nome: `Pálpebra cinza do olho ${N}`, ...casca('silicone cinza'), explode: [lado * 6, 10, 30] });
    add(R, pecaModelo(P('olho_' + L), mat(0x050506, { rugosidade: 0.04 }), null, o), g, 5, { nome: `Olho ${N}`, categoria: 'casca', material: 'resina preta brilhante', spec: 'Ø9,5 mm', explode: [lado * 6, 10, 42] });
  }
  add(R, pos(placa(46, 34, 'Placa com sensores de toque e de movimento', CORES.pcb_verde, [[0, 0, 8, 8]], 'proposta: ESP32-C3 + IMU + 4 pads de toque + microfone'), 0, 56, -10), b, 2, { explode: [0, 25, -20] });
  add(R, pos(bateriaLipo(46, 10, 36, 'Bateria LiPo', '3,7 V ~1.000 mAh (proposta)'), 0, 22, -44), b, 2, { explode: [0, -20, -20] });
  add(R, pos(servo('Motor da cabeça 1 (provável)', CORES.servo_azul, 'levanta e abaixa a frente'), -12, 28, 2), b, 2, { explode: [-20, -10, 10] }); add(R, pos(servo('Motor da cabeça 2 (provável)', CORES.servo_azul, 'vira a frente'), 16, 28, 2), b, 2, { explode: [20, -10, 10] });
  add(R, pos(altoFalante(26, 6, 'Alto-falante', '4 Ω 1 W (proposta)'), 0, 40, 34), b, 2, { explode: [0, 10, 30] });
  R.capacidades = [['carinho', 'Fica mais calmo e carinhoso quando é pego com jeito', 'v10 0:38'], ['tedio', 'Reage diferente depois de ficar sozinho', 'v10 0:50'], ['ronronar', 'Movimentos suaves, sons baixinhos e calor', 'v10 0:55'], ['personalidade', 'A personalidade cresce com o tempo', 'v10 1:05'], ['dormir', 'Dormir', 'v10']];
  R.passos = [['Casca', 'Casca oca em duas metades, coberta de pelúcia cinza de 16 mm penteada para trás.'], ['Movimento', 'Dois servos pequenos no meio levantam e viram a frente.'], ['Eletrônica', 'Placa com IMU e pads de toque em cima; bateria atrás; alto-falante na frente.'], ['Olhos', 'Pálpebras de silicone cinza e contas pretas brilhantes.']];
  R.stlFicha = 'SAIDA\\STL_impressao\\moflin'; return R;
}

// ================================================================ Mini WALL-E (HVT Lab)
// corrente de rolos de verdade: elos de fora e de dentro alternados, placas em forma de oito, rolo e pino; laço deitado (duas catracas, frente e trás)
function correnteDeitada(r, d, w, n, cor) {
  const g = new THREE.Group(), per = 2 * d + 2 * Math.PI * r, p = per / n, ra = p * 0.37, m = mat(cor, { metal: 0.9, rugosidade: 0.24 }), m2 = mat(cor, { metal: 0.9, rugosidade: 0.36 });
  const s = new THREE.Shape(), k = 0.62; s.moveTo(-p / 2, -ra); s.quadraticCurveTo(-p / 4, -ra * k, 0, -ra * k); s.quadraticCurveTo(p / 4, -ra * k, p / 2, -ra); s.absarc(p / 2, 0, ra, -Math.PI / 2, Math.PI / 2, false); s.quadraticCurveTo(p / 4, ra * k, 0, ra * k); s.quadraticCurveTo(-p / 4, ra * k, -p / 2, ra); s.absarc(-p / 2, 0, ra, Math.PI / 2, Math.PI * 1.5, false);
  const ge = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 1, curveSegments: 8 }); ge.translate(0, 0, -0.3); ge.rotateY(-Math.PI / 2);
  const gr = new THREE.CylinderGeometry(ra * 0.78, ra * 0.78, w - 2.6, 14); gr.rotateZ(Math.PI / 2); const gp = new THREE.CylinderGeometry(ra * 0.42, ra * 0.42, w + 0.7, 10); gp.rotateZ(Math.PI / 2);
  const elos = []; for (let i = 0; i < n; i++) { const e = new THREE.Group(), x = i % 2 ? w / 2 - 0.3 : w / 2 - 1.05; for (const l of [-1, 1]) { const q = new THREE.Mesh(ge, i % 2 ? m : m2); q.position.x = l * x; q.castShadow = true; e.add(q); } const a = new THREE.Mesh(gr, m2), b = new THREE.Mesh(gp, m); a.position.z = b.position.z = p / 2; e.add(a, b); g.add(e); elos.push(e); }
  const em = q => { q = (q % per + per) % per; if (q < d) return [r, -d / 2 + q]; q -= d; if (q < Math.PI * r) return [Math.cos(q / r) * r, d / 2 + Math.sin(q / r) * r]; q -= Math.PI * r; if (q < d) return [-r, d / 2 - q]; q -= d; return [-Math.cos(q / r) * r, -d / 2 - Math.sin(q / r) * r]; };
  g.userData.elos = elos; g.userData.posicionar = (desl = 0) => elos.forEach((e, i) => { const a = em(i * p + desl - p / 2), b = em(i * p + desl + p / 2); e.position.set(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); e.rotation.x = -Math.atan2(b[0] - a[0], b[1] - a[1]); }); g.userData.posicionar(0); return g;
}
function catracaLisa(r, w, dentes, cor) {
  const s = new THREE.Shape(), N = dentes * 8; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, q = r - 1.5 + 1.5 * Math.max(-1, Math.min(1, Math.cos(a * dentes) * 1.5)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const ge = new THREE.ExtrudeGeometry(s, { depth: w - 0.6, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 2 }); ge.translate(0, 0, -(w - 0.6) / 2); ge.rotateY(Math.PI / 2); const m = mat(cor, { metal: 0.85, rugosidade: 0.3 });
  const g = new THREE.Group(); g.add(new THREE.Mesh(ge, m), tubo(r * 0.62, w + 2.6, m), tubo(r * 0.3, w + 3.4, mat(0xd8c9a0, { metal: 0.9, rugosidade: 0.2 })), tubo(1, w + 4, mat(0x6b5a30, { metal: 0.8 }))); return g;
}
export function walle() {
  // forma: quadros nítidos do vídeo do HVT Lab (3/4 de frente e por trás). Escala: travessas de 32 mm, medida dita no vídeo.
  const R = novoRobo('walle', {
    nome: 'Mini WALL-E (HVT Lab)', fabricante: 'HVT Lab / huyvector.org', tipo: 'caseiro',
    medidas: { l: 62, p: 46, a: 65, peso: 95, fonte: 'travessas de 32 mm (vídeo); o resto medido nos quadros em relação a elas' },
    locomocao: 'esteira', estiloRosto: 'walle', voz: 'walle', personalidade: 'carinhoso',
    resumo: 'Estrutura de tubo de latão de 1,5 mm soldada, esteiras de corrente de fidget spinner em volta de duas catracas, 2 motores com engrenagens, XIAO ESP32-S3 Sense, tela TFT 1,54" e a câmera no alto.',
  });
  const LT = 0xc9a36a, lat = mat(LT, { metal: 0.9, rugosidade: 0.24 }), c = new THREE.Group(); c.position.y = 2.4; R.corpo.add(c);
  const viga = (a, b, r = 0.75) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), h = va.distanceTo(vb), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 12), lat); m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize()); m.castShadow = true; return m; };
  const pf = [[22, 0], [21, 39], [15.5, 48.5], [-3, 52], [-20, 40], [-22, 0]], es = new THREE.Group(), X = 16;
  for (const x of [-X, X]) pf.forEach(([z, y], i) => { const [z2, y2] = pf[(i + 1) % pf.length]; es.add(viga([x, y, z], [x, y2, z2])); });
  for (const [z, y] of pf) es.add(viga([-X, y, z], [X, y, z]));
  es.add(viga([-X, 2.6, 22.3], [X, 2.6, 22.3], 0.6), viga([-X, 14, -21.6], [X, 14, -21.6]), viga([-X + 1.6, 1, 23.2], [-X + 1.6, 38, 22.2], 0.5), viga([X - 1.6, 1, 23.2], [X - 1.6, 38, 22.2], 0.5), viga([-X + 1.6, 38, 22.2], [X - 1.6, 38, 22.2], 0.5));
  add(R, es, c, 1, { nome: 'Estrutura de tubo de latão (2 lados + travessas de 3,2 cm)', categoria: 'casca', material: 'tubo de latão Ø1,5 mm soldado', spec: 'molde A4 em tamanho real (huyvector.org)', explode: [0, 0, 0] });
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', g = new THREE.Group(); g.position.set(lado * 24.4, 11.4, 6); c.add(g); R.rodas.push(g);
    const est = correnteDeitada(12, 24, 9, 30, LT); est.position.z=6; g.add(est); R.esteiras.push(est);
    peca(est, { nome: `Corrente ${L} (corrente de rolos do fidget spinner)`, categoria: 'motor', spec: '30 elos dourados, passo de 4,1 mm, em volta de 2 catracas', explode: [lado * 25, 0, 0] }); est.userData.peca.passo = 2; R.pecas.push(est); est.userData.posMontada = est.position.clone();
    for (const z of [-6, 18]) add(R, pos(catracaLisa(11, 4.2, 18, LT), 0, 0, z), g, 2, { nome: `Catraca ${z < 0 ? 'de trás' : 'da frente'} ${L}`, categoria: 'motor', spec: 'latão, do próprio fidget spinner', explode: [lado * 14, 0, 0] });
    for (const z of [-6, 18]) add(R, viga([-lado * 9.4, 0, z], [0, 0, z], 1.6), g, 2, { nome: `Eixo ${z < 0 ? 'de trás' : 'da frente'} da esteira ${L} (tubo de latão 4 mm)`, categoria: 'parafuso', spec: 'soldado na estrutura', explode: [lado * 8, 0, 0] });
    // motores deitados, um de cada lado e em alturas diferentes (não cabem lado a lado em 32 mm)
    const py = lado < 0 ? 0 : 9.15, pz = lado < 0 ? -15.15 : -6;
    const e1 = engrenagem(0.5, 12, 2.4, LT, 1.78); e1.rotation.z = Math.PI / 2; add(R, pos(e1, -lado * 6.6, 0, -6), g, 3, null); const e2 = engrenagem(0.5, 24, 2.4, LT, 1.5); e2.rotation.z = Math.PI / 2; e2.rotateY(Math.PI/48); add(R, pos(e2, -lado * 6.6, py, pz), g, 3, null);
    add(R, pos(rot(motorN20(68), 0, lado * Math.PI / 2, 0), -lado * 21, py, pz), g, 3, null);
  }
  const inc = -0.026, ro = telaRosto(R, 'walle', 28.4, 33.5, 14, { nome: 'Tela TFT 1,54" (rosto + legenda)', categoria: 'tela', spec: 'TFT 1,54" 240×240 ST7789 (PCB recortada)', explode: [0, 0, 32] }, c, 0, 20.6, 22.55, inc, 384); ro.legendaFixa = 'Ei, pessoal! O Wall-E está acenando o bracinho para vocês!';
  add(R, rot(pos(caixa(29.6, 36.4, 2, mat(0x0b0c0e, { rugosidade: 0.12, metal: 0.2 }), 0.8), 0, 19.9, 21.4), inc, 0, 0), c, 4, { nome: 'Painel da tela', categoria: 'tela', material: 'vidro', explode: [0, 0, 28] });
  add(R, pos(caixa(22, 0.5, 0.3, lat), 0, 2.6, 22.9), c, 4, null);
  add(R, pos(rot(placa(21, 17.8, 'Seeed XIAO ESP32-S3 Sense', CORES.pcb_azul, [[0, 0, 7, 7], [0, 6, 6, 3, 1, 0xc0c0c0]], 'ESP32-S3, 8 MB PSRAM, microfone embutido'), Math.PI / 2, 0, 0), 0, 26, 17.6), c, 4, { explode: [0, 0, 18] });
  // câmera quadrada com moldura de latão, presa na travessa de cima, com a fita laranja
  const cam = new THREE.Group(), pt = mat(0x111214, { rugosidade: 0.35 }); cam.position.set(-3.2, 53, 15.4); cam.rotation.set(-0.12, 0.06, 0.04); c.add(cam);
  const mold = new THREE.Group(); for (const [a, b] of [[[-4.4, -4.4, 0], [4.4, -4.4, 0]], [[4.4, -4.4, 0], [4.4, 4.4, 0]], [[4.4, 4.4, 0], [-4.4, 4.4, 0]], [[-4.4, 4.4, 0], [-4.4, -4.4, 0]]]) mold.add(viga(a, b, 0.5));
  add(R, mold, cam, 5, { nome: 'Moldura de latão da câmera', categoria: 'casca', explode: [0, 25, 10] });
  add(R, grupo(caixa(8.2, 8.2, 3.4, pt, 0.8), pos(rot(cilindro(3.4, 3.7, 1.4, pt, 28), Math.PI / 2, 0, 0), 0, 0, 2.2), pos(rot(cilindro(2.6, 2.9, 1.2, mat(0x2a2c30, { rugosidade: 0.25 }), 28), Math.PI / 2, 0, 0), 0, 0, 3.1), pos(rot(cilindro(1.7, 1.7, 0.5, mat(0x05060a, { rugosidade: 0.03, metal: 0.4 }), 24), Math.PI / 2, 0, 0), 0, 0, 3.6)), cam, 5, { nome: 'Câmera OV3660 (da XIAO Sense)', categoria: 'sensor', spec: '3 MP, virada para a frente e um pouco para cima', explode: [0, 25, 14] });
  { const f = new THREE.PlaneGeometry(5.6, 15, 1, 10), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const v = (q.getY(i) + 7.5) / 15; q.setZ(i, Math.sin(v * Math.PI) * 2.4); } f.computeVertexNormals(); const m = mat(0xd98a2b, { rugosidade: 0.5 }); m.side = THREE.DoubleSide; add(R, rot(pos(new THREE.Mesh(f, m), -2.6, 42.6, 15.4), -0.12, 0, 0), c, 5, { nome: 'Fita flexível da câmera', categoria: 'eletronica', explode: [0, 14, 8] }); }
  // chave de alavanca no alto, à direita
  add(R, pos(grupo(caixa(8.4, 4.2, 4.6, mat(0x9a9da2, { metal: 0.7, rugosidade: 0.35 }), 0.5), pos(cilindro(1.5, 1.5, 1.6, lat, 16), 0, 2.7, 0), rot(pos(cilindro(0.75, 1, 4, mat(0x101113), 14), 0.2, 4.6, 0), 0, 0, -0.12), pos(caixa(9.4, 0.5, 5.4, 0x2a2c30), 0, -2.3, 0)), 7.2, 50.4, 6), c, 5, { nome: 'Chave liga/desliga de alavanca', categoria: 'eletronica', spec: 'mini chave metálica', explode: [10, 20, -6] });
  // pilha deitada no ombro esquerdo, de frente para trás
  add(R, pos(rot(grupo(cilindro(5.1, 5.1, 38, mat(0xb9b4ac, { metal: 0.75, rugosidade: 0.28 }), 32), pos(cilindro(5, 5, 1, mat(0xf2f2f0, { rugosidade: 0.5 }), 32), 0, 19.3, 0), pos(cilindro(2.1, 2.1, 1.8, mat(0xd8dce0, { metal: 0.8, rugosidade: 0.25 }), 18), 0, 20.2, 0)), Math.PI / 2, 0, 0), -10.6, 43.6, -5.5), c, 5, { nome: 'Pilha de lítio 3,7 V (deitada no ombro esquerdo)', categoria: 'bateria', spec: 'Li-ion tipo AAA (10440) ~350 mAh', explode: [-14, 25, -10] });
  add(R, pos(rot(altoFalante(14, 3, 'Alto-falante ultrafino 20×14 mm', '8 Ω 1 W'), Math.PI / 2, 0, 0), 0, 24, 13.6), c, 4, { explode: [0, 0, 8] }).scale.set(1.4, 1, 1);
  add(R, pos(rot(placa(24, 21, 'Driver de motor mini L298N', 0xb02020, [[0, 0, 8, 8]], 'ponte H dupla, 1,5 A'), Math.PI / 2, 0, 0), 0, 34, -19), c, 3, { explode: [0, 10, -25] });
  add(R, pos(rot(placa(16, 18, 'Amplificador MAX98357A (I2S)', 0x4a2a9a, [[0, 0, 4, 4]], '3 W classe D'), 0, 0, Math.PI / 2), -14.4, 29, 4), c, 3, { explode: [-12, 0, 0] });
  add(R, pos(rot(placa(25, 19, 'Módulo de carga (power bank, saída 5 V)', 0x15171a, [[0, 0, 6, 6, 2.6, 0x9a9da2], [8, 0, 6, 4, 2, 0x999999]], 'TP4056 + boost 5 V'), -Math.PI / 2, 0, 0), 0, 24, -22.6), c, 3, { explode: [0, 0, -20] });
  for (const [x, z] of [[-9, 0], [-4, -3], [5, 1], [10, -2]]) add(R, fioCurvo([[x, 37, 14 + z], [x + 1.5, 41, 8 + z], [x, 36, 0], [x * 0.8, 26, -10]], LT, 0.4), c, 3, x === -9 ? { nome: 'Fiação de fio de latão 1 mm (terra soldado na estrutura)', categoria: 'eletronica', spec: 'fio de latão nu 1 mm', explode: [0, 0, 0] } : null);
  R.capacidades = [
    ['vir', '"Venha aqui": vai até você', 'v06 0:10'],
    ['acenar', 'Acena para todo mundo', 'v06 0:20'],
    ['dancar', 'Dança: gira para a esquerda e direita, passinho para frente e para trás', 'v06 12:40'],
    ['frente_girar', 'Vai para a frente e gira', 'v06 12:55'],
    ['olhar', '"Olhe para mim": tira foto e descreve o que vê', 'v06 0:40; 13:10'],
    ['piada', 'Conta piada (pergunta antes se a pessoa quer)', 'v06 1:10'],
    ['tempo', 'Diz o tempo e a sensação térmica', 'v06 1:40'],
    ['idiomas', 'Fala qualquer idioma (aqui: português com jeito brasileiro)', 'v06 0:25'],
    ['dormir', '"Afaste-se e vá dormir": modo de suspensão', 'v06 13:30'],
  ];
  R.passos = [
    ['Molde', 'Imprima o molde A4 em tamanho real e dobre o tubo de latão 1,5 mm por cima das linhas. Faça 2 hexágonos iguais.'],
    ['Soldar a estrutura', 'Corte 8 pedaços de 3,2 cm; solde 7 nas dobras de um hexágono, junte o outro lado e solde a última no topo (fluxo antes).'],
    ['Esteiras', 'Desmonte o fidget spinner de corrente; estanhe a barra do eixo e solde 2 pedaços de tubo de 4 mm (espelhado do outro lado).'],
    ['Motores', 'Alargue o furo da engrenagem grande e cole no eixo do motor; solde (ou cole) os 2 motores na estrutura.'],
    ['Tela + placa', 'Separe a tela da PCB sem danificar o flat, recorte a PCB, monte a XIAO atrás da tela, o alto-falante atrás e empilhe como hambúrguer; solde o terra primeiro, incline a tela para cima.'],
    ['Firmware', 'Ligue no computador e grave o firmware pelo instalador (huyvector.github.io/wall-e-ai-installer); configure Wi-Fi, idioma, voz e personalidade.'],
    ['Energia', 'Módulo de carga com saída 5 V ligado à XIAO por uma chave; 2 baterias tipo AAA em paralelo.'],
    ['Câmera e esteiras', 'Câmera inclinada para cima na altura dos olhos, moldura de latão; por último encaixe as esteiras.'],
  ];
  return R;
}




