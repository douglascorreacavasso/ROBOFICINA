// projeto.js: projetos do estúdio. O catálogo (20 robôs) é só leitura; editar cria uma cópia com identidade própria.
// Cada projeto fica num slot do programa (DADOS/prj_<id>.json, com .bak) e o índice em DADOS/projetos.json.
import { CATALOGO, criarRobo, versoesDe } from '../robos.js';
import { CIRCUITOS, auditarCircuito } from '../circuitos.js';
import { api, novoId, avisar } from './base.js';
import { pendentes } from '/nucleo/pecas.js';

export const FORMATO = 'roboficina.projeto', VERSAO_FORMATO = 1;
export const indice = { versao: 1, projetos: [], favoritos: [], catalogo: {}, ajustes: {} };
const PADRAO_AJUSTES = { claro: false, leitoL: 220, leitoP: 220, margem: 4, precoFilamento: 0, mesaMadeira: false };
export const ajustes = () => Object.assign(indice.ajustes, { ...PADRAO_AJUSTES, ...indice.ajustes });
let leituraOK = false;
export async function carregarIndice() {
  try {
    const r = await api('/api/estado/ler', { slot: 'projetos' }); const e = r.estado;
    if (e && typeof e === 'object') { indice.projetos = Array.isArray(e.projetos) ? e.projetos.filter(p => p && /^[a-z0-9]{6,40}$/.test(p.id)) : []; indice.favoritos = Array.isArray(e.favoritos) ? e.favoritos : []; indice.catalogo = e.catalogo || {}; indice.ajustes = e.ajustes || {}; }
    leituraOK = true;
  } catch (e) { avisar('Não consegui ler a lista de projetos: ' + e.message + '. Nada será gravado por cima dela.', 'er'); }
  ajustes();
}
let tInd = 0;
export function guardarIndice() { if (!leituraOK) return; clearTimeout(tInd); tInd = setTimeout(() => api('/api/estado/gravar', { slot: 'projetos', estado: indice }).catch(e => avisar('Lista de projetos não foi salva: ' + e.message, 'er')), 300); }

// ---------------------------------------------------------------- projeto
export const CARCACA_PADRAO = (l = 100, a = 80, p = 60) => ({ l, a, p, parede: 1.8, folga: 0.25, raio: 6, fixador: 'M2.5', material: 'PLA', tampa: 'tras', janela: { on: true, l: 0.55, a: 0.4, y: 0.18 }, ventila: { on: true, n: 5 }, furos: true, bosses: true, porta: true, ops: [], modo: 'inteiro', formulas: {} });
export function novoProjeto(dados = {}) {
  const agora = new Date().toISOString();
  return { formato: FORMATO, versao: VERSAO_FORMATO, id: novoId(), nome: 'Projeto sem nome', tipo: 'robo', base: null, receita: null, criado: agora, atualizado: agora,
    carcaca: null, limites: {}, extras: [], sensores: [], programa: null, bom: {}, snapshots: [], elab: null, importado: null, notas: '', ...dados };
}
const resumoDe = p => ({ id: p.id, nome: p.nome, tipo: p.tipo, base: p.base, criado: p.criado, atualizado: p.atualizado, mini: p.mini || null, desc: p.desc || '', placa: p.receita?.placa || '' });
export const estado = { projeto: null, catalogo: null, salvo: true };   // projeto aberto (editável) ou catalogo (só leitura)
export const ehCatalogo = () => !!estado.catalogo && !estado.projeto;
export async function lerProjeto(id) {
  const r = await api('/api/estado/ler', { slot: 'prj_' + id }); if (!r.estado || r.estado.id !== id) throw Error('arquivo do projeto não encontrado ou danificado (há uma cópia .bak na pasta DADOS)');
  return { ...novoProjeto(), ...r.estado };
}
let tPrj = 0, aoSalvar = [];
export const quandoSalvar = f => aoSalvar.push(f);
const contar = s => { estado.salvo = s === 'salvo'; for (const f of aoSalvar) f(s); };
export async function gravarProjeto(p = estado.projeto) {
  if (!p) return true; clearTimeout(tPrj); p.atualizado = new Date().toISOString();
  try {
    await api('/api/estado/gravar', { slot: 'prj_' + p.id, estado: p }); const i = indice.projetos.findIndex(x => x.id === p.id), r = resumoDe(p);
    if (i >= 0) indice.projetos[i] = r; else indice.projetos.unshift(r); guardarIndice(); if (p === estado.projeto) contar('salvo'); return true;
  } catch (e) { contar('erro'); avisar(`O projeto não foi salvo: ${e.message}. O programa tenta de novo na próxima mudança.`, 'er'); return false; }
}
export function mudou() { if (!estado.projeto) return; contar('salvando'); clearTimeout(tPrj); tPrj = setTimeout(() => gravarProjeto(), 900); }
export async function apagarProjeto(id) {
  indice.projetos = indice.projetos.filter(p => p.id !== id); indice.favoritos = indice.favoritos.filter(f => f !== id); guardarIndice();   // o arquivo DADOS/prj_<id>.json fica, para dar para recuperar
}
// cópia editável: nova identidade, o original fica como está
export function remixar(id, nome) { const R = robo(id); return novoProjeto({ nome: nome || `${R.nome.replace(/\s*\(.*\)/, '')} (cópia)`, base: id, mini: `estudio/miniaturas/${id}.webp`, desc: 'Cópia de ' + R.nome, notas: R.licenca ? 'Licença do original: ' + R.licenca : '' }); }
export function duplicar(p) { const c = JSON.parse(JSON.stringify(p)); return { ...c, id: novoId(), nome: p.nome + ' (cópia)', criado: new Date().toISOString(), snapshots: [] }; }

