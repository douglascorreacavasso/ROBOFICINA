import {energia} from './recarga.js';
// robos.js — os 7 robôs dos vídeos montados em 3D, peça por peça, em milímetros.
// Escrito pelo Claude em 16/11/2026 a pedido do doug (infraestrutura do ROBOFICINA).
// Medidas: ficha do fabricante / FCC quando existe (EMO 95×67×118 mm 248 g; Eilik 108×105×133 mm 230 g;
// Loona 210×172×172 mm 1,1 kg; LOOI 110×98×110 mm 385 g; AIBI Pocket ~46 g), vídeo de construção (BMO do Bren Poly,
// mini WALL-E do HVT Lab) e quadros dos vídeos (REFERENCIAS\quadros). O que não é público (peças internas dos robôs
// comerciais) está marcado como "proposta ROBOFICINA" na lista de materiais: é a nossa forma de construir igual.
import * as THREE from 'three';
import { apoioBMO } from './bmo_apoio.js';
import { MEDIDAS_EMO, zVidroEMO, apoioEMO } from './emo_fiel.js';
import { aranhaAzul, aranhaMetal, hexapodePreto, mePedMadeira } from './robos_aranha.js';
import { loona, kata, pophie, aibi, looi, ortomiUmi, linkiki, moflin, walle } from './robos_fiel.js';
import { MEDIDAS_EILIK, telaDoEilik, letreiroEilik } from './eilik_fiel.js';
import { aplicar as aplicarCorrecao } from './correcoes.js';
import { Rosto } from '/nucleo/rosto.js';
import { CORES, mat, peca, caixa, cilindro, esfera, torno, grupo, pos, rot, parafuso, porca, ima, engrenagem, placa, servo, servoEM3,
  motorN20, bateriaLipo, altoFalante, camera, tela, fioCurvo, tubo, barra, esteira, rodaDentada, barraPinos, pecaModelo, pendentes, correnteRolos, catraca, pelucia } from '/nucleo/pecas.js';

// ---------------------------------------------------------------- base comum
function novoRobo(id, dados) {
  const R = { id, ...dados, grupo: new THREE.Group(), corpo: new THREE.Group(), juntas: {}, rostos: [], telas: [], pecas: [],
    sensores: {}, rodas: [], esteiras: [], luzes: [], pernas: null };
  R.grupo.name = id; R.grupo.add(R.corpo);
  return R;
}
// junta: um Group que gira em torno de um eixo, com limites (graus) e velocidade (graus/s)
function junta(R, nome, pai, x, y, z, eixo, min, max, vel = 240, rotulo = '') {
  const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g);
  R.juntas[nome] = { obj: g, eixo, min: THREE.MathUtils.degToRad(min), max: THREE.MathUtils.degToRad(max), valor: 0, alvo: 0,
    vel: THREE.MathUtils.degToRad(vel), rotulo: rotulo || nome, base: 0 };
  return g;
}
function add(R, obj, pai, passo, dados) {
  if (dados) {
    const ja = obj.userData.peca;
    if (ja) Object.assign(ja, Object.fromEntries(Object.entries(dados).filter(([, v]) => v !== undefined)));   // peça pronta (placa, servo...): só completa
    else peca(obj, dados);
  }
  if (obj.userData.peca && !obj.userData.peca.nome) obj.userData.peca.nome = 'Peça';
  if (obj.userData.peca) { obj.userData.peca.passo = passo; R.pecas.push(obj); obj.userData.posMontada = obj.position.clone(); }
  pai.add(obj); return obj;
}
function sensorToque(R, nome, malhas) { (R.sensores[nome] ||= []).push(...malhas); malhas.forEach(m => m.traverse(o => { o.userData.sensor = nome; })); }
function rostoEm(R, estilo, l, a, pai, x, y, z, nomeTela, spec, molduraCor = CORES.vidro, moldura = 2, w = 512) {
  const ro = new Rosto(estilo, w, Math.round(w * a / l));
  const t = tela(l, a, ro.canvas, nomeTela, spec, moldura, molduraCor);
  t.grupo.position.set(x, y, z);
  R.rostos.push(ro); R.telas.push(t);
  return t;
}

