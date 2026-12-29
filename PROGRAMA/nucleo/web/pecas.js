// pecas.js — peças mecânicas e eletrônicas em 3D, em milímetros (ROBOFICINA e XODÓ).
// Escrito pelo Claude em 16/11/2026 (infraestrutura). Cada peça leva dados: nome, categoria, especificação,
// se é impressa em 3D, material e para onde ela "voa" na vista explodida. Assim a lista de materiais,
// o raio-X, a montagem passo a passo e a exportação STL saem do mesmo modelo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CORES = {
  pla_branco: 0xf1f3f5, pla_cinza: 0x9aa0a8, pla_grafite: 0x2c2f36, pla_teal: 0x5fd0bf, pla_preto: 0x15171b,
  pcb_verde: 0x1f7a3a, pcb_azul: 0x1d4fa8, pcb_preto: 0x141414, chip: 0x1b1b1d, cobre: 0xc98a3a, latao: 0xc9a24a,
  aco: 0xb8bec6, aco_escuro: 0x6b7078, borracha: 0x24262a, vidro: 0x0a0c10, led_ciano: 0x3ff0ee, ouro: 0xd8b04a,
  bateria: 0x8fa3b8, fio_vermelho: 0xd23030, fio_preto: 0x202020, ima: 0x8a8f99, servo_azul: 0x2f6fd0, servo_preto: 0x1c1c1f,
};

const cacheMat = new Map();
export function mat(cor, opcoes = {}) {
  const chave = cor + JSON.stringify(opcoes);
  if (!cacheMat.has(chave)) {
    cacheMat.set(chave, new THREE.MeshStandardMaterial({ color: cor, roughness: opcoes.rugosidade ?? 0.55, metalness: opcoes.metal ?? 0.0,
      emissive: opcoes.emissivo ?? 0x000000, emissiveIntensity: opcoes.brilho ?? 1, transparent: !!opcoes.transparente,
      opacity: opcoes.opacidade ?? 1, side: opcoes.duplo ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: opcoes.reflexo ?? 1, toneMapped: !opcoes.corViva }));
  }
  return cacheMat.get(chave);
}

// marca um objeto como peça (vai para a lista de materiais / montagem / STL)
export function peca(obj, dados) {
  obj.userData.peca = {
    nome: dados.nome, categoria: dados.categoria || 'casca', spec: dados.spec || '', imprimivel: !!dados.imprimivel,
    material: dados.material || '', qtd: dados.qtd || 1, passo: dados.passo ?? 0, explode: dados.explode || [0, 0, 0],
    sensor: dados.sensor || null, fonte: dados.fonte || '', custo: dados.custo || '', obs: dados.obs || '',
  };
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

export function caixa(l, a, p, cor, raio = 0, seg = 3, op = {}) {
  const g = raio > 0 ? new RoundedBoxGeometry(l, a, p, seg, Math.min(raio, l / 2 - 0.01, a / 2 - 0.01, p / 2 - 0.01)) : new THREE.BoxGeometry(l, a, p);
  return new THREE.Mesh(g, typeof cor === 'object' ? cor : mat(cor, op));
}
export function cilindro(r1, r2, h, cor, seg = 32, op = {}) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof cor === 'object' ? cor : mat(cor, op));
}
export function esfera(r, cor, sx = 1, sy = 1, sz = 1, op = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), typeof cor === 'object' ? cor : mat(cor, op));
  m.scale.set(sx, sy, sz); return m;
}
// sólido de revolução a partir de um perfil [[raio, altura], ...]
export function torno(perfil, cor, seg = 56, op = {}) {
  const pts = perfil.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, seg), typeof cor === 'object' ? cor : mat(cor, { duplo: true, ...op }));
}
export function grupo(...filhos) { const g = new THREE.Group(); for (const f of filhos) if (f) g.add(f); return g; }
export function pos(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); return o; }
export function rot(o, x = 0, y = 0, z = 0) { o.rotation.set(x, y, z); return o; }

