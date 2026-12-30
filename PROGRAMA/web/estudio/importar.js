// importar.js: STL, OBJ, STEP, URDF, projeto .rf e fichas JSON. Cada arquivo vira um projeto novo; nada do que existe é trocado.
import * as THREE from 'three';
import { avisar, salvar, novoId, arquivoSeguro, esc, janela, $, api } from './base.js';
import * as PJ from './projeto.js';
import { novoRobo, junta, add } from '../robos.js';
import { mat } from '/nucleo/pecas.js';
import { stlBinario } from './engenharia.js';
import { E } from './nucleo.js';
import { conjunto, inspecionarArquivo, MAX_PREVIEW_TRI } from './estudos-core.js';

export function lerSTL(buf) {
  const d = new DataView(buf), n = buf.byteLength >= 84 ? d.getUint32(80, true) : -1;
  if (n > 0 && buf.byteLength === 84 + n * 50) { const p = new Float32Array(n * 9); let o = 84, k = 0; for (let i = 0; i < n; i++) { o += 12; for (let j = 0; j < 9; j++) { p[k++] = d.getFloat32(o, true); o += 4; } o += 2; } return p; }
  const t = new TextDecoder().decode(buf), p = []; for (const m of t.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) p.push(+m[1], +m[2], +m[3]); if (!p.length || p.length % 9 || p.some(x => !Number.isFinite(x))) throw Error('STL incompleto ou danificado'); return Float32Array.from(p);
}
export function lerOBJ(txt) { const v = [], p = []; for (const l of txt.split(/\r?\n/)) { const c = l.trim().split(/\s+/); if (c[0] === 'v') v.push([+c[1], +c[2], +c[3]]); else if (c[0] === 'f') { const f = c.slice(1).map(s => { const i = parseInt(s, 10); return v[i < 0 ? v.length + i : i - 1]; }); if (f.some(x => !x)) throw Error('OBJ com face apontando para vértice que não existe'); for (let i = 1; i + 1 < f.length; i++) p.push(...f[0], ...f[i], ...f[i + 1]); } } if (!p.length) throw Error('OBJ sem faces'); return Float32Array.from(p); }
let occt = null;
async function lerSTEP(buf) {
  if (!occt) { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'estudio/terceiros/occt-import-js.js'; s.onload = ok; s.onerror = () => no(Error('leitor de STEP não encontrado')); document.head.append(s); }); occt = await window.occtimportjs({ locateFile: f => 'estudio/terceiros/' + f }); }
  const r = occt.ReadStepFile(new Uint8Array(buf), { linearUnit: 'millimeter', linearDeflectionType: 'bounding_box_ratio', linearDeflection: 0.001, angularDeflection: 0.4 }); if (!r.success || !r.meshes.length) throw Error('o STEP não tem sólidos que dê para ler');
  return r.meshes.map((m, i) => { const p = m.attributes.position.array, ix = m.index.array, o = new Float32Array(ix.length * 3); for (let k = 0; k < ix.length; k++) for (let j = 0; j < 3; j++) o[k * 3 + j] = p[ix[k] * 3 + j]; return { nome: m.name || 'Sólido ' + (i + 1), pos: o, cor: m.color ? new THREE.Color(...m.color).getHexString() : null }; });
}
const caixaDe = ps => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (const p of ps) for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.set(p[i], p[i + 1], p[i + 2])); return b; };
export function lerURDF(txt) {
  const x = new DOMParser().parseFromString(txt, 'text/xml'); if (x.querySelector('parsererror') || !x.querySelector('robot')) throw Error('URDF inválido'); const nums = s => (s || '0 0 0').trim().split(/\s+/).map(Number), og = e => { const o = e?.querySelector(':scope > origin'); return { xyz: nums(o?.getAttribute('xyz')).map(v => v * 1000), rpy: nums(o?.getAttribute('rpy')) }; };
  const links = [...x.querySelectorAll('robot > link')].map(l => ({ nome: l.getAttribute('name'), massa: +(l.querySelector('inertial > mass')?.getAttribute('value') || 0) * 1000, vis: [...l.querySelectorAll(':scope > visual')].map(v => { const g = v.querySelector('geometry')?.firstElementChild, r = { ...og(v), tipo: g?.tagName }; if (!g) return null; if (g.tagName === 'box') r.dim = nums(g.getAttribute('size')).map(v => v * 1000); else if (g.tagName === 'cylinder') r.dim = [+g.getAttribute('radius') * 1000, +g.getAttribute('length') * 1000]; else if (g.tagName === 'sphere') r.dim = [+g.getAttribute('radius') * 1000]; else if (g.tagName === 'mesh') { r.arquivo = g.getAttribute('filename').split(/[\\/]/).pop(); r.escala = nums(g.getAttribute('scale') || '1 1 1').map(v => v * 1000); } return r; }).filter(Boolean) }));
  const juntas = [...x.querySelectorAll('robot > joint')].map(j => ({ nome: j.getAttribute('name'), tipo: j.getAttribute('type'), pai: j.querySelector('parent')?.getAttribute('link'), filho: j.querySelector('child')?.getAttribute('link'), ...og(j), eixo: nums(j.querySelector('axis')?.getAttribute('xyz') || '1 0 0'), min: +(j.querySelector('limit')?.getAttribute('lower') || -Math.PI), max: +(j.querySelector('limit')?.getAttribute('upper') || Math.PI) }));
  if (!links.length) throw Error('URDF sem peças (link)'); return { nome: x.querySelector('robot').getAttribute('name') || 'robô', links, juntas };
}
// monta o robô de um projeto importado
export async function roboImportado(p) {
  const I = p.importado, R = novoRobo('meu_' + p.id, { nome: p.nome, fabricante: 'arquivo importado', tipo: 'criado', medidas: { ...(I.medidas || { l: 100, p: 100, a: 100 }), peso: I.massa || 0, fonte: 'medido no arquivo importado' }, locomocao: 'fixo', estiloRosto: 'emo', voz: 'emo', personalidade: 'brincalhao', resumo: I.estudo ? 'Estudo de geometria estática; posição relativa, juntas, montagem, materiais e fabricação não validados.' : 'Projeto importado de ' + I.origem + '.', capacidades: [], passos: I.malhas.map(m => [m.nome, I.estudo ? 'Geometria de referência, não homologada para fabricação.' : 'Peça importada.']) });
  const geo = async m => { const r = await fetch('/saida/' + m.arquivo); if (!r.ok) throw Error('a malha ' + m.nome + ' não está mais na pasta SAIDA'); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(lerSTL(await r.arrayBuffer()), 3)); g.computeVertexNormals(); return g; };
  const malha = (g, cor) => new THREE.Mesh(g, mat(cor ? parseInt(cor, 16) : 0xb9c8d2, { rugosidade: 0.5, duplo: true }));
  if (I.urdf) {
    const base = new THREE.Group(); base.rotation.x = -Math.PI / 2; R.corpo.add(base); const nos = {}, U = I.urdf, filhos = new Set(U.juntas.map(j => j.filho)); for (const l of U.links) if (!filhos.has(l.nome)) { nos[l.nome] = new THREE.Group(); base.add(nos[l.nome]); }
    let falta = [...U.juntas], g = 0; while (falta.length && g++ < 500) { const j = falta.shift(); if (!nos[j.pai]) { falta.push(j); continue; } const o = new THREE.Group(); o.position.set(...j.xyz); o.rotation.set(...j.rpy, 'ZYX'); nos[j.pai].add(o); const k = j.eixo.map(Math.abs), ax = k[0] >= k[1] && k[0] >= k[2] ? 'x' : k[1] >= k[2] ? 'y' : 'z'; if (/revolute|continuous/.test(j.tipo)) { const n = arquivoSeguro(j.nome).toLowerCase(); junta(R, n, o, 0, 0, 0, ax, j.min * 57.2958, j.max * 57.2958, 180, j.nome); if (j.eixo['xyz'.indexOf(ax)] < 0) R.juntas[n].sinal = -1; nos[j.filho] = R.juntas[n].obj; } else nos[j.filho] = o; }
    for (const l of U.links) for (const [i, v] of l.vis.entries()) { let ms; if (v.tipo === 'box') ms = new THREE.Mesh(new THREE.BoxGeometry(...v.dim), mat(0xb9c8d2)); else if (v.tipo === 'cylinder') { ms = new THREE.Mesh(new THREE.CylinderGeometry(v.dim[0], v.dim[0], v.dim[1], 32).rotateX(Math.PI / 2), mat(0xb9c8d2)); } else if (v.tipo === 'sphere') ms = new THREE.Mesh(new THREE.SphereGeometry(v.dim[0], 24, 16), mat(0xb9c8d2)); else { const m = I.malhas.find(m => m.ref === v.arquivo); if (!m) continue; ms = malha(await geo(m)); ms.scale.set(...v.escala); } const gr = new THREE.Group(); gr.add(ms); gr.position.set(...v.xyz); gr.rotation.set(...v.rpy, 'ZYX'); add(R, gr, nos[l.nome] || base, 1, { nome: l.nome + (i ? ' ' + (i + 1) : ''), imprimivel: v.tipo === 'mesh', material: 'PLA', explode: [0, 20, 0] }); }
  } else for (const [i, m] of I.malhas.entries()) { const g = await geo(m), o = malha(g, m.cor), gr = new THREE.Group(); if (I.zParaCima) o.rotation.x = -Math.PI / 2; gr.add(o); const an = i / I.malhas.length * 6.283; add(R, gr, R.corpo, i + 1, { nome: m.nome, imprimivel: !I.estudo, material: I.estudo ? 'não informado' : 'PLA', explode: I.malhas.length > 1 ? [Math.cos(an) * 40, 10, Math.sin(an) * 40] : [0, 0, 0] }); }
  R.grupo.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(R.corpo); if (!b.isEmpty()) { const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); R.corpo.position.set(-c.x, -b.min.y, -c.z); Object.assign(R.medidas, { l: Math.round(s.x), p: Math.round(s.z), a: Math.round(s.y) }); }
  return R;
}
export async function importarArquivos(arqs) {
  if (!arqs.length) return; const ext = f => f.name.split('.').pop().toLowerCase(), nome = arqs[0].name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').slice(0, 70);
  try {
    const doc = arqs.find(f => ['rf', 'json'].includes(ext(f)));
    if (doc) {
      const t = await doc.text(); let j; try { j = JSON.parse(t); } catch { throw Error('o arquivo está danificado (JSON inválido)'); }
      if (j.formato === PJ.FORMATO) { const p = PJ.importarRF(t); await PJ.gravarProjeto(p); avisar('Projeto importado: ' + p.nome); return E.abrirNovo(p); }
      if (j.cabeca && j.locomocao) { const p = PJ.novoProjeto({ nome: j.nome || nome, receita: j, desc: 'Receita importada' }); await PJ.gravarProjeto(p); avisar('Receita importada: ' + p.nome); return E.abrirNovo(p); }
      throw Error('esse JSON não é um projeto nem uma receita da ROBOFICINA');
    }
    const ur = arqs.find(f => ext(f) === 'urdf'), id = novoId(), malhas = []; avisar('Lendo o arquivo…', 'ok', 2000);
    const guardar = async (n, pos, extra = {}) => { const idx = Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), c = `projetos/malhas/${id}_${malhas.length}.stl`, r = await salvar(c, stlBinario({ pos, idx }), true); if (!r) throw Error('não consegui guardar a malha'); malhas.push({ nome: n, arquivo: c, triangulos: idx.length / 3, ...extra }); };
    const posicoes = []; for (const f of arqs) { const e = ext(f); if (e === 'urdf') continue; let l; if (e === 'stl') l = [{ nome: f.name.replace(/\.stl$/i, ''), pos: lerSTL(await f.arrayBuffer()) }]; else if (e === 'obj') l = [{ nome: f.name.replace(/\.obj$/i, ''), pos: lerOBJ(await f.text()) }]; else if (e === 'step' || e === 'stp') l = await lerSTEP(await f.arrayBuffer()); else throw Error(`o formato .${e} não é aceito. Use STL, OBJ, STEP, URDF, .rf ou JSON`); for (const m of l) { posicoes.push(m.pos); await guardar(m.nome, m.pos, { ref: f.name, cor: m.cor }); } }
    if (ur) { const u = lerURDF(await ur.text()), faltam = [...new Set(u.links.flatMap(l => l.vis.filter(v => v.arquivo).map(v => v.arquivo)))].filter(a => !malhas.some(m => m.ref === a)); if (faltam.length) avisar(`O URDF usa ${faltam.length} malha(s) que não vieram junto: ${faltam.slice(0, 3).join(', ')}. Selecione o .urdf e as malhas na mesma vez.`, 'at', 9000); const p = PJ.novoProjeto({ id, nome: u.nome, importado: { origem: 'URDF', urdf: u, malhas, massa: Math.round(u.links.reduce((s, l) => s + l.massa, 0)) }, desc: 'Importado de URDF' }); await PJ.gravarProjeto(p); return E.abrirNovo(p); }
    const b = caixaDe(posicoes), s = b.getSize(new THREE.Vector3()), mx = Math.max(s.x, s.y, s.z);
    const op = await new Promise(res => { let r = null; const j = janela({ titulo: 'Conferir o arquivo importado', html: `<p>${malhas.length} peça(s), ${malhas.reduce((t, m) => t + m.triangulos, 0).toLocaleString('pt-BR')} triângulos. Tamanho lido: <b>${s.x.toFixed(1)} × ${s.y.toFixed(1)} × ${s.z.toFixed(1)}</b>.</p><label class="campo" style="margin-top:12px"><span>Unidade do arquivo</span><select id="un"><option value="1">milímetros</option><option value="10" >centímetros</option><option value="1000" ${mx < 2 ? 'selected' : ''}>metros</option><option value="25.4">polegadas</option></select></label><label class="ck"><input type="checkbox" id="zc" checked> O eixo Z do arquivo aponta para cima</label>`, botoes: [['Cancelar', 's', () => {}], ['Importar', '', c => { r = { k: +$('#un', c).value, z: $('#zc', c).checked }; }]], aoFechar: () => res(r) }); });
    if (!op) return; if (op.k !== 1) { const ps = posicoes.map(p => p.map(v => v * op.k)), ms = malhas.splice(0); for (const [i, p] of ps.entries()) await guardar(ms[i].nome, p, { ref: ms[i].ref, cor: ms[i].cor }); }
    const p = PJ.novoProjeto({ id, nome, importado: { origem: arqs.map(f => ext(f).toUpperCase())[0], malhas, zParaCima: op.z }, desc: 'Importado de ' + ext(arqs[0]).toUpperCase() }); await PJ.gravarProjeto(p); avisar('Importado: ' + nome); return E.abrirNovo(p);
  } catch (e) { avisar('Não consegui importar: ' + e.message, 'er'); }
}

