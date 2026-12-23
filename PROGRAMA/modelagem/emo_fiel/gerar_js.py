"""Grava web/emo_fiel.js com as medidas de medidas_emo.json. Uso: python gerar_js.py"""
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
m = json.load(open(os.path.join(AQUI, 'medidas_emo.json'), encoding='utf-8'))
open(os.path.join(AQUI, '..', '..', 'web', 'emo_fiel.js'),'w',encoding='utf-8',newline='\n').write("""// emo_fiel.js: medidas do EMO tiradas das fotos e o apoio dos pés na mesa.
// GERADO por modelagem/emo_fiel (as medidas vêm de medidas_emo.json; não editar os números à mão). Milímetros; X para a direita de quem olha o rosto, Y para cima, Z para a frente.
export const MEDIDAS_EMO = """+json.dumps(m)+""";

// altura do vidro no ponto (x, y), para a tela acompanhar a barriga dele
export function zVidroEMO(x, y) {
  const r = MEDIDAS_EMO.aro, topo = MEDIDAS_EMO.vidro.topo, n = r.in;
  const s = Math.min(1, ((Math.abs(x) / (r.ia - 0.15)) ** n + (Math.abs(y - r.y) / (r.ib - 0.15)) ** n) ** (1 / n));
  return r.z + 0.2 + (topo - r.z - 0.2) * (1 - s * s) ** 0.8;
}

// Apoio: o pé gira de lado, então o corpo tomba junto para a sola ficar no chão (como o EMO de verdade faz para trocar de pé).
// tornozelos e quadris em radianos; c = balanço do corpo sobre os quadris. Devolve o tombo e o deslocamento do corpo.
export function calcularApoioEMO({ te = 0, td = 0, qe = 0, qd = 0, c = 0 }, yQuadril = 43.7) {
  const { perna, pe } = MEDIDAS_EMO, zp = (perna.frente + perna.tras) / 2, r = pe.raio * 0.8, cc = Math.cos(c), sc = Math.sin(c);
  const pontos = (s, a, q) => {
    const l = [], ca = Math.cos(a - c), sa = Math.sin(a - c), cq = Math.cos(q), sq = Math.sin(q);
    for (const [ix, iz] of [[0.3, r], [r, 0.3], [r * 0.37, r * 0.37]]) for (const x0 of [pe.dentro + ix, pe.fora - ix]) for (const z0 of [pe.tras - zp + iz, pe.frente - zp - iz]) {
      const x = s * (x0 - perna.x), x1 = x * ca + perna.ponta * sa, y1 = x * sa - perna.ponta * ca, x2 = x1 * cq + z0 * sq + s * perna.x, y2 = y1 + perna.ponta - yQuadril;
      l.push([x2 * cc - y2 * sc, x2 * sc + y2 * cc + yQuadril]);
    }
    return l;
  };
  const E = pontos(-1, te, qe), D = pontos(1, td, qd), min = (P, f) => Math.min(...P.map(p => p[0] * Math.sin(f) + p[1] * Math.cos(f)));
  let f = null;
  for (const [cand, P, O] of [[-te, E, D], [-td, D, E]]) if (min(P, cand) <= min(O, cand) + 0.05 && (f === null || Math.abs(cand) > Math.abs(f))) f = cand;
  if (f === null) {                                     // nenhum pé assenta inteiro: apoia na quina dos dois
    let a = -0.7, b = 0.7; const g = v => min(E, v) - min(D, v);
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (g(a) * g(m) <= 0) b = m; else a = m; }
    f = (a + b) / 2;
  }
  const apoiaE = min(E, f) <= min(D, f), s = apoiaE ? -1 : 1, px = s * perna.x;
  return { tombo: f, y: -Math.min(min(E, f), min(D, f)), x: px - (px * Math.cos(f) - perna.ponta * Math.sin(f)), livre: Math.abs(min(E, f) - min(D, f)) };
}
export function apoioEMO(R, bacia, cab) {
  const J = R.juntas, c = cab.rotation.z, v = n => J[n].base + J[n].valor;
  bacia.rotation.z = c;
  for (const L of ['e', 'd']) J['tornozelo_' + L].obj.rotation.z = v('tornozelo_' + L) - c;
  const a = calcularApoioEMO({ te: v('tornozelo_e'), td: v('tornozelo_d'), qe: v('quadril_e'), qd: v('quadril_d'), c }, bacia.position.y);
  R.corpo.userData.y0 ??= R.corpo.position.y;
  R.corpo.rotation.z = a.tombo; R.corpo.position.y = R.corpo.userData.y0 + a.y; R.corpo.position.x = a.x;
  return 0;
}
""")
