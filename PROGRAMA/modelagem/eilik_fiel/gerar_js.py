"""Escreve web/eilik_fiel.js com as medidas que o programa usa. Uso: python gerar_js.py <saida.js>"""
import json, os, sys
a = os.path.dirname(os.path.abspath(__file__)); M = json.load(open(os.path.join(a, 'medidas_eilik.json'), encoding='utf-8'))
m = {k: M[k] for k in ('h', 'v', 'yh', 'yv', 'zf', 'kf', 'bojo', 'yb0', 'yb1', 'YB', 'rb', 'R', 'R2', 'hb', 'braco', 'ombro', 'sensor_y', 'internos')}
open(sys.argv[1], 'w', encoding='utf-8', newline='\n').write("""// eilik_fiel.js: medidas do Eilik tiradas das fotos (modelagem/eilik_fiel). GERADO: não editar os números à mão.
// Milímetros; X para a direita de quem olha o rosto, Y para cima, Z para a frente.
import * as THREE from 'three';
export const MEDIDAS_EILIK = """ + json.dumps(m) + """;
const M = MEDIDAS_EILIK;

// raio do contorno da viseira no ângulo f (0 = em cima)
const raioViseira = f => M.v.reduce((s, a, k) => s + a * Math.cos(k * f), 0);

// Tela do rosto: a viseira inteira, um fio à frente do vidro, com a imagem esticada na caixa dela.
export function telaDoEilik(aneis = 14, voltas = 96, folga = 0.35) {
  const B = []; for (let k = 0; k < 360; k++) { const f = k * Math.PI / 180, r = raioViseira(f) - folga; B.push([r * Math.sin(f), r * Math.cos(f)]); }
  const x1 = Math.max(...B.map(b => b[0])), y0 = Math.min(...B.map(b => b[1])), y1 = Math.max(...B.map(b => b[1]));
  const p = [], uv = [], id = [], poe = (x, y, q) => { p.push(x, M.yv + y, M.zf + M.kf * y + 0.05 + M.bojo * (1 - q ** 2.4)); uv.push(0.5 + x / x1 / 2, (y - y0) / (y1 - y0)); };
  poe(0, 0, 0);
  for (let i = 1; i <= aneis; i++) for (let k = 0; k < voltas; k++) {
    const f = -k / voltas * Math.PI * 2, q = i / aneis, r = (raioViseira(f) - folga) * q; poe(r * Math.sin(f), r * Math.cos(f), q);
    const a = 1 + (i - 1) * voltas + k, b = 1 + (i - 1) * voltas + (k + 1) % voltas;
    if (i === 1) id.push(0, a, b); else id.push(a - voltas, a, b, a - voltas, b, b - voltas);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  return g;
}

// raio do corpo na altura y (interpolação lisa dos pontos medidos)
export function raioCorpoEilik(y) {
  const t = Math.min(1, Math.max(0, (y - M.yb0) / (M.yb1 - M.yb0))), Y = M.YB; let i = 0; while (i < Y.length - 2 && t > Y[i + 1]) i++;
  const h = Y[i + 1] - Y[i], u = (t - Y[i]) / h, d = k => k <= 0 || k >= Y.length - 1 ? 0 : (M.rb[k + 1] - M.rb[k - 1]) / (Y[k + 1] - Y[k - 1]) * h;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * M.rb[i] + (u ** 3 - 2 * u ** 2 + u) * d(i) + (3 * u ** 2 - 2 * u ** 3) * M.rb[i + 1] + (u ** 3 - u ** 2) * d(i + 1);
}

// Letreiro pintado na barriga: pedaço da pele do corpo entre dois ângulos (graus, 0 = frente) e duas alturas.
export function letreiroEilik(a0, a1, y0, y1, desenhar, larg = 512) {
  const alt = Math.round(larg * (y1 - y0) / ((a1 - a0) * Math.PI / 180 * raioCorpoEilik((y0 + y1) / 2))), c = document.createElement('canvas'); c.width = larg; c.height = alt; desenhar(c.getContext('2d'), larg, alt);
  const p = [], uv = [], id = [], nx = 24, ny = 10;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (a0 + (a1 - a0) * i / nx) * Math.PI / 180, y = y0 + (y1 - y0) * j / ny, r = raioCorpoEilik(y) + 0.12; p.push(r * Math.sin(a), y, r * Math.cos(a)); uv.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; id.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
""")
