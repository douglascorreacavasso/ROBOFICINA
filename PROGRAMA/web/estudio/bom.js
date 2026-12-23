// bom.js: lista de materiais única do projeto (impressas, compradas, extras e carcaça), com o que já tem e o que falta.
import { $, $$, ic, esc, num, lado, salvar, arquivoSeguro, pdf, avisar } from './base.js';
import { E } from './nucleo.js';
import * as PJ from './projeto.js';
import { massas, volume, densidade } from './engenharia.js';

export const CATEG = { casca: 'Impressas e carcaça', eletronica: 'Eletrônica', sensor: 'Sensores', motor: 'Motores e servos', tela: 'Telas', bateria: 'Energia', parafuso: 'Fixadores', fixacao: 'Fixadores', engrenagem: 'Transmissão', mecanica: 'Transmissão' };
export function itens() {
  const R = E.A.ator.R, pj = PJ.estado.projeto, marc = pj ? pj.bom : (PJ.verif(E.chave()).bom ||= {});
  const l = PJ.contarPecas(R).lista.map(x => ({ nome: x.nome, spec: x.spec, cat: x.categoria, qtd: x.qtd, imp: x.imprimivel, material: x.material, proc: PJ.procedencia(x), objs: x.objs, chave: x.nome + '|' + x.spec }));
  if (pj?.carcaca?.usar) l.unshift({ nome: 'Carcaça paramétrica', spec: `${pj.carcaca.l} × ${pj.carcaca.p} × ${pj.carcaca.a} mm, parede ${pj.carcaca.parede} mm`, cat: 'casca', qtd: 1, imp: true, material: pj.carcaca.material, proc: 'observada', objs: [], chave: 'carcaca', g: pj.carcaca.massa });
  for (const x of l) Object.assign(x, { tem: !!marc[x.chave]?.tem, preco: marc[x.chave]?.preco || 0 }); return l;
}
export function marcar(chave, campo, v) { const pj = PJ.estado.projeto, m = pj ? pj.bom : (PJ.verif(E.chave()).bom ||= {}); (m[chave] ||= {})[campo] = v; pj ? PJ.mudou() : PJ.guardarIndice(); }
export function custos(l = itens()) {
  const kg = PJ.ajustes().precoFilamento; let fil = 0, g = 0; for (const x of l) if (x.imp) { const m = x.g || x.objs.reduce((s, o) => s + volume(o), 0) * densidade(x.material) / 1000; g += m; } fil = g / 1000 * kg;
  const comp = l.filter(x => !x.imp), com = comp.filter(x => x.preco > 0); return { fil, g, kg, comprados: com.reduce((s, x) => s + x.preco * x.qtd, 0), comPreco: com.length, total: comp.length, faltam: l.filter(x => !x.tem).length };
}
export const reais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const nomeP = () => PJ.estado.projeto?.nome || E.A.ator.R.nome;
export function exportarCSV() { const l = itens(); return salvar(`listas/${arquivoSeguro(nomeP())}_materiais.csv`, '\ufeffquantidade;peca;categoria;especificacao;impressa;material;procedencia;tenho;preco_unitario\n' + l.map(x => [x.qtd, x.nome, CATEG[x.cat] || x.cat, x.spec, x.imp ? 'sim' : 'não', x.material || '', x.proc, x.tem ? 'sim' : 'não', x.preco ? String(x.preco).replace('.', ',') : ''].map(v => `"${String(v).replace(/"/g, "'")}"`).join(';')).join('\n')); }
export function exportarJSON() { return salvar(`listas/${arquivoSeguro(nomeP())}_materiais.json`, JSON.stringify({ projeto: nomeP(), itens: itens().map(({ objs, chave, ...x }) => x) }, null, 1)); }
export async function manualPDF() {
  const A = E.A, R = A.ator.R, l = itens(), cv = A.M.renderer.domElement; let img = [];
  if (E.fotoCena) { const f = E.fotoCena(); if (f) img = [f]; }
  const b = [{ t: 'titulo', v: 'Manual de construção: ' + nomeP() }, { t: 'texto', v: R.resumo }, ...img, { t: 'sub', v: 'Dados' }, { t: 'texto', v: `Medidas: ${R.medidas.l} × ${R.medidas.p} × ${R.medidas.a} mm. Peso: ${R.medidas.peso || 'não informado'} g. Origem das medidas: ${R.medidas.fonte}.\nFabricante / autor: ${R.fabricante}.${R.licenca ? '\nLicença: ' + R.licenca : ''}` },
    { t: 'sub', v: 'Lista de materiais' }, { tabela: [['Qtd', 'Peça', 'Especificação', 'Impressa', 'Origem do dado'], ...l.map(x => [x.qtd, x.nome, x.spec, x.imp ? x.material || 'sim' : '', x.proc])], larg: [30, 170, 200, 55, 60] }, { t: 'sub', v: 'Passo a passo' }, ...R.passos.map(([t, d], i) => ({ t: 'texto', v: `${i + 1}. ${t}: ${d}` }))];
  const C = PJ.CIRCUITOS[PJ.estado.projeto?.base || R.id]; if (C) { b.push({ t: 'sub', v: 'Ligações do circuito' }, { t: 'texto', v: 'Placa: ' + C.mcu }, { tabela: [['Peça', 'Pino da placa', 'Ligação'], ...C.blocos.flatMap(x => x.fios.map(([p, a], i) => [i ? '' : x.peca, p, a]))], larg: [240, 100, 160] }); }
  b.push({ t: 'texto', v: 'Itens de origem "inferida" não são publicados pelo fabricante: são a proposta da ROBOFICINA. Confira encaixes, tensão e polaridade antes de ligar.' });
  return salvar(`manuais/MANUAL_${arquivoSeguro(nomeP())}.pdf`, pdf(b));
}
export const htmlLista = (l, compra = false) => { const g = new Map(); for (const x of l) { const c = CATEG[x.cat] || x.cat; g.set(c, [...(g.get(c) || []), x]); } return [...g].map(([c, xs]) => `<div class="tt">${c}<span>${xs.reduce((s, x) => s + x.qtd, 0)}</span></div>` + xs.map(x => `<div class="fila nq" data-bom="${esc(x.chave)}" style="padding:4px 2px;border-radius:6px;cursor:pointer" title="${esc(x.spec)}">${compra ? `<input type="checkbox" data-tem="${esc(x.chave)}" ${x.tem ? 'checked' : ''} aria-label="Tenho ${esc(x.nome)}">` : ''}<span style="flex:1;font-size:13px;min-width:0">${x.qtd > 1 ? x.qtd + '× ' : ''}${esc(lado(x.nome))}</span><span class="tag ${x.proc === 'observada' ? 'ok' : 'at'}" title="${x.proc === 'observada' ? 'Dado publicado ou medido no original' : 'O fabricante não divulga: é a nossa proposta'}">${x.proc === 'observada' ? 'Observada' : 'Inferida'}</span></div>`).join('')).join(''); };