// snapshots: só os dados do projeto, sem os outros snapshots dentro
export function snapshot(nome) { const p = estado.projeto; if (!p) return; const { snapshots, ...d } = JSON.parse(JSON.stringify(p)); p.snapshots.unshift({ id: novoId(), nome: nome || 'Versão ' + (p.snapshots.length + 1), quando: new Date().toISOString(), dados: d }); p.snapshots.length = Math.min(20, p.snapshots.length); mudou(); }
export function restaurar(sid) { const p = estado.projeto, s = p?.snapshots.find(x => x.id === sid); if (!s) return false; snapshot('Antes de voltar para "' + s.nome + '"'); const { id, criado } = p, snaps = p.snapshots; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, novoProjeto(), JSON.parse(JSON.stringify(s.dados)), { id, criado, snapshots: snaps }); mudou(); return true; }

// ---------------------------------------------------------------- arquivo .rf (JSON com formato conferido)
export function exportarRF(p) { return JSON.stringify({ ...p, exportado: new Date().toISOString() }, null, 1); }
export function conferirRF(j) {
  const erros = [];
  if (!j || typeof j !== 'object' || Array.isArray(j)) return ['o arquivo não tem um projeto dentro'];
  if (j.formato !== FORMATO) erros.push('não é um projeto da ROBOFICINA (campo "formato")');
  if (!(j.versao <= VERSAO_FORMATO)) erros.push(`foi feito numa versão mais nova do programa (formato ${j.versao})`);
  if (typeof j.nome !== 'string' || !j.nome.trim()) erros.push('sem nome');
  if (!['robo', 'eletronica'].includes(j.tipo)) erros.push('tipo desconhecido: ' + j.tipo);
  if (j.base && !CATALOGO.some(c => c.id === j.base)) erros.push('usa um robô de base que este programa não tem: ' + j.base);
  for (const k of ['extras', 'sensores', 'snapshots']) if (j[k] != null && !Array.isArray(j[k])) erros.push(`campo "${k}" com formato errado`);
  return erros;
}
export function importarRF(txt) {
  let j; try { j = JSON.parse(txt); } catch { throw Error('o arquivo está danificado (JSON inválido)'); }
  const e = conferirRF(j); if (e.length) throw Error(e.join('; ')); delete j.exportado;
  return { ...novoProjeto(), ...j, id: novoId(), nome: j.nome.slice(0, 80) };
}

