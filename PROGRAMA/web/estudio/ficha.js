import {perfis} from '../reacoes.js';
// ficha.js: Ficha em imagens. O próprio programa desenha o robô por fora, em camadas, com os fios nos lugares certos, em movimento e com a lógica.
// Os fios vêm de oficina_mecanica/fiacao.py: cada um sai da superfície da placa e termina na superfície da peça de verdade.
import * as THREE from 'three';
import { E } from './nucleo.js';
import * as PJ from './projeto.js';
import { palco, aparencia } from './palco.js';
import { DEF, CATS, novo as N, planejar, paraINO, executar } from './programa.js';
import { pedir } from '/correcoes.js';

const G = 180 / Math.PI, FT = '"Segoe UI", "Noto Sans", Arial, sans-serif', TX = '#17222b', TX2 = '#566572', FUNDO = ['#fbfcfd', '#d5dee4'];
export const lado = s => String(s).replace(/(\S+) ([edED])(?=$|:| \()/g, (t, w, l) => `${w} ${/e/i.test(l) ? 'esquerd' : 'direit'}${/a$/.test(w) && !/^(da|a)$/.test(w) ? 'a' : 'o'}`);
export const curto = s => lado(String(s).replace(/\s*\([^)]*\)/g, '').replace(/\s*[,;:]\s.*$/, '').trim());
export const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, FUNDO[0]); g.addColorStop(1, FUNDO[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); x.textBaseline = 'alphabetic'; return [c, x]; };
export const letra = (x, t, px, py, tam = 20, cor = TX, peso = 400, al = 'left') => { x.font = `${peso} ${tam}px ${FT}`; x.fillStyle = cor; x.textAlign = al; x.fillText(t, px, py); };
export const cabe = (x, t, w) => { if (x.measureText(t).width <= w) return t; while (t.length > 3 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
export const linhas = (x, t, w, max = 9) => { const r = []; let l = ''; for (const p of String(t).split(' ')) { if (x.measureText(l + ' ' + p).width > w && l) { r.push(l); l = p; if (r.length === max) return r; } else l = l ? l + ' ' + p : p; } if (l) r.push(l); return r; };
export const caixa = (x, a, b, w, h, r, cor, borda) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (cor) { x.fillStyle = cor; x.fill(); } if (borda) { x.strokeStyle = borda; x.lineWidth = 1.5; x.stroke(); } };
export const nome = () => PJ.estado.projeto?.nome || E.A.ator.R.nome;
const titulo = (x, t, sub) => { letra(x, nome(), 48, 66, 36, TX, 650); letra(x, t, 48, 102, 22, TX2); if (sub) letra(x, sub, 48, 132, 17, TX2); };

// ---------------------------------------------------------------- cena
const ator = () => E.A.ator;
export function zero(R) { for (const J of Object.values(R.juntas)) { J.valor = J.alvo = THREE.MathUtils.clamp(0, J.min, J.max); J.obj.rotation[J.eixo] = J.base || 0; } R.grupo.updateMatrixWorld(true); }
export function camera(bx, dir, asp, folga = 1.06) {
  const cam = new THREE.PerspectiveCamera(22, asp, 1, 20000), c = bx.getCenter(new THREE.Vector3()), n = new THREE.Vector3(...dir).normalize(); cam.position.copy(c).addScaledVector(n, 1000); cam.lookAt(c); cam.updateMatrixWorld(true);
  const q = cam.quaternion.clone().invert(), t = Math.tan(11 / G); let d = 10; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).sub(c).applyQuaternion(q); d = Math.max(d, v.z + Math.abs(v.y) / t, v.z + Math.abs(v.x) / (t * asp)); }
  cam.position.copy(c).addScaledVector(n, d * folga); cam.near = d * 0.05; cam.far = d * 6; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return cam;
}
export function foto(cam, w, h, chao = true, piso = null) {   // fundo transparente, para compor no desenho
  const M = E.A.M, r = M.renderer, f = M.cena.background, v = palco.pisoGrupo.visible, t = r.getSize(new THREE.Vector2()), p = r.getPixelRatio(); M.cena.background = null; palco.pisoGrupo.visible = false; const cor = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha();
  r.setPixelRatio(1); r.setSize(w, h, false); r.setScissorTest(false); r.setViewport(0, 0, w, h); r.setClearColor(0xe3eaee, 1); const pg = piso && grade(piso); if (pg) M.cena.add(pg); r.render(M.cena, cam); if (pg) { pg.removeFromParent(); pg.geometry.dispose(); pg.material.dispose(); } const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0);
  M.cena.background = f; palco.pisoGrupo.visible = v; r.setClearColor(cor, al); r.setPixelRatio(p); r.setSize(t.x, t.y, false); return c;
}
// chão quadriculado bem claro: mostra o que está apoiado e o que saiu do piso
function grade(bx) { const t = bx.getSize(new THREE.Vector3()), c = bx.getCenter(new THREE.Vector3()), L = Math.max(t.x, t.z) * 1.5, g = new THREE.GridHelper(L, 10, 0xb4c1ca, 0xc6d1d8); g.position.set(c.x, -.3, c.z); return g; }
const caixaDe = l => { const b = new THREE.Box3(); for (const o of l) if (o.visible) b.expandByObject(o); return b; };
const visiveis = R => R.pecas.filter(o => o.visible && !o.userData.peca.acessorio);
// robô peludo: em imagem pequena bastam algumas camadas de fio, e o filme sai várias vezes mais rápido. Devolve o desfazer.
export function raleia(R, n) { const l = []; let i = 0; R.grupo.traverse(o => { if (o.userData.pelo && o.visible && i++ % n) { l.push(o); o.visible = false; } }); return () => { for (const o of l) o.visible = true; }; }
// muda o material de cada peça e devolve o desfazer
function pinta(R, fn) { const v = []; for (const o of R.pecas) { const m = fn(o, o.userData.peca); if (!m) continue; o.traverse(k => { if (k.isMesh && (k === o || !R.pecas.includes(k))) { if (m === 'some') { v.push([k, k.material, k.visible]); k.visible = false; } else { v.push([k, k.material, k.visible]); k.material = m; if (k.userData.pelo) k.visible = false; } } }); } return () => { for (const [k, m, s] of v.reverse()) { k.material = m; k.visible = s; } }; }

