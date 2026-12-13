// oficina_mesa_arduino.js — a MESA DO ARDUINO visual (07/12/2026, Claude, pedido do doug: "a mesa específica de Arduino, um mimetismo daquele programa de mesa de Arduino").
// A placa no meio, as peças em volta, e os fios puxados com o mouse ou o dedo: aperte no terminal de uma peça, arraste até um pino da placa e solte
// (ou clique no terminal e depois no pino). Os pinos que servem para aquele terminal ficam verdes; ligar num pino que não serve é permitido, como na vida
// real, e a conferência acusa o erro. O modelo de dados é o mesmo da tabela de pinos (fiacao[peça][papel] = pino), então Programação e Bancada usam o que foi ligado aqui.
import { PECAS, conferirFiacao } from '/nucleo/oficina_robo.js';
import { pinoParaPorta } from '/nucleo/oficina_avr.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const W = 820, H = 470, BX = 170, BY = 170, BW = 480, BH = 130;
const CORES = { motor_esq: '#d98a8a', motor_dir: '#d9a98a', borda_esq: '#8ab4d9', borda_dir: '#8ad9c4', distancia: '#c4d98a', para_choque: '#b48ad9', led: '#d9d08a', buzzer: '#d98ac4', servo1: '#8ad98f', controle: '#d9b98a' };
const ROTULO = { in1: 'IN1', in2: 'IN2', en: 'EN', sinal: 'S', frente: 'F', tras: 'R', esq: 'E', dir: 'D' };
const PWM = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11']);
const DIGITAIS = [...Array(14)].map((_, i) => 'D' + (13 - i)), ANALOGICOS = [...Array(6)].map((_, i) => 'A' + i);

// posição de cada pino na placa desenhada (barra de cima: D13..D0; barra de baixo: A0..A5)
export function posPino(nome) {
  const q = pinoParaPorta(nome);
  if (q.analogico !== undefined) return { x: BX + BW - 200 + q.analogico * 30, y: BY + BH - 12, baixo: true };
  return { x: BX + 46 + (13 - q.d) * 30 + (q.d <= 7 ? 16 : 0), y: BY + 12, baixo: false };
}
export function serveParaTipo(pino, tipo) {
  const N = pino.toUpperCase();
  if (tipo === 'pwm') return PWM.has(N);
  if (tipo === 'servo') return N === 'D9' || N === 'D10';
  if (tipo === 'analogica') return N[0] === 'A';
  return true;
}
// onde fica cada peça (5 em cima, 5 embaixo) e os terminais dela
export function leiaute() {
  const pecas = Object.keys(PECAS), r = {};
  pecas.forEach((k, i) => {
    const cima = i < 5, col = i % 5, x = 14 + col * 160, y = cima ? 12 : H - 86, papeis = Object.keys(PECAS[k].pinos), larg = 148;
    const terms = {}; papeis.forEach((p, n) => { terms[p] = { x: x + larg / 2 + (n - (papeis.length - 1) / 2) * 32, y: cima ? y + 74 : y }; });
    r[k] = { x, y, larg, alt: 74, cima, terms };
  });
  return r;
}
function caminhoFio(t, p, i) {
  const ym = p.baixo ? p.y + 34 + (i % 6) * 5 : p.y - 34 - (i % 6) * 5;
  return `M${t.x},${t.y} L${t.x},${ym} L${p.x},${ym} L${p.x},${p.y}`;
}

