// estudio.js: moldura do estúdio: topo com a trilha, troca de telas, atalhos, abertura de projetos e janelas gerais.
import * as THREE from 'three';
import { ponte } from './ponte.js';
import { $, $$, ic, esc, avisar, janela, confirmar, menu, salvar, api, arquivoSeguro, novoId, NIVEL } from './base.js';
import * as PJ from './projeto.js';
import { iniciarPalco, aparencia, desmontar } from './palco.js';
import { E } from './nucleo.js';
import { roboParametrico } from '../criador.js';
import { roboImportado } from './importar.js';
import { criarItem, item } from '../biblioteca.js';
import { itemDaPlaca } from '../placa3d.js';
import { roboGerado } from '../gerador.js';

import { servo, motorN20, placa, camera, caixa, cilindro, mat, bateriaLipo } from '/nucleo/pecas.js';

const TELAS = {
  estudos: ['Estudos de referências', 'livro', () => import('./estudos-ui.js')],
  estacao: ['Estação / Célula', 'arena', () => import('./estacao-celula.js')],
  hub: ['Hub de Projetos', 'hub', () => import('./hub.js')], visao: ['Visão Geral', 'estrela', () => import('./visao.js')],
  m1: ['1. Corpo', 'cubo', () => import('./mesa1.js')], m2: ['2. Mecânica', 'chave', () => import('./mesa2.js')], m3: ['3. Sensores', 'radar', () => import('./mesa3.js')],
  m4: ['4. Circuitos', 'chip', () => import('./mesa4.js')], m5: ['5. Programação', 'codigo', () => import('./mesa5.js')], m6: ['6. Bancada 3D', 'arena', () => import('./mesa6.js')],
  fab: ['7. Fabricação', 'impressora', () => import('./fabrica.js')], elab: ['Bancada E-Lab', 'multimetro', () => import('./elab/tela.js')], bib: ['Biblioteca', 'livro', () => import('./biblioteca.js')], pcb: ['Placa do zero', 'placa', () => import('./pcb.js')], gerar: ['Gerador de robô', 'varinha', () => import('./gerador.js')], ofi: ['Oficina mecânica', 'chave', () => import('./oficina.js')], mot: ['Desenho e mecânica', 'regua', () => import('./motores.js')], criar: ['Criar robô', 'mais', () => import('./criar.js')],
};
const LIVRES = ['estudos', 'estacao', 'hub', 'criar', 'elab', 'bib', 'pcb', 'gerar', 'mot'];   // telas que abrem sem robô
const TRILHA = ['visao', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'fab'], DOMINIO = { m1: ['malhas'], m2: ['mec'], m3: ['sens'], m4: ['elet'], m5: ['firm'], fab: ['malhas'] };
let limpar = null, pedido = 0, historico = [], refazer = [], ultimoJSON = '';

export async function iniciar(app) {
  const PARAM = new URLSearchParams(location.search);   // o app.js acrescenta o último robô nos parâmetros dele; aqui vale só o que veio no endereço
  E.A = app; await PJ.carregarIndice();
  try { E.versao = (await fetch('/api/ping').then(r => r.json())).versao; } catch { E.versao = ''; }
  iniciarPalco(app); Object.assign(E, { ir, abrirCatalogo, abrirProjeto, abrirNovo, exigirEdicao, topo, gaveta, fecharGaveta, preflight, exportarMenu, snapshots, ajuda, ajustes: telaAjustes, aplicarAjustes, saude: janelaSaude, chave: () => PJ.estado.projeto?.id || app.ator?.R.id, saudeAtual, rodape: t => { const n = PJ.estado.projeto?.nome || (PJ.estado.catalogo && app.ator?.R.nome); $('#stTela').textContent = [n && E.tela !== 'hub' ? 'Projeto: ' + n : '', t].filter(Boolean).join(' · '); } });
  ponte.aoIrPara = aba => { if (!['visao', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'criar'].includes(E.tela)) return; if (!$('#painel').closest('#tela')) gaveta(aba, true); };
  PJ.quandoSalvar(s => { $('#stEstado').textContent = 'projeto: ' + (s === 'erro' ? 'falha ao salvar' : s + (s === 'salvando' ? '…' : '')); if (s === 'salvo') registrar(); });
  aplicarAjustes(); atalhos();
  addEventListener('beforeunload', () => { if (PJ.estado.projeto && !PJ.estado.salvo) PJ.gravarProjeto(); });
  const t = PARAM.get('tela'); if (PARAM.get('robo') && t !== 'hub') PJ.estado.catalogo = app.ator.R.id;
  await ir(t && TELAS[t] ? t : PARAM.get('robo') ? 'visao' : 'hub'); window.__estudio = E; E.PJ = PJ; E.pronto = true;
}
function aplicarAjustes() { const a = PJ.ajustes(); document.body.classList.toggle('claro', !!a.claro); aparencia({ madeira: !!a.mesaMadeira && E.tela !== 'm6', tema: !!a.claro, chao: E.tela !== 'm6' }); }