// legenda dos dois lados com linhas até as peças. it: [{ p: Vector3, t, s, cor }]
function chamadas(x, it, cam, ar, W, y0, y1, larg = 330) {
  const v = new THREE.Vector3(), L = [[], []]; for (const i of it) { v.copy(i.p).project(cam); i.x = ar.x + (v.x + 1) / 2 * ar.w; i.y = ar.y + (1 - v.y) / 2 * ar.h; }
  const o = [...it].sort((a, b) => a.x - b.x); o.forEach((i, k) => L[k < o.length / 2 ? 0 : 1].push(i));
  L.forEach((l, k) => { l.sort((a, b) => a.y - b.y); const h = Math.min(62, (y1 - y0) / Math.max(l.length, 1)), ini = Math.max(y0, Math.min(y1 - h * l.length, (y0 + y1) / 2 - h * l.length / 2)); l.forEach((i, n) => {
    const y = ini + h * (n + .5), bx = k ? W - 40 - larg : 40, px = k ? bx - 10 : bx + larg + 10; x.strokeStyle = i.cor || '#7b8b97'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, y); x.lineTo(px + (k ? -22 : 22), y); x.lineTo(i.x, i.y); x.stroke(); x.fillStyle = i.cor || '#33424d'; x.beginPath(); x.arc(i.x, i.y, 4.5, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke();
    const al = k ? 'left' : 'right', tx = k ? bx : bx + larg, f = h > 46 ? 19 : 17; x.font = `600 ${f}px ${FT}`; letra(x, cabe(x, i.t, larg), tx, y + (i.s && h > 38 ? -1 : 6), f, TX, 600, al); if (i.s && h > 38) { x.font = `400 15px ${FT}`; letra(x, cabe(x, i.s, larg), tx, y + 18, 15, TX2, 400, al); } }); });
}

