// app.js — tela principal da ROBOFICINA. Escrito pelo Claude em 16/11/2026 (infraestrutura).
import * as THREE from 'three';
import { calcularAdaptador, perfilQuadril, QUADRIL_COMPACTO } from './bmo_adaptador.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { CATALOGO, criarRobo } from './robos.js';
import { raioRobo, limitarMovimento, encontrarLugar, passoBola } from './fisica_mesa_v5.js';
import { criarMundo, criarBola, criarCasaEmo, criarBolo, criarLuminaria, criarEstrela, Ator, Cancelado, MESA } from './mundo.js';
import { ACOES } from './acoes.js';
import { Aprendiz, api } from '/nucleo/aprendizado.js';
import { EXPRESSOES, NOMES_PT, compor } from '/nucleo/rosto.js';
import { PERSONALIDADES } from '/nucleo/emocao.js';
import { Criador } from './criador.js';
import { listarFichas, lerFicha, conferirFicha, aplicarFicha, nosDaGraduacao } from './ponte_xodo.js';
import { pendentes } from '/nucleo/pecas.js';
import { CIRCUITOS, svgCircuito, textoCircuito, auditarCircuito } from './circuitos.js';
import { Oficinas } from './oficinas.js';
import { guardarAtor, lerAtor, importarEstados, gravadorSerial, novoRegistro, exportarRegistro, criarIndividuo, identidadeXodo, vincularIdentidade, capturarIdentidade, restaurarIdentidade } from './estado_robos.js';
import { ponte } from './estudio/ponte.js';   // 22/12: telas novas (Hub, Visão Geral, mesas, Fabricação, E-Lab)
import { AgenteBMO, Memoria, EXPRESSAO_DO_ESTADO, TEXTOS as TEXTOS_BMO } from './bmo_agente.js';   // 01/12: lógica do agente do BMO (agent.py do Bren Poly, MIT)
// Confere estrutura e números do STL ASCII antes de gravar; não certifica topologia.
function conferirSTLAscii(stl, esperado) {
  if (typeof stl !== 'string' || !Number.isSafeInteger(esperado) || esperado <= 0) throw Error('STL ou quantidade de faces inválida');
  const linhas=stl.trim().split(/\r?\n/);
  if (!/^solid(?:\s|$)/.test(linhas[0]) || !/^endsolid(?:\s|$)/.test(linhas.at(-1))) throw Error('Cabeçalho ou fechamento STL inválido');
  const vetor=(linha,prefixo)=>{
    const t=linha.trim().split(/\s+/);
    if(t.length!==prefixo.length+3||prefixo.some((v,i)=>v!==t[i]))throw Error('Registro STL inválido');
    const vals=t.slice(prefixo.length);
    if(vals.some(v=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(v)))throw Error('Coordenada STL inválida');
    const p=vals.map(Number);
    if(!p.every(Number.isFinite))throw Error('Valor STL não finito');
    return p;
  };
  let faces=0,degeneradas=0;
  for(let i=1;i<linhas.length-1;i+=7){
    if(i+6>=linhas.length-1)throw Error('Face STL incompleta');
    vetor(linhas[i],['facet','normal']);
    if(linhas[i+1].trim()!=='outer loop'||linhas[i+5].trim()!=='endloop'||linhas[i+6].trim()!=='endfacet')throw Error('Estrutura da face STL inválida');
    const [a,b,c]=[2,3,4].map(j=>vetor(linhas[i+j],['vertex']));
    const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
    const area2=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    if(!Number.isFinite(area2))throw Error('Área STL não finita');
    if(area2<=1e-12)degeneradas++;
    faces++;
  }
  if(faces!==esperado)throw Error('Quantidade de faces STL divergente');
  return {faces,degeneradas};
}
// Seleção de exportação: defeitos conhecidos exigem autorização de diagnóstico.
function selecionarPecasSTL(imp, controles, diagnostico = false) {
  return controles.filter(c => c.checked && !c.disabled && /^\d+$/.test(c.dataset.stl)).map(c => imp[Number(c.dataset.stl)]).filter(obj => obj?.userData?.peca && (!obj.userData.peca.auditoriaSTL || diagnostico === true));
}
const pastaStl = id => ({ eilik: 'eilik_branco', emo_original: 'emo' }[id] || id);
const esperarModelos = async () => { for (let i = 0; i < 600 && pendentes.n > 0; i++) await new Promise(r => setTimeout(r, 50)); return pendentes.n === 0; };

const PARAM = new URLSearchParams(location.search);
const FOTO = PARAM.has('foto');
if (FOTO) { document.body.classList.add('foto-mode'); const pl = document.createElement('section'); pl.className = 'palco'; document.getElementById('tela').append(pl); pl.append(document.getElementById('cena')); }
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------ 3D: detectar placa de vídeo (híbrido)
function infoPlaca() {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { nome: 'sem WebGL', software: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const nome = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return { nome, software: /swiftshader|llvmpipe|basic render|software/i.test(nome) };
  } catch (e) { return { nome: '?', software: true }; }
}
const placa = infoPlaca();
const LEVE = PARAM.get('leve') === '1' || placa.software;
const M = criarMundo(document.createElement('canvas'), { leve: LEVE, foto: FOTO });
$('#cena').prepend(M.renderer.domElement);
$('#stMotor').textContent = placa.software ? `3D: processador (modo leve) — ${placa.nome}` : `3D: placa de vídeo — ${String(placa.nome).replace(/ANGLE \(|\)$/g, '').slice(0, 60)}`;

const aprendiz = new Aprendiz('roboficina');
let ator = null, ator2 = null, estadoSalvo = Object.create(null), identidades = novoRegistro(), ultimaAcaoEp = null, modoVista = 'montado', fatorExplode = 1, abaAtual = 'capacidades';
// as 3 oficinas (Montagem, Programação, Bancada com Arduino simulado e física): oficinas.js
const oficinas = new Oficinas({ M, api, log: (m) => log(m), aprendiz, registrar: (ctx, acao, txt) => { try { ultimaAcaoEp = { ator, ep: aprendiz.episodio(ctx, acao, txt, 'uso_programa') }; } catch (e) { /* grafo fora do ar */ } }, obterAtor: () => ator });
const extras = { bola: null, casa: null, bolo: null, luminaria: criarLuminaria(), estrela: null, luzLigada: false };
M.cena.add(extras.luminaria);
M.objetos.luminaria = { nome: 'uma luminária de mesa', obj: extras.luminaria };
function obstaculosMesa(a){
  const obs=[ator,ator2].filter(o=>o&&o!==a).map(o=>({id:'robô '+o.R.nome,x:o.pos.x,z:o.pos.y,r:raioRobo(o.R)}));
  const v=M.objetos.vaso?.obj;if(v?.visible!==false&&v?.position)obs.push({id:'vaso',x:v.position.x,z:v.position.z,r:34});
  return obs;
}
M.validarMovimento=(a,prox)=>{
  if(oficinas.ativo && oficinas.bancada)return null; // bancada AVR mantém seu mundo próprio
  return limitarMovimento({x:a.pos.x,z:a.pos.y},{x:prox.x,z:prox.y},raioRobo(a.R),MESA,obstaculosMesa(a));
};
function posicionarNaMesa(a){
  if(oficinas.ativo&&oficinas.bancada)return true;
  const p=encontrarLugar({x:a.pos.x,z:a.pos.y},raioRobo(a.R),MESA,obstaculosMesa(a));
  if(!p)return false;a.pos.set(p.x,p.z);a.aplicarPosicao();return true;
}


// ------------------------------------------------------------ registro / balão
const linhasLog = [];
function log(msg) { linhasLog.push(`${new Date().toLocaleTimeString('pt-BR')} ${msg}`); if (linhasLog.length > 200) linhasLog.shift(); const el = $('#logEventos'); if (el) { el.textContent = linhasLog.slice(-60).join('\n'); el.scrollTop = 1e9; } }
let balaoTimer = 0;
function balao(a, texto) {
  for (const f of ponte.aoFalar) f(a, texto);
  const b = $('#balao'); b.innerHTML = `${esc(texto)}<small>${esc(a.R.nome)} · ${esc(NOMES_PT[a.exprAtual] || a.exprAtual || '')}</small>`;
  b.style.display = 'block'; clearTimeout(balaoTimer); balaoTimer = setTimeout(() => { b.style.display = 'none'; }, Math.max(3500, texto.length * 70));
  const chat = $('#chatLog'); if (chat && a === ator) { chat.insertAdjacentHTML('beforeend', `<div class="m ele">${esc(texto)}</div>`); chat.scrollTop = 1e9; }
}

// ------------------------------------------------------------ trocar de robô
function montarAtor(id, opcoes = {}) {
  const R = criarRobo(id);
  const a = new Ator(R, M, aprendiz, opcoes);
  a.aoFalar = (at, texto) => balao(at, texto);
  a.aoBorda = at => executar(at, 'borda', { semEpisodio: true });
  a.aoColisao = (at,motivo) => log(at.R.nome+': movimento limitado por '+motivo);
  M.cena.add(R.grupo);
  a.lugarPersistente = opcoes.lugarPersistente || 'principal';
  const v = vincularIdentidade(identidades,R.id,a.lugarPersistente,lerAtor(estadoSalvo,R.id,a.lugarPersistente),opcoes.identidadeId??null);
  restaurarIdentidade(a,v,PERSONALIDADES);
  a.voz.ligada = vozLigada;
  return a;
}
function removerAtor(a) { if (!a) return; a.cancelar(); a.removido = true; a.voz.calar(); M.cena.remove(a.R.grupo); a.R.grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } }); }
function escolherRobo(id, identidadeId = null) {
  oficinas.resetar();
  if (ator) { guardarEstadoAtor(ator); removerAtor(ator); }
  if (ator2 && identidadeId && ator2.identidadeId === identidadeId) tirarSegundo();
  ator = montarAtor(id, { x: 0, z: 40, identidadeId });
  if (!posicionarNaMesa(ator) && ator2) { tirarSegundo(); posicionarNaMesa(ator); log('mesa sem espaço para dois robôs'); }
  aplicarVista();
  const montado = ator;
  esperarModelos().then(ok => { if (ator !== montado) return; aplicarVista(); $('#stPecas').textContent = ok ? `${contarPecas(montado.R).total} peças · ${montado.R.medidas.l}×${montado.R.medidas.p}×${montado.R.medidas.a} mm` : 'Modelos 3D ainda não carregados'; });
  enquadrar(PARAM.get('vista') || 'tres4');
  document.querySelectorAll('.robo-item').forEach(el => el.classList.toggle('on', el.dataset.id === id));
  $('#hudRobo').textContent = ator.R.nome;
  $('#stPecas').textContent = `${contarPecas(ator.R).total} peças · ${ator.R.medidas.l}×${ator.R.medidas.p}×${ator.R.medidas.a} mm`;
  for (const f of ponte.aoTrocarRobo) f(ator);
  if (!FOTO && ponte.visivel) setTimeout(() => { if (ator === montado && ponte.visivel) montado.falar(montado.conversa.frase('oi'), 'feliz'); }, 400);
  renderPainel();
}

// ------------------------------------------------------------ câmera
// Dimensões nominais são da carcaça; o envelope neutro inclui membros quando disponível.
function dimensoesEnquadramento(R) {
  const m=R.medidas, e=R.envelope;
  const dim=k=>Math.max(Number.isFinite(m[k])&&m[k]>0?m[k]:0,Number.isFinite(e?.[k])&&e[k]>0?e[k]:0,60);
  const a=dim('a'),d=Math.max(a,dim('l'),dim('p'))*2.3+40;
  return {a,d};
}
function enquadrar(vista) {
  const R = ator.R, {a,d} = dimensoesEnquadramento(R);
  const alvo = new THREE.Vector3(ator.pos.x, a * 0.5, ator.pos.y);
  const pos = { frente: [0, a * 0.55, d], lado: [d, a * 0.55, 0], tres4: [d * 0.62, a * 0.95, d * 0.78], cima: [0, d * 1.1, d * 0.25], perto: [d * 0.28, a * 0.62, d * 0.48], tras: [-d * 0.4, a * 0.9, -d * 0.7] }[vista] || [d * 0.62, a * 0.95, d * 0.78];
  M.camera.position.set(alvo.x + pos[0], pos[1], alvo.z + pos[2]);
  M.controles.target.copy(alvo); M.controles.update();
  document.querySelectorAll('#cameras .chip').forEach(c => c.classList.toggle('on', c.dataset.cam === vista));
}

