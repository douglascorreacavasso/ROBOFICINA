// voz.js — fala e sons dos robozinhos. Escrito pelo Claude em 16/11/2026 (infraestrutura).
// Fala: sintetizador de voz do próprio Windows (vozes pt-BR que já vêm no sistema), sem modelo baixado.
// Sons: bipes sintetizados na hora (Web Audio), um "idioma de robô" por emoção. Se não houver voz pt-BR,
// o robô usa só os bipes e mostra o texto na tela.

let audio = null;
function ctxAudio() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; } }
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  return audio;
}

export const PERFIS_VOZ = {
  emo:   { tom: 1.75, vel: 1.12, bipe: 880 },
  eilik: { tom: 1.9,  vel: 1.05, bipe: 1040 },
  aibi:  { tom: 1.8,  vel: 1.08, bipe: 990 },
  loona: { tom: 1.6,  vel: 1.0,  bipe: 700 },
  looi:  { tom: 1.4,  vel: 1.0,  bipe: 620 },
  bmo:   { tom: 1.85, vel: 1.08, bipe: 820 },   // 06/12: mais fina e animada (voz de criança do BMO); a voz original da série tem direitos autorais e o modelo aberto do Bren Poly (bmo.onnx, 63 MB) depende de OK do doug
  walle: { tom: 1.25, vel: 0.98, bipe: 520 },
  xodo:  { tom: 1.9,  vel: 1.1,  bipe: 1100 },
};

const MELODIAS = {                     // sequência de [semitons, duração em s]
  feliz: [[0, .08], [4, .08], [7, .12]], muito_feliz: [[0, .06], [4, .06], [7, .06], [12, .14]],
  triste: [[7, .18], [3, .22], [0, .35]], bravo: [[0, .07], [-1, .07], [0, .07], [-1, .12]],
  medo: [[12, .05], [11, .05], [12, .05], [11, .05], [12, .05]], surpreso: [[0, .05], [12, .2]],
  curioso: [[0, .1], [5, .16]], sono: [[5, .3], [0, .5]], apaixonado: [[0, .12], [7, .12], [12, .2]],
  neutro: [[0, .09], [2, .09]], rindo: [[7, .05], [9, .05], [7, .05], [9, .05], [12, .1]],
  tonto: [[0, .08], [3, .08], [-2, .08], [5, .08]], ok: [[0, .07], [7, .1]], erro: [[0, .12], [-5, .25]],
};

