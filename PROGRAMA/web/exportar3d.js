// exportar3d.js — tira o robô que está na cena (peças, posições, cores, telas) e devolve uma malha LEVE para a galeria 3D de uma página só.
// Claude, 01/12/2026. Uso (no console da página aberta): const { exportar } = await import('/exportar3d.js'); const d = exportar(window.__app.ator, 260);
// Junta os vértices numa grade (clustering) para ficar com ~30 mil triângulos por robô; guarda a cor, o brilho e a textura das telas.
import * as THREE from 'three';

function b64(buf) {
  const u8 = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function visivel(o) { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; }

export function exportar(ator, celulas = 260) {
  const raiz = ator.R.grupo;
  raiz.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(raiz);
  const diag = caixa.getSize(new THREE.Vector3()).length();
  const cel = diag / celulas;
  const meshes = [];
  raiz.traverse(o => {
    if (!o.isMesh || !visivel(o) || !o.geometry || !o.geometry.attributes.position) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || o.userData.pelo || m.isShaderMaterial && !m.color) return;   // 01/12: camadas de pelo (12 cópias da casca) ficam de fora; a casca-base já leva a cor (galeria ~5x mais leve)
    const g = o.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index;
    const n = pos.count, mw = o.matrixWorld, v = new THREE.Vector3();
    const mapa = new Map(), novoPos = [], novoUv = [], remap = new Int32Array(n);
    const comTextura = !!(m.map && uv);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mw);
      const chave = comTextura ? i : `${Math.round(v.x / cel)},${Math.round(v.y / cel)},${Math.round(v.z / cel)}`;   // tela: não funde (mantém o UV)
      let k = mapa.get(chave);
      if (k === undefined) { k = novoPos.length / 3; mapa.set(chave, k); novoPos.push(v.x, v.y, v.z); if (comTextura) novoUv.push(uv.getX(i), uv.getY(i)); }
      remap[i] = k;
    }
    const tris = [];
    const nt = idx ? idx.count / 3 : n / 3;
    for (let t = 0; t < nt; t++) {
      const a = remap[idx ? idx.getX(t * 3) : t * 3], b = remap[idx ? idx.getX(t * 3 + 1) : t * 3 + 1], c = remap[idx ? idx.getX(t * 3 + 2) : t * 3 + 2];
      if (a !== b && b !== c && a !== c) tris.push(a, b, c);
    }
    if (tris.length < 3) return;   // 1 triângulo já vale (a tela é um plano de 2 triângulos)
    const item = { nome: o.name || (o.userData.peca && o.userData.peca.nome) || 'peça', n: novoPos.length / 3 };
    const q = new Float32Array(novoPos); item.pos = b64(q);
    if (item.n < 65536) { item.idx = b64(new Uint16Array(tris)); item.i16 = true; } else item.idx = b64(new Uint32Array(tris));
    item.tri = tris.length / 3;
    item.cor = m.color ? m.color.getHex() : 0xcccccc; item.opac = m.transparent ? m.opacity : 1; item.rug = m.roughness ?? 0.5; item.metal = m.metalness ?? 0;
    item.emis = m.emissive ? m.emissive.getHex() : 0; item.emisInt = m.emissiveIntensity ?? 0; item.duplo = m.side === THREE.DoubleSide;
    if (comTextura) {
      item.uv = b64(new Float32Array(novoUv));
      const im = m.map.image;
      if (im && im.toDataURL) item.tex = im.toDataURL('image/png');
      item.basico = m.isMeshBasicMaterial;
    }
    meshes.push(item);
  });
  const c = new THREE.Vector3(); caixa.getCenter(c); const s = new THREE.Vector3(); caixa.getSize(s);
  return { id: ator.R.id, nome: ator.R.nome, medidas: ator.R.medidas, centro: [c.x, c.y, c.z], tamanho: [s.x, s.y, s.z], meshes };
}