// ---------------------------------------------------------------- 1. por fora
export function fora() {
  const R = ator().R, W = 1800, H = 1100, [c, x] = tela(W, H); x.fillStyle = '#e3eaee'; x.fillRect(0, 0, W, H); zero(R); const bx = caixaDe(visiveis(R));
  x.drawImage(foto(camera(bx, [.62, .3, 1], 1100 / 940), 1100, 940), 0, 150); x.drawImage(foto(camera(bx, [0, .06, 1], 1, 1.12), 460, 460), 1200, 90); x.drawImage(foto(camera(bx, [-.7, .35, -1], 1, 1.12), 460, 460), 1200, 580);
  titulo(x, 'Por fora'); letra(x, 'de frente', 1430, 565, 17, TX2, 400, 'center'); letra(x, 'por trás', 1430, 1058, 17, TX2, 400, 'center'); const m = R.medidas; letra(x, `${m.l} × ${m.p} × ${m.a} mm (largura × fundo × altura)`, 48, 1064, 18, TX2); return c;
}
// ---------------------------------------------------------------- 2. em camadas
const CAM = [['Casca e acabamento', d => /casca|acabamento/.test(d.categoria) || d.imprimivel && !/motor|eletr|mecan|estrut|engren/.test(d.categoria)], ['Telas, sensores e luzes', d => /tela|sensor/.test(d.categoria) || /led|luz|câmera|microfone|toque/i.test(d.nome)], ['Placas e som', d => /eletronica|audio|placa/.test(d.categoria)], ['Bateria e energia', d => /bateria/.test(d.categoria)], ['Motores', d => d.categoria === 'motor'], ['Eixos, engrenagens e estrutura', () => true]];
export function camadas() {
  const R = ator().R, W = 2000, H = 1500, [c, x] = tela(W, H); x.fillStyle = '#e3eaee'; x.fillRect(0, 0, W, H); zero(R); const P = visiveis(R), d0 = [.75, .38, 1], bx = caixaDe(P), n = P.length;
  // à esquerda, todas separadas; à direita, cada camada no lugar dela
  const t = bx.getSize(new THREE.Vector3()), C = bx.getCenter(new THREE.Vector3()), b = new THREE.Box3(), v = P.map(o => [o, o.position.clone()]), alvo = P.map(o => { b.makeEmpty(); o.traverse(k => { if (k.isMesh && k.visible) b.expandByObject(k); }); const q = b.isEmpty() ? C.clone() : b.getCenter(new THREE.Vector3()), e = o.userData.peca.explode || [0, 0, 0], w = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), k = new THREE.Vector3(...e); if (k.lengthSq() < 1) k.copy(q).sub(C).multiplyScalar(.6); return [o, w.clone().add(k.multiplyScalar(1.15)).add(q.clone().sub(C).multiply(new THREE.Vector3(.7, .7, .7)))]; });
  alvo.sort((a, z) => fundo(a[0]) - fundo(z[0])); for (const [o, w] of alvo) { o.parent.updateWorldMatrix(true, false); o.position.copy(o.parent.worldToLocal(w.clone())); o.updateMatrixWorld(true); }
  x.drawImage(foto(camera(caixaDe(P), d0, 960 / 1300, .98), 960, 1300), 20, 160); for (const [o, p] of v) o.position.copy(p); R.grupo.updateMatrixWorld(true);
  const g = CAM.map(([nm]) => ({ nm, l: [] })); for (const o of P) g[CAM.findIndex(([, f]) => f(o.userData.peca))].l.push(o); const G2 = g.filter(k => k.l.length), cam = camera(bx, d0, 280 / 330, .95), cor = [0x8a99a5, 0x1f6fb2, 0x1c7c54, 0xb3262f, 0xc2571a, 0x8a7a2f], fv = new THREE.MeshStandardMaterial({ color: 0x9db4c0, transparent: true, opacity: .07, depthWrite: false });
  G2.forEach((k, i) => { const X = 1000 + (i % 2) * 490, Y = 160 + Math.floor(i / 2) * 437, volta = pinta(R, o => k.l.includes(o) ? null : fv); caixa(x, X, Y, 470, 420, 12, null, '#b4c2cb'); x.drawImage(foto(cam, 280, 330), X + 4, Y + 50); volta(); letra(x, `${i + 1}. ${k.nm}`, X + 16, Y + 34, 21, TX, 650);
    const m = new Map(); for (const o of k.l) { const q = curto(o.userData.peca.nome); m.set(q, (m.get(q) || 0) + (o.userData.peca.qtd || 1)); } const l = [...m], mx = 14; x.font = `400 14px ${FT}`; l.slice(0, l.length > mx ? mx - 1 : mx).forEach(([q, z], j) => { x.font = `400 13.5px ${FT}`; letra(x, cabe(x, (z > 1 ? z + '× ' : '') + q, 172), X + 290, Y + 72 + j * 24, 13.5, TX); }); if (l.length > mx) letra(x, `e mais ${l.length - mx + 1} tipos`, X + 290, Y + 72 + (mx - 1) * 24, 14, TX2, 600); letra(x, `${k.l.length} peça${k.l.length > 1 ? 's' : ''}`, X + 16, Y + 402, 15, TX2); });
  titulo(x, `Em camadas: ${n} peças`); return c;
}
const fundo = o => { let n = 0; while ((o = o.parent)) n++; return n; };

