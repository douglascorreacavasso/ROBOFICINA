// motores.js: tela Desenho e mecânica. Usa os motores do MOTRIZ: PRANCHETA (desenho técnico), AFERIDOR (réplica contra a foto), ENGRENAR, CAME e BIELA.
import * as THREE from 'three';
import { $, $$, ic, esc, num, lim, avisar, lado, api, salvar, arquivoSeguro, escolherArquivos, reduzirFoto, des, ligarDes } from './base.js';
import { E } from './nucleo.js';
import { ponte } from './ponte.js';
import { montar, cenaPropria } from './palco.js';
import { stlBinario } from './engenharia.js';

const S = { aba: 'desenho', peca: 'tudo', vistas: ['frente', 'cima', 'esquerda'], corte: false, em: 50, foto: null, vista: 'frente', tol: 26, mec: 'par', caminho: [[20, 30], [40, 46], [64, 42], [70, 26], [46, 18]], fechado: true,
  par: { m: 1, z1: 14, z2: 42, e: 5, f1: 2, f2: 3, j: 0.15, t: 0 }, plan: { m: 1, z1: 12, zp: 18, n: 3, e: 6, f1: 3, j: 0.15 }, came: { c: 8, s: 120, p: 60, d: 120, b: 0, r: 3, e: 6, f: 3, rpm: 60, lei: 'cicloidal' } };
const ABAS = [['desenho', 'Desenho técnico'], ['foto', 'Conferir com a foto'], ['mec', 'Mecanismos']], MECS = [['par', 'Par de engrenagens'], ['plan', 'Planetária'], ['came', 'Came'], ['biela', 'Quatro barras']];
const VISTAS = [['frente', 'Frente'], ['esquerda', 'Esquerda'], ['direita', 'Direita'], ['cima', 'Cima'], ['baixo', 'Baixo'], ['costas', 'Costas']], LEIS = [['cicloidal', 'Cicloidal (suave)'], ['polinomio345', 'Polinômio 3-4-5'], ['harmonico', 'Harmônico']];
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const de64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const calcular = async (nome, entrada, parametros = {}) => { const r = await api('/api/motor', { nome, entrada, parametros }); if (r?.erro) throw Error(String(r.erro).replace(/^\w+Error: /, '')); return r; };

// malha das peças no sistema do robô (y para cima, z para a frente), com os vértices muito próximos juntados
export function malhaLeve(pecas, raiz, cel, pelo = 0) {
  const v = new THREE.Vector3(), inv = (raiz.updateWorldMatrix(true, true), raiz.matrixWorld.clone().invert()), m = new THREE.Matrix4(), mapa = new Map(), pos = [], idx = [];
  for (const p of pecas) p.traverse(o => {
    if (!o.isMesh || o.userData.pelo || !o.geometry?.attributes.position) return; for (let q = o; q && q !== raiz; q = q.parent) if (!q.visible) return;
    m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position, x = o.geometry.index, r = new Int32Array(a.count), nm = o.geometry.attributes.normal, L = nm && o.material.uniforms?.L ? o.material.uniforms.L.value * pelo : 0;   // pelo: na foto o contorno é o da ponta dos fios
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (L) { v.x += nm.getX(i) * L; v.y += nm.getY(i) * L; v.z += nm.getZ(i) * L; } v.applyMatrix4(m); const k = `${Math.round(v.x / cel)},${Math.round(v.y / cel)},${Math.round(v.z / cel)}`; let j = mapa.get(k); if (j === undefined) { mapa.set(k, j = pos.length / 3); pos.push(v.x, v.y, v.z); } r[i] = j; }
    for (let i = 0, n = x ? x.count : a.count; i + 2 < n; i += 3) { const [f, g, h] = [0, 1, 2].map(k => r[x ? x.getX(i + k) : i + k]); if (f !== g && g !== h && f !== h) idx.push(f, g, h); }
  });
  return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
}
// separa o objeto do fundo: o que tem a cor das bordas e encosta nelas é fundo. Foto com transparência usa a própria transparência.
export function silhueta(d, W, H, tol) {
  const n = W * H, fora = new Uint8Array(n), fila = new Int32Array(n); let a = 0, b = 0, vaz = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) vaz++;
  if (vaz > n * 0.02) { for (let i = 0; i < n; i++) fora[i] = d[i * 4 + 3] < 128 ? 1 : 0; } else {
    const lim2 = tol * tol * 3, perto = (i, j) => { const x = i * 4, y = j * 4, r = d[x] - d[y], g = d[x + 1] - d[y + 1], z = d[x + 2] - d[y + 2]; return r * r + g * g + z * z; };
    const sem = i => { if (!fora[i]) { fora[i] = 1; fila[b++] = i; ori[i] = i; } }, ori = new Int32Array(n); for (let x = 0; x < W; x++) { sem(x); sem((H - 1) * W + x); } for (let y = 0; y < H; y++) { sem(y * W); sem(y * W + W - 1); }
    while (a < b) { const i = fila[a++], x = i % W, y = (i / W) | 0; for (const j of [x && i - 1, x < W - 1 && i + 1, y && i - W, y < H - 1 && i + W]) if (j !== false && j !== 0 && !fora[j] && perto(i, j) < lim2 / 5 && perto(ori[i], j) < lim2 * 4) { fora[j] = 1; ori[j] = ori[i]; fila[b++] = j; } }
  }
  // fica só a maior mancha: poeira e sombra solta saem
  const rot = new Int32Array(n); let maior = 0, qual = 0, r = 0; for (let s = 0; s < n; s++) { if (fora[s] || rot[s]) continue; r++; a = b = 0; fila[b++] = s; rot[s] = r; while (a < b) { const i = fila[a++], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !fora[j] && !rot[j]) { rot[j] = r; fila[b++] = j; } } if (b > maior) { maior = b; qual = r; } }
  const m = new Uint8Array(n); if (qual) for (let i = 0; i < n; i++) m[i] = rot[i] === qual ? 255 : 0; return { m, parte: maior / n };
}

