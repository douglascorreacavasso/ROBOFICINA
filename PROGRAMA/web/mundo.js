// mundo.js — a mesa 3D da ROBOFICINA (cena, luzes, objetos) e o "ator" que dá vida a cada robô.
// Escrito pelo Claude em 16/11/2026 (infraestrutura).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MotorEmocional } from '/nucleo/emocao.js';
import { Voz } from '/nucleo/voz.js';
import { Conversa } from '/nucleo/conversa.js';
import { EXPRESSOES } from '/nucleo/rosto.js';
import { mat, caixa, cilindro, esfera, torno } from '/nucleo/pecas.js';

export const MESA = { l: 1100, p: 640, borda: 18 };       // mm (tampo de mesa de escritório)
export class Cancelado extends Error {}

export function criarMundo(canvas, opcoes = {}) {
  const leve = !!opcoes.leve;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !leve, preserveDrawingBuffer: !!opcoes.foto, powerPreference: 'high-performance' });
  renderer.setPixelRatio(leve ? 1 : Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !leve; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x1a1526);
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 2, 30000);
  camera.position.set(260, 230, 420);
  const controles = new OrbitControls(camera, canvas);
  controles.target.set(0, 60, 0); controles.enableDamping = true; controles.dampingFactor = 0.08;
  controles.minDistance = 60; controles.maxDistance = 4000; controles.maxPolarAngle = Math.PI * 0.495;
  // luzes
  cena.add(new THREE.HemisphereLight(0xfff4e6, 0x3a3048, 0.55));
  const sol = new THREE.DirectionalLight(0xffffff, 2.1);
  sol.position.set(300, 700, 400); sol.castShadow = !leve;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500, near: 50, far: 2000 });
  sol.shadow.bias = -0.0004; cena.add(sol);
  const contra = new THREE.DirectionalLight(0x9fd8ff, 0.6); contra.position.set(-400, 300, -300); cena.add(contra);
  // mesa de madeira + pernas + chão
  const madeira = mat(0x8a5a34, { rugosidade: 0.62 });
  const tampo = caixa(MESA.l, MESA.borda, MESA.p, madeira, 6); tampo.position.y = -MESA.borda / 2; tampo.receiveShadow = true; cena.add(tampo);
  const tapete = caixa(420, 1, 300, mat(0x2a6b5a, { rugosidade: 0.9 }), 0); tapete.position.set(0, 0.5, 40); tapete.receiveShadow = true; cena.add(tapete);
  for (let i = -8; i <= 8; i++) { const l = caixa(0.6, 0.2, 300, mat(0x3f8a74)); l.position.set(i * 25, 1.1, 40); cena.add(l); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = caixa(40, 720, 40, mat(0x5a3a22, { rugosidade: 0.7 })); p.position.set(x * (MESA.l / 2 - 50), -MESA.borda - 360, z * (MESA.p / 2 - 50)); cena.add(p); }
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), mat(0x2b2433, { rugosidade: 0.95 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = -MESA.borda - 720; chao.receiveShadow = true; cena.add(chao);
  // planta (igual à do vídeo do mini WALL-E)
  const vaso = torno([[0, 0], [26, 0], [32, 48], [34, 52], [0, 52]], mat(0xb9b4ad, { rugosidade: 0.95 }));
  vaso.position.set(-330, 0, -150); vaso.castShadow = true; cena.add(vaso);
  for (let i = 0; i < 14; i++) { const f = esfera(9, mat(0x7cc46a, { rugosidade: 0.6 }), 0.55, 1.6, 0.35); const a = i * 2.4; f.position.set(-330 + Math.cos(a) * 10, 62 + (i % 3) * 3, -150 + Math.sin(a) * 10); f.rotation.set(Math.sin(a) * 0.9, a, Math.cos(a) * 0.9); f.castShadow = true; cena.add(f); }
  const objetos = { vaso: { nome: 'um vaso com uma suculenta', obj: vaso } };
  return { renderer, cena, camera, controles, sol, objetos, leve, pmrem };
}

// ---------------------------------------------------------------- objetos de cena que as ações usam
export function criarBola() {
  const b = esfera(16, mat(0xe23b3b, { rugosidade: 0.35 }));
  const faixa = new THREE.Mesh(new THREE.TorusGeometry(16, 1.6, 8, 40), mat(0xffffff)); b.add(faixa);
  b.castShadow = true; b.position.set(140, 16, 120); b.userData.vel = new THREE.Vector3(); return b;
}
export function criarCasaEmo() {
  const g = new THREE.Group();
  const base = caixa(170, 8, 120, mat(0xf2f4f6, { rugosidade: 0.4 }), 4); base.position.y = 4; g.add(base);
  const rampa = caixa(60, 4, 120, mat(0xe8ebee), 2); rampa.position.set(-90, 2, 0); rampa.rotation.z = 0.08; g.add(rampa);
  const torre = caixa(26, 120, 26, mat(0xf2f4f6, { rugosidade: 0.4 }), 6); torre.position.set(60, 68, -40); g.add(torre);
  const luz = caixa(22, 30, 2, mat(0x2aff6a, { emissivo: 0x2aff6a, brilho: 1.4 }), 2); luz.position.set(60, 110, -26.5); g.add(luz);
  g.userData.luz = luz; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(-300, 0, 120); return g;
}
export function criarBolo() {
  const g = new THREE.Group();
  const bolo = cilindro(34, 34, 34, mat(0xf7c6d9, { rugosidade: 0.7 }), 40); bolo.position.y = 17; g.add(bolo);
  const cob = cilindro(35, 35, 6, mat(0xffffff, { rugosidade: 0.5 }), 40); cob.position.y = 35; g.add(cob);
  const vela = cilindro(2.2, 2.2, 22, mat(0x6fb6ff), 12); vela.position.y = 49; g.add(vela);
  const chama = esfera(3.4, mat(0xffc040, { emissivo: 0xff9a20, brilho: 2 }), 1, 1.8, 1); chama.position.y = 63; g.add(chama);
  const pl = new THREE.PointLight(0xffa040, 2500, 300, 2); pl.position.y = 66; g.add(pl);
  g.userData.chama = chama; g.userData.luz = pl;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function criarLuminaria() {
  const g = new THREE.Group();
  const base = cilindro(40, 44, 10, mat(0x24262b, { metal: 0.5, rugosidade: 0.4 }), 32); base.position.y = 5; g.add(base);
  const haste = cilindro(4, 4, 260, mat(0x2a2c31, { metal: 0.6 }), 12); haste.position.set(0, 135, 0); g.add(haste);
  const cupula = torno([[8, 0], [40, -40], [44, -44], [0, -44]], mat(0xf0c060, { rugosidade: 0.4, duplo: true })); cupula.position.set(0, 270, 0); g.add(cupula);
  const luz = new THREE.SpotLight(0xffe2b0, 0, 900, 0.7, 0.5, 1.2); luz.position.set(0, 240, 0); luz.target.position.set(60, 0, 80); g.add(luz, luz.target);
  g.userData.luz = luz; g.position.set(380, 0, -200);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function criarEstrela() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = i / 10 * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: true, bevelSize: 2, bevelThickness: 2 }), mat(0xfff4c0, { emissivo: 0x000000, rugosidade: 0.4 }));
  const g = new THREE.Group(); m.position.y = 26; g.add(m); g.userData.malha = m;
  const pl = new THREE.PointLight(0xfff0b0, 0, 400, 2); pl.position.y = 30; g.add(pl); g.userData.luz = pl;
  g.position.set(-150, 0, -60); return g;
}

