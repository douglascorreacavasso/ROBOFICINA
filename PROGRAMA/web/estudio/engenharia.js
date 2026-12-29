// engenharia.js: contas mecânicas a partir das peças reais do robô (volume, massa, centro de massa, torque, choque entre peças).
import * as THREE from 'three';
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), G2 = 0.001;   // g·mm -> kg·cm ÷ 10000
export const DENS = { PLA: 1.24, PETG: 1.27, ABS: 1.04, TPU: 1.21, ASA: 1.07, PC: 1.2, RESINA: 1.15 };
export const densidade = m => { const k = Object.keys(DENS).find(k => new RegExp(k, 'i').test(m || '')); return DENS[k || 'PLA']; };
// volume com sinal de um objeto (mm³), na escala do mundo
export function volume(obj) {
  let s = 0; obj.updateWorldMatrix(true, true);
  obj.traverse(o => { if (!o.isMesh || o.userData.textura || !o.geometry?.attributes.position) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; let t = 0; for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, ix ? ix.getX(i) : i); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2); t += a.dot(v.copy(b).cross(c)); } s += Math.abs(t / 6 * o.matrixWorld.determinant()); });
  return s;
}
// massa típica (g) das peças compradas; as impressas usam volume × densidade
const TIPICA = [[/raspberry pi 5/i, 95], [/tela.*5"|1200×980/i, 130], [/celular/i, 190], [/MG996R/i, 55], [/EM3/i, 9], [/MG90S/i, 13.4], [/servo/i, 9], [/brushless/i, 45], [/N20/i, 10], [/placa principal/i, 9], [/XIAO/i, 4], [/câmera/i, 3], [/alto-falante/i, 5], [/bobina/i, 6], [/ímã/i, 0.4], [/parafuso|porca|arruela/i, 0.5]];
export function massas(R) {
  const l = R.pecas.map(o => { const extra = o.userData.peca.extra ? o.userData.peca.massa ?? -1 : null; const d = o.userData.peca, bx = new THREE.Box3().setFromObject(o), vol = volume(o), t = TIPICA.find(t => t[0].test(d.nome)); let m;
    if (d.categoria === 'bateria') { const mah = +(/(\d{1,2}\.\d{3}|\d{3,5})\s*mAh/.exec(d.spec)?.[1] || '800').replace('.', ''), cel = /7,4|2S/.test(d.spec) ? 2 : /11,1|3 células/.test(d.spec) ? 3 : 1; m = mah * cel * 0.021; }
    else m = t ? t[1] : d.imprimivel ? vol * densidade(d.material) / 1000 : Math.min(vol * 1.4 / 1000, 60);
    return { o, d, vol, m: extra > 0 ? extra : m, extra: extra != null, cen: bx.isEmpty() ? new THREE.Vector3() : bx.getCenter(new THREE.Vector3()) }; });
  const bruto = l.reduce((s, x) => s + (x.extra ? 0 : x.m), 0), mais = l.reduce((s, x) => s + (x.extra ? x.m : 0), 0), peso = R.medidas.peso || 0, k = peso && bruto ? peso / bruto : 1; l.forEach(x => { if (!x.extra) x.m *= k; });
  return { l, total: (peso || bruto) + mais, ajuste: k, estimado: !peso };
}
export function centroDeMassa(ms, filtro = null) { const r = new THREE.Vector3(); let t = 0; for (const x of ms.l) if (!filtro || filtro(x)) { r.addScaledVector(x.cen, x.m); t += x.m; } return { p: t ? r.divideScalar(t) : r, m: t }; }
const dentro = (o, pai) => { for (let p = o; p; p = p.parent) if (p === pai) return true; return false; };
const CAP = [[/MG996R/i, 9.4, 'MG996R'], [/EM3/i, 3, 'EM3'], [/MG90S/i, 1.8, 'MG90S'], [/SG90|MG90D|servo/i, 1.8, 'SG90'], [/N20/i, 1.5, 'N20']];
export function atuadorDa(R, nome) {
  const J = R.juntas[nome], cand = R.pecas.filter(o => o.userData.peca.categoria === 'motor'); let melhor = null, dm = 1e9; const pj = J.obj.getWorldPosition(new THREE.Vector3());
  for (const o of cand) { const d = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).distanceTo(pj); if (d < dm) { dm = d; melhor = o; } }
  const d = melhor && dm < 75 ? melhor.userData.peca : null, c = CAP.find(c => c[0].test((d?.spec || '') + ' ' + (d?.nome || ''))) || CAP[2]; const certo = !!d && /MG996R|MG90|EM3|SG90|N20/i.test(d.spec + ' ' + d.nome); return { certo, peca: d, modelo: d ? c[2] : 'sem servo próximo', cap: c[1], obj: d ? melhor : null };
}
// torque estático na pose atual e no pior ângulo (braço todo na horizontal). Perna: carrega metade do que está acima dela.
export function torques(R, ms) {
  const r = {}; for (const [n, J] of Object.entries(R.juntas)) {
    const w = J.obj.getWorldPosition(new THREE.Vector3()), e = new THREE.Vector3(J.eixo === 'x' ? 1 : 0, J.eixo === 'y' ? 1 : 0, J.eixo === 'z' ? 1 : 0).applyQuaternion(J.obj.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const perna = /quadril|tornozelo|perna|joelho|pata/.test(n) && R.locomocao === 'pernas'; let cm = centroDeMassa(ms, x => dentro(x.o, J.obj) !== perna), m = perna ? cm.m / 2 : cm.m;
    const d = cm.p.clone().sub(w); if (perna) { if (Math.abs(e.z) > 0.7) m = cm.m; else d.x = 0; } const f = new THREE.Vector3(0, -m, 0), atual = Math.abs(d.clone().cross(f).dot(e)) / 10000, h = d.clone().addScaledVector(e, -d.dot(e)).length(), pior = m * h * Math.hypot(e.x, e.z) / 10000, at = atuadorDa(R, n);
    r[n] = { atual, pior, massa: m, ...at, uso: at.cap ? (perna ? atual : pior) / at.cap : 0, vertical: Math.abs(e.y) > 0.95 };
  } return r;
}
// choque novo entre peças: compara a penetração das caixas orientadas com a da pose neutra (o que já encosta montado não conta)
function obb(o) { let m = null; o.traverse(k => { if (k.isMesh && !m && k.geometry?.attributes.position) m = k; }); if (!m) return null; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, s = bb.getSize(new THREE.Vector3()), e = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(); m.matrixWorld.decompose(p, q, e); const ax = ['x', 'y', 'z'].map(k => new THREE.Vector3(k === 'x' ? 1 : 0, k === 'y' ? 1 : 0, k === 'z' ? 1 : 0).applyQuaternion(q)); return { c: bb.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld), h: [s.x * e.x / 2, s.y * e.y / 2, s.z * e.z / 2].map(Math.abs), ax }; }
function penetra(A, B) { const d = B.c.clone().sub(A.c), eixos = [...A.ax, ...B.ax]; for (const x of A.ax) for (const y of B.ax) { const k = x.clone().cross(y); if (k.lengthSq() > 1e-4) eixos.push(k.normalize()); } let mn = 1e9; for (const e of eixos) { const ra = A.ax.reduce((s, x, i) => s + Math.abs(x.dot(e)) * A.h[i], 0), rb = B.ax.reduce((s, x, i) => s + Math.abs(x.dot(e)) * B.h[i], 0), g = ra + rb - Math.abs(d.dot(e)); if (g <= 0) return 0; mn = Math.min(mn, g); } return mn; }
export function preparaColisao(R) {
  const ps = R.pecas.filter(o => o.userData.peca.categoria === 'casca' && o.userData.peca.imprimivel), dono = o => { for (let p = o.parent; p; p = p.parent) for (const [n, J] of Object.entries(R.juntas)) if (J.obj === p) return n; return null; };
  const grupos = ps.map(o => ({ o, j: dono(o) })), pares = []; for (let i = 0; i < grupos.length; i++) for (let k = i + 1; k < grupos.length; k++) if (grupos[i].j !== grupos[k].j) pares.push([grupos[i], grupos[k], 0]);
  const vals = Object.values(R.juntas).map(J => [J, J.obj.rotation[J.eixo]]); for (const [J] of vals) J.obj.rotation[J.eixo] = J.base; R.grupo.updateMatrixWorld(true); const cx = new Map(); const cb = o => { if (!cx.has(o)) cx.set(o, obb(o)); return cx.get(o); };
  for (const p of pares) { const A = cb(p[0].o), B = cb(p[1].o); p[2] = A && B ? penetra(A, B) : 0; } for (const [J, r] of vals) J.obj.rotation[J.eixo] = r; R.grupo.updateMatrixWorld(true);
  return () => { const cy = new Map(), g = o => { if (!cy.has(o)) cy.set(o, obb(o)); return cy.get(o); }; R.grupo.updateMatrixWorld(true); const r = []; for (const [A, B, n] of pares) { const x = g(A.o), y = g(B.o); if (!x || !y) continue; const p = penetra(x, y); if (p > n + 3) r.push({ a: A.o.userData.peca.nome, b: B.o.userData.peca.nome, junta: A.j || B.j, junta2: B.j || A.j, mm: p - n, p: x.c.clone().add(y.c).multiplyScalar(0.5), oa: A.o, ob: B.o }); } return r.sort((p, q) => q.mm - p.mm); };
}
// malha única da peça em coordenadas próprias: {pos: Float32Array, idx: Uint32Array}
export function malhaDe(obj) {
  const pos = [], idx = []; obj.updateWorldMatrix(true, true); const inv = obj.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  obj.traverse(o => { if (!o.isMesh || o.userData.textura || !o.geometry?.attributes.position) return; m.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, ix = o.geometry.index, base = pos.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); } const n = ix ? ix.count : p.count; for (let i = 0; i < n; i++) idx.push(base + (ix ? ix.getX(i) : i)); });
  return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
}
// STL binário a partir de {pos, idx}
export function stlBinario({ pos, idx }) { const n = idx.length / 3, d = new DataView(new ArrayBuffer(84 + n * 50)); new TextEncoder().encodeInto('ROBOFICINA mm', new Uint8Array(d.buffer)); d.setUint32(80, n, true); let o = 84; for (let i = 0; i < n; i++) { a.fromArray(pos, idx[i * 3] * 3); b.fromArray(pos, idx[i * 3 + 1] * 3); c.fromArray(pos, idx[i * 3 + 2] * 3); v.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); for (const p of [v, a, b, c]) { d.setFloat32(o, p.x || 0, true); d.setFloat32(o + 4, p.y || 0, true); d.setFloat32(o + 8, p.z || 0, true); o += 12; } o += 2; } return new Uint8Array(d.buffer); }
