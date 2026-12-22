// carcaca.js: carcaça paramétrica com operações booleanas de verdade (manifold-3d, Apache-2.0). O resultado sempre sai fechado, pronto para STL.
// Eixos: X largura, Y altura, Z profundidade (frente = +Z). Medidas em mm.
let K = null, pronto = null;
export function iniciarCAD() { return pronto ||= (async () => { const m = await import('./terceiros/manifold.js'); K = await m.default(typeof window === 'undefined' ? {} : { locateFile: f => new URL('terceiros/' + f, import.meta.url).href }); K.setup(); K.setCircularSegments?.(40); return K; })().catch(e => { pronto = null; throw e; }); }

export const FIX = { 'M2': { furo: 1.7, passa: 2.3, cab: 3.9, boss: 5 }, 'M2.5': { furo: 2.1, passa: 2.8, cab: 4.8, boss: 5.8 }, 'M3': { furo: 2.6, passa: 3.4, cab: 5.8, boss: 6.8 }, 'M2.5 inserto': { furo: 3.5, passa: 2.8, cab: 4.8, boss: 7 }, 'M3 inserto': { furo: 4.1, passa: 3.4, cab: 5.8, boss: 8 } };
export const FOLGAS = { PLA: [0.2, 0.25], PETG: [0.25, 0.3], ABS: [0.3, 0.35], ASA: [0.3, 0.35], TPU: [0.4, 0.5] };
export const FORMAS = { caixa: ['Caixa', 'cubo'], cilindro: ['Cilindro', 'cilindro'], esfera: ['Esfera', 'esfera'], cone: ['Cone', 'cone'], cunha: ['Cunha', 'cone'], capsula: ['Cápsula', 'cilindro'], toro: ['Anel', 'esfera'] };

