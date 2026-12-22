// oficina_robo.js — liga a placa Arduino simulada (oficina_avr.js) ao robô com física (oficina_fisica.js).
// "Montagem": peças e pinos (com conferência); "Bancada": o conjunto placa + robô + mundo andando junto, passo a passo.
// Escrito pelo Claude em 18/11/2026 (infraestrutura da ROBOFICINA). Roda no Node e no navegador.
import { Placa, pinoParaPorta, HZ } from './oficina_avr.js';
import { Mundo, RoboFisico, PASSO } from './oficina_fisica.js';
import { velocidadeDoCircuito } from './oficina_eletrica.js';

// ---------------------------------------------------------------- catálogo de peças que vão dentro do robô
// tipo do pino: 'saida' | 'pwm' | 'servo' | 'entrada' | 'analogica'
export const PECAS = {
  motor_esq: { nome: 'Motor esquerdo (ponte H)', pinos: { in1: 'saida', in2: 'saida', en: 'pwm' }, padrao: { in1: 'D7', in2: 'D8', en: 'D5' } },
  motor_dir: { nome: 'Motor direito (ponte H)', pinos: { in1: 'saida', in2: 'saida', en: 'pwm' }, padrao: { in1: 'D4', in2: 'D12', en: 'D6' } },
  borda_esq: { nome: 'Sensor de borda esquerdo (infravermelho de chão)', pinos: { sinal: 'entrada' }, padrao: { sinal: 'D2' }, posicao: [-0.35, 0.48] },
  borda_dir: { nome: 'Sensor de borda direito (infravermelho de chão)', pinos: { sinal: 'entrada' }, padrao: { sinal: 'D3' }, posicao: [0.35, 0.48] },
  distancia: { nome: 'Sensor de distância à frente (analógico: mais perto = mais volts)', pinos: { sinal: 'analogica' }, padrao: { sinal: 'A0' }, alcance: 400 },
  para_choque: { nome: 'Para-choque da frente (botão)', pinos: { sinal: 'entrada' }, padrao: { sinal: 'D11' } },
  led: { nome: 'LED (olho / status)', pinos: { sinal: 'saida' }, padrao: { sinal: 'D13' } },
  buzzer: { nome: 'Buzzer', pinos: { sinal: 'saida' }, padrao: { sinal: 'D10' } },
  servo1: { nome: 'Servo 1 (cabeça / braço)', pinos: { sinal: 'servo' }, padrao: { sinal: 'D9' } },
  // 07/12/2026 (doug: "eu aperto para frente no controle remoto e ele vai"): receptor de 4 canais; cada canal entrega 0 a 5 V conforme a força do comando
  controle: { nome: 'Receptor do controle remoto (4 canais, 0 a 5 V cada)', pinos: { frente: 'analogica', tras: 'analogica', esq: 'analogica', dir: 'analogica' }, padrao: { frente: 'A1', tras: 'A2', esq: 'A3', dir: 'A4' } },
};
const PINOS_PWM = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11']);
export const FIACAO_PADRAO = () => Object.fromEntries(Object.entries(PECAS).map(([k, p]) => [k, { ...p.padrao }]));

// Confere a fiação: pino existe, serve para o papel, ninguém usa o mesmo pino, Timer1 (D9/D10) não mistura PWM com servo.
export function conferirFiacao(fiacao) {
  const erros = [], avisos = [], usados = {};
  for (const [peca, ligs] of Object.entries(fiacao)) {
    const def = PECAS[peca];
    if (!def) { erros.push(`peça desconhecida: ${peca}`); continue; }
    for (const [papel, nome] of Object.entries(ligs)) {
      const tipo = def.pinos[papel];
      if (!tipo) { erros.push(`${def.nome}: "${papel}" não é um fio dessa peça`); continue; }
      let p;
      try { p = pinoParaPorta(nome); } catch (e) { erros.push(`${def.nome} (${papel}): pino "${nome}" não existe`); continue; }
      const N = nome.toUpperCase();
      if (usados[N]) erros.push(`pino ${N} usado duas vezes: ${usados[N]} e ${def.nome} (${papel})`); else usados[N] = `${def.nome} (${papel})`;
      if (tipo === 'pwm' && !PINOS_PWM.has(N)) erros.push(`${def.nome} (${papel}): ${N} não tem PWM — use D3, D5, D6, D9, D10 ou D11`);
      if (tipo === 'servo' && N !== 'D9' && N !== 'D10') erros.push(`${def.nome}: servo só funciona em D9 ou D10 (pelo Timer1)`);
      if (tipo === 'analogica' && p.analogico === undefined) erros.push(`${def.nome}: precisa de um pino analógico (A0 a A5), não ${N}`);
      if (N === 'D0' || N === 'D1') avisos.push(`${N} é a porta Serial (USB): evite para peças`);
    }
  }
  const t1pwm = Object.entries(fiacao).some(([k, l]) => Object.entries(l).some(([papel, n]) => PECAS[k]?.pinos[papel] === 'pwm' && ['D9', 'D10'].includes(String(n).toUpperCase())));
  const t1servo = Object.entries(fiacao).some(([k, l]) => Object.values(l).length && PECAS[k]?.pinos.sinal === 'servo');
  if (t1pwm && t1servo) erros.push('Timer1: não dá para ter PWM de motor em D9/D10 e servo ao mesmo tempo');
  return { ok: erros.length === 0, erros, avisos, usados };
}

