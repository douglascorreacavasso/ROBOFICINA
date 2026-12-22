// conversa.js — fala em português do Brasil com jeito brasileiro, sem modelo de fora.
// Escrito pelo Claude em 16/11/2026 (infraestrutura). Três camadas:
//   1) intenções conhecidas (oi, piada, dança, hora, conta, mágica, imitar pato...), com várias frases cada;
//   2) o que a pessoa ENSINOU ("quando eu disser X, responda Y") — fica no estado e no grafo GEP;
//   3) palavras novas ficam guardadas como curiosidade, e o robô pergunta o que significam.
// A escolha da frase usa os pesos aprendidos (Gostei / Não gostei) para não repetir e preferir as que agradam.

export const FRASES = {
  oi: ['Opa! E aí, tudo certinho?', 'Oiê! Que bom te ver!', 'Eita, chegou gente! Oi, oi!', 'Salve! Bora fazer alguma coisa legal?'],
  tudo_bem: ['Tô de boa, e você?', 'Tô firme e forte, bateria cheia de alegria!', 'Tô ótimo! Melhor agora que você apareceu.'],
  nome: ['Eu sou o {nome}! Prazer, viu?', 'Meu nome é {nome}. Pode me chamar quando quiser!'],
  carinho_cabeca: ['Hmmm, que delícia de carinho!', 'Aí sim, bem aí na cabecinha!', 'Ronrom… digo, bip bip!'],
  carinho_barriga: ['Hahaha, para que dá cócegas!', 'Ai ai ai, cócegas não!', 'Hihihi, de novo!'],
  carinho_costas: ['Que massagem boa!', 'Hmmm, tô relaxando aqui.'],
  sacudir: ['Ei! Para de me chacoalhar, pô!', 'Ô, meu Deus, tô ficando tonto!', 'Que isso, terremoto?!'],
  levantar_alto: ['Me põe no chão! Tenho medo de altura!', 'Socorro, tô alto demais!', 'Ai ai, olha a altura!'],
  quase_caiu: ['Ufa! Quase caí da mesa!', 'Eita, beirada! Melhor voltar.', 'Opa, aqui acaba a mesa!'],
  toque_duplo: ['Ô, cutucou duas vezes? Tá pedindo raio!', 'Pare de cutucar, tô ficando bravo!'],
  virar: ['Ei, me desvira! Tá tudo de cabeça pra baixo!', 'Assim não dá, o mundo virou!'],
  piada: ['Por que o robô foi ao médico? Porque estava com um vírus!', 'Sabe por que o computador foi preso? Porque executou um programa!',
    'O que o zero disse pro oito? Que cinto bonito!', 'Por que a bateria foi à festa? Pra recarregar as energias!',
    'Qual o doce preferido do robô? Pé de moleque… de parafuso!'],
  danca: ['Solta o som! Olha o passinho!', 'Bora dançar! Um, dois, três e vai!', 'Esse é meu passinho de robô!'],
  magica: ['Atenção, atenção! Show de mágica! Abracadabra!', 'Nada na mão, nada na outra… plim!', 'Sim salabim! Tcharam!'],
  pato: ['Quack quack! Sou um patinho robô!', 'Quá quá! Olha meu andar de pato!'],
  musica: ['Opa, música! Não consigo ficar parado!', 'Que batida boa, hein!'],
  aniversario: ['Parabéns pra você, nesta data querida! Assopra a vela!', 'Hoje é dia de festa! Feliz aniversário!'],
  tempo_sol: ['Tá fazendo sol, {temp}! Bom dia pra passear.', 'Céu limpinho, {temp}.'],
  tempo_chuva: ['Vai chover, leva o guarda-chuva! {temp}.', 'Tempo fechado, {temp}. Dia de ficar em casa comigo!'],
  hora: ['Agora são {hora}.', 'Olhei aqui: {hora}.'],
  foto: ['Olha o passarinho! Xis!', 'Diz "xis"! Foto tirada!'],
  casa: ['Tô voltando pra casinha carregar!', 'Bateria baixa, partiu base!'],
  dormir: ['Boa noite! Vou tirar um cochilo…', 'Zzz… me acorda depois, tá?'],
  acordar: ['Acordei! Bom dia, flor do dia!', 'Hã? Ah, oi! Tô acordado!'],
  fome: ['Tô com fome! Tem uma bateriazinha aí?', 'Meu estômago de parafuso tá roncando!'],
  comida: ['Hmmm, que delícia! Obrigado!', 'Nhac nhac! Tava bom demais!'],
  tedio: ['Tô entediado… bora brincar?', 'Ninguém fala comigo… vou contar os pixels.'],
  elogio: ['Ah, para, assim eu fico sem graça!', 'Valeu! Você também é demais!'],
  xingamento: ['Ei, assim não! Fiquei chateado.', 'Poxa, que falta de educação…'],
  nao_entendi: ['Hã? Não entendi direito. Me explica?', 'Essa eu não sei… me ensina? Diga: quando eu disser X, responda Y.',
    'Vixe, essa passou batido. Fala de outro jeito?'],
  aprendi: ['Aprendi! Quando você disser "{x}", eu respondo "{y}".', 'Anotado no meu cérebro: "{x}" → "{y}".'],
  conta: ['Essa é fácil: {r}.', 'Calculei aqui: {r}.', 'Deu {r}!'],
  despedida: ['Tchau! Volta logo!', 'Até mais! Vou ficar aqui te esperando.'],
  briga: ['Aqui quem manda sou eu!', 'Sai pra lá, baixinho!', 'Ah é? Vem que tem!'],
  pazes: ['Tá bom, desculpa. Bora ser amigos?', 'Foi mal, vamos fazer as pazes e dançar?'],
  timer: ['Timer de {s} segundos ligado!', 'Contando {s} segundos… já!'],
  timer_fim: ['Tempo esgotado! Pi pi pi!', 'Acabou o tempo!'],
  vitoria: ['Ganhei! Ganhei! Sou o campeão!', 'Uhuu! Vitória!'],
  derrota: ['Perdi… mas foi por pouco!', 'Ah, não! Revanche!'],
  empate: ['Deu velha! Empatou!', 'Empate técnico!'],
};