// ---------------------------------------------------------------- telas
async function ir(tela, op = {}) {
  if(E.A?.ator?.R?.evidencia?.fabricacao===false && ['fab','m4','m5','pcb'].includes(tela)) { avisar('Estudo conceitual: fabricação, placa e programação real bloqueadas.', 'at'); return; }
  if (!TELAS[tela]) return; const n = ++pedido;
  if (!LIVRES.includes(tela) && !PJ.estado.projeto && !PJ.estado.catalogo) { avisar('Abra um robô no Hub primeiro.', 'at'); return ir('hub'); }
  if (PJ.estado.projeto?.tipo === 'eletronica' && !LIVRES.includes(tela)) { avisar('Este projeto é de eletrônica geral: ele vive na Bancada E-Lab. Para usar as mesas, abra um robô no Hub.', 'at'); return; }
  marcarIndo(tela); let mod; try { mod = await TELAS[tela][2](); } catch (e) { console.error(e); (window.__erros ||= []).push(tela + ': ' + e.message); avisar(`A tela ${TELAS[tela][0]} não abriu: ${e.message}`, 'er'); marcarIndo(null); return; }
  if (n !== pedido) return;
  try { limpar?.(); } catch (e) { console.error(e); } limpar = null; fecharGaveta(); E.A.destaque = null; ponte.filtroPeca = null; E.A.passoMontagem = 99;
  desmontar(); if (E.A.modoVista !== 'montado' && !op.manterVista) { E.A.modoVista = 'montado'; } E.A.aplicarVista();
  const el = $('#tela'); el.innerHTML = ''; E.tela = tela; E.aoEditar = null; E.tecla = null; E.rodape(''); aplicarAjustes();
  if (E.A.aba !== 'capacidades') E.A.irPara('capacidades');
  try { const f = await mod.abrir(el, op) || null; if (n !== pedido) { try { f?.(); } catch (e) { console.error(e); } return; } limpar = f; } catch (e) { console.error(e); (window.__erros ||= []).push(tela + ': ' + (e.stack || e.message)); el.innerHTML = `<div class="vazio"><p>${esc(TELAS[tela][0])} encontrou um erro: ${esc(e.message)}</p><p><button class="btn s" id="volta">Voltar ao Hub</button></p></div>`; $('#volta').onclick = () => ir('hub'); api('/api/log', { msg: `tela ${tela}: ${e.stack || e}` }).catch(() => {}); }
  topo(); $('#stPonto').className = 'ponto' + (E.A.placa.software ? ' at' : '');
}
function saudeAtual() { return PJ.saude(E.A.ator.R, PJ.estado.projeto?.base || E.A.ator.R.id, PJ.estado.projeto); }
// aceita o clique na hora: a aba pedida fica marcada enquanto a tela carrega
const marcarIndo = tela => $$('#topo .trilha [data-ir]').forEach(b => b.classList.toggle('indo', b.dataset.ir === tela && E.tela !== tela));
// troca só o que mudou na barra: refazer os botões perdia o clique dado no meio da troca
function igualar(de, para) {
  const a = [...de.childNodes], b = [...para.childNodes];
  b.forEach((n, i) => {
    const o = a[i]; if (!o) { de.append(n); return; }
    if (o.nodeName !== n.nodeName || o.nodeType !== n.nodeType) { o.replaceWith(n); return; }
    if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    igualar(o, n);
  });
  a.slice(b.length).forEach(o => o.remove());
}
const cliqueTopo = ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.ir) ir(d.ir); else if ('saude' in d) janelaSaude(); else if ('exp' in d) exportarMenu(b); else if ('aj' in d) ajuda(); else if ('cf' in d) telaAjustes(); };
export function topo() {
  const aberto = PJ.estado.projeto || PJ.estado.catalogo, t = E.tela, pj = PJ.estado.projeto, nome = pj?.nome || (PJ.estado.catalogo && E.A.ator?.R.nome), eletr = pj?.tipo === 'eletronica';
  const s = aberto && !eletr && E.A.ator ? saudeAtual() : [], por = Object.fromEntries(s.map(x => [x.k, x])), geral = s.length ? PJ.nivelGeral(s) : 'nd', cheio = !LIVRES.includes(t);
  const passo = k => { const x = DOMINIO[k]?.map(d => por[d]).find(Boolean), on = t === k, n = x?.n || 'nd'; const [rot] = TELAS[k], r = /^(\d\.)(.*)/.exec(rot);
    return `<button class="et ${k === 'visao' ? '' : n} ${on ? 'on' : ''}" data-ir="${k}" ${aberto && !eletr ? '' : 'disabled'} ${on ? 'aria-current="page"' : ''} title="${esc(rot)}${x ? ': ' + esc(x.t) : aberto ? '' : ': abra um projeto primeiro'}">${ic(k === 'visao' || k === 'm6' ? TELAS[k][1] : n === 'nd' ? TELAS[k][1] : NIVEL[n])}<span class="nome">${r ? `${r[1]}<i>${r[2]}</i>` : rot}</span>${on ? `<span class="tag ${pj && cheio && k !== 'visao' ? 'at' : 'ac'} selo">${pj && k !== 'visao' ? 'Em edição' : 'Ativo'}</span>` : ''}</button>`; };
  const novo = document.createElement('div'); novo.innerHTML = `<button class="logo" data-ir="hub" title="Hub de Projetos (H)"><img src="icone.png" alt=""><span><b>ROBOFICINA</b><small title="${esc(nome || '')}">${esc(nome || 'versão ' + E.versao)}</small></span></button>
    <nav class="trilha" aria-label="Etapas do projeto"><button class="et ${t === 'hub' ? 'on' : ''}" data-ir="hub" title="Hub de Projetos (H)">${ic('hub')}<span class="nome">Hub</span></button>${TRILHA.map(k => '<span class="liga"></span>' + passo(k)).join('')}<span class="liga" style="width:18px;background:none"></span><button class="et ${t === 'elab' ? 'on' : ''}" data-ir="elab" title="Bancada E-Lab: eletrônica geral, foto de placa e diagnóstico (E)">${ic('multimetro')}<span class="nome">E-Lab</span></button><button class="et ${t === 'estudos' ? 'on' : ''}" data-ir="estudos" title="Estudos: referências, geometria e mecanismos">${ic('livro')}<span class="nome">Estudos</span></button><button class="et ${t === 'estacao' ? 'on' : ''}" data-ir="estacao" title="Estação / Célula — simulação">${ic('arena')}<span class="nome">Estação</span></button></nav>
    <div class="dir">${s.length && cheio ? `<button class="saude ${geral}" data-saude title="Saúde do projeto: ${s.filter(x => x.n === 'ok').length} de ${s.length} conferidos">${ic(NIVEL[geral])}<span class="txt">Saúde</span> ${s.filter(x => x.n === 'ok').length}/${s.length}</button>` : ''}${aberto && t !== 'hub' ? `<button class="ico" data-exp title="Exportar" aria-label="Exportar">${ic('exportar')}</button>` : ''}
    <button class="ico" data-aj title="Ajuda e atalhos (?)" aria-label="Ajuda">${ic('ajuda')}</button><button class="ico" data-cf title="Ajustes" aria-label="Ajustes">${ic('ajustes')}</button></div>`;
  igualar($('#topo'), novo); $('#topo').onclick = cliqueTopo; $('.trilha .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------------------------------------------------------------- abrir
function abrirCatalogo(id, tela = 'visao') { PJ.estado.projeto = null; PJ.estado.catalogo = id; zerarHistorico(); if (E.A.ator?.R.id !== id || E.A.ator.modificado) E.A.escolherRobo(id); return ir(tela); }
async function abrirProjeto(id, tela = null) {
  let p; try { p = await PJ.lerProjeto(id); } catch (e) { avisar('Não consegui abrir o projeto: ' + e.message, 'er'); return false; } return abrirNovo(p, tela);
}
// põe um projeto já na memória como o projeto aberto
async function abrirNovo(p, tela = null) {
  PJ.estado.projeto = p; PJ.estado.catalogo = null; zerarHistorico();
  if (p.tipo === 'eletronica') { await ir('elab', { projeto: true }); return true; }
  await montarRobo(p); await ir(tela || 'visao'); return true;
}
async function montarRobo(p) {
  if (p.importado) E.A.colocarRoboPronto(await roboImportado(p)); else if (p.receita?.gerador) E.A.colocarRoboPronto(await roboGerado({ ...p.receita, id: p.id, nome: p.nome })); else if (p.receita) E.A.colocarRoboPronto(roboParametrico({ ...p.receita, id: p.id, nome: p.nome })); else E.A.escolherRobo(p.base || 'emo');
  const m = E.A.ator.R.medidas; if (!m.l || !m.a) { const g = E.A.ator.R.grupo; g.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); Object.assign(m, { l: Math.round(s.x), a: Math.round(s.y), p: Math.round(s.z) }); }
  aplicarMudancas(p);
}
E.montarRobo = montarRobo;
// limites, atuadores, sensores e outros componentes que o projeto acrescenta ao robô de base
export function construirExtra(x) {
  const t = x.tipo, n = x.nome; let o;
  if (t === 'lib') { o = criarItem(x.lib, x.params, x.dados ? itemDaPlaca(x.dados) : null) || placa(15, 12, n, 0x1d4fa8, [[0, 0, 4, 4]], x.spec); let vi = 0; o.traverse(k => { if (k.userData.imprime) vi++; }); o.userData.peca = { nome: n, categoria: x.cat || 'mecanica', spec: x.spec || '', imprimivel: vi > 0, material: vi ? 'PLA' : '', qtd: 1, passo: 0, explode: [0, 0, 0], sensor: null, massa: x.dados ? itemDaPlaca(x.dados).massa : item(x.lib)?.massa }; }
  else if (/servo/.test(t)) o = servo(n, t === 'servo_mg90s' ? 0x2b2f36 : 0x2f6fd0, x.spec); else if (t === 'n20') o = motorN20(x.rpm || 100); else if (t === 'camera') o = camera(n, x.spec, 14); else if (t === 'bateria') o = bateriaLipo(...(x.dim || [50, 6, 34]), n, x.spec);
  else if (t === 'ultrassom') { o = new THREE.Group(); o.add(caixa(45, 20, 1.6, 0x2360a8, 0.5)); for (const s of [-1, 1]) { const c = cilindro(8, 8, 12, mat(0xb8bec6, { metal: 0.8, rugosidade: 0.35 }), 28); c.rotation.x = Math.PI / 2; c.position.set(s * 13, 0, 7); o.add(c); const g = cilindro(6.4, 6.4, 0.6, 0x23262b, 24); g.rotation.x = Math.PI / 2; g.position.set(s * 13, 0, 13.2); o.add(g); } }
  else if (t === 'parafuso' || t === 'pino') o = cilindro(x.d / 2 || 1.5, x.d / 2 || 1.5, x.c || 10, mat(0xc9ccd2, { metal: 0.7, rugosidade: 0.3 }), 14); else if (t === 'junta') o = cilindro(5, 5, 5, mat(0x2ab7a3, { rugosidade: 0.4 }), 24);
  else o = placa(...(x.dim2 || [15, 12]), n, 0x1d4fa8, [[0, 0, 4, 4]], x.spec);
  if (!o.userData.peca) o.userData.peca = { nome: n, categoria: x.cat || 'eletronica', spec: x.spec || '', imprimivel: false, material: '', qtd: 1, passo: 0, explode: [0, 0, 0], sensor: null };
  Object.assign(o.userData.peca, { nome: n, categoria: x.cat || o.userData.peca.categoria, spec: x.spec || o.userData.peca.spec, passo: 0, explode: [0, 0, 40], extra: x.id });
  o.position.set(...(x.pos || [0, 20, 0])); const g = x.rot || [0, 0, 0]; o.rotation.set(...g.map(v => v * Math.PI / 180)); o.userData.posMontada = o.position.clone(); return o;
}
// o mecanismo da biblioteca vira uma junta de 0 a 180°: o giro do servo leva o mecanismo do começo ao fim do curso
function juntaDoMecanismo(R, x, o, lim) {
  const eixo = new THREE.Object3D(), base = eixo.updateMatrix; let ultimo = NaN; eixo.updateMatrix = function () { const v = this.rotation.x; if (v !== ultimo) { ultimo = v; o.userData.mover(v / Math.PI); } base.call(this); }; o.add(eixo); o.children.unshift(o.children.pop());
  R.juntas['mec_' + x.id] = { obj: eixo, eixo: 'x', min: lim ? lim[0] * Math.PI / 180 : 0, max: lim ? lim[1] * Math.PI / 180 : Math.PI, valor: 0, alvo: 0, base: 0, vel: 2.5, rotulo: x.nome, mecanismo: x.id };
}
export function aplicarMudancas(p) {
  const a = E.A.ator, R = a.R; a.modificado = true;
  for (const [k, [mn, mx]] of Object.entries(p.limites || {})) if (R.juntas[k]) { R.juntas[k].min = mn * Math.PI / 180; R.juntas[k].max = mx * Math.PI / 180; }
  for (const o of R.pecas.filter(o => o.userData.peca.extra)) o.removeFromParent(); R.pecas = R.pecas.filter(o => !o.userData.peca.extra); for (const k of Object.keys(R.juntas)) if (R.juntas[k].mecanismo) delete R.juntas[k];
  for (const x of [...(p.extras || []), ...(p.sensores || [])]) { const o = construirExtra(x); (R.juntas[x.pai]?.obj || R.corpo).add(o); R.pecas.push(o); if (o.userData.mover) juntaDoMecanismo(R, x, o, p.limites?.['mec_' + x.id]); }
  E.A.aplicarVista();
}
E.aplicarMudancas = aplicarMudancas;
// chama fn com um projeto editável; no catálogo oferece a cópia antes
async function exigirEdicao(fn, oque = 'editar') {
  if(E.A?.ator?.R?.evidencia?.fabricacao===false) { avisar('Estudo conceitual protegido: não converter em projeto homologado.', 'at'); return false; }
  if (PJ.estado.projeto) { await fn(PJ.estado.projeto); return true; }
  const id = PJ.estado.catalogo, R = E.A.ator.R; let nome = null;
  const j = janela({ titulo: 'Criar uma cópia para ' + oque, html: `<p style="margin-bottom:12px">${esc(R.nome)} é do catálogo e fica protegido. A cópia é sua: o original não muda.</p><label class="campo"><span>Nome da cópia</span><input type="text" id="nm" maxlength="80" value="${esc(R.nome.replace(/\s*\(.*\)/, ''))} (cópia)"></label>${R.licenca ? `<p class="dica">A licença do original continua valendo: ${esc(R.licenca)}</p>` : ''}`,
    botoes: [['Cancelar', 's', () => {}], [ic('lapis') + 'Criar cópia', 'am', async c => { nome = $('#nm', c).value.trim() || 'Minha cópia'; const p = PJ.remixar(id, nome); PJ.estado.projeto = p; PJ.estado.catalogo = null; zerarHistorico(); E.A.ator.modificado = true; await PJ.gravarProjeto(p); avisar(`Cópia criada: ${nome}`); topo(); await fn(p); E.aoEditar?.(); }]] });
  return false;
}

// ---------------------------------------------------------------- desfazer e refazer
function zerarHistorico() { historico = []; refazer = []; const { snapshots, atualizado, ...d } = PJ.estado.projeto || {}; ultimoJSON = JSON.stringify(d); }
function registrar() { if (!PJ.estado.projeto) return; const { snapshots, atualizado, ...d } = PJ.estado.projeto, j = JSON.stringify(d); if (j === ultimoJSON) return; if (ultimoJSON) historico.push(ultimoJSON); if (historico.length > 40) historico.shift(); ultimoJSON = j; refazer = []; }
async function voltarPara(de, para, nome) {
  registrar(); const j = de.pop(); if (!j || !PJ.estado.projeto) return avisar('Nada para ' + nome + '.', 'at', 2000); para.push(ultimoJSON); const p = PJ.estado.projeto, s = p.snapshots; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, JSON.parse(j), { snapshots: s }); ultimoJSON = j; await PJ.gravarProjeto(p);
  if (p.tipo !== 'eletronica') await montarRobo(p); await ir(E.tela, { projeto: true }); avisar(nome === 'desfazer' ? 'Desfeito.' : 'Refeito.', 'ok', 1500);
}

