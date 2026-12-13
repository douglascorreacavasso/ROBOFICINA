// oficinas.js — as 3 oficinas da ROBOFICINA: Montagem (peças e fios dentro do robô), Programação (português → código de máquina AVR)
// e Bancada (o Arduino simulado dentro do robô, num mundo 3D com física). Claude, 18/11/2026.
// Os módulos de verdade (placa, física, compilador) ficam em _NUCLEO_ROBOS\web\oficina_*.js e são testados no Node.
import * as THREE from 'three';
import { mat, caixa, esfera } from '/nucleo/pecas.js';
import { compilar } from '/nucleo/oficina_compilador.js';
import { Bancada, PECAS, FIACAO_PADRAO, conferirFiacao, perfilDoRobo } from '/nucleo/oficina_robo.js';
import { Mundo, bolinha, caixaMovel, obstaculoFixo } from '/nucleo/oficina_fisica.js';
import { EXEMPLOS } from '/nucleo/oficina_exemplos.js';
import { pinoParaPorta } from '/nucleo/oficina_avr.js';
import { construirInterior } from './oficina_interior.js';
import { Minerador } from './oficina_minerador.js';
import { telaHardware, projetoDe, htmlControle, ligarControle } from './oficina_hardware_ui.js';
import { svgMesa, ligarMesa } from './oficina_mesa_arduino.js';   // 07/12: mesa do Arduino visual (puxar fios)   // 07/12: mesa de hardware e controle remoto

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHAVE = 'roboficina_oficina_v1';
const PLACAS = [
  { nome: 'Arduino Uno', dim: [68.6, 53.4, 16] },
  { nome: 'Arduino Nano', dim: [43.2, 18.5, 12] },
  { nome: 'Pro Mini', dim: [33, 18, 7] },
];
const TODOS = [...Array(14)].map((_, i) => 'D' + i).concat([...Array(6)].map((_, i) => 'A' + i));
const PWM = ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'];
const PAPEIS = { in1: 'entrada 1 da ponte H', in2: 'entrada 2 da ponte H', en: 'habilita (PWM = velocidade)', sinal: 'sinal', frente: 'canal frente', tras: 'canal ré', esq: 'canal esquerda', dir: 'canal direita' };

function cabe(inner, dim) {
  const a = [...inner].sort((x, y) => y - x), b = [...dim].sort((x, y) => y - x);
  return a.every((v, i) => v >= b[i]);
}