// ---------------------------------------------------------------- 3. fios
let fia = null;
export const chaveFios = () => PJ.estado.projeto?.base || ator().R.id, chaveCirc = () => PJ.estado.projeto?.circuito?.blocos ? (PJ.CIRCUITOS[PJ.estado.projeto.id] = PJ.estado.projeto.circuito, PJ.estado.projeto.id) : PJ.estado.projeto?.base || ator().R.id;
export const esqueceFios = () => { fia = null; };
export async function carregaFios() { const id = ator().R.id; if (fia?.id === id) return fia.d; const d = await pedir('fiacao', { robo: chaveFios() }); fia = { id, d }; return d; }
function monta(R, d) {
  const raio = Math.max(.42, Math.max(R.medidas.a, R.medidas.l, R.medidas.p) / 330), g = new THREE.Group(), inv = {}, W = R.grupo.matrixWorld.clone(); zero(R);
  const quadro = n => n == null ? R.corpo : /^roda_\d+$/.test(n) ? R.rodas[+n.slice(5)]?.obj || R.rodas[+n.slice(5)] || R.corpo : R.juntas[n]?.obj || R.corpo, W0 = R.grupo.matrixWorld.clone(), mats = new Map(), mat = (cor, em = 0) => { const k = cor + em; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: cor, roughness: .5, emissive: cor, emissiveIntensity: em })); return mats.get(k); };
  const cabos = d.ligacoes.filter(l => l.pontos.length > 0).map(l => {
    const pts = l.pontos.map(([j, ...p]) => { const o = quadro(j); return { o, p: o.worldToLocal(new THREE.Vector3(...p).applyMatrix4(W0)) }; }); if (pts.length < 2) pts.push({ o: pts[0].o, p: pts[0].p.clone().add(new THREE.Vector3(0, .8, 0)) });
    return { l, pts, malhas: l.fios.map(([s, cor]) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat(cor, .25)); m.castShadow = false; m.frustumCulled = false; g.add(m); return m; }), curva: null };
  });
  const v = new THREE.Vector3(); g.matrixAutoUpdate = false;
  const atualiza = () => { R.grupo.updateMatrixWorld(true); for (const c of cabos) { const ps = c.pts.map(q => q.o.localToWorld(q.p.clone())); c.curva = ps.length < 3 ? new THREE.LineCurve3(ps[0], ps.at(-1)) : new THREE.CatmullRomCurve3(ps, false, 'centripetal'); const n = Math.min(160, Math.max(12, ps.length * 6)), L = c.curva.getSpacedPoints(n), F = [], nn = c.malhas.length; let lat = null; for (let i = 0; i <= n; i++) { const t = L[Math.min(n, i + 1)].clone().sub(L[Math.max(0, i - 1)]).normalize(); lat = lat ? lat.clone().addScaledVector(t, -lat.dot(t)) : new THREE.Vector3(Math.abs(t.x) < .8 ? 1 : 0, 0, Math.abs(t.x) < .8 ? 0 : 1).cross(t); if (lat.lengthSq() < 1e-6) lat.set(t.y, -t.x, 0); lat.normalize(); F.push(lat); }
    c.malhas.forEach((m, k) => { const f = (k - (nn - 1) / 2) * raio * 2.1, e = i => Math.min(1, i / 4 + .25, (n - i) / 4 + .25), p = L.map((q, i) => q.clone().addScaledVector(F[i], f * e(i))); m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'centripetal'), n, raio, 6, false); }); c.len = c.curva.getLength(); } };
  atualiza(); E.A.M.cena.add(g); return { g, cabos, raio, atualiza, fim() { g.removeFromParent(); for (const c of cabos) c.malhas.forEach(m => m.geometry.dispose()); mats.forEach(m => m.dispose()); } };
}
const ELE = /motor|eletronica|sensor|bateria|tela|audio|placa/, fantasma = () => new THREE.MeshStandardMaterial({ color: 0x8fb3c4, transparent: true, opacity: .1, depthWrite: false, roughness: .6, side: THREE.FrontSide }), meio = () => new THREE.MeshStandardMaterial({ color: 0x7f8b94, transparent: true, opacity: .22, depthWrite: false, roughness: .6 });
const raioX = R => { const f = fantasma(), m = meio(); return pinta(R, (o, d) => /^(fios?|fiação|cabos?|chicote)\b/i.test(d.nome) ? 'some' : d.categoria === 'casca' || d.imprimivel && !ELE.test(d.categoria) || d.categoria === 'acabamento' ? f : /vidro|janela/i.test(d.nome) ? f : d.categoria === 'tela' ? m : ELE.test(d.categoria) ? null : m); };
export async function circuitos() {
  const R = ator().R, d = await carregaFios(), W = 2000, H = 1400, [c, x] = tela(W, H), C = PJ.CIRCUITOS[chaveCirc()]; x.fillStyle = '#e3eaee'; x.fillRect(0, 0, W, H); zero(R); if (!d.ligacoes?.length) return null;
  const volta = raioX(R), f = monta(R, d), P = visiveis(R), ip = new Map(R.pecas.map((o, i) => [i, o])), usados = new Map(); for (const l of d.ligacoes) for (const [i, n] of [[l.de_ip, l.de], [l.para_ip, l.para]]) if (!usados.has(i)) usados.set(i, { n, l: [] }); for (const l of d.ligacoes) usados.get(l.para_ip).l.push(l);
  const bx = caixaDe([...usados.keys()].map(i => ip.get(i)).filter(Boolean)); const todo = caixaDe(P); bx.min.lerp(todo.min, .6); bx.max.lerp(todo.max, .6); const ar = { x: 370, y: 150, w: W - 740, h: 1010 }, cam = camera(bx, [.75, .42, 1], ar.w / ar.h, .93); x.drawImage(foto(cam, ar.w, ar.h), ar.x, ar.y); for (const [a, b, w, h, x1, y1] of [[ar.x, ar.y, 70, ar.h, 1, 0], [ar.x + ar.w - 70, ar.y, 70, ar.h, -1, 0], [ar.x, ar.y, ar.w, 60, 0, 1], [ar.x, ar.y + ar.h - 70, ar.w, 70, 0, -1]]) { const g = x.createLinearGradient(x1 < 0 ? a + w : a, y1 < 0 ? b + h : b, x1 ? (x1 < 0 ? a : a + w) : a, y1 ? (y1 < 0 ? b : b + h) : b); g.addColorStop(0, '#e3eaee'); g.addColorStop(1, '#e3eaee00'); x.fillStyle = g; x.fillRect(a, b, w, h); } const b = new THREE.Box3();
  const nomes = new Map(); for (const [i, u] of usados) { const k = curto(u.n); (nomes.get(k) || nomes.set(k, []).get(k)).push([i, u]); } const li = []; for (const [k, l] of nomes) l.slice(0, l.length > 6 ? 2 : 6).forEach(([i, u], q) => { const o = ip.get(i); if (o) li.push({ p: b.makeEmpty().expandByObject(o).getCenter(new THREE.Vector3()), t: (l.length > 6 && !q ? l.length + '× ' : '') + k, s: u.n === d.cerebro ? 'placa central' : u.l.map(z => z.fios.map(w => w[0]).join(' ') + ` · ${z.comprimento_mm} mm`)[0] || 'alimenta o robô', cor: u.n === d.cerebro ? '#1c7c54' : null }); });
  chamadas(x, li, cam, ar, W, 160, 1170); f.fim(); volta(); titulo(x, `Circuitos e fios: ${d.ligacoes.length} cabos, ${d.fios} fios, ${(d.total_mm / 1000).toFixed(1).replace('.', ',')} m`);
  // legenda das cores e dos pinos
  const cores = new Map(); for (const l of d.ligacoes) for (const [n, k] of l.fios) { const e = cores.get(k) || cores.set(k, new Set()).get(k); e.add(n); } let px = 48; for (const [k, n] of cores) { const t = [...n].join(', '); x.font = `400 17px ${FT}`; const w = x.measureText(t).width + 52; if (px + w > W - 40) break; caixa(x, px, 1203, 26, 12, 6, k, '#8796a1'); letra(x, t, px + 34, 1216, 17, TX2); px += w + 14; }
  if (C) { letra(x, 'Placa: ' + C.mcu, 48, 1256, 18, TX, 600); let cx = 48, cy = 1284; x.font = `400 15px ${FT}`; for (const q of C.blocos.slice(0, 12)) { x.font = `400 15px ${FT}`; const t = cabe(x, `${q.peca.split(/[(→]/)[0].trim()}: ${q.fios.map(w => w[0].replace('GPIO', 'G') + '→' + w[1].split(' ')[0]).join('  ')}`, 620); letra(x, t, cx, cy, 15, TX2); cy += 24; if (cy > 1375) { cy = 1284; cx += 645; } } }
  return c;
}

