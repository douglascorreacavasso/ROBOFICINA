// oficina_fisica.js — o mundo com física da ROBOFICINA: mesa, obstáculos, bolinha, robô com motores e sensores.
// Física própria (sem biblioteca de fora): corpos rígidos em planta (X,Z) com altura Y, atrito, colisão, queda da mesa.
// Unidades: mm, s, g (massa em gramas; força em g·mm/s²). Passo fixo de 1/240 s. Escrito pelo Claude em 18/11/2026.
// Roda no navegador e no Node (sem three.js): o desenho 3D só lê as posições destes corpos.

export const G = 9810;                    // mm/s²
export const PASSO = 1 / 240;
export const MESA = { l: 1100, p: 640, y_piso: -738 };

const cl = (v, a, b) => Math.min(b, Math.max(a, v));
const rot = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];

let _id = 0;
export class Corpo {
  // tipo 'caixa' (hl, hp = meio-largura em X e meio-comprimento em Z, no referencial do corpo) ou 'bola' (r)
  constructor(o) {
    this.id = ++_id; this.nome = o.nome || ('corpo' + this.id);
    this.tipo = o.tipo || 'caixa';
    this.x = o.x || 0; this.z = o.z || 0; this.ang = o.ang || 0;     // ang: 0 = olhando para +Z; cresce de +Z para +X (igual ao Ator do mundo.js)
    this.y = o.y || 0; this.vy = 0;
    this.vx = 0; this.vz = 0; this.w = 0;
    this.hl = o.hl || 10; this.hp = o.hp || 10; this.r = o.r || 10; this.alt = o.alt || 20;
    this.massa = o.massa ?? 100;                                       // g; 0 = fixo
    this.fixo = this.massa === 0 || !!o.fixo;
    this.rest = o.rest ?? 0.3; this.mu = o.mu ?? 0.5;                  // restituição e atrito com os outros corpos
    this.muChao = o.muChao ?? 0.45;                                    // atrito com a mesa
    this.caiu = false; this.noChao = false; this.inclinacao = 0;
    this.contatos = [];                                                // [{outro, nx, nz, prof}] do último passo
    this.ehRobo = false;
  }
  get inercia() { return this.fixo ? Infinity : (this.tipo === 'bola' ? 0.5 * this.massa * this.r * this.r : this.massa * (4 * this.hl * this.hl + 4 * this.hp * this.hp) / 12); }
  get invM() { return this.fixo ? 0 : 1 / this.massa; }
  get invI() { return this.fixo ? 0 : 1 / this.inercia; }
  // raio que contém o corpo (descarte rápido)
  get raioMax() { return this.tipo === 'bola' ? this.r : Math.hypot(this.hl, this.hp); }
  // direção "frente" no mundo
  get fx() { return Math.sin(this.ang); }
  get fz() { return Math.cos(this.ang); }
  paraMundo(lx, lz) { const [rx, rz] = rot(lx, lz, -this.ang); return [this.x + rx, this.z + rz]; }   // local (x,z do corpo) -> mundo
  paraLocal(wx, wz) { return rot(wx - this.x, wz - this.z, this.ang); }
  // vértices (caixa)
  vertices() {
    return [[-this.hl, -this.hp], [this.hl, -this.hp], [this.hl, this.hp], [-this.hl, this.hp]].map(([a, b]) => this.paraMundo(a, b));
  }
  velPonto(px, pz) { return [this.vx - this.w * (pz - this.z), this.vz + this.w * (px - this.x)]; }
}

// rotação: usamos ang positivo = de +Z para +X. Em coordenadas (x,z): frente = (sin a, cos a).
// Para passar do local ao mundo: x_m = x_l*cos(a) + z_l*sin(a); z_m = -x_l*sin(a) + z_l*cos(a)  == rot(x,z,-a) com a convenção acima.