// ------------------------------------------------------------ vistas: montado / explodido / raio-X / passo
let passoMontagem = 99, destaque = null;
function clonarMaterialVista(original) {
  if (original.isShaderMaterial && original.color) return new THREE.MeshStandardMaterial({ color: original.color, roughness: 0.9 });   // pelagem
  const copia = original.clone();
  // Material.clone() não preserva os callbacks de shader; o acabamento do BMO deve sobreviver ao raio-X/destaque.
  copia.onBeforeCompile = original.onBeforeCompile;
  copia.customProgramCacheKey = original.customProgramCacheKey;
  return copia;
}
function aplicarVista() {
  if (!ator) return;
  for (const p of ator.R.pecas) {
    const d = p.userData.peca, base = p.userData.posMontada;
    const e = modoVista === 'explodido' ? fatorExplode : 0;
    p.position.set(base.x + d.explode[0] * e * 1.4, base.y + d.explode[1] * e * 1.4, base.z + d.explode[2] * e * 1.4);
    p.visible = (d.passo <= passoMontagem || (d.passo === 0)) && !p.userData.oculta && (!ponte.filtroPeca || ponte.filtroPeca(p, d) !== false);
    p.traverse(o => {
      if (!o.isMesh || o.userData.textura) return;
      if (!o.userData.matOriginal) o.userData.matOriginal = o.material;
      let m = o.userData.matOriginal;
      const transparente = modoVista === 'raiox' && (d.categoria === 'casca' || d.categoria === 'tela');
      const apagado = destaque && destaque !== p;
      if (transparente || apagado) {
        m = clonarMaterialVista(m); m.transparent = true; m.opacity = apagado ? 0.12 : 0.18; m.depthWrite = false;
        if (transparente && ponte.raioXEstudio && m.color) { m.color = new THREE.Color(0x7fe0d3); if (m.emissive) { m.emissive = new THREE.Color(0x1f9c8c); m.emissiveIntensity = 0.35; } m.opacity = apagado ? 0.1 : 0.2; }
      }
      if (destaque === p) { m = clonarMaterialVista(m); m.emissive = new THREE.Color(0xf59e0b); m.emissiveIntensity = 0.35; }
      o.material = m;
    });
  }
  $('#hudModo').textContent = { montado: 'montado', explodido: 'vista explodida', raiox: 'raio-X (casca transparente)' }[modoVista] + (passoMontagem < 99 ? ` · passo ${passoMontagem}` : '');
}
function contarPecas(R) {
  const mapa = new Map();
  for (const p of R.pecas) { const d = p.userData.peca; const k = d.nome + '|' + d.spec; const v = mapa.get(k) || { ...d, qtd: 0, objs: [] }; v.qtd += d.qtd || 1; v.objs.push(p); mapa.set(k, v); }
  const lista = [...mapa.values()].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome));
  return { lista, total: lista.reduce((s, x) => s + x.qtd, 0) };
}

// ------------------------------------------------------------ executar ações (com aprendizado)
async function executar(a, nome, opc = {}) {
  const fn = Object.hasOwn(ACOES, nome) ? ACOES[nome] : null; if (!a || typeof fn !== 'function') { log(`ação desconhecida: ${nome}`); return; }
  if (!opc.reacao) { a.cancelar(); }
  const token = a.token; a.ocupado = true;
  $('#ultimaAcao').textContent = `${a.R.nome}: ${nome.replace(/_/g, ' ')}`;
  if (!opc.semEpisodio) {
    const ctx = `${a.R.id}_${a.exprAtual || 'neutro'}`;
    ultimaAcaoEp = { ator: a, ep: aprendiz.episodio(ctx, `${a.R.id}_${nome}`, `${a.R.nome} fez ${nome} estando ${a.exprAtual || 'neutro'}`, opc.origem || 'uso_programa') };
  }
  log(`${a.R.nome} → ${nome}`);
  try { await fn(a, API, ...(opc.args || [])); }
  catch (e) { if (!(e instanceof Cancelado)) { console.error(e); (window.__erros ||= []).push(`${a.R.id}/${nome}: ${e.message}`); log(`erro em ${nome}: ${e.message}`); api('/api/log', { msg: `erro ${a.R.id}/${nome}: ${e.stack || e}` }).catch(() => {}); } }
  finally { if (token === a.token) a.ocupado = false; }
}