export class Oficinas {
  constructor({ M, api, log, aprendiz, registrar, obterAtor }) {
    Object.assign(this, { M, api, log, aprendiz, registrar, obterAtor });
    this.minerador = new Minerador({ api, log, aprendiz });
    this.sub = 'montagem'; this.ativo = false;
    this.salvo = {}; try { this.salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch (e) { this.salvo = {}; }
    this.salvo.fiacao = this.salvo.fiacao || {}; this.salvo.fonte = this.salvo.fonte || {}; this.salvo.exemplo = this.salvo.exemplo || {};
    this.bancada = null; this.mundo = null; this.rodando = false; this.vel = 1;
    this.malhas = new Map(); this.compilado = null; this.painel = null; this.ultimaAtualizacao = 0; this.eventosVistos = 0;
  }
  guardar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.salvo)); } catch (e) { /* sem armazenamento: segue sem guardar */ } }
  get R() { return this.obterAtor()?.R; }
  fiacao() {
    const id = this.R.id, f = (this.salvo.fiacao[id] = this.salvo.fiacao[id] || FIACAO_PADRAO());
    const padrao = FIACAO_PADRAO(); for (const k of Object.keys(padrao)) if (!f[k]) f[k] = padrao[k];   // peça nova no catálogo (ex.: receptor do controle) entra na fiação antiga
    return f;
  }
  fonte() { const id = this.R.id; if (this.salvo.fonte[id] == null) this.salvo.fonte[id] = EXEMPLOS[1].fonte; return this.salvo.fonte[id]; }

  // ---------------------------------------------------------------- tela
  render(p) {
    this.painel = p; if (!this.R) return;
    if (!this._semeou) { this._semeou = true; this.minerador.semear(); }
    const subs = [['montagem', '1 · Montagem (Arduino)'], ['hardware', '2 · Hardware (peças reais, solda, vida real)'], ['programa', '3 · Programação'], ['bancada', '4 · Bancada e controle remoto']];
    p.innerHTML = `<div class="chips" id="ofSubs">${subs.map(([k, n]) => `<span class="chip ${this.sub === k ? 'on' : ''}" data-sub="${k}">${n}</span>`).join('')}</div><div id="ofCorpo"></div>`;
    p.querySelectorAll('[data-sub]').forEach(c => c.onclick = () => { this.sub = c.dataset.sub; this.render(p); });
    const corpo = p.querySelector('#ofCorpo');
    if (this.sub === 'montagem') this.telaMontagem(corpo);
    else if (this.sub === 'hardware') telaHardware(this, corpo);
    else if (this.sub === 'programa') this.telaPrograma(corpo);
    else this.telaBancada(corpo);
  }

  // ---------------------------------------------------------------- 1 · Montagem
  telaMontagem(c) {
    const R = this.R, fi = this.fiacao(), conf = conferirFiacao(fi), m = R.medidas;
    const inner = [m.l - 4, m.p - 4, m.a - 6];
    const linhas = Object.entries(PECAS).map(([k, def]) => {
      const sels = Object.entries(def.pinos).map(([papel, tipo]) => {
        const opts = (tipo === 'pwm' ? PWM : tipo === 'servo' ? ['D9', 'D10'] : tipo === 'analogica' ? TODOS.filter(x => x[0] === 'A') : TODOS);
        return `<label class="dica" style="margin-right:8px">${esc(PAPEIS[papel] || papel)} <select data-p="${k}" data-f="${papel}">${opts.map(o => `<option ${fi[k]?.[papel] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
      }).join('');
      return `<tr><td>${esc(def.nome)}</td><td>${sels}</td></tr>`;
    }).join('');
    c.innerHTML = `<h3>Montagem — ${esc(R.nome)}: a placa Arduino dentro do robô</h3>
      <div class="dica">Aqui você escolhe em qual pino cada peça é ligada. A conferência avisa pino repetido, PWM em pino sem PWM, servo fora de D9/D10 e sensor analógico em pino digital. O chip simulado é o ATmega328P (16 MHz, 32 KB de programa, 2 KB de memória) — o mesmo do Uno, do Nano e do Pro Mini.</div>
      <h3>Cabe dentro do robô?</h3>
      <div class="chips">${PLACAS.map(b => { const ok = cabe(inner, b.dim); return `<span class="chip ${ok ? 'on' : ''}" title="${b.dim.join(' × ')} mm">${esc(b.nome)} ${b.dim.join('×')} mm: ${ok ? 'cabe' : 'não cabe'}</span>`; }).join('')}</div>
      <div class="dica">Espaço interno estimado (parede de 2 mm): ${inner.map(x => x.toFixed(0)).join(' × ')} mm. ${PLACAS.some(b => cabe(inner, b.dim)) ? '' : 'Nenhuma placa Arduino cabe: só o ESP32 pequeno da aba Circuito, ou o Arduino fica fora do robô (cabo).'} ${R.locomocao === 'fixo' || R.locomocao === 'bolso' ? 'Este robô não anda: a bancada testa sensores, servos, LED e Serial; os motores de tração ficam sem efeito.' : ''}</div>
      <h3>Peças e fios</h3>
      <table><thead><tr><th>Peça</th><th>Pino</th></tr></thead><tbody>${linhas}</tbody></table>
      <div class="linha"><button class="btn s" id="ofPadrao">Voltar à fiação padrão</button></div>
      <div id="ofConf"></div>
      <h3>Mesa do Arduino — puxe os fios</h3><div class="dica">Aperte na bolinha de um terminal da peça, arraste até um pino da placa e solte (ou clique na bolinha e depois no pino). Os pinos que servem para aquele terminal ficam verdes. Fio tracejado em vermelho = ligado em pino que não serve ou repetido. A tabela acima e esta mesa são a mesma fiação.</div><div id="ofSvg"></div>`;
    const mostrar = () => {
      const cf = conferirFiacao(this.fiacao());
      try { this.minerador.fiacao(R, this.fiacao(), cf); } catch (e) { /* aprendizado fora do ar */ }
      c.querySelector('#ofConf').innerHTML = cf.ok ? `<div class="dica">✔ Fiação conferida: nenhum pino repetido, todos servem para o que foram ligados.${cf.avisos.length ? ' Avisos: ' + cf.avisos.map(esc).join('; ') : ''}</div>` : `<div class="aviso">${cf.erros.map(esc).join('<br>')}</div>`;
      const mesa = (this._mesa = this._mesa || { armado: null });
      const desenhar = () => {
        const el = c.querySelector('#ofSvg'); el.innerHTML = svgMesa(this.fiacao(), mesa);
        ligarMesa(el, this.fiacao(), (peca, papel, pino) => { this.fiacao()[peca][papel] = pino; this.guardar(); this.compilado = null; this.bancada = null; this.rodando = false; this.render(this.painel); }, mesa);
      };
      mesa.redesenhar = desenhar; desenhar();
    };
    c.querySelectorAll('select[data-p]').forEach(s => s.onchange = () => { this.fiacao()[s.dataset.p][s.dataset.f] = s.value; this.guardar(); this.compilado = null; mostrar(); });
    c.querySelector('#ofPadrao').onclick = () => { this.salvo.fiacao[R.id] = FIACAO_PADRAO(); this.guardar(); this.render(this.painel); };
    mostrar();
  }
  svgEsquema() {
    const fi = this.fiacao(), W = 760, H = 330, bx = 150, by = 120, bw = 460, bh = 90;
    const px = (nome) => { const q = pinoParaPorta(nome); return q.analogico !== undefined ? { x: bx + 40 + q.analogico * 34, y: by + bh, baixo: true } : { x: bx + bw - 28 - q.d * 28.5 + (q.d >= 8 ? 0 : -14), y: by, baixo: false }; };
    const cores = { motor_esq: '#d98a8a', motor_dir: '#d9a98a', borda_esq: '#8ab4d9', borda_dir: '#8ad9c4', distancia: '#c4d98a', para_choque: '#b48ad9', led: '#d9d08a', buzzer: '#d98ac4', servo1: '#8ad98f', controle: '#d9b98a' };
    let fios = '', caixas = '', i = 0;
    const base = Object.keys(PECAS);
    for (const k of base) {
      const def = PECAS[k], lig = fi[k] || {};
      const cx = 24 + (i % 5) * 144, topo = i < 5 ? 14 : H - 70, cy = topo + 24;
      caixas += `<rect x="${cx}" y="${topo}" width="130" height="48" rx="8" fill="#242a36" stroke="${cores[k]}"/><text x="${cx + 65}" y="${topo + 21}" fill="#e6e9f2" font-size="11" text-anchor="middle">${esc(def.nome.split('(')[0].trim().slice(0, 26))}</text><text x="${cx + 65}" y="${topo + 37}" fill="#aab0c0" font-size="10" text-anchor="middle">${Object.values(lig).join(' · ')}</text>`;
      let n = 0;
      for (const nome of Object.values(lig)) {
        let q; try { q = px(nome); } catch (e) { continue; }
        const x0 = cx + 22 + n * 40, y0 = i < 5 ? topo + 48 : topo, ym = q.baixo ? by + bh + 24 + (i % 5) * 6 : by - 22 - (i % 5) * 6;
        fios += `<polyline points="${x0},${y0} ${x0},${ym} ${q.x},${ym} ${q.x},${q.y}" fill="none" stroke="${cores[k]}" stroke-width="1.6" opacity=".85"/><circle cx="${q.x}" cy="${q.y}" r="3.4" fill="${cores[k]}"/>`;
        n++;
      }
      i++;
    }
    let pinos = '';
    for (let d = 0; d < 14; d++) { const q = px('D' + d); pinos += `<rect x="${q.x - 9}" y="${by - 2}" width="18" height="12" fill="#3a4152"/><text x="${q.x}" y="${by + 28}" fill="#aab0c0" font-size="9" text-anchor="middle">D${d}</text>`; }
    for (let a = 0; a < 6; a++) { const q = px('A' + a); pinos += `<rect x="${q.x - 11}" y="${by + bh - 10}" width="22" height="12" fill="#3a4152"/><text x="${q.x}" y="${by + bh - 16}" fill="#aab0c0" font-size="9" text-anchor="middle">A${a}</text>`; }
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="background:#171a20;border-radius:10px"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="#1f4d4a" stroke="#3b8d86"/><text x="${bx + bw / 2}" y="${by + 54}" fill="#d9eeee" font-size="13" text-anchor="middle">Arduino · ATmega328P · 16 MHz</text>${pinos}${fios}${caixas}</svg>`;
  }

  // ---------------------------------------------------------------- 2 · Programação
  telaPrograma(c) {
    const R = this.R;
    c.innerHTML = `<h3>Programação — o que o robô vai fazer</h3>
      <div class="dica">Escreva em português. O programa vira código de máquina de verdade (assembly AVR montado) e roda na placa simulada. Blocos usam recuo, como em Python. Comentário começa com #.</div>
      <div class="linha"><label>exemplo</label><select id="ofEx" style="flex:1">${EXEMPLOS.map(e => `<option value="${e.id}">${esc(e.nome)}</option>`).join('')}</select><button class="btn s" id="ofCarregarEx">Carregar</button></div>
      <div class="dica" id="ofDica"></div>
      <textarea id="ofFonte" spellcheck="false" style="width:100%;height:300px;background:#12151b;color:#dfe3ee;border:1px solid #3a4152;border-radius:8px;padding:8px;font:13px/1.45 Consolas,monospace;tab-size:4"></textarea>
      <div class="linha"><button class="btn" id="ofCompilar">Compilar</button><button class="btn" id="ofRodar">▶ Gravar na placa e rodar na bancada</button><button class="btn s" id="ofSalvar">Salvar programa</button><button class="btn s" id="ofAsm">Ver assembly</button></div>
      <div id="ofSaida"></div>
      <h3>Comandos</h3>
      <pre class="texto" style="white-space:pre-wrap;font-size:12.5px">entrada D2 [pullup]     saida D13        variavel x = 10      x = x + 1      x = A0 (0–255)
ligar D13   desligar D13   inverter D13          pwm D5 = 128 (D3 D5 D6 D9 D10 D11)    servo D9 = 90 (D9 ou D10, 0–180°)
esperar 500 ms   esperar 2 s                      serial "texto"      serial x
repetir sempre:      repetir 5 vezes:      enquanto x &lt; 10:      pare
se D2 = alto:   senao:     (também  A0 &gt; 100,  x == 3,  x != 0,  x &gt;= 5)</pre>
      <div class="dica">Fiação padrão (aba Montagem): motor esquerdo D7/D8 (PWM D5), motor direito D4/D12 (PWM D6), bordas D2/D3 (alto = vazio), distância A0 (mais perto = mais volts), para-choque D11, LED D13, buzzer D10, servo D9.</div>`;
    const ta = c.querySelector('#ofFonte'); ta.value = this.fonte();
    const ex = c.querySelector('#ofEx'); ex.value = this.salvo.exemplo[R.id] || EXEMPLOS[1].id;
    const dica = () => { c.querySelector('#ofDica').textContent = EXEMPLOS.find(e => e.id === ex.value)?.dica || ''; };
    dica(); ex.onchange = dica;
    ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); } });
    ta.oninput = () => { this.salvo.fonte[R.id] = ta.value; this.compilado = null; this.guardar(); };
    c.querySelector('#ofCarregarEx').onclick = () => { const e = EXEMPLOS.find(x => x.id === ex.value); ta.value = e.fonte; this.salvo.fonte[R.id] = e.fonte; this.salvo.exemplo[R.id] = e.id; this.compilado = null; this.guardar(); this.mostrarCompilacao(c, null); };
    c.querySelector('#ofCompilar').onclick = () => this.mostrarCompilacao(c, this.compilarAgora());
    c.querySelector('#ofAsm').onclick = () => { const r = this.compilado || this.compilarAgora(); const s = c.querySelector('#ofSaida'); s.innerHTML += `<pre class="log" style="max-height:260px;overflow:auto">${esc(r.asm || '(nada gerado)')}</pre>`; };
    c.querySelector('#ofRodar').onclick = () => { const r = this.compilarAgora(); this.mostrarCompilacao(c, r); if (!r.erros.length) { this.sub = 'bancada'; this.prepararBancada(true); this.rodando = true; this.render(this.painel); } };
    c.querySelector('#ofSalvar').onclick = async () => {
      try { const r = await this.api('/api/salvar', { caminho: `programas/${R.id}_${(this.salvo.exemplo[R.id] || 'meu_programa')}.rob.txt`, texto: ta.value }); this.log('programa salvo em ' + r.salvo); c.querySelector('#ofSaida').innerHTML = `<div class="dica">Salvo em ${esc(r.salvo)}</div>`; }
      catch (e) { c.querySelector('#ofSaida').innerHTML = `<div class="aviso">Não salvou: ${esc(e.message)}</div>`; }
    };
    if (this.compilado) this.mostrarCompilacao(c, this.compilado);
  }
  compilarAgora() {
    const fonte = this.painel?.querySelector('#ofFonte')?.value ?? this.fonte();
    this.salvo.fonte[this.R.id] = fonte; this.guardar();
    const r = compilar(fonte); this.compilado = r;
    try { this.registrar(`${this.R.id}_oficina`, r.erros.length ? 'compilacao_com_erro' : 'compilacao_ok', r.erros.length ? `${r.erros.length} erro(s): ${r.erros.map(e => e.msg).slice(0, 3).join(' | ')}` : `${r.tamanho} bytes de código de máquina`); } catch (e) { /* aprendizado fora do ar: segue */ }
    try { this.minerador.compilacao(this.R, fonte, r); } catch (e) { /* aprendizado fora do ar: segue */ }
    return r;
  }
  mostrarCompilacao(c, r) {
    const s = c.querySelector('#ofSaida'); if (!s) return;
    if (!r) { s.innerHTML = ''; return; }
    if (r.erros.length) s.innerHTML = `<div class="aviso">${r.erros.map(e => (e.linha ? `linha ${e.linha}: ` : '') + esc(e.msg)).join('<br>')}</div>`;
    else s.innerHTML = `<div class="dica">✔ Compilou: ${r.tamanho} bytes de código de máquina (a flash tem 32.768). Variáveis: ${Object.keys(r.vars).join(', ') || 'nenhuma'}.</div>`;
  }

  // ---------------------------------------------------------------- 3 · Bancada
  prepararBancada(reiniciar = false) {
    const R = this.R;
    const cf = conferirFiacao(this.fiacao());
    if (!cf.ok) return null;
    if (!this.compilado || this.compilado.erros.length) this.compilado = compilar(this.painel?.querySelector('#ofFonte')?.value ?? this.fonte());
    if (this.compilado.erros.length) return null;
    if (this.bancada && !reiniciar) return this.bancada;
    this.limparCena();
    this.mundo = new Mundo();
    const ator = this.obterAtor();
    this.bancada = new Bancada({ perfil: perfilDoRobo(R, projetoDe(this)), fiacao: JSON.parse(JSON.stringify(this.fiacao())), mundo: this.mundo, x: 0, z: 40, ang: 0 });
    this.bancada.carregar(this.compilado.bytes);
    this.eventosVistos = 0; this._minCaiu = false; this._min8 = false;
    try { this.registrar(`${R.id}_oficina`, 'bancada_rodando', `programa de ${this.compilado.tamanho} bytes no mundo com física`); } catch (e) { /* segue */ }
    return this.bancada;
  }
  telaBancada(c) {
    const R = this.R;
    const b = this.bancada || this.prepararBancada();
    const cf = conferirFiacao(this.fiacao());
    c.innerHTML = `<h3>Bancada — o Arduino dentro do ${esc(R.nome)}, no mundo 3D</h3>
      ${!cf.ok ? `<div class="aviso">A fiação tem erro (aba Montagem): ${cf.erros.map(esc).join('; ')}</div>` : ''}
      ${this.compilado && this.compilado.erros.length ? `<div class="aviso">O programa tem erro (aba Programação): ${this.compilado.erros.map(e => esc(e.msg)).join('; ')}</div>` : ''}
      ${!b && cf.ok && !this.compilado ? '<div class="dica">Compile um programa na aba Programação para gravar na placa.</div>' : ''}
      <div class="linha"><button class="btn" id="bcRodar">${this.rodando ? '⏸ Pausar' : '▶ Rodar'}</button><button class="btn s" id="bcReiniciar">⟲ Recomeçar</button><button class="btn s" id="bcCima">Vista de cima</button></div>
      <div class="linha"><label>dentro do robô</label><input type="checkbox" id="bcInterior" ${this.interior ? 'checked' : ''}><span class="dica">mostrar o Arduino, as peças e os fios no raio-X (3D)</span></div>
      <div class="linha"><label>velocidade</label><div class="chips">${[0.5, 1, 2, 4].map(v => `<span class="chip ${this.vel === v ? 'on' : ''}" data-vel="${v}">${v}×</span>`).join('')}</div></div>
      ${htmlControle(this)}
      <h3>Pôr coisas na mesa</h3>
      <div class="linha"><button class="btn s" data-obj="parede">Parede</button><button class="btn s" data-obj="caixa">Caixa leve</button><button class="btn s" data-obj="bola">Bolinha</button><button class="btn s" data-obj="limpar">Tirar tudo</button></div>
      <div class="dica">A física é própria: massa, atrito, colisão com impulso e queda da mesa (altura da mesa até o chão: 738 mm). O robô só “enxerga” o mundo pelos sensores ligados nos pinos.</div>
      <h3>Estado</h3><div class="texto" id="bcEstado" style="font-size:13px"></div>
      <h3>Pinos</h3><div id="bcPinos" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:4px;font-size:12px"></div>
      <h3>Monitor Serial</h3><pre class="log" id="bcSerial" style="max-height:130px;overflow:auto"></pre>
      <h3>Eventos</h3><div class="log" id="bcEv" style="max-height:120px;overflow:auto"></div>`;
    c.querySelector('#bcRodar').onclick = () => { if (!this.bancada) this.prepararBancada(); if (!this.bancada) return; this.rodando = !this.rodando; this.render(this.painel); };
    c.querySelector('#bcReiniciar').onclick = () => { this.prepararBancada(true); this.rodando = !!this.bancada; this.render(this.painel); };
    c.querySelector('#bcCima').onclick = () => { try { this.M.camera.position.set(0, 1250, 1); this.M.controles.target.set(0, 0, 0); } catch (e) { /* sem câmera: ignora */ } };
    c.querySelector('#bcInterior').onchange = (e) => this.mostrarInterior(e.target.checked);
    c.querySelectorAll('[data-vel]').forEach(s => s.onclick = () => { this.vel = +s.dataset.vel; this.render(this.painel); });
    c.querySelectorAll('[data-obj]').forEach(s => s.onclick = () => this.colocarObjeto(s.dataset.obj));
    ligarControle(this, c);
    this.atualizarLeituras(true);
  }
  colocarObjeto(tipo) {
    if (!this.bancada) this.prepararBancada();
    if (!this.bancada) return;
    const r = this.bancada.robo, w = this.mundo;
    if (tipo === 'limpar') { for (const cp of [...w.corpos]) if (cp !== r) { w.remover(cp); this.tirarMalha(cp); } return; }
    const d = 200 + Math.random() * 120, a = r.ang + (Math.random() - 0.5) * 0.8;
    let x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d;
    x = Math.max(-480, Math.min(480, x)); z = Math.max(-270, Math.min(270, z));
    const cp = tipo === 'parede' ? obstaculoFixo('parede', x, z, 220, 18, 80, a + Math.PI / 2)
      : tipo === 'caixa' ? caixaMovel('caixa', x, z, 60, 60, 40, 60, a)
        : bolinha(x, z, 16, 8);
    w.adicionar(cp); this.criarMalha(cp);
  }
  criarMalha(cp) {
    let m;
    if (cp.tipo === 'bola') m = esfera(cp.r, mat(0xe0b040, { rugosidade: 0.4 }));
    else m = caixa(cp.hl * 2, cp.alt, cp.hp * 2, mat(cp.fixo ? 0x6a7a96 : 0xc58a4a, { rugosidade: 0.6 }), 2);
    m.castShadow = true; m.receiveShadow = true;
    this.M.cena.add(m); this.malhas.set(cp, m);
  }
  tirarMalha(cp) { const m = this.malhas.get(cp); if (m) { this.M.cena.remove(m); m.geometry?.dispose?.(); this.malhas.delete(cp); } }
  limparCena() { for (const cp of [...this.malhas.keys()]) this.tirarMalha(cp); }
  mostrarInterior(on) {
    if (this.interior) { this.interior.parent?.remove(this.interior); this.interior = null; }
    const chip = (v) => document.querySelector(`[data-vista="${v}"]`)?.click();
    if (on) {
      const ator = this.obterAtor(); if (!ator) return;
      this.interior = construirInterior(ator.R, this.fiacao()); ator.R.grupo.add(this.interior); chip('raiox');
      const pl = this.interior.userData.placa;
      this.log(pl ? `interior: ${pl.nome} dentro do robô, com os fios das peças` : 'nenhuma placa Arduino cabe neste robô: só as peças aparecem');
    } else chip('montado');
  }
  ocultar() { for (const m of this.malhas.values()) m.visible = false; }
  resetar() {          // trocou de robô: derruba a bancada e devolve o robô ao normal
    this.rodando = false; this.bancada = null; this.mundo = null; this.compilado = null; this.limparCena();
    if (this.interior) { this.interior.parent?.remove(this.interior); this.interior = null; }
  }

  // ---------------------------------------------------------------- a cada quadro (chamado antes do tick dos atores)
  tick(dt, agora) {
    const b = this.bancada; if (!b) return;
    const ator = this.obterAtor(); if (!ator) return;
    for (const m of this.malhas.values()) m.visible = true;
    if (this.cmdRemoto) b.comandoRemoto(this.cmdRemoto);        // o que o controle remoto está mandando neste quadro
    if (this.rodando) {
      // avança em fatias de 20 ms de mundo até acabar o tempo pedido ou o orçamento de ~12 ms de processador do quadro
      let falta = Math.min(dt, 0.05) * this.vel; const ini = performance.now();
      while (falta > 1e-6 && performance.now() - ini < 12) { const f = Math.min(0.02, falta); b.avancar(f); falta -= f; }
      this.atraso = falta > 1e-6;
      if (b.placa.travada) { this.rodando = false; if (this.painel && this.sub === 'bancada') this.render(this.painel); }
      for (let i = this.eventosVistos; i < this.mundo.eventos.length; i++) {
        const e = this.mundo.eventos[i];
        try { if (e.tipo === 'saiu_da_mesa') ator.expr('medo', 3); if (e.tipo === 'bateu_no_chao') { ator.expr('triste', 4); this.registrar(`${this.R.id}_oficina`, 'caiu_da_mesa', 'o programa deixou o robô cair da mesa'); } } catch (er) { /* expressão não existe neste robô */ }
      }
      this.eventosVistos = this.mundo.eventos.length;
      // mineração: regras e receitas do que aconteceu na bancada (uma vez ao cair e uma vez aos 8 s de mundo)
      try {
        const fonte = this.salvo.fonte[this.R.id] || '';
        if (!this._minCaiu && this.mundo.eventos.some(e => e.tipo === 'saiu_da_mesa')) { this._minCaiu = true; this.minerador.bancada(this.R, b, this.compilado, fonte, 'queda'); }
        if (!this._min8 && b.t >= 8) { this._min8 = true; this.minerador.bancada(this.R, b, this.compilado, fonte, '8 s'); }
      } catch (e) { /* aprendizado fora do ar */ }
      if (b.robo.batendo('frente') && agora - (this._ultimoSusto || 0) > 1500) { this._ultimoSusto = agora; try { ator.expr('surpreso', 1.2); } catch (e) { /* ignora */ } }
    }
    // o corpo físico manda no robô 3D
    const r = b.robo;
    ator.cancelar(); ator.alvo = null; ator.ultimaInteracao = agora;
    ator.pos.set(r.x, r.z); ator.ang = r.ang; ator.altura = r.y; ator.alturaAlvo = r.y; ator.virado = r.inclinacao / Math.PI;
    ator.odometro = r.odometro;
    const vel = Math.hypot(r.vx, r.vz);
    ator.andando = this.rodando && vel > 8 ? Math.min(1, vel / Math.max(40, r.velMax * 0.6)) : 0;
    if (this.R.juntas && b.fiacao.servo1) { const alvo = b.servos.servo1 - 90; const nome = Object.keys(this.R.juntas).find(n => /cabeca|pescoco|braco/.test(n)); if (nome) ator.j(nome, alvo * 0.5); }
    if (this.interior?.userData.led) this.interior.userData.led.material.emissiveIntensity = b.ledNivel > 0.5 ? 2.2 : 0;
    for (const [cp, m] of this.malhas) { m.position.set(cp.x, cp.y + (cp.tipo === 'bola' ? cp.r : cp.alt / 2), cp.z); m.rotation.y = cp.ang; }
    if (agora - this.ultimaAtualizacao > 120) { this.ultimaAtualizacao = agora; this.atualizarLeituras(false); }
  }
  atualizarLeituras(forcar) {
    if (this.sub !== 'bancada' || !this.painel) return;
    const b = this.bancada, el = this.painel.querySelector('#bcEstado'); if (!el) return;
    if (!b) { el.textContent = 'Sem placa gravada ainda.'; return; }
    const r = b.robo, P = b.placa;
    el.innerHTML = `${this.rodando ? '▶ rodando' : '⏸ parado'} · tempo ${b.t.toFixed(1)} s · placa ${P.travada ? '<b>travou: ' + esc(P.travada) + '</b>' : 'ok'} · ciclos ${(P.cpu.cycles / 1e6).toFixed(1)} M<br>posição ${r.x.toFixed(0)}, ${r.z.toFixed(0)} mm · rumo ${(r.ang * 180 / Math.PI % 360).toFixed(0)}° · velocidade ${Math.hypot(r.vx, r.vz).toFixed(0)} mm/s · andou ${(r.odometro / 1000).toFixed(2)} m · bateria ${(b.bateria * 100).toFixed(0)}%${r.caiu ? ' · <b>CAIU DA MESA</b>' : ''}<br>${this.atraso ? '<b>o computador não deu conta nesta velocidade: o mundo está mais lento que o relógio</b><br>' : ''}servo ${b.servos.servo1.toFixed(0)}° · LED ${b.ledNivel > 0.5 ? 'aceso' : 'apagado'}${b.buzzerAtivo ? ' · buzzer tocando' : ''}`;
    const nomes = {}; for (const [k, l] of Object.entries(b.fiacao)) for (const [papel, pino] of Object.entries(l)) nomes[pino.toUpperCase()] = (PECAS[k]?.nome || k).split('(')[0].trim() + ' ' + papel;
    const foto = P.fotoPinos();
    this.painel.querySelector('#bcPinos').innerHTML = TODOS.map(n => {
      const f = foto[n], pwm = f.duty !== undefined && f.saida && f.duty > 0.01 && f.duty < 0.99;
      const cor = f.saida ? (f.nivel || pwm ? '#8ad98f' : '#555d6e') : '#7aa7d9';
      const txt = f.saida ? (pwm ? `PWM ${(f.duty * 100).toFixed(0)}%` : f.nivel ? 'alto' : 'baixo') : (f.volts !== undefined && n[0] === 'A' && f.volts > 0 ? f.volts.toFixed(2) + ' V' : f.nivel ? 'entrada: 1' : 'entrada: 0');
      return `<div title="${esc(nomes[n] || 'livre')}" style="background:#1b1f28;border-left:4px solid ${cor};padding:3px 6px;border-radius:5px"><b>${n}</b> ${esc(txt)}<br><small class="dica">${esc((nomes[n] || '').slice(0, 22))}</small></div>`;
    }).join('');
    const sr = this.painel.querySelector('#bcSerial'); if (sr && sr.textContent !== P.serial) { sr.textContent = P.serial; sr.scrollTop = 1e9; }
    const ev = this.painel.querySelector('#bcEv'); if (ev) ev.textContent = this.mundo.eventos.map(e => `${e.t.toFixed(2)} s  ${e.tipo.replace(/_/g, ' ')}  (${e.quem})`).join('\n') || '(nenhum)';
  }
}