export async function abrir(el, op = {}) {
  if (op.aba) S.aba = op.aba; if (op.mec) S.mec = op.mec;
  const lab = cenaPropria({ raio: 400, passo: 10 }), R = E.A.ator?.R, roda = new THREE.Group(); roda.rotation.x = -Math.PI / 2; lab.cena.add(roda); let vivo = true, vez = 0, ult = null, gira = null, ocupado = false, ampl = 1, tm = 0;
  el.innerHTML = `<div class="mesa" style="--esq:330px;--dir:320px"><aside class="pn"><header>Desenho e mecânica</header><details open id="orientacao_engenharia" style="padding:8px 12px;border-bottom:1px solid var(--borda)"><summary class="dica" style="cursor:pointer">Orientações de engenharia (grafo próprio)</summary><div class="fila" style="margin-top:6px"><label class="campo" style="flex:1"><span>Regra consultiva</span><select id="ode_regra" aria-label="Regra consultiva de engenharia" disabled></select></label><button class="btn s" id="ode_consultar" disabled>Consultar</button></div><div id="ode_evidencia" role="status" class="dica" style="white-space:pre-wrap;max-height:160px;overflow:auto">Consultando somente o conhecimento de projeto…</div></details><div style="padding:10px 12px 0"><div class="fila" id="ma" style="gap:6px"></div></div><div class="co" id="mp"></div><footer id="mf"></footer></aside>
    <section class="palco" id="pc"><div id="fo" style="position:absolute;inset:0;z-index:6;overflow:auto;background:var(--f1);display:grid;grid-template:100% / 100%;place-items:center;padding:14px"></div><div class="flut" id="mz" style="right:12px;top:10px;z-index:7">${[['menos', 'Afastar', 0.8], ['mais', 'Aproximar', 1.25]].map(([i, t, k]) => `<button data-z="${k}" title="${t}" aria-label="${t}">${ic(i)}</button>`).join('')}</div></section>
    <aside class="pn"><header>Resultado</header><div class="co" id="mr"></div><footer class="fila nq" id="mb"></footer></aside></div>`;
  montar($('#pc'), { eixos: false }); lab.ligar();
  // Consulta ao grafo próprio. Não altera S, a peça, a cena, o catálogo nem feedback.
  const odSel = $('#ode_regra'), odBtn = $('#ode_consultar'), odTxt = $('#ode_evidencia');
  const odMostra = r => {
    if (!vivo) return;
    if (r?.estado !== 'consultado' || r?.schema !== 'roboficina.design-conhecimento/1' || r.aplicacao_automatica !== false || r.grafo_alterado !== false) {
      odTxt.textContent = 'Orientações indisponíveis ou aguardando checkpoint. Nenhuma alteração aplicada.'; return;
    }
    const f = r.regras?.[0];
    if (!f) { odTxt.textContent = 'Sem evidência para esta regra. Nenhuma alteração aplicada.'; return; }
    const fontes = (f.referencias || []).map(x => [x.fonte, x.hash ? 'SHA ' + String(x.hash).slice(0,12) : ''].filter(Boolean).join(' · '));
    const alertas = (f.alertas || []).map(a => String(a.estado || 'revisar') + (a.linha ? ' · linha ' + a.linha : ''));
    odTxt.textContent = [f.descricao, ...(f.condicoes || []), 'Nível: documental; não é aprovação física.',
      'Referências: ' + (f.referencias_total || 0), ...fontes, ...alertas.map(a => 'Atenção: ' + a), 'Somente orientação. Nenhuma alteração aplicada.'].filter(Boolean).join('\n');
  };
  let odToken = 0;
  async function odConsulta(id) {
    const token = ++odToken; odBtn.disabled = true;
    try {
      const r = await api('/api/oficina/grafo_estudos', {entrada:{operacao:'design_conhecimento',revisao:'ativo',id,limite:8}});
      if (vivo && token === odToken) odMostra(r);
    } catch (_) { if (vivo && token === odToken) odTxt.textContent = 'Consulta indisponível. Nenhuma alteração aplicada.'; }
    finally { if (vivo && token === odToken) odBtn.disabled = false; }
  }
  async function odCatalogo() {
    const token = ++odToken;
    try {
      const r = await api('/api/oficina/grafo_estudos', {entrada:{operacao:'design_conhecimento',revisao:'ativo',limite:1}});
      if (!vivo || token !== odToken) return;
      if (r?.schema !== 'roboficina.design-conhecimento/1' || r.estado !== 'consultado' || r.aplicacao_automatica !== false || r.grafo_alterado !== false) { odMostra(r); return; }
      odSel.replaceChildren(...(r.regras || []).map(f => { const o = document.createElement('option'); o.value = f.id; o.textContent = String(f.id).replaceAll('_',' '); return o; }));
      if (!odSel.options.length) { odTxt.textContent = 'Sem regras disponíveis.'; return; }
      if ([...odSel.options].some(o => o.value === 'design_envelope')) odSel.value = 'design_envelope';
      odSel.disabled = false; odBtn.disabled = false;
      await odConsulta(odSel.value);
    } catch (_) { if (vivo && token === odToken) odTxt.textContent = 'Consulta indisponível. Nenhuma alteração aplicada.'; }
  }
  odBtn.onclick = () => odConsulta(odSel.value);
  odSel.onchange = () => odConsulta(odSel.value);
  odCatalogo();
  const folha = (h, zoom = true) => { $('#fo').style.display = h ? 'grid' : 'none'; $('#fo').innerHTML = h || ''; $('#mz').hidden = !h || !zoom; ampl = 1; }, nada = t => { ult = null; gira = null; roda.clear(); folha(`<p class="dica" style="max-width:360px;text-align:center">${t}</p>`, false); $('#mr').innerHTML = '<p class="dica">O resultado aparece aqui.</p>'; $('#mb').innerHTML = ''; };
  $$('[data-z]').forEach(b => b.onclick = () => { ampl = lim(ampl * b.dataset.z, 1, 8); const x = $('#fo').firstElementChild; if (x) $("#fo").style.placeItems = ampl > 1 ? "start" : "center", x.style.width = x.style.height = ampl * 100 + '%'; });
  const linhas = l => l.filter(Boolean).map(([a, b]) => `<div class="par"><span>${a}</span><span>${b}</span></div>`).join(''), avisos = l => (l || []).map(t => `<div class="sem at" style="cursor:default">${ic('atencao')}<span>${esc(t)}</span></div>`).join(''), selo = (ok, s, n) => `<p style="margin:0 0 10px"><span class="tag ${ok ? 'ac' : 'at'}">${ok ? s : n}</span></p>`;
  async function rodar(espera, fn) { if (ocupado) return; const n = ++vez; ocupado = true; const b = $('#go'); if (b) b.disabled = true; folha(`<p role="status">${esc(espera)}</p>`, false); try { await new Promise(r => setTimeout(r, 40)); await fn(() => vivo && n === vez); } catch (e) { if (vivo && n === vez) { nada('Não deu certo: ' + esc(e.message)); } } finally { ocupado = false; if (vivo && $('#go')) $('#go').disabled = false; } }
  const baixar = l => { $('#mb').innerHTML = l.map(([t], i) => `<button class="btn ${i ? 's' : 'larga'}" data-bx="${i}">${ic('baixar')}${t}</button>`).join(''); $$('[data-bx]').forEach(b => b.onclick = async () => { for (const [n, c] of l[b.dataset.bx][1]()) await salvar('desenhos/' + n, c); }); };

  // ---- desenho técnico
  const pecas = R ? R.pecas.filter(o => o.userData.peca.categoria !== 'cabo') : [];
  function pDesenho() {
    $('#mp').innerHTML = R ? `<label class="campo"><span>O que desenhar</span><select id="mo"><option value="tudo">${esc(R.nome)} inteiro, por fora</option>${pecas.map((o, i) => `<option value="${i}" ${S.peca === String(i) ? 'selected' : ''}>${esc(lado(o.userData.peca.nome))}</option>`).join('')}</select></label><div class="tt">Vistas</div>${VISTAS.map(([k, n]) => `<label class="ck"><input type="checkbox" data-v="${k}" ${S.vistas.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}
      <div class="tt">Corte</div><label class="ck"><input type="checkbox" id="mc" ${S.corte ? 'checked' : ''}> Cortar de lado, com hachura</label>${des('em', 'Posição (%)', S.em, 1, 99, 1, '%')}<p class="dica">Medidas em milímetros, no 1º diedro (norma brasileira). Linha cheia aparece, tracejada fica escondida. Uma peça detalhada pode levar um minuto.</p>` : '<p class="dica">Abra um robô no Hub para desenhar as peças dele.</p>';
    $('#mf').innerHTML = `<button class="btn larga" id="go" ${R ? '' : 'disabled'}>${ic('lapis')}Desenhar</button>`; if (!R) return; if (S.peca !== 'tudo' && !pecas[S.peca]) S.peca = 'tudo';
    $('#mo').onchange = e => { S.peca = e.target.value; }; $$('[data-v]').forEach(i => i.onchange = () => { S.vistas = VISTAS.map(v => v[0]).filter(k => $(`[data-v="${k}"]`).checked); }); $('#mc').onchange = e => { S.corte = e.target.checked; }; ligarDes($('#mp'), (k, v) => { S.em = v; });
    $('#go').onclick = () => { if (!S.vistas.length) return avisar('Marque pelo menos uma vista.', 'at'); rodar('Desenhando as vistas…', async ok => {
      await E.A.esperarModelos?.(); const tudo = S.peca === 'tudo', l = tudo ? pecas.filter(o => ['casca', 'tela'].includes(o.userData.peca.categoria)) : [pecas[S.peca]], t = new THREE.Box3(); for (const o of l) t.expandByObject(o); const dg = t.getSize(new THREE.Vector3()).length(); let M = null; for (let k = tudo ? 260 : 900; k > 60; k *= 0.7) { M = malhaLeve(l, R.grupo, dg / k); if (M.idx.length / 3 < 40000) break; }
      if (!M.idx.length) throw Error('esta peça não tem forma para desenhar'); let x0 = 1e9, x1 = -1e9; for (let i = 0; i < M.pos.length; i += 3) { x0 = Math.min(x0, M.pos[i]); x1 = Math.max(x1, M.pos[i]); }
      const r = await calcular('prancheta', { malha: { stl: b64(stlBinario(M)) }, vistas: S.vistas, ...(S.corte ? { corte_em: x0 + (x1 - x0) * S.em / 100 } : {}) }, { angulo_aresta: tudo ? 38 : 25 }); if (!ok()) return; ult = r;
      const nome = tudo ? R.nome : lado(pecas[S.peca].userData.peca.nome), arq = `${R.id}/${arquivoSeguro(nome)}`; folha(`<div style="width:100%;height:100%">${r.svg.replace('<svg ', '<svg style="width:100%;height:100%;background:#fff;border-radius:8px" ')}</div>`);
      const f = r.furos_e_circulos || []; $('#mr').innerHTML = `<b>${esc(nome)}</b><div class="tt">Tamanho</div>${linhas([['Largura', num(r.medidas_mm[0], 2) + ' mm'], ['Altura', num(r.medidas_mm[1], 2) + ' mm'], ['Profundidade', num(r.medidas_mm[2], 2) + ' mm'], r.corte && ['Área cortada', num(r.corte.area_mm2) + ' mm²']])}<div class="tt">Furos e círculos (${f.length})</div>${linhas(f.slice(0, 30).map(q => ['Ø ' + num(q.diametro, 2) + ' mm', 'em ' + q.centro.map(v => num(v, 1)).join('; ')])) || '<p class="dica">Nenhum furo redondo reconhecido.</p>'}`;
      baixar([['DXF', () => [[arq + '.dxf', r.dxf]]], ['SVG', () => [[arq + '.svg', r.svg]]]]);
    }); };
  }

  // ---- réplica contra a foto
  function mascara() { const f = S.foto, c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(f.im, 0, 0); const d = x.getImageData(0, 0, f.w, f.h), s = silhueta(d.data, f.w, f.h, S.tol); f.m = s.m; f.parte = s.parte; for (let i = 0; i < s.m.length; i++) if (!s.m[i]) { d.data[i * 4] = 225; d.data[i * 4 + 1] = 60; d.data[i * 4 + 2] = 150; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL('image/png'); }
  const mostraFoto = () => { folha(`<div style="width:100%;height:100%"><img src="${mascara()}" alt="Foto com o fundo pintado de rosa" style="width:100%;height:100%;object-fit:contain"></div>`); $('#mr').innerHTML = `<p>O rosa é o que o programa entende como fundo. Ajuste a sensibilidade até só o robô ficar de fora do rosa.</p>${S.foto.parte < 0.02 || S.foto.parte > 0.95 ? avisos(['O robô ainda não está separado do fundo.']) : ''}`; $('#mb').innerHTML = ''; };
  function pFoto() {
    $('#mp').innerHTML = R ? `<p>Compara ${esc(R.nome)} com uma foto e mostra onde o modelo sobra ou falta.</p><button class="btn s larga" id="mfo">${ic('camera')}${S.foto ? 'Trocar a foto' : 'Escolher a foto'}</button><label class="campo" style="margin-top:12px"><span>De que lado a foto foi tirada</span><select id="mv">${VISTAS.map(([k, n]) => `<option value="${k}" ${S.vista === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${des('tol', 'Sensibilidade do fundo', S.tol, 4, 90, 1, '')}<p class="dica">Use foto reta, de fundo liso e tirada de longe. Foto de perto ou inclinada engorda o que está na frente e aponta erro que não existe. A conta fica no seu PC.</p>` : '<p class="dica">Abra um robô no Hub para conferir.</p>';
    $('#mf').innerHTML = `<button class="btn larga" id="go" ${R && S.foto ? '' : 'disabled'}>${ic('alvo')}Conferir</button>`; if (!R) return;
    $('#mfo').onclick = async () => { const [f] = await escolherArquivos('image/*'); if (!f) return; try { const url = f.type === 'image/png' || f.type === 'image/webp' ? URL.createObjectURL(f) : (await reduzirFoto(f, 700)).url, o = new Image(); o.src = url; await o.decode(); const k = Math.min(1, 520 / Math.max(o.naturalWidth, o.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(o.naturalWidth * k); c.height = Math.round(o.naturalHeight * k); c.getContext('2d').drawImage(o, 0, 0, c.width, c.height); if (url.startsWith('blob:')) URL.revokeObjectURL(url); if (!vivo) return; S.foto = { im: c, w: c.width, h: c.height }; pFoto(); mostraFoto(); } catch { avisar('Não consegui abrir essa imagem.', 'er'); } };
    $('#mv').onchange = e => { S.vista = e.target.value; }; ligarDes($('#mp'), (k, v) => { S.tol = v; clearTimeout(tm); if (S.foto && !ocupado) tm = setTimeout(() => vivo && S.aba === 'foto' && mostraFoto(), 150); });
    $('#go').onclick = () => { mascara(); if (S.foto.parte < 0.02 || S.foto.parte > 0.95) return avisar('Separe o robô do fundo primeiro, com a sensibilidade.', 'at'); rodar('Comparando o modelo com a foto…', async ok => {
      await E.A.esperarModelos?.(); const l = pecas.filter(o => o.userData.peca.categoria === 'casca' || o.userData.peca.categoria === 'tela').slice(0, 380), dg = Math.hypot(R.medidas.l || 100, R.medidas.a || 100, R.medidas.p || 100), P = l.map(o => ({ nome: lado(o.userData.peca.nome), M: malhaLeve([o], R.grupo, dg / 240, 0.8) })).filter(q => q.M.idx.length), f = S.foto, c = document.createElement('canvas'); if (!P.length) throw Error('o robô não tem peças visíveis para comparar'); c.width = f.w; c.height = f.h; const x = c.getContext('2d'), d = x.createImageData(f.w, f.h); for (let i = 0; i < f.m.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = f.m[i]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0);
      const r = await calcular('aferidor', { silhueta: c.toDataURL('image/png').split(',')[1], vista: S.vista, com_imagem: true, pecas: P.map(q => ({ nome: q.nome, malha: { stl: b64(stlBinario(q.M)) } })) }); if (!ok()) return; ult = r;
      folha(`<div style="width:100%;height:100%"><img src="data:image/png;base64,${r.comparacao_png}" alt="Comparação: cinza coincide, vermelho sobra, azul falta" style="width:100%;height:100%;object-fit:contain;background:#fff;border-radius:8px"></div>`);
      const sai = r.pecas.filter(q => q.fora_da_foto_pct > 6 && q.aparece_px > 30).sort((a, b) => b.fora_da_foto_pct - a.fora_da_foto_pct).slice(0, 8);
      $('#mr').innerHTML = `${selo(r.aprovado, 'Bate com a foto', 'Tem diferença')}${linhas([['Coincidência', num(r.coincidencia_pct) + ' %'], ['Erro médio do contorno', num(r.desvio_medio_mm, 2) + ' mm'], ['Maior erro', num(r.desvio_maximo_mm, 1) + ' mm']])}<p class="dica">Cinza: coincide. <b style="color:#e63c32">Vermelho</b>: o modelo sobra. <b style="color:#4a8cf0">Azul</b>: falta no modelo.</p><div class="tt">Onde corrigir</div>${linhas(r.erros.slice(0, 8).map(q => [esc(q.onde[0].toUpperCase() + q.onde.slice(1)), `${q.problema === 'o modelo passa da foto' ? 'sobra' : 'falta'} ${num(q.desvio_mm)} mm`])) || '<p class="dica">Nenhum trecho fora do limite.</p>'}${sai.length ? `<div class="tt">Peças que passam da foto</div>${linhas(sai.map(q => [esc(q.nome), num(q.fora_da_foto_pct) + ' %']))}` : ''}`;
      baixar([['Imagem', () => [[`${R.id}/conferencia_${S.vista}.png`, 'data:image/png;base64,' + r.comparacao_png]]]]);
    }); };
    if (S.foto) mostraFoto();
  }

  // ---- mecanismos
  const malha = (stl, cor) => { const u = de64(stl), d = new DataView(u.buffer), n = d.getUint32(80, true), p = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) p[i * 9 + k] = d.getFloat32(96 + i * 50 + k * 4, true); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55, flatShading: true })); };
  const cena = () => { roda.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(roda), m = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2, d = r / Math.sin(16 * Math.PI / 180) * 0.95; lab.controles.minDistance = Math.min(30, d * 0.3); lab.controles.target.copy(m); lab.camera.position.copy(m).add(new THREE.Vector3(0.25, 0.95, 0.6).normalize().multiplyScalar(d)); lab.controles.update(); lab.piso.position.y = b.min.y - 0.05; folha(''); };
  const limpa = () => { gira = null; for (const o of roda.children) { o.geometry?.dispose(); } roda.clear(); };
  const FORM = { par: [['m', 'Módulo (tamanho do dente)', 0.5, 4, 0.1], ['z1', 'Dentes do motor', 8, 60, 1], ['z2', 'Dentes da movida', 8, 150, 1], ['e', 'Largura (mm)', 2, 30, 0.5], ['f1', 'Furo do motor (mm)', 0, 12, 0.1], ['f2', 'Furo da movida (mm)', 0, 20, 0.1], ['j', 'Folga entre dentes (mm)', 0, 0.6, 0.01], ['t', 'Torque do motor (N·mm)', 0, 2000, 5]], plan: [['m', 'Módulo (tamanho do dente)', 0.5, 4, 0.1], ['z1', 'Dentes do sol', 8, 60, 1], ['zp', 'Dentes do planeta', 8, 60, 1], ['n', 'Planetas', 2, 8, 1], ['e', 'Largura (mm)', 2, 30, 0.5], ['f1', 'Furo do sol (mm)', 0, 12, 0.1], ['j', 'Folga entre dentes (mm)', 0, 0.6, 0.01]],
    came: [['c', 'Curso (mm)', 1, 40, 0.5], ['s', 'Subida (graus)', 30, 180, 5], ['p', 'Parada em cima (graus)', 0, 120, 5], ['d', 'Descida (graus)', 30, 180, 5], ['b', 'Raio base (0 = automático)', 0, 60, 0.5], ['r', 'Raio do rolete (mm)', 1, 15, 0.5], ['e', 'Largura (mm)', 2, 30, 0.5], ['f', 'Furo (mm)', 0, 15, 0.1], ['rpm', 'Voltas por minuto', 1, 600, 1]] };
  function pMec() {
    const v = S[S.mec]; $('#mp').innerHTML = `<label class="campo"><span>Tipo</span><select id="mt">${MECS.map(([k, n]) => `<option value="${k}" ${S.mec === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${S.mec === 'biela' ? `<p>Clique na folha para marcar por onde a ponta do mecanismo deve passar. O programa acha as quatro barras.</p><label class="ck"><input type="checkbox" id="mfe" ${S.fechado ? 'checked' : ''}> O caminho fecha a volta</label><div class="fila" style="margin-top:8px"><button class="btn s mini" id="mde">${ic('voltar')}Tirar o último</button><button class="btn s mini" id="mli">Limpar</button></div><p class="dica">A folha tem 100 × 70 mm. De 5 a 12 pontos costuma bastar.</p>`
      : FORM[S.mec].map(([k, n, a, b, p]) => des(k, n, v[k], a, b, p, '')).join('') + (S.mec === 'came' ? `<label class="campo"><span>Jeito de subir</span><select id="mle">${LEIS.map(([k, n]) => `<option value="${k}" ${v.lei === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : '')}`;
    $('#mf').innerHTML = `<button class="btn larga" id="go">${ic('girar')}Calcular</button>`; $('#mt').onchange = e => { S.mec = e.target.value; limpa(); pMec(); };
    if (S.mec === 'biela') { $('#mfe').onchange = e => { S.fechado = e.target.checked; papel(); }; $('#mde').onclick = () => { S.caminho.pop(); papel(); }; $('#mli').onclick = () => { S.caminho = []; papel(); }; $('#go').onclick = quatro; papel(); return; }
    ligarDes($('#mp'), (k, x) => { v[k] = x; }); if ($('#mle')) $('#mle').onchange = e => { v.lei = e.target.value; };
    $('#go').onclick = { par: engrenagens, plan: engrenagens, came: came }[S.mec]; nada('Ajuste as medidas e toque em Calcular.');
  }
  const engrenagens = () => rodar('Gerando os dentes e testando se eles se atravessam…', async ok => {
    const P = S.mec === 'plan', v = S[S.mec], r = await calcular('engrenar', P ? { modulo: v.m, dentes_motor: v.z1, dentes_planeta: v.zp, planetas: v.n, largura_mm: v.e, furo_motor_mm: v.f1 } : { modulo: v.m, dentes_motor: v.z1, dentes_movida: v.z2, largura_mm: v.e, furo_motor_mm: v.f1, furo_movida_mm: v.f2, torque_motor_nmm: v.t }, { folga_mm: v.j }); if (!ok()) return; ult = r; limpa(); const d = r.distancia_centros_mm, G = r.pecas.map((q, i) => malha(q.stl_base64, [0xf0a63c, 0x4aa3df, 0x8794a0][i])), T = Math.PI * 2;
    if (P) { const zr = r.dentes_anel, pl = Array.from({ length: v.n }, (_, i) => i ? G[1].clone() : G[1]); roda.add(G[0], G[2], ...pl); gira = f => { const a = f / (1 + zr / v.z1); G[0].rotation.z = f + (v.zp % 2 ? 0 : Math.PI / v.z1); pl.forEach((o, i) => { const k = a + T * i / v.n; o.position.set(d * Math.cos(k), d * Math.sin(k), 0); o.rotation.z = -k * (zr - v.zp) / v.zp; }); }; }
    else { roda.add(...G); G[1].position.x = d; gira = f => { G[0].rotation.z = f; G[1].rotation.z = Math.PI - Math.PI / v.z2 - f * v.z1 / v.z2; }; }
    gira(0); cena(); const bom = P ? r.aprovada : r.aprovada;
    $('#mr').innerHTML = `${selo(bom, 'Encaixa e gira', 'Precisa de ajuste')}${linhas([['Redução', num(r.reducao, 3) + ' : 1'], ['Distância entre centros', num(d, 3) + ' mm'], P ? ['Dentes do anel', r.dentes_anel] : ['Contato entre dentes', num(r.contato, 2)], P ? ['Diâmetro total', num(r.diametro_total_mm, 2) + ' mm'] : ['Choque entre dentes', num(r.choque_mm, 3) + ' mm'], P ? null : ['Diâmetro do motor', num(r.diametros_motor_mm.externo, 2) + ' mm'], P ? null : ['Diâmetro da movida', num(r.diametros_movida_mm.externo, 2) + ' mm'], !P && v.t ? ['Torque na saída', num(r.torque_saida_nmm, 0) + ' N·mm'] : null, !P && v.t ? ['Dente em PLA', r.aguenta_pla ? 'aguenta' : 'pode quebrar'] : null])}${avisos(r.avisos)}<p class="dica">Imprima um par pequeno antes para achar a folga certa da sua impressora.</p>`;
    const n = q => `engrenagens/${arquivoSeguro(q.nome)}_m${v.m}_z${v.z1}x${P ? v.zp : v.z2}`; baixar([['STL', () => r.pecas.map(q => [n(q) + '.stl', de64(q.stl_base64)])], ['DXF', () => r.pecas.filter(q => q.dxf).map(q => [n(q) + '.dxf', q.dxf])]]);
  });
  const came = () => { const v = S.came, resto = 360 - v.s - v.p - v.d; if (resto < 0) return avisar('Subida, parada e descida passam de 360 graus.', 'at'); rodar('Calculando o perfil…', async ok => {
    const r = await calcular('came', { trechos: [{ graus: v.s, ate_mm: v.c }, ...(v.p ? [{ graus: v.p, ate_mm: v.c }] : []), { graus: v.d, ate_mm: 0 }, ...(resto ? [{ graus: resto, ate_mm: 0 }] : [])], raio_base_mm: v.b, raio_rolete_mm: v.r, largura_mm: v.e, furo_mm: v.f, rpm: v.rpm, lei: v.lei }); if (!ok()) return; ult = r; limpa();
    const M = malha(r.stl_base64, 0xf0a63c), ro = new THREE.Mesh(new THREE.CylinderGeometry(v.r, v.r, v.e, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4aa3df, roughness: 0.5 })), h = new THREE.Mesh(new THREE.BoxGeometry(v.r * 0.8, v.c + r.raio_base_mm, v.e * 0.5), new THREE.MeshStandardMaterial({ color: 0x8794a0 })), s = r.subida, alt = g => { let i = s.findIndex(q => q[0] > g); if (i < 0) i = s.length; const a = s[i - 1] || s[0], b = s[i] || [360, s[0][1]]; return a[1] + (b[1] - a[1]) * (g - a[0]) / (b[0] - a[0] || 1); };
    roda.add(M, ro, h); gira = f => { const g = (f * 180 / Math.PI) % 360; M.rotation.z = Math.PI / 2 - f; const y = r.raio_base_mm + v.r + alt(g); ro.position.set(0, y, v.e / 2); h.position.set(0, y + (v.c + r.raio_base_mm) / 2, v.e / 2); }; gira(0); cena();
    const mx = Math.max(...s.map(q => q[1]), 1e-6); $('#mr').innerHTML = `${selo(r.aprovado, 'Funciona', 'Precisa de ajuste')}${linhas([['Raio base', num(r.raio_base_mm, 2) + ' mm'], ['Curso', num(r.curso_mm, 2) + ' mm'], ['Maior ângulo de pressão', num(r.pressao_maxima_graus) + '°'], ['Velocidade máxima', num(r.velocidade_maxima_mm_s) + ' mm/s'], ['Aceleração máxima', num(r.aceleracao_maxima_mm_s2, 0) + ' mm/s²']])}<div class="tt">Subida em uma volta</div><svg viewBox="-2 -4 364 88" style="width:100%" role="img" aria-label="Gráfico da subida"><path d="M0 80H360M0 80V0" stroke="var(--li2)" fill="none"/><path d="M${s.map(q => `${q[0]} ${(80 - q[1] / mx * 76).toFixed(1)}`).join('L')}L360 80" stroke="var(--ac2)" stroke-width="2.5" fill="none"/></svg>${avisos(r.avisos)}`;
    baixar([['STL', () => [[`cames/came_curso${v.c}.stl`, de64(r.stl_base64)]]], ['DXF', () => [[`cames/came_curso${v.c}.dxf`, r.dxf]]]]);
  }); };
  // quatro barras: folha para marcar o caminho e depois ver andar
  const base = (dentro, vb = '0 -70 100 70') => `<svg id="pp" viewBox="${vb}" style="width:100%;height:100%;background:#fff;border-radius:8px;touch-action:none">${dentro}</svg>`;
  function papel() { limpa(); ult = null; const c = S.caminho; folha(`<div style="width:100%;height:100%">${base(`<path d="${Array.from({ length: 11 }, (_, i) => `M${i * 10} -70V0`).join('')}${Array.from({ length: 8 }, (_, i) => `M0 ${-i * 10}H100`).join('')}" stroke="#dfe5ea" stroke-width=".25"/>${c.length ? `<path d="M${c.map(p => `${p[0]} ${-p[1]}`).join('L')}${S.fechado && c.length > 2 ? 'Z' : ''}" fill="none" stroke="#c62828" stroke-width=".7"/>${c.map((p, i) => `<circle cx="${p[0]}" cy="${-p[1]}" r="1.4" fill="#c62828"/><text x="${p[0] + 2}" y="${-p[1] - 1.6}" font-size="3" fill="#444">${i + 1}</text>`).join('')}` : ''}`)}</div>`, false); $('#mr').innerHTML = `<p class="dica">${c.length} ${c.length === 1 ? 'ponto marcado' : 'pontos marcados'}.</p>`; $('#mb').innerHTML = ''; $('#go').disabled = c.length < 4 || ocupado;
    $('#pp').onclick = e => { if (ocupado) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform($('#pp').getScreenCTM().inverse()); if (q.x < 0 || q.x > 100 || q.y > 0 || q.y < -70 || c.length >= 40) return; c.push([+q.x.toFixed(1), +(-q.y).toFixed(1)]); papel(); }; }
  const quatro = () => rodar('Procurando o mecanismo que faz esse caminho…', async ok => {
    const r = await calcular('biela', { caminho: S.caminho, fechado: S.fechado }); if (!ok()) return; ult = r; const [A, D] = r.pinos_fixos, a = r.manivela_mm, b = r.biela_mm, c = r.balancim_mm, [u, w] = r.ponto_na_biela, per = r.percurso;
    const em = t => { const B = [A[0] + a * Math.cos(t), A[1] + a * Math.sin(t)], x = D[0] - B[0], y = D[1] - B[1], d = Math.hypot(x, y), k = (b * b - c * c + d * d) / (2 * d), h = Math.sqrt(Math.max(0, b * b - k * k)), C = [B[0] + x / d * k - y / d * h, B[1] + y / d * k + x / d * h], q = [(C[0] - B[0]) / b, (C[1] - B[1]) / b]; return { B, C, P: [B[0] + q[0] * u - q[1] * w, B[1] + q[1] * u + q[0] * w] }; };
    const pts = [A, D, ...per, ...S.caminho]; for (let i = 0; i < 24; i++) { const e = em(i * Math.PI / 12); pts.push(e.B, e.C); } const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x0 = Math.min(...X) - 5, x1 = Math.max(...X) + 5, y0 = Math.min(...Y) - 5, y1 = Math.max(...Y) + 5, e = Math.max(x1 - x0, y1 - y0) / 100, L = l => 'M' + l.map(p => `${p[0].toFixed(2)} ${(-p[1]).toFixed(2)}`).join('L');
    folha(`<div style="width:100%;height:100%">${base(`<path d="${L(S.caminho)}${S.fechado ? 'Z' : ''}" stroke="#c62828" stroke-width="${e * 0.7}" stroke-dasharray="${e * 2} ${e}" fill="none"/><path d="${L(per)}" stroke="#1565c0" stroke-width="${e * 0.6}" fill="none"/><path id="bb1" fill="#9fb4c4" fill-opacity=".45" stroke="#5c7283" stroke-width="${e * 0.5}"/><path id="bb2" fill="none" stroke="#1c2730" stroke-width="${e * 1.5}" stroke-linecap="round" stroke-linejoin="round"/>${[A, D].map(p => `<circle cx="${p[0]}" cy="${-p[1]}" r="${e * 2}" fill="#fff" stroke="#1c2730" stroke-width="${e * 0.8}"/>`).join('')}<circle id="bb3" r="${e * 1.6}" fill="#1565c0"/>`, `${x0} ${-y1} ${x1 - x0} ${y1 - y0}`)}</div>`);
    const [f0, f1] = r.faixa_graus.map(g => g * Math.PI / 180), volta = Math.abs(f1 - f0) > 6.2; gira = f => { if (!$('#bb1')) return; const k = (f / (Math.PI * 2)) % 1, q = em(volta ? f : f0 + (f1 - f0) * (1 - Math.cos(k * Math.PI * 2)) / 2); $('#bb1').setAttribute('d', L([q.B, q.P, q.C]) + 'Z'); $('#bb2').setAttribute('d', L([A, q.B, q.C, D])); $('#bb3').setAttribute('cx', q.P[0]); $('#bb3').setAttribute('cy', -q.P[1]); }; gira(0);
    $('#mr').innerHTML = `${selo(r.aprovado, 'Faz o caminho', 'Só se aproxima')}${linhas([['Manivela', num(a, 2) + ' mm'], ['Biela', num(b, 2) + ' mm'], ['Balancim', num(c, 2) + ' mm'], ['Entre os pinos fixos', num(r.base_mm, 2) + ' mm'], ['Pino do motor', A.map(q => num(q, 1)).join('; ')], ['Outro pino fixo', D.map(q => num(q, 1)).join('; ')], ['Ponta na biela', `${num(u, 1)} ao longo, ${num(w, 1)} de lado`], ['Erro médio', num(r.erro_mm, 2) + ' mm'], ['Volta inteira', r.da_volta_inteira ? 'sim' : 'não'], ['Menor ângulo de força', num(r.transmissao_minima_graus) + '°']])}${avisos(r.avisos)}<p class="dica">Vermelho: o que você pediu. Azul: o que o mecanismo faz.</p><button class="btn s larga" id="mvo">${ic('lapis')}Mudar os pontos</button>`;
    $('#mvo').onclick = papel; baixar([['SVG', () => [['mecanismos/quatro_barras.svg', r.svg]]]]);
  });

  function tudo() { vez++; clearTimeout(tm); limpa(); $('#ma').innerHTML = ABAS.map(([k, n]) => `<button class="fch ${S.aba === k ? 'on' : ''}" data-ab="${k}" style="padding:5px 9px">${n}</button>`).join(''); $$('[data-ab]').forEach(b => b.onclick = () => { if (ocupado) return avisar('Espere a conta terminar.', 'at'); S.aba = b.dataset.ab; tudo(); }); nada({ desenho: 'Escolha o robô inteiro ou uma peça e toque em Desenhar.', foto: 'Escolha uma foto para comparar com o modelo.', mec: '' }[S.aba]); ({ desenho: pDesenho, foto: pFoto, mec: pMec })[S.aba](); }
  const quadro = () => { gira?.((performance.now() / 1000 * 0.9) % (Math.PI * 2000)); }; ponte.aoQuadro.push(quadro); tudo(); E.rodape('desenho técnico, conferência e mecanismos');
  return () => { vivo = false; clearTimeout(tm); ponte.aoQuadro.splice(ponte.aoQuadro.indexOf(quadro), 1); lab.fim(); };
}