// parafuso métrico com cabeça Phillips (d = diâmetro nominal, c = comprimento) — eixo para baixo (-Y)
export function parafuso(d = 2, c = 6, cabeca = 'phillips') {
  const g = new THREE.Group();
  const hc = cabeca === 'chata' ? d * 0.6 : d * 0.8;
  const cab = cilindro(d * 0.95, d * 0.95, hc, mat(CORES.aco, { metal: 0.9, rugosidade: 0.3 }), 20);
  cab.position.y = hc / 2; g.add(cab);
  const fenda = caixa(d * 1.3, hc * 0.5, d * 0.25, CORES.aco_escuro); fenda.position.y = hc * 0.85; g.add(fenda);
  const fenda2 = fenda.clone(); fenda2.rotation.y = Math.PI / 2; g.add(fenda2);
  const haste = cilindro(d / 2, d / 2, c, mat(CORES.aco, { metal: 0.9, rugosidade: 0.35 }), 14); haste.position.y = -c / 2; g.add(haste);
  for (let y = 0.6; y < c - 0.3; y += Math.max(0.35, d * 0.4)) {        // fios de rosca
    const anel = new THREE.Mesh(new THREE.TorusGeometry(d / 2, d * 0.07, 4, 14), mat(CORES.aco_escuro, { metal: 0.8 }));
    anel.rotation.x = Math.PI / 2; anel.position.y = -y; g.add(anel);
  }
  return peca(g, { nome: `Parafuso M${d}×${c} ${cabeca === 'chata' ? 'cabeça chata' : 'cabeça Phillips'}`, categoria: 'parafuso', spec: `M${d} × ${c} mm, aço inox` });
}
export function porca(d = 2) {
  const s = d * 1.0;
  const g = new THREE.Group();
  const corpo = cilindro(s, s, d * 0.8, mat(CORES.aco, { metal: 0.9, rugosidade: 0.35 }), 6);
  const furo = cilindro(d / 2, d / 2, d * 0.82, mat(CORES.aco_escuro), 14);
  g.add(corpo, furo);
  return peca(g, { nome: `Porca sextavada M${d}`, categoria: 'parafuso', spec: `M${d}, aço` });
}
export function arruela(d = 2) {
  const m = new THREE.Mesh(new THREE.RingGeometry(d / 2, d * 1.05, 20), mat(CORES.aco, { metal: 0.9, duplo: true }));
  m.rotation.x = -Math.PI / 2;
  return peca(m, { nome: `Arruela M${d}`, categoria: 'parafuso', spec: `M${d}` });
}
export function ima(d = 5, h = 2) {
  return peca(cilindro(d / 2, d / 2, h, mat(CORES.ima, { metal: 0.85, rugosidade: 0.3 }), 20), { nome: `Ímã de neodímio ${d}×${h} mm`, categoria: 'fixacao', spec: `N52, Ø${d} × ${h} mm` });
}

// engrenagem reta (módulo m, z dentes, espessura e) deitada no plano XZ, eixo em Y
export function engrenagem(m = 0.5, z = 20, e = 3, cor = CORES.latao, furo = 1.5) {
  const rp = m * z / 2, ra = rp + m, rf = rp - 1.25 * m;
  const s = new THREE.Shape();
  const n = z * 4;
  for (let i = 0; i <= n; i++) {
    const ang = (i / n) * Math.PI * 2, f = (i % 4);
    const r = (f === 1 || f === 2) ? ra : rf;
    const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  const buraco = new THREE.Path(); buraco.absarc(0, 0, furo, 0, Math.PI * 2, true); s.holes.push(buraco);
  const geo = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -e / 2); geo.rotateX(Math.PI / 2);
  const malha = new THREE.Mesh(geo, mat(cor, { metal: cor === CORES.latao ? 0.8 : 0.1, rugosidade: 0.4 }));
  return peca(malha, { nome: `Engrenagem ${z} dentes módulo ${m}`, categoria: 'engrenagem', spec: `m=${m}, z=${z}, Ø${(2 * ra).toFixed(1)} mm, ${e} mm` });
}