// ---------------------------------------------------------------- gaveta com os painéis completos
function gaveta(aba, daAcao = false, titulo = null, larga = false) {
  fecharGaveta(); const g = document.createElement('aside'); g.className = 'pn gaveta' + (larga ? ' larga' : ''); g.id = 'gaveta';
  const NOMES = { capacidades: 'O que ele faz', conversa: 'Conversa', emocoes: 'Emoções e expressões', pecas: 'Peças', montagem: 'Montagem', juntas: 'Juntas', mesa: 'Dois robôs na mesa', oficinas: 'Oficinas', aprendizado: 'Aprendizado', ajuda: 'Ajuda', imprimir: 'Exportar peças', circuito: 'Circuito', doxodo: 'Receber ficha' };
  g.innerHTML = `<header>${esc(titulo || NOMES[aba] || aba)}<button class="ico" title="Fechar (Esc)" aria-label="Fechar">${ic('fechar')}</button></header><div class="co"></div>`; $('.co', g).append($('#painel')); $('button', g).onclick = fecharGaveta; $('#tela').append(g);
  if (!daAcao) E.A.irPara(aba); topoGaveta = aba;
}
let topoGaveta = null;
function fecharGaveta() { const g = $('#gaveta'); if (!g) return false; if (g.contains($('#painel'))) $('#deposito').append($('#painel')); g.remove(); if (E.A.aba !== 'capacidades') E.A.irPara('capacidades'); topoGaveta = null; return true; }

