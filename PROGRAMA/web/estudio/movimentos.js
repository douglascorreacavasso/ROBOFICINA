// movimentos.js: GIFs que mostram o robô em movimento, um quadrinho por movimento e com o nome dele escrito.
//   motores: cada motor trabalha sozinho; em laranja, tudo o que ele leva junto. Roda sem motor também aparece, dizendo que gira solta.
//   acoes:   os motores juntos (levantar só uma perna, virar, acenar, andar, dançar).
// O robô assenta no chão em todo quadro: a posição sai do centro de massa das peças e dos pontos que tocam o piso.
import * as THREE from 'three';
import { E } from './nucleo.js';
import { massas } from './engenharia.js';
import { raleia, zero, foto, camera, tela, letra, caixa, cabe, linhas, lado, curto, nome } from './ficha.js';

const G = 180 / Math.PI, V3 = THREE.Vector3, LAR = new THREE.Color(0xff7a1a), v = new V3(), TX = '#17222b', TX2 = '#566572';
const DIR = Array.from({ length: 220 }, (_, i) => { const y = 1 - (i + .5) / 110, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const sen = u => Math.sin(2 * Math.PI * u), graus = r => `${Math.round(r * G)}°`;

// ---------------------------------------------------------------- chão
/** pontos de fora de cada peça (nas 220 direções) e o peso dela: guardados uma vez, no lugar da própria peça */
function corpoDe(R) {
  const l = []; let i = 0; R.grupo.updateMatrixWorld(true); const ms = massas(R);
  for (const o of R.pecas) {
    const m = ms.l[i++], inv = o.matrixWorld.clone().invert(), P = [], g = o.userData.peca; if (g.acessorio) continue;
    o.traverse(k => { if (!k.isMesh || !k.visible || k !== o && R.pecas.includes(k)) return; const p = k.geometry?.attributes.position; if (!p) return; const T = inv.clone().multiply(k.matrixWorld), b = DIR.map(() => [-1e9, 0]), s = Math.max(1, Math.floor(p.count / 6000)); for (let n = 0; n < p.count; n += s) { v.fromBufferAttribute(p, n).applyMatrix4(T); for (let d = 0; d < DIR.length; d += 1) { const q = v.x * DIR[d][0] + v.y * DIR[d][1] + v.z * DIR[d][2]; if (q > b[d][0]) b[d] = [q, n]; } } for (const n of new Set(b.map(x => x[1]))) P.push(new V3().fromBufferAttribute(p, n).applyMatrix4(T)); });
    l.push({ o, P, m: m.m, c: m.cen.clone().applyMatrix4(inv) });
  }
  return l;
}
const pontos = K => { const r = []; for (const k of K) for (const p of k.P) r.push(p.clone().applyMatrix4(k.o.matrixWorld)); return r; };
/** deita o robô no chão: a menor altura do centro de massa perto da posição atual. Devolve quanto ele inclinou sozinho (graus). */
export function assenta(R, K) {
  R.grupo.updateMatrixWorld(true); let t = 0; const c = new V3(); for (const k of K) { c.addScaledVector(v.copy(k.c).applyMatrix4(k.o.matrixWorld), k.m); t += k.m; } c.divideScalar(t || 1);
  let P = pontos(K); const lo = Math.min(...P.map(p => p.y)), alt = Math.max(...P.map(p => p.y)) - lo; P = P.filter(p => p.y < lo + alt * .55).map(p => p.sub(c));
  const h = (a, b) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); let m = 1e9; for (const p of P) { const y = p.x * sb + (p.y * ca - p.z * sa) * cb; if (y < m) m = y; } return -m; };   // gira em x, depois em z
  let a = 0, b = 0, q = h(0, 0), s = 1 / G; for (let n = 0; n < 220 && s > .02 / G; n++) { let ok = false; for (const [x, y] of [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [s, -s], [-s, s], [-s, -s]]) { const z = h(a + x, b + y); if (z < q - 1e-5) { q = z; a += x; b += y; ok = true; break; } } if (!ok) s /= 2; if (Math.hypot(a, b) > 40 / G) break; }
  const g = R.grupo, Q = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), b).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), a)); g.position.sub(c).applyQuaternion(Q).add(new V3(c.x, q, c.z)); g.quaternion.premultiply(Q); g.updateMatrixWorld(true); return Math.hypot(a, b) * G;
}

