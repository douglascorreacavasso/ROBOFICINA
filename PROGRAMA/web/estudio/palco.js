// palco.js: a cena 3D nas telas novas. O mesmo canvas passeia entre os palcos; aqui ficam piso, cubo de navegação, eixos, rótulos e balão.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ponte } from './ponte.js';
import { $, $$, ic, lim, esc } from './base.js';

let A = null, M = null, host = null, piso = null, decor = [], cubo = null, eixos = null, claro = false;
const rotulos = new Map(), v3 = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4();
export const palco = { get host() { return host; }, get M() { return M; }, grupo: new THREE.Group() };   // grupo: desenhos da mesa atual (cones, arcos, cotas)

function fundo(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const x = cv.getContext('2d'), g = x.createRadialGradient(256, 150, 20, 256, 170, 330);
  if (c) { g.addColorStop(0, '#f3f7f9'); g.addColorStop(1, '#c3d0d8'); } else { g.addColorStop(0, '#2c3f4f'); g.addColorStop(1, '#131d28'); }
  x.fillStyle = g; x.fillRect(0, 0, 512, 320); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// piso de grade com linhas de espessura constante que somem com a distância
export function criarPiso(passo = 10, raio = 900) {
  const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { passo: { value: passo }, raio: { value: raio }, cor: { value: new THREE.Color(claro ? 0x5b7485 : 0x7fa6b8) }, centro: { value: new THREE.Vector2(0, 40) } },
    vertexShader: 'varying vec2 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float passo,raio; uniform vec3 cor; uniform vec2 centro; varying vec2 p; float g(float s){ vec2 c=p/s, d=fwidth(c), a=abs(fract(c-.5)-.5)/d; float fade=1.-smoothstep(.25,.7,max(d.x,d.y)); return (1.-min(min(a.x,a.y),1.))*fade; } void main(){ float d=length(p-centro)/raio; float f=pow(max(0.,1.-d),1.5); float a=(g(passo)*.16+g(passo*10.)*.4)*f; gl_FragColor=vec4(cor,a); }' });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(raio * 2, raio * 2), mt); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.renderOrder = -1; o.raycast = () => {}; return o;
}
export function iniciarPalco(app) {
  A = app; M = A.M;
  decor = M.cena.children.filter(o => o.isMesh || o === A.extras.luminaria);
  piso = criarPiso(); const g = new THREE.Group(); g.add(piso); const s = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.ShadowMaterial({ opacity: 0.28 })); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; s.raycast = () => {}; g.add(s); palco.pisoGrupo = g; M.cena.add(g);
  M.cena.add(palco.grupo);
  ponte.aoQuadro.push(quadro); ponte.aoFalar.push(() => { tBalao = performance.now(); });
}
export function aparencia({ madeira = false, tema = false, chao = true } = {}) {
  claro = tema; for (const o of decor) o.visible = madeira; palco.pisoGrupo.visible = chao && !madeira;
  M.cena.background?.dispose?.(); M.cena.background = fundo(tema); piso.material.uniforms.cor.value.set(tema ? 0x5b7485 : 0x7fa6b8); palco.claro = tema; palco.madeira = madeira;
}
export const passoGrade = v => { piso.material.uniforms.passo.value = v; };
let tBalao = 0;

