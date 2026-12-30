// correcoes.js: leva o robô para a oficina mecânica (conferir e corrigir sozinho) e aplica nele o que ela devolveu.
// As correções que vêm com o programa ficam em modelos/corrigido; as feitas aqui ficam em DADOS/oficina e valem no lugar delas.
import * as THREE from 'three';
import { mat, cilindro, pendentes } from '/nucleo/pecas.js';

const b64 = u => { let s = ''; const b = new Uint8Array(u.buffer, u.byteOffset, u.byteLength); for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
export const pedir = async (rota, d) => { const r = await fetch('/api/oficina/' + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }), j = await r.json(); if (j.erro) throw Error(String(j.erro).replace(/^\w+Error: /, '')); return j; };
const naoGira = (n, j) => j.virtual || /balan[çc]o do corpo|corpo inteiro|respira/i.test(j.rotulo || '') || /^balanco$/.test(n);   // movimento do corpo todo não é junta com eixo

// peças em mm no sistema do robô, com as juntas no zero
export function exportar(R) {
  const antes = Object.values(R.juntas).map(j => [j, j.obj.rotation[j.eixo]]); for (const [j] of antes) j.obj.rotation[j.eixo] = j.base || 0; R.grupo.updateMatrixWorld(true);
  const inv = R.grupo.matrixWorld.clone().invert(), js = [], de = new Map(), G = 180 / Math.PI, donos = new Set(R.pecas), P = [];
  for (const [n, j] of Object.entries(R.juntas)) if (!naoGira(n, j)) { de.set(j.obj, n); js.push([n, j.obj, j.eixo, j.min * G, j.max * G, false, j.rotulo]); }
  (R.rodas || []).forEach((g, i) => { const o = g.obj || g; if (!de.has(o)) { de.set(o, 'roda_' + i); js.push(['roda_' + i, o, 'x', -180, 180, true, 'roda']); } });
  const dono = o => { while (o) { if (de.has(o)) return de.get(o); o = o.parent; } return null; };
  const juntas = js.map(([n, o, e, a, b, r, t]) => { const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), q = new THREE.Vector3().setFromMatrixPosition(m), v = new THREE.Vector3(+(e === 'x'), +(e === 'y'), +(e === 'z')).transformDirection(m); return { nome: n, ponto: q.toArray(), eixo: v.toArray(), min: a, max: b, pai: dono(o.parent), roda: r, rotulo: t }; });
  // peça que acompanha uma junta por barra ou engrenagem (paralelogramo): anda com ela sem estar presa nela
  const lugar = () => { R.grupo.updateMatrixWorld(true); const i = R.grupo.matrixWorld.clone().invert(); return R.pecas.map(o => new THREE.Matrix4().multiplyMatrices(i, o.matrixWorld)); }, em0 = lugar(), acomp = R.pecas.map(() => []), sob = (n, a) => { while (n) { if (n === a) return true; n = juntas.find(j => j.nome === n)?.pai; } return false; };
  for (const [n, o, e, a, b, rd] of js) {
    if (rd) continue; const z = o.rotation[e], g = (Math.abs(b) > Math.abs(a) ? b : a) / G * 0.6, J = juntas.find(j => j.nome === n), p = new THREE.Vector3(...J.ponto); o.rotation[e] = z + g; const em = lugar(); o.rotation[e] = z;
    const gira = new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...J.eixo), g)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
    em.forEach((m, i) => { const q = sob(dono(R.pecas[i]), n) ? new THREE.Matrix4().multiplyMatrices(gira, em0[i]) : em0[i]; if (m.elements.some((v, k) => Math.abs(v - q.elements[k]) > (k > 11 ? 0.05 : 0.002))) acomp[i].push(n); });
  }
  R.grupo.updateMatrixWorld(true);
  R.pecas.forEach((o, ip) => {
    const pc = o.userData.peca, vs = [], fs = [], malhas = []; let n = 0, nm = 0, tecido = false; if (pc.acessorio) return;
    const anda = x => {
      if (x !== o && donos.has(x)) return; if (x.userData.pelo) tecido = true; const im = x.isMesh ? nm++ : -1;
      if (x.isMesh && x.visible && !/^(Plane|Circle)/.test(x.geometry.type) && !x.userData.pelo && !x.isInstancedMesh) {
        const g = x.geometry, a = g.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld), v = new THREE.Vector3(), q = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; }
        const neg = m.determinant() < 0, ix = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: a.count }, (_, i) => i); if (neg) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < ix.length; i++) ix[i] += n;
        vs.push(q); fs.push(ix); malhas.push({ i: im, nv: a.count, nf: ix.length / 3, inv: m.clone().invert().toArray(), neg }); n += a.count;
      }
      x.children.forEach(anda);
    }; anda(o); if (!n) return;
    const V = new Float32Array(n * 3), F = new Uint32Array(fs.reduce((s, f) => s + f.length, 0)); let i = 0, k = 0; for (const v of vs) { V.set(v, i); i += v.length; } for (const f of fs) { F.set(f, k); k += f.length; }
    P.push({ ip, malhas, passo: pc.passo, nome: pc.nome, categoria: pc.categoria, classe: pc.classe || null, conjunto: pc.conjunto || null, imprimivel: pc.imprimivel, tecido, acompanha: acomp[ip], junta: dono(o), v: b64(V), f: b64(F) });
  });
  for (const [j, v] of antes) j.obj.rotation[j.eixo] = v; R.grupo.updateMatrixWorld(true);
  return { juntas, pecas: P, ignorar: R.ignorar || [] };
}
function geometria(u) {
  const q = new Uint16Array(de64(u.v)), v = new Float32Array(q.length), g = new THREE.BufferGeometry(); for (let i = 0; i < q.length; i++) v[i] = q[i] * u.g + u.o[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(new THREE.BufferAttribute(u.l ? new Uint32Array(de64(u.i)) : new Uint16Array(de64(u.i)), 1)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
export async function aplicar(R, id, add) {
  if (pendentes.soDados) return; pendentes.n++;
  try {
    const c = await pedir('ler', { robo: id }), cargas = []; if (!c.trocas) return; const donos = new Set(R.pecas), malhas = new Map(), G = Math.PI / 180;
    R.grupo.traverse(o => { if (o.userData.carga) cargas.push(o.userData.carga); }); await Promise.all(cargas);
    const lista = o => { if (!malhas.has(o)) { const r = [], anda = x => { if (x !== o && donos.has(x)) return; if (x.isMesh) r.push(x); x.children.forEach(anda); }; anda(o); malhas.set(o, r); } return malhas.get(o); }, certa = (ip, n) => { const o = R.pecas[ip]; if (o?.userData.peca.nome === n) return o; console.warn('correção fora de ordem:', id, n); return null; };
    // lugares novos: medidos com as juntas no zero
    const zero = Object.values(R.juntas).map(j => [j, j.obj.rotation[j.eixo]]); for (const [j] of zero) j.obj.rotation[j.eixo] = j.base || 0; R.grupo.updateMatrixWorld(true); const W = R.grupo.matrixWorld.clone(), Wi = W.clone().invert();
    const minhas = {}, noDono = (obj, n) => { if (minhas[n]) return minhas[n]; const r = /^roda_(\d+)$/.exec(n || ''); return n == null ? null : r ? R.rodas[+r[1]].obj || R.rodas[+r[1]] : R.juntas[n]?.obj; };
    for (const k of c.juntas || []) {   // roda dentada que girava em volta do ponto errado ganha o eixo dela
      const de = noDono(null, k.de), g = new THREE.Group(); if (!de) continue; de.parent.add(g); g.quaternion.copy(de.quaternion); g.position.copy(de.parent.worldToLocal(new THREE.Vector3(...k.ponto).applyMatrix4(W))); g.updateMatrixWorld(true);
      for (const ip of k.pecas) if (R.pecas[ip]) R.pecas[ip].userData.oficinaEixo = g; minhas[k.nome] = g;
      if(id==='walle'){
        // O suporte da corrente e o motor permanecem no chassi. As duas catracas giram em eixos distintos.
        de.userData.suporte=true;
        g.userData.raioRoda=12;
        g.userData.relacao=k.pecas.some(ip=>/Engrenagem 24/.test(R.pecas[ip]?.userData.peca.nome))?-.5:1;
      }
      R.rodas.push(g);
    }
    for (const [ip, m] of Object.entries(c.mudancas || {})) { const o = certa(+ip, m.nome); if (!o) continue; if (m.solta) R.corpo.attach(o); const w = new THREE.Matrix4().multiplyMatrices(W, new THREE.Matrix4().set(...m.m)).multiply(Wi).multiply(o.matrixWorld); w.premultiply(o.parent.matrixWorld.clone().invert()).decompose(o.position, o.quaternion, o.scale); o.userData.posMontada = o.position.clone(); o.updateMatrixWorld(true); }
    R.pecas.forEach(o => { const g = o.userData.oficinaEixo; if (g) { g.attach(o); o.userData.posMontada = o.position.clone(); o.updateMatrixWorld(true); } });
    for (const u of c.trocas) { const o = certa(u.p, u.n), m = o && lista(o)[u.m]; if (!m) continue; const velha = m.geometry, nova = geometria(u); for (const x of lista(o)) if (x.geometry === velha) x.geometry = nova; }   // os fios do pelo usam a mesma forma da casca
    for (const u of c.novas || []) {   // peça que a oficina criou: já vem no sistema do robô
      const g = new THREE.Group(), m = new THREE.Mesh(geometria(u), mat(0x33373c, { rugosidade: 0.55 })), pai = noDono(null, u.junta) || R.corpo; m.castShadow = m.receiveShadow = true; g.add(m); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(pai.matrixWorld.clone().invert(), W));
      add(R, g, pai, 2, { nome: u.n, imprimivel: true, material: 'PLA preto', categoria: 'estrutura', classe: 'estrutura', oficina: true, spec: 'desenhado pela oficina mecânica do programa', explode: [0, 0, 0] });
    }
    for (const k of c.eixos || []) {
      const rd = /^roda_/.test(k.junta), obj = noDono(null, k.junta); if (!obj) continue; const ej = rd ? 'x' : R.juntas[k.junta].eixo;
      const m = cilindro(k.r, k.r, k.ate - k.de, mat(0xc9cdd2, { metal: 0.9, rugosidade: 0.25 }), 40), g = new THREE.Group(); if (ej === 'x') m.rotation.z = Math.PI / 2; else if (ej === 'z') m.rotation.x = Math.PI / 2; g.add(m); g.position[ej] = (k.de + k.ate) / 2;
      add(R, g, obj, 2, { nome: k.nome, categoria: 'mecanica', classe: 'mecanismo', oficina: true, material: `aço Ø${2 * k.r} mm`, spec: `${(k.ate - k.de).toFixed(0)} mm; preso na peça que gira, com 0,3 mm de folga no furo da outra`, explode: [0, 0, 0] });
    }
    for (const [n, [a, b]] of Object.entries(c.limites || {})) { const j = R.juntas[n]; if (j) { j.min = Math.max(j.min, a * G); j.max = Math.min(j.max, b * G); } }
    for (const [j, v] of zero) j.obj.rotation[j.eixo] = Math.min(Math.max(v, j.min), j.max); R.correcao = c;
  } catch (e) { console.warn('oficina mecânica', id, e.message); } finally { pendentes.n--; }
}