// placa de circuito com chips e barra de pinos
export function placa(l, p, nome, cor = CORES.pcb_verde, chips = [[0, 0, 8, 8]], spec = '') {
  const g = new THREE.Group();
  const base = caixa(l, 1.6, p, cor, 0.3, 2, { rugosidade: 0.7 }); g.add(base);
  for (const [x, z, cl, cp, h = 1.2, cc = CORES.chip] of chips) { const c = caixa(cl, h, cp, cc, 0.2); c.position.set(x, 0.8 + h / 2, z); g.add(c); }
  for (let i = 0; i < 4; i++) {                       // furos de fixação (anéis dourados)
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.35, 6, 14), mat(CORES.ouro, { metal: 0.8 }));
    anel.rotation.x = Math.PI / 2; anel.position.set((i % 2 ? 1 : -1) * (l / 2 - 2.2), 0.85, (i < 2 ? 1 : -1) * (p / 2 - 2.2)); g.add(anel);
  }
  return peca(g, { nome, categoria: 'eletronica', spec });
}
export function barraPinos(n = 8, passo = 2.54) {
  const g = new THREE.Group();
  const corpo = caixa(n * passo, 2.5, passo, CORES.pcb_preto); g.add(corpo);
  for (let i = 0; i < n; i++) { const p = caixa(0.64, 8.5, 0.64, mat(CORES.ouro, { metal: 0.9 })); p.position.set((i - (n - 1) / 2) * passo, 1.5, 0); g.add(p); }
  return g;
}

// micro servo (padrão 9 g: 23 × 12,2 × 22,7 mm) com abas, eixo estriado e braço — eixo de saída em +Y
export function servo(nome = 'Micro servo 9 g', cor = CORES.servo_azul, spec = 'SG90/MG90S: 23×12,2×22,7 mm, 4,8–6 V, 1,8 kg·cm') {
  const g = new THREE.Group();
  const corpo = caixa(23, 22.7, 12.2, cor, 0.6); corpo.position.y = 0; g.add(corpo);
  const abas = caixa(32.5, 2.5, 12.2, cor, 0.4); abas.position.y = 6; g.add(abas);
  const topo = cilindro(6, 6, 4, cor, 24); topo.position.set(5.5, 13.3, 0); g.add(topo);
  const eixo = cilindro(2.4, 2.4, 3.2, mat(CORES.branco ?? 0xeeeeee), 12); eixo.position.set(5.5, 16.6, 0); g.add(eixo);
  const braco = caixa(20, 1.6, 5, 0xf3f3f3, 1.2); braco.position.set(5.5 + 4, 18.4, 0); g.add(braco);
  const fio = cilindro(0.7, 0.7, 14, mat(0xd8a020), 6); fio.rotation.z = Math.PI / 2; fio.position.set(-17, -8, 0); g.add(fio);
  for (const lado of [-1, 1]) { const f = cilindro(1, 1, 2.6, mat(0x111111), 10); f.position.set(lado * 14, 6, 0); g.add(f); }
  return peca(g, { nome, categoria: 'motor', spec });
}

// Servo KPOWER EM3 em tamanho real (28,5 × 12 × 20 mm, 9 g). Origem no eixo de saída, na face de cima; o eixo aponta para +Y e a cauda para -X.
export function servoEM3(nome = 'Servo EM3', spec = '') {
  const g = new THREE.Group(), preto = mat(0x202226, { rugosidade: 0.5 });
  const c = caixa(28.5, 10.4, 12, preto, 0.8); c.position.set(-8.25, -9.7, 0); g.add(c);
  const tampaCima = caixa(28.5, 4.4, 12, mat(0x2b2e33, { rugosidade: 0.5 }), 0.8); tampaCima.position.set(-8.25, -2.4, 0); g.add(tampaCima);
  const tampaBaixo = caixa(28.5, 2, 12, mat(0x2b2e33, { rugosidade: 0.5 }), 0.6); tampaBaixo.position.set(-8.25, -16, 0); g.add(tampaBaixo);
  const ressalto = cilindro(5.6, 5.6, 0.6, preto, 28); ressalto.position.set(0, 0, 0); g.add(ressalto);
  const disco = cilindro(4.8, 4.8, 1.6, mat(0xe8e8e4), 28); disco.position.set(0, 1.4, 0); g.add(disco);
  const paraf = cilindro(1.3, 1.3, 0.5, mat(CORES.aco, { metal: 0.9 }), 14); paraf.position.set(0, 2.4, 0); g.add(paraf);
  for (const x of [-21, 4.4]) for (const z of [-4.6, 4.6]) { const f = cilindro(0.7, 0.7, 0.4, mat(0x9a9da2, { metal: 0.8 }), 10); f.position.set(x, -17.05, z); g.add(f); }
  const con = caixa(5, 3.4, 6.4, mat(0xf2f2ee), 0.3); con.position.set(-20.4, -12.4, 0); con.scale.set(1.02, 1, 1); g.add(con);
  return peca(g, { nome, categoria: 'motor', spec: spec || 'KPOWER EM3: 28,5 × 12 × 20 mm, 9 g, 3 kg·cm em 3,3 a 9 V, comunicação TTL, embreagem de sobrecarga. Posição calculada para caber na casca (provável)' });
}