function _satCaixaCaixa(a, b) {
  const va = a.vertices(), vb = b.vertices();
  const eixos = [];
  for (const c of [a, b]) { eixos.push([Math.cos(c.ang), -Math.sin(c.ang)], [Math.sin(c.ang), Math.cos(c.ang)]); }
  let melhor = Infinity, nx = 0, nz = 0;
  for (const [ex, ez] of eixos) {
    let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
    for (const [x, z] of va) { const p = x * ex + z * ez; amin = Math.min(amin, p); amax = Math.max(amax, p); }
    for (const [x, z] of vb) { const p = x * ex + z * ez; bmin = Math.min(bmin, p); bmax = Math.max(bmax, p); }
    const sobre = Math.min(amax, bmax) - Math.max(amin, bmin);
    if (sobre <= 0) return null;
    if (sobre < melhor) { melhor = sobre; nx = ex; nz = ez; }
  }
  // normal apontando de a para b
  if ((b.x - a.x) * nx + (b.z - a.z) * nz < 0) { nx = -nx; nz = -nz; }
  // ponto de contato: vértice de um corpo mais fundo dentro do outro (média dos que penetram)
  const dentro = (c, x, z) => { const [lx, lz] = c.paraLocal(x, z); return Math.abs(lx) <= c.hl + 1e-6 && Math.abs(lz) <= c.hp + 1e-6; };
  const pts = [];
  for (const [x, z] of va) if (dentro(b, x, z)) pts.push([x, z]);
  for (const [x, z] of vb) if (dentro(a, x, z)) pts.push([x, z]);
  let px, pz;
  if (pts.length) { px = pts.reduce((s, p) => s + p[0], 0) / pts.length; pz = pts.reduce((s, p) => s + p[1], 0) / pts.length; }
  else { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2; }
  return { nx, nz, prof: melhor, px, pz };
}
function _satCaixaBola(c, bola) {
  const [lx, lz] = c.paraLocal(bola.x, bola.z);
  const qx = cl(lx, -c.hl, c.hl), qz = cl(lz, -c.hp, c.hp);
  let dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz);
  let nlx, nlz, prof;
  if (d > 1e-9) {
    if (d >= bola.r) return null;
    nlx = dx / d; nlz = dz / d; prof = bola.r - d;
  } else {                                    // centro da bola dentro da caixa: sai pelo lado mais perto
    const ex = c.hl - Math.abs(lx), ez = c.hp - Math.abs(lz);
    if (ex < ez) { nlx = Math.sign(lx) || 1; nlz = 0; prof = ex + bola.r; } else { nlx = 0; nlz = Math.sign(lz) || 1; prof = ez + bola.r; }
  }
  const [nx, nz] = rot(nlx, nlz, -c.ang);      // normal da caixa para a bola (no mundo)
  const [px, pz] = c.paraMundo(qx, qz);
  return { nx, nz, prof, px, pz };             // normal aponta de c para bola
}
function _bolaBola(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), s = a.r + b.r;
  if (d >= s) return null;
  const nx = d > 1e-9 ? dx / d : 1, nz = d > 1e-9 ? dz / d : 0;
  return { nx, nz, prof: s - d, px: a.x + nx * a.r, pz: a.z + nz * a.r };
}