// ---------------------------------------------------------------- perfil físico a partir dos dados do robô (R.medidas, R.locomocao)
// 07/12/2026: com `projeto` (mesa de hardware), a velocidade máxima deixa de ser um número fixo e passa a ser a que o CIRCUITO dá
// (bateria − quedas → tensão no motor → rpm com carga → roda). Sem projeto, vale o número antigo por tipo de tração.
export function perfilDoRobo(R, projeto = null) {
  const m = R.medidas || { l: 100, p: 100, a: 100, peso: 250 };
  const tr = { rodas: 'rodas', esteira: 'esteira', pernas: 'pernas' }[R.locomocao] || 'fixo';
  let velMax = { rodas: 160, esteira: 60, pernas: 45, fixo: 0 }[tr], velDoCircuito = false;
  if (projeto && (tr === 'rodas' || tr === 'esteira')) { velMax = velocidadeDoCircuito(projeto, m.peso || 250); velDoCircuito = true; }
  return { nome: R.nome || R.id || 'robô', l: m.l, p: m.p, a: m.a, massa: m.peso || 250, bitola: m.l * 0.82, velMax, velDoCircuito, tracao: tr, tauMotor: tr === 'pernas' ? 0.12 : 0.07 };
}

// ---------------------------------------------------------------- a bancada: tudo andando junto
export class Bancada {
  constructor({ perfil, fiacao = FIACAO_PADRAO(), mundo = new Mundo(), x = 0, z = 0, ang = 0 } = {}) {
    this.perfil = perfil; this.fiacao = fiacao; this.mundo = mundo;
    const c = conferirFiacao(fiacao);
    this.conferencia = c;
    this.placa = new Placa();
    this.robo = new RoboFisico(perfil, x, z, ang).ligarAoMundo(mundo);
    mundo.adicionar(this.robo);
    this.servos = { servo1: 90 };
    this.controle = { frente: 0, tras: 0, esq: 0, dir: 0 };
    this.bateria = 1.0;               // 0..1 (descarga simples só para a tela)
    this.ledNivel = 0; this.buzzerAtivo = false; this.t = 0;
    this._acumulo = 0;
  }
  carregar(bytes) { this.placa.carregarBytes(bytes); this.t = 0; }
  _p(peca, papel) { return this.fiacao[peca]?.[papel]; }
  // lê o mundo e põe nos pinos de entrada
  _sensores() {
    const f = this.fiacao, r = this.robo, w = this.mundo, P = this.placa;
    const a = this.perfil;
    for (const lado of ['borda_esq', 'borda_dir']) {
      if (!f[lado]) continue;
      const [fx, fz] = PECAS[lado].posicao;
      P.entrada(f[lado].sinal, r.vazioEm(w, fx * a.l, fz * a.p) ? 1 : 0);       // 1 = vazio (sem chão embaixo)
    }
    if (f.distancia) {
      const d = r.distancia(w, 0, a.p / 2, 0, PECAS.distancia.alcance);
      P.entradaAnalogica(f.distancia.sinal, d === Infinity ? 0 : 5 * (1 - d / PECAS.distancia.alcance));
    }
    if (f.para_choque) P.entrada(f.para_choque.sinal, r.batendo('frente') ? 1 : 0);
    if (f.controle) for (const canal of ['frente', 'tras', 'esq', 'dir']) if (f.controle[canal]) P.entradaAnalogica(f.controle[canal], 5 * Math.max(0, Math.min(1, +this.controle[canal] || 0)));
  }
  // o que o controle remoto está mandando agora (0 a 1 em cada canal); a tela ou o teste chamam isto
  comandoRemoto({ frente = 0, tras = 0, esq = 0, dir = 0 } = {}) { this.controle = { frente, tras, esq, dir }; }
  // lê os pinos de saída e comanda o robô
  _atuadores() {
    const f = this.fiacao, P = this.placa, r = this.robo;
    const motor = (m) => {
      if (!f[m]) return 0;
      const i1 = P.lerPino(f[m].in1), i2 = P.lerPino(f[m].in2), en = P.nivelSaida(f[m].en);
      return (i1 - i2) * en;
    };
    r.cmd.esq = motor('motor_esq'); r.cmd.dir = motor('motor_dir');
    this.ledNivel = f.led ? P.nivelSaida(f.led.sinal) || P.lerPino(f.led.sinal) : 0;
    this.buzzerAtivo = f.buzzer ? P.medidor[pinoParaPorta(f.buzzer.sinal).d].bordas > 0 && P.cpu.cycles - P.medidor[pinoParaPorta(f.buzzer.sinal).d].ultimaBorda < HZ * 0.02 : false;
    if (f.servo1) { const us = P.pulsoUs(f.servo1.sinal); if (us > 0) this.servos.servo1 = Math.max(0, Math.min(180, (us - 500) / 2000 * 180)); }
  }
  // avança `seg` segundos de mundo (placa e física no mesmo relógio)
  avancar(seg) {
    const n = Math.round(seg / PASSO);
    for (let i = 0; i < n; i++) {
      this._sensores();
      this.placa.rodarCiclos(Math.round(HZ * PASSO));
      this._atuadores();
      this.mundo.passo(PASSO);
      this.t += PASSO;
      this.bateria = Math.max(0, this.bateria - PASSO * (Math.abs(this.robo.cmd.esq) + Math.abs(this.robo.cmd.dir)) * 0.0004);
      if (this.placa.travada) break;
    }
  }
}