// ---------------------------------------------------------------- 5. lógica (o GIF roda o mesmo programa)
export function logicaDe(R) {
  const C = PJ.CIRCUITOS[chaveCirc()], bl = (C?.blocos || []).map(b => b.peca).join(' ').toLowerCase(), J = R.juntas, js = Object.keys(J).filter(j => !J[j].virtual && !/^balan/.test(j)), g = j => [Math.max(-60, J[j].min * G * .8), Math.min(60, J[j].max * G * .8)], anda = ['pernas', 'rodas', 'esteira'].includes(R.locomocao), livres = js.filter(j => !/perna|quadril|tornozelo|giro_\d|coxa|joelho|pata|cotovelo/.test(j)), gesto = livres.filter(j => /braco|orelha/.test(j)), olha = livres.filter(j => /cabeca|pescoco|cintura|giro|inclina|prato/.test(j)).slice(0, 2), pernas = !anda ? js.filter(j => /perna/.test(j)) : [];
  const mv = (l, k, inv = false) => l.map((j, i) => N('servo', { j, g: Math.round(g(j)[inv && i % 2 ? 1 - k : k]) })), esp = s => N('esperar', { seg: s });
  const normal = [N('expr', { e: 'curioso' }), ...(anda ? [N('andar', { mm: 60 })] : []), ...(olha.length ? [...mv(olha, 1), esp(.7), ...mv(olha, 0), esp(.7)] : pernas.length ? [...mv(pernas, 1, true), esp(.6), ...mv(pernas, 0, true), esp(.6)] : gesto.length ? [...mv(gesto, 1), esp(.6)] : [N('ledPulso', { cor: '#2ab7a3' }), esp(1)])], festa = [N('expr', { e: 'muito_feliz' }), N('bipe', { e: 'feliz' }), ...(gesto.length || pernas.length || olha.length ? [N('repetir', { n: 2, c: [...mv(gesto.length ? gesto : olha.length ? olha : pernas, 1), esp(.45), ...mv(gesto.length ? gesto : olha.length ? olha : pernas, 0), esp(.45)] })] : [N('led', { cor: '#ff5ca8' }), esp(1.4)])];
  const toque = /toque/.test(bl) || R.pecas.some(o => o.userData.peca.sensor), dist = anda && (/hc-sr04|tof|vl53|ir |infraverm|borda|dist/.test(bl) || R.pecas.some(o => /dist[âa]ncia|obst[áa]culo|borda/i.test(o.userData.peca.nome))), cam = /câmera/.test(bl);
  const perfil=perfis[R.id];
  if(perfil){
    const [e,f,j,g,n,ms]=perfil;
    normal[0]=N('expr',{e});festa[0]=N('expr',{e:f});
    if(js.includes(j)){
      const alvo=v=>N('servo',{j,g:Math.round(THREE.MathUtils.clamp(v,J[j].min*G,J[j].max*G))});
      festa.splice(2,1,N('repetir',{n,c:[alvo(g),esp(ms/1000),alvo(-g),esp(ms/1000)]}),alvo(0));
    }
  }
  const meio = dist && anda && !R.semDirecao ? [N('seDist', { cm: 15, c: [N('expr', { e: 'surpreso' }), N('andar', { mm: -30 }), N('virar', { g: 60 })], s: normal })] : normal, gat = toque ? 'seToque' : cam ? 'seRosto' : null;
  // só entra bloco que o robô consegue fazer: sem tela não há expressão, sem LED não há luz, sem alto-falante não há bipe
  const nomes = R.pecas.map(o => o.userData.peca.nome).join(' | ').toLowerCase(), tela_ = R.rostos.length || R.telas.length || /oled|tft|tela/.test(bl), led = /\bleds?\b|ws2812|neopixel/.test(bl + nomes) || /anel de luz|olho que acende|barra de luz/.test(nomes), som = /alto-falante|buzzer|max98/.test(bl + nomes);
  const pode = b => !(b.t === 'expr' && !tela_ || /^led/.test(b.t) && !led || b.t === 'bipe' && !som), poda = l => l.filter(pode).map(b => b.c ? { ...b, c: poda(b.c), ...(b.s ? { s: poda(b.s) } : {}) } : b), F = poda(festa), so = F.every(b => b.t === 'esperar') ? (anda && !R.semDirecao ? [N('virar', { g: 90 }), esp(1)] : F) : F, Mm = poda(meio);
  return { blocos: [N('iniciar'), ...(anda ? [N('vel', { v: 80 })] : []), N('sempre', { c: gat ? [N(gat, { c: so, s: Mm })] : [...Mm, ...so] })], gatilho: gat, dist, circuito: C };
}
const texto = (b, R) => DEF[b.t].f.map(f => typeof f === 'string' ? f : f[1] === 'junta' ? lado(R.juntas[b[f[0]]]?.rotulo || b[f[0]]).replace(/\s*\([^)]*\)/g, '').split(';')[0] : f[1] === 'expr' ? `"${{ muito_feliz: 'muito feliz' }[b[f[0]]] || b[f[0]]}"` : String(b[f[0]]).replace('.', ',')).join(' ').replace(/ ([%°])/g, '$1');
export function logica() {
  const R = ator().R, meu = PJ.estado.projeto?.programa?.blocos, L = { ...logicaDe(R), ...(meu?.length ? { blocos: meu } : {}) }, [m, y] = tela(10, 10), li = []; const abre = (l, n) => { for (const b of l) { li.push([b, n]); if (b.c) { abre(b.c, n + 1); if (b.s?.length) { li.push([null, n]); abre(b.s, n + 1); } } } }; abre(L.blocos, 0);
  let l = li; if (l.length > 26) { const v = new Map(); l = li.filter(([b]) => { if (!b || b.t !== 'servo') return true; const k = b.j.replace(/\d+/, '#'); v.set(k, (v.get(k) || 0) + 1); return v.get(k) < 4; }); }
  const W = 1900, H = Math.max(1000, 190 + l.length * 44 + 60), [c, x] = tela(W, H); titulo(x, meu?.length ? 'Lógica de programação: o programa deste projeto' : 'Lógica de programação: exemplo estimado pelo corpo, pelos motores e pelos sensores'); let py = 170;
  for (const [b, n] of l) { const cor = b ? CATS[DEF[b.t].c][1] : CATS.sen[1], t = b ? texto(b, R) : 'senão', px = 48 + n * 34; x.font = `600 18px ${FT}`; const w = Math.min(860 - n * 34, x.measureText(t).width + 34); caixa(x, px, py, w, 38, 8, cor); letra(x, cabe(x, t, w - 24), px + 16, py + 25, 18, '#fff', 600); if (n) { x.strokeStyle = '#9fb0bb'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 18, py - 6); x.lineTo(px - 18, py + 19); x.lineTo(px - 4, py + 19); x.stroke(); } py += 44; }
  const X = 980, C = L.circuito; let q = 190; letra(x, 'Como ele decide', X, q, 22, TX, 650); q += 18; for (const [a, b] of C?.logica || []) { x.font = `400 17px ${FT}`; const t = linhas(x, b, 600, 2), h = 22 * t.length + 22; caixa(x, X, q, 870, h, 8, '#ffffffcc', '#c3cfd7'); x.font = `650 17px ${FT}`; letra(x, cabe(x, a, 220), X + 16, q + 27, 17, '#1c6e8c', 650); t.forEach((s, i) => letra(x, s, X + 250, q + 27 + i * 22, 17, TX)); q += h + 8; }
  q += 34; letra(x, 'O mesmo programa em C++ para a placa (trecho)', X, q, 22, TX, 650); q += 18; const ino = paraINO(nome(), L.blocos, R, C).ino.split('\n'), i0 = Math.max(0, ino.findIndex(s => /^void setup/.test(s))), k = Math.max(6, Math.floor((H - q - 50) / 21)), cod = ino.slice(i0, i0 + k); caixa(x, X, q, 870, cod.length * 21 + 24, 8, '#14202a'); x.font = '15px Consolas, "DejaVu Sans Mono", monospace'; x.textAlign = 'left'; cod.forEach((s, i) => { x.fillStyle = /^\s*\/\//.test(s) ? '#7f9bab' : /\b(if|while|for|void|else)\b/.test(s) ? '#8fd3ff' : '#e2ecf2'; x.fillText(s.length > 90 ? s.slice(0, 89) + '…' : s, X + 16, q + 26 + i * 21); }); return c;
}

// ---------------------------------------------------------------- 4. movimento com a eletricidade
export async function filme(aoQuadro, { quadros = 54, fps = 9, w = 460, h = 460 } = {}) {
  const a = ator(), R = a.R, d = await carregaFios(), L = logicaDe(R), W = w * 2, H = h + 84, pelo = raleia(R, 3); zero(R); const vel0 = Object.values(R.juntas).map(J => [J, J.vel]), p0 = a.pos.clone(), ang0 = a.ang, od0 = a.odometro || 0; a.cancelar(); a.ocupado = true; a.ang = 0; a.aplicarPosicao(); R.grupo.updateMatrixWorld(true);
  const f = d.ligacoes?.length ? monta(R, d) : null, bx = caixaDe(visiveis(R)); bx.expandByScalar(bx.getSize(new THREE.Vector3()).length() * .04); const cam = camera(bx, [.6, .3, 1], w / h, .88), P = R.pecas, bola = new THREE.SphereGeometry(1, 10, 8), mB = { f: new THREE.MeshBasicMaterial({ color: 0xffe45c }), s: new THREE.MeshBasicMaterial({ color: 0x35d6ff }) }, pul = new THREE.Group(); E.A.M.cena.add(pul); if (f) f.g.visible = false;
  // junta que cada motor move: a de eixo mais perto dele
  const pj = Object.entries(R.juntas).filter(([, J]) => !J.virtual).map(([n, J]) => [n, J.obj.getWorldPosition(new THREE.Vector3())]), pr = R.rodas.map(o => (o.obj || o).getWorldPosition(new THREE.Vector3())), bb = new THREE.Box3(), dono = i => { const o = P[i], q = bb.makeEmpty().expandByObject(o).getCenter(new THREE.Vector3()); let m = null, k = 1e9; for (const [n, p] of pj) { const e = p.distanceTo(q); if (e < k) { k = e; m = n; } } for (const p of pr) if (p.distanceTo(q) < k) { k = p.distanceTo(q); m = '*roda'; } return m; };
  if (f) for (const c of f.cabos) { const o = P[c.l.para_ip]; c.motor = o?.userData.peca.categoria === 'motor' ? dono(c.l.para_ip) : null; c.toque = /toque|câmera|microfone/i.test(c.l.para); c.som = /alto-falante|amplif/i.test(c.l.para); c.forca = c.l.fios.every(q => /[+−]/.test(q[0])); }
  const sens = { toque: false, dist: 200, rosto: false }, it = executar(L.blocos.slice(1), { sensor: k => sens[k], vel: a.velMax || 0, vars: {} }), sub = 6, dt = 1 / fps / sub, dur = quadros / fps; let e = null, r = 0, t = 0, bloco = null, volta = null, som = 0; const at = {};
  for (let n = 0; n < quadros; n++) {
    for (let s = 0; s < sub; s++) {
      sens.toque = sens.rosto = t > dur * .5; let q = dt, k = 0; while (q > 1e-6 && k++ < 300) { if (!e) { const y = it.next(); if (y.done) break; e = y.value; r = e.dur; if (e.k === 'bloco') { if (!/^(sempre|repetir|esperar|vel)$/.test(e.b.t)) bloco = e.b; } else if (e.k === 'servo') a.j(e.j, e.g); else if (e.k === 'expr') a.expr(e.e); else if (e.k === 'bipe' || e.k === 'dizer') som = .6; } const u = Math.min(q, r); if (e.k === 'andar' && e.dur) { a.andando = 1; a.odometro = (a.odometro || 0) + e.mm * u / e.dur; } else if (e.dur) a.andando = 0; if (e.k === 'virar' && e.dur) { a.ang += e.g * u / e.dur / G; a.andando = .6; } r -= u; q -= u; if (r <= 1e-6) e = null; }
      const v0 = Object.fromEntries(Object.entries(R.juntas).map(([n, J]) => [n, J.valor])); a.tick(dt, performance.now()); for (const [n, J] of Object.entries(R.juntas)) at[n] = Math.max((at[n] || 0) * .8, Math.abs(J.valor - v0[n]) > 1e-4 ? 1 : 0); at['*roda'] = a.andando ? 1 : (at['*roda'] || 0) * .8; som = Math.max(0, som - dt); t += dt;
    }
    R.grupo.updateMatrixWorld(true); const [c, x] = tela(W, H); x.fillStyle = '#e3eaee'; x.fillRect(0, 0, W, H); x.drawImage(foto(cam, w, h), 0, 44);
    if (f) { volta = raioX(R); f.g.visible = true; f.atualiza(); pul.clear(); for (const c of f.cabos) { const on = c.motor ? at[c.motor] > .3 : c.toque ? sens.toque : c.som ? som > 0 : true, forte = on && (c.motor || c.toque || c.som), nb = Math.max(1, Math.round(c.len / (forte ? 22 : 44))); if (!on) continue; for (let i = 0; i < nb; i++) { let u = ((i + t * (forte ? 2.2 : .9)) / nb) % 1; if (c.toque) u = 1 - u; const m = new THREE.Mesh(bola, c.forca || c.motor ? mB.f : mB.s); m.position.copy(c.curva.getPointAt(u)); m.scale.setScalar(f.raio * (forte ? 4 : 2.5)); pul.add(m); } } x.drawImage(foto(cam, w, h), w, 44); pul.clear(); f.g.visible = false; volta(); }
    letra(x, nome(), 16, 30, 20, TX, 650); letra(x, 'corrente nos fios: amarelo é força, azul é sinal', W - 16, 30, 14, TX2, 400, 'right'); const cor = bloco ? CATS[DEF[bloco.t].c][1] : '#888', tb = bloco ? texto(bloco, R) : ''; x.font = `600 16px ${FT}`; caixa(x, 16, H - 34, Math.min(W - 32, x.measureText(tb).width + 24), 27, 6, cor); letra(x, tb, 28, H - 15, 16, '#fff', 600); await aoQuadro(c, n, quadros);
  }
  pul.removeFromParent(); f?.fim(); pelo(); bola.dispose(); for (const [J, v] of vel0) J.vel = v; a.andando = 0; a.pos.copy(p0); a.ang = ang0; a.odometro = od0; a.ocupado = false; zero(R); a.aplicarPosicao(); return { quadros, fps };
}
export function recarga(){
  const R=ator().R,[c,x]=tela(1400,870), e=R.energia,d=R.estacao;
  x.fillStyle='#e3eaee';x.fillRect(0,0,c.width,c.height);
  const relevante=/carga|usb-c|contato|bobina de recarga|pilha|berço|bateria|controlador de carga|retentor|pino de mola|acoplador/i;
  const robo=R.pecas.filter(o=>!o.userData.peca.acessorio);
  const lista=robo.filter(o=>relevante.test(o.userData.peca.nome));
  const mostra=(b,dir,X,folga)=>x.drawImage(foto(camera(b,dir,660/465,folga),660,465),X,146);
  const antes=d?.visible,opacity=fantasma(),volta=pinta(R,(o,n)=>n.acessorio||relevante.test(n.nome)?null:opacity);
  try{
    if(d)d.visible=false;
    R.grupo.updateMatrixWorld(true);
    mostra(caixaDe(robo),[.52,.28,1],22,1.01);
    if(d){
      d.visible=true;
      const oculta=pinta(R,(o,n)=>n.acessorio?null:'some');
      try{mostra(new THREE.Box3().setFromObject(d),[.55,.67,-1],716,1.02)}finally{oculta()}
    }else{
      const oculta=pinta(R,(o,n)=>relevante.test(n.nome)?null:'some');
      try{mostra(caixaDe(lista.length?lista:robo),[.55,.68,-1],716,1.12)}finally{oculta()}
    }
  }finally{volta();opacity.dispose();if(d)d.visible=antes}
  letra(x,nome(),44,52,31,TX,700);
  letra(x,e?.via||'Alimentação do projeto',44,96,26,'#106e6b',650);
  letra(x,'Posição no corpo',352,625,22,TX,650,'center');
  letra(x,d?'Estação independente':'Conjunto de alimentação',1046,625,22,TX,650,'center');
  x.font='22px Segoe UI';
  linhas(x,e?.circuito||'Consulte a placa do projeto',1290,2).forEach((s,i)=>letra(x,s,44,682+i*31,22));
  x.font='18px Segoe UI';
  linhas(x,[...new Set(lista.map(o=>o.userData.peca.nome))].join(' · '),1280,3).forEach((s,i)=>letra(x,s,44,750+i*25,18,TX2));
  letra(x,'Modelo de estudo • topologia e medidas internas estimadas',44,845,16,TX2);
  return c;
}
export const FOLHAS = { recarga:['Recarga',recarga], fora: ['Por fora', fora], camadas: ['Em camadas', camadas], circuitos: ['Circuitos e fios', circuitos], logica: ['Lógica', logica] };