export class Mundo {
  constructor(opc = {}) {
    this.corpos = []; this.t = 0; this.eventos = [];
    this.mesa = { ...MESA, ...(opc.mesa || {}) };
    this.gravidade = opc.gravidade ?? G;
    this.pre = [];                // funções chamadas a cada passo antes da integração (motores etc.)
    this.paredes = !!opc.paredes; // true = muro em volta da mesa (para testes); false = a borda é um precipício
  }
  adicionar(c) { this.corpos.push(c); return c; }
  remover(c) { this.corpos = this.corpos.filter(x => x !== c); }
  sobreMesa(c) { return Math.abs(c.x) <= this.mesa.l / 2 && Math.abs(c.z) <= this.mesa.p / 2; }
  passo(dt = PASSO) {
    const g = this.gravidade;
    for (const f of this.pre) f(dt, this);
    for (const c of this.corpos) {
      c.contatos.length = 0;
      if (c.fixo) continue;
      if (!c.noChao) {
        // apoio: centro de massa sobre a mesa (ou o corpo cai); altura 0 = em cima da mesa
        const apoiado = this.sobreMesa(c) && c.y <= 0.0001 && !c.caiu;
        if (apoiado) {
          c.y = 0; c.vy = 0;
          // atrito de rolamento/escorregamento com o tampo (não vale para o robô: ele usa as rodas)
          if (!c.ehRobo) {
            const v = Math.hypot(c.vx, c.vz);
            if (v > 0) { const dv = c.muChao * g * dt, k = Math.max(0, v - dv) / v; c.vx *= k; c.vz *= k; }
            c.w *= Math.max(0, 1 - 3 * dt);
          }
        } else {
          if (!c.caiu) { c.caiu = true; this.eventos.push({ t: this.t, tipo: 'saiu_da_mesa', quem: c.nome }); }
          c.vy -= g * dt; c.y += c.vy * dt;
          c.inclinacao = Math.min(Math.PI / 2, c.inclinacao + 2.2 * dt);     // tomba para o lado enquanto cai
          if (c.y <= this.mesa.y_piso) { c.y = this.mesa.y_piso; c.vy = 0; c.noChao = true; c.vx = c.vz = c.w = 0; this.eventos.push({ t: this.t, tipo: 'bateu_no_chao', quem: c.nome }); }
        }
      }
      if (c.noChao) continue;
      c.x += c.vx * dt; c.z += c.vz * dt; c.ang += c.w * dt;
    }
    // muros de teste
    if (this.paredes) for (const c of this.corpos) {
      if (c.fixo || c.noChao) continue;
      const r = c.raioMax, lx = this.mesa.l / 2, lz = this.mesa.p / 2;
      if (c.x > lx - r) { c.x = lx - r; c.vx = -Math.abs(c.vx) * c.rest; }
      if (c.x < -lx + r) { c.x = -lx + r; c.vx = Math.abs(c.vx) * c.rest; }
      if (c.z > lz - r) { c.z = lz - r; c.vz = -Math.abs(c.vz) * c.rest; }
      if (c.z < -lz + r) { c.z = -lz + r; c.vz = Math.abs(c.vz) * c.rest; }
    }
    // colisões (todos contra todos; poucos corpos)
    const n = this.corpos.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = this.corpos[i], b = this.corpos[j];
      if (a.fixo && b.fixo) continue;
      if (a.noChao || b.noChao || a.caiu || b.caiu) continue;
      if (Math.abs(a.y - b.y) > Math.max(a.alt, b.alt)) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) > a.raioMax + b.raioMax) continue;
      let col;
      if (a.tipo === 'caixa' && b.tipo === 'caixa') col = _satCaixaCaixa(a, b);
      else if (a.tipo === 'caixa' && b.tipo === 'bola') col = _satCaixaBola(a, b);
      else if (a.tipo === 'bola' && b.tipo === 'caixa') { col = _satCaixaBola(b, a); if (col) { col.nx = -col.nx; col.nz = -col.nz; } }
      else col = _bolaBola(a, b);
      if (!col) continue;
      this._resolver(a, b, col);
    }
    this.t += dt;
  }
  _resolver(a, b, col) {
    const { nx, nz, prof, px, pz } = col;
    const iA = a.invM + b.invM;
    // empurra para fora (correção posicional)
    const corr = Math.max(prof - 0.05, 0) / (iA || 1) * 0.8;
    if (!a.fixo) { a.x -= nx * corr * a.invM; a.z -= nz * corr * a.invM; }
    if (!b.fixo) { b.x += nx * corr * b.invM; b.z += nz * corr * b.invM; }
    // velocidade relativa no ponto
    const ra = [px - a.x, pz - a.z], rb = [px - b.x, pz - b.z];
    const va = a.velPonto(px, pz), vb = b.velPonto(px, pz);
    const rvx = vb[0] - va[0], rvz = vb[1] - va[1];
    const vn = rvx * nx + rvz * nz;
    a.contatos.push({ outro: b, nx: -nx, nz: -nz, prof }); b.contatos.push({ outro: a, nx, nz, prof });
    if (vn > 0) return;                                     // já se afastando
    const raxn = ra[0] * nz - ra[1] * nx, rbxn = rb[0] * nz - rb[1] * nx;
    const e = Math.min(a.rest, b.rest) * (vn < -60 ? 1 : 0);     // quicar só se a batida for acima de 60 mm/s
    const jn = -(1 + e) * vn / (iA + raxn * raxn * a.invI + rbxn * rbxn * b.invI);
    this._aplicar(a, b, nx * jn, nz * jn, px, pz);
    // atrito tangente (Coulomb)
    const tx = -nz, tz = nx;
    const va2 = a.velPonto(px, pz), vb2 = b.velPonto(px, pz);
    const vt = (vb2[0] - va2[0]) * tx + (vb2[1] - va2[1]) * tz;
    const ratx = ra[0] * tz - ra[1] * tx, rbtx = rb[0] * tz - rb[1] * tx;
    let jt = -vt / (iA + ratx * ratx * a.invI + rbtx * rbtx * b.invI);
    const mu = Math.sqrt(a.mu * b.mu), max = mu * Math.abs(jn);
    jt = cl(jt, -max, max);
    this._aplicar(a, b, tx * jt, tz * jt, px, pz);
  }
  _aplicar(a, b, jx, jz, px, pz) {
    if (!a.fixo) { a.vx -= jx * a.invM; a.vz -= jz * a.invM; a.w -= ((px - a.x) * jz - (pz - a.z) * jx) * a.invI; }
    if (!b.fixo) { b.vx += jx * b.invM; b.vz += jz * b.invM; b.w += ((px - b.x) * jz - (pz - b.z) * jx) * b.invI; }
  }
  // quanto de tempo andar (s)
  avancar(seg, passo = PASSO) { const n = Math.round(seg / passo); for (let i = 0; i < n; i++) this.passo(passo); }

  // ---- sensores
  // raio a partir de (x,z) na direção ang: distância ao primeiro corpo (ignora `ignorar`) ou Infinity
  raio(x, z, ang, alcance, ignorar = null) {
    const dx = Math.sin(ang), dz = Math.cos(ang);
    let melhor = Infinity, quem = null;
    for (const c of this.corpos) {
      if (c === ignorar || c.noChao || c.caiu) continue;
      let d = Infinity;
      if (c.tipo === 'bola') {
        const ox = x - c.x, oz = z - c.z, b = ox * dx + oz * dz, cc = ox * ox + oz * oz - c.r * c.r, disc = b * b - cc;
        if (disc >= 0) { const t = -b - Math.sqrt(disc); if (t >= 0) d = t; else if (-b + Math.sqrt(disc) >= 0) d = 0; }
      } else {
        const [ox, oz] = c.paraLocal(x, z);
        const [rx, rz] = rot(dx, dz, c.ang);
        let t0 = 0, t1 = Infinity, ok = true;
        for (const [o, r, h] of [[ox, rx, c.hl], [oz, rz, c.hp]]) {
          if (Math.abs(r) < 1e-9) { if (Math.abs(o) > h) { ok = false; break; } continue; }
          let ta = (-h - o) / r, tb = (h - o) / r; if (ta > tb) [ta, tb] = [tb, ta];
          t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
        }
        if (ok) d = t0;
      }
      if (d < melhor) { melhor = d; quem = c; }
    }
    return melhor <= alcance ? { dist: melhor, corpo: quem } : { dist: Infinity, corpo: null };
  }
}