// ---------------------------------------------------------------- roteiro
const dentro = (o, pai) => { for (let p = o; p; p = p.parent) if (p === pai) return true; return false; };
const centro = o => new THREE.Box3().setFromObject(o).getCenter(new V3());
/** motor que move a junta ou a roda: o que tem o corpo mais perto do eixo dela */
const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const SINON = { pata: ['pata', 'ombro', 'perna', 'quadril'], perna: ['perna', 'quadril', 'coxa'], braco: ['braco', 'ombro'], cintura: ['cintura', 'tronco'], cabeca: ['cabeca', 'pescoco'], coxa: ['coxa', 'quadril', 'perna'], giro: ['giro', 'gira'], cotovelo: ['cotovelo'] }, MEMBRO = /ombro|braco|perna|quadril|cabeca|orelha|cintura|tornozelo|joelho|cotovelo/g;
function motorDe(R, obj, perto, n = '') { const p = obj.getWorldPosition(new V3()), ce = centro(obj); const rt = sem(R.juntas[n]?.rotulo || ''), gira = /gira|giro/.test(n + rt), sobe = !gira && /levanta|abre e fecha|sobe/.test(rt) || /^coxa_/.test(n), mot = R.pecas.filter(o => o.userData.peca.categoria === 'motor').map(o => sem(o.userData.peca.nome)), pal = [...`${rt} ${n}`.matchAll(/(cintura|pata|cotovelo|cabeca|pescoco|braco|orelha|quadril|tornozelo|coxa|joelho|perna|giro|inclina)/g)].map(m => m[1]).reverse().find(x => mot.some(w => (SINON[x] || [x]).some(y => w.includes(y)))), ld = /_([ed])$/.exec(n)?.[1], casa = q => { const w = sem(q); return !!pal && !(sobe && /gira/.test(w)) && !(gira && /levanta/.test(w)) && (SINON[pal] || [pal]).some(x => w.includes(x)) && (!ld || new RegExp(`\\b${ld}(?:squerd[oa]|ireit[oa])?\\b`).test(w)); }, certo = R.pecas.some(o => o.userData.peca.categoria === 'motor' && casa(o.userData.peca.nome)); let m = null, k = certo ? 1e9 : perto; for (const o of R.pecas) { const d = o.userData.peca; if (d.categoria !== 'motor' || certo && !casa(d.nome) || /roda|esteira/i.test(d.nome) && perto > 20) continue; const e = new THREE.Box3().setFromObject(o).distanceToPoint(p) + .04 * centro(o).distanceTo(ce); if (e < k) { k = e; m = d.nome; } }
  if (m && !certo) { const seus = [...`${rt} ${n}`.matchAll(/cintura|pata|cotovelo|cabeca|pescoco|braco|orelha|quadril|tornozelo|coxa|joelho|perna/g)].flatMap(x => SINON[x[0]] || [x[0]]), dele = sem(m).match(MEMBRO); if (seus.length && dele && !dele.some(x => seus.includes(x)) || sobe && /gira/.test(sem(m)) || dele && Object.entries(R.juntas).some(([k, j]) => k !== n && !j.virtual && dele.some(x => sem(`${k} ${j.rotulo || ''}`).includes(x)) && !dele.some(x => `${rt} ${n}`.includes(x)))) return null; }
  return m; }
const rot = (R, n) => { const s = lado(R.juntas[n].rotulo || n).replace(/\s*\([^)]*\)/g, '').split(';')[0].replace(/ (no eixo|sobre a|para os lados).*/, '').trim(); return s[0].toUpperCase() + s.slice(1); };
const mais = (R, n) => /\(([^;)]*)/.exec(R.juntas[n].rotulo || '')?.[1] || '';

