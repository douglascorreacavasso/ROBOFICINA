// emo_fiel.js: medidas do EMO tiradas das fotos e o apoio dos pés na mesa.
// GERADO por modelagem/emo_fiel (as medidas vêm de medidas_emo.json; não editar os números à mão). Milímetros; X para a direita de quem olha o rosto, Y para cima, Z para a frente.
export const MEDIDAS_EMO = {"cabeca": {"a": 35.02, "b": 34.23, "n": 3.58, "y": 76.08, "tras": -37.48, "meio": 5.59, "frente": 26.05, "fim": 35.93, "m_tras": 4.49, "m_frente": 2.67, "emenda": 19.13}, "aro": {"a": 30.28, "b": 28.01, "n": 3.5, "ia": 26.25, "ib": 23.61, "in": 3.77, "y": 77.37, "z": 28.4}, "vidro": {"topo": 31.6}, "camera": {"y": 99.19, "recorte": 3.4, "lente": 0.9}, "microfones": {"x": 18.28, "z_frente": 15.27, "z_tras": -21.48, "r": 0.65}, "fone": {"y": 76.95, "z": -2.85, "x_aro": 35.47, "r_aro": 18.39, "r_led": 15.84, "r_tampa": 13.8, "x_face": 47.5, "r_disco": 9.65, "r_furo": 4.4}, "arco": {"a": 46.41, "b": 44.35, "y": 76.28, "n": 2.73, "z": -3.47, "larg": 13.83, "esp": 2.61, "verde0": 25.89, "verde1": 31.83}, "perna": {"x": 16.98, "larg": 15.87, "esp": 4.4, "frente": 20.22, "tras": -24.95, "topo": 43.1, "ponta": 14.41, "raio": 7.4, "led": 13.0}, "pe": {"dentro": 4.09, "fora": 47.55, "frente": 27.5, "tras": -30.4, "raio": 11.17, "sola": 2.9, "aba": 6.25}, "bloco": {"dentro": 5.34, "fora": 43.07, "frente": 15.34, "tras": -20.51, "topo": 21.74, "saida": 0.77, "raio": 5.63, "raio_v": 7.44}, "skate": {"x0": -81, "x1": 67.5, "meia_larg": 33.9, "z": -3.7, "n": 4.8, "n_ponta": 2.9, "topo": -0.4, "x_dobra": -20, "sobe": 14, "curva": 2.3, "friso": 3.4, "fundo": -11.6}, "parede": {"casca": 1.8, "pe": 1.6}};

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
