// oficina_interior.js — o Arduino e os fios DENTRO do robô, em 3D (aparece no raio-X). Claude, 18/11/2026.
// Cada peça da Montagem vira um objeto 3D no lugar certo do robô e cada fio (da cor da peça) sai do pino que você escolheu.
import * as THREE from 'three';
import { mat, caixa, cilindro, esfera, placa, servo, motorN20, fioCurvo, CORES } from '/nucleo/pecas.js';
import { PECAS } from '/nucleo/oficina_robo.js';
import { pinoParaPorta } from '/nucleo/oficina_avr.js';

export const COR_PECA = { motor_esq: 0xd98a8a, motor_dir: 0xd9a98a, borda_esq: 0x8ab4d9, borda_dir: 0x8ad9c4, distancia: 0xc4d98a, para_choque: 0xb48ad9, led: 0xd9d08a, buzzer: 0xd98ac4, servo1: 0x8ad98f };
const PLACAS = [['Arduino Uno', 68.6, 53.4], ['Arduino Nano', 43.2, 18.5], ['Pro Mini', 33, 18]];

// escolhe a maior placa que cabe no espaço interno (largura × fundo do robô, de lado)
export function escolherPlaca(R) {
  const l = R.medidas.l - 4, p = R.medidas.p - 4;
  for (const [nome, bl, bp] of PLACAS) { if ((bl <= p && bp <= l) || (bl <= l && bp <= p)) return { nome, l: bl, p: bp }; }
  return null;
}

export function construirInterior(R, fiacao) {
  const g = new THREE.Group(); g.name = 'interior_arduino';
  const { l, p, a } = R.medidas;
  const esc = Math.min(1, (Math.min(l, p) - 4) / 60);           // peças encolhem em robôs pequenos
  const pl = escolherPlaca(R);
  const baseY = Math.max(6, a * 0.22);
  const pinoDoBoard = new Map();
  if (pl) {
    // placa deitada; o lado maior vai no sentido em que o robô é mais comprido
    const alongZ = p >= l;
    const bd = placa(pl.l, pl.p, pl.nome, CORES.pcb_azul, [[-pl.l * 0.1, 0, 10, 10, 1.4], [pl.l * 0.28, -pl.p * 0.15, 6, 6, 1.2]], 'ATmega328P · 16 MHz · simulada');
    bd.rotation.y = alongZ ? Math.PI / 2 : 0; bd.position.set(0, baseY, -p * 0.1);
    g.add(bd);
    // pinos: digitais numa borda, analógicos na outra (ao longo do lado maior)
    const lado = (i, n, borda) => {
      const t = (i + 0.5) / n - 0.5, c = pl.l * 0.8;
      const lx = t * c, lz = borda * (pl.p / 2 - 1.2);
      // rotaciona do referencial da placa para o do robô
      return alongZ ? new THREE.Vector3(lz, baseY + 3, -p * 0.1 - lx) : new THREE.Vector3(lx, baseY + 3, -p * 0.1 + lz);
    };
    for (let d = 0; d < 14; d++) pinoDoBoard.set('D' + d, lado(13 - d, 14, 1));
    for (let k = 0; k < 6; k++) pinoDoBoard.set('A' + k, lado(k, 6, -1));
  }
  const parte = (k, obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.setScalar(obj.scale.x * esc); obj.userData.pecaNome = PECAS[k].nome; g.add(obj); return obj; };
  const alvos = {};
  const roda = R.locomocao === 'rodas' || R.locomocao === 'esteira';
  // motores
  if (fiacao.motor_esq) alvos.motor_esq = parte('motor_esq', motorN20(100), -(l / 2 - 8 * esc), a * 0.16 + 5, 0, Math.PI / 2 * -1);
  if (fiacao.motor_dir) alvos.motor_dir = parte('motor_dir', motorN20(100), (l / 2 - 8 * esc), a * 0.16 + 5, 0, Math.PI / 2);
  if (!roda) { for (const k of ['motor_esq', 'motor_dir']) if (alvos[k]) alvos[k].visible = true; }
  // sensores de borda (infravermelho de chão): caixinha escura com dois "olhos"
  const sensor = (cor, w = 9, h = 4, d = 14) => { const s = new THREE.Group(); s.add(caixa(w, h, d, 0x15171b, 0.6)); const e1 = cilindro(1.6, 1.6, 1.2, mat(cor, { emissivo: cor, brilho: 0.6 }), 12); e1.position.set(-2, -h / 2, 3); s.add(e1); const e2 = cilindro(1.6, 1.6, 1.2, 0x202428, 12); e2.position.set(2, -h / 2, 3); s.add(e2); return s; };
  if (fiacao.borda_esq) alvos.borda_esq = parte('borda_esq', sensor(0x8ab4d9), -l * 0.35, 5, p * 0.48 - 7);
  if (fiacao.borda_dir) alvos.borda_dir = parte('borda_dir', sensor(0x8ad9c4), l * 0.35, 5, p * 0.48 - 7);
  if (fiacao.distancia) { const s = new THREE.Group(); s.add(caixa(22, 10, 8, 0x1d6a6a, 0.8)); for (const sx of [-5, 5]) { const c = cilindro(3.6, 3.6, 3, 0xaab0b8, 16); c.rotation.x = Math.PI / 2; c.position.set(sx, 0, 5); s.add(c); } alvos.distancia = parte('distancia', s, 0, a * 0.48, p * 0.5 - 6); }
  if (fiacao.para_choque) alvos.para_choque = parte('para_choque', caixa(10, 6, 8, 0xb4a0d9, 0.8), 0, a * 0.22, p * 0.5 - 6);
  if (fiacao.led) { const e = esfera(2.6, mat(0xffe08a, { emissivo: 0xffcc40, brilho: 0.0 })); alvos.led = parte('led', e, l * 0.2, a * 0.72, p * 0.45); g.userData.led = e; }
  if (fiacao.buzzer) alvos.buzzer = parte('buzzer', cilindro(6, 6, 5, 0x1c1c20, 20), l * 0.26, a * 0.42, -p * 0.3);
  if (fiacao.servo1) alvos.servo1 = parte('servo1', servo(), 0, a * 0.8, -p * 0.2, 0);
  // fios: do pino da placa até cada peça
  if (pl) {
    for (const [k, lig] of Object.entries(fiacao)) {
      const alvo = alvos[k]; if (!alvo) continue;
      let n = 0;
      for (const nome of Object.values(lig)) {
        const pino = pinoDoBoard.get(String(nome).toUpperCase()); if (!pino) continue;
        const f = alvo.position, lift = 6 + n * 2.2;
        const meio = new THREE.Vector3((pino.x + f.x) / 2, Math.max(pino.y, f.y) + lift, (pino.z + f.z) / 2);
        g.add(fioCurvo([[pino.x, pino.y, pino.z], [pino.x, pino.y + lift * 0.7, pino.z], [meio.x, meio.y, meio.z], [f.x, f.y + 2, f.z]], COR_PECA[k] || 0xcccccc, 0.45));
        const ponta = esfera(0.9, mat(COR_PECA[k] || 0xcccccc)); ponta.position.copy(pino); g.add(ponta);
        n++;
      }
    }
  }
  g.userData.placa = pl;
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
  return g;
}