function cenasCame(R){
 const pernas=Object.keys(R.juntas).filter(n=>/^perna_/.test(n));
 const bracos=['braco_e','braco_d'];
 const alvos=ns=>ns.map(n=>R.juntas[n].obj);
 const veio=R.pecas.find(o=>o.userData.peca.nome.startsWith('Disco de cames'));
 const patas=u=>Object.fromEntries(pernas.map((n,i)=>[n,Math.max(0,Math.cos(u*2*Math.PI+i*Math.PI))*Math.min(.175,R.juntas[n].max)]));
 const gesto=u=>Object.fromEntries(bracos.map(n=>[n,sen(u)*(sen(u)>0?R.juntas[n].max:-R.juntas[n].min)*.9]));
 return [
   {t:'Pernas em dois trios',s:'Um motor confirmado; disco e marcha ilustrativos, não homologados',alvo:[veio,...alvos(pernas)],pose:patas,came:veio},
   {t:'Braços sincronizados',s:'Manivela comum • melhoria proposta',alvo:alvos(bracos),pose:gesto}
 ];
}
export function cenasMotores(R) {
  if(R.semDirecao)return cenasCame(R);
  const L = [], J = Object.entries(R.juntas).filter(([, j]) => !j.virtual && j.max - j.min > .02), fam = {}; for (const [n] of J) (fam[n.replace(/_?\d+$/, '')] ||= []).push(n);
  for (const [f, l] of Object.entries(fam)) for (const n of l.length > 2 && /_?\d+$/.test(l[0]) ? l.slice(0, 1) : l) {
    const j = R.juntas[n], m = /balan/.test(n) ? null : motorDe(R, j.obj, 45, n), iguais = l.length > 2 && /\d$/.test(n) ? ` · mais ${l.length - 1} iguais` : '';
    const ombros = n === 'corpo_inclina' && R.juntas.pata_ed; L.push({ t: ombros ? 'Corpo e cabeça' : rot(R, n), s: ombros ? `os dois motores do ombro juntos · ${graus(j.min)} a ${graus(j.max)}` : `${m ? curto(m) : /balan/.test(n) ? 'balanço do corpo' : 'sem motor desenhado'} · ${graus(j.min)} a ${graus(j.max)}${iguais}`, alvo: [j.obj], x: j.obj.getWorldPosition(new V3()).x, eixo: j.eixo, pose: u => ({ [n]: (sen(u) > 0 ? sen(u) * j.max : -sen(u) * j.min) }), extra: mais(R, n) });
  }
  const rd = {}; for (const r of R.rodas) { if(r.userData?.suporte)continue; const p = (r.obj || r).getWorldPosition(new V3()); (rd[`${Math.round(p.y / 6)}_${Math.round(p.z / 6)}`] ||= []).push([r, p]); }
  if (R.esteiras.length && R.rodas.length) { L.push({ t: 'Rodas dentadas', s: 'a esteira leva todas juntas', alvo: R.rodas, x: 1, eixo: 'x', anda: 1, marca: 1, pose: () => ({}) }); for (const k in rd) delete rd[k]; }
  const E2 = Object.values(rd).sort((a, b) => b[0][1].z - a[0][1].z); E2.forEach((l, i) => { const m = motorDe(R, l[0][0], 14) || motorDe(R, l[0][0], 40), nm = E2.length < 2 ? 'Rodas' : i === 0 ? 'Rodas da frente' : i === E2.length - 1 ? 'Rodas de trás' : 'Rodas do meio'; L.push({ t: nm, s: m ? `${curto(m).replace(/^Estator do m/, 'M').replace(/ (esquerd|direit)[oa]$/, '')} em cada uma` : 'sem motor: giram soltas quando ele anda', alvo: l.map(x => x[0]), x: 1, eixo: 'x', anda: 1, marca: 1, pose: () => ({}) }); });
  if (R.esteiras.length) L.push({ t: 'Esteiras', s: 'um motor de cada lado', alvo: R.esteiras, x: 1, eixo: 'x', anda: 1, pose: () => ({}) });
  return L;
}