// ---------------------------------------------------------------- janelas gerais
function janelaSaude() {
  const s = saudeAtual(), j = janela({ titulo: 'Saúde do projeto', html: `<p class="dica" style="margin-bottom:10px">Só aparece como conferido o que o programa verificou de verdade. Clique para ir até a mesa.</p>${s.map((x, i) => `<button class="sem ${x.n}" data-i="${i}">${ic(NIVEL[x.n])}<span>${x.nome}<small>${esc(x.t)}</small></span></button>`).join('')}` });
  $$('[data-i]', j.el).forEach(b => b.onclick = () => { const x = s[+b.dataset.i]; j.fechar(); if (x.mesa === 'lic') licenca(); else ir(x.mesa); });
}
export function licenca() { const R = E.A.ator.R; janela({ titulo: 'Licença e origem', html: `<div class="par"><span>Fabricante / autor</span><span>${esc(R.fabricante)}</span></div><div class="par"><span>Tipo</span><span>${R.tipo === 'caseiro' ? 'projeto aberto' : R.tipo === 'criado' ? 'projeto seu' : 'produto comercial (réplica de estudo)'}</span></div><p style="margin-top:12px">${esc(R.licenca || (R.tipo === 'comercial' ? 'O nome e o desenho pertencem ao fabricante. A réplica é para estudo pessoal; não venda nem publique como sua.' : 'Sem licença de terceiros registrada.'))}</p><p class="dica" style="margin-top:12px">Medidas: ${esc(R.medidas.fonte)}</p>` }); }
E.licenca = licenca;
function snapshots() {
  if (!PJ.estado.projeto) return exigirEdicao(() => snapshots(), 'guardar versões'); const p = PJ.estado.projeto;
  const j = janela({ titulo: 'Versões do projeto', html: `<div class="fila nq" style="margin-bottom:14px"><input type="text" id="sn" placeholder="Nome desta versão (ex.: braço novo funcionando)"><button class="btn" id="sg">Guardar</button></div><div id="sl"></div>` });
  const lista = () => { $('#sl', j.el).innerHTML = p.snapshots.map(s => `<div class="cx fila nq"><span style="flex:1"><b>${esc(s.nome)}</b><br><span class="dica">${new Date(s.quando).toLocaleString('pt-BR')}</span></span><button class="btn s mini" data-r="${s.id}">Voltar para esta</button><button class="ico" data-a="${s.id}" title="Apagar versão" aria-label="Apagar versão">${ic('lixo')}</button></div>`).join('') || '<p class="vazio">Nenhuma versão guardada.</p>'; $$('[data-r]', j.el).forEach(b => b.onclick = async () => { PJ.restaurar(b.dataset.r); j.fechar(); await PJ.gravarProjeto(); if (p.tipo !== 'eletronica') await montarRobo(p); ir(E.tela, { projeto: true }); avisar('Versão restaurada. A anterior ficou guardada na lista.'); }); $$('[data-a]', j.el).forEach(b => b.onclick = async () => { if (await confirmar('Apagar versão', 'Esta versão guardada será apagada. O projeto atual não muda.', 'Apagar', 'ruim')) { p.snapshots = p.snapshots.filter(s => s.id !== b.dataset.a); PJ.mudou(); lista(); } }); };
  lista(); $('#sg', j.el).onclick = () => { PJ.snapshot($('#sn', j.el).value.trim()); $('#sn', j.el).value = ''; lista(); };
}
function exportarMenu(b) {
  if(E.A?.ator?.R?.evidencia?.fabricacao===false) { avisar('Exportação de fabricação bloqueada para este estudo.', 'at'); return; }
  const r = b.getBoundingClientRect(), pj = PJ.estado.projeto, el = pj?.tipo === 'eletronica';
  menu(r.left, r.bottom + 6, [
    ['exportar', 'Projeto (.rf)', async () => { const p = pj || PJ.remixar(PJ.estado.catalogo); salvar(`projetos/${arquivoSeguro(p.nome)}.rf`, PJ.exportarRF(p)); }],
    !el && ['impressora', 'Peças para imprimir (STL, 3MF, DXF)', () => ir('fab')], !el && ['lista', 'Lista de materiais (CSV)', async () => (await import('./bom.js')).exportarCSV()], !el && ['lista', 'Lista de materiais (JSON)', async () => (await import('./bom.js')).exportarJSON()],
    !el && ['osso', 'Mecânica (URDF)', async () => (await import('./mesa2.js')).exportarURDF()], !el && ['livro', 'Manual de construção (PDF)', async () => (await import('./bom.js')).manualPDF()],
    ['pasta', 'Abrir a pasta de saída', () => api('/api/abrir_pasta', { qual: 'saida' }).catch(e => avisar(e.message, 'er'))]]);
}
export async function preflight() {
  if(E.A?.ator?.R?.evidencia?.acionamento===false) { avisar('Acionamento real bloqueado: estudo conceitual.', 'at'); return; }
  const R = E.A.ator.R, s = saudeAtual(), bat = PJ.bateria(R), pj = PJ.estado.projeto, v = PJ.verif(E.chave()), itens = [
    [v.firm?.n === 'ok' ? 'ok' : 'er', 'Programa compilado', v.firm?.t || 'compile na mesa 5 antes de enviar'], [s.find(x => x.k === 'elet').n === 'ok' ? 'ok' : 'er', 'Circuito sem conflito', s.find(x => x.k === 'elet').t],
    [s.find(x => x.k === 'mec').n === 'er' ? 'er' : s.find(x => x.k === 'mec').n, 'Juntas dentro dos limites', s.find(x => x.k === 'mec').t], [bat ? 'at' : 'nd', 'Bateria', bat ? `confira a tensão antes: ${bat.nome}, ${bat.v} V` : 'sem bateria cadastrada'], ['at', 'Servos na posição zero', 'solte os braços e pernas do servo antes do primeiro teste']], bloqueia = itens.some(x => x[0] === 'er');
  janela({ titulo: 'Enviar para a placa real', html: `<p class="dica" style="margin-bottom:8px">Conferência antes de energizar o robô:</p>${itens.map(([n, t, d]) => `<div class="sem ${n}" style="cursor:default">${ic(NIVEL[n])}<span>${t}<small>${esc(d)}</small></span></div>`).join('')}
    <div class="cx" style="margin-top:12px">O programa ainda não grava a placa pela USB. Ele gera o arquivo do Arduino (.ino) pronto para abrir e enviar pela Arduino IDE.</div>${bloqueia ? '' : '<label class="ck" style="margin-top:8px"><input type="checkbox" id="pfok"> Conferi a bateria e soltei os servos</label>'}`,
    botoes: [['Cancelar', 's', () => {}], bloqueia ? ['Ir para a Programação', '', () => ir('m5')] : [ic('chip') + 'Gerar arquivo .ino', '', async c => { if (!$('#pfok', c).checked) { avisar('Marque a conferência da bateria e dos servos.', 'at'); return false; } const m = await import('./mesa5.js'); await m.exportarINO(); }]] });
}
function telaAjustes() {
  const a = PJ.ajustes(), j = janela({ titulo: 'Ajustes', html: `<div class="tt" style="margin-top:0">Aparência</div><div class="fila"><div class="seg" id="tema"><button data-t="0">Escuro</button><button data-t="1">Claro</button></div><div class="seg" id="letra"><button data-l="0">Letra normal</button><button data-l="1">Maior</button><button data-l="2">Grande</button></div></div>
    <label class="ck" style="margin-top:8px"><input type="checkbox" id="mm" ${a.mesaMadeira ? 'checked' : ''}> Mostrar a mesa de madeira com a planta em vez do piso de grade</label><label class="ck"><input type="checkbox" id="vz"> Voz e sons do robô</label>
    <div class="tt">Impressora 3D</div><div class="fila nq"><label class="campo" style="flex:1"><span>Largura útil (mm)</span><input type="number" id="ll" min="80" max="600" value="${a.leitoL}"></label><label class="campo" style="flex:1"><span>Profundidade útil (mm)</span><input type="number" id="lp" min="80" max="600" value="${a.leitoP}"></label><label class="campo" style="flex:1"><span>Filamento (R$ por kg)</span><input type="number" id="pf" min="0" max="2000" step="1" value="${a.precoFilamento || ''}" placeholder="informe"></label></div>
    <div class="tt">Programa</div><div class="par"><span>Versão</span><span>${esc(E.versao)}</span></div><div class="par"><span>Placa de vídeo</span><span>${esc(E.A.placa.nome)}</span></div><div class="par"><span>Aprendizado</span><span>${E.A.aprendiz.online ? 'guardado neste computador' : 'só na memória desta sessão'}</span></div>` });
  const marca = () => { $$('#tema button', j.el).forEach(b => b.classList.toggle('on', !!+b.dataset.t === !!a.claro)); const l = document.body.classList.contains('letra-2') ? 2 : document.body.classList.contains('letra-1') ? 1 : 0; $$('#letra button', j.el).forEach(b => b.classList.toggle('on', +b.dataset.l === l)); }; marca();
  $$('#tema button', j.el).forEach(b => b.onclick = () => { a.claro = !!+b.dataset.t; PJ.guardarIndice(); aplicarAjustes(); marca(); }); $$('#letra button', j.el).forEach(b => b.onclick = () => { let g = 0; const at = () => document.body.classList.contains('letra-2') ? 2 : document.body.classList.contains('letra-1') ? 1 : 0; while (at() !== +b.dataset.l && g++ < 3) $('#bLetra').click(); marca(); });
  $('#mm', j.el).onchange = e => { a.mesaMadeira = e.target.checked; PJ.guardarIndice(); aplicarAjustes(); }; $('#vz', j.el).checked = E.A.vozLigada; $('#vz', j.el).onchange = () => $('#bVoz').click();
  for (const [id, k, mn, mx] of [['ll', 'leitoL', 80, 600], ['lp', 'leitoP', 80, 600], ['pf', 'precoFilamento', 0, 2000]]) $('#' + id, j.el).onchange = e => { const v = +e.target.value || 0; a[k] = Math.max(mn, Math.min(mx, v)); e.target.value = a[k] || ''; PJ.guardarIndice(); };
}
const ATALHOS = [['H', 'Hub de Projetos'], ['V', 'Visão Geral'], ['1 a 7', 'Mesas do robô e Fabricação'], ['E', 'Bancada E-Lab'], ['Espaço', 'Parar tudo ou continuar a simulação'], ['Ctrl + S', 'Salvar agora'], ['Ctrl + Z / Ctrl + Y', 'Desfazer e refazer'], ['Esc', 'Fechar painel ou janela'], ['?', 'Esta ajuda']];
function ajuda() {
  const j = janela({ titulo: 'Ajuda', grande: true, html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px"><div><div class="tt" style="margin-top:0">Atalhos do teclado</div>${ATALHOS.map(([k, t]) => `<div class="par"><span style="color:var(--tx)">${t}</span><span><kbd>${k}</kbd></span></div>`).join('')}<div class="tt">Mouse na cena 3D</div><div class="par"><span>Girar</span><span>arrastar com o botão esquerdo</span></div><div class="par"><span>Deslocar</span><span>arrastar com o botão direito</span></div><div class="par"><span>Aproximar</span><span>roda do mouse</span></div><div class="fila" style="margin-top:16px"><button class="btn" id="tour">Passo a passo com balões</button><button class="btn s" id="pm">Abrir a pasta do manual</button></div></div>
    <div><div class="tt" style="margin-top:0">Por onde começar</div><p><b>Conhecer um robô:</b> abra um cartão no Hub. A Visão Geral mostra o projeto inteiro e o robô responde a você.</p><p style="margin-top:8px"><b>Mudar um robô:</b> use Editar / Remixar. O original fica protegido e a cópia é sua.</p><p style="margin-top:8px"><b>Fazer um do zero:</b> Hub, Novo do Zero. Depois siga as mesas de 1 a 7.</p><p style="margin-top:8px"><b>Consertar uma placa:</b> abra a E-Lab, coloque a foto, marque os componentes e as ligações e entre em Testar com Multímetro. O programa diz onde medir.</p><p style="margin-top:8px"><b>Ensinar o robô:</b> use 👍 e 👎 depois de uma ação.</p><div class="aviso" style="margin-top:12px">EMO, AIBI, Eilik, Loona, LOOI, BMO e WALL-E são marcas dos seus donos. As réplicas são para estudo pessoal.</div></div></div>` });
  $('#tour', j.el).onclick = async () => { j.fechar(); if (!PJ.estado.projeto && !PJ.estado.catalogo) await abrirCatalogo('bmo'); Tour.iniciar('principal'); }; $('#pm', j.el).onclick = () => api('/api/abrir_pasta', { qual: 'programa' }).catch(e => avisar(e.message, 'er'));
}
function atalhos() {
  addEventListener('keydown', e => {
    const t = e.target; if (e.ctrlKey || e.metaKey) { const k = e.key.toLowerCase(); if (k === 's') { e.preventDefault(); PJ.estado.projeto ? PJ.gravarProjeto().then(ok => ok && avisar('Projeto salvo.', 'ok', 1800)) : avisar('O catálogo é só leitura: não há o que salvar.', 'at', 2500); } if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return; if (k === 'z') { e.preventDefault(); voltarPara(historico, refazer, 'desfazer'); } if (k === 'y') { e.preventDefault(); voltarPara(refazer, historico, 'refazer'); } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || $('.camada') || $('.menu') || e.altKey) return;
    if (e.key === 'Escape') { fecharGaveta(); return; } if (e.key === '?') return ajuda(); if (E.tecla?.(e) === true) return;
    const m = { h: 'hub', v: 'visao', e: 'elab', 1: 'm1', 2: 'm2', 3: 'm3', 4: 'm4', 5: 'm5', 6: 'm6', 7: 'fab' }[e.key.toLowerCase()]; if (m) return ir(m);
    if (e.key === ' ' && t.tagName !== 'BUTTON') { e.preventDefault(); E.pararTudo?.(); }
  });
}
E.pararTudo = () => { for (const a of [E.A.ator, E.A.ator2]) if (a) { a.cancelar(); a.voz.calar(); a.zerar(); } E.A.oficinas.rodando = false; avisar('Tudo parado.', 'ok', 1600); };