// Somente o botão explícito do estudo usa este fluxo. Sem inferência de articulação.
// Preflight completo antes de gravar; arquivos únicos por ID; a ordem não define montagem.
export async function importarEstudoSTL(arqs,dados) {
  const c=conjunto(dados),k={mm:1,cm:10,m:1000,pol:25.4}[c.unidade];
  if(!k||c.triangulos>MAX_PREVIEW_TRI||arqs.length!==c.pecas.length)throw Error('Confirme unidade e limite de prévia');
  for(let i=0;i<arqs.length;i++){
    const m=await inspecionarArquivo(arqs[i]);if(m.sha256!==c.pecas[i].sha256||m.bytes!==c.pecas[i].bytes)throw Error('Arquivo difere do preflight');
  }
  const id=novoId(),malhas=[];
  for(let i=0;i<arqs.length;i++){
    // Reutiliza leitor e escrita STL nativos; nomes de saída não vêm de arquivo.
    const pos=lerSTL(await arqs[i].arrayBuffer());
    if(k!==1)for(let j=0;j<pos.length;j++)pos[j]*=k;
    if(pos.some(v=>!Number.isFinite(v)||Math.abs(v)>1e8))throw Error('Escala excede limite da geometria');
    const idx=Uint32Array.from({length:pos.length/3},(_,j)=>j);
    const arquivo='projetos/malhas/'+id+'_'+i+'.stl',r=await salvar(arquivo,stlBinario({pos,idx}),true);
    if(!r)throw Error('Falha ao salvar malha de estudo');
    malhas.push({nome:c.pecas[i].nome,arquivo,triangulos:c.pecas[i].triangulos,shaOrigem:c.pecas[i].sha256});
  }
  const p=PJ.novoProjeto({id,nome:c.nome+' — estudo',desc:'Referência geométrica privada (não homologada)',notas:'Unidade confirmada: '+c.unidade+'. Arranjo de peças não é montagem; sem inferir atuadores. '+c.licenca,importado:{origem:'STL de estudo',malhas,zParaCima:true,estudo:true,proveniencia:c}});
  if(!(await PJ.gravarProjeto(p)))throw Error('Projeto não gravado');
  return E.abrirNovo(p);
}
