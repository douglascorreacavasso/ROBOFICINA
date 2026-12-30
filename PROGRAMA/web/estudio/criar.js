// criar.js: criar robô do zero ou a partir de fotos, usando o criador que já existia (criador.js).
import { $, $$, ic, esc, avisar, escolherArquivos, reduzirFoto, salvar, novoId, lim } from './base.js';
import { E } from './nucleo.js';
import * as PJ from './projeto.js';
import { montar, barraVista, ligarBarra } from './palco.js';
import { PADRAO } from '../criador.js';
import { abrirReconstrucao } from './reconstrucao.js';

export async function abrir(el, op) {
  const A = E.A, imagem = op.modo === 'imagem'; let fotos = [], id = novoId();
  if (!op.inicial && !A.criador) A.irPara('criar');
  if (!A.criador) A.irPara('criar'); const C = A.criador; C.p = { ...PADRAO, ...(op.inicial || {}), id }; C.img = null; C.analise = null; C.modo = imagem ? 'imagem' : 'zero';
  el.innerHTML = `<div class="mesa sem-esq" style="--dir:420px"><section class="palco" id="pc">${barraVista('', { foto: false })}</section>
    <aside class="pn"><header>${imagem ? 'Clone por imagem' : 'Novo do zero'}</header><div class="co">
    ${imagem ? `<div class="tt">Fotos de referência (1 a 6)</div><div id="fts" style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px"></div><p class="dica">Clone rápido: a primeira foto dá a forma aproximada. Para trabalhar com componentes e múltiplas vistas, use a oficina abaixo.</p><button class="btn larga" id="reconstruirPeca">Reconstruir peça por vistas</button>
    <label class="campo" style="margin-top:8px"><span>Altura real do robô em mm (dá a escala)</span><input type="number" id="alt" min="20" max="600" placeholder="ex.: 120"></label>` : ''}<div id="alvo"></div></div>
    <footer class="fila nq"><button class="btn s" id="cn">Cancelar</button><button class="btn larga" id="sv">${ic('ok')}Salvar como projeto</button></footer></aside></div>`;
  if ($('#reconstruirPeca')) $('#reconstruirPeca').onclick = () => abrirReconstrucao();
  montar($('#pc')); ligarBarra(el); $('#alvo').append($('#painel')); A.irPara('criar'); C.reconstruir(imagem ? 'clone por imagem' : 'do zero');
  const esconder = () => { $('#painel').querySelector('h3')?.remove(); $$('#painel [data-modo]').forEach(b => b.closest('.chips')?.remove()); $('#painel #bAprovar')?.closest('.linha')?.setAttribute('hidden', ''); }; esconder(); const ob = new MutationObserver(esconder); ob.observe($('#painel'), { childList: true });
  const mostrar = () => { const f = $('#fts'); if (!f) return; const N = ['Frente', 'Lado', 'Trás', '3/4', 'Cima', 'Detalhe']; f.innerHTML = N.map((n, i) => `<button class="lib" data-f="${i}" style="height:84px;margin:0;padding:0;display:grid;place-items:center;overflow:hidden" title="${n}">${fotos[i] ? `<img src="${fotos[i].url}" alt="${n}" style="width:100%;height:84px;object-fit:cover">` : `<small style="text-align:center">${ic('camera')}<br>${n}</small>`}</button>`).join('');
    $$('[data-f]', f).forEach(b => b.onclick = async () => { const [a] = await escolherArquivos('image/*'); if (!a) return; try { const r = await reduzirFoto(a, 1400), i = +b.dataset.f; fotos[i] = { ...r, nome: N[i] }; mostrar(); if (i === 0 || !C.analise) { const im = new Image(); im.src = r.url; await im.decode(); C._clonar(im, r.url, a.name); escala(); } } catch (e) { avisar('Não consegui ler essa imagem: ' + e.message, 'er'); } }); }; mostrar();
  const escala = () => { const h = +$('#alt')?.value; if (!h) return; const e = A.ator.R.pecas.length ? altura(A.ator.R) : 0; if (!e) return; const k = h / e; C.p.largura = lim(C.p.largura * k, 20, 300); C.p.alturaCabeca = lim(C.p.alturaCabeca * k, 20, 300); C.p.corpoAltura = (C.p.corpoAltura || 30) * k; C.reconstruir('clone por imagem'); };
  if ($('#alt')) $('#alt').onchange = escala;
  $('#cn').onclick = () => E.ir('hub');
  $('#sv').onclick = async () => {
    const nome = ($('#painel #nomeRobo')?.value || C.p.nome || 'Meu robô').trim(), md = medir(A.ator.R), gravadas = [];
    for (const [i, f] of fotos.entries()) if (f) { const c = `projetos/fotos/${id}_${i}.jpg`; if (await salvar(c, f.url, true)) gravadas.push({ nome: f.nome, url: '/saida/' + c }); }
    const p = PJ.novoProjeto({ id, nome, receita: { ...C.p, nome, medidas: md, placa: op.inicial?.placa || '' }, desc: imagem ? 'Clone por imagem' : 'Criado do zero', fotos: gravadas, carcaca: PJ.CARCACA_PADRAO(Math.max(40, md.l), Math.max(40, md.a), Math.max(30, md.p)) }); p.mini = await E.miniatura?.() || null;
    if (await PJ.gravarProjeto(p)) { avisar('Projeto criado: ' + nome); E.abrirNovo(p); }
  };
  return () => { ob.disconnect(); C.sair(); };
}
import * as THREE from 'three';
export function medir(R) { R.grupo.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(R.corpo), s = b.getSize(new THREE.Vector3()); return { l: Math.round(s.x), a: Math.round(s.y), p: Math.round(s.z) }; }
const altura = R => medir(R).a;