// motor N20 com caixa de redução (12 × 10 × 24 mm + eixo D 3 mm)
export function motorN20(rpm = 60) {
  const g = new THREE.Group();
  const lata = caixa(12, 10, 15, mat(CORES.aco, { metal: 0.85, rugosidade: 0.35 }), 1.5); lata.rotation.y = 0; g.add(lata);
  const caixaRed = caixa(12, 10, 9, mat(CORES.latao, { metal: 0.7 }), 0.5); caixaRed.position.z = 12; g.add(caixaRed);
  const eixo = cilindro(1.5, 1.5, 10, mat(CORES.aco, { metal: 0.9 }), 12); eixo.rotation.x = Math.PI / 2; eixo.position.z = 21.5; g.add(eixo);
  for (const lado of [-1, 1]) { const t = caixa(1.5, 1, 2.5, mat(CORES.cobre, { metal: 0.8 })); t.position.set(lado * 3, 0, -8.5); g.add(t); }
  return peca(g, { nome: `Motor N20 com redução (${rpm} RPM)`, categoria: 'motor', spec: `3–6 V, ${rpm} RPM, eixo D 3 mm` });
}

export function bateriaLipo(l, a, p, nome, spec) {
  const g = new THREE.Group();
  const corpo = caixa(l, a, p, mat(CORES.bateria, { metal: 0.4, rugosidade: 0.35 }), Math.min(a, p) * 0.25); g.add(corpo);
  const etiqueta = caixa(l * 0.7, 0.2, p * 0.6, 0x2b5aa8); etiqueta.position.y = a / 2 + 0.1; g.add(etiqueta);
  for (const [cor, dz] of [[CORES.fio_vermelho, 1.2], [CORES.fio_preto, -1.2]]) { const cf = Math.min(6, l * 0.15); const f = cilindro(0.5, 0.5, cf, mat(cor), 6); f.rotation.z = Math.PI / 2; f.position.set(l / 2 - cf / 2, a / 2 + 0.6, dz); g.add(f); }
  return peca(g, { nome, categoria: 'bateria', spec });
}

export function altoFalante(d = 20, h = 4, nome = 'Alto-falante', spec = '') {
  const g = new THREE.Group();
  const aro = cilindro(d / 2, d / 2, h, mat(CORES.servo_preto), 28); g.add(aro);
  const cone = cilindro(d / 2 - 1.2, d / 4, 0.4, mat(0x3a3a3a), 28); cone.position.y = h / 2; g.add(cone);
  return peca(g, { nome, categoria: 'eletronica', spec });
}

export function camera(nome = 'Câmera', spec = '', lado = 8) {
  const g = new THREE.Group();
  const pcb = caixa(lado, 1, lado, CORES.pcb_verde); g.add(pcb);
  const corpo = caixa(lado * 0.7, 3, lado * 0.7, mat(CORES.servo_preto)); corpo.position.y = 2; g.add(corpo);
  const lente = cilindro(lado * 0.22, lado * 0.22, 2.5, mat(CORES.vidro, { metal: 0.6, rugosidade: 0.1 }), 20); lente.position.y = 4.6; g.add(lente);
  return peca(g, { nome, categoria: 'sensor', spec });
}

// tela: um plano com textura de canvas (o rosto) + moldura preta; devolve {grupo, malha}
export function tela(l, a, canvas, nome, spec, moldura = 2, corMoldura = CORES.vidro, raio = 3) {
  const g = new THREE.Group();
  const fundo = caixa(l + moldura * 2, a + moldura * 2, 1.6, mat(corMoldura, { rugosidade: 0.15, metal: 0.3 }), Math.min(raio + 1, 1.5)); g.add(fundo);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  malha.position.z = 0.82; g.add(malha);
  malha.userData.textura = tex;
  peca(g, { nome, categoria: 'tela', spec });
  return { grupo: g, malha, textura: tex };
}