// ================================================================ 1. EMO (Living.AI)
// malha da tela com o contorno arredondado do vidro; a imagem do rosto cobre o retângulo inteiro
function telaDoEMO(a, b, n, z, aneis = 14, voltas = 96) {
  const p = [0, 0, z(0, 0)], uv = [0.5, 0.5], id = [];
  for (let i = 1; i <= aneis; i++) for (let k = 0; k < voltas; k++) {
    const t = k / voltas * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = i / aneis;
    const x = r * a * Math.sign(c) * Math.abs(c) ** (2 / n), y = r * b * Math.sign(s) * Math.abs(s) ** (2 / n);
    p.push(x, y, z(x, y)); uv.push(0.5 + x / a / 2, 0.5 + y / b / 2);
    const q = 1 + (i - 1) * voltas + k, d = 1 + (i - 1) * voltas + (k + 1) % voltas;
    if (i === 1) id.push(0, q, d); else id.push(q - voltas, q, d, q - voltas, d, d - voltas);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  return g;
}
function emo(variante = 'gohome') {
  // v3 (23/12): forma refeita sobre as fotos do EMO de verdade. As medidas saem do ajuste conjunto de 5 fotos com a largura, a altura e
  // o fundo da FCC (modelagem/emo_fiel). O pé gira de lado (eixo de frente para trás), como nos quadros do vídeo, e não para cima e para baixo.
  const branco = variante !== 'original';
  const R = novoRobo('emo', {
    nome: branco ? 'EMO Go Home (branco)' : 'EMO original • skate de carga', fabricante: 'Living.AI', tipo: 'comercial',
    medidas: { l: 95, p: 67, a: 118, peso: 248, fonte: 'FCC / manual (95×67×118 mm), 248 g; forma ajustada sobre 5 fotos do EMO real' },
    locomocao: 'pernas', estiloRosto: 'emo', voz: 'emo', personalidade: 'marrento',
    resumo: 'Cabeça-tela com aro cromado e vidro curvo (câmera embutida no topo), fone de ouvido com LED, duas pernas presas em bases retas que grudam por ímã no skate; 4 servos (2 giram as pernas, 2 tombam os pés de lado).',
  });
  const C = branco
    ? { casca: 0xeef1f4, aro: 0xc9cdd2, fone: 0xe8ecf0, verde: 0x9ee6f0, miolo: 0xdfe4ea, base: 0xeef1f4, sola: 0x8fdcea, friso: 0xb4bac2, led: 0x5fcfe6 }
    : { casca: 0x262b33, aro: 0x868a8d, fone: 0x2d2958, verde: 0x36a4a6, miolo: 0x4a4880, base: 0x262b33, sola: 0x29254d, friso: 0x15171b, led: 0x3a3090 };
  const M = n => `/modelos/emo/${n}.visor.json`;
  const plast = c => mat(c, { rugosidade: 0.58 });
  const cromo = mat(C.aro, { metal: 0.45, rugosidade: 0.38 });
  const led = mat(0x18c8ee, { emissivo: 0x18c0ea, brilho: 0.9 });
  const ledPerna = mat(C.led, { emissivo: C.led, brilho: branco ? 0.7 : 0.2 });
  const E = MEDIDAS_EMO;
  const CAB_Y0 = 43.7, CY = E.aro.y, FRENTE = E.vidro.topo;
  const corpo = R.corpo;
  if (!branco) {                                      // skate de carga (EMO original): fica embaixo, o EMO pisa nos encaixes
    add(R, pecaModelo(M('skate_tabua'), plast(0x2a2b35), null, [0, E.skate.fundo, 0]), R.grupo, 0, { nome: 'Skate de carga (tábua)', imprimivel: true, material: 'PLA/ABS', acessorio: true, explode: [0, -25, 0], spec: '148 × 66 mm, uma ponta levantada; 2 encaixes com ímã + bobina Qi (medido na foto)' });
    add(R, pecaModelo(M('skate_borda'), cromo, null, [0, E.skate.fundo, 0]), R.grupo, 0, { nome: 'Borda cromada do skate', acessorio: true, imprimivel: true, material: 'PLA prata', explode: [0, -35, 0] });
    add(R, pecaModelo(M('skate_almofadas'), plast(0x2f3138), null, [0, E.skate.fundo, 0]), R.grupo, 0, { nome: 'Encaixes magnéticos do skate', acessorio: true, categoria: 'fixacao', spec: '2 placas de aço + bobina Qi 5 V', explode: [0, -15, 0] });
    corpo.position.y = -E.skate.fundo;
  }
  // pernas e pés: a perna é um arco que abraça o pé (placa na frente e atrás); o pé gira de lado num pino que vai de placa a placa
  const bacia = new THREE.Group(); bacia.position.set(0, CAB_Y0, 0); corpo.add(bacia);
  const pes = {}, zp = (E.perna.frente + E.perna.tras) / 2, fundoPerna = E.perna.frente - E.perna.tras;
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd', nomeL = L === 'e' ? 'esquerd' : 'direit';
    const P1 = [lado * E.perna.x, E.perna.topo, zp], P2 = [lado * E.perna.x, E.perna.ponta, zp];
    const q = junta(R, `quadril_${L}`, bacia, P1[0], P1[1] - CAB_Y0, P1[2], 'y', -35, 35, 260, `quadril ${nomeL}o (giro da perna)`);
    add(R, pecaModelo(M('perna_' + L), plast(C.casca), null, P1), q, 3, { nome: `Perna ${nomeL}a (arco que abraça o pé)`, imprimivel: true, material: 'PLA/ABS', explode: [lado * 25, -10, 0], spec: `${E.perna.larg.toFixed(1)} mm de largura × ${fundoPerna.toFixed(1)} mm de fundo, placas de ${E.perna.esp.toFixed(1)} mm (medido nas fotos)` });
    add(R, pecaModelo(M('perna_friso_' + L), mat(C.friso, { rugosidade: 0.6 }), null, P1), q, 3, { nome: `Friso da placa da frente ${L}`, categoria: 'casca', spec: 'sulco fino de 0,3 mm em volta da placa', explode: [lado * 25, -10, 12] });
    add(R, pecaModelo(M('pe_led_' + L), ledPerna, null, P1), q, 4, { nome: `LED da perna ${L}`, categoria: 'eletronica', spec: 'LED 0603 na ponta da placa da frente', explode: [lado * 25, -10, 25] });
    const t = junta(R, `tornozelo_${L}`, q, 0, P2[1] - P1[1], 0, 'z', -30, 30, 260, `pé ${nomeL}o (tomba de lado)`);
    add(R, pecaModelo(M('pe_base_' + L), plast(C.base), null, P2), t, 4, { nome: `Pé ${nomeL}o (bloco do motor + aba)`, imprimivel: true, material: 'PLA/ABS oco 1,6 mm', explode: [lado * 30, -25, 10], spec: `aba de ${(E.pe.fora - E.pe.dentro).toFixed(1)} × ${(E.pe.frente - E.pe.tras).toFixed(1)} mm, bloco até ${E.bloco.topo.toFixed(1)} mm de altura (medido nas fotos)` });
    add(R, pecaModelo(M('pe_sola_' + L), plast(C.sola), null, P2), t, 4, { nome: `Sola ${nomeL}a (borracha + ímã)`, imprimivel: true, material: 'TPU 95A', explode: [lado * 30, -40, 10], spec: 'com 2 ímãs 6×2 mm que grudam no skate' });
    add(R, pos(caixa(4, 1.2, 4, 0x111111), lado * 4, 0.7 - P2[1], E.pe.frente - zp - 6), t, 4, { nome: `Sensor de borda (IR) no pé ${L}`, categoria: 'sensor', spec: 'infravermelho reflexivo ITR8307 (anti-queda)', explode: [lado * 30, -40, 20], sensor: 'borda' });
    if (lado < 0) add(R, pos(rot(new THREE.Mesh(new THREE.TorusGeometry(7, 0.5, 8, 24), mat(CORES.cobre, { metal: 0.8 })), Math.PI / 2, 0, 0), -8, 1.8 - P2[1], 0), t, 4,
      { nome: 'Bobina de recarga sem fio no pé esquerdo', categoria: 'eletronica', spec: 'receptor Qi 5 V — carrega no skate', explode: [40, -45, 6] });
    // por dentro (proposta ROBOFICINA): servo do quadril na cabeça com o eixo para baixo; servo do tornozelo deitado no bloco do pé, com o eixo para a frente
    const sq = servo(`Servo do quadril ${L}`, CORES.servo_preto, 'SG90/MG90D 23 × 12,2 × 22,7 mm, dentro da cabeça, eixo para baixo'); sq.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0))); sq.position.set(P1[0], P1[1] - CAB_Y0 + 20.4, P1[2] + 5.5); add(R, sq, bacia, 2, null);
    const st = servo(`Servo do tornozelo ${L}`, CORES.servo_preto, 'SG90/MG90D 23 × 12,2 × 22,7 mm, deitado no bloco do pé, eixo para a frente'); st.remove(st.children[4], st.children[5]); st.scale.setScalar(0.92);
    st.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-lado, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, lado, 0))); st.position.set(lado * 5.06, -1.6, -3.6); add(R, st, t, 2, null);
    add(R, pos(rot(cilindro(1.5, 1.5, fundoPerna - 1.2, mat(0xc9ccd2, { metal: 0.5, rugosidade: 0.35 }), 12), Math.PI / 2, 0, 0), 0, 0, 0), t, 2, { nome: `Eixo do tornozelo ${L} (pino de 3 mm)`, categoria: 'parafuso', spec: 'pino Ø3 mm de placa a placa, atravessa o pé', explode: [0, 0, 45] });
    R.juntas[`tornozelo_${L}`].pe = t; pes[L] = t;
  }
  // cabeça
  const cab = junta(R, 'cabeca', corpo, 0, CAB_Y0, 0, 'z', -12, 12, 120, 'balanço do corpo (vem das pernas)'); R.juntas.cabeca.virtual = true;   // não é junta de verdade: o corpo balança porque os tornozelos giram
  R.apoioMesa = () => apoioEMO(R, bacia, cab);
  const D = [0, CAB_Y0, 0];
  const f1 = v => v.toFixed(1).replace('.', ','), cb = E.cabeca;
  const casco = add(R, pecaModelo(M('cabeca_casca'), plast(C.casca), null, D), cab, 1, { nome: 'Casco da cabeça (com a emenda e o encaixe do aro)', imprimivel: true, material: 'PLA/ABS oca 1,8 mm', explode: [0, 40, -30], spec: `${f1(cb.a * 2)} × ${f1(cb.b * 2)} mm de frente (medido nas fotos)` });
  sensorToque(R, 'cabeca', [casco]);
  add(R, pecaModelo(M('microfones'), mat(0x050506, { rugosidade: 0.9 }), null, D), cab, 1, { nome: 'Furos dos 4 microfones', categoria: 'casca', spec: 'Ø1,3 mm, nos quatro cantos do alto da cabeça', explode: [0, 46, -30] });
  add(R, pecaModelo(M('aro_prateado'), cromo, null, D), cab, 5, { nome: 'Aro prateado do rosto', imprimivel: true, material: 'PLA prata ou ABS pintado', explode: [0, 0, 40], spec: `${f1(E.aro.a * 2)} × ${f1(E.aro.b * 2)} mm, janela ${f1(E.aro.ia * 2)} × ${f1(E.aro.ib * 2)} mm` });
  add(R, pos(caixa(7.6, 1.5, 1.4, 0x060607, 0.4), 0, E.aro.y - E.aro.b - 0.15 - CAB_Y0, E.cabeca.frente + 0.05), cab, 5, { nome: 'Fenda do queixo (sensor de distância)', categoria: 'sensor', spec: 'fenda preta de 7,6 × 1,5 mm; sensor a laser VL53L0X (proposta)', explode: [0, -6, 45] });
  // tela por trás do vidro, com a mesma barriga dele (o rosto é desenhado nela)
  const ro = new Rosto('emo', 512, 492); R.rostos.push(ro);
  const tex = new THREE.CanvasTexture(ro.canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const telaG = telaDoEMO(E.aro.ia - 0.05, E.aro.ib - 0.05, E.aro.in, (x, y) => zVidroEMO(x, CY + y) - FRENTE - 0.25);
  const telaM = new THREE.Mesh(telaG, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  telaM.position.set(0, CY - CAB_Y0, FRENTE); telaM.userData.textura = tex;
  R.telas.push({ grupo: telaM, malha: telaM, textura: tex });
  add(R, telaM, cab, 5, { nome: 'Tela do rosto (embutida, levemente curva)', categoria: 'tela', spec: 'IPS colorida ~2" (proposta: ST7789 240×280 atrás do vidro)', explode: [0, 0, 30] });
  const vidroMat = new THREE.MeshPhysicalMaterial({ color: 0x06070a, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.03 });
  add(R, pecaModelo(M('vidro_frontal'), vidroMat, null, D), cab, 6, { nome: 'Vidro preto da frente (levemente curvo)', categoria: 'casca', material: 'acrílico fumê 1,5 mm termoformado', explode: [0, 0, 55], spec: `${f1(E.aro.ia * 2)} × ${f1(E.aro.ib * 2)} mm` });
  add(R, pecaModelo(M('camera_recorte'), mat(0x030304, { rugosidade: 0.95 }), null, D), cab, 6, { nome: 'Recorte da câmera (meia-lua no alto do vidro)', categoria: 'casca', spec: 'meia-lua fosca', explode: [0, 8, 56] });
  add(R, pecaModelo(M('camera_lente'), mat(0x1d2430, { rugosidade: 0.05, metal: 0.6 }), null, D), cab, 6, { nome: 'Câmera HD (no recorte do alto do vidro)', categoria: 'sensor', spec: 'câmera 2 MP de reconhecimento de rosto (proposta: OV2640)', explode: [0, 10, 60] });
  // fone de ouvido
  add(R, pecaModelo(M('fone_arco'), plast(C.fone), null, D), cab, 7, { nome: 'Arco do fone (faixa achatada em curva perfeita)', imprimivel: true, material: 'PLA/PETG', explode: [0, 30, 0], spec: `faixa de ${f1(E.arco.larg)} × ${f1(E.arco.esp)} mm (medido nas fotos)` });
  add(R, pecaModelo(M('fone_faixas_verdes'), plast(C.verde), null, D), cab, 7, { nome: 'Faixa verde-água do arco (esquerda)', imprimivel: true, material: 'PLA verde-água', explode: [-10, 35, 0] });
  add(R, pecaModelo(M('fone_faixas_verdes_2'), plast(C.verde), null, D), cab, 7, { nome: 'Faixa verde-água do arco (direita)', imprimivel: true, material: 'PLA verde-água', explode: [10, 35, 0] });
  for (const L of ['e', 'd']) {
    const lado = L === 'e' ? -1 : 1;
    add(R, pecaModelo(M('fone_concha_' + L), plast(C.fone), null, D), cab, 7, { nome: `Concha do fone ${L === 'e' ? 'esquerda' : 'direita'} (3 aros)`, imprimivel: true, material: 'PLA/PETG', explode: [lado * 35, 0, 0], spec: `Ø${f1(E.fone.r_led * 2)} mm` });
    add(R, pecaModelo(M('fone_aro_prata_' + L), cromo, null, D), cab, 7, { nome: `Aro prateado do fone ${L === 'e' ? 'esquerdo' : 'direito'}`, imprimivel: true, material: 'PLA prata', explode: [lado * 25, 0, 0], spec: `Ø${f1(E.fone.r_aro * 2)} mm` });
    add(R, pecaModelo(M('fone_disco_' + L), plast(C.verde), null, D), cab, 7, { nome: `Disco verde-água do fone ${L === 'e' ? 'esquerdo' : 'direito'}`, imprimivel: true, material: 'PLA verde-água', explode: [lado * 42, 0, 0], spec: `Ø${f1(E.fone.r_disco * 2)} mm, furo Ø${f1(E.fone.r_furo * 2)} mm` });
    add(R, pecaModelo(M('fone_miolo_' + L), plast(C.miolo), null, D), cab, 7, { nome: `Miolo da concha ${L}`, imprimivel: true, material: 'PLA', explode: [lado * 45, 0, 0] });
    const anel = pecaModelo(M('fone_anel_led_' + L), led.clone(), null, D);
    add(R, anel, cab, 7, { nome: `Anel de LED do fone ${L === 'e' ? 'E' : 'D'}`, categoria: 'eletronica', spec: 'anel de 12 LEDs WS2812-2020 com difusor', explode: [lado * 50, 0, 0] });
    R.luzesGrupo = (R.luzesGrupo || []).concat(anel);
  }
  // por dentro (raio-X) — dentro do casco novo
  add(R, pos(rot(placa(50, 40, 'Placa principal (processador com rede neural 1,2 TOPS)', CORES.pcb_verde, [[0, 0, 12, 12], [-14, 10, 8, 6], [14, -10, 6, 6]], 'SoC não divulgado pela Living.AI; proposta: ESP32-S3 + coprocessador K210'), Math.PI / 2, 0, 0), 0, CY - CAB_Y0, 22), cab, 2, { explode: [0, 0, 25] });
  add(R, pos(placa(36, 20, 'Placa de 4 microfones (localiza o som)', CORES.pcb_verde, [[-12, 0, 3, 3], [12, 0, 3, 3], [0, 6, 3, 3], [0, -6, 3, 3]], 'matriz de 4 microfones MEMS'), 0, 60, -6), cab, 2, { explode: [0, 35, 0] });
  add(R, pos(caixa(30, 0.3, 26, mat(CORES.cobre, { metal: 0.8 })), 0, 62.6, -4), cab, 2, { nome: 'Sensor de toque da cabeça (placa capacitiva)', categoria: 'sensor', spec: 'cobre adesivo + chip TTP223', sensor: 'cabeca', explode: [0, 45, 0] });
  add(R, pos(bateriaLipo(50, 6, 34, 'Bateria LiPo 603450', '3,7 V 1200 mAh (KYS 603450, alta descarga)'), 0, 35.5, -8), cab, 2, { explode: [0, -15, -35] });
  add(R, pos(rot(altoFalante(20, 4, 'Alto-falante', '20 mm 1 W'), Math.PI / 2, 0, 0), 0, 20, -30), cab, 2, { explode: [0, 0, -40] });
  for (const [x, y] of [[-14, 14], [14, 14], [-14, 50], [14, 50]])
    add(R, pos(rot(parafuso(1.7, 5), -Math.PI / 2, 0, 0), x, y, -30.2), cab, 7, null).userData.peca.explode = [x * 0.6, 0, -55];
  R.capacidades = [
    ['andar', 'Andar pela mesa sem cair (sensores de borda)', 'v05 5:35; site Living.AI'],
    ['dancar', 'Dançar quando ouve música', 'v03 7:38; v05 5:35'],
    ['magica', 'Show de mágica', 'v02 7:04'],
    ['pato', 'Imitar um patinho', 'v02 7:51'],
    ['voltar_casa', 'Voltar sozinho para a base (luz verde) e carregar', 'v02 9:17; v03 10:19'],
    ['aniversario', 'Comemorar aniversário com bolo e música (sopra a vela)', 'v05 5:20; site'],
    ['tempo', 'Mostrar o tempo no rosto', 'site Living.AI'],
    ['foto', 'Tirar foto', 'site Living.AI'],
    ['velha', 'Jogo da velha na tela', 'v03 7:38'],
    ['piada', 'Contar piada / animar quando você está triste', 'v03 2:40'],
    ['conta', 'Responder conta (no vídeo errou a raiz de 75; aqui acerta: 8,66)', 'v03 2:40 (melhoria)'],
    ['baleado', 'Cena do tiro na tela (marca de bala, olhos caídos)', 'TikTok / foto do doug'],
    ['sacudir', 'Fica bravo quando é sacudido', 'v03 5:30'],
    ['carinho', 'Reage ao carinho na cabeça', 'site Living.AI'],
    ['som', 'Vira para o lado do som (4 microfones)', 'site Living.AI'],
    ['doente', 'Fica doente, espirra e melhora com cuidado', 'site Living.AI'],
    ['dormir', 'Dormir e acordar', 'v02'],
    ['luz', 'Acender a luminária', 'v02 2:44'],
  ];
  R.passos = [
    ['Imprimir as peças', 'Casco da cabeça (oco 1,8 mm), aro cromado, arco e conchas do fone, faixas verde-água, pernas e bases (ocas 1,6 mm), solas em TPU' + (branco ? '.' : ', tábua e borda do skate.')],
    ['Eletrônica da cabeça', 'Placa principal atrás da tela, placa de 4 microfones no topo, sensor de toque colado por dentro do topo, bateria 603450 deitada acima dos servos e alto-falante atrás.'],
    ['Servos do quadril', 'Os dois servos do quadril ficam na base da cabeça com o eixo para baixo: giram cada perna para dentro e para fora.'],
    ['Pernas', 'Encaixe o alto de cada arco no eixo do servo do quadril e prenda com o parafuso do braço do servo.'],
    ['Pés', 'O servo do tornozelo fica deitado no bloco do pé, com o eixo para a frente. Passe o pino de 3 mm de placa a placa. Cole a sola de TPU com os ímãs, o sensor de borda e a bobina Qi no pé direito.'],
    ['Tela e vidro', 'Tela curva atrás da janela, aro cromado por cima e o vidro curvo fumê por fora; a câmera entra na gota do topo.'],
    ['Fone de ouvido', 'Anéis de LED nas conchas, miolos por cima, arco em curva por cima da cabeça e as 2 faixas verde-água.'],
    ['Fechar', 'Tampa de trás com 4 parafusos M1,7×5; calibrar os 4 servos com o EMO em pé' + (branco ? '.' : ' e encostar as bases no skate (ímã).')],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\emo';
  R.pernas = { tipo: 'emo' };
  return R;
}

// ================================================================ 2. Eilik (Energize Lab)
function eilik(variante = 'branco') {
  // v3 (23/12): forma refeita sobre as 3 fotos (branco, DQ e os dois rindo), com as câmeras e as medidas ajustadas juntas (modelagem/eilik_fiel).
  // Nas fotos a cabeça olha para um lado e o corpo para outro: os 4 servos são cintura, cabeça e os dois braços. O braço gira no eixo do ombro.
  const dq = variante === 'dq', E = MEDIDAS_EILIK;
  const R = novoRobo(dq ? 'eilik_dq' : 'eilik', {
    nome: dq ? 'Eilik DQ (Desert Quester)' : 'Eilik', fabricante: 'Energize Lab', tipo: 'comercial',
    medidas: { l: 108, p: 105, a: 133, peso: 230, fonte: 'ficha Energize Lab (108×105×133 mm, 230 g); forma ajustada sobre as fotos do doug' },
    locomocao: 'fixo', estiloRosto: dq ? 'eilik_dq' : 'eilik', voz: 'eilik', personalidade: dq ? 'marrento' : 'brincalhao',
    resumo: dq ? 'Versão aventureira: corpo laranja com gola marrom, alças com presilhas, botão vermelho, riscos no peito, parafusadeira numa mão e garra na outra; mesma eletrônica do Eilik.'
      : 'Corpo em forma de ovo sobre base redonda, capacete com viseira oval, orelhas em concha e dois braços curvos que giram no ombro; 4 servos EM3 (cintura, cabeça e braços).',
  });
  const pasta = dq ? 'eilik_dq' : 'eilik_branco';
  const M = n => `/modelos/${pasta}/${n}.visor.json`;
  const C = dq ? { base: 0x3f2a1e, corpo: 0xf09400, gola: 0x3a2519, orelha: 0xf09400, miolo: 0x4a1f04, atras: 0x4a372c, topete: 0x5a463c, cava: 0x3e2a20, marrom: 0x4a301f }
    : { base: 0xeef0f1, corpo: 0xf4f5f6, gola: 0x3aae9e, orelha: 0xf4f5f6, miolo: 0x4a4c50, atras: 0xd3dadd, topete: 0x48cdbb, cava: 0x7fb5a9, marrom: 0 };
  const plast = c => mat(c, dq ? { rugosidade: 0.6, reflexo: 0.45, corViva: true } : { rugosidade: 0.42 }), PLA = dq ? 'PLA laranja' : 'PLA branco', f1 = v => v.toFixed(1).replace('.', ',');
  const tinta = (c, r) => { const m = mat(c, { rugosidade: r }); m.userData.pintura = true; return m; };   // pintura não faz sombra na própria casca
  const cavaM = mat(C.cava, { rugosidade: 0.43, reflexo: dq ? 0.6 : 1 }); cavaM.userData.semSombra = true;   // a sombra do braço deixava o encaixe preto; nas fotos ele é claro
  const R_BASE = dq ? E.R2 : E.R, OMB = E.braco, lados = [['e', -1], ['d', 1]];
  add(R, pecaModelo(M('base'), plast(C.base)), R.corpo, 1, { nome: 'Base redonda (carrega pelo USB-C)', imprimivel: true, material: dq ? 'PLA marrom' : 'PLA branco', explode: [0, -30, 0], spec: `Ø${f1(R_BASE * 2)} × ${f1(E.hb)} mm` });
  const cintura = junta(R, 'cintura', R.corpo, 0, E.hb, 0, 'y', -60, 60, 180, 'giro da cintura');
  const T = [0, E.hb, 0];
  add(R, pecaModelo(M('pe_escuro'), plast(0x3a3a3e), null, T), cintura, 1, { nome: 'Eixo da cintura (anel escuro)', imprimivel: true, material: 'PLA preto', explode: [0, -15, 0], spec: 'Ø18,8 mm' });
  const corpoM = add(R, pecaModelo(M('corpo'), plast(C.corpo), null, T), cintura, 1, { nome: 'Corpo (casca em forma de ovo)', imprimivel: true, material: `${PLA}, parede de 1,8 mm (lixar e envernizar)`, explode: [0, 0, -40], spec: `Ø${f1(Math.max(...E.rb) * 2)} × ${f1(E.yb1 - E.yb0)} mm` });
  sensorToque(R, 'barriga', [corpoM]);
  add(R, pecaModelo(M('gola'), tinta(C.gola, 0.41), null, T), cintura, 1, { nome: dq ? 'Gola marrom com a gota do peito (pintura)' : 'Gola verde-água com a gota do peito (pintura)', imprimivel: false, material: 'pintura ou adesivo, sem relevo', explode: [0, 20, 0] });
  add(R, pecaModelo(M('pescoco'), plast(0x2e2c30), null, T), cintura, 1, { nome: 'Pescoço (anel escuro)', imprimivel: true, material: 'PLA preto', explode: [0, 24, 0], spec: 'Ø18 mm' });
  const letra = dq ? '#5b3410' : '#3c4146';
  const rotulo = letreiroEilik(25.8, 50.2, dq ? 49.2 : 55.2, 62.4, (c, W, H) => {
    c.fillStyle = letra; c.textBaseline = 'alphabetic'; const h = dq ? H * 0.58 : H; let px = 40; c.font = `${px}px "Segoe UI", "Open Sans", sans-serif`;
    px *= W * 0.94 / c.measureText('Eilik').width; c.font = `${px}px "Segoe UI", "Open Sans", sans-serif`; c.fillText('Eilik', W * 0.02, h * 0.86);
    if (dq) {   // alvo, DQ07 e as duas linhas miúdas (DEFEND / THE DUNES), nas proporções da foto
      const y = H * 0.8, r = H * 0.082; c.lineWidth = r * 0.42; c.strokeStyle = letra; c.beginPath(); c.arc(r * 1.35, y, r, 0, 7); c.stroke(); c.beginPath(); c.arc(r * 1.35, y, r * 0.36, 0, 7); c.fill();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(r * 1.35 + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(r * 1.35 + Math.cos(a) * r * 1.32, y + Math.sin(a) * r * 1.32); c.stroke(); }
      const linha = (t, x, yy, alt, larg, peso) => { c.save(); c.font = `${peso} 100px "Consolas", "Lucida Console", monospace`; const m = c.measureText(t); c.translate(x, yy); c.scale(larg / m.width, alt / 66); c.fillText(t, 0, 0); c.restore(); };
      linha('DQ07', W * 0.215, y + H * 0.085, H * 0.17, W * 0.46, 600); linha('DEFEND', W * 0.72, y - H * 0.015, H * 0.062, W * 0.2, 700); linha('THE DUNES', W * 0.72, y + H * 0.08, H * 0.062, W * 0.27, 700);
    }
  });
  rotulo.position.y = -E.hb; cintura.add(rotulo);
  for (const [L, s] of lados) {
    const nl = L === 'e' ? 'esquerdo' : 'direito';
    add(R, pecaModelo(M('cava_' + L), cavaM, null, T), cintura, 1, { nome: `Encaixe redondo do ombro ${nl}`, imprimivel: true, material: dq ? 'PLA marrom' : 'PLA verde-água', explode: [s * 14, 0, 0], spec: `Ø${f1(E.ombro.r * 2)} mm` });
    const P1 = [s * OMB.raiz, OMB.py, OMB.pz];
    const o = junta(R, `braco_${L}`, cintura, P1[0], P1[1] - T[1], P1[2], 'x', dq ? -6 : -30, dq ? 24 : 180, 260, `braço ${nl} (gira no ombro)`);
    R.juntas[`braco_${L}`].sinal = -1;                 // ângulo positivo levanta o braço pela frente
    add(R, pecaModelo(M('braco_' + L), plast(C.corpo), null, P1), o, 3, { nome: `Braço curvo ${nl} (lado de fora)`, imprimivel: true, material: PLA, explode: [s * 34, 0, 0], spec: `${f1(OMB.L)} mm pelo meio da curva` });
    add(R, pecaModelo(M('braco_lado_verde_' + L), plast(dq ? C.cava : 0x74b0a3), null, P1), o, 3, { nome: `Lado de dentro do braço ${nl}`, imprimivel: true, material: dq ? 'PLA marrom' : 'PLA verde-água', explode: [s * 24, 0, 0] });
    { const i = E.internos['braco_' + L], v = servoEM3(`Servo EM3 do braço ${nl}`);   // eixo para fora, cauda para baixo
      v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(s, 0, 0), new THREE.Vector3(0, 0, -s))); v.position.set(i.c[0] + s * i.t[0] / 2, P1[1] - T[1], P1[2]); add(R, v, cintura, 2, { explode: [s * 26, 0, 0] }); }
    if (dq) {
      add(R, pecaModelo(M('desgaste_ombro_' + L), tinta(0xb3a89c, 0.7), null, T), cintura, 1, { nome: `Pintura gasta na borda do ombro ${nl}`, categoria: 'casca', spec: 'acabamento' });
      add(R, pecaModelo(M('desgaste_braco_' + L), tinta(0xa89c90, 0.7), null, P1), o, 3, { nome: `Pintura gasta na emenda do braço ${nl}`, categoria: 'casca', spec: 'acabamento' });
      const prata = mat(0xd9d2ca, { metal: 0.55, rugosidade: 0.3 });
      add(R, pecaModelo(M('prata_ombro_' + L), prata, null, T), cintura, 1, { nome: `Filete prateado da boca do ombro ${nl}`, categoria: 'casca', spec: 'acabamento' });
      add(R, pecaModelo(M('prata_braco_' + L), prata, null, P1), o, 3, { nome: `Filete prateado da emenda do braço ${nl}`, categoria: 'casca', spec: 'acabamento' });
      const F = L === 'e'
        ? [['laranja_bico', 'Bocal da parafusadeira'], ['laranja_luva', 'Anel laranja do bocal'], ['marrom_gola', 'Anel marrom do bocal'], ['laranja_bloco', 'Corpo da parafusadeira'], ['laranja_barril', 'Motor da parafusadeira'], ['marrom_pescoco', 'Pescoço do motor'], ['laranja_punho', 'Cotovelo da parafusadeira'], ['marrom_placa1', 'Placa do motor'], ['preto_marcas', 'Letrinhas do motor (pintura)'], ['marrom_placa2', 'Placa do bocal'], ['marrom_placa3', 'Presilhas da parafusadeira']]
        : [['laranja_punho', 'Cotovelo da garra'], ['laranja_aro', 'Trava da junta'], ['laranja_antebraco', 'Antebraço da garra'], ['marrom_junta', 'Junta da garra'], ['laranja_garra', 'Garra'], ['marrom_mordente', 'Mordente da garra'], ['preto_simbolo', 'Símbolos do antebraço (pintura)']];
      for (const [n, nome] of F) add(R, pecaModelo(M(`ferramenta_${n}_${L}`), n[0] === 'p' ? tinta(0x2c160a, 0.8) : plast(n[0] === 'l' ? 0xec9200 : C.marrom), null, P1), o, 4, { nome, imprimivel: true, material: n[0] === 'l' ? 'PLA laranja' : 'PLA marrom', explode: [s * 46, 0, 22] });
    }
  }
  if (dq) {
    for (const [L, s] of lados) {
      add(R, pecaModelo(M('laranja_alca_' + L), plast(0xf09400), null, T), cintura, 4, { nome: `Alça do ombro ${L === 'e' ? 'esquerdo' : 'direito'}`, imprimivel: true, material: 'PLA laranja', explode: [s * 12, 22, 0] });
      add(R, pecaModelo(M('marrom_presilha_' + L), plast(0x33251e), null, T), cintura, 4, { nome: `Presilha da alça ${L === 'e' ? 'esquerda' : 'direita'}`, imprimivel: true, material: 'PLA marrom', explode: [s * 12, 26, 10] });
    }
    const gasto = tinta(0xa89c90, 0.7);
    add(R, pecaModelo(M('desgaste_gola'), gasto, null, T), cintura, 1, { nome: 'Pintura gasta na borda da gola', categoria: 'casca', spec: 'acabamento' });
    add(R, pecaModelo(M('prata_gola'), mat(0xd9d2ca, { metal: 0.55, rugosidade: 0.3 }), null, T), cintura, 1, { nome: 'Filete prateado da gola', categoria: 'casca', spec: 'acabamento' });
    add(R, pecaModelo(M('desgaste_base'), gasto), R.corpo, 1, { nome: 'Pintura gasta no aro da base', categoria: 'casca', spec: 'acabamento' });
    add(R, pecaModelo(M('vermelho_botao'), mat(0xd01212, { rugosidade: 0.3 }), null, T), cintura, 4, { nome: 'Botão vermelho da alça', imprimivel: true, material: 'PLA vermelho', explode: [-14, 10, 24], spec: 'Ø7,4 mm' });
    for (const n of [1, 2]) add(R, pecaModelo(M('preto_risco_' + n), tinta(0x2c160a, 0.8), null, T), cintura, 1, { nome: `Risco ${n} do peito (pintura)`, categoria: 'casca', spec: 'acabamento' });
  }
  // Por dentro: tamanhos reais e a posição que cabe na casca (modelagem/eilik_fiel/internos.py). Comprovado nos dados públicos: 4 servos EM3, bateria, placa, alto-falante e toques.
  const I = E.internos, noCorpo = (k, o, e, meta = {}) => add(R, pos(o, I[k].c[0], I[k].c[1] - T[1], I[k].c[2]), cintura, 2, { explode: e, ...meta });
  { const v = servoEM3('Servo EM3 da cintura'); v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -I.giro_cintura), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-I.giro_cintura, 0, 0))); v.position.set(0, I.cintura.c[1] - I.cintura.t[1] / 2 - T[1], 0); add(R, v, cintura, 2, { explode: [0, -26, 0] });
    const h = I.cintura.c[1] - I.cintura.t[1] / 2 - 2.4 - T[1]; add(R, pos(cilindro(5.5, 7.5, h, mat(0x26282c), 32), 0, h / 2 + T[1], 0), R.corpo, 1, { nome: 'Coluna do eixo da cintura (presa na base)', imprimivel: true, material: 'PLA preto', explode: [0, -22, 0], spec: `Ø15 × ${f1(h)} mm` }); }
  noCorpo('bateria', bateriaLipo(...I.bateria.t, 'Bateria LiPo', '3,7 V 450 mAh (~1,5 h de uso)'), [0, 0, -30]);
  noCorpo('placa', rot(placa(28, 32, 'Placa principal (MCU, modelo não divulgado)', CORES.pcb_verde, [[0, 0, 9, 9], [8, 9, 5, 5], [-8, -9, 6, 4]], 'proposta ROBOFICINA: ESP32-S3 (Wi-Fi + Bluetooth)'), Math.PI / 2, 0, 0), [0, 0, 30]);
  noCorpo('alto_falante', rot(altoFalante(16, 4, 'Alto-falante 3 W', '3 W, no fundo da casca de trás'), Math.PI / 2, 0, 0), [0, 0, -46]);
  add(R, pos(caixa(33, 26, 1.4, mat(0x1d1f22), 0.4), 0, 53 - T[1], -3.4), cintura, 2, { nome: 'Chassi preto que segura os servos', imprimivel: true, material: 'PLA preto', explode: [0, 0, -14], spec: '33 × 26 × 1,4 mm' });
  const toque = (nome, sensor, z, e) => { const o = add(R, pos(caixa(16, 14, 0.3, mat(CORES.cobre, { metal: 0.8 })), 0, 34 - T[1], z), cintura, 2, { nome, categoria: 'sensor', sensor, spec: 'fita de cobre colada por dentro da casca (capacitivo)', explode: e }); return o; };
  toque('Sensor de toque da barriga', 'barriga', 25.4, [0, 0, 40]); toque('Sensor de toque das costas', 'costas', -25.4, [0, 0, -56]);
  add(R, pecaModelo(M('sensor'), mat(0x1a1c1f, { rugosidade: 0.5 }), null, T), cintura, 4, { nome: 'Sensor infravermelho (pontinho da barriga)', categoria: 'sensor', spec: 'IR de presença, bem na frente do corpo', explode: [0, 10, 40] });
  // cabeça: gira separada do corpo
  const Y_CAB = 73.5, H0 = [0, Y_CAB, 0];
  const cab = junta(R, 'cabeca', cintura, 0, Y_CAB - E.hb, 0, 'y', -45, 45, 200, 'giro da cabeça');
  const cabM = add(R, pecaModelo(M('cabeca'), plast(C.corpo), null, H0), cab, 4, { nome: 'Cabeça (capacete)', imprimivel: true, material: `${PLA}, parede de 1,8 mm`, explode: [0, 45, 0], spec: '61 × 58 mm' });
  sensorToque(R, 'cabeca', [cabM]);
  add(R, pecaModelo(M('costas_cabeca'), plast(C.atras), null, H0), cab, 4, { nome: 'Tampa de trás da cabeça', imprimivel: true, material: PLA, explode: [0, 45, -30] });
  add(R, pecaModelo(M('viseira'), mat(0x0b0c0f, { rugosidade: 0.06, metal: 0.2 }), null, H0), cab, 4, { nome: 'Viseira preta oval (acrílico curvo)', categoria: 'casca', material: 'acrílico preto brilhante termoformado', explode: [0, 45, 25], spec: '47,6 × 38,3 mm' });
  if (dq) add(R, pecaModelo(M('desgaste_viseira'), tinta(0xa89c90, 0.7), null, H0), cab, 4, { nome: 'Pintura gasta em volta da viseira', categoria: 'casca', spec: 'acabamento' });
  if (dq) add(R, pecaModelo(M('viseira_beirada'), mat(0xe6c39a, { rugosidade: 0.5 }), null, H0), cab, 4, { nome: 'Beirada gasta da viseira (pintura)', categoria: 'casca', spec: 'acabamento' });
  add(R, pecaModelo(M('topete'), plast(C.topete), null, H0), cab, 4, { nome: dq ? 'Marca marrom do topo' : 'Topete verde-água', imprimivel: true, material: dq ? 'PLA marrom' : 'PLA verde-água', explode: [0, 70, 0] });
  for (const [L, s] of lados) {
    const nl = L === 'e' ? 'esquerda' : 'direita';
    add(R, pecaModelo(M('orelha_' + L), plast(C.orelha), null, H0), cab, 4, { nome: `Orelha ${nl} (concha)`, imprimivel: true, material: PLA, explode: [s * 25, 45, 0] });
    add(R, pecaModelo(M('orelha_miolo_' + L), plast(C.miolo), null, H0), cab, 4, { nome: `Fundo escuro da orelha ${nl}`, imprimivel: true, material: dq ? 'PLA marrom' : 'PLA cinza', explode: [s * 34, 45, 0] });
  }
  { const v = servoEM3('Servo EM3 da cabeça'); v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)));
    const base = I.cabeca.c[1] - I.cabeca.t[1] / 2; v.position.set(0, base - Y_CAB, 0); add(R, v, cab, 2, { explode: [0, 20, -30] });
    const h = base - 2.4 - 70; add(R, pos(cilindro(4, 4, h, mat(0x26282c), 28), 0, 70 + h / 2 - T[1], 0), cintura, 2, { nome: 'Eixo do pescoço (preso no corpo)', imprimivel: true, material: 'PLA preto', explode: [0, 30, 0], spec: `Ø8 × ${f1(h)} mm` });
    add(R, pos(caixa(...I.oled.t, mat(0x101418), 0.3), 0, I.oled.c[1] - Y_CAB, I.oled.c[2]), cab, 5, { nome: 'Painel OLED de 1,54" (vidro reto atrás da viseira)', categoria: 'tela', spec: '42 × 27,2 × 1,5 mm, montado de cabeça para baixo no original', explode: [0, 20, 30] });
    add(R, pos(caixa(18, 0.3, 14, mat(CORES.cobre, { metal: 0.8 })), 0, I.cabeca.c[1] + 14 - Y_CAB, -8), cab, 5, { nome: 'Sensor de toque da cabeça', categoria: 'sensor', sensor: 'cabeca', spec: 'fita de cobre embaixo do oval do topo', explode: [0, 62, 0] }); }
  // rosto: a imagem cobre a viseira inteira
  const roE = new Rosto(dq ? 'eilik_dq' : 'eilik', 512, 412); R.rostos.push(roE);
  const texE = new THREE.CanvasTexture(roE.canvas); texE.colorSpace = THREE.SRGBColorSpace;
  const telaCurva = new THREE.Mesh(telaDoEilik(), new THREE.MeshBasicMaterial({ map: texE, toneMapped: false }));
  telaCurva.position.y = -Y_CAB; telaCurva.userData.textura = texE;
  R.telas.push({ grupo: telaCurva, malha: telaCurva, textura: texE });
  add(R, telaCurva, cab, 5, { nome: 'Tela OLED do rosto (atrás da viseira)', categoria: 'tela', spec: 'OLED 1,54" 128×64 (SSD1309)', explode: [0, 0, 45] });
  R.capacidades = [
    ['carinho', 'Carinho na cabeça: fica feliz', 'v05 7:01'],
    ['barriga', 'Toque na barriga: cócegas', 'v05 7:01'],
    ['costas', 'Toque nas costas: relaxa', 'v05 7:01'],
    ['sacudir', 'Fica bravo se for sacudido', 'v05 7:10'],
    ['levantar', 'Morre de medo de altura quando tirado da mesa', 'v05 7:10'],
    ['dupla', 'Dois Eiliks conversam e brigam sozinhos', 'v05 7:15; v10 1:25'],
    ['rir', 'Gargalhada (olhinhos fechados e boca aberta)', 'foto do doug'],
    ['dancar', 'Dança', 'v10 1:25'],
    ['jogo', 'Minijogos', 'v10 1:25'],
    ['tedio', 'Parado, ele se entretém sozinho', 'v10 1:25'],
    ['humor', 'Dias bons e dias ranzinzas (humor muda)', 'v05 7:05; v10'],
    ['ouvir', 'Fica atento quando alguém fala perto', 'v10 1:25'],
    ['dormir', 'Dormir', 'loja Energize Lab'],
  ];
  R.passos = [
    ['Imprimir', 'Base, corpo, encaixes dos ombros, capacete, tampa de trás, topete, orelhas e braços (o corpo e a cabeça são cascas de 1,8 mm). A gola é pintura. Viseira em acrílico termoformado.'],
    ['Servos', 'Servo da cintura preso na base (eixo para cima); servo da cabeça no alto do corpo; um servo em cada ombro, com o eixo de lado.'],
    ['Eletrônica', 'Bateria 450 mAh nas costas, placa principal na frente, pads de toque por dentro da barriga e das costas, alto-falante embaixo, IR no pontinho da barriga.'],
    ['Braços', 'Cole o lado de dentro no lado de fora e encaixe cada braço no eixo do servo do ombro.'],
    ['Cabeça', 'Tela OLED atrás da viseira; pad de toque no topo; orelhas nos lados.'],
    ['Fechar', 'Encaixe a cabeça no servo do pescoço e feche a tampa de trás.'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\' + pasta;
  return R;
}

// ================================================================ 3. AIBI Pocket (Living.AI)

// ================================================================ 6. BMO caseiro (Bren Poly, be-more-agent)
function bmo(v = 'bren') {
  // v = 'bren' (BMO do Bren Poly, v07/v08) ou 'brux' (BMO portátil do Brux, v09: caixa funda com mini PC e tela quase quadrada)
  const BRUX = v === 'brux';
  // v2 (17/11): casca do SCAN3D pela ficha modelagem\ficha_bmo.py: caixa + TAMPA da frente presa por ímãs, janela da tela,
  // botões, letras BMO em relevo por fora, ventilação, tampa traseira; braços e pernas com eixo de servo (versão que anda,
  // pedida pelo doug). Olhos abertos por padrão.
  const R = novoRobo('bmo', {
    nome: 'BMO (caseiro do Bren Poly)', fabricante: 'Bren Poly (projeto aberto)', tipo: 'caseiro',
    medidas: { l: 150, p: 82, a: 190, peso: 780, fonte: 'tela Freenove 5" (121×76 mm) + proporção dos quadros do v07' },
    locomocao: 'fixo', estiloRosto: 'bmo', voz: 'bmo', personalidade: 'brincalhao',
    resumo: 'Caixa verde-água impressa em 3D com tampa da frente presa por 16 ímãs, Raspberry Pi 5, tela 5", câmera, microfone e alto-falante USB, botões de videogame (placa própria com Feather 32u4). Nesta versão: braços e pernas com servo.',
    licenca: 'código MIT; caixa e STL originais CC BY-NC-SA 4.0 (só uso não comercial)',
  });
  const M = n => `/modelos/${BRUX ? 'bmo_brux' : 'bmo'}/${n}.visor.json`;
  const plast = c => mat(c, { rugosidade: 0.72 });
  const corpo = add(R, pecaModelo(M('caixa'), plast(0x3bb8a5)), R.corpo, 1, { nome: 'Caixa principal (corpo)', imprimivel: true, material: 'PLA oca 2 mm (lixa, massa, primer, tinta verde-água, verniz fosco)', explode: [0, 0, -50], spec: BRUX ? '150 × 180 × 128 mm (funda: mini PC dentro)' : '150 × 190 × 66 mm' });
  sensorToque(R, 'cabeca', [corpo]);
  add(R, pecaModelo(M('letras_bmo'), plast(0x1d3b35)), R.corpo, 1, { nome: 'Letras "BMO" em relevo (lateral direita)', imprimivel: true, material: 'PLA, pintadas', explode: [20, 0, 0] });
  const frente = add(R, pecaModelo(M('tampa_frente'), plast(0x52cdb8)), R.corpo, 5, { nome: 'Tampa da frente (encaixe por 16 ímãs)', imprimivel: true, material: 'PLA verde-água oca 1,8 mm', explode: [0, 0, 70], spec: '141,6 × 181,6 × 10 mm' });
  sensorToque(R, 'barriga', [frente]);
  add(R, pecaModelo(M('tampa_traseira'), plast(0x3bb8a5)), R.corpo, 7, { nome: 'Tampa traseira deslizante (troca por suporte de bateria)', imprimivel: true, explode: [0, 0, -60] });
  const bt = (n, cor, nome, sens) => { const g = add(R, pecaModelo(M(n), mat(cor, { rugosidade: 0.45 })), R.corpo, 6, { nome, imprimivel: true, material: 'PLA colorido', explode: [0, 0, 95] }); if (sens) sensorToque(R, sens, [g]); return g; };
  bt('botao_dpad', 0xf2d33a, 'Direcional amarelo (D-pad)', 'botao_dpad');
  bt('botao_triangulo', 0x2f6fd8, 'Botão triângulo azul', 'botao_triangulo');
  bt('botao_verde', 0x2fae4a, 'Botão redondo verde', 'botao_verde');
  bt('botao_vermelho', 0xd8343e, 'Botão vermelho grande', 'botao_vermelho');
  add(R, pecaModelo(M('led_verde'), mat(0x2f7a46, { emissivo: 0x1f5a30, brilho: 0.8 })), R.corpo, 5, { nome: 'LED verde', categoria: 'eletronica', spec: 'LED 3 mm', explode: [0, 0, 80] });
  add(R, pecaModelo(M('portas_usb'), mat(0x18191b)), R.corpo, 5, { nome: 'Portas USB da frente', categoria: 'eletronica', spec: 'extensão USB (porta 3 do Pi dividida em 2)', explode: [0, -10, 85] });
  // tela 5" na janela da tampa
  const [tw, th, ty] = BRUX ? [98, 80, 128] : [114, 68, 134];
  const ro = new Rosto(BRUX ? 'bmo_brux' : 'bmo', 640, Math.round(640 * th / tw)); R.rostos.push(ro);
  const tex = new THREE.CanvasTexture(ro.canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  tl.position.set(0, ty, 33.4); tl.userData.textura = tex; R.telas.push({ grupo: tl, malha: tl, textura: tex });
  add(R, tl, R.corpo, 4, BRUX ? { nome: 'Tela 1200×980 90 Hz (rosto e jogos)', categoria: 'tela', spec: 'IPS ~5" quase quadrada, eDP', explode: [0, 0, 55] } : { nome: 'Tela Freenove 5" (rosto)', categoria: 'tela', spec: 'IPS 5" 800×480, toque, DSI', explode: [0, 0, 55] });
  // braços e pernas com servo
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd';
    const om = [lado * 78, 96, -4];
    const o = junta(R, `braco_${L}`, R.corpo, ...om, 'x', -70, 70, 160, `braço ${L} (servo no ombro)`);
    add(R, pecaModelo(M('braco_' + L), plast(0x2f9fa8), null, om), o, 8, { nome: `Braço ${L === 'e' ? 'esquerdo' : 'direito'} (com eixo de servo)`, imprimivel: true, material: 'PLA ou TPU (camada de borracha)', explode: [lado * 40, 0, 0] });
    add(R, pos(servo(`Servo do ombro ${L}`, CORES.servo_preto, 'MG90S metálico'), -lado * 10, 0, 0), o, 2, null).scale.setScalar(0.7);
    const qd = [lado * 34, 14, 10];
    const q = junta(R, `perna_${L}`, R.corpo, ...qd, 'x', -40, 40, 160, `perna ${L} (servo do quadril)`);
    add(R, pecaModelo(M('perna_' + L), plast(0x2f9fa8), null, qd), q, 8, { nome: `Perna ${L === 'e' ? 'esquerda' : 'direita'} (com eixo de servo)`, imprimivel: true, material: 'PLA + sola de borracha', explode: [lado * 20, -15, 30] });
    add(R, pos(servo(`Servo do quadril ${L}`, CORES.servo_preto, 'MG996R (aguenta o peso de 780 g)'), 0, 8, -10), q, 2, null).scale.setScalar(0.8);
  }
  if (BRUX) {
    // por dentro (v09): placa de mini PC i7-1280P com cooler, bateria 5,4 Ah, conversor de tensão, alto-falante, placa de botões
    add(R, pos(rot(placa(120, 90, 'Placa-mãe de mini PC Intel i7-1280P + Iris Xe, 32 GB', CORES.pcb_verde, [[-20, 10, 30, 30, 3, 0x777b80], [30, -20, 24, 16]], '14 núcleos até 4,8 GHz (v09 0:20)'), 0, 0, Math.PI / 2), -4, 96, -40), R.corpo, 2, { explode: [-40, 0, -40] });
    add(R, pos(caixa(70, 70, 22, 0x2a2c30, 6), 30, 96, -40), R.corpo, 2, { nome: 'Cooler do processador (ventoinha)', categoria: 'eletronica', spec: 'ventoinha 5 V do mini PC', explode: [40, 0, -40] });
    add(R, pos(bateriaLipo(110, 20, 60, 'Bateria 5,4 Ah', '3 células, com placa de proteção (v09)'), 0, 36, -60), R.corpo, 2, { explode: [0, -40, -60] });
    add(R, pos(placa(40, 22, 'Conversor de tensão (volt converter)', CORES.pcb_azul, [[0, 0, 12, 12, 6]], 'step-down para a tela e botões (v09 q_0048)'), 50, 40, -20), R.corpo, 3, { explode: [40, -20, 0] });
    add(R, pos(rot(placa(110, 70, 'Placa dos botões (controle USB)', CORES.pcb_verde, [[-38, -10, 6, 6, 3.5], [22, -18, 6, 6, 3.5], [48, -10, 6, 6, 3.5], [32, 14, 6, 6, 3.5]], 'Arduino Pro Micro como controle HID'), Math.PI / 2, 0, 0), 0, 50, 20), R.corpo, 3, { explode: [0, -10, 60] });
    add(R, pos(rot(altoFalante(28, 10, 'Alto-falante', 'ligado na saída de som da placa'), 0, 0, Math.PI / 2), -66, 66, -20), R.corpo, 3, { explode: [-40, 0, 0] });
    for (let i = 0; i < 16; i++) { const x = (i % 4 - 1.5) * 44, y = 18 + Math.floor(i / 4) * 48; add(R, pos(rot(ima(5, 2), Math.PI / 2, 0, 0), x, y, 26), R.corpo, 5, null).userData.peca.explode = [x * 0.2, 0, 45]; }
    return R;
  }
  // por dentro: Pi 5, NVMe, UPS, câmera, Feather 32u4, microfone e alto-falante USB, ímãs, parafusos
  const pi = add(R, pos(placa(85, 56, 'Raspberry Pi 5 (16 GB) com cooler ativo', CORES.pcb_verde, [[-8, 0, 15, 15, 1.6], [20, -10, 10, 8], [25, 18, 18, 12, 7, 0x777b80], [-30, 0, 20, 16, 9, 0xb0b4b9]], 'BCM2712 4×A76 2,4 GHz, 16 GB'), 0, 100, -12), R.corpo, 2, { explode: [0, 0, -30] });
  pi.rotation.x = Math.PI / 2;
  add(R, pos(rot(placa(85, 56, 'Pimoroni NVMe Base Duo + SSD', CORES.pcb_preto, [[0, 10, 60, 18, 2, 0x222244]], '2 portas M.2 (SSD + acelerador de IA)'), Math.PI / 2, 0, 0), 0, 100, -24), R.corpo, 2, { explode: [0, 0, -45] });
  add(R, pos(rot(placa(85, 56, 'Geekworm X1203 (UPS 5 V)', CORES.pcb_preto, [[-20, 0, 18, 18]], 'mantém o Pi ligado na bateria'), Math.PI / 2, 0, 0), 0, 100, -33), R.corpo, 2, { explode: [0, 0, -60] });
  add(R, pos(bateriaLipo(65, 18, 18, 'Bateria de lítio', '3,7 V (célula 18650/21700 no UPS)'), 0, 40, -20), R.corpo, 2, { explode: [0, -30, -40] });
  add(R, pos(rot(camera('Câmera Raspberry Pi v2', 'Sony IMX219 8 MP', 25), Math.PI / 2, 0, 0), 0, 172, 22), R.corpo, 3, { explode: [0, 30, 40] });
  add(R, pos(rot(placa(51, 23, 'Adafruit Feather 32u4 Basic Proto (vira teclado USB)', CORES.pcb_preto, [[0, 0, 7, 7]], 'ATmega32u4: botões viram teclas'), Math.PI / 2, 0, 0), 0, 46, 22), R.corpo, 3, { explode: [0, -10, 50] });
  add(R, pos(rot(placa(110, 70, 'Placa dos botões (KiCad, 7 chaves 6 mm)', CORES.pcb_verde, [[-38, -10, 6, 6, 3.5], [22, -18, 6, 6, 3.5], [48, -10, 6, 6, 3.5], [32, 14, 6, 6, 3.5], [-38, 2, 6, 6, 3.5], [-50, -10, 6, 6, 3.5], [-26, -10, 6, 6, 3.5]], 'PCB própria, parafusos M2,5 com porca'), Math.PI / 2, 0, 0), 0, 50, 27), R.corpo, 3, { explode: [0, -20, 60] });
  add(R, pos(caixa(14, 22, 6, 0x111111, 2), 55, 170, 10), R.corpo, 3, { nome: 'Microfone USB', categoria: 'sensor', spec: 'mini USB', explode: [20, 30, 0] });
  add(R, pos(rot(altoFalante(28, 10, 'Alto-falante USB', 'mini USB 2.0'), 0, 0, Math.PI / 2), -66, 66, 0), R.corpo, 3, { explode: [-40, 0, 0] });
  for (let i = 0; i < 16; i++) { const x = (i % 4 - 1.5) * 44, y = 18 + Math.floor(i / 4) * 52; add(R, pos(rot(ima(5, 2), Math.PI / 2, 0, 0), x, y, 26), R.corpo, 5, null).userData.peca.explode = [x * 0.2, 0, 45]; }
  for (const [x, y] of [[-50, 30], [50, 30], [-50, 72], [50, 72]]) {
    add(R, pos(rot(parafuso(2.5, 10), -Math.PI / 2, 0, 0), x, y, 25), R.corpo, 3, null).userData.peca.explode = [0, 0, 110];
    add(R, pos(rot(porca(2.5), Math.PI / 2, 0, 0), x, y, 14.5), R.corpo, 3, null).userData.peca.explode = [0, 0, 40];
  }
  R.capacidades = [
    ['acordar_bmo', 'Acorda com "Ei, BMO" (palavra de despertar) ou com o botão', 'v07 7:15'],
    ['estados', 'Rosto diferente em cada estado: esperando, ouvindo, pensando, falando', 'v07 7:15; README'],
    ['frases_espera', 'Frases curtas de espera sorteadas ("Já vou", "Deixa eu ver")', 'v07 11:40'],
    ['conversa', 'Conversa e responde (no original, Gemma local; aqui o grafo do programa)', 'v07 9:00'],
    ['poema', 'Escreve um poeminha', 'v07 19:20'],
    ['ver', '"O que você vê?": tira foto e descreve', 'v07 20:30'],
    ['pesquisa', 'Pesquisa notícias (no original, DuckDuckGo; aqui só sem internet)', 'v07 20:00'],
    ['botoes', 'Botões funcionam como controle de videogame', 'v07 21:20'],
    ['jogar', 'Joga videogame', 'v07 21:30; v09'],
    ['poses', 'Braços e pernas (com servo nesta versão)', 'v07 5:30 + pedido do doug'],
    ['andar_bmo', 'Andar mexendo pernas e braços (versão do doug)', 'pedido do doug 17/11'],
    ['voz_bmo', 'Voz própria afinada (Piper treinado com 500 frases)', 'v08 1:22'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\bmo';
  R.passos = [
    ['Medir e desenhar', 'Meça tela, câmera e portas; desenhe a placa de botões no KiCad e a caixa no Blender (o próprio modelo 3D da PCB serve de referência).'],
    ['Imprimir e pintar', 'Imprima caixa, frente, braços, pernas, botões e tampa; lixe, aplique massa e primer, lixe fino, pinte de verde-água e passe verniz fosco.'],
    ['Pi e acessórios', 'Raspberry Pi 5 com NVMe Base Duo (SSD) e UPS X1203 + bateria; microfone e alto-falante USB nas portas do Pi.'],
    ['Tela e câmera', 'Tela Freenove 5" (cabo DSI) atrás da janela da frente; câmera v2 no furo de cima.'],
    ['Botões', 'Feather 32u4 encaixado na placa de botões; 7 chaves de 6 mm; placa presa com parafusos e porcas.'],
    ['Frente', 'Cole os 16 ímãs (5×2 mm) na caixa e na frente: a frente fecha por ímã.'],
    ['Tampa', 'Tampa traseira deslizante (dá para trocar por um suporte de bateria).'],
    ['Braços e pernas', 'Encaixe braços e pernas pelos pinos (dá para trocar de pose).'],
  ];
  return R;
}

// ================================================================ 6b. BMO do Bren Poly — MODELO OFICIAL ABERTO (01/12/2026)
// Geometria: os 15 STL do criador (Printables 1582055, CC BY-NC) convertidos para o programa (web/modelos/bmo_oficial, ver LEIA-ME.txt):
// corpo 140 × 178 × 60 mm, placa da frente com janela de tela 109 × 65 mm, botões, letras BMO, tampa de trás, braços e pernas com pino.
// Rostos: PNG do repositório be-more-agent (MIT). Lógica do agente: web/bmo_agente.js (porte do agent.py, MIT). Antes (17/11) eu tinha estimado
// 150 × 190 mm pelos quadros do vídeo: 7% grande e com os botões fora do lugar; as posições abaixo vêm das medidas do STL real.
// 06/12: tinta "spackle" do BMO do Bren Poly. 13/12: grãos ancorados à peça, não ao mundo; não deslizam quando o robô gira.
function materialManchado(cor, plano = false) {
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.82, metalness: 0.0, flatShading: plano });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm;\nfloat hg(vec3 q){ return fract(sin(dot(floor(q), vec3(12.9898,78.233,37.719))) * 43758.5453); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n{ float g = hg(vPm * 1.6) * 0.6 + hg(vPm * 0.45) * 0.4; diffuseColor.rgb *= 0.90 + 0.18 * g; }');
  };
  m.customProgramCacheKey = () => 'bmo-spackle-local-v2';
  return m;
}
function bmoOficial() {
  const R = novoRobo('bmo', {
    nome: 'BMO (Bren Poly — modelo aberto)', fabricante: 'Bren Poly (projeto aberto: STL, PCB e código)', tipo: 'caseiro',
    medidas: { l: 140, p: 64, a: 187, peso: 780, fonte: 'STL do criador (Printables 1582055): largura e profundidade nominais da carcaça; altura com pernas; peso estimado' },
    envelope: { l: 221.4, p: 85.51, a: 186.98, fonte: 'Limites das 13 malhas oficiais em pose neutra (_medidas.json), sem eletrônica adicional ou movimento' },
    locomocao: 'fixo', estiloRosto: 'bmo_oficial', voz: 'bmo', personalidade: 'brincalhao',
    resumo: 'BMO de Hora de Aventura como agente de IA que roda 100% local num Raspberry Pi 5: caixa impressa em 3D com frente presa por 16 ímãs, tela 5", câmera, microfone e alto-falante USB, botões de videogame numa placa própria com Feather 32u4. Palavra de despertar, Whisper, Gemma 3 e Moondream (Ollama), voz Piper. Nesta versão: braços e pernas com servo.',
    licenca: 'código do agente: MIT (brenpoly). Caixa, STL e PCB: CC BY-NC (Printables; o README do GitHub diz BY-NC-SA 4.0): só uso não comercial e com crédito. Personagem BMO © Cartoon Network / Warner Bros. Discovery (projeto de fã).',
  });
  R.quadrisExperimentais = true;
  // Medidas dos anéis reais: pino e furo coincidem nominalmente; não há folga de giro certificada.
  R.encaixeQuadril = { eixoOriginal: 'y', centroE: [-35, -5.577], centroD: [35, -5.577], diametroPino: 5, diametroFuro: 5, folgaDiametral: 0, eixoSimulado: 'x', nota: 'Pino vertical original; articulação horizontal é uma proposta experimental. Não é encaixe motorizado homologado.' };
  R.apoioMesa = () => apoioBMO(R.juntas);
  const M = n => `/modelos/bmo_oficial/${n}.visor.json`;
  const plast = c => mat(c, { rugosidade: 0.72 });
  // A placa frontal é uma peça rígida e plana. O carregador comum calcula
  // normais suaves para os STL, o que arredondava visualmente a tampa e fazia
  // o BMO parecer "derretido". Flat shading preserva os planos e contornos do
  // Faceplate_BMO.stl sem substituir nem deformar o modelo oficial.
  const TEAL = 0x2fb09b, AZUL = 0x2a93cc;
  const teal = materialManchado(TEAL);
  const corpo = add(R, pecaModelo(M('corpo'), teal), R.corpo, 1, { nome: 'Corpo (Body_BMO.stl)', imprimivel: true, material: 'PLA oca; lixa, massa, primer, tinta verde-água e verniz fosco', explode: [0, 0, -50], spec: '140 × 178 × 60 mm, 5 ventilações, furos do alto-falante, furos dos pinos e dos 16 ímãs' });
  sensorToque(R, 'cabeca', [corpo]);
  add(R, pecaModelo(M('letras_bmo'), plast(0x1a1c1e)), R.corpo, 1, { nome: 'Letras "BMO" em relevo (Text_BMO.stl, lateral direita)', imprimivel: true, auditoriaSTL: 'Pendente: 1 aresta aberta e 3 não manifold na malha do visor.', material: 'PLA preto', explode: [20, 0, 0], spec: '4 × 98 × 32 mm' });
  const frente = add(R, pecaModelo(M('placa_frente'), materialManchado(TEAL, true)), R.corpo, 5, { nome: 'Placa da frente (Faceplate_BMO.stl)', imprimivel: true, auditoriaSTL: 'Pendente: 30 arestas abertas, 40 não manifold e 3 faces frontais invertidas na malha do visor.', material: 'PLA verde-água; planos e arestas rígidos preservados', explode: [0, 0, 70], spec: '140 × 178 × 16,5 mm; janela 109 × 65 mm, fenda do cartucho, 2 USB, LED, 4 botões; presa por 16 ímãs' });
  sensorToque(R, 'barriga', [frente]);
  add(R, pecaModelo(M('tampa_moldura'), teal), R.corpo, 7, { nome: 'Moldura da escotilha de trás (HatchFrame_BMO.stl)', imprimivel: true, material: 'PLA', explode: [0, 0, -60], spec: '112 × 72 × 7 mm' });
  add(R, pecaModelo(M('tampa_porta'), plast(0x42c2ad)), R.corpo, 7, { nome: 'Porta deslizante da escotilha (HatchDoor_BMO.stl)', imprimivel: true, material: 'PLA (dá para trocar por suporte de bateria)', explode: [0, 0, -75], spec: '106 × 66 × 3 mm' });
  const bt = (n, cor, nome, spec, sens) => { const g = add(R, pecaModelo(M(n), mat(cor, { rugosidade: 0.45 })), R.corpo, 6, { nome, imprimivel: true, material: 'PLA colorido', explode: [0, 0, 95], spec }); if (sens) sensorToque(R, sens, [g]); return g; };
  bt('botao_dpad', 0xf2d33a, 'Direcional amarelo (DPad_BMO.stl)', '26 × 26 mm', 'botao_dpad');
  bt('botao_triangulo', 0x2f6fd8, 'Botão triângulo azul (ButtonTriangle_BMO.stl)', '16 × 14 mm', 'botao_triangulo');
  bt('botao_verde', 0x2fae4a, 'Botão redondo verde (ButtonCircle_BMO.stl)', 'Ø12,5 mm', 'botao_verde');
  bt('botao_vermelho', 0xd8343e, 'Botão vermelho grande (ButtonBigCircle_BMO.stl)', 'Ø20 mm', 'botao_vermelho');
  // furos da frente (medidos no STL): fenda do cartucho, LED e as duas portas USB aparecem escuros, como na foto
  add(R, pos(caixa(66.8, 7.8, 2, 0x0b0c0d, 1.5), -16.9, 86.1, 23.2), R.corpo, 5, { nome: 'Fenda do cartucho (só visual)', categoria: 'casca', explode: [0, 0, 80], spec: '67 × 8 mm' });
  add(R, pos(rot(cilindro(3.6, 3.6, 2, mat(0x1f4d2a, { emissivo: 0x1f5a30, brilho: 0.6 }), 16), Math.PI / 2, 0, 0), 38.6, 86.1, 23.4), R.corpo, 5, { nome: 'LED verde (furo Ø7,2 mm)', categoria: 'eletronica', spec: 'LED 3 mm no furo da frente', explode: [0, 0, 80] });
  for (const x of [-41.5, -21.5]) add(R, pos(caixa(15.5, 8.5, 8, 0x18191b, 0.8), x, 25, 20), R.corpo, 5, { nome: 'Porta USB da frente', categoria: 'eletronica', spec: 'extensão USB para o Pi (15,5 × 8,5 mm no furo)', explode: [0, -10, 85] });
  // tela 5" na janela: 109,2 × 65,2 mm no centro (-0,1; 136,9), rostos PNG do criador
  const ro = new Rosto('bmo_oficial', 800, 480); R.rostos.push(ro);
  const tex = new THREE.CanvasTexture(ro.canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(109.2, 65.2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  tl.position.set(-0.1, 136.9, 25.3); tl.userData.textura = tex; R.telas.push({ grupo: tl, malha: tl, textura: tex });
  add(R, tl, R.corpo, 4, { nome: 'Tela Freenove 5" (rosto)', categoria: 'tela', spec: 'IPS 5" 800×480, toque, DSI; mostra os rostos do be-more-agent e as caras da série', explode: [0, 0, 55] });
  // vidro da tela: lâmina transparente com reflexo diagonal suave (as folhas do doug mostram a tela como vidro, com degradê e brilho)
  const cvB = document.createElement('canvas'); cvB.width = 256; cvB.height = 160; { const g = cvB.getContext('2d'); const gr = g.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, 'rgba(255,255,255,0.30)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.05)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 160); }
  const vidro = new THREE.Mesh(new THREE.PlaneGeometry(109.2, 65.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cvB), transparent: true, depthWrite: false, toneMapped: false }));
  vidro.position.set(-0.1, 136.9, 25.8);
  add(R, vidro, R.corpo, 4, { nome: 'Vidro da tela (reflexo)', categoria: 'casca', spec: 'lâmina de acrílico 1 mm sobre a tela', explode: [0, 0, 62] });
  // braços (pino de 5 mm no lado do corpo, eixo em x) e pernas (pino de baixo), azuis como na foto; servos nesta versão
  for (const lado of [-1, 1]) {
    const L = lado < 0 ? 'e' : 'd';
    const om = [lado * 70, 48.1, -6.9];
    // Limite experimental reduzido: auditoria do corpo em passos de 5° sem cruzamentos transversais em [-35,35].
    const o = junta(R, `braco_${L}`, R.corpo, ...om, 'x', -35, 35, 160, `braço ${L} (servo no ombro; faixa experimental ±35°)`);
    add(R, pecaModelo(M('braco_' + L), plast(AZUL), null, om), o, 8, { nome: `Braço ${L === 'e' ? 'esquerdo' : 'direito'} (Arms_BMO.stl, com pino)`, imprimivel: true, material: 'PLA azul ou TPU', explode: [lado * 40, 0, 0], spec: '46 × 45 × 24 mm cada; pino Ø5 mm no furo do corpo' });
    add(R, pos(rot(servo(`Servo do ombro ${L}`, CORES.servo_preto, 'MG90S metálico (nesta versão com servo; o original é só encaixe)'), 0, 0, -lado * Math.PI / 2), -lado * 24, 0, 0), o, 2, null);
    const qd = [lado * 40, 12, 0];
    const q = junta(R, `perna_${L}`, R.corpo, ...qd, 'x', -40, 40, 160, `perna ${L} (servo do quadril; simulação experimental, interferências pendentes)`);
    add(R, pecaModelo(M('perna_' + L), plast(AZUL), null, qd), q, 8, { nome: `Perna ${L === 'e' ? 'esquerda' : 'direita'} (Legs_BMO.stl, com pino)`, imprimivel: true, auditoriaSTL: L === 'd' ? 'Pendente: 1 face duplicada e 1 aresta não manifold na malha do visor.' : undefined, material: 'PLA azul + sola de borracha', explode: [lado * 20, -15, 30], spec: '22 × 23 × 69 mm cada' });
    add(R, pos(servo(`Servo do quadril ${L}`, CORES.servo_preto, 'MG996R (proposta; torque, suporte e folga precisam de validação)'), 0, 14, -8), q, 2, null).scale.setScalar(0.8);
  }
  // por dentro (lista de materiais do vídeo e do Printables): Pi 5, NVMe Base Duo, UPS X1203, bateria, câmera v2, Feather 32u4, PCB própria, 7 chaves, mic, alto-falante, 16 ímãs
  const pi = add(R, pos(placa(85, 56, 'Raspberry Pi 5 (16 GB) com cooler ativo', CORES.pcb_verde, [[-8, 0, 15, 15, 1.6], [20, -10, 10, 8], [25, 18, 18, 12, 7, 0x777b80], [-30, 0, 20, 16, 9, 0xb0b4b9]], 'BCM2712 4×A76 2,4 GHz, 16 GB; presa nos furos da tela'), 0, 128, 0), R.corpo, 2, { explode: [0, 0, -30] });
  pi.rotation.x = Math.PI / 2;
  add(R, pos(rot(placa(85, 56, 'Pimoroni NVMe Base Duo + SSD', CORES.pcb_preto, [[0, 10, 60, 18, 2, 0x222244]], '2 portas M.2 (SSD + acelerador de IA)'), Math.PI / 2, 0, 0), 0, 128, -12), R.corpo, 2, { explode: [0, 0, -45] });
  add(R, pos(rot(placa(85, 56, 'Geekworm X1203 (UPS 5 V)', CORES.pcb_preto, [[-20, 0, 18, 18]], 'mantém o Pi ligado na bateria'), Math.PI / 2, 0, 0), 0, 128, -22), R.corpo, 2, { explode: [0, 0, -60] });
  add(R, pos(bateriaLipo(65, 18, 18, 'Bateria de lítio', '3,7 V (célula 18650/21700 no UPS)'), 0, 40, -22), R.corpo, 2, { explode: [0, -30, -40] });
  add(R, pos(rot(camera('Câmera Raspberry Pi v2', 'Sony IMX219 8 MP (no STL oficial não há furo na frente: posição atrás da moldura, a confirmar)', 25), Math.PI / 2, 0, 0), 0, 168, 12), R.corpo, 3, { explode: [0, 30, 40] });
  add(R, pos(rot(placa(51, 23, 'Adafruit Feather 32u4 Basic Proto (vira teclado USB)', CORES.pcb_preto, [[0, 0, 7, 7]], 'ATmega32u4: botões viram teclas'), Math.PI / 2, 0, 0), 0, 36, 12), R.corpo, 3, { explode: [0, -10, 50] });
  add(R, pos(rot(placa(110, 70, 'Placa dos botões (KiCad, 7 chaves 6 mm; Gerber no Printables)', CORES.pcb_verde, [[-35, 10, 6, 6, 3.5], [18, 16, 6, 6, 3.5], [47, 8, 6, 6, 3.5], [24, -12, 6, 6, 3.5], [-35, -2, 6, 6, 3.5], [-47, 10, 6, 6, 3.5], [-24, 10, 6, 6, 3.5]], 'PCB própria, parafusos M2,5 com porca'), Math.PI / 2, 0, 0), 0, 48, 13), R.corpo, 3, { explode: [0, -20, 60] });
  add(R, pos(caixa(14, 22, 6, 0x111111, 2), 55, 170, 10), R.corpo, 3, { nome: 'Microfone USB', categoria: 'sensor', spec: 'mini USB', explode: [20, 30, 0] });
  add(R, pos(rot(altoFalante(28, 10, 'Alto-falante USB', 'mini USB 2.0, atrás dos furinhos da lateral'), 0, 0, Math.PI / 2), -66, 66, 0), R.corpo, 3, { explode: [-40, 0, 0] });
  for (let i = 0; i < 16; i++) { const x = (i % 4 - 1.5) * 42, y = 24 + Math.floor(i / 4) * 46; add(R, pos(rot(ima(5, 2), Math.PI / 2, 0, 0), x, y, 11), R.corpo, 5, null).userData.peca.explode = [x * 0.2, 0, 45]; }
  for (const [x, y] of [[-50, 20], [50, 20], [-50, 62], [50, 62]]) {
    add(R, pos(rot(parafuso(2.5, 10), -Math.PI / 2, 0, 0), x, y, 20), R.corpo, 3, null).userData.peca.explode = [0, 0, 110];
    add(R, pos(rot(porca(2.5), Math.PI / 2, 0, 0), x, y, 11.5), R.corpo, 3, null).userData.peca.explode = [0, 0, 40];
  }
  R.capacidades = [
    ['acordar_bmo', 'Acorda com a palavra de despertar (OpenWakeWord, "Hey BMO") ou com o botão Enter', 'v07 6:20; agent.py'],
    ['estados', 'Rosto diferente em cada estado: esperando, ouvindo, pensando, falando, erro, olhando, carregando (PNG do criador)', 'agent.py BotStates; faces/'],
    ['frases_espera', 'Frases curtas de espera sorteadas ("Já vou", "Deixa eu ver")', 'v07 11:00; sounds/'],
    ['conversa', 'Conversa e responde (no original, Gemma 3 local via Ollama; aqui o grafo do programa)', 'v07 7:00'],
    ['poema', 'Escreve um poeminha', 'v07 16:30'],
    ['ver', '"O que você vê?": tira foto e descreve (Moondream)', 'v07 17:40'],
    ['pesquisa', 'Pesquisa notícias (DuckDuckGo no original; aqui só quando houver internet)', 'v07 17:13; agent.py search_web'],
    ['botoes', 'Botões funcionam como controle de videogame (Feather 32u4 manda teclas)', 'v07 19:00'],
    ['jogar', 'Joga videogame', 'v07 19:09; v09'],
    ['poses', 'Braços e pernas (com servo nesta versão; no original encaixam por pino e trocam de pose)', 'v07 3:46'],
    ['andar_bmo', 'Demonstração de marcha com braços; pernas em posição neutra', 'auditoria geométrica 13/12'],
    ['andar_bmo_experimental', 'Teste experimental da marcha com pernas e braços — interferências conhecidas nos quadris', 'pedido do doug 17/11; auditoria 13/12'],
    ['voz_bmo', 'Voz própria afinada (Piper treinado com 500 frases)', 'v08 1:22'],
  ];
  R.stlFicha = 'SAIDA\\STL_impressao\\bmo_oficial';
  R.passos = [
    ['Medir e desenhar', 'Meça tela, câmera e portas; faça mock-ups 2D, a placa de botões no KiCad (envie o Gerber para fabricar) e a caixa no Blender usando o modelo 3D da PCB como referência.'],
    ['Imprimir', 'Imprima Body, Faceplate, botões, letras, Arms, Legs e a escotilha (Printables 1582055); a caixa cabe na mesa de uma impressora pequena. Pode precisar de reimpressões para o encaixe.'],
    ['Acabamento', 'Lixe, aplique massa e primer, lixe fino, pinte de verde-água e passe verniz fosco (a tinta fria deu textura de Super Nintendo, e ele manteve).'],
    ['Pi e acessórios', 'Raspberry Pi 5 (16 GB) com NVMe Base Duo e UPS X1203 + bateria; microfone e alto-falante USB nas portas do Pi.'],
    ['Tela e câmera', 'Tela Freenove 5" (cabo DSI) atrás da janela da frente; câmera v2 do Pi.'],
    ['Botões', 'Feather 32u4 encaixado na placa de botões; 7 chaves de 6 mm; placa presa com parafusos e porcas; botões impressos por cima.'],
    ['Ímãs e frente', 'Cole os 16 ímãs (5×2 mm) na caixa e na frente: a frente fecha por ímã.'],
    ['Escotilha', 'Porta deslizante nas costas (dá para trocar por um suporte de bateria sem refazer a caixa).'],
    ['Braços e pernas', 'Encaixe braços e pernas pelos pinos (dá para trocar de pose); nesta versão do doug eles têm servo.'],
    ['Software', 'Ollama com gemma3:1b e moondream; Whisper.cpp; OpenWakeWord; Piper; python agent.py (código em MATERIAL_BASE\\bmo_brenpoly e porte em web\\bmo_agente.js).'],
  ];
  return R;
}

// ================================================================ 7. Mini WALL-E (HVT Lab)

// ================================================================ 8–13. Robôs que faltavam (v10 + v09)
// Peças do SCAN3D pela ficha modelagem\ficha_novos.py; pelo feito por camadas (pelucia). Tamanhos estimados pelos quadros.
function bmoBrux() {
  const R = bmo('brux'); R.id = 'bmo_brux'; R.nome = 'BMO portátil (Brux, mini PC i7)'; R.fabricante = 'Brux (vídeo 9)';
  R.resumo = 'Mesma ideia do BMO, mas com mini PC (Intel i7-1280P, Iris Xe, 32 GB, tela 1200×980 90 Hz, bateria 5,4 Ah) para jogar; controle no lugar dos botões.';
  R.medidas = { l: 150, p: 128, a: 180, peso: 1400, fonte: 'quadros do v09 + ficha do vídeo (i7-1280P, 32 GB, 1200×980)' };
  R.capacidades = [['jogar', 'Joga videogame de verdade (PC i7)', 'v09 1:40'], ['botoes', 'Botões e direcional como controle', 'v09 1:10'], ['acordar_bmo', 'Rosto do BMO na tela', 'v09 1:20']];
  R.stlFicha = 'SAIDA\\STL_impressao\\bmo_brux';
  R.passos = [
    ['Peças', 'Placa de mini PC i7-1280P (32 GB, SSD NVMe), tela 1200×980 90 Hz, bateria 5,4 Ah com proteção, conversor de tensão, alto-falante, placa de botões.'],
    ['Desenho', 'Caixa funda (150 × 180 × 128 mm) para caber a placa com o cooler; janela de tela quase quadrada na tampa da frente.'],
    ['Imprimir', 'Caixa, tampa da frente, botões, braços e pernas (SAIDA\\STL_impressao\\bmo_brux); lixe, primer e tinta verde-água.'],
    ['Ligar', 'Tela no conector eDP da placa; botões viram controle USB (Pro Micro); bateria → carregador USB-C PD → entrada DC da placa; conversor para 5 V.'],
    ['Fechar', 'Tampa da frente presa por 16 ímãs; ventilação na lateral alinhada com o cooler.'],
  ];
  return R;
}

// máscara de cantos arredondados (branco = aparece) para a tela do EMO ficar do formato do vidro
function cantosRedondos(w, h, r) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w, h, r); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
export const CATALOGO = [
  { id: 'emo', nome: 'EMO Go Home', criar: () => emo('gohome') },
  { id: 'emo_original', nome: 'EMO original', criar: () => { const r = emo('original'); r.id = 'emo_original'; return r; } },
  { id: 'eilik', nome: 'Eilik', criar: () => eilik('branco') },
  { id: 'eilik_dq', nome: 'Eilik DQ (laranja)', criar: () => eilik('dq') },
  { id: 'aibi', nome: 'AIBI Pocket', criar: aibi },
  { id: 'loona', nome: 'Loona', criar: loona },
  { id: 'looi', nome: 'LOOI', criar: looi },
  { id: 'bmo', nome: 'BMO (Bren Poly, modelo aberto)', criar: bmoOficial },
  { id: 'walle', nome: 'Mini WALL-E', criar: walle },
  { id: 'moflin', nome: 'Casio Moflin', criar: moflin },
  { id: 'ortomi_umi', nome: 'Ortomi Umi', criar: ortomiUmi },
  { id: 'linkiki', nome: 'Linkiki', criar: linkiki },
  { id: 'kata', nome: 'KATA Friends', criar: kata },
  { id: 'pophie', nome: 'Pophie', criar: pophie },
  { id: 'aranha_azul', nome: 'Robô-aranha azul', criar: () => aranhaAzul() },
  { id: 'aranha_azul_plus', nome: 'Aranha azul melhorada', criar: () => aranhaAzul('mais'), alternativaDe: 'aranha_azul' },
  { id: 'aranha_metal', nome: 'Robô-aranha metálico', criar: aranhaMetal },
  { id: 'aranha_hexapode', nome: 'Hexápode preto', criar: hexapodePreto },
  { id: 'aranha_meped', nome: 'mePed v2 de madeira', criar: mePedMadeira },
];
// versões do mesmo robô: a principal primeiro, depois as alternativas
export function versoesDe(id) { const c = CATALOGO.find(x => x.id === id); if (!c) return []; const p = c.alternativaDe || c.id, l = CATALOGO.filter(x => x.id === p || x.alternativaDe === p).sort((a, b) => !!a.alternativaDe - !!b.alternativaDe); return l.length > 1 ? l : []; }
const CRU = typeof location !== 'undefined' && new URLSearchParams(location.search).has('cru');   // ?cru=1: robô antes da oficina mecânica (para comparar)
export function criarRobo(id, cru = CRU) {
  if(id==='bmo_brux') id='bmo';
  const c = CATALOGO.find(x => x.id === id) || CATALOGO[0], R = c.criar();
  energia(R,add,junta);
  if (!cru) aplicarCorrecao(R, c.id, add);   // o que a oficina mecânica do programa corrigiu
  return R;
}
export { novoRobo, junta, add, sensorToque, rostoEm };
