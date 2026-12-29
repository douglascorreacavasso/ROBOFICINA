// oficina.js: Oficina mecânica. O programa confere se alguma peça atravessa outra, se o que gira está num eixo e se nada está solto, e corrige sozinho.
import * as THREE from 'three';
import { $, $$, ic, esc, num, avisar, lado, confirmar, api } from './base.js';
import { E } from './nucleo.js';
import { montar, barraVista, ligarBarra, vista, centrar, limparDesenhos, palco } from './palco.js';
import { CATALOGO, criarRobo } from '../robos.js';
import { exportar, pedir } from '../correcoes.js';

const NOMES = { atravessa: ['Peça dentro de outra', 'er'], 'bate ao girar': ['Bate ao girar', 'er'], 'sem eixo': ['Junta sem eixo', 'at'], solta: ['Peça solta', 'at'] };
const TOTAIS = { atravessa: 'Uma dentro da outra', 'bate ao girar': 'Batem ao girar', 'sem eixo': 'Juntas sem eixo', solta: 'Soltas' };
const dorme = ms => new Promise(r => setTimeout(r, ms));
// robô como saiu do desenho, sem correção, numa cópia fora da tela
async function cru(id) {
  const R = criarRobo(id, true), c = []; await dorme(60);
  R.grupo.traverse(o => { if (o.userData.carga) c.push(o.userData.carga); }); await Promise.all(c);
  const d = exportar(R); R.grupo.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); return d;
}
let fila = null;   // continua mesmo se a pessoa for para outra tela