// põe o canvas dentro de `el`. op: { cubo, eixos }
export function montar(el, op = {}) {
  host = el; limparDesenhos(); el.append($('#cena')); ponte.visivel = true;
  cubo?.remove(); eixos?.remove(); cubo = eixos = null;
  if (op.cubo !== false) {
    cubo = document.createElement('div'); cubo.className = 'cubo'; const r = 23;
    cubo.innerHTML = `<div class="rot">${[['frente', 'FRENTE', ''], ['tras', 'TRÁS', 'rotateY(180deg)'], ['dir', 'DIR.', 'rotateY(90deg)'], ['esq', 'ESQ.', 'rotateY(-90deg)'], ['cima', 'CIMA', 'rotateX(90deg)'], ['baixo', 'BAIXO', 'rotateX(-90deg)']].map(([k, n, t]) => `<button data-v="${k}" style="transform:${t} translateZ(${r}px)" title="Ver ${n.toLowerCase()}">${n}</button>`).join('')}</div>`;
    el.append(cubo); $$('button', cubo).forEach(b => b.onclick = () => olhar(b.dataset.v)); cubo.ondblclick = () => olhar('tres4');
  }
  if (op.eixos !== false) { eixos = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); eixos.setAttribute('class', 'eixos'); eixos.setAttribute('viewBox', '-33 -33 66 66'); eixos.innerHTML = [['X', '#f0736a'], ['Y', '#4fcf97'], ['Z', '#5aa9f0']].map(([n, c]) => `<line stroke="${c}" stroke-width="2"/><text fill="${c}" font-size="11" font-weight="600" text-anchor="middle" dominant-baseline="central">${n}</text>`).join(''); el.append(eixos); }
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
}
export function desmontar() {
  limparDesenhos(); ponte.visivel = false; ponte.alternativa = null; ponte.toque = true; ponte.filtroPeca = null; ponte.proativo = true; host = null;
  cubo?.remove(); eixos?.remove(); cubo = eixos = null; $('#deposito').append($('#cena'), $('#painel'), $('#mexer'), $('#notas')); $('#balao').style.display = 'none';
}
export function limparDesenhos() {
  for (const [, r] of rotulos) r.el.remove(); rotulos.clear();
  palco.grupo.traverse(o => { o.geometry?.dispose(); if (o.material && !o.userData.compartilhado) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); palco.grupo.clear();
}
// rótulo preso a um ponto da cena. pos: Vector3 ou função que devolve Vector3 (ou null para esconder)
export function rotulo(id, texto, pos, classe = '', onde = null) {
  let r = rotulos.get(id); if (!r) { const el = document.createElement('div'); (onde || host)?.append(el); r = { el }; rotulos.set(id, r); }
  r.el.className = 'rot3d ' + classe; if (r.t !== texto) { r.el.innerHTML = r.t = texto; } r.pos = pos; return r.el;
}
export const tirarRotulo = p => { for (const [k, r] of [...rotulos]) if (k.startsWith(p)) { r.el.remove(); rotulos.delete(k); } };
const cam = () => ponte.alternativa?.camera || M.camera, ctl = () => ponte.alternativa?.controles || M.controles;
export function naTela(p) { const c = cam(), w = host.clientWidth, h = host.clientHeight; v3.copy(p).project(c); return { x: (v3.x + 1) / 2 * w, y: (1 - v3.y) / 2 * h, fora: v3.z > 1 }; }
function quadro() {
  if (!host) return; const c = cam(); c.updateMatrixWorld(); q.copy(c.quaternion).invert();
  if (cubo) { m4.makeRotationFromQuaternion(q); const e = m4.elements; cubo.firstElementChild.style.transform = `matrix3d(${[e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1].map(n => n.toFixed(4)).join(',')})`; }
  if (eixos) [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, i) => { v3.set(...a).applyQuaternion(q); const l = eixos.children[i * 2], t = eixos.children[i * 2 + 1]; l.setAttribute('x2', v3.x * 20); l.setAttribute('y2', -v3.y * 20); t.setAttribute('x', v3.x * 27); t.setAttribute('y', -v3.y * 27); });
  const postos = []; for (const [id, r] of rotulos) { const p = typeof r.pos === 'function' ? r.pos() : r.pos; if (!p) { r.el.style.display = 'none'; continue; } const s = naTela(p); r.el.style.display = s.fora ? 'none' : ''; 
    if (id.startsWith('s_') && !s.fora) { // etiquetas de sensores vizinhos não ficam uma por cima da outra
      if (r.m !== r.t) { r.m = r.t; r.w = r.el.offsetWidth; r.h = r.el.offsetHeight; }
      for (let k = 0; k < 6; k++) { const o = postos.find(o => Math.abs(o.x - s.x) < (o.w + r.w) / 2 + 4 && Math.abs(o.y - s.y) < (o.h + r.h) / 2 + 3); if (!o) break; s.y = o.y + (o.h + r.h) / 2 + 4; }
      postos.push({ x: s.x, y: s.y, w: r.w, h: r.h });
    }
    r.el.style.left = s.x + 'px'; r.el.style.top = s.y + 'px'; }
  const b = $('#balao'); if (b.style.display === 'block' && A.ator && !ponte.alternativa) { const a = A.ator, w = host.clientWidth, h = host.clientHeight; v3.set(a.pos.x, a.altura + (a.R.envelope?.a || a.R.medidas.a || 100) * 0.92, a.pos.y); const t = naTela(v3); const bx = lim(t.x + 60, 10, w - b.offsetWidth - 10), by = lim(t.y - b.offsetHeight - 8, 58, Math.max(60, h - b.offsetHeight - 120)); b.style.left = bx + 'px'; b.style.top = by + 'px'; }
}
// ângulos do cubo: valem para o robô e para as cenas próprias das mesas
const DIR = { frente: [0, 0.12, 1], tras: [0, 0.12, -1], dir: [1, 0.12, 0], esq: [-1, 0.12, 0], cima: [0.001, 1, 0.02], baixo: [0.001, -1, 0.02], tres4: [0.62, 0.55, 0.78] };
export function olhar(v, dist = null) { const c = cam(), k = ctl(), d = dist || c.position.distanceTo(k.target), n = new THREE.Vector3(...(DIR[v] || DIR.tres4)).normalize(); c.position.copy(k.target).addScaledVector(n, d); k.update(); }
// enquadra o robô deixando livre a faixa de baixo do palco (caixa de conversa, painéis flutuantes)
export function enquadrarLivre(v = 'tres4', { baixo = 0, folga = 1.08 } = {}) { A.enquadrar(v); aproximar(folga); if (baixo) { const c = M.camera, d = c.position.distanceTo(M.controles.target), h = 2 * d * Math.tan(c.fov * Math.PI / 360) * baixo / 2, u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion).multiplyScalar(-h); c.position.add(u); M.controles.target.add(u); M.controles.update(); } }
export function aproximar(f) { const c = cam(), k = ctl(); c.position.sub(k.target).multiplyScalar(f).add(k.target); k.update(); }
export function centrar(alvo, dist, v = 'tres4') { ctl().target.copy(alvo); olhar(v, dist); }

