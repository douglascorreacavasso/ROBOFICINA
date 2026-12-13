// oficina_hardware_ui.js — telas novas das Oficinas (07/12/2026, Claude, pedido do doug):
//  · Mesa de hardware: escolher os componentes reais do catálogo, soldar cada fio (segurando o ferro) e ver "funcionaria na vida real?" com as contas.
//  · Controle remoto na Bancada: botões na tela e teclado (setas ou W A S D); o comando passa pelo receptor (A1..A4) e pelo programa no Arduino simulado.
// As contas ficam em /nucleo/oficina_eletrica.js (testadas no Node: oficina_eletrica_teste.mjs e oficina_controle_teste.mjs).
import { CATALOGO, PROJETO_PADRAO, analisar, listaDeCompras, estadoDaSolda, SOLDA } from '/nucleo/oficina_eletrica.js';
import { PECAS } from '/nucleo/oficina_robo.js';
import { EXEMPLOS } from '/nucleo/oficina_exemplos.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NOME_ESTADO = { faltando: 'sem solda', fria: 'solda fria', boa: 'solda boa', excesso: 'solda demais' };
const COR_ESTADO = { faltando: '#8a8f9c', fria: '#d9c08a', boa: '#8ad98f', excesso: '#d98a8a' };

export function hardwareDe(of) {
  const id = of.R.id; of.salvo.hardware = of.salvo.hardware || {};
  const h = (of.salvo.hardware[id] = of.salvo.hardware[id] || { projeto: PROJETO_PADRAO(), soldas: null });
  h.projeto = { ...PROJETO_PADRAO(), ...h.projeto };
  return h;
}
export const projetoDe = of => hardwareDe(of).projeto;

// as juntas de solda saem da fiação da Montagem: um fio por pino, mais os fios de força
export function juntasDe(of) {
  const j = [];
  for (const [k, lig] of Object.entries(of.fiacao())) for (const [papel, pino] of Object.entries(lig)) j.push(`${(PECAS[k]?.nome || k).split('(')[0].trim()} · ${papel} → ${pino}`);
  for (const f of ['bateria + → ponte H', 'bateria − (terra) → ponte H', 'terra da ponte H → GND da placa', 'motor esquerdo + e −', 'motor direito + e −', 'alimentação da placa']) j.push(f);
  return j;
}