export async function abrir(el) {
  let vivo = true, prob = []; const A = E.A, R = () => A.ator.R, id = () => R().id, criado = () => !CATALOGO.some(c => c.id === id());
  const opcoes = CATALOGO.map(c => `<option value="${c.id}" ${c.id === id() ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
  el.innerHTML = `<div class="mesa" style="--esq:300px;--dir:360px"><aside class="pn"><header>Oficina mecânica</header><div class="co"><label class="campo"><span>Robô</span><select id="or">${opcoes}</select></label><div id="oe"></div></div><footer id="of" style="display:grid;gap:8px"></footer></aside>
    <section class="palco" id="pc">${barraVista()}</section><aside class="pn"><header>Resultado</header><div class="co" id="oq"></div></aside></div>`;
  montar($('#pc')); ligarBarra($('#pc'), () => {}, () => {}); vista('raiox', $('#pc'));
  $('#or').onchange = e => { limparDesenhos(); E.abrirCatalogo(e.target.value, 'ofi'); };

  function marca(i) {
    limparDesenhos(); const p = prob[i]; $$('[data-pb]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pb === i)); if (!p?.ponto) return;
    const v = R().grupo.localToWorld(new THREE.Vector3(...p.ponto)), r = Math.max(2, Math.min(6, p.entra_mm * 1.5 + 1.5));
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0.8, depthTest: false }));
    m.renderOrder = 99; m.position.copy(v); palco.grupo.add(m); centrar(v, 170);
  }
  const lista = l => l.map((p, i) => { const [n, k] = NOMES[p.tipo]; return `<button class="sem ${k}" data-pb="${i}">${ic(k === 'er' ? 'erro' : 'atencao')}<span>${n}<small>${p.pecas.map(x => esc(lado(x))).join(' × ') || esc(p.junta || '')}${p.entra_mm ? `, ${num(p.entra_mm, 1)} mm` : ''}</small></span></button>`; }).join('');
  const par = (a, b) => `<div class="par"><span>${a}</span><span>${b}</span></div>`;
  const conta = r => Object.entries(r.total).filter(([, v]) => v).map(([k, v]) => par(TOTAIS[k], v)).join('');
  const temPeca = (r, j) => j.pino || r.problemas.some(p => p.junta === j.nome);   // junta sem peça em volta (só movimento da tela) não entra na conta
  const juntas = r => r.juntas.some(j => temPeca(r, j)) ? `<div class="tt">Juntas</div>${r.juntas.filter(j => temPeca(r, j)).map(j => par(esc(lado(R().juntas[j.nome]?.rotulo || j.nome)), j.gira ? `gira, folga ${num(j.folga_diametral_mm, 2)} mm` : 'não gira')).join('')}` : '';
  const reais = r => r.medidas?.length ? `<div class="tt">Diferente da peça que se compra</div>${r.medidas.map(m => par(`${esc(lado(m.nome))}<small style="display:block">${esc(m.tipo)}</small>`, `${m.medida.map(x => num(x, 1)).join(' × ')}${m.real ? `, real ${m.real.map(x => num(x, 1)).join(' × ')}` : ''} mm`)).join('')}` : '';
  const feito = l => l?.length ? `<div class="tt">O que a oficina fez</div>${l.map(x => par(`${esc(x.o[0].toUpperCase() + x.o.slice(1))}<small style="display:block">${esc(lado(x.peca))}${x.outra ? ' por causa de ' + esc(lado(x.outra)) : ''}</small>`, esc(x.quanto || ''))).join('')}` : '';
  function mostra(r, relato = null, antes = null, avisos = null) {
    prob = r.problemas; const selo = `<p style="margin:0 0 10px"><span class="tag ${r.aprovado && !avisos?.length ? 'ac' : 'at'}">${!r.aprovado ? 'Precisa de correção' : avisos?.length ? 'Falta acertar medida' : 'Monta e gira'}</span></p>`;
    const ant = antes ? `<div class="tt" style="margin-top:0">Antes</div>${conta(antes) || '<p class="dica">Nada errado.</p>'}<div class="tt">Agora</div>` : '';
    $('#oq').innerHTML = `${selo}${ant}${conta(r) || '<p>Nada atravessa nada, tudo gira no eixo e nada está solto.</p>'}${prob.length ? `<p class="dica">Clique para ver onde é.</p>${lista(prob)}` : ''}${avisos?.length ? `<div class="tt">Medida do desenho que não fecha</div>${avisos.map(a => `<p>${esc(a)}</p>`).join('')}` : ''}${feito(relato)}${reais(r)}${juntas(r)}`;
    $$('[data-pb]').forEach(b => { b.onclick = () => marca(+b.dataset.pb); });
  }
  const recarrega = () => { limparDesenhos(); A.escolherRobo(id()); E.abrirCatalogo(id(), 'ofi'); };
  function situacao() {
    const c = R().correcao, ocup = !!fila;
    const como = criado() ? 'Robô seu: aqui dá para conferir. A correção sozinha funciona nos robôs do catálogo.' : !c?.depois ? 'Este robô ainda não passou pela oficina.' : c.depois.aprovado ? 'Este robô já passou pela oficina.' : 'A oficina já mexeu neste robô e ainda sobrou coisa.';
    $('#oe').innerHTML = ocup ? '' : `<p class="dica">${como} Por fora a casca não muda: a oficina mexe nos eixos, nas folgas, nos suportes e no lugar das placas e dos motores.</p>`;
    if (ocup) { $('#of').innerHTML = '<p role="status" id="os" style="margin:0"></p><button class="btn s larga" id="ox">Parar</button>'; $('#ox').onclick = async () => { fila.parar = true; await pedir('parar', { robo: fila.atual }); }; return; }
    $('#of').innerHTML = `<button class="btn larga" id="oc" ${criado() ? 'disabled' : ''}>${ic('chave')}Corrigir sozinho</button><button class="btn s larga" id="ov">Só conferir</button><button class="btn s larga" id="ot">Corrigir todos</button><button class="btn s larga" id="og">Fazer as imagens e o GIF</button>${c?.trocas ? '<button class="btn s larga" id="od">Voltar ao desenho sem correção</button>' : ''}`;
    $('#oc').onclick = () => roda([id()], 'corrigir'); $('#ov').onclick = () => roda([id()], 'conferir');
    $('#ot').onclick = async () => { if (await confirmar('Corrigir todos', `A oficina passa pelos ${CATALOGO.length} robôs, um de cada vez. Demora; dá para usar o resto do programa enquanto isso.`, 'Começar')) roda(CATALOGO.map(x => x.id), 'corrigir'); };
    $('#og').onclick = ficha;
    if ($('#od')) $('#od').onclick = async () => { await pedir('desfazer', { robo: id(), cru: true }); recarrega(); };
    if (c?.depois) mostra(c.depois, c.relato, c.antes, c.avisos); else $('#oq').innerHTML = '<p class="dica">O resultado aparece aqui.</p>';
  }
  // ficha: por fora, camadas, circuitos, GIF e lógica, guardados em SAIDA/fichas
  async function ficha() {
    const diz = t => { const s = $('#os'); if (s) s.textContent = t; }, F = await import('./ficha.js'), D = await import('./documento.js'), fotos = []; fila = { atual: id(), parar: false }; situacao();
    try {
      limparDesenhos(); vista('montado'); const im = await D.capturar(diz, () => fila.parar); if (!im) return;
      for (const [k, [n]] of Object.entries(F.FOLHAS)) if (im[k]) fotos.push([n, im[k]]); avisar('Imagens e GIF prontos, na pasta de saída, em fichas.', 'ok', 7000);
    } catch (x) { avisar(x.message, 'er', 7000); } finally {
      fila = null; if (vivo) { vista('raiox', $('#pc')); situacao(); if (fotos.length) { $('#oq').innerHTML = `${fotos.map(([n, u]) => `<div class="tt">${n}</div><img src="${u}" alt="${esc(n)}" style="width:100%;border-radius:8px">`).join('')}<button class="btn s larga" id="oa" style="margin-top:12px">Abrir a pasta</button>`; $('#oa').onclick = () => api('/api/abrir_pasta', { qual: 'saida' }).catch(e => avisar(e.message, 'er')); } }
    }
  }
  async function roda(ids, modo) {
    fila = { atual: ids[0], parar: false }; situacao(); const ruins = []; let bons = 0;
    for (const [k, i] of ids.entries()) {
      if (fila.parar) break; fila.atual = i; const nome = CATALOGO.find(c => c.id === i)?.nome || R().nome;
      const diz = t => { const s = $('#os'); if (s) s.textContent = `${ids.length > 1 ? `${k + 1} de ${ids.length}: ${nome}. ` : ''}${t}`; }; diz('Medindo as peças');
      try {
        const dados = modo === 'corrigir' ? await cru(i) : exportar(R()); await pedir(modo, { robo: i, dados }); let e;
        do { await dorme(700); e = await pedir('estado', { robo: i }); diz(`${e.passo || ''} (${e.segundos} s)`); } while (e.fase === 'rodando');
        if (e.fase === 'erro') throw Error(e.erro); if (e.fase === 'parado') break;
        const r = modo === 'corrigir' ? (await pedir('ler', { robo: i })).depois : await pedir('conferido', { robo: i });
        if (modo === 'conferir') { fila = null; if (vivo) { situacao(); mostra(r); } return; }
        if (r.aprovado) bons++; else ruins.push(nome);
      } catch (x) { ruins.push(nome); avisar(`${nome}: ${x.message}`, 'er', 7000); }
    }
    const parou = fila.parar; fila = null; const n = bons + ruins.length;
    if (parou && !n) avisar('Parado. Nada foi trocado neste robô.', 'at');
    else if (ids.length > 1) avisar(`${bons} robôs prontos${ruins.length ? `, ${ruins.length} ainda com problema: ${ruins.join(', ')}` : ''}.`, ruins.length ? 'at' : 'ok', 8000);
    else avisar(ruins.length ? 'Corrigi o que deu. Veja o que sobrou.' : 'Corrigido: nada atravessa e tudo gira.', ruins.length ? 'at' : 'ok', 7000);
    if (E.tela === 'ofi') { if (modo === 'corrigir') recarrega(); else situacao(); }
  }
  await A.esperarModelos?.(); if (vivo) situacao(); E.rodape('conferência mecânica');
  return () => { vivo = false; limparDesenhos(); vista('montado'); };
}