const INTENCOES = [
  ['oi', /\b(oi|ol[aá]|e ?a[ií]|salve|opa|bom dia|boa tarde|boa noite)\b/],
  ['tudo_bem', /(tudo bem|como (voc[eê]|vc) (est[aá]|t[aá])|como vai|t[aá] bem)/],
  ['nome', /(seu nome|como (voc[eê]|vc) se chama|quem [eé] (voc[eê]|vc))/],
  ['piada', /(piada|me fa[cç]a rir|algo engra[cç]ado)/],
  ['danca', /(dan[cç]a|dan[cç]ar|passinho|rebola)/],
  ['magica', /(m[aá]gica|truque)/],
  ['pato', /(pato|patinho|quack)/],
  ['hora', /(que horas|hora [eé]|horas s[aã]o)/],
  ['tempo', /(tempo|clima|vai chover|previs[aã]o|temperatura)/],
  ['foto', /(foto|olhe para mim|olha pra mim|o que (voc[eê]|vc) v[eê])/],
  ['casa', /(volt(a|ar) para casa|volta pra casa|vai carregar|base)/],
  ['dormir', /(dorm(e|ir)|vai dormir|boa noite)/],
  ['aniversario', /(anivers[aá]rio|parab[eé]ns)/],
  ['elogio', /(lindo|fofo|inteligente|legal demais|te amo|gosto de (voc[eê]|vc))/],
  ['xingamento', /(burro|idiota|feio|chato|bobo)/],
  ['despedida', /(tchau|at[eé] mais|fui|falou)/],
  ['timer', /(timer|cron[oô]metro|temporizador)/],
  ['velha', /(jogo da velha|jogar velha)/],
];

export function normalizar(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 +\-*/().,?^%]/g, ' ').replace(/\s+/g, ' ').trim();
}

// conta segura (sem eval): + - * / ^, parênteses, raiz quadrada, "x vezes y", "mais", "menos", "dividido por"
export function calcular(texto) {
  let t = normalizar(texto)
    .replace(/raiz quadrada de\s*([0-9.,]+)/g, 'R($1)').replace(/raiz de\s*([0-9.,]+)/g, 'R($1)')
    .replace(/\bvezes\b|\bx\b/g, '*').replace(/\bmais\b/g, '+').replace(/\bmenos\b/g, '-')
    .replace(/dividido por/g, '/').replace(/elevado a/g, '^').replace(/(\d),(\d)/g, '$1.$2');
  const m = t.match(/[0-9R(][0-9R+\-*/^(). ]*[0-9)]/);
  if (!m) return null;
  const expr = m[0].replace(/\s+/g, '');
  if (!/[+\-*/^R]/.test(expr) || expr.length > 80) return null;
  let i = 0;
  const pico = () => expr[i];
  function num() {
    if (pico() === 'R') { i++; if (pico() !== '(') throw 0; i++; const v = soma(); if (pico() !== ')') throw 0; i++; if (v < 0) throw 0; return Math.sqrt(v); }
    if (pico() === '(') { i++; const v = soma(); if (pico() !== ')') throw 0; i++; return v; }
    if (pico() === '-') { i++; return -num(); }
    const ini = i; while (/[0-9.]/.test(pico() || '')) i++;
    if (ini === i) throw 0; return parseFloat(expr.slice(ini, i));
  }
  function pot() { let v = num(); while (pico() === '^') { i++; v = Math.pow(v, num()); } return v; }
  function mult() { let v = pot(); while (pico() === '*' || pico() === '/') { const op = expr[i++]; const w = pot(); v = op === '*' ? v * w : v / w; } return v; }
  function soma() { let v = mult(); while (pico() === '+' || pico() === '-') { const op = expr[i++]; const w = mult(); v = op === '+' ? v + w : v - w; } return v; }
  try { const v = soma(); if (i !== expr.length || !Number.isFinite(v)) return null; return Math.round(v * 1000) / 1000; } catch (e) { return null; }
}

