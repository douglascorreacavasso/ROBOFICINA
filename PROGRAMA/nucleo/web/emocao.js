// emocao.js — motor emocional comum (ROBOFICINA e XODÓ). Escrito pelo Claude em 16/11/2026 (infraestrutura).
// Estado contínuo em 3 eixos (valência, ativação, dominância — o espaço PAD usado pelo Kismet/MIT e pelo WASABI)
// + impulsos (energia, afeto, estresse, curiosidade, tédio). Cada evento empurra o ponto; com o tempo ele volta
// ao repouso (meia-vida). A emoção mostrada é a região onde o ponto está (protótipo mais perto), com intensidade.
// São estados computacionais para escolher reações, não sentimentos.

export const PROTOTIPOS = {
  neutro: [0, 0, 0], feliz: [0.7, 0.35, 0.35], muito_feliz: [0.95, 0.8, 0.5], rindo: [0.9, 0.95, 0.3],
  triste: [-0.65, -0.45, -0.45], bravo: [-0.6, 0.7, 0.65], furioso: [-0.85, 0.95, 0.85], medo: [-0.65, 0.75, -0.7],
  surpreso: [0.15, 0.95, -0.05], sono: [0.05, -0.95, -0.1], curioso: [0.35, 0.5, 0.15], entediado: [-0.3, -0.65, -0.15],
  apaixonado: [0.9, 0.3, -0.15], desconfiado: [-0.25, 0.2, 0.35], orgulhoso: [0.6, 0.3, 0.75], envergonhado: [-0.1, 0.35, -0.55],
  nojo: [-0.6, 0.15, 0.4], tonto: [-0.2, 0.55, -0.55], determinado: [0.3, 0.55, 0.7],
};

// evento: [dValência, dAtivação, dDominância, {impulsos}]
export const EVENTOS = {
  carinho_cabeca:  [0.35, 0.10, 0.0, { afeto: 0.20, estresse: -0.10 }],
  carinho_barriga: [0.40, 0.25, 0.0, { afeto: 0.15 }],
  carinho_costas:  [0.30, -0.05, 0.0, { afeto: 0.15, estresse: -0.05 }],
  toque_duplo:     [-0.30, 0.45, 0.30, { estresse: 0.10 }],
  sacudir:         [-0.45, 0.65, -0.10, { estresse: 0.30 }],
  levantar_alto:   [-0.40, 0.70, -0.70, { estresse: 0.25 }],
  quase_caiu:      [-0.50, 0.85, -0.60, { estresse: 0.35 }],
  virar_cabeca_baixo: [-0.40, 0.50, -0.30, { estresse: 0.20 }],
  musica:          [0.40, 0.45, 0.10, { energia: -0.02 }],
  elogio:          [0.45, 0.20, 0.30, { afeto: 0.10 }],
  xingamento:      [-0.45, 0.30, -0.20, { afeto: -0.10, estresse: 0.15 }],
  barulho_alto:    [-0.20, 0.80, -0.30, { estresse: 0.15 }],
  novidade:        [0.20, 0.50, 0.05, { curiosidade: 0.35 }],
  ignorado:        [-0.10, -0.25, -0.05, { tedio: 0.20 }],
  comida:          [0.40, 0.15, 0.10, { energia: 0.25 }],
  brincar:         [0.45, 0.50, 0.20, { tedio: -0.35, energia: -0.05 }],
  vitoria:         [0.55, 0.50, 0.55, {}],
  derrota:         [-0.35, 0.20, -0.35, {}],
  descanso:        [0.10, -0.60, 0.0, { energia: 0.05 }],
  acordar:         [0.05, 0.40, 0.0, {}],
  conversa:        [0.20, 0.20, 0.05, { tedio: -0.15, afeto: 0.05 }],
  aniversario:     [0.70, 0.70, 0.30, { afeto: 0.20 }],
  doenca:          [-0.40, -0.40, -0.40, { estresse: 0.10 }],
  remedio:         [0.30, 0.05, 0.10, {}],
  briga:           [-0.40, 0.70, 0.50, { estresse: 0.20 }],
  pazes:           [0.40, 0.10, 0.10, { estresse: -0.25, afeto: 0.10 }],
};