export function cenasAcoes(R) {
  if(R.semDirecao){
    const [p,b]=cenasCame(R);
    return [{...p,t:'Avança em linha reta',marcha:1,anda:1},{...b,t:'Saudação'},{...p,t:'Dança',s:'Animação ilustrativa; transmissão real pendente de verificação',pose:u=>({...p.pose(u),...b.pose(u*2)})}];
  }
  const js = Object.keys(R.juntas).filter(n => !R.juntas[n].virtual), tem = n => js.includes(n), acha = r => js.filter(n => r.test(n)), L = [], lim = (n, k) => k > 0 ? R.juntas[n].max * k : -R.juntas[n].min * k, sobe = u => Math.max(0, Math.min(1, (u < .5 ? u : 1 - u) * 5)), roda = ['rodas', 'esteira'].includes(R.locomocao) && (R.rodas.length || R.esteiras.length);
  const C = (t, s, pose, x = {}) => L.push({ t, s, pose, alvo: [], ...x });
  if(tem('giro_base')) C('Giro na base','Motor do prato • base imóvel',u=>({giro_base:lim('giro_base',sen(u))}));
  const pt = acha(/^pata_[ed]d$/), or = acha(/orelha/), br = acha(/^braco/), cb = acha(/cabeca_giro|pescoco_giro|^cabeca$|cintura/), inc = acha(/cabeca_inclina|^pescoco$|prato|corpo_inclina/), pe = acha(/^perna_[ed]$/);
  if (pt.length === 2) {   // duas pernas, cada uma com o seu motor de ombro
    const [e, d] = pt, ci = tem('corpo_inclina'), sorte = n => (u, f = 1, t = 1) => { const k = sobe(u); return { [n]: lim(n, -1) * k * f, ...(ci ? { corpo_inclina: lim('corpo_inclina', -1) * Math.min(1, sobe(u) * 1.6) * t } : {}) }; };
    for (const [n, l, x] of [[e, 'esquerda', -1], [d, 'direita', 1]]) C(`Levanta só a perna ${l}`, 'um motor levanta, o outro inclina o corpo', sorte(n), { x, levanta: n });
    C('Uma perna de cada vez', 'os dois motores do ombro, alternados', (u, f = 1, t = 1) => ({ [e]: lim(e, -1) * Math.max(0, sen(u)) * f, [d]: lim(d, -1) * Math.max(0, -sen(u)) * f, ...(ci ? { corpo_inclina: lim('corpo_inclina', -1) * t } : {}) }), { x: -.4, levanta: e, u: .25 });
    C('Abaixa e levanta o corpo', 'os dois motores do ombro juntos', u => ({ [e]: lim(e, -.35) * sobe(u), [d]: lim(d, -.35) * sobe(u), ...(tem('corpo_inclina') ? { corpo_inclina: lim('corpo_inclina', 1) * sobe(u) } : {}) }), { x: 1, eixo: 'x' });
  }
  if (br.length) { C('Acena', curto(rot(R, br.at(-1))), u => ({ [br.at(-1)]: lim(br.at(-1), .6 * sobe(u)) + (sobe(u) >= 1 ? lim(br.at(-1), .38) * Math.sin(u * 40) : 0) }), { x: 1 }); if (br.length > 1) C('Levanta os dois braços', 'os dois motores dos braços', u => Object.fromEntries(br.map(n => [n, lim(n, (Math.abs(R.juntas[n].min) > R.juntas[n].max ? -.95 : .95) * sobe(u))]))); }
  if (cb.length) C('Olha para os dois lados', cb.map(n => curto(rot(R, n))).slice(0, 2).join(' e '), u => Object.fromEntries(cb.map(n => [n, lim(n, .9 * sen(u))])));
  if (inc.length) C('Diz que sim', inc.map(n => curto(rot(R, n))).slice(0, 2).join(' e '), u => Object.fromEntries(inc.map(n => [n, lim(n, .85 * sen(u * 2))])), { x: 1, eixo: 'x' });
  if (or.length > 1) C('Mexe as orelhas', 'um motor em cada orelha', u => ({ [or[0]]: lim(or[0], .8 * sen(u)), [or[1]]: lim(or[1], -.8 * sen(u)) }));
  if (pe.length === 2) C('Balança as pernas', 'os dois motores das pernas', u => ({ [pe[0]]: lim(pe[0], .8 * sen(u)), [pe[1]]: lim(pe[1], -.8 * sen(u)) }), { x: 1, eixo: 'x' });
  const qd = acha(/^quadril_/), tz = acha(/^tornozelo_/);
  if (qd.length === 2 && tz.length === 2) {   // anda em dois pés: quadril gira a perna, pé tomba de lado
    C('Joga o corpo para os lados', 'os dois motores dos pés juntos', u => ({ [tz[0]]: lim(tz[0], .8 * sen(u)), [tz[1]]: lim(tz[1], .8 * sen(u)) }));
    C('Rebola', 'os dois motores do quadril', u => ({ [qd[0]]: lim(qd[0], .9 * sen(u * 2)), [qd[1]]: lim(qd[1], .9 * sen(u * 2)) }));
    C('Tira um pé do chão', 'o motor do pé de apoio joga o peso para o lado', u => ({ [tz[0]]: lim(tz[0], -.6) * Math.max(0, sen(u)), [tz[1]]: lim(tz[1], -.6) * Math.max(0, -sen(u)) }));
    C('Dança', 'os quatro motores ao mesmo tempo', u => ({ [qd[0]]: lim(qd[0], .85 * sen(u * 2)), [qd[1]]: lim(qd[1], .85 * sen(u * 2)), [tz[0]]: lim(tz[0], .6 * sen(u)), [tz[1]]: lim(tz[1], .6 * sen(u)) }));
  }
  if (R.locomocao === 'pernas') { const g = acha(/^coxa_1$|^perna_1$/)[0]; if (g && !R.semDirecao) C('Levanta só uma perna', curto(rot(R, g)), u => ({ [g]: lim(g, (Math.abs(R.juntas[g].min) > R.juntas[g].max ? -1 : 1) * sobe(u)) }), { alvo: [R.juntas[g].obj] }); C('Anda para a frente', 'as pernas trabalham juntas', null, { anda: 1, marcha: 1 }); if(!R.semDirecao) C('Vira no lugar', 'as pernas trabalham juntas', null, { vira: 1, marcha: 1 }); }
  if (roda) { C('Anda para a frente e volta', 'rodas dos dois lados no mesmo sentido', () => ({}), { anda: 1 }); C('Vira no lugar', 'um lado vai, o outro volta', () => ({}), { vira: 1 }); }
  const bl = js.filter(n => /balan/.test(n)); if (bl.length) C('Balança', 'peso embaixo: ele volta sozinho', u => Object.fromEntries(bl.map(n => [n, lim(n, .95 * sen(u * 2))])));
  const dn = [...cb, ...br, ...or, ...inc, ...pt, ...bl]; if (dn.length > 1) C('Dança', `${dn.length} movimentos ao mesmo tempo`, u => Object.fromEntries(dn.map((n, i) => [n, lim(n, (pt.includes(n) ? .5 : .75) * sen(u * 2 + (i % 2 ? .5 : 0)))])), roda ? { giro: .35 } : {});
  return L;
}