export function fioCurvo(pontos, cor = CORES.fio_vermelho, raio = 0.5) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curva, 24, raio, 6, false), mat(cor));
}
export function tubo(pontos, raio, cor, fechado = false, seg = 64) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)), fechado, 'catmullrom', 0.01);
  return new THREE.Mesh(new THREE.TubeGeometry(curva, seg, raio, 10, fechado), typeof cor === 'object' ? cor : mat(cor, { metal: 0.8, rugosidade: 0.3 }));
}
// segmento reto de tubo entre dois pontos (estrutura de latão do mini WALL-E)
export function barra(a, b, raio, cor) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const comp = va.distanceTo(vb);
  const m = cilindro(raio, raio, comp, typeof cor === 'object' ? cor : mat(cor, { metal: 0.85, rugosidade: 0.3 }), 10);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}

// esteira/corrente: elos ao redor de duas rodas (raio r, distância d entre eixos), no plano YZ, largura w
export function esteira(r, d, w, cor = CORES.latao, elos = 26) {
  const g = new THREE.Group();
  const per = 2 * d + 2 * Math.PI * r, passo = per / elos;
  g.userData.elos = [];
  for (let i = 0; i < elos; i++) {
    const elo = caixa(w, 2.2, passo * 0.82, mat(cor, { metal: 0.8, rugosidade: 0.35 }), 0.6);
    g.add(elo); g.userData.elos.push(elo);
  }
  g.userData.posicionar = (desl = 0) => {
    g.userData.elos.forEach((elo, i) => {
      let s = ((i * passo + desl) % per + per) % per;
      let y, z, ang;
      if (s < d) { z = -d / 2 + s; y = r; ang = 0; }
      else if (s < d + Math.PI * r) { const t = (s - d) / r; z = d / 2 + Math.sin(t) * r; y = Math.cos(t) * r; ang = -t; }
      else if (s < 2 * d + Math.PI * r) { z = d / 2 - (s - d - Math.PI * r); y = -r; ang = -Math.PI; }
      else { const t = (s - 2 * d - Math.PI * r) / r; z = -d / 2 - Math.sin(t) * r; y = -Math.cos(t) * r; ang = -Math.PI - t; }
      elo.position.set(0, y, z); elo.rotation.x = ang;
    });
  };
  g.userData.posicionar(0);
  return g;
}

export function rodaDentada(r, w, cor = CORES.latao, dentes = 12) {
  const g = new THREE.Group();
  const disco = cilindro(r, r, w, mat(cor, { metal: 0.8, rugosidade: 0.3 }), 24); disco.rotation.z = Math.PI / 2; g.add(disco);
  for (let i = 0; i < dentes; i++) { const d = caixa(w * 0.9, 1.6, 2, mat(cor, { metal: 0.8 })); const a = i / dentes * Math.PI * 2; d.position.set(0, Math.cos(a) * (r + 0.6), Math.sin(a) * (r + 0.6)); d.rotation.x = -a; g.add(d); }
  for (let i = 0; i < 4; i++) { const f = cilindro(r * 0.18, r * 0.18, w + 0.2, mat(corFuro), 12); f.rotation.z = Math.PI / 2; const a = i / 4 * Math.PI * 2; f.position.set(0, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); g.add(f); }
  return g;
}

// ---------------------------------------------------------------- peças modeladas no SCAN3D (.visor.json -> malha)
// O SCAN3D (projeto 34) gera cada peça como malha fechada em mm, no mesmo sistema do robô (Y para cima, Z para a frente).
const cacheVisor = new Map();
export const pendentes = { n: 0, soDados: false };
export function carregarVisor(url) {
  if (pendentes.soDados) return new Promise(() => {});   // o Hub só precisa dos dados do robô, sem baixar as malhas
  if (!cacheVisor.has(url)) {
    pendentes.n++;
    cacheVisor.set(url, fetch(url).then(r => { if (!r.ok) throw new Error('sem modelo ' + url); return r.json(); }).then(d => {
      const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b64(d.posicoes)), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(b64(d.indices)), 1));
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    }).finally(() => { pendentes.n--; }));
  }
  return cacheVisor.get(url);
}
// cria um Group que recebe a malha quando ela chegar; desloc = posição absoluta do pivô onde o grupo fica pendurado
export function pecaModelo(url, material, dados, desloc = [0, 0, 0]) {
  const g = new THREE.Group();
  g.userData.carga = carregarVisor(url).then(geo => {
    const m = new THREE.Mesh(geo, material); m.position.set(-desloc[0], -desloc[1], -desloc[2]);
    m.castShadow = !material.userData.pintura; m.receiveShadow = !material.userData.semSombra; g.add(m);
  }).catch(e => console.warn(e.message));
  if (dados) peca(g, dados);
  return g;
}

