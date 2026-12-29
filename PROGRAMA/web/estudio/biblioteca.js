// biblioteca.js: tela da Biblioteca. Mecanismos com medidas ajustáveis e em movimento, e peças prontas em vários tamanhos, para usar em qualquer projeto.
import * as THREE from 'three';
import { $, $$, ic, esc, num, avisar, janela, novoId, salvar, zip, arquivoSeguro, des, ligarDes } from './base.js';
import { E } from './nucleo.js';
import { ponte } from './ponte.js';
import * as PJ from './projeto.js';
import { montar, cenaPropria } from './palco.js';
import { malhaDe, stlBinario, volume } from './engenharia.js';
import { GRUPOS, ITENS, item, criarItem, medidas, padroes } from '../biblioteca.js';
import { itemDaPlaca } from '../placa3d.js';

const S = { grupo: 'mecanismos', busca: '', id: 'tentaculo', params: {}, move: true };
const liso = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const minhas = () => (PJ.indice.placas || []).map(itemDaPlaca), achar = id => item(id) || minhas().find(x => x.id === id) || null;
export const CATEGORIA = { servos: 'motor', motores: 'motor', energia: 'bateria', mecanismos: 'mecanica', mecanica: 'mecanica' };

export async function abrir(el, op = {}) {
  if (op.id && achar(op.id)) { S.id = op.id; S.grupo = achar(op.id).grupo; S.busca = ''; } if (!achar(S.id)) { S.id = 'tentaculo'; S.grupo = 'mecanismos'; }
  const lab = cenaPropria({ raio: 600, passo: 10 }); let atual = null, t0 = performance.now(), foraDoRobo = true;
  el.innerHTML = `<div class="mesa" style="--esq:310px;--dir:350px"><aside class="pn"><header>Biblioteca<span class="tag" id="bqt"></span></header><div style="padding:10px 12px 0"><div class="busca">${ic('buscar')}<input type="search" id="bb" placeholder="Buscar (tentáculo, NEMA 17, 18650…)" value="${esc(S.busca)}" aria-label="Buscar na biblioteca"></div><div class="fila" id="bg" style="margin:9px 0 2px;gap:6px"></div></div><div class="co" id="bl"></div></aside>
    <section class="palco" id="pc"><div class="flut cima"><button id="bm" class="on">${ic('play')}Movimento</button><input type="range" id="bt" min="0" max="100" value="35" aria-label="Posição do movimento" style="width:150px"></div></section>
    <aside class="pn"><header id="bn"></header><div class="co" id="bf"></div><footer class="fila nq" id="bp"></footer></aside></div>`;
  montar($('#pc')); lab.ligar();
  const dados = () => achar(S.id), par = () => (S.params[S.id] ||= padroes(dados()));
  function enquadra() { const b = new THREE.Box3(), x = new THREE.Box3(); for (const t of atual.userData.mover ? [0, 0.5, 1] : [0]) { atual.userData.mover?.(t); atual.updateMatrixWorld(true); b.union(x.setFromObject(atual)); } const m = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2, d = r / Math.sin(16 * Math.PI / 180) * 1.12; lab.controles.minDistance = Math.min(30, d * 0.3); lab.camera.near = Math.max(0.1, d / 200); lab.camera.updateProjectionMatrix(); lab.controles.target.copy(m); lab.camera.position.copy(m).add(new THREE.Vector3(0.62, 0.42, 0.9).normalize().multiplyScalar(d)); lab.controles.update(); lab.piso.position.y = Math.min(0, b.min.y); lab.piso.material.uniforms.passo.value = r < 25 ? 1 : 10; }
  const larga = o => o.traverse(k => { k.geometry?.dispose(); });
  function monta(camera = true) { if (atual) { lab.cena.remove(atual); larga(atual); } atual = criarItem(S.id, par(), dados()); lab.cena.add(atual); if (camera) enquadra(); const m = !!atual.userData.mover; $('#bm').hidden = $('#bt').hidden = !m; $('#pc .flut').hidden = !m; atual.userData.mover?.(+$('#bt').value / 100); contas(); }
  function contas() { const c = atual.userData.contas || [], q = $('#bc'); if (q) q.innerHTML = c.map(([a, b]) => `<div class="par"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join(''); }
  function lista() {
    const q = liso(S.busca).split(/\s+/).filter(Boolean), tudo = [...ITENS, ...minhas()], l = tudo.filter(x => q.length ? q.every(p => liso(`${x.nome} ${x.spec} ${GRUPOS.find(g => g[0] === x.grupo)?.[1]}`).includes(p)) : x.grupo === S.grupo);
    $('#bqt').textContent = tudo.length + ' itens'; $('#bg').innerHTML = GRUPOS.map(([k, n, i]) => `<button class="fch ${!q.length && k === S.grupo ? 'on' : ''}" data-g="${k}" title="${n}" style="padding:5px 9px">${ic(i)}${n}</button>`).join('');
    $('#bl').innerHTML = l.map(x => `<button class="lib ${x.id === S.id ? 'on' : ''}" data-i="${esc(x.id)}">${x.grupo === 'minhas' ? ic('placa') : `<img src="estudio/miniaturas/bib/${x.id}.webp" alt="" loading="lazy" style="width:52px;height:52px;border-radius:7px;flex:none">`}<span>${esc(x.nome)}<small>${esc(x.grupo === 'mecanismos' ? x.spec : `${medidas(x)} · ${x.massa ? num(x.massa) + ' g' : ''}`)}</small></span></button>`).join('') || `<div class="vazio">${S.grupo === 'minhas' && !q.length ? 'Nenhuma placa sua ainda. Desenhe uma em Placa do zero.<p style="margin-top:10px"><button class="btn" id="bpz">Desenhar uma placa</button></p>' : 'Nada encontrado.'}</div>`;
    $$('[data-g]', el).forEach(b => b.onclick = () => { S.grupo = b.dataset.g; S.busca = $('#bb').value = ''; lista(); }); $$('[data-i]', el).forEach(b => b.onclick = () => { S.id = b.dataset.i; $$('[data-i]', el).forEach(o => o.classList.toggle('on', o === b)); ficha(); monta(); }); if ($('#bpz')) $('#bpz').onclick = () => E.ir('pcb');
  }
  function ficha() {
    const x = dados(), mec = !!x.params?.length, ab = PJ.estado.projeto || PJ.estado.catalogo, tipo = PJ.estado.projeto?.tipo; $('#bn').textContent = x.nome;
    $('#bf').innerHTML = `<p>${esc(x.spec)}</p>${mec ? `<div class="tt">Medidas</div>${x.params.map(p => des('b_' + p.k, p.rot, par()[p.k], p.min, p.max, p.passo, p.un)).join('')}<button class="btn s mini" id="bz">${ic('voltar')}Medidas de fábrica</button><div class="tt">Contas</div>` : `<div class="tt">Ficha</div><div class="par"><span>Medidas</span><span>${esc(medidas(x))}</span></div>${x.massa ? `<div class="par"><span>Peso</span><span>${num(x.massa)} g</span></div>` : ''}${x.kgcm ? `<div class="par"><span>Força no braço de 10 cm</span><span>${num(x.kgcm * 0.981 / 1, 2)} N</span></div>` : ''}`}<div id="bc"></div>
      <p class="dica" style="margin-top:12px">${mec ? 'O movimento é geométrico. Antes de imprimir tudo, imprima uma junta para achar a folga da sua impressora, e confira os furos com o motor que você comprar.' : 'Valores típicos de catálogo. Clones e lotes variam: meça a peça na mão antes de desenhar o encaixe.'}</p>`;
    $('#bp').innerHTML = `${mec ? `<button class="btn s" id="bs">${ic('baixar')}STL</button>` : x.grupo === 'minhas' ? `<button class="btn s" id="be">${ic('lapis')}Editar</button>` : ''}<button class="btn larga" id="ba" ${ab && tipo !== 'eletronica' ? '' : 'disabled'} title="${ab ? '' : 'Abra um robô no Hub para acrescentar'}">${ic('mais')}${ab && tipo !== 'eletronica' ? 'Pôr no robô aberto' : 'Abra um robô para usar'}</button>`;
    if (mec) { const pm = Object.fromEntries(x.params.map(p => ['b_' + p.k, p.k])); ligarDes($('#bf'), (k, v) => { par()[pm[k]] = v; monta(false); }); $('#bz').onclick = () => { S.params[S.id] = padroes(x); ficha(); monta(); }; $('#bs').onclick = exportar; } if ($('#be')) $('#be').onclick = () => E.ir('pcb', { id: x.placa.id });
    $('#ba').onclick = () => E.exigirEdicao(p => {
      const R = E.A.ator.R, id = novoId(), y = Math.round(R.medidas.a * 0.5), dim = Math.max(...(new THREE.Box3().setFromObject(atual).getSize(new THREE.Vector3()).toArray())); if (p.extras.filter(e => e.tipo === 'lib').length >= 30) return avisar('Já são 30 itens da biblioteca neste robô.', 'at');
      p.extras.push({ id, tipo: 'lib', lib: x.id, params: { ...par() }, dados: x.placa || undefined, nome: x.nome, cat: CATEGORIA[x.grupo] || 'eletronica', spec: x.grupo === 'mecanismos' ? x.params.map(q => `${q.rot} ${num(par()[q.k])} ${q.un}`.trim()).join(', ') : `${medidas(x)}, ${x.spec}`, pai: '', pos: [Math.round(R.medidas.l / 2 + dim / 2 + 10), 0, 0], rot: [0, 0, 0] }); PJ.mudou(); E.aplicarMudancas(p);
      janela({ titulo: 'Colocado no robô', html: `<p>${esc(x.nome)} entrou ao lado do robô. Na mesa 2 você escolhe onde ele fica preso, a posição e o giro${atual.userData.mover ? ', e move o mecanismo pela junta dele' : ''}.</p>`, botoes: [['Continuar aqui', 's', () => {}], [ic('chave') + 'Posicionar na mesa 2', '', () => { E.ir('m2'); }]] });
    }, 'acrescentar ' + x.nome.toLowerCase());
  }
  async function exportar() {
    const x = dados(), m = new Map(); atual.traverse(o => { const n = o.userData.imprime; if (!o.isMesh || !n) return; const g = o.geometry; g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), k = [n, g.attributes.position.count, ...[s.x * o.scale.x, s.y * o.scale.y, s.z * o.scale.z].map(v => v.toFixed(2))].join('|'), v = m.get(k) || { n, o, q: 0 }; v.q++; m.set(k, v); });
    const arq = [], nomes = {}; for (const v of m.values()) { const b = (nomes[v.n] = (nomes[v.n] || 0) + 1), M = malhaDe(v.o), e = v.o.scale; for (let i = 0; i < M.pos.length; i += 3) { M.pos[i] *= e.x; M.pos[i + 1] *= e.y; M.pos[i + 2] *= e.z; } arq.push({ nome: `${arquivoSeguro(v.n)}_${b}_x${v.q}.stl`, dados: stlBinario(M) }); }
    if (!arq.length) return avisar('Este item não tem peça para imprimir.', 'at'); arq.push({ nome: 'LEIA-ME.txt', dados: new TextEncoder().encode(`${x.nome}\r\n${x.params.map(p => `${p.rot}: ${par()[p.k]} ${p.un}`).join('\r\n')}\r\n\r\n${(atual.userData.contas || []).map(c => c.join(': ')).join('\r\n')}\r\n\r\nO número depois do x é quantas imprimir. Medidas em mm. Confira folga e furos com o seu motor antes de imprimir tudo.\r\n`) });
    await salvar(`biblioteca/${arquivoSeguro(x.nome)}.zip`, await zip(arq));
  }
  const quadro = () => { if (!atual?.userData.mover || !S.move) return; const f = ((performance.now() - t0) / 4200) % 1, t = dados().grupo === 'mecanismos' && !['braco_6', 'braco_paralelo', 'scara', 'delta', 'pan_tilt', 'stewart', 'perna_jansen', 'came', 'fuso', 'ventosa'].includes(S.id) ? (1 - Math.cos(f * Math.PI * 2)) / 2 : f; atual.userData.mover(t); $('#bt').value = t * 100; };
  ponte.aoQuadro.push(quadro); $('#bm').onclick = () => { S.move = !S.move; $('#bm').classList.toggle('on', S.move); }; $('#bm').classList.toggle('on', S.move); $('#bt').oninput = e => { S.move = false; $('#bm').classList.remove('on'); atual?.userData.mover?.(e.target.value / 100); };
  $('#bb').oninput = e => { S.busca = e.target.value; lista(); };
  lista(); ficha(); monta(); $('.lib.on', el)?.scrollIntoView({ block: 'center' }); E.rodape('biblioteca de mecanismos e peças');
  return () => { ponte.aoQuadro.splice(ponte.aoQuadro.indexOf(quadro), 1); lab.fim(); };
}
