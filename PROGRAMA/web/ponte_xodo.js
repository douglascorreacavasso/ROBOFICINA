// ponte_xodo.js — recebe a ficha do XODÓ (o robô no estágio infantil) e dá ao corpo da ROBOFICINA a história dele.
// Escrito pelo Claude em 25/11/2026 (infraestrutura). A ficha vem de E:\PROJETOS NERAEL\32 - XODÓ…\PROGRAMA\SAIDA\ponte_roboficina
// (botão "Gerar ficha para a ROBOFICINA" no XODÓ). O nome, a personalidade e as palavras vêm do uso real do doug com o bichinho.
// (as personalidades vêm do motor emocional e são passadas por quem chama: assim este arquivo roda também nos testes em Node)

// qual personalidade da ROBOFICINA combina com o que o doug mais fez com o bichinho
export function personalidadeDaFicha(f) {
  const p = (f && f.personalidade) || {};
  const contagem = v => { const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : 0; return Number.isFinite(n) && n > 0 ? n : 0; };
  const carinho = contagem(p.carinho), treino = contagem(p.treino), conversa = contagem(p.conversa);
  if (carinho + treino + conversa <= 0) return 'brincalhao';
  const maior = Math.max(carinho, treino, conversa);
  if (maior === carinho) return 'carinhoso';
  if (maior === treino) return 'marrento';
  return 'brincalhao';
}

// confere a ficha antes de usar (arquivo editado à mão ou corrompido não derruba o programa)
export function conferirFicha(f, idsRobos) {
  if (!f || typeof f !== 'object' || f.ponte !== 'xodo_para_roboficina_v1') throw new Error('não é uma ficha do XODÓ');
  if (!Array.isArray(idsRobos) || !idsRobos.length) throw new Error('catálogo de robôs vazio');
  const robo = idsRobos.includes(f.robo_base) ? f.robo_base : idsRobos.includes('eilik') ? 'eilik' : idsRobos[0];
  const palavras = [...new Set((Array.isArray(f.vocabulario) ? f.vocabulario : [])
    .filter(p => typeof p === 'string' && p.length <= 80)
    .map(p => p.trim().normalize('NFC').toLocaleLowerCase('pt-BR'))
    .filter(p => /^[\p{L}]{3,20}$/u.test(p) && !Object.hasOwn(Object.prototype, p)))].slice(-300);
  return { idXodo: typeof f.id_xodo==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(f.id_xodo)?f.id_xodo:null, nome: String(f.nome || 'Xodó').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 24) || 'Xodó', robo, palavras,
    pers: personalidadeDaFicha(f), forma: String(f.forma_nome || f.forma || '').slice(0, 40), fase: f.fase_do_robo === 'infantil' ? 'infantil' : 'crescido' };
}

// aplica no ator (já montado com o robô base): nome, personalidade emocional e palavras que ele já conhece
export function aplicarFicha(ator, dados, PERSONALIDADES, preservarEmocao=false) {
  ator.conversa.nome = dados.nome;
  ator.emocao.p = PERSONALIDADES[dados.pers] || PERSONALIDADES.brincalhao;
  if (!preservarEmocao) ator.emocao.ponto = [...ator.emocao.p.repouso];
  for (const p of dados.palavras) ator.conversa.palavrasNovas[p] = Math.max(1, ator.conversa.palavrasNovas[p] || 0);
  return { palavras: dados.palavras.length };
}

// nós do grafo GEP: a receita de "graduação" (de que forma e personalidade o robô nasceu) — fica no grafo do programa
export function nosDaGraduacao(dados) {
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_]+/g, '_').slice(0, 60);
  return [{ nome: `receita_graduacao_${slug(dados.forma)}_${dados.robo}`, tipo: 'receita', camada: 'receitas',
    texto: `Receita: o bichinho XODÓ na forma "${dados.forma}" (fase ${dados.fase}) ganha o corpo "${dados.robo}"; personalidade ${dados.pers} (pelo que mais foi feito: carinho→carinhoso, treino→marrento, conversa→brincalhão); leva ${dados.palavras.length} palavras já aprendidas.` },
    { nome: `regra_personalidade_${dados.pers}`, tipo: 'regra', camada: 'regras',
      texto: 'Regra: a personalidade do robô é a do que o doug mais fez com o bichinho (carinho, treino ou conversa); sem histórico vira brincalhão.' }];
}

export async function listarFichas(api) { return (await api('/api/ponte/listar', {})).fichas || []; }
export async function lerFicha(api, nome) { return (await api('/api/ponte/ler', { nome })).ficha; }
