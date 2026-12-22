// oficina_compilador.js — a "Programação" da ROBOFICINA: linguagem em português que vira código de máquina AVR de verdade.
// O texto é traduzido para assembly AVR e montado pelo montador do avr8js; o resultado roda na Placa simulada (oficina_avr.js).
// Escrito pelo Claude em 18/11/2026 (infraestrutura). Roda no Node e no navegador.
//
// Linguagem (uma instrução por linha; blocos com ":" e recuo, como em Python; "#" começa comentário):
//   entrada D2            entrada D2 pullup        saida D13
//   variavel x = 10       x = x + 1      x = A0 (leitura analógica 0–255)      x = D2 (0 ou 1)
//   ligar D13   desligar D13   inverter D13
//   pwm D5 = 128          (0–255; pinos D3 D5 D6 D9 D10 D11)       servo D9 = 90   (graus 0–180; só D9 e D10)
//   esperar 500 ms        esperar 2 s
//   serial "texto"        serial x
//   repetir sempre:       repetir 5 vezes:       enquanto x < 10:
//   se D2 = alto:  /  senao:        se A0 > 100:       se x == 3:
//   pare
import { assemble } from './vendor/avr8js/utils/assembler.js';
import { pinoParaPorta } from './oficina_avr.js';

const IO = { B: { pin: 0x03, ddr: 0x04, port: 0x05 }, C: { pin: 0x06, ddr: 0x07, port: 0x08 }, D: { pin: 0x09, ddr: 0x0a, port: 0x0b } };
// PWM por hardware: pino -> {timer, canal}
const PWM = { D6: { t: 0, c: 'A' }, D5: { t: 0, c: 'B' }, D11: { t: 2, c: 'A' }, D3: { t: 2, c: 'B' }, D9: { t: 1, c: 'A' }, D10: { t: 1, c: 'B' } };
const REG_VAR = ['r18', 'r19', 'r20', 'r21', 'r22', 'r23'];

const sa = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');       // sem acento

export class ErroLinha extends Error { constructor(linha, msg) { super(`linha ${linha}: ${msg}`); this.linha = linha; this.msg = msg; } }

function limpar(src) {
  const linhas = [];
  src.split(/\r?\n/).forEach((bruta, i) => {
    let t = bruta.replace(/\t/g, '    ');
    // tira comentário fora de aspas
    let dentro = false, corte = -1;
    for (let k = 0; k < t.length; k++) { if (t[k] === '"') dentro = !dentro; if (t[k] === '#' && !dentro) { corte = k; break; } }
    if (corte >= 0) t = t.slice(0, corte);
    if (!t.trim()) return;
    linhas.push({ n: i + 1, indent: t.length - t.trimStart().length, texto: t.trim() });
  });
  return linhas;
}