function seletor(grupo, valor, campo) {
  return `<select data-hw="${campo}">${Object.entries(CATALOGO[grupo]).map(([k, c]) => `<option value="${k}" ${valor === k ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>`;
}

export function telaHardware(of, c) {
  const R = of.R, h = hardwareDe(of), p = h.projeto, massa = R.medidas?.peso || 250;
  const fixo = !(R.locomocao === 'rodas' || R.locomocao === 'esteira');
  c.innerHTML = `<h3>Mesa de hardware — ${esc(R.nome)}: componentes de verdade e "funcionaria na vida real?"</h3>
    <div class="dica">Escolha as peças reais. O programa faz as contas de bancada (tensão, corrente, queda na ponte H, calor, força do motor) com valores típicos das folhas de dados e diz o que queima, o que reinicia e a que velocidade o robô anda. Não é um simulador de circuito completo: é a conferência que um técnico faz antes de ligar.${fixo ? ' Este robô não anda: a velocidade calculada vale para uma base com rodas.' : ''}</div>
    <table><tbody>
      <tr><td>Placa</td><td>${seletor('placa', p.placa, 'placa')}</td></tr>
      <tr><td>Bateria</td><td>${seletor('bateria', p.bateria, 'bateria')}</td></tr>
      <tr><td>Alimentação da placa</td><td><select data-hw="alimentacaoPlaca">${[['vin', 'bateria no pino VIN'], ['5v_driver', '5 V da ponte H (só L298N)'], ['usb', 'cabo USB (teste na mesa)']].map(([k, n]) => `<option value="${k}" ${p.alimentacaoPlaca === k ? 'selected' : ''}>${n}</option>`).join('')}</select></td></tr>
      <tr><td>Ponte H (driver dos motores)</td><td>${seletor('driver', p.driver, 'driver')}</td></tr>
      <tr><td>Motores (2)</td><td>${seletor('motor', p.motor, 'motor')}</td></tr>
      <tr><td>Rodas</td><td>${seletor('roda', p.roda, 'roda')}</td></tr>
      <tr><td>Servo</td><td>${seletor('servo', p.servo, 'servo')} ligado em <select data-hw="fonteServo">${[['5v_placa', '5 V da placa'], ['regulador_5v', 'regulador de 5 V separado (BEC)'], ['bateria', 'direto na bateria']].map(([k, n]) => `<option value="${k}" ${p.fonteServo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></td></tr>
      <tr><td>LED</td><td>${seletor('led', p.led, 'led')} com resistor de <select data-hw="resistorLed" data-num="1">${CATALOGO.resistor.map(r => `<option value="${r}" ${+p.resistorLed === r ? 'selected' : ''}>${r === 0 ? 'nenhum (direto)' : r + ' Ω'}</option>`).join('')}</select></td></tr>
      <tr><td>Buzzer</td><td>${seletor('buzzer', p.buzzer, 'buzzer')}</td></tr>
      <tr><td>Controle remoto</td><td>${seletor('controle', p.controle, 'controle')} <label class="dica"><input type="checkbox" data-hwc="divisorBluetooth" ${p.divisorBluetooth ? 'checked' : ''}> divisor de tensão no RX (Bluetooth)</label></td></tr>
      <tr><td>Terra</td><td><label><input type="checkbox" data-hwc="terraComum" ${p.terraComum ? 'checked' : ''}> terras (GND) da bateria, da ponte H e da placa ligados juntos</label></td></tr>
    </tbody></table>
    <div id="hwVeredito"></div>
    <h3>Mesa de solda</h3>
    <div class="dica">Cada fio da Montagem é uma junta. Aperte e <b>segure</b> o botão do ferro: menos de ${SOLDA.friaAte} s dá solda fria (falha quando o robô vibra); de ${SOLDA.friaAte} a ${SOLDA.boaAte} s fica boa; mais que ${SOLDA.boaAte} s o estanho escorre e faz ponte (curto). Solte para tirar o ferro.</div>
    <div class="linha"><button class="btn s" id="hwSoldarTudo">Soldar todas direito</button><button class="btn s" id="hwDessoldar">Dessoldar tudo</button><button class="btn s" id="hwSemSolda">Não conferir as soldas</button></div>
    <div id="hwSoldas" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:5px;font-size:13px"></div>
    <h3>Lista de compras</h3><div id="hwCompras" class="texto" style="font-size:13px"></div>`;

  const veredito = () => {
    const a = analisar(p, { massa, soldas: h.soldas }); const m = a.medidas;
    of._analiseHardware = a;
    c.querySelector('#hwVeredito').innerHTML = `<h3>${a.ok ? '✔ Funcionaria na vida real' : '✖ Não funcionaria assim'}${a.ok && a.avisos.length ? ', com ressalvas' : ''}</h3>
      ${a.erros.length ? `<div class="aviso"><b>Problemas que impedem ou queimam:</b><br>${a.erros.map(esc).join('<br>')}</div>` : ''}
      ${a.avisos.length ? `<div class="dica"><b>Ressalvas:</b><br>${a.avisos.map(esc).join('<br>')}</div>` : ''}
      ${a.certos.length ? `<div class="dica">${a.certos.map(x => '✔ ' + esc(x)).join('<br>')}</div>` : ''}
      ${m.vel !== undefined ? `<div class="texto" style="font-size:13px"><b>Velocidade que este circuito dá: ${m.vel} mm/s</b> (${(m.vel * 0.0036).toFixed(2)} km/h; ${m.velVazio} mm/s sem peso; ${m.velBateriaVazia} mm/s com a bateria quase vazia) · ${m.vMotor} V em cada motor · ${Math.round(m.iMotor * 1000)} mA por motor andando, ${Math.round(m.iTravadoAqui * 1000)} mA travado · consumo ${m.iAndando} A (pico ${m.iPico} A) · autonomia de cerca de ${m.autonomiaMin} min · ${m.perdaDriverW} W perdidos na ponte H<br><span class="dica">É esta velocidade que a Bancada usa quando você acelera tudo no controle remoto.</span></div>` : ''}`;
    c.querySelector('#hwCompras').innerHTML = listaDeCompras(p).map(x => `${x.qtd} × ${esc(x.nome)}`).join('<br>');
    of.bancada = null; of.rodando = false;                       // o circuito mudou: a bancada recomeça com a velocidade nova
  };
  const desenharSoldas = () => {
    const el = c.querySelector('#hwSoldas'), js = juntasDe(of);
    if (!h.soldas) { el.innerHTML = '<div class="dica">As soldas não estão sendo conferidas. Solde uma junta para começar.</div>' + js.map((n, i) => linhaSolda(n, i, 'faltando', 0)).join(''); }
    else el.innerHTML = js.map((n, i) => linhaSolda(n, i, estadoDaSolda(h.soldas[n]), h.soldas[n] || 0)).join('');
    el.querySelectorAll('[data-junta]').forEach(b => {
      let ini = 0, tm = null; const nome = js[+b.dataset.junta];
      const soltar = () => { if (!ini) return; const s = (performance.now() - ini) / 1000; ini = 0; clearInterval(tm); h.soldas = h.soldas || Object.fromEntries(js.map(x => [x, 0])); h.soldas[nome] = Math.round(s * 10) / 10; of.guardar(); desenharSoldas(); veredito(); };
      b.onpointerdown = e => { e.preventDefault(); ini = performance.now(); b.setPointerCapture?.(e.pointerId); tm = setInterval(() => { const s = (performance.now() - ini) / 1000; b.textContent = `🔥 ${s.toFixed(1)} s`; b.style.background = COR_ESTADO[estadoDaSolda(s)]; b.style.color = '#1b1f28'; }, 100); };
      b.onpointerup = soltar; b.onpointercancel = soltar; b.onpointerleave = () => { if (ini) soltar(); };
    });
  };
  const linhaSolda = (nome, i, est, tempo) => `<div style="background:#1b1f28;border-left:4px solid ${COR_ESTADO[est]};padding:4px 7px;border-radius:5px;display:flex;justify-content:space-between;align-items:center;gap:6px"><span>${esc(nome)}<br><small class="dica">${NOME_ESTADO[est]}${tempo ? ` (${tempo} s)` : ''}</small></span><button class="btn s" data-junta="${i}" title="Aperte e segure para encostar o ferro">🔥 ferro</button></div>`;

  c.querySelectorAll('select[data-hw]').forEach(s => s.onchange = () => { p[s.dataset.hw] = s.dataset.num ? +s.value : s.value; of.guardar(); veredito(); });
  c.querySelectorAll('input[data-hwc]').forEach(s => s.onchange = () => { p[s.dataset.hwc] = s.checked; of.guardar(); veredito(); });
  c.querySelector('#hwSoldarTudo').onclick = () => { h.soldas = Object.fromEntries(juntasDe(of).map(x => [x, 2])); of.guardar(); desenharSoldas(); veredito(); };
  c.querySelector('#hwDessoldar').onclick = () => { h.soldas = Object.fromEntries(juntasDe(of).map(x => [x, 0])); of.guardar(); desenharSoldas(); veredito(); };
  c.querySelector('#hwSemSolda').onclick = () => { h.soldas = null; of.guardar(); desenharSoldas(); veredito(); };
  desenharSoldas(); veredito();
  try { of.registrar(`${R.id}_oficina`, 'mesa_de_hardware', `${of._analiseHardware.ok ? 'funcionaria' : 'não funcionaria'}: ${of._analiseHardware.medidas.vel ?? 0} mm/s`); } catch (e) { /* aprendizado fora do ar */ }
}

// ------------------------------------------------------------------ controle remoto na Bancada
export function htmlControle(of) {
  const a = analisar(projetoDe(of), { massa: of.R.medidas?.peso || 250, soldas: hardwareDe(of).soldas });
  const temPrograma = /A1/.test(of.salvo.fonte[of.R.id] || '');
  return `<h3>Controle remoto</h3>
    ${a.ok ? '' : `<div class="aviso">A mesa de hardware diz que este circuito não funcionaria: ${esc(a.erros[0])}${a.erros.length > 1 ? ` (e mais ${a.erros.length - 1})` : ''}. A bancada roda mesmo assim, para você testar o programa.</div>`}
    <div class="dica">Velocidade máxima que o circuito dá: <b>${a.medidas.vel ?? 0} mm/s</b> (aba Hardware). O comando vai para o receptor nos pinos A1 a A4 e quem decide é o programa gravado no Arduino.${temPrograma ? '' : ' <b>O programa atual não lê o controle.</b>'}</div>
    <div class="linha"><button class="btn s" id="crPrograma">Gravar o programa do controle remoto</button><label class="dica">força <input type="range" id="crForca" min="20" max="100" value="${Math.round((of.forcaRemoto ?? 1) * 100)}" style="vertical-align:middle"> <span id="crForcaTxt">${Math.round((of.forcaRemoto ?? 1) * 100)}%</span></label></div>
    <div id="crPad" style="display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,52px);gap:5px;margin:6px 0;touch-action:none">
      <span></span><button class="btn" data-cr="frente" title="seta para cima ou W">▲</button><span></span>
      <button class="btn" data-cr="esq" title="seta para a esquerda ou A">◀</button><button class="btn s" data-cr="parar" title="soltar tudo">■</button><button class="btn" data-cr="dir" title="seta para a direita ou D">▶</button>
      <span></span><button class="btn" data-cr="tras" title="seta para baixo ou S">▼</button><span></span>
    </div>
    <div class="dica">Teclado: setas ou W A S D (com a aba Bancada aberta e sem estar escrevendo). Solte a tecla e o robô para.</div>`;
}

export function ligarControle(of, c) {
  of.cmdRemoto = of.cmdRemoto || { frente: 0, tras: 0, esq: 0, dir: 0 }; of.forcaRemoto = of.forcaRemoto ?? 1;
  const aplicar = () => { c.querySelectorAll('[data-cr]').forEach(b => { const k = b.dataset.cr; if (k !== 'parar') b.style.outline = of.cmdRemoto[k] > 0 ? '2px solid #8ad98f' : ''; }); };
  const por = (k, liga) => { if (k === 'parar') of.cmdRemoto = { frente: 0, tras: 0, esq: 0, dir: 0 }; else of.cmdRemoto[k] = liga ? of.forcaRemoto : 0; aplicar(); };
  c.querySelectorAll('[data-cr]').forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); por(b.dataset.cr, true); if (!of.rodando && of.bancada) { of.rodando = true; } };
    b.onpointerup = () => por(b.dataset.cr, false); b.onpointercancel = () => por(b.dataset.cr, false);
  });
  const f = c.querySelector('#crForca'); if (f) f.oninput = () => { of.forcaRemoto = +f.value / 100; c.querySelector('#crForcaTxt').textContent = f.value + '%'; for (const k of Object.keys(of.cmdRemoto)) if (of.cmdRemoto[k] > 0) of.cmdRemoto[k] = of.forcaRemoto; };
  const bp = c.querySelector('#crPrograma'); if (bp) bp.onclick = () => {
    of.salvo.fonte[of.R.id] = EXEMPLOS.find(e => e.id === 'controle_remoto').fonte; of.guardar(); of.compilado = null;
    of.prepararBancada(true); of.rodando = !!of.bancada; of.render(of.painel);
  };
  if (!of._teclasControle) {                      // um só par de ouvintes para a vida do programa
    of._teclasControle = true;
    const MAPA = { ArrowUp: 'frente', w: 'frente', W: 'frente', ArrowDown: 'tras', s: 'tras', S: 'tras', ArrowLeft: 'esq', a: 'esq', A: 'esq', ArrowRight: 'dir', d: 'dir', D: 'dir' };
    const valido = e => of.ativo !== false && of.sub === 'bancada' && of.painel?.querySelector('#crPad') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
    window.addEventListener('keydown', e => { const k = MAPA[e.key]; if (!k || !valido(e)) return; e.preventDefault(); of.cmdRemoto[k] = of.forcaRemoto; if (!of.rodando && of.bancada) of.rodando = true; of.painel.querySelectorAll('[data-cr]').forEach(b => { if (b.dataset.cr === k) b.style.outline = '2px solid #8ad98f'; }); });
    window.addEventListener('keyup', e => { const k = MAPA[e.key]; if (!k) return; if (of.cmdRemoto) of.cmdRemoto[k] = 0; of.painel?.querySelectorAll('[data-cr]').forEach(b => { if (b.dataset.cr === k) b.style.outline = ''; }); });
    window.addEventListener('blur', () => { of.cmdRemoto = { frente: 0, tras: 0, esq: 0, dir: 0 }; });
  }
  aplicar();
}