// ---------------------------------------------------------------- dados de engenharia tirados do próprio robô
const cache = new Map();
export function robo(id) { if (!cache.has(id)) { pendentes.soDados = true; try { cache.set(id, criarRobo(id)); } finally { pendentes.soDados = false; } } return cache.get(id); }   // só para ler dados; a cena usa outra instância
export function contarPecas(R) { const m = new Map(); for (const p of R.pecas) { const d = p.userData.peca, k = d.nome + '|' + d.spec, v = m.get(k) || { ...d, qtd: 0, objs: [] }; v.qtd += d.qtd || 1; v.objs.push(p); m.set(k, v); } const lista = [...m.values()]; return { lista, total: lista.reduce((s, x) => s + x.qtd, 0) }; }
export function atuadores(R) {
  if(R.evidencia?.fabricacao===false){const lista=contarPecas(R).lista.filter(x=>x.categoria==='motor'),motores=R.evidencia.motoresAtivosPropostos??R.evidencia.motorAtivo??lista.reduce((n,x)=>n+x.qtd,0);return {servos:0,motores,modelos:[],texto:motores+' motor(es) — evidência/proposta, não instalados',lista};}
  const a = contarPecas(R).lista.filter(x => x.categoria === 'motor' && /servo|motor|esteira.*N20/i.test(x.nome + ' ' + x.spec) && !/corrente|roda de trás|livre/i.test(x.nome + x.spec));
  const servos = a.filter(x => /servo/i.test(x.nome)).reduce((s, x) => s + x.qtd, 0), motores = a.filter(x => !/servo/i.test(x.nome)).reduce((s, x) => s + x.qtd, 0);
  const modelos = [...new Set(a.map(x => (/(MG996R|MG90S|MG90D|SG90|EM3|N20|brushless)/i.exec(x.nome + ' ' + x.spec) || [])[1]).filter(Boolean))];
  return { servos, motores, modelos, texto: [servos && `${servos} servo${servos > 1 ? 's' : ''}`, motores && `${motores} motor${motores > 1 ? 'es' : ''}`].filter(Boolean).join(' + ') || 'nenhum', lista: a };
}
export const placaBase = id => { const C = CIRCUITOS[id]; if (!C) return { nome: 'não definida', proposta: false }; return { nome: C.mcu.split(/\s*\(|\s+—\s+| com | \+ /)[0].replace('Processador quad-core A53', 'Quad-core A53').replace('Placa de notebook ', ''), proposta: /proposta/i.test(C.mcu), completo: C.mcu, curto: (/ESP32-\w\d|Raspberry Pi \d|Intel \S+|quad-core A53/i.exec(C.mcu) || [C.mcu.slice(0, 14)])[0].replace('quad-core', 'Quad-core') }; };
export function bateria(R) {
  const b = contarPecas(R).lista.find(x => x.categoria === 'bateria'); if (!b) return null; const t = b.spec + ' ' + b.nome; let mah = null, m;
  if ((m = /(\d{1,2}\.\d{3}|\d{3,5})\s*mAh/i.exec(t))) mah = +m[1].replace('.', ''); else if ((m = /(\d+[.,]?\d*)\s*Ah/i.exec(t))) mah = parseFloat(m[1].replace(',', '.')) * 1000;
  const v = +(/(\d+[.,]\d+)\s*V/.exec(t)?.[1] || (/3 células/.test(t) ? '11.1' : '3.7')).replace(',', '.'); return { nome: b.nome, spec: b.spec, mah, v, publicado: (/~(\d+[.,]?\d*)[–-]?(\d+[.,]?\d*)?\s*h/.exec(t) || [])[0] || (/(\d+–\d+) h/.exec(t) || [])[0] || null };
}
// consumo típico em mA na tensão de trabalho de cada peça (folha de dados; parado e em uso)
export const CONSUMO = [[/raspberry pi 5/i, 800, 1600, 5], [/i7-1280P|notebook/i, 1200, 2600, 11.1], [/A53/i, 450, 900, 5], [/ESP32-S3/i, 90, 240, 3.3], [/ESP32-C3/i, 60, 160, 3.3], [/ESP32/i, 90, 240, 3.3], [/arduino|feather/i, 30, 45, 5], [/tela.*5"|1200×980/i, 350, 480, 5], [/OLED/i, 12, 25, 3.3], [/tela|LCD|TFT|GC9A01/i, 30, 60, 3.3], [/câmera/i, 40, 120, 3.3], [/MAX98357|alto-falante/i, 5, 180, 5], [/MG996R/i, 10, 900, 5], [/servo/i, 8, 220, 5], [/brushless|ESC/i, 40, 900, 7.4], [/N20/i, 5, 90, 5], [/WS2812|LED/i, 8, 60, 5], [/IMU|MPU/i, 4, 4, 3.3], [/TTP223|toque/i, 1, 1, 3.3], [/ToF|VL53/i, 10, 20, 3.3], [/IR|borda|infraverm/i, 10, 20, 3.3], [/microfone/i, 2, 3, 3.3], [/PCA9685/i, 6, 10, 3.3], [/NVMe|SSD/i, 200, 500, 5]];
export function energia(R, id = R.id) {
  const b = bateria(R), itens = []; let wP = 0, wU = 0;
  const placa = placaBase(id); const lista = [{ nome: placa.completo || placa.nome, qtd: 1, spec: '' }, ...contarPecas(R).lista.filter(x => ['motor', 'sensor', 'tela', 'eletronica'].includes(x.categoria) && !/placa principal|roda de trás|corrente|chave|porta|disco|bobina|engrenagem|raspberry/i.test(x.nome))];
  for (const x of lista) { const c = CONSUMO.find(c => c[0].test(x.nome)) || CONSUMO.find(c => c[0].test(x.spec)); if (!c) continue; const p = c[1] * c[3] * x.qtd / 1000, u = c[2] * c[3] * x.qtd / 1000; wP += p; wU += u; itens.push({ nome: x.nome, qtd: x.qtd, p, u, ma: [c[1] * x.qtd, c[2] * x.qtd], v: c[3] }); }
  // uso típico: eletrônica ligada e atuadores 15 % do tempo; conversor com 85 % de rendimento
  const med = (wP + 0.15 * (wU - wP)) / 0.85, wh = b?.mah ? b.mah * b.v / 1000 : null;
  return { bateria: b, itens, parado: wP / 0.85, uso: wU / 0.85, medio: med, wh, horas: wh && med ? wh / med : null, maBat: b ? med / b.v * 1000 : null, maPico: b ? wU / 0.85 / b.v * 1000 : null };
}
export const LOCO = { pernas: 'Pernas', rodas: 'Rodas', esteira: 'Esteiras', bolso: 'De bolso', fixo: 'Fixo' };
export const grupoDe = R => ({ replica: R.tipo === 'comercial', aberto: R.tipo === 'caseiro', comport: R.capacidades.length >= 8, imprime: R.pecas.some(p => p.userData.peca.imprimivel) });
export function fichaRapida(id) { const R = robo(id), c = contarPecas(R), at = atuadores(R), pl = placaBase(id); return { id, R, nome: R.nome, pecas: c.total, at, placa: pl, med: R.medidas, g: grupoDe(R), licenca: R.licenca, palavras: (R.nome + ' ' + R.fabricante + ' ' + R.resumo + ' ' + LOCO[R.locomocao] + ' ' + (CIRCUITOS[id]?.mcu || '') + ' ' + (CIRCUITOS[id]?.blocos || []).map(b => b.peca).join(' ') + ' ' + c.lista.map(x => x.nome + ' ' + x.spec).join(' ')).toLowerCase() }; }

// ---------------------------------------------------------------- saúde: só o que foi conferido vira "OK"
export const verificacoes = {};   // id -> { malhas:{ok,defeito,total}, colisao:[], firmware:{ok,bytes} } desta sessão + guardadas
export function verif(chave) { return (indice.catalogo[chave] ||= {}); }
export function saude(R, id, projeto) {
  if(R.evidencia?.fabricacao===false){return [
    {k:'malhas',nome:'Malhas 3D',n:'at',t:'envelopes conceituais, impressão bloqueada',mesa:'m2'},
    {k:'mec',nome:'Mecânica',n:'er',t:'montagem reprovada; cinemática visual não homologa o projeto',mesa:'m2'},
    {k:'sens',nome:'Sensores',n:'nd',t:'módulos apenas observados/propostos, sem instalação ou captura',mesa:'m3'},
    {k:'elet',nome:'Eletrônica',n:'er',t:'circuito não validado, acionamento bloqueado',mesa:'visao'},
    {k:'firm',nome:'Programa',n:'nd',t:'sem firmware homologado',mesa:'visao'},
    {k:'lic',nome:'Licença',n:'at',t:'uso de estudo; fabricação/licença não confirmadas',mesa:'lic'}];}
  const chave = projeto?.id || id, v = verif(chave), lista = [], add = (k, nome, n, t, mesa) => lista.push({ k, nome, n, t, mesa });
  const imp = R.pecas.filter(p => p.userData.peca.imprimivel), def = imp.filter(p => p.userData.peca.auditoriaSTL);
  if (!imp.length && !projeto?.carcaca) add('malhas', 'Malhas 3D', 'nd', 'nenhuma peça impressa neste robô', 'fab');
  else if (v.malhas) add('malhas', 'Malhas 3D', v.malhas.ruins ? 'at' : 'ok', v.malhas.ruins ? `${v.malhas.ok} fechadas, ${v.malhas.ruins} para revisar` : `${v.malhas.ok} peças fechadas (manifold)`, 'fab');
  else add('malhas', 'Malhas 3D', def.length ? 'at' : 'nd', def.length ? `${def.length} peças com defeito conhecido` : 'ainda não verificadas', 'fab');
  const nj = Object.keys(R.juntas).length;
  if (!nj) add('mec', 'Mecânica', 'nd', 'sem juntas motorizadas', 'm2'); else if (v.mec) add('mec', 'Mecânica', v.mec.n, v.mec.t, 'm2'); else add('mec', 'Mecânica', 'nd', `${nj} juntas, ainda não verificadas`, 'm2');
  const ns = contarPecas(R).lista.filter(x => x.categoria === 'sensor').reduce((s, x) => s + x.qtd, 0) + (projeto?.sensores?.length || 0);
  add('sens', 'Sensores', ns ? v.sens?.n || 'ok' : 'nd', v.sens?.t || (ns ? `${ns} instalado${ns > 1 ? 's' : ''}` : 'nenhum sensor'), 'm3');
  const a = auditarCircuito(projeto ? projeto.base : id); const pj = projeto?.circuito;
  if (pj) add('elet', 'Eletrônica', pj.n, pj.t, 'm4'); else add('elet', 'Eletrônica', a.estado === 'ausente' ? 'nd' : a.erros.length ? 'er' : 'ok', a.estado === 'ausente' ? 'circuito não definido' : a.erros.length ? `${a.erros.length} conflito${a.erros.length > 1 ? 's' : ''} de pinos` : 'sem conflito de pinos ou endereços', 'm4');
  add('firm', 'Programa', v.firm?.n || 'nd', v.firm?.t || 'nenhum programa conferido', 'm5');
  const lic = R.licenca || projeto?.notas?.match(/Licença do original: (.*)/)?.[1];
  add('lic', 'Licença', lic ? /NC|não comercial/i.test(lic) ? 'at' : 'ok' : R.tipo === 'comercial' ? 'at' : 'ok', lic ? (/NC|não comercial/i.test(lic) ? 'uso não comercial, com crédito' : lic.slice(0, 60)) : R.tipo === 'comercial' ? 'marca de terceiro: estudo pessoal' : R.tipo === 'criado' ? 'projeto seu' : 'aberta', 'lic');
  return lista;
}
export const nivelGeral = l => l.some(x => x.n === 'er') ? 'er' : l.some(x => x.n === 'at') ? 'at' : l.every(x => x.n === 'ok') ? 'ok' : 'nd';

// procedência de cada peça: a ficha diz "proposta/não divulgada" quando o fabricante não publica
export const procedencia = x => /proposta|não divulgad|estimad|a confirmar|prováve/i.test(x.spec + ' ' + x.nome) ? 'inferida' : 'observada';
export { CATALOGO, versoesDe, CIRCUITOS, auditarCircuito };