const caixaR = (l, a, p, r) => { r = Math.max(0.2, Math.min(r, l / 2 - 0.1, a / 2 - 0.1, p / 2 - 0.1)); const s = K.Manifold.sphere(r, 32), v = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push(s.translate(x * (l / 2 - r), y * (a / 2 - r), z * (p / 2 - r))); return K.Manifold.hull(v); };
const cx = (l, a, p) => K.Manifold.cube([l, a, p], true);
const cz = (d, c, n = 32) => K.Manifold.cylinder(c, d / 2, d / 2, n, true);                 // cilindro ao longo de Z
const janelaR = (l, a, p, r) => { r = Math.max(0.3, Math.min(r, l / 2 - 0.1, a / 2 - 0.1)); return K.CrossSection.square([l - 2 * r, a - 2 * r], true).offset(r, 'Round', 2, 32).extrude(p, 0, 0, [1, 1], true); };
export function forma(op) {
  const [l, a, p] = op.dim; let m;
  if (op.tipo === 'cilindro') m = cz(1, 1, 48).scale([l, a, p]); else if (op.tipo === 'esfera') m = K.Manifold.sphere(0.5, 40).scale([l, a, p]); else if (op.tipo === 'cone') m = K.Manifold.cylinder(1, 0.5, 0, 48, true).rotate(-90, 0, 0).scale([l, a, p]);
  else if (op.tipo === 'cunha') m = new K.CrossSection([[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]]).extrude(1, 0, 0, [1, 1], true).scale([l, a, p]); else if (op.tipo === 'capsula') { const r = Math.min(l, p) / 2, h = Math.max(0.1, a - 2 * r), s = K.Manifold.sphere(r, 32); m = K.Manifold.hull([s.translate(0, h / 2, 0), s.translate(0, -h / 2, 0)]); }
  else if (op.tipo === 'toro') { const r = Math.min(p / 2, l / 5), R = l / 2 - r; m = K.CrossSection.circle(r, 24).translate(R, 0).revolve(48).scale([1, a / l, 1]); }
  else if (op.tipo === 'furo') m = cz(op.d, p, 32); else if (op.tipo === 'boss') m = cz(op.d, p, 32).subtract(cz(op.furo, p + 1, 24));
  else if (op.tipo === 'grade') { const v = [], n = op.n || 5, h = a / n; for (let i = 0; i < n; i++) v.push(janelaR(l, h * 0.5, p, h).translate(0, -a / 2 + h * (i + 0.5), 0)); m = K.Manifold.union(v); }
  else if (op.tipo === 'perfil') m = new K.CrossSection(op.pontos, 'EvenOdd').extrude(p, 0, 0, [1, 1], true);
  else m = op.raio ? caixaR(l, a, p, op.raio) : cx(l, a, p);
  return m.rotate(...(op.rot || [0, 0, 0])).translate(...(op.pos || [0, 0, 0]));
}
export const corte = c => -c.p / 2 + Math.max(c.parede + 2.5, c.p * (c.partilha ?? 0.3));        // plano que separa a tampa de trás
// monta a carcaça e devolve as partes [{ nome, m (Manifold), pos, idx, vol, area, z }]
export async function construir(c) {
  await iniciarCAD(); const M = K.Manifold, { l, a, p, parede: e } = c, f = FIX[c.fixador] || FIX['M2.5'], r = Math.min(c.raio, l / 2 - 1, a / 2 - 1, p / 2 - 1), zs = corte(c), avisos = [];
  const dl = l - 2 * e, da = a - 2 * e, dp = p - 2 * e; if (dl < 5 || da < 5 || dp < 5) throw Error('a parede ocupa a carcaça inteira: diminua a parede ou aumente a medida');
  const fora = caixaR(l, a, p, r), dentro = caixaR(dl, da, dp, Math.max(0.3, r - e)); let s = fora.subtract(dentro);
  const postes = [], furos = [];
  if (c.bosses && c.modo === 'partido') {
    const bx = dl / 2 - f.boss / 2 - Math.max(0, r - e) * 0.25, by = da / 2 - f.boss / 2 - Math.max(0, r - e) * 0.25; if (bx < f.boss || by < f.boss) avisos.push('Os quatro fixadores ficam muito perto uns dos outros nesta medida.');
    for (const x of [-1, 1]) for (const y of [-1, 1]) { postes.push(cz(f.boss, p - e, 32).translate(x * bx, y * by, 0)); furos.push(cz(f.furo, Math.max(4, p / 2 - zs - e - 1.5), 24).translate(x * bx, y * by, (zs + p / 2 - e - 1.5) / 2), cz(f.passa, zs + p / 2 + 1, 24).translate(x * bx, y * by, (zs - p / 2 - 1) / 2), cz(f.cab, e + 1.6, 24).translate(x * bx, y * by, -p / 2 + (e + 1.6) / 2 - 0.8)); }
    s = s.add(M.union(postes).intersect(fora)).subtract(M.union(furos));
  }
  if (c.janela?.on) s = s.subtract(janelaR(dl * c.janela.l, da * c.janela.a, e + r + 4, 3).translate(0, a * c.janela.y, p / 2 - e / 2));
  if (c.ventila?.on) { const n = c.ventila.n, h = Math.min(3, da * 0.45 / n / 1.8), v = []; for (let i = 0; i < n; i++) v.push(janelaR(dl * 0.42, h, e * 3 + 2, h / 2).translate(0, (i - (n - 1) / 2) * h * 2 + da * 0.12, -p / 2 + e / 2)); s = s.subtract(M.union(v)); }
  if (c.porta) s = s.subtract(janelaR(9.4, 3.6, e * 3 + 2, 1.7).translate(0, -a / 2 + e + Math.min(9, da * 0.2), -p / 2 + e / 2));
  if (c.furos) { const v = [], sx = l * 0.32, sz = p * 0.26; for (const x of [-1, 1]) for (const z of [-1, 1]) v.push(cz(f.passa, e * 3 + 2, 24).rotate(90, 0, 0).translate(x * sx, -a / 2 + e / 2, z * sz)); s = s.subtract(M.union(v)); }
  for (const op of c.ops || []) if (!op.off) { const m = forma(op); s = op.modo === 'corta' ? s.subtract(m) : op.modo === 'cruza' ? s.intersect(m) : s.add(m); }
  const partes = [], add = (nome, m, k) => { if (m.isEmpty()) return; const g = m.getMesh(), v = g.vertProperties, n = g.numProp, pos = n === 3 ? new Float32Array(v) : Float32Array.from({ length: v.length / n * 3 }, (_, i) => v[Math.floor(i / 3) * n + i % 3]); partes.push({ nome, k, pos, idx: new Uint32Array(g.triVerts), vol: m.volume(), area: m.surfaceArea(), soltas: m.decompose().length, genero: m.genus() }); };
  if (c.modo === 'partido') {
    let [frente, tras] = s.splitByPlane([0, 0, 1], zs); const g = c.folga, esp = Math.max(0.8, e * 0.55), fr = caixaR(dl - 2 * g, da - 2 * g, dp, Math.max(0.3, r - e - g)), ln = fr.subtract(caixaR(dl - 2 * g - 2 * esp, da - 2 * g - 2 * esp, dp, Math.max(0.3, r - e - g - esp))).intersect(cx(l, a, 4).translate(0, 0, zs + 1)); let labio = ln;
    if (postes.length) labio = labio.subtract(M.union(postes.map((q, i) => { const bx = dl / 2 - f.boss / 2 - Math.max(0, r - e) * 0.25, by = da / 2 - f.boss / 2 - Math.max(0, r - e) * 0.25; return cz(f.boss + 2 * g + 0.6, 8, 32).translate((i < 2 ? -1 : 1) * bx, (i % 2 ? 1 : -1) * by, zs + 4); })));
    // o lábio encosta por dentro da parede da tampa numa cinta de 1 mm e entra 3 mm no corpo
    const cinta = caixaR(dl + 0.2, da + 0.2, dp, Math.max(0.3, r - e)).subtract(caixaR(dl - 2 * g - 2 * esp, da - 2 * g - 2 * esp, dp, Math.max(0.3, r - e - g - esp))).intersect(cx(l, a, 1.4).translate(0, 0, zs - 0.7)).subtract(M.union([M.sphere(0.01), ...furos]));
    tras = tras.add(cinta).add(labio); const cortes = (c.ops || []).filter(o => !o.off && o.modo === 'corta').map(forma); if (c.porta) cortes.push(cx(0.01, 0.01, 0.01)); if (cortes.length) tras = tras.subtract(M.union(cortes)); add('Carcaça frontal', frente, 'frente'); add('Tampa traseira', tras, 'tras');
  } else add('Carcaça', s, 'inteira');
  return { partes, zs, avisos, vol: partes.reduce((q, x) => q + x.vol, 0), util: dl * da * dp };
}
// expressões simples dos parâmetros: números, + - * / ( ) e os nomes L A P E R F
export function calcular(exp, v) { const t = String(exp).replace(/,/g, '.').replace(/^=/, '').match(/\d+\.?\d*|[LAPERF]|[-+*/()]|\S/gi) || []; let i = 0; const f = () => { const x = t[i++]; if (x === '-') return -f(); if (x === '(') { const r = s(); if (t[i++] !== ')') throw Error('falta fechar o parêntese'); return r; } if (/^\d/.test(x || '')) return +x; const n = (x || '').toUpperCase(); if (n in v) return v[n]; throw Error(x ? `não conheço "${x}"` : 'conta incompleta'); }, m = () => { let r = f(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], b = f(); if (o === '/' && !b) throw Error('divisão por zero'); r = o === '*' ? r * b : r / b; } return r; }, s = () => { let r = m(); while (t[i] === '+' || t[i] === '-') r = t[i++] === '+' ? r + m() : r - m(); return r; }; const r = s(); if (i < t.length) throw Error(`sobrou "${t[i]}"`); return r; }
export function aplicarFormulas(c) { const v = () => ({ L: c.l, A: c.a, P: c.p, E: c.parede, R: c.raio, F: c.folga }), erros = {}, lim = { l: [20, 600], a: [20, 600], p: [15, 600], parede: [1.2, 8], raio: [0.5, 60], folga: [0.1, 0.6] }; for (const [k, x] of Object.entries(c.formulas || {})) if (String(x).trim()) try { const r = calcular(x, v()), [mn, mx] = lim[k]; if (r < mn || r > mx) throw Error(`resultado ${r.toFixed(1)} fora de ${mn} a ${mx}`); c[k] = Math.round(r * 100) / 100; } catch (e) { erros[k] = e.message; } return erros; }
// regras de fabricação da carcaça (FDM)
export function dfm(c, leito = [212, 212]) {
  const r = [], ad = (n, t) => r.push([n, t.replace(/(\d)\.(\d)/g, '$1,$2')]), f = FIX[c.fixador] || FIX['M2.5']; ad(c.parede >= 1.2 ? 'ok' : 'er', `Parede de ${c.parede} mm (${Math.floor(c.parede / 0.42)} linhas de 0,42 mm)${c.parede < 1.6 ? ': firme só em peça pequena' : ''}`);
  const d = [c.l, c.a, c.p].sort((x, y) => x - y); ad(d[1] <= Math.min(...leito) && d[2] <= Math.max(...leito) ? 'ok' : 'er', d[1] <= Math.min(...leito) && d[2] <= Math.max(...leito) ? 'Cabe na mesa da impressora' : 'Maior que a mesa da impressora: divida em mais partes');
  if (c.janela?.on) { const v = (c.l - 2 * c.parede) * c.janela.l; ad(v > 60 && c.modo !== 'partido' ? 'at' : 'ok', v > 60 && c.modo !== 'partido' ? `Vão da janela de ${v.toFixed(0)} mm: imprima com a frente para baixo` : 'Vão da janela imprime com a frente para baixo'); }
  if (c.modo !== 'partido') ad('at', 'Inteira, a carcaça fecha tudo por dentro: use Dividir em duas partes para montar a eletrônica'); const [mn, mx] = FOLGAS[c.material] || FOLGAS.PLA; ad(c.folga >= mn ? 'ok' : 'at', c.folga >= mn ? `Folga de ${c.folga} mm serve para ${c.material}` : `Folga de ${c.folga} mm é justa para ${c.material}: use ${mn} a ${mx} mm`);
  if (c.modo === 'partido' && c.bosses) ad((f.boss - f.furo) / 2 >= 1.2 ? 'ok' : 'at', `Parede do fixador ${c.fixador}: ${((f.boss - f.furo) / 2).toFixed(1)} mm`); ad(c.raio >= c.parede ? 'ok' : 'at', c.raio >= c.parede ? 'Cantos arredondados por dentro e por fora' : 'Raio menor que a parede: canto vivo por dentro, quebra mais fácil'); return r;
}