export function compilar(fonte) {
  const erros = [];
  const linhas = limpar(fonte);
  const usados = { saida: new Set(), entrada: new Map(), pwm: new Set(), servo: new Set() };
  const vars = {};
  const asm = [];
  let rot = 0, usaDelay = false, usaSerial = false, usaImprimir = false, usaServoCalc = false, usaAnalog = false;
  const novoRot = (p = 'L') => `${p}${++rot}`;
  const emit = (...ls) => asm.push(...ls.map(l => (l.endsWith(':') ? l : '  ' + l)));

  const pino = (txt, n) => {
    try { const p = pinoParaPorta(txt); return { ...p, nome: txt.toUpperCase(), io: IO[p.porta] }; }
    catch (e) { throw new ErroLinha(n, `pino "${txt}" não existe (use D0 a D13 ou A0 a A5)`); }
  };
  const reg = (nome, n) => { const r = vars[nome]; if (!r) throw new ErroLinha(n, `variável "${nome}" não foi criada (use: variavel ${nome} = 0)`); return r; };
  const num = (t, n, a = 0, b = 255) => {
    const v = /^0x[0-9a-f]+$/i.test(t) ? parseInt(t, 16) : Number(t);
    if (!Number.isFinite(v) || !/^-?(\d+|0x[0-9a-f]+)$/i.test(t)) throw new ErroLinha(n, `"${t}" não é um número`);
    if (v < a || v > b) throw new ErroLinha(n, `${v} fora do limite (${a} a ${b})`);
    return v;
  };
  const ehNum = (t) => /^-?(\d+|0x[0-9a-f]+)$/i.test(t);
  const ehPino = (t) => /^(D\d{1,2}|A[0-5])$/i.test(t);

  // carrega um valor (número, variável, A0, D2) no registrador `alvo` (r16..r31)
  function carregar(alvo, t, n) {
    t = t.trim();
    if (ehNum(t)) { emit(`LDI ${alvo}, ${num(t, n)}`); return; }
    if (/^A[0-5]$/i.test(t)) { usaAnalog = true; const c = +t[1]; emit(`LDI r16, ${0x60 | c}`, `STS 0x7C, r16`, `LDI r16, 0xC7`, `STS 0x7A, r16`, `${novoRot('Ae')}:`);
      const l = `Ae${rot}`; emit(`LDS r16, 0x7A`, `SBRC r16, 6`, `RJMP ${l}`, `LDS ${alvo}, 0x79`); return; }
    if (ehPino(t)) { const p = pino(t, n); entradaImplicita(p); emit(`LDI ${alvo}, 0`, `SBIC ${p.io.pin}, ${p.bit}`, `LDI ${alvo}, 1`); return; }
    if (vars[t]) { if (vars[t] !== alvo) emit(`MOV ${alvo}, ${vars[t]}`); return; }
    throw new ErroLinha(n, `não entendi o valor "${t}"`);
  }
  function entradaImplicita(p) {
    if (!usados.saida.has(p.nome) && !usados.entrada.has(p.nome)) usados.entrada.set(p.nome, false);
  }

  // condição: devolve o rótulo de "falso" já emitido o salto; o fluxo normal continua quando é verdadeira
  function condicao(txt, n, rotFalso) {
    let t = sa(txt.trim()).replace(/\s+/g, ' ');
    let neg = false;
    if (/^nao /.test(t)) { neg = true; t = t.slice(4); }
    let m = /^(\S+?)\s*(==|!=|<=|>=|=|<|>)\s*(\S+)$/.exec(t);
    if (!m) m = /^(\S+)\s+(igual a|diferente de|maior que|menor que)\s+(\S+)$/.exec(t);
    if (!m && ehPino(t.toUpperCase())) m = [t, t, '=', 'alto'];
    if (!m) throw new ErroLinha(n, `condição não entendida: "${txt.trim()}" (exemplos: D2 = alto, A0 > 100, x == 3)`);
    let [, a, op, b] = m;
    op = { 'igual a': '==', 'diferente de': '!=', 'maior que': '>', 'menor que': '<', '=': '==' }[op] || op;
    const alto = { alto: '1', ligado: '1', baixo: '0', desligado: '0' };
    if (alto[b]) b = alto[b];
    if (neg) op = { '==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>' }[op];
    // pino digital contra 0/1: usa SBIS/SBIC direto
    if (ehPino(a.toUpperCase()) && !/^A/i.test(a) && ehNum(b) && (op === '==' || op === '!=') && (b === '0' || b === '1')) {
      const p = pino(a.toUpperCase(), n); entradaImplicita(p);
      const quer1 = (b === '1') === (op === '==');
      emit(quer1 ? `SBIS ${p.io.pin}, ${p.bit}` : `SBIC ${p.io.pin}, ${p.bit}`, `RJMP ${rotFalso}`);
      return;
    }
    carregar('r16', a.replace(/^([da]\d+)$/i, (s) => s.toUpperCase()), n);
    if (ehNum(b)) emit(`CPI r16, ${num(b, n)}`);
    else { carregar('r17', b.replace(/^([da]\d+)$/i, (s) => s.toUpperCase()), n); emit(`CP r16, r17`); }
    const v = novoRot('Cv');
    switch (op) {
      case '==': emit(`BREQ ${v}`, `RJMP ${rotFalso}`, `${v}:`); break;
      case '!=': emit(`BRNE ${v}`, `RJMP ${rotFalso}`, `${v}:`); break;
      case '<': emit(`BRLO ${v}`, `RJMP ${rotFalso}`, `${v}:`); break;
      case '>=': emit(`BRSH ${v}`, `RJMP ${rotFalso}`, `${v}:`); break;
      case '>': { const f2 = novoRot('Cf'); emit(`BREQ ${f2}`, `BRSH ${v}`, `${f2}:`, `RJMP ${rotFalso}`, `${v}:`); break; }     // igual => falso
      case '<=': emit(`BREQ ${v}`, `BRLO ${v}`, `RJMP ${rotFalso}`, `${v}:`); break;
      default: throw new ErroLinha(n, `operador "${op}" não existe`);
    }
  }

  // ------------- pré-varredura (pinos de saída e PWM) para configurar tudo no começo
  for (const L of linhas) {
    const t = sa(L.texto).trim(); let m;
    if ((m = /^(ligar|desligar|inverter|saida)\s+(\w+)$/i.exec(t))) { try { usados.saida.add(pino(m[2].toUpperCase(), L.n).nome); } catch (e) { erros.push({ linha: L.n, msg: e.msg }); } }
    if ((m = /^pwm\s+(\w+)\s*=/i.exec(t))) { const p = m[1].toUpperCase(); if (!PWM[p]) erros.push({ linha: L.n, msg: `${p} não tem PWM (use D3 D5 D6 D9 D10 D11)` }); else { usados.pwm.add(p); usados.saida.add(p); } }
    if ((m = /^servo\s+(\w+)\s*=/i.exec(t))) { const p = m[1].toUpperCase(); if (p !== 'D9' && p !== 'D10') erros.push({ linha: L.n, msg: `servo só nos pinos D9 e D10 (${p} não serve)` }); else { usados.servo.add(p); usados.saida.add(p); } }
    if ((m = /^entrada\s+(\w+)(\s+pullup)?$/i.exec(t))) { try { usados.entrada.set(pino(m[1].toUpperCase(), L.n).nome, !!m[2]); } catch (e) { erros.push({ linha: L.n, msg: e.msg }); } }
  }
  for (const p of usados.pwm) if (usados.servo.size && PWM[p].t === 1) erros.push({ linha: 0, msg: `${p}: o Timer1 não pode fazer PWM e servo ao mesmo tempo` });
  for (const p of usados.saida) if (usados.entrada.has(p)) usados.entrada.delete(p);
  if (erros.length) return { erros, asm: '', bytes: new Uint8Array(0) };

  // ------------- cabeça: pilha e pinos
  emit(`LDI r16, 0xFF`, `OUT 0x3D, r16`, `LDI r16, 0x08`, `OUT 0x3E, r16`);          // SP = 0x08FF
  for (const letra of ['B', 'C', 'D']) {
    let ddr = 0, port = 0;
    for (const nome of usados.saida) { const p = pinoParaPorta(nome); if (p.porta === letra) ddr |= 1 << p.bit; }
    for (const [nome, pull] of usados.entrada) { const p = pinoParaPorta(nome); if (p.porta === letra && pull) port |= 1 << p.bit; }
    if (ddr) emit(`LDI r16, ${ddr}`, `OUT ${IO[letra].ddr}, r16`);
    if (port) emit(`LDI r16, ${port}`, `OUT ${IO[letra].port}, r16`);
  }
  const t0 = [...usados.pwm].filter(p => PWM[p].t === 0), t2 = [...usados.pwm].filter(p => PWM[p].t === 2), t1 = [...usados.pwm].filter(p => PWM[p].t === 1);
  if (t0.length) { emit(`LDI r16, ${0x03 | t0.reduce((s, p) => s | (PWM[p].c === 'A' ? 0x80 : 0x20), 0)}`, `OUT 0x24, r16`, `LDI r16, 3`, `OUT 0x25, r16`); }
  if (t2.length) { emit(`LDI r16, ${0x03 | t2.reduce((s, p) => s | (PWM[p].c === 'A' ? 0x80 : 0x20), 0)}`, `STS 0xB0, r16`, `LDI r16, 4`, `STS 0xB1, r16`); }
  if (t1.length) { emit(`LDI r16, ${0x01 | t1.reduce((s, p) => s | (PWM[p].c === 'A' ? 0x80 : 0x20), 0)}`, `STS 0x80, r16`, `LDI r16, 0x0B`, `STS 0x81, r16`); }
  if (usados.servo.size) {      // Timer1 modo 14 (rápido, topo ICR1), prescaler 8: 0,5 µs por contagem; período de 20 ms
    emit(`LDI r16, ${0x02 | [...usados.servo].reduce((s, p) => s | (p === 'D9' ? 0x80 : 0x20), 0)}`, `STS 0x80, r16`, `LDI r16, 0x1A`, `STS 0x81, r16`,
      `LDI r16, 0x9C`, `STS 0x87, r16`, `LDI r16, 0x3F`, `STS 0x86, r16`);
  }
  if (usaSerialAntes(linhas)) { usaSerial = true; emit(`LDI r16, 103`, `STS 0xC4, r16`, `LDI r16, 0x08`, `STS 0xC1, r16`); }
  function usaSerialAntes(ls) { return ls.some(l => /^serial\b/i.test(sa(l.texto))); }

  // ------------- corpo: blocos por recuo
  const pilha = [];          // blocos abertos {indent, tipo, rotFim, rotFalso, ...}
  let pararPendente = false;
  const fecharAte = (indent) => {
    while (pilha.length && pilha[pilha.length - 1].indent >= indent) {
      const b = pilha.pop();
      if (b.tipo === 'se') { b.fechado = true; emit(`${b.rotFalso}:`); b.temSenao = false; ultimoSe = b; }
      else if (b.tipo === 'senao') { emit(`${b.rotFim}:`); ultimoSe = null; }
      else if (b.tipo === 'sempre') { emit(`RJMP ${b.rotIni}`); }
      else if (b.tipo === 'vezes') { emit(`POP r16`, `DEC r16`, `PUSH r16`, `BREQ ${b.rotFim}`, `RJMP ${b.rotIni}`, `${b.rotFim}:`, `POP r16`); }
      else if (b.tipo === 'enquanto') { emit(`RJMP ${b.rotIni}`, `${b.rotFalso}:`); }
    }
  };
  let ultimoSe = null;
  let indentAnterior = 0;
  for (const L of linhas) {
    const n = L.n;
    try {
      let t = sa(L.texto).trim().replace(/^\S+/, w => w.toLowerCase()).replace(/\b(SEMPRE|VEZES?|MS|PULLUP)\b/gi, w => w.toLowerCase());
      if (/^senao\s*:$/.test(t)) {
        fecharAte(L.indent + 1);                              // fecha só o que está mais fundo que o "se"
        const b = pilha[pilha.length - 1];
        if (!b || b.tipo !== 'se' || b.indent !== L.indent) throw new ErroLinha(n, '"senao" precisa vir logo depois de um bloco "se" no mesmo recuo');
        pilha.pop(); const fim = novoRot('Sf'); emit(`RJMP ${fim}`, `${b.rotFalso}:`);
        pilha.push({ indent: L.indent, tipo: 'senao', rotFim: fim });
        continue;
      }
      fecharAte(L.indent);                                    // uma linha no mesmo recuo (ou menor) do cabeçalho encerra o bloco
      let m;
      if ((m = /^repetir sempre\s*:$/.exec(t))) { const ini = novoRot('Rs'); emit(`${ini}:`); pilha.push({ indent: L.indent, tipo: 'sempre', rotIni: ini }); indentAnterior = L.indent + 4; continue; }
      if ((m = /^repetir (\d+) vezes?\s*:$/.exec(t))) { const ini = novoRot('Rv'), fim = novoRot('Rf'); emit(`LDI r16, ${num(m[1], n, 1, 255)}`, `PUSH r16`, `${ini}:`); pilha.push({ indent: L.indent, tipo: 'vezes', rotIni: ini, rotFim: fim }); indentAnterior = L.indent + 4; continue; }
      if ((m = /^enquanto (.+):$/.exec(t))) { const ini = novoRot('Eq'), falso = novoRot('Ef'); emit(`${ini}:`); condicao(m[1], n, falso); pilha.push({ indent: L.indent, tipo: 'enquanto', rotIni: ini, rotFalso: falso }); indentAnterior = L.indent + 4; continue; }
      if ((m = /^se (.+):$/.exec(t))) { const falso = novoRot('Sn'); condicao(m[1], n, falso); pilha.push({ indent: L.indent, tipo: 'se', rotFalso: falso }); indentAnterior = L.indent + 4; continue; }
      indentAnterior = L.indent;
      if ((m = /^entrada\s+(\w+)(\s+pullup)?$/.exec(t)) || /^saida\s+\w+$/.test(t)) continue;      // já configurados na cabeça
      if ((m = /^variavel (\w+)\s*=\s*(.+)$/.exec(t))) {
        if (vars[m[1]]) throw new ErroLinha(n, `variável "${m[1]}" já existe`);
        if (Object.keys(vars).length >= REG_VAR.length) throw new ErroLinha(n, `no máximo ${REG_VAR.length} variáveis`);
        vars[m[1]] = REG_VAR[Object.keys(vars).length];
        // "variavel c = a + b" (achado do VIGIA, 25/11/2026): cria a variável e cai na conta de baixo como "c = a + b"
        if (/^\S+\s*[+-]\s*\S+$/.test(m[2]) && !ehNum(m[2])) { t = `${m[1]} = ${m[2]}`; }
        else { carregar(vars[m[1]], m[2].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n); continue; }
      }
      if ((m = /^(\w+)\s*=\s*(\S+)\s*([+-])\s*(\S+)$/.exec(t)) && vars[m[1]]) {
        const r = reg(m[1], n); carregar('r16', m[2].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n);
        if (ehNum(m[4])) { const k = num(m[4], n); emit(m[3] === '+' ? `SUBI r16, ${(256 - k) & 255}` : `SUBI r16, ${k}`); }
        else { carregar('r17', m[4].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n); emit(m[3] === '+' ? `ADD r16, r17` : `SUB r16, r17`); }
        emit(`MOV ${r}, r16`); continue;
      }
      if ((m = /^(\w+)\s*=\s*(\S+)$/.exec(t)) && vars[m[1]]) { carregar(vars[m[1]], m[2].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n); continue; }
      if ((m = /^(\w+)\s*=\s*[^=]/.exec(t)) && !vars[m[1]] && !/^(pwm|servo|variavel)/.test(t)) throw new ErroLinha(n, `variável "${m[1]}" não foi criada (use: variavel ${m[1]} = 0)`);
      if ((m = /^(ligar|desligar|inverter)\s+(\w+)$/.exec(t))) {
        const p = pino(m[2].toUpperCase(), n);
        if (m[1] === 'ligar') emit(`SBI ${p.io.port}, ${p.bit}`); else if (m[1] === 'desligar') emit(`CBI ${p.io.port}, ${p.bit}`);
        else emit(`SBIS ${p.io.pin}, ${p.bit}`, `RJMP Iv${++rot}a`, `CBI ${p.io.port}, ${p.bit}`, `RJMP Iv${rot}b`, `Iv${rot}a:`, `SBI ${p.io.port}, ${p.bit}`, `Iv${rot}b:`);
        continue;
      }
      if ((m = /^pwm\s+(\w+)\s*=\s*(\S+)$/.exec(t))) {
        const p = m[1].toUpperCase(), c = PWM[p];
        carregar('r16', m[2].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n);
        const end = c.t === 0 ? (c.c === 'A' ? 0x47 : 0x48) : c.t === 2 ? (c.c === 'A' ? 0xB3 : 0xB4) : (c.c === 'A' ? 0x88 : 0x8A);
        emit(`STS ${end}, r16`); continue;
      }
      if ((m = /^servo\s+(\w+)\s*=\s*(\S+)$/.exec(t))) {
        const p = m[1].toUpperCase();
        if (ehNum(m[2])) { const g = num(m[2], n, 0, 180), tk = 1000 + Math.round(g * 4000 / 180); emit(`LDI r17, ${tk >> 8}`, `LDI r16, ${tk & 255}`); }
        else { usaServoCalc = true; carregar('r16', m[2].replace(/^([da]\d+)$/i, s => s.toUpperCase()), n); emit(`RCALL servo_calc`); }
        // escrita de 16 bits: primeiro o byte alto (r17), depois o baixo (r16)
        emit(`STS ${p === 'D9' ? 0x89 : 0x8B}, r17`, `STS ${p === 'D9' ? 0x88 : 0x8A}, r16`); continue;
      }
      if ((m = /^esperar (\d+)\s*(ms|s)$/.exec(t))) {
        usaDelay = true; const v = num(m[1], n, 1, 65535) * (m[2] === 's' ? 1000 : 1);
        if (v > 65535) throw new ErroLinha(n, 'espera máxima: 65 s'); emit(`LDI r24, ${v & 255}`, `LDI r25, ${v >> 8}`, `RCALL atraso_ms`); continue;
      }
      if ((m = /^serial\s+"(.*)"$/.exec(L.texto.trim().replace(/^Serial/i, 'serial').replace(/^serial/i, 'serial')))) {
        usaSerial = true;
        for (const ch of (m[1] + '\n')) { emit(`LDI r16, ${ch.charCodeAt(0) & 255}`, `RCALL tx_byte`); }
        continue;
      }
      if ((m = /^serial\s+(\w+)$/.exec(t))) { usaSerial = true; usaImprimir = true; carregar('r16', m[1], n); emit(`RCALL imprimir_num`); continue; }
      if (/^pare$/.test(t)) { const l = novoRot('Pare'); emit(`${l}:`, `RJMP ${l}`); continue; }
      throw new ErroLinha(n, `não entendi: "${L.texto.trim()}"`);
    } catch (e) {
      if (e instanceof ErroLinha) erros.push({ linha: e.linha, msg: e.msg }); else throw e;
    }
  }
  fecharAte(0);
  emit(`FimPrograma:`, `RJMP FimPrograma`);     // se o programa não tem laço, para aqui

  // ------------- sub-rotinas
  if (usaDelay) {
    asm.push(`atraso_ms:`);       // r25:r24 = milissegundos (16 MHz: 1 ms = 16000 ciclos)
    emit(`PUSH r30`, `PUSH r31`, `am_ext:`, `LDI r30, 0x9E`, `LDI r31, 0x0F`, `am_int:`, `SBIW r30, 1`, `BRNE am_int`, `SBIW r24, 1`, `BRNE am_ext`, `POP r31`, `POP r30`, `RET`);
  }
  if (usaSerial) {
    asm.push(`tx_byte:`); emit(`txw:`, `LDS r17, 0xC0`, `SBRS r17, 5`, `RJMP txw`, `STS 0xC6, r16`, `RET`);
  }
  if (usaImprimir) {
    asm.push(`imprimir_num:`);         // r16 = valor 0–255 -> decimal + \n
    emit(`PUSH r17`, `PUSH r18`, `MOV r18, r16`, `LDI r17, 0`,
      `ci:`, `CPI r18, 100`, `BRLO cd`, `SUBI r18, 100`, `INC r17`, `RJMP ci`, `cd:`,
      `CPI r17, 0`, `BREQ ci0`, `MOV r16, r17`, `SUBI r16, 208`, `RCALL tx_byte`, `LDI r17, 1`, `RJMP ci1`, `ci0:`, `LDI r17, 0`, `ci1:`,
      `PUSH r17`, `LDI r17, 0`, `cj:`, `CPI r18, 10`, `BRLO ck`, `SUBI r18, 10`, `INC r17`, `RJMP cj`, `ck:`,
      `POP r16`, `CPI r16, 0`, `BRNE cmostra`, `CPI r17, 0`, `BREQ cu`, `cmostra:`, `MOV r16, r17`, `SUBI r16, 208`, `RCALL tx_byte`, `cu:`,
      `MOV r16, r18`, `SUBI r16, 208`, `RCALL tx_byte`, `LDI r16, 10`, `RCALL tx_byte`, `POP r18`, `POP r17`, `RET`);
  }
  if (usaServoCalc) {
    asm.push(`servo_calc:`);          // r16 = graus (0–180) -> r17:r16 = 1000 + 22*graus (contagens de 0,5 µs)
    emit(`CPI r16, 181`, `BRLO sc_ok`, `LDI r16, 180`, `sc_ok:`, `LDI r17, 22`, `MUL r16, r17`, `LDI r16, 0xE8`, `LDI r17, 0x03`, `ADD r16, r0`, `ADC r17, r1`, `CLR r1`, `RET`);
  }
  if (erros.length) return { erros, asm: asm.join('\n'), bytes: new Uint8Array(0), usados, vars };
  const r = assemble(asm.join('\n'));
  if (r.errors.length) return { erros: r.errors.map(e => ({ linha: 0, msg: 'montador: ' + e })), asm: asm.join('\n'), bytes: new Uint8Array(0), usados, vars };
  return { erros: [], asm: asm.join('\n'), bytes: r.bytes, usados, vars, tamanho: r.bytes.length };
}