// corrente de bicicleta (corrente de rolos) em volta de duas catracas — mini WALL-E (corrente de fidget spinner)
// r = raio das catracas, d = distância entre os centros (no eixo Y: laço em pé), w = largura
export function correnteRolos(r, d, w, cor = CORES.latao, passo = 3.2) {
  const g = new THREE.Group();
  const per = 2 * d + 2 * Math.PI * r, n = Math.max(12, Math.round(per / passo)), p = per / n;
  const placaM = mat(cor, { metal: 0.85, rugosidade: 0.3 }), roloM = mat(0xb8bec6, { metal: 0.9, rugosidade: 0.25 });
  g.userData.elos = [];
  for (let i = 0; i < n; i++) {
    const elo = new THREE.Group();
    for (const lado of [-1, 1]) { const pl = caixa(0.5, 2.2, p * 1.05, placaM, 0.4); pl.position.x = lado * (w / 2 - 0.25); elo.add(pl); }
    const rolo = cilindro(0.9, 0.9, w - 1.2, roloM, 10); rolo.rotation.z = Math.PI / 2; rolo.position.z = p / 2; elo.add(rolo);
    g.add(elo); g.userData.elos.push(elo);
  }
  // laço em pé: catraca de baixo em y=0, de cima em y=d (o laço corre no plano YZ)
  g.userData.posicionar = (desl = 0) => {
    g.userData.elos.forEach((elo, i) => {
      const s = ((i * p + desl) % per + per) % per;
      let y, z, ang;
      if (s < d) { y = s; z = r; ang = -Math.PI / 2; }
      else if (s < d + Math.PI * r) { const t = (s - d) / r; y = d + Math.sin(t) * r; z = Math.cos(t) * r; ang = -Math.PI / 2 - t; }
      else if (s < 2 * d + Math.PI * r) { y = d - (s - d - Math.PI * r); z = -r; ang = Math.PI / 2; }
      else { const t = (s - 2 * d - Math.PI * r) / r; y = -Math.sin(t) * r; z = -Math.cos(t) * r; ang = Math.PI / 2 - t; }
      elo.position.set(0, y, z); elo.rotation.x = ang;
    });
  };
  g.userData.posicionar(0);
  return g;
}
// catraca de bicicleta: engrenagem com dentes e furos (aranha)
export function catraca(r, w, cor = CORES.aco, dentes = 14, corFuro = 0x1a1a1a) {   // corFuro: 01/12 (WALL-E: furos da cor do latão, não pretos)
  const g = new THREE.Group();
  const e = engrenagem(r * 2 / dentes, dentes, w, cor, 1.4); e.rotation.z = Math.PI / 2; g.add(e);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const f = cilindro(r * 0.2, r * 0.2, w + 0.3, mat(0x1a1a1a), 12); f.rotation.z = Math.PI / 2; f.position.set(0, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); g.add(f); }
  return g;
}