// ---------------------------------------------------------------- ator: o robô vivo
let SEQ = 0;
export class Ator {
  constructor(R, mundo, aprendiz, opcoes = {}) {
    this.R = R; this.mundo = mundo; this.aprendiz = aprendiz; this.uid = ++SEQ;
    this.emocao = new MotorEmocional(R.personalidade || 'brincalhao');
    this.voz = new Voz(R.voz || R.id);
    this.conversa = new Conversa(R.nome.split(' ')[0], aprendiz);
    this.pos = new THREE.Vector2(opcoes.x || 0, opcoes.z || 0);
    this.ang = opcoes.ang || 0;
    this.alvo = null; this.velMax = { pernas: 45, rodas: 160, esteira: 60, bolso: 0, fixo: 0 }[R.locomocao] ?? 0;
    this.fase = 0; this.andando = 0; this.altura = 0; this.alturaAlvo = 0; this.virado = 0; this.tremor = 0;
    this.token = 0; this.ocupado = false; this.ultimaInteracao = performance.now();
    this.exprBase = 'neutro'; this.exprAte = 0; this.aoFalar = null; this.extras = {};
    this.estado = { passos: 0, moedas: 0, fome: 0.3, doente: false, dormindo: false, carregando: false, bateria: 0.85 };
    R.grupo.userData.ator = this;
    this.aplicarPosicao();
  }
  get nome() { return this.R.nome; }
  tem(j) { return Object.hasOwn(this.R.juntas, j) && !!this.R.juntas[j]; }
  j(nome, graus) {
    if(this.estado?.carregando && (this.R.id.startsWith('emo')||this.R.id==='loona') && /quadril|tornozelo|corpo_inclina|pata/.test(nome))return false;
    if (!this.tem(nome) || !Number.isFinite(graus)) return false;
    if(this.R.semDirecao && /^braco_[ed]$/.test(nome)){
      for(const n of ['braco_e','braco_d']){
        const j=this.R.juntas[n];j.alvo=THREE.MathUtils.clamp(THREE.MathUtils.degToRad(graus),j.min,j.max);
      }
      return true;
    }
    const J = this.R.juntas[nome];
    J.alvo = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(graus), J.min, J.max); return true;
  }
  zerar() { for (const J of Object.values(this.R.juntas)) J.alvo = THREE.MathUtils.clamp(0, J.min, J.max); }
  cancelar() { if(this.R.unidadeAibi)this.R.unidadeAibi.position.y=0; this.token++; this._pedidoAndar = null; this.alvo = null; this.andando = 0; this.ocupado = false; }
  async esperar(ms, token = this.token) {
    const fim = performance.now() + ms;
    while (performance.now() < fim) { if (token !== this.token) throw new Cancelado(); await new Promise(r => setTimeout(r, Math.min(50, fim - performance.now()))); }
    if (token !== this.token) throw new Cancelado();
  }
  expr(nome, segundos = 0, extra = null) {
    for (const ro of this.R.rostos) { ro.extra = extra; ro.definir(nome); }
    if (segundos > 0) this.exprAte = performance.now() + segundos * 1000; else this.exprAte = 0;
    this.exprAtual = nome;
  }
  falar(texto, emocao, opcoes = {}) {
    if (emocao) this.expr(emocao, Math.max(2.5, String(texto).length / 12));
    if (this.R.estiloRosto === 'walle') for (const ro of this.R.rostos) ro.dizer(texto, Math.max(3, texto.length / 10));
    if (this.aoFalar) this.aoFalar(this, texto);
    for (const ro of this.R.rostos) { const anterior = ro.alvo.falar; ro.alvo.falar = 1; setTimeout(() => { ro.alvo.falar = anterior || 0; }, Math.min(6000, 600 + texto.length * 55)); }
    return this.voz.falar(texto, { emocao: emocao || 'neutro', ...opcoes });
  }
  async desencaixar(){
    const R=this.R;
    this.estado.carregando=false;
    if(!R.doca||!this.velMax)return;
    const token=this.token;
    this.zerar();
    for(let n=0;n<36;n++){
      this.andando=1;
      await this.esperar(R.id==='loona'?30:70,token);
      const prox=this.frente(R.id==='kata'?3:-3);
      if(this.mundo?.validarMovimento?.(this,prox)?.ok===false)break;
      this.pos.copy(prox);this.odometro=(this.odometro||0)+(R.id==='kata'?3:-3);
    }
    this.andando=0;this.zerar();
  }
  async encaixar(){
    const R=this.R,t=this.token;
    if(!R.doca || !this.velMax)return false;
    this.estado.carregando=false;
    const z=R.doca.z-R.distDock;
    const re=R.id==='kata';
    if(!await this.andarPara(R.doca.x,z+(re?96:-76),t))return false;
    const delta=Math.atan2(-Math.sin(this.ang),Math.cos(this.ang));
    if(!await this.girar(delta*180/Math.PI,t))return false;
    if(re){
      while(this.pos.y>z+3){
        await this.esperar(30,t);
        const p=this.frente(-3);
        if(this.mundo?.validarMovimento?.(this,p)?.ok===false)return false;
        this.pos.copy(p);this.odometro=(this.odometro||0)-3;
      }
    }else if(!await this.andarPara(R.doca.x,z,t))return false;
    if(this.pos.distanceTo(new THREE.Vector2(R.doca.x,z))>4)return false;
    this.ang=0;this.pos.set(R.doca.x,z);this.zerar();
    await this.esperar(500,t);
    this.estado.carregando=true;this.expr('carregando',6);return true;
  }
  andarPara(x, z, token = this.token) {
    if (token !== this.token) return Promise.reject(new Cancelado());
    if(this.R.semDirecao && (Math.abs(x-this.pos.x)>.001 || z<this.pos.y))return Promise.resolve(false);
    if(this.estado?.carregando)return Promise.resolve(false);
    if (!Number.isFinite(this.velMax) || this.velMax <= 0 || !Number.isFinite(x) || !Number.isFinite(z)) return Promise.resolve(false);
    const destino = new THREE.Vector2(x, z);
    const pedido = { destino, chegou: false };
    this._pedidoAndar = pedido; this.alvo = destino;
    const fim = performance.now() + 120000;
    return new Promise((res, rej) => {
      const chk = () => {
        if (token !== this.token) return rej(new Cancelado());
        if (this._pedidoAndar !== pedido) return res(false);
        if (this.alvo !== destino) { this._pedidoAndar = null; return res(pedido.chegou); }
        if (performance.now() >= fim) { this._pedidoAndar = null; this.alvo = null; this.andando = 0; this._chegou = false; return res(false); }
        setTimeout(chk, 50);
      };
      this._chegou = true; chk();
    });
  }
  async girar(graus, token = this.token) {
    if (token !== this.token) throw new Cancelado();
    if(!this.velMax || this.R.semDirecao || this.estado?.carregando)return false;
    if (!Number.isFinite(graus) || Math.abs(graus) > 3600 || !Number.isFinite(this.ang)) return false;
    const alvo = this.ang + THREE.MathUtils.degToRad(graus), passos = Math.max(1, Math.round(Math.abs(graus) / 6));
    const ini = this.ang;
    for (let i = 1; i <= passos; i++) { if (token !== this.token) throw new Cancelado(); this.ang = ini + (alvo - ini) * i / passos; this.andando = 0.6; await this.esperar(this.R.locomocao === 'pernas' ? 60 : 25, token); }
    if (token !== this.token) throw new Cancelado();
    this.andando = 0; return true;
  }
  frente(dist) { return new THREE.Vector2(this.pos.x + Math.sin(this.ang) * dist, this.pos.y + Math.cos(this.ang) * dist); }
  aplicarPosicao() {
    const g = this.R.grupo;
    // Apoio geométrico opcional: corrige o plano y=0 em pose ereta, sem alterar juntas ou malhas.
    const apoio = !this.virado && !(this.tremor > 0) && typeof this.R.apoioMesa === 'function' ? this.R.apoioMesa() : 0;
    g.position.set(this.pos.x, this.altura + (Number.isFinite(apoio) ? Math.max(0, apoio) : 0), this.pos.y);
    g.rotation.set(0, this.ang, 0);
    if (this.virado) g.rotation.z = Math.PI * this.virado;
    if (this.tremor > 0) { g.position.x += (Math.random() - 0.5) * 14 * this.tremor; g.position.y += (Math.random() - 0.5) * 10 * this.tremor; g.rotation.z += (Math.random() - 0.5) * 0.5 * this.tremor; }
    if (this.virado > 0.5) g.position.y += this.R.medidas.a;
    const R=this.R;
    if(R.doca){
      const dist=Math.hypot(g.position.x-R.doca.x,g.position.z-R.doca.z+R.distDock);
      if(R.alturaDock)R.corpo.position.y=R.alturaDock*THREE.MathUtils.clamp((68-dist)/36,0,1);
      if(dist>4||Math.abs(this.ang)>.06||this.altura>2)this.estado.carregando=false;
      R.sincronizarBase();
    }
  }
  // um passo de simulação (dt em segundos)
  tick(dt, agora) {
    if (!Number.isFinite(dt) || dt < 0) return;
    dt = Math.min(dt, 0.1); // protege a simulação contra retomadas após suspensão
    const R = this.R;
    for (const J of Object.values(R.juntas)) {
      const d = J.alvo - J.valor, m = J.vel * dt;
      J.valor += Math.abs(d) <= m ? d : Math.sign(d) * m;
      J.obj.rotation[J.eixo] = J.base + J.valor * (J.sinal || 1);
    }
    if(this.estado && R.energia){
      const b=this.estado.bateria;
      this.estado.bateria=Math.min(1,Math.max(0,b+dt*(this.estado.carregando ? .025 : this.andando ? -.00035 : -.00006)));
      if(b>.15 && this.estado.bateria<=.15)this.expr('preocupado',4);
    }
    // locomoção
    if (this.alvo && this.velMax) {
      const d = new THREE.Vector2().subVectors(this.alvo, this.pos), dist = d.length();
      if (dist < 4) { if (this._pedidoAndar?.destino === this.alvo) this._pedidoAndar.chegou = true; this._chegou = true; this.alvo = null; this.andando = 0; }
      else {
        const angAlvo = Math.atan2(d.x, d.y);
        let da = angAlvo - this.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        const giro = Math.sign(da) * Math.min(Math.abs(da), dt * 3.2);
        this.ang += giro;
        const passo = Math.abs(da) > 0.6 ? 0 : Math.min(dist, this.velMax * dt);
        const prox = this.frente(passo);
        const margem = Math.max(this.R.medidas.p, this.R.medidas.l) * 0.5 + 10;
        if (Math.abs(prox.x) > MESA.l / 2 - margem || Math.abs(prox.y) > MESA.p / 2 - margem) {   // sensor de borda
          this.alvo = null; this.andando = 0; this._chegou = false;
          if (this.aoBorda) this.aoBorda(this);
        } else {
          const c = this.mundo?.validarMovimento?.(this,prox);
          if(c && !c.ok){
            const percorrido=Math.hypot(c.x-this.pos.x,c.z-this.pos.y);
            if(Number.isFinite(percorrido)){this.pos.set(c.x,c.z);this.odometro=(this.odometro||0)+percorrido;}
            this.alvo=null;this.andando=0;this._chegou=false;
            if(c.motivo==='borda'&&this.aoBorda)this.aoBorda(this);
            if(this.aoColisao)this.aoColisao(this,c.motivo);
          } else {this.pos.copy(prox);this.andando=passo>0?1:.6;this.odometro=(this.odometro||0)+passo;}
        }
      }
    }
    // marcha / rodas / esteiras
    if (this.andando > 0) {
      this.fase += dt * (R.locomocao === 'pernas' ? 7 : 4) * this.andando;
      if (R.marcha) R.marcha(this, this.fase, true);      // robôs com 4 ou 6 pernas trazem a própria marcha
      else if (R.locomocao === 'pernas') {
        const s = Math.sin(this.fase);
        this.j('quadril_e', 18 * s); this.j('quadril_d', 18 * s);
        const lateral = R.juntas.tornozelo_e?.eixo === 'z';   // pé que tomba de lado: o corpo inclina sobre o pé de apoio e o outro sai do chão
        this.j('tornozelo_e', s > 0 ? (lateral ? -12 : 18) * s : 0); this.j('tornozelo_d', s < 0 ? (lateral ? -12 : -18) * s : 0);
        this.j('cabeca', lateral ? 0 : 5 * s);
      }
    } else if (this._andavaAntes && R.marcha) R.marcha(this, 0, false);
    else if (this._andavaAntes && R.locomocao === 'pernas') { this.j('quadril_e', 0); this.j('quadril_d', 0); this.j('tornozelo_e', 0); this.j('tornozelo_d', 0); this.j('cabeca', 0); }
    if (R.juntas.corpo_inclina && !this.ocupadoPose) this.j('corpo_inclina', this.andando > 0 ? 55 : 0);   // Loona deita para andar
    this._andavaAntes = this.andando > 0;
    const od = this.odometro || 0;
    const angulo=this.anguloArena??this.ang, da=angulo-(this.angAnterior??angulo);
    this.angAnterior=angulo;
    for (const r of R.rodas){
      if(r.userData?.suporte)continue;
      if(!r.userData){r.rotation.x=od/13;continue}
      if(!r.userData.rolagem){
        const x=R.grupo.worldToLocal(r.getWorldPosition(new THREE.Vector3())).x;
        const raio=r.userData.raioRoda||Math.max(4,new THREE.Box3().setFromObject(r).getSize(new THREE.Vector3()).y/2);
        r.userData.rolagem={x,raio,curva:0};
      }
      const k=r.userData.rolagem;k.curva-=da*k.x;r.rotation.x=(od+k.curva)*(r.userData.relacao??1)/k.raio;
    }
    for (const e of R.esteiras) e.userData.posicionar(od - angulo * R.grupo.worldToLocal(e.getWorldPosition(new THREE.Vector3())).x);
    // altura (levantar) e queda suave
    this.altura += (this.alturaAlvo - this.altura) * Math.min(1, dt * 5);
    this.tremor = Math.max(0, this.tremor - dt * 0.9);
    this.aplicarPosicao();
    // emoção e rosto
    this.emocao.passo(dt);
    if (!this.ocupado && agora > this.exprAte && !this.estado.dormindo) {
      const r = this.emocao.rotulo();
      if (r.nome !== this.exprAtual && EXPRESSOES[r.nome]) { for (const ro of R.rostos) ro.definir(r.nome); this.exprAtual = r.nome; }
    }
    for (const ro of R.rostos) { ro.passo(dt); }
    for (const t of R.telas) t.textura.needsUpdate = true;
    // LEDs acompanham a emoção
    const corLed = { bravo: 0xff3030, furioso: 0xff2010, medo: 0x7a5cff, triste: 0x3a6bff, apaixonado: 0xff5ca8, sono: 0x203040, dormindo: 0x101418 }[this.exprAtual] ?? 0x3ff0ee;
    for (const l of R.luzes) if (l.material && l.material.emissive && !l.userData.fixa) {
      if (!l.userData.matPropria) { l.material = l.material.clone(); l.userData.matPropria = true; }   // cada robô com o seu LED
      if (this._corLed !== corLed) { l.material.emissive.setHex(corLed); l.material.color.setHex(corLed); }
    }
    this._corLed = corLed;
  }
}