// ------------------------------------------------------------ API que as ações usam (o "mundo" visto pelo robô)
const API = {
  get camera() { return M.camera; }, log,
  get bola() { return extras.bola; },
  jogarBola() {
    if (!extras.bola) { extras.bola = criarBola(); M.cena.add(extras.bola); M.objetos.bola = { nome: 'uma bolinha vermelha', obj: extras.bola }; }
    const b = extras.bola; b.visible = true;
    b.position.set(THREE.MathUtils.clamp(ator.pos.x + (Math.random() - 0.5) * 360, -MESA.l / 2 + 60, MESA.l / 2 - 60), 16, THREE.MathUtils.clamp(ator.pos.y + 80 + Math.random() * 120, -MESA.p / 2 + 60, MESA.p / 2 - 60));
    b.userData.vel.set(0, 0, 0); return b;
  },
  chutarBola(a) { const b = extras.bola; if (!b) return; const dir = new THREE.Vector3(Math.sin(a.ang), 0, Math.cos(a.ang)); b.userData.vel.copy(dir.multiplyScalar(260 + Math.random() * 200)); },
  mostrarBolo(a) {
    if (extras.bolo) M.cena.remove(extras.bolo);
    extras.bolo = criarBolo(); const f = a.frente(Math.max(70, a.R.medidas.p)); extras.bolo.position.set(f.x, 0, f.y); M.cena.add(extras.bolo);
    M.objetos.bolo = { nome: 'um bolo de aniversário', obj: extras.bolo }; return extras.bolo;
  },
  mostrarCasa() { if (!extras.casa) { extras.casa = criarCasaEmo(); M.cena.add(extras.casa); M.objetos.casa = { nome: 'a casinha de carregar', obj: extras.casa }; } return extras.casa; },
  alternarLuz() { extras.luzLigada = !extras.luzLigada; extras.luminaria.userData.luz.intensity = extras.luzLigada ? 9e4 : 0; return extras.luzLigada; },
  alternarEstrela() {
    if (!extras.estrela) { extras.estrela = criarEstrela(); M.cena.add(extras.estrela); M.objetos.estrela = { nome: 'a luminária de estrela', obj: extras.estrela }; }
    const l = extras.estrela.userData.luz; const lig = l.intensity === 0; l.intensity = lig ? 6000 : 0;
    extras.estrela.userData.malha.material = extras.estrela.userData.malha.material.clone(); extras.estrela.userData.malha.material.emissive.setHex(lig ? 0xffe9a0 : 0x000000); return lig;
  },
  alternarFantasia(a) {
    const cab = a.R.juntas.cabeca_inclina?.obj || a.R.juntas.cabeca?.obj || a.R.corpo;
    const ordem = [null, 'coelho', 'mago']; const atual = a.extras.fantasia || null; const prox = ordem[(ordem.indexOf(atual) + 1) % 3];
    if (a.extras.fantasiaObj) { a.extras.fantasiaObj.parent.remove(a.extras.fantasiaObj); a.extras.fantasiaObj = null; }
    if (prox) {
      const g = new THREE.Group(), topo = (a.R.medidas.a || 50) * 0.5;
      if (prox === 'coelho') for (const lado of [-1, 1]) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(3.2, 16, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffb6d2 })); o.position.set(lado * 7, topo, 0); o.rotation.z = -lado * 0.25; g.add(o); }
      else { const ch = new THREE.Mesh(new THREE.ConeGeometry(12, 26, 24), new THREE.MeshStandardMaterial({ color: 0xffd23a })); ch.position.y = topo + 6; g.add(ch); }
      cab.add(g); a.extras.fantasiaObj = g;
    }
    a.extras.fantasia = prox; return prox;
  },
  oferecerRemedio(a) { irPara('capacidades', true); const el = $('#extraAcao'); if (el) el.innerHTML = `<button class="btn ok" id="bRemedio">💊 Dar remédio</button>`; $('#bRemedio')?.addEventListener('click', () => executar(a, 'remedio')); },
  async fotoDoRobo(a) {
    const cam = camRobo(a); const w = 640, h = 400;
    const rt = new THREE.WebGLRenderTarget(w, h); M.renderer.setRenderTarget(rt); M.renderer.render(M.cena, cam); M.renderer.setRenderTarget(null);
    const px = new Uint8Array(w * h * 4); M.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    ctx.putImageData(img, 0, 0);
    const nome = `fotos/${a.R.id}_${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
    try { const r = await api('/api/salvar', { caminho: nome, base64: cv.toDataURL('image/png') }); return r.salvo; } catch (e) { return null; }
  },
  descreverCena(a) {
    const vistos = [];
    const frente = new THREE.Vector3(Math.sin(a.ang), 0, Math.cos(a.ang));
    const meu = new THREE.Vector3(a.pos.x, 0, a.pos.y);
    const objs = Object.values(M.objetos).filter(o => o.obj.visible !== false);
    if (ator2 && a !== ator2) objs.push({ nome: `o ${ator2.R.nome}`, obj: ator2.R.grupo });
    if (ator2 && a === ator2) objs.push({ nome: `o ${ator.R.nome}`, obj: ator.R.grupo });
    for (const o of objs) {
      const p = new THREE.Vector3(); o.obj.getWorldPosition(p); p.y = 0;
      const v = p.clone().sub(meu); const dist = v.length(); if (dist < 1) continue;
      const ang = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(v.normalize().dot(frente), -1, 1)));
      if (ang < 70) vistos.push(`${o.nome} a ${Math.round(dist / 10)} cm${ang > 25 ? (v.x * frente.z - v.z * frente.x > 0 ? ' à esquerda' : ' à direita') : ' bem na frente'}`);
    }
    vistos.push(`você, me olhando de ${Math.round(M.camera.position.distanceTo(meu) / 10)} cm`);
    return 'Estou vendo ' + vistos.join(', ') + '.';
  },
  abrirVelha(a) { velha = { a, casas: Array(9).fill(''), fim: false }; a.expr('neutro', 600, { tipo: 'velha', casas: velha.casas }); irPara('capacidades', true); desenharVelha(); },
  pedraPapel(a, meu) {
    const el = $('#extraAcao'); if (!el) return;
    el.innerHTML = `<div class="dica">Sua jogada:</div><div class="chips">${['pedra', 'papel', 'tesoura'].map(x => `<span class="chip" data-pp="${x}">${x}</span>`).join('')}</div>`;
    el.querySelectorAll('[data-pp]').forEach(c => c.onclick = async () => {
      const voce = c.dataset.pp, ganha = { pedra: 'tesoura', papel: 'pedra', tesoura: 'papel' };
      const r = voce === meu ? 'empate' : ganha[meu] === voce ? 'vitoria' : 'derrota';
      a.emocao.evento(r === 'empate' ? 'conversa' : r); el.innerHTML = '';
      await a.falar(`Eu tirei ${meu}! ` + a.conversa.frase(r), r === 'vitoria' ? 'muito_feliz' : r === 'derrota' ? 'triste' : 'surpreso');
    });
  },
  async interacaoDupla(a, tipo) {
    if (!ator2) { const outro = a.R.id.startsWith('emo') ? 'aibi' : a.R.id === 'aibi' ? 'emo_original' : a.R.id; colocarSegundo(outro); }
    const b = ator2; if(!b)return;
    const roteiro = tipo === 'briga'
      ? [[a, 'Oi! Quem é você?', 'curioso'], [b, `Eu sou o ${b.conversa.nome}. E você?`, 'feliz'], [a, `Eu sou o ${a.conversa.nome}. Vamos ser amigos?`, 'feliz'], [b, 'Claro! Só que aqui quem manda sou eu.', 'orgulhoso'],
         [a, 'E por quê?', 'desconfiado'], [b, 'Porque eu cheguei primeiro!', 'orgulhoso'], [a, 'E daí? Isso não quer dizer nada!', 'bravo'], [b, 'Quer dizer sim, baixinho!', 'bravo'],
         [a, 'Ah, é assim? Tá me xingando?', 'furioso'], ['doug', 'Ei, ei, parem! Ou vocês vivem em paz, ou eu guardo os dois na caixa!', null],
         [b, 'Tá bom, desculpa.', 'envergonhado'], [a, 'Desculpa também. Bora dançar juntos?', 'feliz']]
      : [[a, 'E aí, parceiro! Tudo bem?', 'feliz'], [b, 'Tudo ótimo! Viu a bolinha hoje?', 'curioso'], [a, 'Vi! Corri atrás dela a manhã inteira.', 'rindo'], [b, 'Eu fiquei com medo de cair da mesa…', 'medo'],
         [a, 'Relaxa, a gente tem sensor de borda!', 'orgulhoso'], [b, 'Verdade! Então bora brincar?', 'muito_feliz']];
    for (const [quem, fala, e] of roteiro) {
      if (quem === 'doug') { balao(a, '👤 ' + fala); await new Promise(r => setTimeout(r, 2600)); continue; }
      const outro = quem === a ? b : a; quem.ang = Math.atan2(outro.pos.x - quem.pos.x, outro.pos.y - quem.pos.y);
      if (e === 'bravo' || e === 'furioso') { quem.emocao.evento('briga'); quem.tremor = 0.4; }
      await quem.falar(fala, e); await new Promise(r => setTimeout(r, 600 + fala.length * 25));
    }
    if (tipo === 'briga') { a.emocao.evento('pazes'); b.emocao.evento('pazes'); await Promise.all([executar(a, 'dancar', { semEpisodio: true }), executar(b, 'dancar', { semEpisodio: true })]); }
  },
  atualizarMoedas(a) { const el = $('#moedas'); if (el) el.textContent = `${a.estado.passos} passos · ${a.estado.moedas} moedas`; },
  abrirLojinha(a) {
    const el = $('#extraAcao'); if (!el) return;
    el.innerHTML = `<div class="dica" id="moedas"></div><div class="chips"><span class="chip" data-comida="donut">🍩 donut (2)</span><span class="chip" data-comida="estrela">⭐ estrela (1)</span><span class="chip" data-comida="passos">+300 passos (simular caminhada)</span></div>`;
    API.atualizarMoedas(a);
    el.querySelectorAll('[data-comida]').forEach(c => c.onclick = async () => {
      const k = c.dataset.comida; if (k === 'passos') { a.estado.passos += 300; API.atualizarMoedas(a); return; }
      const preco = k === 'donut' ? 2 : 1; if (a.estado.moedas < preco) { await a.falar('Não tenho moedas suficientes… bora caminhar!', 'triste'); return; }
      a.estado.moedas -= preco; a.emocao.evento('comida'); API.atualizarMoedas(a); a.expr('faminto', 1); await a.falar(a.conversa.frase('comida'), 'muito_feliz');
    });
  },
  agendar(a, s, texto) { setTimeout(() => { a.voz.bipes('medo'); a.falar(texto, 'surpreso'); }, s * 1000); },
  abrirGestos(a) {
    const el = $('#extraAcao'); if (!el) return;
    const G = { '✋ mão aberta': ['sentar', 'Sentadinha!', 'feliz'], '👍 joinha': ['feliz', 'Valeu, chefe!', 'muito_feliz'], '👋 tchau': ['tchau', 'Tchau, volta logo!', 'triste'], '☝️ dedo pra cima': ['girar', 'Girando!', 'determinado'], '🤞 vem cá': ['vir', 'Tô indo!', 'feliz'] };
    el.innerHTML = `<div class="chips">${Object.keys(G).map(g => `<span class="chip" data-g="${g}">${g}</span>`).join('')}</div>`;
    el.querySelectorAll('[data-g]').forEach(c => c.onclick = async () => {
      const [acao, fala, e] = G[c.dataset.g]; a.voz.bipes('ok');
      if (acao === 'sentar') { a.j('pata_ed', -50); a.j('pata_dd', -50); a.j('cabeca_inclina', -15); }
      if (acao === 'girar' && a.velMax) await a.girar(360);
      if (acao === 'vir') await a.andarPara(0, 180).catch(() => {});
      await a.falar(fala, e); setTimeout(() => a.zerar(), 1500);
    });
  },
  ligarVisaoRobo(a, s) { visaoRobo = { a, ate: performance.now() + s * 1000 }; },
  seguirMouse(a, s, andar = false) { seguir = { a, ate: performance.now() + s * 1000, andar }; },
  irPara(aba) { irPara(aba, true); },
  resumoRotina(a) {
    const c = aprendiz.contagem; const melhores = Object.entries(aprendiz.pesos).flatMap(([ctx, m]) => Object.entries(m).map(([ac, p]) => [ac, p])).filter(([ac]) => ac.startsWith(a.R.id)).sort((x, y) => y[1] - x[1]).slice(0, 2);
    return `Hoje registrei ${c.episodios} momentos e recebi ${c.notas} notas suas.` + (melhores.length ? ` O que você mais gosta que eu faça: ${melhores.map(m => m[0].replace(a.R.id + '_', '').replace(/_/g, ' ')).join(' e ')}.` : ' Ainda estou aprendendo do que você gosta.');
  },
  // 01/12: o ciclo do BMO agora passa pela máquina de estados do agente do Bren Poly (bmo_agente.js): escuta -> pensa -> (ferramenta: hora, pesquisa, câmera) -> fala -> espera.
  // O "cérebro" aqui é o do programa (a resposta de texto já vem da Conversa); as ferramentas são as 3 do original, com a pesquisa sempre sem internet.
  async cicloBmo(a, texto, pergunta = '') {
    if (a.bmoEmCurso) return [];
    a.bmoEmCurso = true;
    const token = a.token;
    const memoria = new Memoria(); memoria.carregar(a.bmoMemoria);
    try {
    a.expr('ouvindo', 2); a.voz.bipes('curioso');
    a.expr('pensando', 2);
    const q = String(pergunta || '');
    const intencao = /que horas|hora é|what time/i.test(q) ? { action: 'get_time', value: 'now' }
      : /pesquis|not[ií]cias|search|news/i.test(q) ? { action: 'search_web', value: q.replace(/^(pesquis\w*|procur\w*|search)( por| sobre| for)?/i, '').trim() || 'news' }
      : /o que (você )?(v[êe]|enxerga)|what do you see|olha/i.test(q) ? { action: 'capture_image', value: 'environment' } : null;
    const comPonto = t => (/[.!?…]$/.test(String(t).trim()) ? String(t) : String(t) + '.');
    const agente = new AgenteBMO({
      memoria, memoriaGravaUsuario: true, interrompido: () => token !== a.token,
      cerebro: async function* (msgs, op) {
        if (op.imagens.length) { yield 'Eu vejo a mesa, a plantinha e você.'; return; }
        if (msgs[0]?.content === TEXTOS_BMO.resumir) { const h = /current time is (.*?)\.?$/m.exec(msgs[1].content); yield h ? `Agora são ${h[1]}.` : 'Pronto.'; return; }
        yield intencao ? JSON.stringify(intencao) : comPonto(texto);
      },
      ferramentas: {
        get_time: () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        search_web: async () => { throw new Error('sem internet'); },
        capture_image: async () => 'imagem_da_camera_virtual',
      },
      aoEstado: e => { if (e !== 'speaking') a.expr(EXPRESSAO_DO_ESTADO[e] || 'neutro', 2); },
      falar: async s => { await a.falar(s, 'falando'); },
    });
    const resultado = await agente.conversar(q || 'Hello');
    if (token === a.token && !['erro','cancelado','ocupado'].includes(resultado.tipo)) { a.bmoMemoria = memoria.salvar().slice(1); if (a === ator || a === ator2) guardarTudo(); }
    if (token === a.token) a.expr('neutro', 1);
    return agente.eventos;
    } finally { a.bmoEmCurso = false; }
  },
  abrirJogoBmo(a) { jogoBmo = { a, x: 2, y: 2, mx: Math.floor(Math.random() * 5), my: Math.floor(Math.random() * 3), pontos: 0 }; irPara('capacidades', true); desenharJogoBmo(); },
};

// ------------------------------------------------------------ jogo da velha (EMO/LOOI) e joguinho do BMO
let velha = null, jogoBmo = null, visaoRobo = null, seguir = null;
function linhasVelha(c) { for (const [x, y, z] of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) if (c[x] && c[x] === c[y] && c[x] === c[z]) return c[x]; return c.every(Boolean) ? 'empate' : null; }
function melhorJogada(c) {
  for (const s of ['O', 'X']) for (let i = 0; i < 9; i++) if (!c[i]) { const t = [...c]; t[i] = s; if (linhasVelha(t) === s) return i; }
  if (!c[4]) return 4; const livres = [0, 2, 6, 8, 1, 3, 5, 7].filter(i => !c[i]); return livres.length ? livres[Math.floor(Math.random() * Math.min(2, livres.length))] : -1;
}
function desenharVelha() {
  const el = $('#extraAcao'); if (!el || !velha) return;
  el.innerHTML = `<div class="dica">Jogo da velha (você = X)</div><div style="display:grid;grid-template-columns:repeat(3,48px);gap:4px;margin:6px 0">${velha.casas.map((v, i) => `<button class="btn s" data-casa="${i}" style="height:48px;justify-content:center;font-size:20px">${v || '·'}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-casa]').forEach(b => b.onclick = async () => {
    const i = +b.dataset.casa; if (velha.fim || velha.casas[i]) return;
    velha.casas[i] = 'X'; let r = linhasVelha(velha.casas);
    if (!r) { const j = melhorJogada(velha.casas); if (j >= 0) velha.casas[j] = 'O'; r = linhasVelha(velha.casas); }
    velha.a.expr('neutro', 600, { tipo: 'velha', casas: velha.casas }); desenharVelha();
    if (r) { velha.fim = true; const a = velha.a; await new Promise(res => setTimeout(res, 900)); a.expr('neutro', 0);
      if (r === 'O') { a.emocao.evento('vitoria'); await a.falar(a.conversa.frase('vitoria'), 'muito_feliz'); }
      else if (r === 'X') { a.emocao.evento('derrota'); await a.falar(a.conversa.frase('derrota'), 'triste'); }
      else await a.falar(a.conversa.frase('empate'), 'surpreso'); }
  });
}
function desenharJogoBmo() {
  if (!jogoBmo) return; const g = jogoBmo;
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 192; const c = cv.getContext('2d');
  c.fillStyle = '#bff2c8'; c.fillRect(0, 0, 320, 192); c.fillStyle = '#101810'; c.font = 'bold 16px Consolas'; c.fillText(`PEGA-ESTRELA  pontos: ${g.pontos}`, 10, 20);
  c.font = '30px "Segoe UI Emoji"'; c.fillText('⭐', 20 + g.mx * 58, 70 + g.my * 42); c.fillText('🤖', 20 + g.x * 58, 70 + g.y * 42);
  g.a.expr('neutro', 600, { tipo: 'imagem', img: cv });
  const el = $('#extraAcao'); if (el && !el.querySelector('#dpad')) el.innerHTML = `<div class="dica">Joguinho na tela do BMO (setas do teclado ou botões):</div><div id="dpad" style="display:grid;grid-template-columns:repeat(3,44px);gap:4px">
    <span></span><button class="btn s" data-d="0,-1">▲</button><span></span><button class="btn s" data-d="-1,0">◀</button><button class="btn s" data-d="sair">✕</button><button class="btn s" data-d="1,0">▶</button><span></span><button class="btn s" data-d="0,1">▼</button><span></span></div>`;
  el?.querySelectorAll('[data-d]').forEach(b => b.onclick = () => moverBmo(b.dataset.d));
}
function moverBmo(d) {
  if (!jogoBmo) return; if (d === 'sair') { jogoBmo.a.expr('feliz', 1); jogoBmo = null; $('#extraAcao').innerHTML = ''; return; }
  const [dx, dy] = d.split(',').map(Number); const g = jogoBmo; g.x = THREE.MathUtils.clamp(g.x + dx, 0, 4); g.y = THREE.MathUtils.clamp(g.y + dy, 0, 2);
  g.a.voz.bipes('ok', 900); if (g.x === g.mx && g.y === g.my) { g.pontos++; g.a.voz.bipes('muito_feliz'); g.mx = Math.floor(Math.random() * 5); g.my = Math.floor(Math.random() * 3); }
  desenharJogoBmo();
}
window.addEventListener('keydown', e => {
  if (!jogoBmo || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const m = { ArrowUp: '0,-1', ArrowDown: '0,1', ArrowLeft: '-1,0', ArrowRight: '1,0' }[e.key]; if (m) { moverBmo(m); e.preventDefault(); }
});

// ------------------------------------------------------------ segundo robô (mesa com vários)
function colocarSegundo(id) {
  if (ator2) { guardarEstadoAtor(ator2); removerAtor(ator2); }
  ator2 = montarAtor(id, { x: ator.pos.x + 170, z: ator.pos.y, ang: -Math.PI / 2, lugarPersistente: 'secundario' });
  if(!posicionarNaMesa(ator2)){tirarSegundo();log('mesa sem espaço livre para o segundo robô');return;}
  ator.ang = Math.PI / 2; aplicarVista();
  ator2.R.pecas.forEach(p => p.visible = true);
  log(`segundo robô na mesa: ${ator2.R.nome}`);
}
function tirarSegundo() { if (ator2) { guardarEstadoAtor(ator2); removerAtor(ator2); ator2 = null; } }

// ------------------------------------------------------------ câmera do robô (visão dele)
function camRobo(a) {
  const cam = new THREE.PerspectiveCamera(62, 640 / 400, 2, 5000);
  const alt = a.altura + a.R.medidas.a * 0.62;
  cam.position.set(a.pos.x + Math.sin(a.ang) * a.R.medidas.p * 0.55, alt, a.pos.y + Math.cos(a.ang) * a.R.medidas.p * 0.55);
  cam.lookAt(a.pos.x + Math.sin(a.ang) * 500, alt * 0.7, a.pos.y + Math.cos(a.ang) * 500);
  return cam;
}

// ------------------------------------------------------------ mouse: carinho, cutucão, arrastar
const ray = new THREE.Raycaster(), ponteiro = new THREE.Vector2();
let arrasto = null, ultimoClique = 0, mouseMesa = new THREE.Vector3();
function acharSensor(ev) {
  const r = M.renderer.domElement.getBoundingClientRect();
  ponteiro.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ponteiro, M.camera);
  const alvos = [ator, ator2].filter(Boolean).map(a => a.R.grupo);
  const hit = ray.intersectObjects(alvos, true)[0];
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); ray.ray.intersectPlane(plano, mouseMesa);
  if (!hit) return null;
  let o = hit.object, sensor = null, a = null;
  while (o) { if (!sensor && o.userData.sensor) sensor = o.userData.sensor; if (o.userData.ator) { a = o.userData.ator; break; } o = o.parent; }
  if (!sensor) { const yRel = hit.point.y / Math.max(1, a?.R.medidas.a || 100); sensor = yRel > 0.55 ? 'cabeca' : 'barriga'; if (sensor === 'barriga') { const lp = a.R.grupo.worldToLocal(hit.point.clone()); if (lp.z < -a.R.medidas.p * 0.15) sensor = 'costas'; } }
  return { a, sensor, ponto: hit.point };
}
const tela3d = M.renderer.domElement;
tela3d.addEventListener('pointerdown', ev => {
  if (ev.button !== 0 || !ponte.toque || ponte.alternativa) return; const s = acharSensor(ev); if (!s || !s.a) return;
  arrasto = { ...s, x0: ev.clientX, y0: ev.clientY, moveu: false, t0: performance.now(), inversoes: 0, ultDx: 0 };
  M.controles.enabled = false;
});
window.addEventListener('pointermove', ev => {
  if (!ponte.visivel) return;
  const r = M.renderer.domElement.getBoundingClientRect();
  ponteiro.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ponteiro, M.camera); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), mouseMesa);
  if (!arrasto) return;
  const dx = ev.clientX - arrasto.x0; if (Math.abs(dx) + Math.abs(ev.clientY - arrasto.y0) > 6) arrasto.moveu = true;
  if (Math.sign(ev.movementX) && Math.sign(ev.movementX) !== Math.sign(arrasto.ultDx) && Math.abs(ev.movementX) > 8) { arrasto.inversoes++; arrasto.ultDx = ev.movementX; }
  if (arrasto.moveu && mouseMesa) {
    const a = arrasto.a; const lim = 30;
    const prox = new THREE.Vector2(THREE.MathUtils.clamp(mouseMesa.x, -MESA.l / 2 + lim, MESA.l / 2 - lim), THREE.MathUtils.clamp(mouseMesa.z, -MESA.p / 2 + lim, MESA.p / 2 - lim));
    const colisao=M.validarMovimento(a,prox); a.pos.set(colisao?.x??prox.x,colisao?.z??prox.y);
    a.alturaAlvo = 25; a.alvo = null;
    if (arrasto.inversoes >= 6 && !arrasto.sacudiu) { arrasto.sacudiu = true; executar(a, 'sacudido', { reacao: true }); }
  }
});
window.addEventListener('pointerup', () => {
  if (!arrasto) return; const s = arrasto; arrasto = null; M.controles.enabled = true; s.a.alturaAlvo = 0;
  if (!s.moveu) {
    const agora = performance.now();
    if (agora - ultimoClique < 330) { executar(s.a, 'toque_duplo', { reacao: true }); ultimoClique = 0; }
    else { ultimoClique = agora; const sensor = s.sensor;
      setTimeout(() => { if (ultimoClique === agora) {
        if (sensor.startsWith('botao_')) executar(s.a, sensor === 'botao_vermelho' ? 'acordar_bmo' : 'botoes');
        else executar(s.a, 'toque', { reacao: true, args: [sensor] });
      } }, 340); }
  }
});

// ------------------------------------------------------------ conversa (usada pelo painel e pela barra da Visão Geral)
async function conversarCom(texto, mostrarEnsinado = () => {}) {
  const R = ator.R;
  if (!texto.trim()) return; $('#chatLog')?.insertAdjacentHTML('beforeend', `<div class="m eu">${esc(texto)}</div>`);
  ator.emocao.evento('conversa'); ator.ultimaInteracao = performance.now();
  if (/ei,? ?bmo|hey,? ?bmo/i.test(texto) && R.id === 'bmo') return executar(ator, 'acordar_bmo');
  const r = ator.conversa.responder(texto);
  ultimaAcaoEp = { ator, ep: aprendiz.episodio(`conversa_${r.intencao}`, `${R.id}_${r.intencao}`, texto, 'uso_programa') };
  if (r.aprendido) { mostrarEnsinado(); api('/api/gep', { acao: 'episodio', entrada: texto, origem: 'douglas_feedback', nos: [{ nome: 'frase_' + r.aprendido.x, texto: r.aprendido.x, tipo: 'palavra', camada: 'conversa' }, { nome: 'resposta_' + r.aprendido.y, texto: r.aprendido.y, tipo: 'palavra', camada: 'conversa' }], arestas: [{ de: 0, para: 1, tipo: 'gera', peso: 0.8 }] }).catch(() => {}); guardarTudo(); }
  const comAcao = { danca: 'dancar', magica: 'magica', pato: 'pato', foto: ator.R.id === 'walle' ? 'olhar' : 'foto', casa: 'voltar_casa', dormir: 'dormir', aniversario: 'aniversario', velha: 'velha', tempo_sol: 'tempo', tempo_chuva: 'tempo' }[r.acao || r.intencao];
  if (r.acao === 'timer') return executar(ator, 'timer', { args: [r.segundos] });
  if (comAcao && ACOES[comAcao]) return executar(ator, comAcao);
  if (R.id === 'bmo') return API.cicloBmo(ator, r.texto, texto);
  await ator.falar(r.texto, r.emocao);
}

// ------------------------------------------------------------ painéis
function irPara(aba, daAcao = false) { if (daAcao && ponte.aoIrPara) ponte.aoIrPara(aba); abaAtual = aba; oficinas.ativo = aba === 'oficinas'; if (aba !== 'oficinas') oficinas.rodando = false; document.querySelectorAll('#fita .b').forEach(b => b.classList.toggle('on', b.dataset.aba === aba)); renderPainel(); }
document.querySelectorAll('#fita .b[data-aba]').forEach(b => b.onclick = () => irPara(b.dataset.aba));
let criador = null;
// Põe na mesa um robô já construído (do zero, clone por imagem ou importado) no lugar do atual.
function colocarRoboPronto(R) {
  oficinas.resetar();
  if (ator) { guardarEstadoAtor(ator); removerAtor(ator); }
  ator = new Ator(R, M, aprendiz, { x: 0, z: 40 });
  ator.lugarPersistente = 'principal';
  restaurarIdentidade(ator, vincularIdentidade(identidades, R.id, 'principal'), PERSONALIDADES);
  ator.voz.ligada = vozLigada;
  ator.aoFalar = (at, t) => balao(at, t);
  ator.aoBorda = at => executar(at, 'borda', { semEpisodio: true });
  M.cena.add(R.grupo);
  $('#hudRobo').textContent = R.nome;
  aplicarVista();
  enquadrar('tres4');
  for (const f of ponte.aoTrocarRobo) f(ator);
  const m = R.medidas; $('#stPecas').textContent = `${contarPecas(R).total} peças${m?.a ? ` · ${m.l}×${m.p}×${m.a} mm` : ''}`;
  return ator;
}
function renderPainel() {
  const p = $('#painel'); if (!ator) return;
  const R = ator.R;
  if (abaAtual !== 'criar' && criador) criador.sair();
  if (abaAtual === 'capacidades') {
    p.innerHTML = `<h3>${esc(R.nome)} — o que ele faz</h3><div class="texto"><p>${esc(R.resumo)}</p><p class="dica">Fabricante: ${esc(R.fabricante)} · ${R.tipo === 'caseiro' ? 'projeto caseiro aberto' : 'produto comercial'} · ${R.medidas.l}×${R.medidas.p}×${R.medidas.a} mm, ${R.medidas.peso} g (${esc(R.medidas.fonte)})</p>${R.envelope ? `<p class="dica">Envelope neutro das peças oficiais: ${R.envelope.l} × ${R.envelope.p} × ${R.envelope.a} mm. ${esc(R.envelope.fonte)}.</p>` : ''} </div>
      <div class="grade">${R.capacidades.map(([id, nome, fonte]) => `<button class="cap" data-acao="${id}">${esc(nome)}<small>fonte: ${esc(fonte)}</small></button>`).join('')}</div>
      <div id="extraAcao" style="margin-top:8px"></div>
      <h3>Testar tudo</h3><button class="btn s" id="bTodas">▶ Fazer todas em sequência (simulação própria)</button><div class="dica">Cada capacidade vira um episódio no grafo com a origem "simulação própria".</div>
      <h3>Registro</h3><div class="log" id="logEventos"></div>`;
    p.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => executar(ator, b.dataset.acao));
    $('#bTodas').onclick = async () => { const alvo = ator, botao = $('#bTodas'); botao.disabled = true; try { for (const [id] of R.capacidades) { if (ator !== alvo || abaAtual !== 'capacidades' || !botao.isConnected) return; if (['velha', 'jogos', 'botoes', 'jogar', 'gesto', 'moedas', 'conversa'].includes(id)) continue; await executar(alvo, id, { origem: 'simulacao_propria' }); await new Promise(r => setTimeout(r, 400)); } log('sequência completa'); } finally { botao.disabled = false; } };
    log('');
  } else if (abaAtual === 'conversa') {
    p.innerHTML = `<h3>Conversa com ${esc(ator.conversa.nome || R.nome)}</h3><div class="dica">Identidade: ${esc(ator.identidadeId || 'não atribuída')}</div><div class="linha"><label>Nome</label><input id="nomeIdentidade" maxlength="64" value="${esc(ator.conversa.nome)}"><button class="btn s" id="bNomeIdentidade">Salvar nome</button></div><div class="linha"><label>Identidades do corpo</label><select id="selIdentidade">${Object.values(identidades.individuos).filter(v=>v.corpo===R.id).map(v=>`<option value="${esc(v.id)}" ${v.id===ator.identidadeId?'selected':''}>${esc(v.snapshot?.nome|| (v.id===ator.identidadeId?ator.conversa.nome:R.nome))} · ${esc(v.id.slice(0,8))}</option>`).join('')}</select><button class="btn s" id="bTrocaIdentidade">Carregar</button><button class="btn s" id="bNovaIdentidade">Novo indivíduo</button></div><div class="chat" id="chatLog"></div>
      <div class="linha"><input type="text" id="txt" placeholder="Escreva e aperte Enter (ex.: me conta uma piada, raiz quadrada de 75, que horas são)"></div>
      <div class="chips" id="atalhos">${['oi', 'tudo bem?', 'qual seu nome?', 'me conta uma piada', 'dança!', 'faz uma mágica', 'imita um pato', 'quanto é a raiz quadrada de 75', 'que horas são', 'vai chover?', 'timer de 5 segundos', 'quando eu disser bom dia, responda bom dia, flor do dia!'].map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      <div class="dica">Voz: ${ator.voz.temVoz() ? 'voz em português do Windows' : 'sem voz pt-BR no Windows: o robô usa bipes e o balão'}. Não usa modelo de fora nem internet: as respostas saem das intenções, do que você ensinou e dos pesos aprendidos.</div>
      <h3>O que ele aprendeu com você</h3><div class="log" id="ensinado"></div>`;
    $('#bNomeIdentidade').onclick = async () => { const nome=$('#nomeIdentidade').value.trim().slice(0,64); if(nome){ator.conversa.nome=nome;await guardarTudo();renderPainel();} };
    $('#bTrocaIdentidade').onclick = () => { const id=$('#selIdentidade').value; if(id && id!==ator.identidadeId && CATALOGO.some(c=>c.id===R.id)) escolherRobo(R.id,id); };
    $('#bNovaIdentidade').onclick = async () => { if (!CATALOGO.some(c=>c.id===R.id)) { log('salve a receita do corpo criado antes de criar outro indivíduo'); return; } const v=criarIndividuo(identidades); escolherRobo(R.id,v.id); await guardarTudo(); };
    const mostrarEnsinado = () => { $('#ensinado').textContent = Object.entries(ator.conversa.ensinado).map(([x, y]) => `"${x}" → "${y}"`).join('\n') || '(nada ainda)'; };
    mostrarEnsinado();
    const enviar = texto => conversarCom(texto, mostrarEnsinado);
    const txt = $('#txt'); txt.addEventListener('keydown', e => { if (e.key === 'Enter') { enviar(txt.value); txt.value = ''; } }); txt.focus();
    p.querySelectorAll('#atalhos .chip').forEach(c => c.onclick = () => enviar(c.textContent));
  } else if (abaAtual === 'emocoes') {
    const r = ator.emocao.rotulo();
    p.innerHTML = `<h3>Estado interno agora</h3><div class="texto" id="estadoTxt"></div>
      ${['valência', 'ativação', 'dominância'].map((n, i) => `<div class="linha"><label>${n}</label><div class="barra" style="flex:1"><i id="eixo${i}" style="width:50%"></i></div></div>`).join('')}
      ${Object.keys(ator.emocao.imp).map(n => `<div class="linha"><label>${n}</label><div class="barra" style="flex:1"><i id="imp_${n}"></i></div></div>`).join('')}
      <h3>Personalidade</h3><div class="chips">${Object.entries(PERSONALIDADES).map(([k, v]) => `<span class="chip ${ator.emocao.p === v ? 'on' : ''}" data-pers="${k}">${v.nome}</span>`).join('')}</div>
      <div class="linha"><label>modo calmo</label><input type="checkbox" id="calmo" ${ator.emocao.travaCalmo ? 'checked' : ''}><span class="dica">só neutro e emoções positivas</span></div>
      <h3>Expressões (${Object.keys(EXPRESSOES).length})</h3><div class="chips">${Object.keys(EXPRESSOES).map(k => `<span class="chip" data-expr="${k}">${esc(NOMES_PT[k] || k)}</span>`).join('')}</div>
      <h3>Misturar duas expressões (expressão nova)</h3>
      <div class="linha"><select id="mixA">${Object.keys(EXPRESSOES).map(k => `<option ${k === 'feliz' ? 'selected' : ''}>${k}</option>`).join('')}</select><select id="mixB">${Object.keys(EXPRESSOES).map(k => `<option ${k === 'surpreso' ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
      <div class="linha"><label>proporção</label><input type="range" id="mixT" min="0" max="100" value="50"></div>
      <button class="btn s" id="bMix">Mostrar mistura</button> <button class="btn s" id="bSalvarMix">Guardar como expressão aprendida</button>
      <div class="dica">Misturas que você aprova (👍) ficam no grafo como receita de expressão.</div>`;
    p.querySelectorAll('[data-expr]').forEach(c => c.onclick = () => { ator.expr(c.dataset.expr, 4); ator.voz.bipes(c.dataset.expr); ultimaAcaoEp = { ator, ep: aprendiz.episodio(`${R.id}_expressao`, `expr_${c.dataset.expr}`, 'expressão escolhida à mão') }; });
    p.querySelectorAll('[data-pers]').forEach(c => c.onclick = () => { ator.emocao.p = PERSONALIDADES[c.dataset.pers]; renderPainel(); });
    $('#calmo').onchange = e => { ator.emocao.travaCalmo = e.target.checked; };
    const mix = () => { const t = $('#mixT').value / 100; const e = compor({ [$('#mixA').value]: 1 - t, [$('#mixB').value]: t }); for (const ro of ator.R.rostos) ro.definir(e); ator.exprAte = performance.now() + 5000; ator.exprAtual = 'mistura'; return { a: $('#mixA').value, b: $('#mixB').value, t }; };
    $('#bMix').onclick = mix; $('#mixT').oninput = mix;
    $('#bSalvarMix').onclick = () => { const m = mix(); ultimaAcaoEp = { ator, ep: aprendiz.episodio(`${R.id}_mistura`, `mix_${m.a}_${m.b}_${Math.round(m.t * 100)}`, `mistura ${m.a} + ${m.b} (${Math.round(m.t * 100)}%)`) }; log(`mistura guardada: ${m.a}+${m.b}`); };
  } else if (abaAtual === 'pecas') {
    const { lista, total } = contarPecas(R);
    const props = lista.filter(x => /proposta|não divulgad/i.test(x.spec)).length;
    p.innerHTML = `<h3>Lista de materiais — ${total} peças</h3><div class="dica">Clique numa linha para destacar a peça no 3D. ${props ? `${props} itens têm "proposta": o fabricante não divulga essa peça e esta é a nossa forma de construir.` : ''}</div>
      <table><thead><tr><th>Qtd</th><th>Peça</th><th>Especificação</th></tr></thead><tbody>${lista.map((x, i) => `<tr data-i="${i}"><td>${x.qtd}</td><td>${esc(x.nome)}<br><small class="dica">${esc(x.categoria)}${x.imprimivel ? ' · impressa em 3D' : ''}${x.material ? ' · ' + esc(x.material) : ''}</small></td><td>${esc(x.spec)}</td></tr>`).join('')}</tbody></table>
      <div class="linha"><button class="btn s" id="bSemDestaque">Tirar destaque</button><button class="btn s" id="bCsv">Salvar lista (CSV)</button></div>`;
    p.querySelectorAll('tbody tr').forEach(tr => tr.onclick = () => { p.querySelectorAll('tr').forEach(x => x.classList.remove('sel')); tr.classList.add('sel'); destaque = lista[+tr.dataset.i].objs[0]; aplicarVista(); });
    $('#bSemDestaque').onclick = () => { destaque = null; aplicarVista(); };
    $('#bCsv').onclick = async () => { const csv = 'quantidade;peca;categoria;especificacao;impressa;material\n' + lista.map(x => [x.qtd, x.nome, x.categoria, x.spec, x.imprimivel ? 'sim' : 'não', x.material].map(v => `"${String(v).replace(/"/g, "'")}"`).join(';')).join('\n');
      const r = await api('/api/salvar', { caminho: `listas/${R.id}_lista_de_materiais.csv`, texto: '\ufeff' + csv }).catch(e => ({ erro: e.message })); log(r.salvo ? `lista salva em ${r.salvo}` : `erro: ${r.erro}`); };
  } else if (abaAtual === 'montagem') {
    p.innerHTML = `<h3>Montagem passo a passo</h3>
      <div class="linha"><label>passo</label><input type="range" id="passo" min="0" max="${R.passos.length}" value="${Math.min(passoMontagem, R.passos.length)}"><span id="passoN"></span></div>
      <div class="linha"><label>afastamento</label><input type="range" id="explode" min="0" max="100" value="${fatorExplode * 50}"></div>
      <div class="linha"><button class="btn" id="bAnimar">▶ Animar a montagem</button><button class="btn s" id="bTudo">Mostrar tudo</button></div>
      <ol class="texto" style="padding-left:18px">${R.passos.map(([t, d], i) => `<li id="p${i + 1}" style="margin:6px 0"><b>${esc(t)}</b><br>${esc(d)}</li>`).join('')}</ol>
      ${R.licenca ? `<div class="aviso">Licença do projeto original: ${esc(R.licenca)}</div>` : ''}`;
    const atualizar = () => { const v = +$('#passo').value; passoMontagem = v >= R.passos.length ? 99 : v; $('#passoN').textContent = passoMontagem === 99 ? 'pronto' : `${v}/${R.passos.length}`; R.passos.forEach((_, i) => { const li = $('#p' + (i + 1)); if (li) li.style.opacity = i < v || passoMontagem === 99 ? 1 : 0.45; }); aplicarVista(); };
    $('#passo').oninput = atualizar; $('#explode').oninput = e => { fatorExplode = e.target.value / 50; if (modoVista !== 'explodido') { modoVista = 'explodido'; marcarVista(); } aplicarVista(); };
    $('#bTudo').onclick = () => { $('#passo').value = R.passos.length; atualizar(); };
    $('#bAnimar').onclick = async () => { const alvo = ator, botao = $('#bAnimar'); const ativo = () => ator === alvo && abaAtual === 'montagem' && botao.isConnected; botao.disabled = true; try { modoVista = 'explodido'; marcarVista(); for (let i = 0; i <= R.passos.length; i++) { if (!ativo()) return; $('#passo').value = i; atualizar(); for (let k = 30; k >= 0; k--) { if (!ativo()) return; fatorExplode = k / 30 * 1.2; aplicarVista(); await new Promise(r => setTimeout(r, 25)); } await new Promise(r => setTimeout(r, 500)); } } finally { botao.disabled = false; if (ativo()) { modoVista = 'montado'; marcarVista(); aplicarVista(); } } };
    atualizar();
  } else if (abaAtual === 'juntas') {
    const js = Object.entries(R.juntas);
    const encaixe = resumoEncaixeQuadril(R);
    p.innerHTML = `<h3>Juntas (servos e motores) — ${js.length}</h3>${js.length ? js.map(([n, J]) => `<div class="linha"><label title="${esc(n)}">${esc(J.rotulo)}</label><input type="range" data-j="${n}" min="${Math.round(THREE.MathUtils.radToDeg(J.min))}" max="${Math.round(THREE.MathUtils.radToDeg(J.max))}" value="${Math.round(THREE.MathUtils.radToDeg(J.alvo))}"><span class="dica" id="v_${n}"></span></div>`).join('') : '<div class="dica">Este robô não tem juntas motorizadas.</div>'}
      <button class="btn s" id="bZerar">Zerar (posição de calibração)</button>${encaixe ? `<div class="aviso">${esc(encaixe)}</div>` : ''}<div class="dica">${R.quadrisExperimentais ? 'BMO oficial: os braços usam faixa reduzida; quadris manuais são experimentais e podem cruzar a carcaça. Não envie estes ângulos diretamente a servos reais.' : 'Limites da simulação; valide servo, encaixe e calibração antes de usar em hardware real.'}</div>${R.encaixeQuadril ? `<details><summary>Estudo de adaptador dos quadris (experimental)</summary><p class="dica">Calcula um afastamento rígido conservador para separar as pernas da parte inferior da carcaça, sem modificar o robô. Não é uma peça pronta para fabricação.</p><div class="linha"><label for="bmoAmp">Amplitude ± (°)</label><input id="bmoAmp" type="number" min="0" max="40" step="1" value="25"></div><div class="linha"><label for="bmoFolga">Folga vertical (mm)</label><input id="bmoFolga" type="number" min="0" max="5" step="0.1" value="0.5"></div><div id="bmoAdaptResultado" role="status" aria-live="polite" class="dica"></div><hr><h4>Comparação de perfil YZ — candidato compacto</h4><p class="dica">Pivô experimental Y=12, Z=16 mm antes do afastamento de 12 mm. Amostras de -15° a +15° sem cruzamentos transversais detectados contra corpo e placa frontal. O desenho é uma projeção convexa, não a malha completa nem uma peça fabricável.</p><div class="linha"><label for="bmoPerfilAng">Ângulo (°)</label><input type="range" id="bmoPerfilAng" min="-15" max="15" step="1" value="0"><output id="bmoPerfilValor">0°</output></div><div id="bmoPerfilDesenho"></div><hr><h4>Protótipo CAD do suporte lateral</h4><p class="dica">Sapata curva com folga vertical mínima calculada de 0,457 mm em relação ao corpo e 3,141 mm à placa frontal; furo transversal experimental de 2–4,2 mm. O modelo é separado da montagem original.</p><p class="dica">Arquivo OpenSCAD: <code>PROGRAMA/modelagem/experimental/bmo_quadril_compacto.scad</code>. A sapata ainda não possui fixação à carcaça, eixo de transmissão ou alojamento de servo homologados. Não fabricar para uso funcional.</p><h4>Conjunto de bancada: bucha e eixo de teste</h4><p class="dica">Arquivo <code>PROGRAMA/modelagem/experimental/bmo_quadril_bucha.scad</code>: suporte com furo Ø4,2 mm, bucha flangeada com diâmetro interno Ø2,5 mm e eixo de teste coaxial. Folgas diametrais internas e externas configuráveis de 0,10 a 0,40 mm. Dezoito combinações CAD renderizadas com três componentes separados. O eixo não conecta a perna nem o servo.</p><h4>Retenção axial experimental (bancada)</h4><p class="dica">Arquivo <code>PROGRAMA/modelagem/experimental/bmo_quadril_retencao.scad</code>. Eixo com cabeça, canal de Ø1,6 mm e anel aberto de 0,6 mm de espessura. As 18 configurações renderizadas preservam quatro componentes separados. A instalação do anel, sua elasticidade e capacidade de retenção sob carga ainda não foram validadas; não usar como transmissão funcional.</p><h4>Placa de bancada e espaço para motor (V4)</h4><p class="dica">Arquivo <code>PROGRAMA/modelagem/experimental/bmo_quadril_servo.scad</code>: placa com passagem central Ø5 mm e quatro furos Ø2,2 mm, passo de 8–10 mm. Volume reservado hipotético de 10 × 14 × 14 mm. Não corresponde a um modelo comercial de servo. Seis variantes CAD e seis exportações padrão verificadas. O eixo termina 1 mm antes da placa: ainda não existe acoplamento, fixação à carcaça ou transmissão à perna.</p></details>` : ''}`;
    const amp = p.querySelector('#bmoAmp'), folga = p.querySelector('#bmoFolga'), resultado = p.querySelector('#bmoAdaptResultado');
    if (amp && folga && resultado) {
      const atualizarAdaptador = () => {
        try {
          if (!amp.value.trim() || !folga.value.trim()) throw Error('Informe amplitude e folga.');
          const q = calcularAdaptador(Number(amp.value), Number(folga.value));
          resultado.textContent = `Afastamento vertical conservador: ${q.deslocamento.toFixed(2)} mm. Menor Y previsto: ${q.menorY.toFixed(2)} mm. A carcaça precisa de apoio adicional; a fixação, o torque e o encaixe do adaptador ainda não foram validados.`;
        } catch (e) { resultado.textContent = e.message; }
      };
      amp.addEventListener('input', atualizarAdaptador); folga.addEventListener('input', atualizarAdaptador); atualizarAdaptador();
    }
    const perfilAng = p.querySelector('#bmoPerfilAng'), perfilValor = p.querySelector('#bmoPerfilValor'), perfilDesenho = p.querySelector('#bmoPerfilDesenho');
    if (perfilAng && perfilValor && perfilDesenho) {
      const atualizarPerfil = () => {
        try {
          const a = Math.max(-QUADRIL_COMPACTO.amplitude, Math.min(QUADRIL_COMPACTO.amplitude, Number(perfilAng.value)));
          perfilValor.textContent = a + '°';
          perfilDesenho.innerHTML = desenhoPerfilQuadril(a);
        } catch(e) { perfilDesenho.textContent = e.message; }
      };
      perfilAng.addEventListener('input', atualizarPerfil); atualizarPerfil();
    }
    p.querySelectorAll('[data-j]').forEach(s => s.oninput = () => { ator.cancelar(); ator.j(s.dataset.j, +s.value); $('#v_' + s.dataset.j).textContent = s.value + '°'; ator.voz.motor(0.12, 150); });
    $('#bZerar').onclick = () => { ator.zerar(); renderPainel(); };
  } else if (abaAtual === 'mesa') {
    p.innerHTML = `<h3>Mesa com vários robôs</h3><div class="dica">Coloque um segundo robô na mesa e veja os dois interagindo (no vídeo: dois Eiliks brigando; AIBI e EMO discutindo e fazendo as pazes).</div>
      <div class="chips">${CATALOGO.map(c => `<span class="chip ${ator2 && ator2.R.id === c.id ? 'on' : ''}" data-dois="${c.id}">${esc(c.nome)}</span>`).join('')}</div>
      <div class="linha"><button class="btn" id="bConversa2" ${ator2 ? '' : 'disabled'}>Conversarem</button><button class="btn" id="bBriga2" ${ator2 ? '' : 'disabled'}>Brigar e fazer as pazes</button></div>
      <div class="linha"><button class="btn s" id="bDanca2" ${ator2 ? '' : 'disabled'}>Dançarem juntos</button><button class="btn s" id="bTirar2" ${ator2 ? '' : 'disabled'}>Tirar o segundo</button></div>`;
    p.querySelectorAll('[data-dois]').forEach(c => c.onclick = () => { colocarSegundo(c.dataset.dois); renderPainel(); });
    $('#bConversa2').onclick = () => API.interacaoDupla(ator, 'conversa'); $('#bBriga2').onclick = () => API.interacaoDupla(ator, 'briga');
    $('#bDanca2').onclick = () => { executar(ator, 'dancar'); executar(ator2, 'dancar', { semEpisodio: true }); };
    $('#bTirar2').onclick = () => { tirarSegundo(); renderPainel(); };
  } else if (abaAtual === 'criar') {
    criador = criador || new Criador({ M, api, aprendiz, log, colocarRobo: colocarRoboPronto });
    criador.render(p);
  } else if (abaAtual === 'imprimir') {
    const imp = R.pecas.filter(x => x.userData.peca.imprimivel);
    const pendentesSTL = imp.filter(x => x.userData.peca.auditoriaSTL);
    p.innerHTML = `<h3>Impressão 3D — ${imp.length} peças</h3>
      <div class="dica"><b>Arquivos de referência para impressão (validar cada malha e os encaixes antes de fabricar):</b> ${R.id === 'walle' ? 'o WALL-E não tem casca: a estrutura é de fio de latão soldado; imprima só as peças pequenas pelo botão abaixo' : 'PROGRAMA\\SAIDA\\STL_impressao\\' + esc(pastaStl(R.id))}. O botão abaixo também exporta cada peça da cena como STL em PROGRAMA\\SAIDA\\STL\\${esc(R.id)}.</div>
      ${R.licenca ? `<div class="aviso">O BMO original tem arquivos oficiais no Printables (Bren Poly, ${esc(R.licenca)}). Os STL daqui são a réplica feita pela ROBOFICINA.</div>` : ''}
      ${pendentesSTL.length ? '<div class="aviso">Há ' + pendentesSTL.length + ' peças com defeitos geométricos conhecidos. Elas ficam desmarcadas e só podem ser exportadas como diagnóstico, não como STL homologado.</div><label><input type="checkbox" id="bStlDiagnostico"> Permitir exportação de peças pendentes para diagnóstico</label>' : ''}
      <table><thead><tr><th></th><th>Peça</th><th>Material</th></tr></thead><tbody>${imp.map((x, i) => `<tr><td><input type="checkbox" data-stl="${i}" ${x.userData.peca.auditoriaSTL ? 'disabled' : 'checked'}></td><td>${esc(x.userData.peca.nome)}${x.userData.peca.auditoriaSTL ? '<br><small class="aviso">' + esc(x.userData.peca.auditoriaSTL) + '</small>' : ''}</td><td>${esc(x.userData.peca.material || 'PLA')}</td></tr>`).join('')}</tbody></table>
      <div class="linha"><button class="btn" id="bStl">Exportar STL</button><button class="btn s" id="bManual">Gerar manual de construção</button><button class="btn s" id="bPasta">Abrir pasta</button></div>
      <div class="texto"><p><b>Ajustes sugeridos:</b> PLA, bico 0,4 mm, camada 0,16 mm (peças pequenas: 0,08 mm com bico 0,2), 3 paredes, 20% de preenchimento giroide, suporte só onde houver balanço maior que 50°.</p></div>
      <div class="log" id="logStl"></div>`;
    const liberarDiagnostico = p.querySelector('#bStlDiagnostico');
    if (liberarDiagnostico) liberarDiagnostico.onchange = () => {
      p.querySelectorAll('[data-stl]').forEach(c => { if (imp[+c.dataset.stl]?.userData.peca.auditoriaSTL) { c.disabled = !liberarDiagnostico.checked; if (c.disabled) c.checked = false; } });
    };
    const botaoStl = $('#bStl');
    botaoStl.onclick = async () => {
      if (botaoStl.disabled) return;
      const alvo = ator, L = $('#logStl'); botaoStl.disabled = true;
      const atual = () => ator === alvo && abaAtual === 'imprimir' && L.isConnected;
      try {
        L.textContent = 'Verificando modelos 3D…';
        if (!await esperarModelos()) { if(atual()) L.textContent = 'Modelos ainda não carregados. Não exportado.'; return; }
        if (!atual()) return;
        const ex = new STLExporter(); L.textContent = '';
        const marcados = selecionarPecasSTL(imp, [...p.querySelectorAll('[data-stl]')], !!liberarDiagnostico?.checked);
        let n = 0, erros = 0;
        if (!marcados.length) { L.textContent = 'Nenhuma peça selecionada.'; return; }
        for (const obj of marcados) {
          if (!atual()) break;
          const peca = obj.userData.peca;
          if (peca.auditoriaSTL && !liberarDiagnostico?.checked) { L.textContent += 'Diagnóstico não autorizado: ' + peca.nome + '\n'; continue; }
          try {
            let triangulos = 0;
            obj.traverse(o => {
              if (!o.isMesh || o.userData.pelo) return;
              const pos = o.geometry?.attributes?.position;
              if (!pos || pos.itemSize !== 3) throw Error('Posições da malha ausentes');
              const count = o.geometry.index?.count ?? pos.count;
              if (!Number.isSafeInteger(count) || count < 3 || count % 3) throw Error('Contagem de vértices/índices inválida');
              triangulos += count / 3;
            });
            if (!triangulos) throw Error('Peça sem malha carregada');
            const g = new THREE.Group(), copia = obj.clone(true); const fios = []; copia.traverse(o => { if (o.userData.pelo) fios.push(o); }); fios.forEach(o => o.removeFromParent());
            copia.position.set(0, 0, 0); copia.rotation.set(0, 0, 0); g.add(copia); g.updateMatrixWorld(true);
            const stl = ex.parse(g, { binary: false }), auditoria = conferirSTLAscii(stl, triangulos);
            const nome = `${peca.auditoriaSTL ? 'STL_diagnostico' : 'STL'}/${R.id}/${String(imp.indexOf(obj) + 1).padStart(2, '0')}_${peca.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 50)}.stl`;
            if (auditoria.degeneradas) L.textContent += `AVISO: ${peca.nome}: ${auditoria.degeneradas} faces degeneradas; revisar antes de fabricar.\n`;
            const r = await api('/api/salvar', { caminho: nome, texto: stl }); n++;
            if(atual()) L.textContent += `ok  ${r.salvo} (${Math.round(r.bytes / 1024)} KB)\n`;
          } catch(e) { erros++; if(atual()) L.textContent += `ERRO ${peca.nome}: ${e.message}\n`; }
        }
        log(`${n} STL salvos; ${erros} erros`);
      } catch(e) { if(atual()) L.textContent += 'Erro na exportação: ' + e.message; }
      finally { if(botaoStl.isConnected) botaoStl.disabled = false; }
    };
    $('#bManual').onclick = async () => { const md = gerarManual(R); try { const r = await api('/api/salvar', { caminho: `manuais/MANUAL_${R.id}.md`, texto: md }); $('#logStl').textContent = 'manual salvo em ' + r.salvo; } catch (e) { $('#logStl').textContent = 'erro: ' + e.message; } };
    $('#bPasta').onclick = () => api('/api/abrir_pasta', { qual: 'saida' });
  } else if (abaAtual === 'circuito') {
    const C = CIRCUITOS[R.id];
    p.innerHTML = C ? `<h3>Circuito pino a pino — ${esc(R.nome)}</h3>
      <div class="dica">Cada cor é um tipo de ligação: laranja SPI (tela), azul I2C, roxo I2S (som), verde câmera, vermelho PWM/motor, amarelo DSI/CSI, ciano USB.</div>
      ${svgCircuito(R.id)}
      ${(() => { const r = auditarCircuito(R.id); return `<div class="${r.erros.length ? 'aviso' : 'dica'}">${r.estado === 'ausente' ? 'Circuito não cadastrado.' : r.erros.length ? 'Conflitos: ' + r.erros.map(esc).join('; ') : 'Nenhum conflito de sinal detectado no escopo estático.'} ${r.avisos.map(esc).join(' · ')}</div>`; })()}
      <h3>Ligações e lógica (texto)</h3><pre class="texto" style="white-space:pre-wrap;font-size:12.5px">${esc(textoCircuito(R.id))}</pre>
      <div class="linha"><button class="btn s" id="bCircAmp">Ampliar esquema</button><button class="btn s" id="bCircMd">Salvar no manual</button></div><div class="log" id="logCirc"></div>`
      : `<h3>Circuito</h3><div class="dica">Este robô foi criado aqui; o circuito sai da lista de peças dele (aba Peças).</div>`;
    const ampliar = () => { const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:18px;z-index:50;background:#171a20;border:1px solid #445;border-radius:14px;padding:14px;overflow:auto;cursor:zoom-out'; o.innerHTML = `<div style="color:#b3b9c9;font-size:13px;margin-bottom:8px">Circuito — ${esc(R.nome)} · clique para fechar</div>` + svgCircuito(R.id); o.onclick = () => o.remove(); document.body.appendChild(o); };
    if (C) { $('#bCircAmp').onclick = ampliar; const sv = p.querySelector('svg'); if (sv) { sv.style.cursor = 'zoom-in'; sv.onclick = ampliar; } }
    if (C) $('#bCircMd').onclick = async () => { try { const r = await api('/api/salvar', { caminho: `manuais/CIRCUITO_${R.id}.md`, texto: `# Circuito — ${R.nome}\n\n\`\`\`\n${textoCircuito(R.id)}\n\`\`\`\n` }); $('#logCirc').textContent = 'salvo em ' + r.salvo; } catch (e) { $('#logCirc').textContent = 'erro: ' + e.message; } };
  } else if (abaAtual === 'doxodo') {
    p.innerHTML = `<h3>Do XODÓ para o corpo de robô</h3><div class="texto"><p>O XODÓ é o robô no estágio infantil. Quando ele cresce, o doug gera a ficha dele (no XODÓ, aba Ajustes) e aqui o corpo nasce com a história dele: o nome, a personalidade (pelo que mais foi feito: carinho, treino ou conversa) e as palavras que ele já aprendeu.</p></div>
      <div id="fichasXodo" class="dica">procurando fichas…</div><div id="msgXodo" class="dica"></div>`;
    listarFichas(api).then(fs => {
      const el = $('#fichasXodo'); if (!el) return;
      el.innerHTML = fs.length ? fs.map(f => `<div class="linha"><span>${esc(f.nome)} <small>(${esc(f.modificado)})</small></span><button class="btn s" data-ficha="${esc(f.nome)}">Receber no corpo de robô</button></div>`).join('') : 'Nenhuma ficha ainda. No XODÓ: Ajustes → "Gerar ficha para a ROBOFICINA".';
      el.querySelectorAll('[data-ficha]').forEach(b => b.onclick = async () => {
        try {
          const dados = conferirFicha(await lerFicha(api, b.dataset.ficha), CATALOGO.map(c => c.id));
          const v = identidadeXodo(identidades,dados,b.dataset.ficha);
          escolherRobo(dados.robo,v.id); const r = aplicarFicha(ator, dados, PERSONALIDADES, !!v.snapshot);
          const persistido = await guardarTudo();
          aprendiz.episodio('graduacao_xodo', `corpo_${dados.robo}`, `o XODÓ ${dados.nome} (${dados.forma}) ganhou o corpo ${dados.robo}`, 'uso_programa', nosDaGraduacao(dados));
          await ator.falar(`Oi! Eu sou ${dados.nome}, vim do XODÓ. Já sei ${r.palavras} palavras!`, 'feliz');
          $('#msgXodo').textContent = `Pronto: ${dados.nome} agora está no corpo ${dados.robo}, personalidade ${dados.pers}, com ${r.palavras} palavras. ${persistido?'Estado salvo.':'Gravação não confirmada; mantenha a ficha original.'}`; guardarTudo();
        } catch (e) { const m = $('#msgXodo'); if (m) m.textContent = 'Não consegui receber: ' + e.message; }
      });
    }).catch(e => { const el = $('#fichasXodo'); if (el) el.textContent = 'Não consegui listar as fichas: ' + e.message; });
  } else if (abaAtual === 'oficinas') {
    oficinas.ativo = true; oficinas.render(p);
  } else if (abaAtual === 'aprendizado') {
    p.innerHTML = `<h3>Aprendizado (grafo GEP)</h3><div class="texto" id="gepResumo">carregando…</div>
      <h3>O que mais agrada (pesos)</h3><table><thead><tr><th>Contexto</th><th>Ação</th><th>Peso</th></tr></thead><tbody id="pesos"></tbody></table>
      <div class="dica">👍 sobe o peso (+0,1 com nota 1) e 👎 desce; nada é apagado (contrato GEP V1). Na hora de escolher frases e reações, 85% das vezes o robô usa os pesos e 15% experimenta.</div>`;
    aprendiz.resumo().then(r => { $('#gepResumo').innerHTML = r ? `<p>Arquivo: ${esc(r.arquivo)}</p><p>${r.nos} nós · ${r.arestas} arestas · ${r.episodios} episódios</p><p>Nesta sessão: ${aprendiz.contagem.episodios} episódios, ${aprendiz.contagem.notas} notas.</p>` : '<p>Grafo fora do ar (o disco E: ou o contrato GEP não foi achado). O programa continua, aprendendo só na memória.</p>'; });
    const linhas = Object.entries(aprendiz.pesos).flatMap(([c, m]) => Object.entries(m).map(([a, w]) => [c, a, w])).sort((a, b) => b[2] - a[2]).slice(0, 40);
    $('#pesos').innerHTML = linhas.map(([c, a, w]) => `<tr><td>${esc(c)}</td><td>${esc(a.slice(0, 60))}</td><td>${w.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="3" class="dica">ainda sem notas</td></tr>';
  } else if (abaAtual === 'ajuda') {
    p.innerHTML = `<h3>Como usar</h3><div class="linha"><button class="btn ok" data-tour="principal">Passo a passo</button> <button class="btn" data-manual="1" title="Abre a pasta do programa, onde está o MANUAL_ROBOFICINA.docx">Abrir a pasta do manual</button></div><div class="texto">
      <p><b>Robôs:</b> escolha na coluna da esquerda. São réplicas dos 20 robôs dos vídeos que você mandou (EMO GoHome e original com skate, Eilik branco e DQ, AIBI Pocket, Loona, LOOI, BMO caseiro, BMO portátil do Brux, mini WALL-E, Moflin, Ortomi Umi, Linkiki, KATA Friends e Pophie).</p>
      <p><b>Circuito:</b> a parte de dentro: placa, pino por pino de cada peça (tela, câmera, servos, sensores, som e bateria) e a lógica de estados (o que ele faz em cada situação).</p>
      <p><b>A+:</b> no canto de cima aumenta a letra (3 tamanhos).</p>
      <p><b>Mexer:</b> clique no robô para fazer carinho (cabeça, barriga ou costas), clique duplo para cutucar, arraste para mover na mesa e arraste balançando rápido para sacudir.</p>
      <p><b>Capacidades:</b> cada botão é algo que o robô faz no vídeo, com o minuto de onde veio.</p>
      <p><b>Peças, Montagem, Juntas, Impressão 3D:</b> a construção completa, com placas, motores, parafusos, porcas e arquivos STL.</p>
      <p><b>Criar robô:</b> os 3 modos: réplica (os dos vídeos), clone por imagem (de uma foto ou esboço) e do zero (você monta e o programa pergunta).</p>
      <p><b>Oficinas:</b> 1) Montagem: em que pino cada peça é ligada e se a placa cabe; 2) Hardware: peças reais do catálogo (bateria, ponte H, motores, rodas, servo, LED), mesa de solda e a resposta "funcionaria na vida real?", com a velocidade que o circuito dá; 3) Programação: escreva em português e vira código de máquina de verdade; 4) Bancada: o Arduino simulado roda dentro do robô numa mesa com física, e o controle remoto (botões ou setas do teclado) manda nele na velocidade calculada do circuito.</p>
      <p><b>Aprende:</b> 👍/👎 depois de qualquer ação ensinam o que você gosta. Tudo fica no grafo do programa (formato do cérebro do Nerael), sem modelo de fora.</p>
      <div class="aviso">EMO, AIBI, Eilik, Loona, LOOI, BMO e WALL-E são marcas dos seus donos. Estas réplicas são para estudo pessoal. O BMO do Bren Poly tem código MIT e caixa CC BY-NC-SA (não comercial).</div></div>`;
  }
}
// Texto compartilhado pela mesa de juntas e manual; a folga é nominal, não tolerância de fabricação.

// Projeção lateral comparativa, isolada da cena e dos arquivos de fabricação.
function desenhoPerfilQuadril(angulo) {
  const original=perfilQuadril('perna_e',angulo),compacto=perfilQuadril('perna_e',angulo,true);
  const escala=2.25, X=(z,off)=>off+55+z*escala,Y=y=>135-y*escala;
  const painel=(p,off,cor,titulo)=>{
    const pontos=p.pontos.map(([y,z])=>X(z,off).toFixed(2)+','+Y(y).toFixed(2)).join(' ');
    return '<text x="'+(off+110)+'" y="16" text-anchor="middle" fill="currentColor" font-size="12">'+titulo+'</text>'+
      '<rect x="'+X(-37,off)+'" y="25" width="'+(64*escala)+'" height="'+(Y(9)-25)+'" fill="#2fb09b" opacity=".14"/>'+
      '<line x1="'+X(-37,off)+'" x2="'+X(27,off)+'" y1="'+Y(9)+'" y2="'+Y(9)+'" stroke="#2fb09b" stroke-dasharray="4 3"/>'+
      '<polygon points="'+pontos+'" fill="'+cor+'" fill-opacity=".35" stroke="'+cor+'" stroke-width="1.3"/>'+
      '<circle cx="'+X(p.pivot[1],off)+'" cy="'+Y(p.pivot[0])+'" r="3" fill="#f59e0b"/>'+
      '<text x="'+(off+110)+'" y="198" text-anchor="middle" fill="currentColor" font-size="11">Y mínimo '+p.minY.toFixed(1)+' mm</text>';
  };
  // Offsets include negative Z bounds; each panel uses the same scale.
  return '<svg viewBox="0 0 500 215" role="img" aria-label="Comparação lateral do quadril original e candidato" style="width:100%;height:auto;max-width:600px;display:block">'+
    painel(original,48,'#60a5fa','Original')+painel(compacto,295,'#a78bfa','Candidato: -12 mm')+
    '<text x="250" y="212" text-anchor="middle" fill="currentColor" font-size="10">Tracejado: base da carcaça · ponto laranja: pivô · projeção YZ</text></svg>';
}
function resumoEncaixeQuadril(R) {
  const e=R.encaixeQuadril;
  if(!e)return '';
  return `Pinos e furos originais: Ø${e.diametroPino} / Ø${e.diametroFuro} mm, folga diametral nominal ${e.folgaDiametral} mm. Eixo original ${e.eixoOriginal.toUpperCase()}; eixo simulado ${e.eixoSimulado.toUpperCase()}. ${e.nota}`;
}
function gerarManual(R) {
  const { lista, total } = contarPecas(R);
  return `# Manual de construção — ${R.nome}\n\nGerado pela ROBOFICINA em ${new Date().toLocaleString('pt-BR')}.\n\n${R.resumo}\n\n- Medidas: ${R.medidas.l} × ${R.medidas.p} × ${R.medidas.a} mm, ${R.medidas.peso} g (${R.medidas.fonte})${R.envelope ? `\n- Envelope neutro: ${R.envelope.l} × ${R.envelope.p} × ${R.envelope.a} mm (${R.envelope.fonte})` : ''}\n- Fabricante/origem: ${R.fabricante}${R.licenca ? `\n- Licença do original: ${R.licenca}` : ''}${resumoEncaixeQuadril(R) ? '\n- Encaixe dos quadris: ' + resumoEncaixeQuadril(R) : ''}\n\n## Lista de materiais (${total} peças)\n\n| Qtd | Peça | Categoria | Especificação | Impressa |\n|---|---|---|---|---|\n` +
    lista.map(x => `| ${x.qtd} | ${x.nome} | ${x.categoria} | ${x.spec || ''} | ${x.imprimivel ? 'sim' : ''} |`).join('\n') +
    `\n\nItens com "proposta" são peças que o fabricante não divulga; a ROBOFICINA indica como construir igual.\n\n## Passo a passo\n\n` + R.passos.map(([t, d], i) => `${i + 1}. **${t}.** ${d}`).join('\n') +
    (CIRCUITOS[R.id] ? '\n\n## Circuito pino a pino e lógica de estados\n\n```\n' + textoCircuito(R.id) + '\n```' : '') +
    `\n\n## Capacidades (vídeos)\n\n` + R.capacidades.map(([, n, f]) => `- ${n} (fonte: ${f})`).join('\n') + `\n\n## Impressão 3D\n\nArquivos de referência (não homologados para fabricação): ${R.id === 'walle' ? 'nenhuma (estrutura de fio de latão)' : 'PROGRAMA\\SAIDA\\STL_impressao\\' + pastaStl(R.id)}. Também dá para exportar pela aba Impressão 3D. Valide a topologia, as dimensões e os encaixes antes de fabricar.\n\n${R.pecas.filter(o => o.userData.peca?.auditoriaSTL).map(o => '- ' + o.userData.peca.nome + ': ' + o.userData.peca.auditoriaSTL).join('\n')}\n\nAjustes sugeridos: PLA, bico 0,4 mm, camada 0,16 mm, 3 paredes, 20% giroide.\n`;
}

// ------------------------------------------------------------ lateral e botões
$('#listaRobos').innerHTML = CATALOGO.map(c => `<div class="robo-item" data-id="${c.id}"><span class="bolinha" style="background:${{ emo: '#e9edf2', emo_original: '#4b3fb0', aranha_azul: '#1c3cf0', aranha_azul_plus: '#1c3cf0', aranha_metal: '#766a60', aranha_hexapode: '#26272b', aranha_meped: '#e3bd85', eilik: '#6fd6c4', eilik_dq: '#f0a020', aibi: '#f2f3f5', loona: '#dadde1', looi: '#3a3d43', bmo: '#62d2bd', walle: '#c9a24a', bmo_brux: '#7fd3c4', moflin: '#b8b6b2', ortomi_umi: '#7cc0d8', linkiki: '#8fd6c8', kata: '#f3f1ee', pophie: '#f4b7c8' }[c.id] || '#888'}"></span><div>${esc(c.nome)}</div></div>`).join('');
document.querySelectorAll('.robo-item').forEach(el => el.onclick = () => escolherRobo(el.dataset.id));
// letra maior (conforto visual): 100% → 115% → 130% → volta; lembra no navegador
{ let i = 0; try { i = +localStorage.getItem('roboficina_letra') || 0; } catch (e) {}
  const aplicar = () => { document.body.classList.remove('letra-1', 'letra-2'); if (i % 3) document.body.classList.add('letra-' + (i % 3)); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); $('#bLetra').textContent = i % 3 === 2 ? 'A−' : 'A+'; };
  aplicar(); $('#bLetra').onclick = () => { i = (i + 1) % 3; try { localStorage.setItem('roboficina_letra', i); } catch (e) {} aplicar(); }; }
function marcarVista() { document.querySelectorAll('#vistas .chip').forEach(c => c.classList.toggle('on', c.dataset.vista === modoVista)); }
document.querySelectorAll('#vistas .chip').forEach(c => c.onclick = () => { modoVista = c.dataset.vista; if (modoVista === 'explodido' && fatorExplode < 0.2) fatorExplode = 1; marcarVista(); aplicarVista(); });
document.querySelectorAll('#cameras .chip').forEach(c => c.onclick = () => enquadrar(c.dataset.cam));
$('#bSacudir').onclick = () => executar(ator, 'sacudido');
$('#bLevantar').onclick = () => executar(ator, 'levantado');
$('#bVirar').onclick = () => executar(ator, 'virado');
$('#bBola').onclick = () => executar(ator, 'bola');
$('#bMusica').onclick = () => executar(ator, 'dancar');
$('#bBarulho').onclick = () => executar(ator, 'som');
let vozLigada = true;
$('#bVoz').onclick = () => { vozLigada = !vozLigada; for (const a of [ator, ator2]) if (a) { a.voz.ligada = vozLigada; a.voz.sons = vozLigada; if (!vozLigada) a.voz.calar(); } $('#bVoz').textContent = vozLigada ? '🔊 Voz' : '🔇 Mudo'; };
$('#bFotoCena').onclick = async () => { M.renderer.render(M.cena, M.camera); const url = M.renderer.domElement.toDataURL('image/png'); try { const r = await api('/api/salvar', { caminho: `fotos/cena_${Date.now()}.png`, base64: url }); log('imagem salva: ' + r.salvo); } catch (e) { log('erro ao salvar: ' + e.message); } };
function notaUltima(n) {
  if (!ultimaAcaoEp) { log('nada para avaliar ainda'); return; }
  aprendiz.nota(ultimaAcaoEp.ep, n, n > 0.5 ? 'gostei' : 'não gostei', 'douglas_feedback');
  const a = ultimaAcaoEp.ator; a.emocao.evento(n > 0.5 ? 'elogio' : 'xingamento', 0.5); a.expr(n > 0.5 ? 'orgulhoso' : 'envergonhado', 1.5); a.voz.bipes(n > 0.5 ? 'feliz' : 'triste');
  log(`nota ${n > 0.5 ? '👍' : '👎'} em ${ultimaAcaoEp.ep.acao}`); ultimaAcaoEp = null;
}
$('#bGostei').onclick = () => notaUltima(1); $('#bNaoGostei').onclick = () => notaUltima(0);

// ------------------------------------------------------------ guardar estado
let cargaEstadoOK = false;
const statusEstado = msg => { const el = $('#stEstado'); if (el) el.textContent = msg; };
function guardarEstadoAtor(a) { try { if (!a.identidadeId) restaurarIdentidade(a,vincularIdentidade(identidades,a.R.id,a.lugarPersistente||'principal'),PERSONALIDADES); capturarIdentidade(identidades,a,PERSONALIDADES); guardarAtor(estadoSalvo,a); return true; } catch (e) { statusEstado('estado: erro ao capturar'); log('erro de estado: '+e.message); return false; } }
const gravarEstadoSerial = gravadorSerial(async estado => {
  const r = await api('/api/estado/gravar', { slot:'estado', estado });
  if (r?.erro || r?.ok === false) throw Error(r.erro || 'gravação recusada');
});
async function guardarTudo() {
  if (!cargaEstadoOK) return false;
  for (const a of [ator, ator2]) if (a && !guardarEstadoAtor(a)) return false;
  try {
    statusEstado('estado: salvando…');
    await gravarEstadoSerial({versao:1,robos:estadoSalvo,identidades:exportarRegistro(identidades),ultimo:ator?.R.id,quando:new Date().toISOString()});
    statusEstado('estado: salvo'); return true;
  } catch (e) { statusEstado('estado: falha ao salvar'); log('erro ao salvar estado: '+e.message); return false; }
}
setInterval(guardarTudo,15000);
window.addEventListener('beforeunload',guardarTudo);

// ------------------------------------------------------------ laço principal
let ultimo = performance.now(), quadros = 0, tFps = performance.now();
function redimensionar() {
  const el = $('#cena'); const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
  M.renderer.setSize(w, h, false); M.camera.aspect = w / h; M.camera.updateProjectionMatrix();
  for (const f of ponte.aoRedimensionar) f(w, h);
  if (ponte.visivel) desenharCena();
}
new ResizeObserver(redimensionar).observe($('#cena'));
function desenharCena() {
  const alt = ponte.alternativa;
  if (alt && alt.camera.isPerspectiveCamera) { const a = M.camera.aspect; if (alt.camera.aspect !== a) { alt.camera.aspect = a; alt.camera.updateProjectionMatrix(); } }
  M.renderer.render(alt ? alt.cena : M.cena, alt ? alt.camera : M.camera);
}
function laco(agora) {
  requestAnimationFrame(laco);
  const dt = Math.max(0, Math.min(0.1, (agora - ultimo) / 1000)); ultimo = agora;
  if (!ponte.visivel && !FOTO) { if (agora - tFps > 1000) { quadros = 0; tFps = agora; $('#stFps').textContent = 'cena parada'; } return; }
  if (velha && ator.R !== velha.a.R) velha = null;
  if (oficinas.ativo) oficinas.tick(dt, agora); else oficinas.ocultar();
  for (const a of [ator, ator2]) if (a) a.tick(dt, agora);
  // ociosidade: depois de 40 s sem nada, ele se entretém (proatividade)
  if (ator && ponte.proativo && !ponte.alternativa && !ator.ocupado && !FOTO && agora - ator.ultimaInteracao > 40000 && !ator.estado.dormindo) { ator.ultimaInteracao = agora; executar(ator, ator.R.capacidades.some(c => c[0] === 'tedio') ? 'tedio' : 'som', { semEpisodio: true, origem: 'simulacao_propria' }); }
  // bola rola com atrito e quica nas bordas
  if (extras.bola && extras.bola.visible) {
    const b = extras.bola, v = b.userData.vel;
    const prox = passoBola({x:b.position.x,z:b.position.z,vx:v.x,vz:v.z},dt,MESA);
    b.position.x=prox.x;b.position.z=prox.z;v.x=prox.vx;v.z=prox.vz;
    b.rotation.x += v.z * dt / 16; b.rotation.z -= v.x * dt / 16;
  }
  if (extras.bolo && extras.bolo.userData.apagada) { extras.bolo.userData.chama.visible = false; extras.bolo.userData.luz.intensity = 0; }
  if (seguir && agora < seguir.ate && mouseMesa) {
    const a = seguir.a, dx = mouseMesa.x - a.pos.x, dz = mouseMesa.z - a.pos.y;
    for (const ro of a.R.rostos) { ro.alvo.olharX = THREE.MathUtils.clamp((dx * Math.cos(a.ang) - dz * Math.sin(a.ang)) / 200, -1, 1); }
    a.j('cabeca_giro', THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan2(dx, dz) - a.ang), -45, 45)); a.j('pescoco_giro', THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan2(dx, dz) - a.ang), -90, 90));
    if (seguir.andar && Math.hypot(dx, dz) > 120 && !a.alvo) a.alvo = new THREE.Vector2(mouseMesa.x, mouseMesa.z);
  } else if (seguir) { seguir = null; }
  for (const f of ponte.aoQuadro) f(dt, agora);
  if (ponte.alternativa) ponte.alternativa.controles?.update(); else M.controles.update();
  M.renderer.setScissorTest(false); M.renderer.setViewport(0, 0, M.renderer.domElement.width / M.renderer.getPixelRatio(), M.renderer.domElement.height / M.renderer.getPixelRatio());
  desenharCena();
  if (!ponte.alternativa && visaoRobo && agora < visaoRobo.ate) {   // janelinha com a visão do robô
    const W = M.renderer.domElement.width / M.renderer.getPixelRatio(), H = M.renderer.domElement.height / M.renderer.getPixelRatio();
    const w = Math.round(W * 0.34), h = Math.round(w * 0.62);
    M.renderer.setScissorTest(true); M.renderer.setScissor(W - w - 14, H - h - 60, w, h); M.renderer.setViewport(W - w - 14, H - h - 60, w, h);
    const c = camRobo(visaoRobo.a); c.aspect = w / h; c.updateProjectionMatrix(); M.renderer.render(M.cena, c); M.renderer.setScissorTest(false);
  } else visaoRobo = null;
  quadros++; if (agora - tFps > 1000) { $('#stFps').textContent = `${quadros} qps`; window.__qps = quadros; quadros = 0; tFps = agora; if (ator) $('#hudEmocao').textContent = `${NOMES_PT[ator.exprAtual] || ator.exprAtual || 'neutro'} · ${ator.emocao.rotulo().nome}`; atualizarEmocoesPainel(); }
}
function atualizarEmocoesPainel() {
  if (abaAtual !== 'emocoes' || !ator || !$('#eixo0')) return;
  ator.emocao.ponto.forEach((v, i) => { $('#eixo' + i).style.width = `${(v + 1) * 50}%`; });
  for (const [n, v] of Object.entries(ator.emocao.imp)) { const el = $('#imp_' + n); if (el) el.style.width = `${v * 100}%`; }
  $('#estadoTxt').textContent = ator.emocao.explicar();
}
// soprar a vela: clicar no bolo
tela3d.addEventListener('click', ev => {
  if (!API.esperaVela || !extras.bolo) return;
  const r = M.renderer.domElement.getBoundingClientRect(); ponteiro.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ponteiro, M.camera); if (ray.intersectObject(extras.bolo, true).length) { extras.bolo.userData.apagada = true; const a = API.esperaVela.ator; API.esperaVela = null; a.emocao.evento('aniversario'); a.falar('Eeeee! Parabéns! Que seu desejo se realize!', 'muito_feliz'); }
});