// cena própria (carcaça paramétrica, leito): mesma luz, mesmo renderer
export function cenaPropria({ raio = 700, passo = 10 } = {}) {
  const cena = new THREE.Scene(); cena.background = M.cena.background; cena.environment = M.cena.environment;
  cena.add(new THREE.HemisphereLight(0xffffff, 0x31404d, 0.7)); const s = new THREE.DirectionalLight(0xffffff, 1.7); s.position.set(260, 520, 380); cena.add(s); const s2 = new THREE.DirectionalLight(0x9fd8ff, 0.5); s2.position.set(-400, 200, -300); cena.add(s2);
  const p = criarPiso(passo, raio); p.material.uniforms.centro.value.set(0, 0); cena.add(p);
  const camera = new THREE.PerspectiveCamera(32, 1, 2, 30000); camera.position.set(260, 230, 420);
  const controles = new OrbitControls(camera, M.renderer.domElement); controles.enableDamping = true; controles.dampingFactor = 0.12; controles.enabled = false; controles.minDistance = 30; controles.maxDistance = 5000;
  return { cena, camera, controles, piso: p, ligar() { ponte.alternativa = this; controles.enabled = true; M.controles.enabled = false; this.cena.background = M.cena.background; }, desligar() { if (ponte.alternativa === this) ponte.alternativa = null; controles.enabled = false; M.controles.enabled = true; }, fim() { this.desligar(); controles.dispose(); cena.traverse(o => { o.geometry?.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); } };
}
const rc = new THREE.Raycaster();
export function raioDoMouse(e) { const r = M.renderer.domElement.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam()); return rc; }

// barra Montado / Raio-X / Explodido / Comparar com Foto / câmera
export function barraVista(extra = '', op = {}) {
  const m = A.modoVista, b = (k, i, n, on, tit = '', dis = '') => `<button data-vb="${k}" class="${on ? 'on' : ''}" title="${esc(tit || n)}" aria-pressed="${!!on}" ${dis}>${ic(i)}${n}</button>`;
  return `<div class="flut cima" data-barra>${b('montado', 'ok', 'Montado', m === 'montado')}${b('raiox', 'cubo', 'Raio-X', m === 'raiox', 'Casca transparente: mostra placa, servos e sensores')}${b('explodido', 'explodir', 'Explodido', m === 'explodido')}<input type="range" data-explode min="0" max="100" value="${Math.round(A.fatorExplode * 50)}" aria-label="Afastamento das peças" title="Afastamento das peças" style="width:90px" ${m === 'explodido' ? '' : 'hidden'}>${op.foto === false ? '' : b('foto', 'foto', 'Comparar com Foto', false, op.semFoto || 'Foto real ao lado do modelo', op.semFoto ? 'disabled' : '')}<span class="sep"></span>${b('camera', 'camera', '', false, 'Salvar imagem da cena')}${extra}</div>`;
}
export function ligarBarra(raiz, aoMudar = () => {}, aoFoto = () => {}) {
  $$('[data-vb]', raiz).forEach(b => b.onclick = () => { const k = b.dataset.vb; if (k === 'camera') return $('#bFotoCena').click(); if (k === 'foto') return aoFoto(b); vista(k, raiz); aoMudar(k); });
  const x = $('[data-explode]', raiz); if (x) x.oninput = () => { A.fatorExplode = x.value / 50; A.aplicarVista(); };
}
export function vista(k, raiz = document) { A.modoVista = k; if (k === 'explodido' && !A.fatorExplode) A.fatorExplode = 1; A.aplicarVista(); $$('[data-vb]', raiz).forEach(o => { if (['montado', 'raiox', 'explodido'].includes(o.dataset.vb)) { o.classList.toggle('on', o.dataset.vb === k); o.setAttribute('aria-pressed', o.dataset.vb === k); } }); const x = $('[data-explode]', raiz); if (x) { x.hidden = k !== 'explodido'; x.value = A.fatorExplode * 50; } }