// pelo por camadas (Moflin, Linkiki, KATA, Pophie): várias cascas empurradas pela normal; cada fio é um ponto de ruído
export function pelucia(url, cor, desloc = [0, 0, 0], camadas = 12, comprimento = 5, densidade = 1.6) {
  const g = new THREE.Group();
  carregarVisor(url).then(geo => {
    const base = new THREE.Mesh(geo, mat(cor, { rugosidade: 0.95 })); base.position.set(-desloc[0], -desloc[1], -desloc[2]); base.castShadow = true; g.add(base);
    const c = new THREE.Color(cor);
    for (let i = 1; i <= camadas; i++) {
      const t = i / camadas;
      const m = new THREE.ShaderMaterial({
        uniforms: { cor: { value: c.clone().multiplyScalar(0.75 + 0.35 * t) }, desl: { value: comprimento * t }, t: { value: t }, dens: { value: densidade } },
        vertexShader: `uniform float desl; varying vec3 vP; varying vec3 vN;
          void main(){ vec3 p = position + normal * desl; vP = p; vN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `uniform vec3 cor; uniform float t; uniform float dens; varying vec3 vP; varying vec3 vN;
          float h(vec3 q){ return fract(sin(dot(floor(q), vec3(12.9898,78.233,37.719))) * 43758.5453); }
          void main(){ float n = h(vP * dens); if (n < t * 0.95) discard;
            float luz = 0.72 + 0.28 * max(dot(vN, normalize(vec3(0.4,0.8,0.5))), 0.0);
            gl_FragColor = vec4(cor * luz, 1.0);
            #include <colorspace_fragment>
          }`,   // 17/11: converte para sRGB (antes a pelúcia saía escura: branco virava cinza)
      });
      const sh = new THREE.Mesh(geo, m); sh.position.copy(base.position); sh.userData.pelo = sh.userData.textura = true; g.add(sh);
    }
  }).catch(e => console.warn(e.message));
  return g;
}

// pelagem em fios (28/12): cada fio tem altura, grossura e tom próprios, afina na ponta e deita para onde o pelo é penteado.
// pente = direção em que o fio cai; comprimento em mm; densidade = fios por mm (o número de camadas decide se o fio parece contínuo).
export function pelagem(url, cor, { desloc = [0, 0, 0], comprimento = 5, camadas = 22, densidade = 1.5, pente = [0, -0.55, 0.05], raiz = 0.74, ponta = 1.04, falha = 0.06, furos = [] } = {}) {
  const g = new THREE.Group();
  carregarVisor(url).then(geo => {
    const c = new THREE.Color(cor), fios = [], base = new THREE.Mesh(geo); base.position.set(-desloc[0], -desloc[1], -desloc[2]); base.castShadow = true; g.add(base);
    for (let i = 0; i <= camadas; i++) {
      const t = i / camadas, m = new THREE.ShaderMaterial({
        uniforms: { cor: { value: c }, L: { value: comprimento }, t: { value: t }, dens: { value: densidade }, pente: { value: new THREE.Vector3(...pente) }, tom: { value: new THREE.Vector2(raiz, ponta) }, falha: { value: falha }, furos: { value: Array.from({ length: 8 }, (_, k) => new THREE.Vector4(...(furos[k] || [0, 0, -1, 1]))) } },
        vertexShader: `uniform float L, t; uniform vec3 pente; varying vec3 vP, vN;
          void main(){ vec3 n = normalize(normal), q = pente - n * dot(pente, n); vP = position; vN = normalize(mat3(modelMatrix) * n);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position + n * L * t * (1.0 - 0.25 * t * length(q)) + q * L * t * t, 1.0); }`,
        fragmentShader: `uniform vec3 cor; uniform float t, dens, falha; uniform vec2 tom; uniform vec3 pente; uniform vec4 furos[8]; varying vec3 vP, vN;
          vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
          void main(){ if (t > 0. && vP.z > 0.) for (int i = 0; i < 8; i++) { vec4 f = furos[i]; if (f.w < 0. ? distance(vP, f.xyz) < -f.w : (f.z > 0. && length((vP.xy - f.xy) / f.zw) < 1.)) discard; }   // furo oval visto de frente, ou bola (x, y, z, -raio)
            vec3 pd = normalize(pente + 1e-4), q = vP * dens; q -= pd * dot(q, pd) * .72; vec3 c = floor(q), melhor = vec3(0.); float d = 9.;
            for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 k = c + vec3(float(x), float(y), float(z)), r = h3(k); float e = distance(q, k + .5 + (r - .5) * .9); if (e < d) { d = e; melhor = r; } }
            if (t > 0.) { float alt = 1. - melhor.x * melhor.x * .75; if (melhor.y < falha || t > alt || d > .62 * (1. - .72 * t / alt)) discard; }
            float luz = .62 + .30 * max(dot(vN, normalize(vec3(.35, .8, .5))), 0.) + .08 * vN.y;
            gl_FragColor = vec4(cor * luz * mix(tom.x, tom.y, pow(t, .7)) * (.93 + .14 * melhor.z), 1.);
            #include <colorspace_fragment>
          }`,
      });
      if (!i) {   // a base guarda os fios: raio-X, destaque e as cores das mesas trocam o material dela, e aí os fios somem; cor nova vale para todos
        m.color = c; let atual = m;
        Object.defineProperty(base, 'material', { configurable: true, enumerable: true, get: () => atual, set(v) { atual = v; const pelo = !!v?.isShaderMaterial; if (pelo && v.color) c.copy(v.color); for (const f of fios) f.visible = pelo; } });
        continue;
      }
      const sh = new THREE.Mesh(geo, m); sh.position.copy(base.position); sh.userData.pelo = sh.userData.textura = true; fios.push(sh); g.add(sh);
    }
  }).catch(e => console.warn(e.message));
  return g;
}