// ======================================================================== entrada simples para o triângulo (VIGIA / FORJA)
// Compila, grava numa placa nova, roda `seg` segundos e devolve o que saiu pelos pinos (JSON dentro, JSON fora).
import { Placa } from './oficina_avr.js';
export function executarFonte(cfg) {
  const c = compilar(String(cfg.fonte ?? ''));
  if (c.erros.length) return { erros: c.erros.map(e => e.msg), tamanho: 0 };
  const p = new Placa(); p.carregarBytes(c.bytes);
  for (const [pino, v] of Object.entries(cfg.entradas || {})) p.entrada(pino, v);
  for (const [pino, v] of Object.entries(cfg.analogicas || {})) p.entradaAnalogica(pino, v);
  p.rodarSegundos(Math.min(2, Math.max(0.001, cfg.seg ?? 0.1)));
  const saida = { erros: [], tamanho: c.tamanho, serial: p.serial, travada: p.travada, niveis: {}, duty: {}, bordas: {}, pulsoUs: {} };
  for (const n of cfg.ler || []) { saida.niveis[n] = p.lerPino(n); saida.duty[n] = p.nivelSaida(n); const k = Number(String(n).replace(/\D/g, '')); saida.bordas[n] = p.medidor[/^A/i.test(n) ? 14 + k : k].bordas; saida.pulsoUs[n] = p.pulsoUs(n); }
  return saida;
}