export class Voz {
  constructor(perfil = 'emo') {
    this.perfil = PERFIS_VOZ[perfil] || PERFIS_VOZ.emo;
    this.nomePerfil = perfil; this.piper = perfil === 'bmo' ? null : false; if (perfil === 'bmo') fetch('/api/voz_piper', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teste: true }) }).then(r => r.json()).then(j => { if (!j.ok) this.piper = false; }).catch(() => { this.piper = false; }); this._cachePiper = new Map(); this._fonte = null;   // 07/12: o BMO tenta a voz do Piper (bmo.onnx) antes da voz do Windows
    this.ligada = true; this.sons = true; this.volume = 0.8;
    this.vozPt = null; this.aoFalar = null;
    this._achar();
    if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = () => this._achar();
  }
  _achar() {
    try {
      const vozes = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      this.vozPt = vozes.find(v => /pt-BR/i.test(v.lang) && /Francisca|Antonio|Thalita|Maria|Daniel/i.test(v.name))
        || vozes.find(v => /^pt/i.test(v.lang)) || null;
    } catch (e) { this.vozPt = null; }
  }
  temVoz() { return !!this.vozPt; }
  async _falarPiper(texto) {   // devolve true se falou com a voz do BMO; false para cair na voz do Windows
    if (this.piper === false) return false;
    const ac = ctxAudio(); if (!ac) return false;
    try {
      let buf = this._cachePiper.get(texto);
      if (!buf) {
        const r = await fetch('/api/voz_piper', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto, velocidade: 1.0 }) });
        const j = await r.json(); if (!j.wav_base64) throw new Error(j.erro || 'sem áudio');
        const b = Uint8Array.from(atob(j.wav_base64), c => c.charCodeAt(0));
        buf = await ac.decodeAudioData(b.buffer); this._cachePiper.set(texto, buf); if (this._cachePiper.size > 60) this._cachePiper.delete(this._cachePiper.keys().next().value);
      }
      this.piper = true;
      if (ac.state !== 'running') return false;           // sem permissão de áudio ainda (autoplay): usa a voz do Windows em vez de travar
      return await new Promise(res => {
        const fonte = ac.createBufferSource(); fonte.buffer = buf; const g = ac.createGain(); g.gain.value = Math.min(1, this.volume);
        fonte.connect(g); g.connect(ac.destination); this._fonte = fonte; let feito = false;
        const fim = () => { if (!feito) { feito = true; res(true); } };
        fonte.onended = fim; setTimeout(fim, buf.duration * 1000 + 1500);   // nunca fica esperando para sempre (ex.: teste sem placa de som)
        fonte.start();
      });
    } catch (e) { if (this.piper === null) this.piper = false; return false; }
  }
  falar(texto, opcoes = {}) {
    texto = String(texto || '').replace(/[<>]/g, '').slice(0, 400);
    if (!texto) return Promise.resolve();
    if (this.aoFalar) this.aoFalar(texto);
    if (this.ligada && this.piper !== false) {
      return this._falarPiper(texto).then(ok => ok ? undefined : this._falarWindows(texto, opcoes));
    }
    return this._falarWindows(texto, opcoes);
  }
  _falarWindows(texto, opcoes = {}) {
    if (!this.ligada || !this.vozPt || !('speechSynthesis' in window)) { this.bipes(opcoes.emocao || 'neutro'); return Promise.resolve(); }
    return new Promise(res => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.voice = this.vozPt; u.lang = this.vozPt.lang;
        u.pitch = Math.max(0, Math.min(2, (opcoes.tom ?? this.perfil.tom)));
        u.rate = Math.max(0.5, Math.min(2, (opcoes.vel ?? this.perfil.vel)));
        u.volume = this.volume;
        u.onend = res; u.onerror = res;
        window.speechSynthesis.speak(u);
        setTimeout(res, 15000);
      } catch (e) { res(); }
    });
  }
  calar() { try { window.speechSynthesis.cancel(); } catch (e) {} try { if (this._fonte) { this._fonte.onended = null; this._fonte.stop(); this._fonte = null; } } catch (e) {} }
  bipes(emocao = 'neutro', base) {
    if (!this.sons) return;
    const ac = ctxAudio(); if (!ac) return;
    const mel = MELODIAS[emocao] || MELODIAS.neutro;
    let t = ac.currentTime + 0.01; const f0 = base || this.perfil.bipe;
    for (const [st, d] of mel) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(f0 * Math.pow(2, st / 12), t);
      o.frequency.exponentialRampToValueAtTime(f0 * Math.pow(2, (st + 1) / 12), t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08 * this.volume, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.92;
    }
  }
  motor(duracao = 0.3, freq = 140) {          // zumbido de servo/motor
    if (!this.sons) return;
    const ac = ctxAudio(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, t); o.frequency.linearRampToValueAtTime(freq * 1.4, t + duracao);
    g.gain.setValueAtTime(0.02 * this.volume, t); g.gain.linearRampToValueAtTime(0.0001, t + duracao);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + duracao + 0.02);
  }
  musica(segundos = 6) {                       // batida simples para dançar (sem arquivo de fora)
    const ac = ctxAudio(); if (!ac || !this.sons) return;
    const notas = [0, 4, 7, 12, 7, 4, 0, -5]; const t0 = ac.currentTime + 0.05; const bpm = 118, b = 60 / bpm;
    for (let i = 0; i < Math.floor(segundos / b); i++) {
      const t = t0 + i * b;
      const k = ac.createOscillator(), gk = ac.createGain(); k.frequency.setValueAtTime(110, t); k.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      gk.gain.setValueAtTime(0.25 * this.volume, t); gk.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); k.connect(gk).connect(ac.destination); k.start(t); k.stop(t + 0.16);
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330 * Math.pow(2, notas[i % 8] / 12), t + b / 2);
      g.gain.setValueAtTime(0.06 * this.volume, t + b / 2); g.gain.exponentialRampToValueAtTime(0.0001, t + b * 0.95); o.connect(g).connect(ac.destination); o.start(t + b / 2); o.stop(t + b);
    }
  }
}