// ======================================================================== o robô com motores
// perfil: { nome, l, p, a (mm: largura X, comprimento Z, altura), massa (g), bitola (mm entre rodas/esteiras), velMax (mm/s com 100 %),
//           tracao: 'rodas'|'esteira'|'pernas', forcaMax (g·mm/s²), motores: {esq, dir}, sensores: [...] }
export class RoboFisico extends Corpo {
  constructor(perfil, x = 0, z = 0, ang = 0) {
    super({ tipo: 'caixa', nome: perfil.nome, x, z, ang, hl: perfil.l / 2, hp: perfil.p / 2, alt: perfil.a, massa: perfil.massa, rest: 0.15, mu: 0.4 });
    this.ehRobo = true; this.perfil = perfil;
    this.bitola = perfil.bitola ?? perfil.l * 0.8;
    this.velMax = perfil.velMax ?? 120;
    this.tracao = perfil.tracao || 'rodas';
    // atrito de tração: pernas aderem menos; esteira mais
    this.muTracao = { rodas: 0.7, esteira: 0.9, pernas: 0.55 }[this.tracao] ?? 0.7;
    this.cmd = { esq: 0, dir: 0 };            // -1..1 (já com a tensão e o PWM aplicados)
    this.velRoda = { esq: 0, dir: 0 };        // mm/s no chão
    this.tau = perfil.tauMotor ?? 0.08;       // constante de tempo do motor (s)
    this.odometro = 0;
  }
  ligarAoMundo(mundo) {
    mundo.pre.push((dt) => this._tracao(dt, mundo));
    return this;
  }
  _tracao(dt, mundo) {
    if (this.caiu || this.noChao) return;
    // motor: 1ª ordem até o alvo
    for (const l of ['esq', 'dir']) {
      const alvo = cl(this.cmd[l], -1, 1) * this.velMax;
      this.velRoda[l] += (alvo - this.velRoda[l]) * Math.min(1, dt / this.tau);
    }
    // velocidades do corpo no referencial local
    const fx = this.fx, fz = this.fz;                 // frente
    const lxv = Math.cos(this.ang), lzv = -Math.sin(this.ang);   // direita (+X local)
    let vf = this.vx * fx + this.vz * fz;
    let vl = this.vx * lxv + this.vz * lzv;
    const m = this.massa, g = mundo.gravidade;
    const fMax = this.muTracao * m * g;               // atrito máximo com o tampo
    // alvo de cada lado -> força longitudinal (proporcional ao erro, limitada pelo atrito)
    const half = this.bitola / 2;
    // convenção: w>0 vira para +X (direita). A roda esquerda anda mais ⇒ vira para a direita: v_dir_corpo = vf - w*half, v_esq_corpo = vf + w*half
    const vEsqCorpo = vf + this.w * half, vDirCorpo = vf - this.w * half;
    // rigidez do controle de tração (g/s). Limite de estabilidade do passo explícito no giro: robô largo e curto
    // (inércia pequena para a bitola) fazia o giro oscilar e até virar para o lado errado (achado do VIGIA, 25/11/2026)
    const kF = Math.min(m * 120, 0.4 * this.inercia / (half * half * dt));
    let fE = cl((this.velRoda.esq - vEsqCorpo) * kF, -fMax / 2, fMax / 2);
    let fD = cl((this.velRoda.dir - vDirCorpo) * kF, -fMax / 2, fMax / 2);
    // aceleração: F = m a ; torque: (fE - fD) * half
    const ff = fE + fD;
    const tq = (fE - fD) * half;
    // atrito lateral (rodas não escorregam de lado até o limite)
    const kL = m * 60;
    let fl = cl(-vl * kL, -fMax, fMax);
    // se for derrapar, perde a tração longitudinal na mesma medida (círculo de atrito)
    const tot = Math.hypot(ff, fl);
    if (tot > fMax) { const k = fMax / tot; fl *= k; }
    const Ax = (ff * fx + fl * lxv) / m, Az = (ff * fz + fl * lzv) / m;
    this.vx += Ax * dt; this.vz += Az * dt;
    // giro: o torque das rodas contra o atrito de giro
    const I = this.inercia;
    const aw = tq / I - this.w * 6;                  // amortecimento do giro (atrito das rodas girando)
    this.w += aw * dt;
    this.odometro += Math.abs(vf) * dt;
  }
  // posição de um ponto do robô (coordenadas locais x = direita, z = frente) no mundo
  ponto(lx, lz) { return this.paraMundo(lx, lz); }
  // sensor de borda (infravermelho de chão): true se o ponto está no vazio (fora da mesa)
  vazioEm(mundo, lx, lz) { const [x, z] = this.ponto(lx, lz); return !mundo.sobreMesa({ x, z }); }
  // sensor de distância (ultrassom/ToF): mm até o obstáculo, na direção relativa `graus` à frente
  distancia(mundo, lx, lz, graus = 0, alcance = 2000) {
    const [x, z] = this.ponto(lx, lz);
    return mundo.raio(x, z, this.ang + graus * Math.PI / 180, alcance, this).dist;
  }
  // batedor: true se há contato do lado `lado` ('frente'|'tras'|'esq'|'dir')
  batendo(lado) {
    for (const k of this.contatos) {
      // normal do ponto de vista do robô: aponta para o outro corpo (já invertida para o robô)
      const [lx, lz] = rot(-k.nx, -k.nz, this.ang);    // a normal guardada aponta do outro para mim: inverte e passa para o robô (x direita, z frente)
      const ladoK = Math.abs(lz) >= Math.abs(lx) ? (lz > 0 ? 'frente' : 'tras') : (lx > 0 ? 'dir' : 'esq');
      if (ladoK === lado) return true;
    }
    return false;
  }
}

