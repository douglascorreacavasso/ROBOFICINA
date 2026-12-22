// oficina_avr.js — a placa Arduino Uno (ATmega328P, 16 MHz) simulada de verdade, no navegador e no Node.
// Roda o código de máquina (instrução por instrução) com o avr8js (MIT, wokwi), convertido sem executar nada baixado.
// Escrito pelo Claude em 18/11/2026 (infraestrutura da ROBOFICINA). Não depende de three.js nem de tela: dá para testar no Node.
import {
  CPU, avrInstruction, AVRIOPort, AVRTimer, AVRADC, AVRUSART, AVREEPROM, EEPROMMemoryBackend,
  portBConfig, portCConfig, portDConfig, timer0Config, timer1Config, timer2Config, adcConfig, usart0Config, eepromConfig,
  PinState, AVRClock, clockConfig
} from './vendor/avr8js/index.js';

export const HZ = 16_000_000;
export const FLASH_BYTES = 32 * 1024;
export const SRAM_BYTES = 2048;

// Pinagem da Uno: D0–D7 = PORTD0–7; D8–D13 = PORTB0–5; A0–A5 = PORTC0–5 (e canais 0–5 do ADC).
export function pinoParaPorta(nome) {
  const s = String(nome).trim().toUpperCase();
  let m = /^D?(\d{1,2})$/.exec(s);
  if (m) { const n = +m[1]; if (n <= 7) return { porta: 'D', bit: n, d: n }; if (n <= 13) return { porta: 'B', bit: n - 8, d: n }; }
  m = /^A([0-5])$/.exec(s);
  if (m) return { porta: 'C', bit: +m[1], d: 14 + +m[1], analogico: +m[1] };
  throw new Error(`pino desconhecido: ${nome} (use D0–D13 ou A0–A5)`);
}

export class Placa {
  constructor() {
    this.prog = new Uint16Array(FLASH_BYTES / 2);
    this.cpu = new CPU(this.prog, SRAM_BYTES);
    this.portas = { B: new AVRIOPort(this.cpu, portBConfig), C: new AVRIOPort(this.cpu, portCConfig), D: new AVRIOPort(this.cpu, portDConfig) };
    this.relogio = new AVRClock(this.cpu, HZ, clockConfig);
    this.timers = [new AVRTimer(this.cpu, timer0Config), new AVRTimer(this.cpu, timer1Config), new AVRTimer(this.cpu, timer2Config)];
    this.adc = new AVRADC(this.cpu, adcConfig);
    this.usart = new AVRUSART(this.cpu, usart0Config, HZ);
    this.eeprom = new AVREEPROM(this.cpu, new EEPROMMemoryBackend(1024), eepromConfig);
    this.serial = '';
    this.aoSerial = null;
    this.usart.onByteTransmit = (b) => { const c = String.fromCharCode(b); this.serial += c; if (this.serial.length > 4000) this.serial = this.serial.slice(-3000); if (this.aoSerial) this.aoSerial(c); };
    // medidor de PWM / pulso de servo por pino (13 digitais + 6 analógicos como digitais)
    this.medidor = {};
    for (const [letra, porta] of Object.entries(this.portas)) {
      const nbits = letra === 'B' ? 6 : (letra === 'C' ? 6 : 8);
      for (let b = 0; b < nbits; b++) {
        const d = pinoParaPorta(letra === 'D' ? 'D' + b : letra === 'B' ? 'D' + (b + 8) : 'A' + b).d;
        this.medidor[d] = { subiu: -1, desceu: -1, alto: 0, periodo: 0, nivel: 0, ultimaBorda: 0, bordas: 0, pulsoUs: 0 };
      }
      porta.addListener((valor, antigo) => {
        const diff = valor ^ antigo;
        if (!diff) return;
        for (let b = 0; b < nbits; b++) {
          if (!(diff & (1 << b))) continue;
          const d = pinoParaPorta(letra === 'D' ? 'D' + b : letra === 'B' ? 'D' + (b + 8) : 'A' + b).d;
          const m = this.medidor[d], agora = this.cpu.cycles;
          m.bordas++;
          m.ultimaBorda = agora;
          if (valor & (1 << b)) { if (m.subiu >= 0) m.periodo = agora - m.subiu; m.subiu = agora; m.nivel = 1; }
          else { m.desceu = agora; m.nivel = 0; if (m.subiu >= 0) { m.alto = agora - m.subiu; m.pulsoUs = m.alto / (HZ / 1e6); } }
        }
      });
    }
    this.ciclosTotais = 0;
    this.travada = null;
    this.hex = null;
  }

