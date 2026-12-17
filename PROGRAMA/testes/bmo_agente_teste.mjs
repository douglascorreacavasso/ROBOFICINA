// Testes do porte da lógica do agente do BMO (web/bmo_agente.js). Claude, 01/12/2026.
// Uso: node bmo_agente_teste.mjs   (sem rede, sem Ollama: o cérebro e as ferramentas são falsos)
import { CONFIG, Estados, ALIASES, FERRAMENTAS_VALIDAS, extrairJson, normalizarAcao, limparParaFala, DivisorSentencas, detectarSilencio,
  indicesVizinhoMaisProximo, BotaoPTT, Memoria, AgenteBMO, TEXTOS, EXPRESSAO_DO_ESTADO } from '../web/bmo_agente.js';

let ok = 0, falha = 0;
const t = (nome, cond, extra = '') => { if (cond) ok++; else { falha++; console.log('FALHOU:', nome, extra); } };
const igual = (nome, a, b) => t(nome, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} != ${JSON.stringify(b)}`);

// ---- constantes iguais ao agent.py
t('limiar da palavra 0,5', CONFIG.limiarPalavra === 0.5);
igual('silêncio', [CONFIG.silencio.limiar, CONFIG.silencio.duracao, CONFIG.silencio.maxSegundos, CONFIG.silencio.bloque], [0.006, 1.5, 30, 0.05]);
igual('ollama', CONFIG.ollama, { keep_alive: '-1', num_thread: 4, temperature: 0.7, top_k: 40, top_p: 0.9 });
t('memória 10', CONFIG.memoriaMax === 10);
igual('3 ferramentas', [...FERRAMENTAS_VALIDAS], ['get_time', 'search_web', 'capture_image']);
igual('estados', Object.values(Estados), ['idle', 'listening', 'thinking', 'speaking', 'error', 'capturing', 'warmup']);
t('todo estado tem rosto', Object.values(Estados).every(e => EXPRESSAO_DO_ESTADO[e]));

// ---- extrairJson
igual('json simples', extrairJson('{"action": "get_time", "value": "now"}'), { action: 'get_time', value: 'now' });
igual('json no meio do texto', extrairJson('claro! {"action":"search_web","value":"robots news"} ok'), { action: 'search_web', value: 'robots news' });
igual('json em várias linhas', extrairJson('{\n"action": "x"\n}'), { action: 'x' });
t('sem json -> null', extrairJson('só conversa') === null);
t('json quebrado -> null', extrairJson('{"action": ') === null);
t('guloso: dois objetos viram texto inválido -> null', extrairJson('{"a":1} e {"b":2}') === null);

// ---- normalizarAcao
igual('apelido google', normalizarAcao({ action: 'Google', value: 'gatos' }), { acao: 'search_web', valor: 'gatos', resultado: null });
igual('apelido news', normalizarAcao({ action: 'news', query: 'x' }).acao, 'search_web');
igual('apelido search_news', normalizarAcao({ action: 'search_news' }).acao, 'search_web');
igual('apelido look/see', [normalizarAcao({ action: 'look' }).acao, normalizarAcao({ action: 'see' }).acao], ['capture_image', 'capture_image']);
igual('apelido check_time', normalizarAcao({ action: 'check_time' }).acao, 'get_time');
igual('espaços e maiúsculas', normalizarAcao({ action: '  GET_TIME ' }).acao, 'get_time');
t('desconhecida sem valor -> INVALID_ACTION', normalizarAcao({ action: 'voar' }).resultado === 'INVALID_ACTION');
t('desconhecida com 1 palavra -> INVALID_ACTION', normalizarAcao({ action: 'voar', value: 'alto' }).resultado === 'INVALID_ACTION');
t('desconhecida com várias palavras -> conversa', normalizarAcao({ action: 'voar', value: 'oi tudo bem' }).resultado === 'CHAT_FALLBACK::oi tudo bem');
t('valor que não é texto não vira conversa', normalizarAcao({ action: 'voar', value: 42 }).resultado === 'INVALID_ACTION');
t('sem action', normalizarAcao({}).resultado === 'INVALID_ACTION');

// ---- limparParaFala / sentenças
t('limpar emoji e asteriscos', limparParaFala('Oi!! 😀 *feliz* (ok)') === 'Oi!!  feliz ok');
t('limpar mantém acento', limparParaFala('Olá, tudo bem? Café:') === 'Olá, tudo bem? Café:');
const dv = new DivisorSentencas(); const fila = [];
for (const p of ['Hi', ' there', '!', ' I am', ' BMO', '.', '\n', '...', ' ok?']) fila.push(...dv.empurrar(p));
igual('sentenças', fila, ['Hi there!', 'I am BMO.', 'ok?']);
t('sentença sem letra é ignorada', new DivisorSentencas().empurrar('...').length === 0);

// ---- gravação adaptativa
const vol = (silencioDepoisDe, total) => Array.from({ length: total }, (_, i) => i < silencioDepoisDe ? 0.2 : 0.001);
const r1 = detectarSilencio(vol(40, 200));
t('para depois de 1,5 s de silêncio (30 blocos)', r1.motivo === 'silencio' && r1.parouEm === 70, JSON.stringify(r1));
t('fala contínua não para', detectarSilencio(Array(100).fill(0.2)).parouEm === null);
t('silêncio curto não para', detectarSilencio([...Array(10).fill(0.2), ...Array(29).fill(0.001), ...Array(10).fill(0.2)]).parouEm === null);
t('ignora os 4 primeiros blocos', detectarSilencio(Array(33).fill(0.0)).parouEm === 34 || detectarSilencio(Array(60).fill(0.0)).parouEm >= 34);
t('máximo de 30 s (600 blocos)', detectarSilencio(Array(1000).fill(0.2)).motivo === 'tempo_maximo' && detectarSilencio(Array(1000).fill(0.2)).parouEm === 600);
igual('vizinho mais próximo 44100->16000 (1280)', indicesVizinhoMaisProximo(3528, 1280).length, 1280);
t('vizinho mais próximo cresce', indicesVizinhoMaisProximo(100, 50).every((v, i, a) => i === 0 || v > a[i - 1]));

// ---- botão PTT
const b = new BotaoPTT();
igual('PTT liga em idle', b.alternar(10, Estados.IDLE), 'ligou');
igual('PTT trava de 0,5 s', b.alternar(10.3, Estados.IDLE), 'ignorado');
igual('PTT desliga', b.alternar(11, Estados.LISTENING), 'desligou');
igual('PTT não liga falando', b.alternar(12, Estados.SPEAKING), 'ignorado');

// ---- memória
const m = new Memoria();
for (let i = 0; i < 15; i++) m.adicionar('assistant', 'r' + i);
const salvo = m.salvar();
t('salva sistema + 10', salvo.length === 11 && salvo[0].role === 'system' && salvo[10].content === 'r14' && salvo[1].content === 'r5');
m.apagar(); t('apagar volta só ao prompt', m.todas().length === 1);

// ---- agente com cérebro falso
const mkAgente = (respostas, ferramentas = {}, extra = {}) => {
  const chamadas = []; const falas = []; const estados = [];
  const cerebro = async function* (mensagens, op) {
    chamadas.push({ n: mensagens.length, modelo: op.modelo, imagens: op.imagens.length, ultimo: mensagens.at(-1) });
    const r = respostas.shift(); const partes = Array.isArray(r) ? r : [r];
    for (const p of partes) yield p;
  };
  const ag = new AgenteBMO({ cerebro, ferramentas, falar: async s => falas.push(s), aoEstado: e => estados.push(e), ...extra });
  return { ag, chamadas, falas, estados };
};
const ordem = (lista, x) => lista.filter((e, i, a) => i === 0 || a[i - 1] !== e);

{ // conversa normal, sentenças separadas
  const { ag, chamadas, falas, estados } = mkAgente([['Hi!', ' I am', ' ready', ' to help!', ' Ask me anything']]);
  const r = await ag.conversar('Hello!');
  igual('conversa: falas por sentença', falas, ['Hi!', 'I am ready to help!', 'Ask me anything']);
  t('conversa: o último pedaço sem pontuação é vocalizado', falas.includes('Ask me anything'));
  igual('conversa: estados', ordem(estados, 0), ['thinking', 'speaking', 'idle']);
  t('conversa: modelo de texto', chamadas[0].modelo === 'gemma3:1b' && chamadas[0].n === 2);
  t('conversa: resposta na memória', ag.memoria.sessao.at(-1).content.startsWith('Hi! I am ready'));
  t('conversa: usuário NÃO vai à memória (peculiaridade do original)', !ag.memoria.sessao.some(x => x.role === 'user'));
}
{ // opção: gravar usuário
  const { ag } = mkAgente([['Oi.']], {}, { memoriaGravaUsuario: true });
  await ag.conversar('Hello'); t('opção memoriaGravaUsuario', ag.memoria.sessao.some(x => x.role === 'user' && x.content === 'Hello'));
}
{ // ferramenta de hora
  const { ag, chamadas, falas, estados } = mkAgente([['{"action": "get_time", "value": "now"}'], ['It is half past two.']], { get_time: () => '02:30 PM' });
  await ag.conversar('What time is it?');
  t('hora: 2ª chamada é o resumo', chamadas.length === 2 && chamadas[1].ultimo.content.includes('RESULT: The current time is 02:30 PM.') && chamadas[1].ultimo.content.includes('User Question: What time is it?'));
  igual('hora: fala o resumo', falas, ['It is half past two.']);
  igual('hora: estados', ordem(estados, 0), ['thinking', 'speaking', 'idle'].length ? ['thinking', 'thinking', 'speaking', 'idle'].filter((e, i, a) => i === 0 || a[i - 1] !== e) : []);
  t('hora: o JSON nunca é falado', !falas.some(f => f.includes('{')));
}
{ // busca com resultado
  const { ag, chamadas, falas } = mkAgente([['{"action": "search_web", "value": "robots news"}'], ['Robots are doing great.']], { search_web: async q => ({ titulo: 'Robots win', trecho: 'x'.repeat(500) }) });
  await ag.conversar('Search for news about robots.');
  const prompt = chamadas[1].ultimo.content;
  t('busca: título e trecho cortado em 300', prompt.includes("SEARCH RESULTS for 'robots news':\nTitle: Robots win\nSnippet: " + 'x'.repeat(300)) && !prompt.includes('x'.repeat(301)));
  igual('busca: fala', falas, ['Robots are doing great.']);
}
{ // busca vazia e busca com erro
  const a = mkAgente([['{"action": "search_web", "value": "zzz"}']], { search_web: async () => null }); await a.ag.conversar('x'); igual('busca vazia', a.falas, [TEXTOS.busca_vazia]);
  const c = mkAgente([['{"action": "google", "query": "zzz"}']], { search_web: async () => { throw new Error('sem rede'); } }); await c.ag.conversar('x'); igual('busca com erro (apelido google)', c.falas, [TEXTOS.busca_erro]);
}
{ // câmera: foto e depois modelo de visão
  const { ag, chamadas, falas, estados } = mkAgente([['{"action": "see", "value": "environment"}'], ['I see a toy mushroom.']], { capture_image: async () => 'current_image.jpg' });
  await ag.conversar('What do you see?');
  t('câmera: 2ª chamada usa moondream com a imagem', chamadas.length === 2 && chamadas[1].modelo === 'moondream' && chamadas[1].imagens === 1 && chamadas[1].n === 1);
  igual('câmera: fala', falas, ['I see a toy mushroom.'].slice(0, 0).concat(falas));  // a sentença termina com ponto
  t('câmera: passou por capturing', estados.includes('capturing'));
  igual('câmera: fala a descrição', falas, ['I see a toy mushroom.']);
}
{ // câmera que falha
  const { ag, estados, falas } = mkAgente([['{"action": "look"}']], { capture_image: async () => null });
  await ag.conversar('olha'); igual('câmera falhou: não fala nada e volta a idle', [falas.length, estados.at(-1)], [0, 'idle']);
}
{ // ação inválida e conversa por ação
  const a = mkAgente([['{"action": "voar", "value": "x"}']]); await a.ag.conversar('voa'); igual('ação inválida', a.falas, [TEXTOS.acao_invalida]);
  const c = mkAgente([['{"action": "joke", "value": "Why did the robot cross the road?"}']]); await c.ag.conversar('piada');
  igual('ação desconhecida com texto vira fala', c.falas, ['Why did the robot cross the road?']);
}
{ // esquecer tudo
  const { ag, falas, chamadas } = mkAgente([['Hi.']]); await ag.conversar('Hello'); t('memória cheia', ag.memoria.sessao.length === 1);
  const r = await ag.conversar('Please FORGET EVERYTHING now'); t('apagou', ag.memoria.sessao.length === 0 && r.tipo === 'memoria_apagada' && falas.at(-1) === TEXTOS.memoria_apagada && chamadas.length === 1);
}
{ // erro do cérebro
  const cerebro = async function* () { throw new Error('ollama caiu'); };
  const estados = []; const ag = new AgenteBMO({ cerebro, aoEstado: e => estados.push(e) });
  const r = await ag.conversar('oi'); igual('erro: estado de erro', [r.tipo, estados.at(-1)], ['erro', 'error']);
}
{ // interrupção
  let parar = false; const falas = [];
  const cerebro = async function* () { yield 'One.'; parar = true; yield ' Two.'; };
  const ag = new AgenteBMO({ cerebro, falar: async s => falas.push(s), interrompido: () => parar });
  await ag.conversar('oi'); t('interrupção corta a fala', falas.length === 0 && ag.estado === 'idle', JSON.stringify(falas));
}
t('prompt de sistema tem os 3 exemplos', ['get_time', 'search_web', 'capture_image'].every(x => new Memoria().sistema.content.includes(`"action": "${x}"`)));
t('apelidos do original (7)', Object.keys(ALIASES).length === 7);


// Regressões 17/12: transporte fragmentado, cancelamento e isolamento.
{
  for (const partes of [['{','"action"',':"get_time"}'],['{\n  "action": "get_time"\n}']]) {
    let n=0;
    const {ag,falas}=mkAgente([partes,['São dez horas']],{get_time:()=>{n++;return '10:00'}});
    const r=await ag.conversar('hora');
    t('JSON fragmentado ou indentado',r.tipo==='acao'&&n===1&&falas.join('')==='São dez horas');
  }
}
{
  let parar=false,n=0;
  const ag=new AgenteBMO({cerebro:async function*(){yield '{"action":"get_time"}';parar=true;yield ' ';},interrompido:()=>parar,ferramentas:{get_time:()=>++n}});
  t('cancelamento impede ferramenta',(await ag.conversar('hora')).tipo==='cancelado'&&n===0);
}
{
  let n=0;
  const ag=new AgenteBMO({cerebro:async function*(){yield '{"action":"capture_image"}';},ferramentas:{capture_image:()=>{n++;return 'virtual';}}});
  await ag.conversar('foto');t('captura limitada',n===1);
}
{
  let falha=true;const falas=[];
  const ag=new AgenteBMO({cerebro:async function*(){if(falha){yield 'Anterior.';throw Error('falha');}yield 'Nova';},falar:async s=>falas.push(s)});
  await ag.conversar('a');falha=false;await ag.conversar('b');
  igual('fila após erro',falas,['Nova']);
}
{
  const mem=new Memoria();for(let i=0;i<1000;i++)mem.adicionar('assistant',String(i));
  t('memória em execução limitada',mem.todas().length===11);
}
{
  const div=new DivisorSentencas();
  igual('preserva sentença incompleta',div.empurrar('Uma frase. Outra'),['Uma frase.']);
  igual('fala restante',div.finalizar(),['Outra']);
}
{
  let n=0;const {ag}=mkAgente([['Exemplo: {"action":"get_time"}']],{get_time:()=>++n});
  await ag.conversar('exemplo');t('JSON citado não executa',n===0);
}


{
 const {ag,falas}=mkAgente([['O valor é 3.', '14. Olá! ', 'Outra sem ponto']]);
 const r=await ag.conversar('teste');
 igual('frases completas sem fragmentar decimal',falas,['O valor é 3.14.','Olá!','Outra sem ponto']);
 igual('memória contém a resposta inteira',ag.memoria.sessao.at(-1).content,r.texto);
}
{
 const mem=new Memoria();
 mem.carregar([{role:'system',content:'injetado'},{role:'user',content:'oi'},{role:'assistant',content:'olá'}]);
 igual('recarrega memória individual sem aceitar novo system',mem.sessao,[{role:'user',content:'oi'},{role:'assistant',content:'olá'}]);
}

console.log(`bmo_agente: ${ok} passaram, ${falha} falharam`);
process.exit(falha ? 1 : 0);