// ------------------------------------------------------------ início
(async function iniciar() {
  try { const r = await api('/api/estado/ler', { slot: 'estado' }); if (!r || r.erro || r.ok === false) throw Error(r?.erro || 'leitura recusada'); estadoSalvo = importarEstados(r.estado?.robos); identidades = novoRegistro(r.estado?.identidades); if (!PARAM.get('robo') && CATALOGO.some(c => c.id === r.estado?.ultimo)) PARAM.set('robo', r.estado.ultimo); cargaEstadoOK = true; statusEstado('estado: carregado'); } catch (e) { statusEstado('estado: leitura falhou; gravação bloqueada'); log('erro ao ler estado: '+e.message); }
  const ok = await aprendiz.carregar();
  $('#pillAprende').textContent = ok ? 'aprendizado: grafo ligado' : 'aprendizado: só na memória';
  $('#stGep').textContent = ok ? 'aprendizado: ligado' : 'aprendizado: fora do ar';
  escolherRobo(PARAM.get('robo') || 'emo');
  if (PARAM.get('modo')) { modoVista = PARAM.get('modo'); fatorExplode = 1; marcarVista(); aplicarVista(); }
  if (PARAM.get('expr')) ator.expr(PARAM.get('expr'), 3600);
  // ?pose=braco_e:105,braco_d:12 — põe as juntas já na posição (galeria original × réplica: a pose tem de ser igual à da foto)
  if (PARAM.get('pose')) for (const par of PARAM.get('pose').split(',')) {
    const [nome, graus] = par.split(':'), J = ator.R.juntas[nome];
    if (ator.j(nome, +graus)) J.valor = J.alvo; // usa a mesma validação dos controles de juntas
  }
  setTimeout(() => { if (ator) $('#stVoz').textContent = ator.voz.temVoz() ? `voz: ${ator.voz.vozPt.name}` : 'voz: bipes (sem voz pt-BR)'; }, 1500);
  redimensionar(); requestAnimationFrame(laco);
  esperarModelos().then(ok => setTimeout(() => { if (PARAM.get('modo')) aplicarVista(); window.__pronto = ok; window.__erroModelos = ok ? null : 'Tempo limite no carregamento de modelos'; }, FOTO ? 1500 : 0));
  window.__app = { oficinas, conversarCom, colocarRoboPronto, enquadrar, aplicarVista, log, balao, guardarTudo, api, gerarManual, esperarModelos, renderPainel, conferirSTLAscii, dimensoesEnquadramento, extras, PERSONALIDADES,
    get modoVista() { return modoVista; }, set modoVista(v) { modoVista = v; marcarVista(); }, get fatorExplode() { return fatorExplode; }, set fatorExplode(v) { fatorExplode = v; },
    get passoMontagem() { return passoMontagem; }, set passoMontagem(v) { passoMontagem = v; }, get destaque() { return destaque; }, set destaque(v) { destaque = v; }, get aba() { return abaAtual; }, get criador() { return criador; }, get vozLigada() { return vozLigada; }, get placa() { return placa; },
    get ator() { return ator; }, get ator2() { return ator2; }, executar, escolherRobo, irPara, API, aprendiz, contarPecas, M, colocarSegundo, tirarSegundo, estadoCarregado: cargaEstadoOK };
  if (!FOTO) import('./estudio/estudio.js').then(m => m.iniciar(window.__app, PARAM)).catch(e => { console.error(e); (window.__erros ||= []).push('estudio: ' + e.message); });
  // ?teste=capacidades: roda todas as capacidades dos robôs e salva SAIDA\testes\capacidades.json.
  // Não grava nada no grafo (os pedidos /api/gep do teste são descartados) para não sujar o aprendizado do doug.
  if (PARAM.get('teste') === 'capacidades') {
    const fetchOrig = window.fetch.bind(window);
    window.fetch = (u, o) => (String(u).includes('/api/gep') ? Promise.resolve(new Response('{"ok":true,"teste":true}', { headers: { 'Content-Type': 'application/json' } })) : fetchOrig(u, o));
    await esperarModelos();
    const { ACOES: AC } = await import('./acoes.js');
    const r = { inicio: new Date().toISOString(), robos: {}, total: 0, erros: [], semAcao: [] };
    const so = PARAM.get('robos') ? PARAM.get('robos').split(',') : CATALOGO.map(c => c.id);
    for (const id of so) {
      await escolherRobo(id); await esperarModelos();
      const caps = ator.R.capacidades || []; r.robos[id] = { capacidades: caps.length, erros: 0, pecas: ator.R.pecas.length };
      for (const [c] of caps) {
        r.total++;
        if (!AC[c]) { r.semAcao.push(`${id}/${c}`); continue; }
        const antes = (window.__erros || []).length;
        let temporizador;
        const alvo = ator;
        const terminou = await Promise.race([executar(alvo, c).then(() => true), new Promise(ok => { temporizador = setTimeout(() => ok(false), 8000); })]).finally(() => clearTimeout(temporizador));
        if (!terminou) { alvo.cancelar(); r.erros.push(`${id}/${c}: tempo limite`); r.robos[id].erros++; }
        await new Promise(ok => setTimeout(ok, 200));
        const novos = (window.__erros || []).slice(antes);
        if (novos.length) { r.erros.push(...novos); r.robos[id].erros += novos.length; }
      }
    }
    r.fim = new Date().toISOString();
    await api('/api/salvar', { caminho: 'testes/capacidades.json', texto: JSON.stringify(r, null, 1) }).catch(e => console.error(e));
    window.__testeFeito = r;
  }
})();