export const PERSONALIDADES = {
  brincalhao: { reatividade: 1.15, repouso: [0.25, 0.15, 0.10], meiaVida: 18, nome: 'brincalhão' },
  timido:     { reatividade: 0.85, repouso: [0.05, -0.10, -0.25], meiaVida: 26, nome: 'tímido' },
  marrento:   { reatividade: 1.10, repouso: [0.0, 0.20, 0.40], meiaVida: 15, nome: 'marrento' },
  carinhoso:  { reatividade: 1.00, repouso: [0.35, 0.05, 0.0], meiaVida: 22, nome: 'carinhoso' },
  dorminhoco: { reatividade: 0.80, repouso: [0.10, -0.35, 0.0], meiaVida: 30, nome: 'dorminhoco' },
};

const lim = (x, a = -1, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));

export class MotorEmocional {
  constructor(personalidade = 'brincalhao') {
    this.p = PERSONALIDADES[personalidade] || PERSONALIDADES.brincalhao;
    this.ponto = [...this.p.repouso];
    this.imp = { energia: 0.8, afeto: 0.5, estresse: 0.1, curiosidade: 0.4, tedio: 0.2 };
    this.historico = [];          // últimos eventos (para explicar "por que esta expressão")
    this.travaCalmo = false;      // modo calmo: só neutro e positivos
  }
  evento(tipo, intensidade = 1) {
    const e = EVENTOS[tipo]; if (!e) return false;
    const k = lim(intensidade, 0, 2) * this.p.reatividade;
    for (let i = 0; i < 3; i++) this.ponto[i] = lim(this.ponto[i] + e[i] * k);
    for (const [n, v] of Object.entries(e[3])) this.imp[n] = lim((this.imp[n] ?? 0) + v * k, 0, 1);
    this.historico.push({ tipo, k: +k.toFixed(2), quando: Date.now() });
    if (this.historico.length > 30) this.historico.shift();
    return true;
  }
  passo(dt) {
    dt = lim(dt, 0, 5);
    const f = Math.pow(0.5, dt / this.p.meiaVida);
    for (let i = 0; i < 3; i++) this.ponto[i] = this.p.repouso[i] + (this.ponto[i] - this.p.repouso[i]) * f;
    this.imp.estresse = lim(this.imp.estresse * Math.pow(0.5, dt / 40), 0, 1);
    this.imp.tedio = lim(this.imp.tedio + dt * 0.002, 0, 1);
    this.imp.energia = lim(this.imp.energia - dt * 0.0008, 0, 1);
    if (this.imp.energia < 0.15) this.ponto[1] = lim(this.ponto[1] - dt * 0.02);   // cansado puxa para o sono
  }
  rotulo() {
    let melhor = 'neutro', dist = 1e9;
    for (const [nome, pr] of Object.entries(PROTOTIPOS)) {
      if (this.travaCalmo && (pr[0] < -0.2 || pr[1] > 0.8)) continue;
      const d = (pr[0] - this.ponto[0]) ** 2 + (pr[1] - this.ponto[1]) ** 2 + 0.6 * (pr[2] - this.ponto[2]) ** 2;
      if (d < dist) { dist = d; melhor = nome; }
    }
    const intensidade = lim(Math.hypot(...this.ponto) / 1.2, 0, 1);
    return { nome: melhor, intensidade, ponto: this.ponto.map(v => +v.toFixed(2)) };
  }
  explicar() {
    const r = this.rotulo();
    const ult = this.historico.slice(-3).map(h => h.tipo.replace(/_/g, ' ')).join(', ') || 'nada recente';
    return `Valência ${r.ponto[0]}, ativação ${r.ponto[1]}, dominância ${r.ponto[2]} → região "${r.nome}". Últimos estímulos: ${ult}.`;
  }
  exportar() { return { ponto: this.ponto, imp: this.imp, historico: this.historico.slice(-10) }; }
  importar(d) {
    if (!d) return;
    if (Array.isArray(d.ponto) && d.ponto.length === 3) this.ponto = d.ponto.map(v => lim(v));
    if (d.imp) for (const k of Object.keys(this.imp)) this.imp[k] = lim(d.imp[k] ?? this.imp[k], 0, 1);
    if (Array.isArray(d.historico)) this.historico = d.historico.slice(-30);
  }
}