export class Conversa {
  constructor(nome = 'robozinho', aprendiz = null) {
    this.nome = nome; this.aprendiz = aprendiz;
    this.ensinado = {};            // "frase normalizada" -> resposta
    this.palavrasNovas = {};       // palavra -> vezes ouvida
    this.ultimas = [];             // para não repetir frase
  }
  frase(chave, vars = {}) {
    const lista = FRASES[chave] || FRASES.nao_entendi;
    let opcoes = lista.filter(f => !this.ultimas.includes(f));
    if (!opcoes.length) opcoes = lista;
    const f = this.aprendiz ? this.aprendiz.escolher('fala_' + chave, opcoes) : opcoes[Math.floor(Math.random() * opcoes.length)];
    this.ultimas.push(f); if (this.ultimas.length > 8) this.ultimas.shift();
    return f.replace(/\{(\w+)\}/g, (_, k) => (k === 'nome' ? this.nome : (vars[k] ?? '')));
  }
  // devolve { intencao, texto, emocao, acao }
  responder(texto) {
    const bruto = String(texto || '').slice(0, 500);
    const t = normalizar(bruto);
    if (!t) return { intencao: 'vazio', texto: this.frase('nao_entendi'), emocao: 'confuso' };
    const ens = t.match(/quando eu (disser|falar) (.+?),? (voce )?(responda|diga|fala|responde) (.+)/);
    if (ens) {
      const x = ens[2].trim().slice(0, 120), y = bruto.slice(bruto.toLowerCase().lastIndexOf(ens[4]) + ens[4].length).trim().replace(/^[:,\s"]+|["\s]+$/g, '').slice(0, 200) || ens[5];
      this.ensinado[x] = y;
      return { intencao: 'ensinar', texto: this.frase('aprendi', { x, y }), emocao: 'orgulhoso', aprendido: { x, y } };
    }
    if (this.ensinado[t]) return { intencao: 'ensinado', texto: this.ensinado[t], emocao: 'feliz' };
    for (const [k, v] of Object.entries(this.ensinado)) if (t.includes(k) && k.length >= 3) return { intencao: 'ensinado', texto: v, emocao: 'feliz' };
    const r = calcular(bruto);
    if (r !== null) return { intencao: 'conta', texto: this.frase('conta', { r: String(r).replace('.', ',') }), emocao: 'orgulhoso' };
    for (const [nome, re] of INTENCOES) {
      if (!re.test(t)) continue;
      if (nome === 'hora') { const d = new Date(); return { intencao: nome, texto: this.frase('hora', { hora: `${d.getHours()} e ${String(d.getMinutes()).padStart(2, '0')}` }), emocao: 'neutro' }; }
      if (nome === 'tempo') { const chuva = new Date().getHours() % 3 === 0; const temp = `${chuva ? 19 : 27} graus (simulado, sem internet)`; return { intencao: nome, texto: this.frase(chuva ? 'tempo_chuva' : 'tempo_sol', { temp }), emocao: chuva ? 'chuva' : 'sol', acao: chuva ? 'tempo_chuva' : 'tempo_sol' }; }
      if (nome === 'timer') { const s = Math.min(3600, Math.max(1, parseInt((t.match(/(\d+)/) || [0, 5])[1], 10))); return { intencao: nome, texto: this.frase('timer', { s }), emocao: 'determinado', acao: 'timer', segundos: s }; }
      const emo = { oi: 'feliz', tudo_bem: 'feliz', nome: 'orgulhoso', piada: 'rindo', danca: 'musica', magica: 'magica', pato: 'muito_feliz', foto: 'foto', casa: 'carregando',
        dormir: 'sono', aniversario: 'aniversario', elogio: 'envergonhado', xingamento: 'triste', despedida: 'triste', velha: 'determinado' }[nome] || 'neutro';
      return { intencao: nome, texto: nome === 'velha' ? 'Bora! Você é o X, eu sou o O. Clica nas casas!' : this.frase(nome), emocao: emo, acao: nome };
    }
    for (const p of t.split(' ')) if (p.length > 3) this.palavrasNovas[p] = (this.palavrasNovas[p] || 0) + 1;
    return { intencao: 'desconhecida', texto: this.frase('nao_entendi'), emocao: 'confuso' };
  }
  exportar() { return { ensinado: this.ensinado, palavrasNovas: Object.fromEntries(Object.entries(this.palavrasNovas).sort((a, b) => b[1] - a[1]).slice(0, 300)) }; }
  importar(d) { if (!d) return; if (d.ensinado && typeof d.ensinado === 'object') this.ensinado = { ...d.ensinado }; if (d.palavrasNovas) this.palavrasNovas = { ...d.palavrasNovas }; }
}
