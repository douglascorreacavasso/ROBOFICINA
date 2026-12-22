// aprendizado.js — ponte da interface com o grafo GEP do programa (formato do cérebro do Nerael).
// Escrito pelo Claude em 16/11/2026 (infraestrutura). Cada escolha (frase, reação, movimento) vira um episódio:
// nó de contexto (estado) --gera--> nó de ação. "Gostei"/"Não gostei" vira feedback que sobe ou desce o peso.
// A escolha seguinte usa esses pesos (com 15% de exploração para experimentar coisas novas).
// Se o grafo estiver fora do ar, os pesos ficam só na memória local e o programa continua funcionando.

export async function api(rota, dados = {}) {
  const r = await fetch(rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || ('HTTP ' + r.status));
  return j;
}

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_.\-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 100) || 'x';

export class Aprendiz {
  constructor(programa) {
    this.programa = programa; this.pesos = {}; this.online = false; this.exploracao = 0.15;
    this.ultimoEp = null; this.fila = Promise.resolve(); this.contagem = { episodios: 0, notas: 0 };
  }
  async carregar() {
    try {
      const ping = await fetch('/api/ping').then(r => r.json());
      this.online = !!ping.aprende;
      if (!this.online) return false;
      const lista = await api('/api/gep', { acao: 'pesos', prefixo: 'ctx_' });
      for (const a of lista) {
        const ctx = a.de.split(':')[1].replace(/^ctx_/, ''), ac = a.para.split(':')[1].replace(/^acao_/, '');
        (this.pesos[ctx] ||= {})[ac] = a.peso;
      }
      return true;
    } catch (e) { this.online = false; return false; }
  }
  peso(ctx, acao) { return this.pesos[slug(ctx)]?.[slug(acao)] ?? 0.5; }
  escolher(ctx, opcoes) {
    if (!opcoes || !opcoes.length) return null;
    if (opcoes.length === 1 || Math.random() < this.exploracao) return opcoes[Math.floor(Math.random() * opcoes.length)];
    const ps = opcoes.map(o => Math.max(0.02, this.peso(ctx, typeof o === 'string' ? o : o.id)));
    let s = ps.reduce((a, b) => a + b, 0), r = Math.random() * s;
    for (let i = 0; i < opcoes.length; i++) { r -= ps[i]; if (r <= 0) return opcoes[i]; }
    return opcoes[opcoes.length - 1];
  }
  // registra que, no contexto ctx, o programa fez "acao". Devolve o id do episódio (para dar nota depois).
  episodio(ctx, acao, entrada = '', origem = 'uso_programa', extras = []) {
    const c = slug(ctx), a = slug(acao);
    (this.pesos[c] ||= {})[a] ??= 0.5;
    this.contagem.episodios++;
    const local = { ctx: c, acao: a, id: null };
    this.ultimoEp = local;
    if (!this.online) return local;
    const nos = [{ nome: 'ctx_' + c, texto: String(ctx).slice(0, 300), tipo: 'estado', camada: 'contexto' },
                 { nome: 'acao_' + a, texto: String(acao).slice(0, 300), tipo: 'acao', camada: 'acoes' },
                 ...extras.slice(0, 6)];
    this.fila = this.fila.then(() => api('/api/gep', { acao: 'episodio', entrada: String(entrada || `${ctx} -> ${acao}`).slice(0, 600), origem,
      nos, arestas: [{ de: 0, para: 1, tipo: 'gera', peso: 0.5 }] }).then(r => { local.id = r.episodio; }).catch(() => {}));
    return local;
  }
  nota(ep, nota, texto = '', origem = 'douglas_feedback') {
    ep = ep || this.ultimoEp; if (!ep) return false;
    const atual = this.pesos[ep.ctx]?.[ep.acao] ?? 0.5;
    (this.pesos[ep.ctx] ||= {})[ep.acao] = Math.max(0, atual + (nota - 0.5) * 0.2);    // mesma conta do gep.py
    this.contagem.notas++;
    if (this.online) this.fila = this.fila.then(async () => {
      for (let i = 0; i < 20 && !ep.id; i++) await new Promise(r => setTimeout(r, 50));
      if (ep.id) await api('/api/gep', { acao: 'feedback', episodio: ep.id, nota, texto, origem }).catch(() => {});
    });
    return true;
  }
  async resumo() { try { return await api('/api/gep', { acao: 'resumo' }); } catch (e) { return null; } }
}