export function svgMesa(fiacao, { armado = null } = {}) {
  const L = leiaute(), conf = conferirFiacao(fiacao);
  const tipoArmado = armado ? PECAS[armado.peca].pinos[armado.papel] : null;
  let s = `<svg id="mesaArduino" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;background:#161a22;border-radius:12px;touch-action:none;user-select:none">`;
  // placa
  s += `<rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" rx="10" fill="#1f6f8f" stroke="#2f8fb2"/><rect x="${BX + 16}" y="${BY + 44}" width="96" height="42" rx="4" fill="#20242c"/><text x="${BX + 64}" y="${BY + 70}" fill="#cfd6e4" font-size="11" text-anchor="middle">ATmega328P</text>`;
  s += `<rect x="${BX - 16}" y="${BY + 30}" width="34" height="30" rx="3" fill="#b9bec8"/><text x="${BX + 1}" y="${BY + 78}" fill="#9fb4c4" font-size="9" text-anchor="middle">USB</text><text x="${BX + BW - 110}" y="${BY + 72}" fill="#d7ecf5" font-size="16" font-weight="700">ARDUINO UNO</text>`;
  for (const n of [...DIGITAIS, ...ANALOGICOS]) {
    const p = posPino(n), ok = tipoArmado ? serveParaTipo(n, tipoArmado) : null;
    const cor = ok === null ? '#11151b' : ok ? '#8ad98f' : '#4a3d3d';
    s += `<g data-pino="${n}" style="cursor:pointer"><circle cx="${p.x}" cy="${p.y}" r="13" fill="transparent"/><rect x="${p.x - 7}" y="${p.y - 7}" width="14" height="14" rx="2" fill="${cor}" stroke="#cfd6e4" stroke-width="${ok ? 2 : 1}"/><text x="${p.x}" y="${p.baixo ? p.y - 12 : p.y + 22}" fill="${PWM.has(n) ? '#f0e0a0' : '#d7ecf5'}" font-size="9" text-anchor="middle">${n}${PWM.has(n) ? '~' : ''}</text></g>`;
  }
  // fios (por baixo das peças) e peças
  let i = 0, fios = '', caixas = '';
  for (const [k, def] of Object.entries(PECAS)) {
    const g = L[k], lig = fiacao[k] || {}, cor = CORES[k] || '#aab0c0';
    caixas += `<rect x="${g.x}" y="${g.y}" width="${g.larg}" height="${g.alt}" rx="9" fill="#242a36" stroke="${cor}" stroke-width="1.5"/><text x="${g.x + g.larg / 2}" y="${g.y + (g.cima ? 22 : 40)}" fill="#e6e9f2" font-size="11" text-anchor="middle">${esc(def.nome.split('(')[0].trim().slice(0, 25))}</text><text x="${g.x + g.larg / 2}" y="${g.y + (g.cima ? 38 : 56)}" fill="#aab0c0" font-size="10" text-anchor="middle">${esc(Object.entries(lig).map(([p, v]) => (ROTULO[p] || p) + '→' + v).join('  '))}</text>`;
    for (const [papel, t] of Object.entries(g.terms)) {
      const pino = lig[papel]; let errado = false;
      if (pino) { try { const p = posPino(pino); errado = !serveParaTipo(pino, def.pinos[papel]) || Object.entries(fiacao).some(([k2, l2]) => Object.entries(l2).some(([p2, v2]) => (k2 !== k || p2 !== papel) && String(v2).toUpperCase() === String(pino).toUpperCase())); fios += `<path d="${caminhoFio(t, p, i)}" fill="none" stroke="${errado ? '#ff6b6b' : cor}" stroke-width="${errado ? 3 : 2.2}" ${errado ? 'stroke-dasharray="6 4"' : ''} opacity=".9" stroke-linejoin="round"/><circle cx="${p.x}" cy="${p.y}" r="4" fill="${errado ? '#ff6b6b' : cor}"/>`; } catch (e) { /* pino inválido: sem fio */ } }
      const arm = armado && armado.peca === k && armado.papel === papel;
      caixas += `<g data-term="${k}|${papel}" style="cursor:grab"><circle cx="${t.x}" cy="${t.y}" r="15" fill="transparent"/><circle cx="${t.x}" cy="${t.y}" r="8" fill="${arm ? '#ffffff' : cor}" stroke="#11151b" stroke-width="2"/><text x="${t.x}" y="${g.cima ? t.y - 12 : t.y + 21}" fill="#e6e9f2" font-size="9" text-anchor="middle">${ROTULO[papel] || papel}</text></g>`;
      i++;
    }
  }
  s += fios + caixas + `<line id="mesaElastico" x1="0" y1="0" x2="0" y2="0" stroke="#ffffff" stroke-width="2.5" stroke-dasharray="5 4" visibility="hidden"/>`;
  s += `<text x="${W / 2}" y="${H - 96}" fill="${conf.ok ? '#8ad98f' : '#ff9a9a'}" font-size="12" text-anchor="middle">${conf.ok ? '✔ fiação conferida' : esc(conf.erros[0]).slice(0, 110)}</text></svg>`;
  return s;
}

// liga a interação. aoLigar(peca, papel, pino) é chamado quando um fio é puxado até um pino.
export function ligarMesa(el, fiacao, aoLigar, estado = {}) {
  const svg = el.querySelector('#mesaArduino'); if (!svg) return;
  const elastico = svg.querySelector('#mesaElastico');
  const pt = e => { const m = svg.getScreenCTM(); const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
  const pinoPerto = (x, y) => { let melhor = null, d = 18; for (const n of [...DIGITAIS, ...ANALOGICOS]) { const p = posPino(n), dd = Math.hypot(p.x - x, p.y - y); if (dd < d) { d = dd; melhor = n; } } return melhor; };
  let arrasto = null;
  svg.querySelectorAll('[data-term]').forEach(g => {
    g.addEventListener('pointerdown', e => {
      e.preventDefault(); const [peca, papel] = g.dataset.term.split('|'); const t = leiaute()[peca].terms[papel];
      arrasto = { peca, papel, x: t.x, y: t.y, moveu: false }; svg.setPointerCapture?.(e.pointerId);
      elastico.setAttribute('x1', t.x); elastico.setAttribute('y1', t.y); elastico.setAttribute('x2', t.x); elastico.setAttribute('y2', t.y); elastico.setAttribute('visibility', 'visible');
    });
  });
  svg.addEventListener('pointermove', e => { if (!arrasto) return; const p = pt(e); if (Math.hypot(p.x - arrasto.x, p.y - arrasto.y) > 6) arrasto.moveu = true; elastico.setAttribute('x2', p.x); elastico.setAttribute('y2', p.y); });
  const soltar = e => {
    if (!arrasto) return; const a = arrasto; arrasto = null; elastico.setAttribute('visibility', 'hidden');
    const p = pt(e), pino = pinoPerto(p.x, p.y);
    if (pino) { estado.armado = null; aoLigar(a.peca, a.papel, pino); return; }
    if (!a.moveu) { estado.armado = (estado.armado && estado.armado.peca === a.peca && estado.armado.papel === a.papel) ? null : { peca: a.peca, papel: a.papel }; estado.redesenhar?.(); }   // clique: arma o terminal
  };
  svg.addEventListener('pointerup', soltar); svg.addEventListener('pointercancel', () => { arrasto = null; elastico.setAttribute('visibility', 'hidden'); });
  svg.querySelectorAll('[data-pino]').forEach(g => g.addEventListener('click', () => { if (estado.armado) { const a = estado.armado; estado.armado = null; aoLigar(a.peca, a.papel, g.dataset.pino); } }));
}