  // ---- carregar programa: bytes de código de máquina (do montador) ou texto Intel HEX
  carregarBytes(bytes) {
    if (bytes.length > FLASH_BYTES) throw new Error('programa maior que a flash de 32 KB');
    new Uint8Array(this.prog.buffer).fill(0); new Uint8Array(this.prog.buffer).set(bytes);
    this.reiniciar();
  }
  carregarHex(texto) {
    const mem = new Uint8Array(FLASH_BYTES);
    for (const linha of texto.split(/\r?\n/)) {
      if (!linha.startsWith(':')) continue;
      const n = parseInt(linha.substr(1, 2), 16), end = parseInt(linha.substr(3, 4), 16), tipo = parseInt(linha.substr(7, 2), 16);
      if (tipo !== 0) continue;
      for (let i = 0; i < n; i++) mem[end + i] = parseInt(linha.substr(9 + i * 2, 2), 16);
    }
    this.carregarBytes(mem);
  }
  reiniciar() {
    this.cpu.reset(); this.cpu.cycles = 0; this.ciclosTotais = 0; this.serial = ''; this.travada = null;
    for (const m of Object.values(this.medidor)) Object.assign(m, { subiu: -1, desceu: -1, alto: 0, periodo: 0, nivel: 0, ultimaBorda: 0, bordas: 0, pulsoUs: 0 });
    for (const p of Object.values(this.portas)) { p.writeGpio?.(0, 0); }
  }

  // ---- rodar por um tempo simulado
  rodarCiclos(n) {
    const cpu = this.cpu, fim = cpu.cycles + n;
    try {
      while (cpu.cycles < fim) { avrInstruction(cpu); cpu.tick(); }
    } catch (e) { this.travada = String(e && e.message || e); }
    this.ciclosTotais = cpu.cycles;
  }
  rodarSegundos(s) { this.rodarCiclos(Math.round(s * HZ)); }
  get segundos() { return this.cpu.cycles / HZ; }

  // ---- pinos
  // saída digital/PWM: nível 0..1 (PWM = tempo em alto médio); para quem lê de fora (motores, LED)
  nivelSaida(pino) {
    const { porta, bit, d } = typeof pino === 'object' ? pino : pinoParaPorta(pino);
    const ddr = this.cpu.data[{ B: 0x24, C: 0x27, D: 0x2a }[porta]];
    if (!(ddr & (1 << bit))) return 0;                                   // não é saída
    const m = this.medidor[d];
    const agora = this.cpu.cycles;
    // sem borda nova por mais de 3 períodos de 490 Hz (≈6 ms): vale o nível parado
    // PWM de verdade = período curto (< 10 ms, de 100 Hz para cima); pulso lento (servo, LED piscando) vale o nível do momento
    if (m.periodo > 0 && m.periodo < HZ * 0.01 && agora - m.ultimaBorda < Math.max(m.periodo * 3, HZ * 0.006)) return Math.min(1, Math.max(0, m.alto / m.periodo));
    return this.portas[porta].pinState(bit) === PinState.High ? 1 : 0;
  }
  // largura do último pulso em microssegundos (servo: 500–2500 µs)
  pulsoUs(pino) { const { d } = typeof pino === 'object' ? pino : pinoParaPorta(pino); return this.medidor[d].pulsoUs; }
  // entrada digital (botão, sensor): 0/1
  entrada(pino, valor) { const { porta, bit } = pinoParaPorta(pino); this.portas[porta].setPin(bit, !!valor); }
  // entrada analógica A0–A5 em volts (0–5 V)
  entradaAnalogica(pino, volts) { const { analogico } = pinoParaPorta(pino); if (analogico === undefined) throw new Error('não é pino analógico'); this.adc.channelValues[analogico] = Math.min(5, Math.max(0, volts)); }
  // leitura do que o programa mandou para o pino (digital)
  lerPino(pino) { const { porta, bit } = pinoParaPorta(pino); return this.portas[porta].pinState(bit) === PinState.High ? 1 : 0; }
  // mapa dos 20 pinos para a tela do Arduino
  fotoPinos() {
    const r = {};
    for (let i = 0; i < 14; i++) { const n = 'D' + i; const p = pinoParaPorta(n); const ddr = this.cpu.data[{ B: 0x24, D: 0x2a }[p.porta]]; r[n] = { saida: !!(ddr & (1 << p.bit)), nivel: this.lerPino(n), duty: +this.nivelSaida(n).toFixed(3), bordas: this.medidor[i].bordas }; }
    for (let i = 0; i < 6; i++) { const n = 'A' + i; const p = pinoParaPorta(n); const ddr = this.cpu.data[0x27]; r[n] = { saida: !!(ddr & (1 << p.bit)), nivel: this.lerPino(n), volts: this.adc.channelValues[i] ?? 0 }; }
    return r;
  }
}