export function bolinha(x, z, r = 16, massa = 8) { return new Corpo({ tipo: 'bola', nome: 'bolinha', x, z, r, massa, alt: 2 * r, rest: 0.75, mu: 0.3, muChao: 0.08 }); }
export function caixaMovel(nome, x, z, l, p, a, massa, ang = 0) { return new Corpo({ tipo: 'caixa', nome, x, z, ang, hl: l / 2, hp: p / 2, alt: a, massa, rest: 0.2, mu: 0.5 }); }
export function obstaculoFixo(nome, x, z, l, p, a, ang = 0) { return new Corpo({ tipo: 'caixa', nome, x, z, ang, hl: l / 2, hp: p / 2, alt: a, massa: 0, rest: 0.3, mu: 0.5 }); }

// ======================================================================== entradas simples para o triângulo (VIGIA / FORJA)
// JSON dentro, JSON fora: o VIGIA ataca estas funções com milhares de casos e confere leis físicas que não dependem do código.
export function simularRobo(cfg) {
  const perfil = { nome: 'teste', l: 90, p: 110, a: 60, massa: 300, bitola: 70, velMax: 120, tracao: 'rodas', ...(cfg.perfil || {}) };
  const m = new Mundo({ paredes: !!cfg.paredes });
  let parede = null;
  if (cfg.parede) { parede = obstaculoFixo('parede', cfg.parede.x, cfg.parede.z, cfg.parede.l, cfg.parede.p, 80, cfg.parede.ang || 0); m.adicionar(parede); }
  const r = new RoboFisico(perfil, cfg.x || 0, cfg.z || 0, cfg.ang || 0).ligarAoMundo(m); m.adicionar(r);
  r.cmd.esq = cfg.esq || 0; r.cmd.dir = cfg.dir || 0;
  m.avancar(Math.min(10, Math.max(0, cfg.seg ?? 1)));
  return { x: r.x, z: r.z, ang: r.ang, vx: r.vx, vz: r.vz, w: r.w, y: r.y, caiu: r.caiu, odometro: r.odometro, eventos: m.eventos.map(e => e.tipo), contatos: r.contatos.length, bitola: r.bitola, velMax: r.velMax };
}
export function chocarBolas(cfg) {
  const m = new Mundo(); const a = bolinha(-80, 0, cfg.r1 || 16, cfg.m1), b = bolinha(80, 0, cfg.r2 || 16, cfg.m2);
  a.muChao = b.muChao = 0; a.rest = b.rest = cfg.rest ?? 1; a.mu = b.mu = 0; m.adicionar(a); m.adicionar(b);
  a.vx = cfg.v1; b.vx = cfg.v2 || 0; m.avancar(Math.min(3, cfg.seg ?? 0.8));
  return { v1: a.vx, v2: b.vx, m1: a.massa, m2: b.massa, ke: 0.5 * a.massa * (a.vx ** 2 + a.vz ** 2) + 0.5 * b.massa * (b.vx ** 2 + b.vz ** 2) };
}
export function distanciaAteParede(cfg) {
  const m = new Mundo(); m.adicionar(obstaculoFixo('muro', cfg.px, cfg.pz, cfg.l, cfg.p, 80, cfg.pang || 0));
  const d = m.raio(cfg.x, cfg.z, cfg.ang || 0, cfg.alcance ?? 2000, null).dist;
  return Number.isFinite(d) ? d : null;
}