// ---------------------------------------------------------------- filme
const LADO = 270, TXT = 62;
export async function filme(tipo, aoQuadro, { quadros = 28, fps = 9, max = 9 } = {}) {
  const a = E.A.ator, R = a.R, g = R.grupo; a.cancelar(); a.ocupado = true; const p0 = a.pos.clone(), ang0 = a.ang, od0 = a.odometro || 0, vel0 = Object.values(R.juntas).map(J => [J, J.vel]), larg = R.medidas.l; a.pos.set(0, 0); a.ang = 0; zero(R); a.aplicarPosicao();
  const pelo = raleia(R, 3), K = corpoDe(R), cenas = (tipo === 'motores' ? cenasMotores : cenasAcoes)(R).slice(0, max), aviso = []; if (!cenas.length) { fim(); return null; }
  const n_ = cenas.length, col = n_ > 6 && n_ < 9 || n_ > 9 ? 4 : n_ === 4 ? 2 : Math.min(3, n_), lin = Math.ceil(cenas.length / col), W = col * LADO, H = 44 + lin * (LADO + TXT), fotos = [], bolas = [];
  for (const [ci, c] of cenas.entries()) {
    if (c.marca) for (const r of c.alvo) { const bx = new THREE.Box3().setFromObject(r), t = bx.getSize(new V3()), p = r.getWorldPosition(new V3()), m = new THREE.Mesh(new THREE.SphereGeometry(t.y * .1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.copy(r.worldToLocal(new V3(p.x > 0 ? bx.max.x : bx.min.x, p.y + t.y * .36, p.z))); r.add(m); bolas.push(m); }
    const tinta = []; for (const o of R.pecas) if (c.alvo.some(t => dentro(o, t))) o.traverse(k => { if (k.isMesh && k.material && !Array.isArray(k.material) && k.material.color && (k === o || !R.pecas.includes(k))) { if (k.material.isShaderMaterial) { const c = k.material.color, v0 = c.clone?.(); if (v0) { c.lerp(LAR, .5); tinta.push([k, null, () => c.copy(v0)]); } return; } const m = k.material.clone(); m.color.lerp(LAR, .6); tinta.push([k, k.material]); k.material = m; } });
    const passo = Math.min(1.1 * Math.max(R.medidas.p, 60), 130), poe = i => {
      const u = i / quadros; g.quaternion.identity(); a.andando = 0;
      if (c.marcha) { for (const [J] of vel0) J.vel = Math.max(J.vel, 6); a.andando = c.vira ? .6 : 1; for (let k = 0; k < 5; k++) { a.odometro = 0; a.tick(1 / fps / 5, performance.now()); a.andando = c.vira ? .6 : 1; } }
      else { zero(R); for (const [n, x] of Object.entries(c.pose(u))) { const J = R.juntas[n]; J.valor = J.alvo = THREE.MathUtils.clamp(x, J.min, J.max); J.obj.rotation[J.eixo] = J.base + J.valor * (J.sinal || 1); } }
      if(c.came&&!c.marcha)c.came.rotation.y=u*Math.PI*2;
      const z = c.anda ? (c.marcha ? (u - .5) * passo : passo / 2 * sen(u)) : 0; a.pos.set(0, 0); a.ang = c.vira ? 2 * Math.PI * u : c.giro ? c.giro * sen(u) : 0; a.aplicarPosicao();
      if (R.rodas.length) for (const r of R.rodas) { if(r.userData?.suporte)continue; const p = r.getWorldPosition(new V3()), raio = Math.max(4, r.userData.raioRoda ||= new THREE.Box3().setFromObject(r).getSize(new V3()).y / 2); r.rotation.x=(z-g.worldToLocal(p.clone()).x*a.ang)*(r.userData.relacao??1)/raio; }
      for (const e of R.esteiras) e.userData.posicionar(z-a.ang*g.worldToLocal(e.getWorldPosition(new V3())).x);
      const s = R.apoioMesa || !a.velMax || R.semDirecao ? 0 : assenta(R, K); g.position.z += z; R.sincronizarBase?.(); g.updateMatrixWorld(true); return s; };
    // procura até onde dá para ir sem o robô tombar
    if (!c.marcha && !c.anda && !c.vira) {
      const p = c.pose, frente = n => R.rodas.filter(r => dentro(r, R.juntas[n].obj)).sort((a, b) => b.getWorldPosition(new V3()).z - a.getWorldPosition(new V3()).z)[0], roda = c.levanta && frente(c.levanta), Kr = roda ? K.filter(k => dentro(k.o, roda)) : [], pos = (f, t) => c.levanta ? u => p(u, f, t) : u => Object.fromEntries(Object.entries(p(u)).map(([n, x]) => [n, x * f]));
      let m = null; for (const f of [1, .85, .7, .55, .4, .28, .18]) { for (const t of c.levanta ? [1, .5, 0] : [1]) { c.pose = pos(f, t); let s = 0, y = 0; for (const u of c.levanta ? [c.u || .5] : [1, 2, 3, 4, 5, 6, 7].map(i => i / 8)) { s = Math.max(s, poe(u * quadros)); if (roda) y = Math.min(...pontos(Kr).map(q => q.y)); } if (s < (roda ? 8 : 15) && (!roda || y > 3) && (!m || y > m.y)) m = { f, t, y, s }; } if (m && !roda) break; }
      c.pose = m ? pos(m.f, m.t) : p; if (!m) c.s += ' · neste modelo ele tomba'; else if (roda) c.s += ` · roda sobe ${Math.round(m.y)} mm`; else if (m.f < 1) c.s += ` · até ${Math.round(m.f * 100)}% do giro para não tombar`; aviso.push([c.t, m]);
    }
    // enquadra pelo movimento inteiro
    const bx = new THREE.Box3(); let tomba = 0; for (let k = 0; k < 8; k++) { tomba = Math.max(tomba, poe(Math.round(k * quadros / 8))); for (const p of pontos(K)) bx.expandByPoint(p); } if (tomba > 25) aviso.push(`${c.t}: ele tomba (${tomba.toFixed(0)}°)`);
    const s = (c.x || 1) < -5 || c.x === -1 ? -1 : 1, dir = c.vira ? [.5, .5, 1] : c.eixo === 'x' || c.anda ? [s, .32, .5] : c.x === -.4 ? [-.55, .3, 1] : [s * .5, .32, 1], cam = camera(bx, dir, 1, 1.08), q = [];
    if (c.marcha) a.fase = 0; for (let i = 0; i < quadros; i++) { poe(i); q.push(foto(cam, LADO, LADO, true, chaoDe(cam, bx))); if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
    if(c.came)c.came.rotation.y=0;
    for (const [k, m, volta] of tinta) { if (volta) { volta(); continue; } k.material.dispose(); k.material = m; } for (const m of bolas.splice(0)) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } fotos.push(q); if (aoQuadro.passo) aoQuadro.passo(ci + 1, cenas.length);
  }
  fim(); for (let n = 0; n < quadros; n++) {
    const [c, x] = tela(W, H); x.fillStyle = '#e3eaee'; x.fillRect(0, 0, W, H); const sub = tipo === 'motores' ? 'cada motor sozinho; laranja é o que ele move' : 'motores trabalhando juntos'; x.font = '400 15px "Segoe UI", "Noto Sans", Arial, sans-serif'; const ws = x.measureText(sub).width; x.font = '650 20px "Segoe UI", "Noto Sans", Arial, sans-serif'; const nm = cabe(x, nome().replace(/ [—–-] .*\)$/, ')'), W - 28), junto = x.measureText(nm).width + ws + 44 < W; letra(x, nm, 14, 29, 20, TX, 650); if (junto) letra(x, sub, W - 14, 29, 15, TX2, 400, 'right');
    cenas.forEach((k, i) => { const X = i % col * LADO, Y = 44 + Math.floor(i / col) * (LADO + TXT); x.drawImage(fotos[i][n], X, Y); x.strokeStyle = '#c3cfd7'; x.lineWidth = 1; x.strokeRect(X + .5, Y + .5, LADO - 1, LADO + TXT - 1); x.font = '650 16px "Segoe UI", "Noto Sans", Arial, sans-serif'; letra(x, cabe(x, k.t, LADO - 20), X + 10, Y + LADO + 14, 16, TX, 650); x.font = '400 13px "Segoe UI", "Noto Sans", Arial, sans-serif'; linhas(x, k.s, LADO - 20, 2).forEach((t, j) => letra(x, t, X + 10, Y + LADO + 33 + j * 17, 13, TX2)); });
    await aoQuadro(c, n, quadros);
  }
  return { cenas: cenas.map(c => [c.t, c.s]), aviso };
  function fim() { pelo(); for (const [J, x] of vel0) J.vel = x; g.quaternion.identity(); a.andando = 0; a.pos.copy(p0); a.ang = ang0; a.odometro = od0; a.fase = 0; zero(R); for (const r of R.rodas) if(!r.userData.suporte)r.rotation.x=od0*(r.userData.relacao??1)/(r.userData.raioRoda||13); for (const e of R.esteiras) e.userData.posicionar(od0 * .9); a.ocupado = false; a.aplicarPosicao(); }
}
const chaoDe = (cam, bx) => bx;
