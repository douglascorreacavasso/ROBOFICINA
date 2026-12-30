// acoes.js — o que cada robô faz (as capacidades vistas nos vídeos, refeitas e melhoradas).
// Escrito pelo Claude em 16/11/2026 (infraestrutura). Cada ação é uma função assíncrona (a = ator, M = mundo/app).
// Toda ação registra um episódio no grafo (contexto -> ação) para a nota Gostei/Não gostei ensinar o robô.
import * as THREE from 'three';
import { Cancelado } from './mundo.js';

// inclinação do pé esquerdo: no pé que tomba de lado (eixo z), o corpo se apoia nele quando o ângulo é negativo
const ladoPe = (a, g) => (a.R.juntas.tornozelo_e?.eixo === 'z' ? -g : g);
const sorteio = l => l[Math.floor(Math.random() * l.length)];
const TAROT = ['O Louco: começo novo, coragem', 'O Mago: você tem as ferramentas', 'A Sacerdotisa: escute a intuição', 'A Imperatriz: fartura e criação',
  'O Imperador: organização', 'Os Enamorados: uma escolha do coração', 'O Carro: vitória pelo esforço', 'A Força: calma vence a briga',
  'O Eremita: hora de pensar sozinho', 'A Roda da Fortuna: a sorte vai virar', 'A Estrela: esperança', 'O Sol: alegria e sucesso', 'O Mundo: ciclo completo'];

async function dancaGenerica(a, M, segundos = 6) {
  a.voz.musica(segundos); a.expr('musica', segundos);
  const t0 = performance.now(); let i = 0;
  while (performance.now() - t0 < segundos * 1000) {
    const s = i % 2 ? 1 : -1;
    a.j('quadril_e', 25 * s); a.j('quadril_d', 25 * s); a.j('tornozelo_e', s > 0 ? ladoPe(a, 20) : 0); a.j('tornozelo_d', s < 0 ? 20 : 0);
    if(a.R.semDirecao){a.j('braco_e',12*s);a.R.marcha(a,i*Math.PI,true);}
    else {a.j('braco_e', i % 4 < 2 ? 100 : 20); a.j('braco_d', i % 4 < 2 ? 20 : 100);}
    a.j('cintura', 30 * s); a.j('tronco', 8 * s); a.j('orelha_e', 30 * s); a.j('orelha_d', -30 * s);
    a.j('pescoco_giro', 40 * s); a.j('cabeca_inclina', 10 * s); a.j('cabeca_giro', 25 * s); a.j('pescoco', 12 * s); a.j('cabeca', 8 * s);
    if (!a.estado.carregando&&(a.R.locomocao === 'rodas' || a.R.locomocao === 'esteira')) { a.ang += 0.35 * s; a.odometro = (a.odometro || 0) + 6 * s; }
    i++; await a.esperar(254);   // 118 BPM / 2
  }
  a.zerar();
}

export const ACOES = {
  // ---------------- comuns
  async dancar(a, M) { a.emocao.evento('musica'); await a.falar(a.conversa.frase('danca'), 'musica'); await dancaGenerica(a, M, 7); a.expr('muito_feliz', 2); },
  async magica(a, M) {
    await a.falar(a.conversa.frase('magica'), 'magica');
    a.j('braco_e', 110); a.j('braco_d', 110); await a.esperar(700);
    if (M.bola) { M.bola.visible = false; await a.esperar(900); M.bola.position.set(a.pos.x + 80, 16, a.pos.y + 40); M.bola.visible = true; }
    if (a.velMax) await a.girar(360); else { a.j('cintura', 60); await a.esperar(500); a.j('cintura', -60); await a.esperar(500); }
    a.zerar(); a.expr('muito_feliz', 3); a.voz.bipes('muito_feliz'); await a.falar('Tcharam!', 'muito_feliz');
  },
  async pato(a, M) {
    await a.falar(a.conversa.frase('pato'), 'muito_feliz');
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; a.j('cabeca', 10 * s); a.j('quadril_e', 30 * s); a.j('quadril_d', 30 * s); a.j('cintura', 25 * s); a.j('braco_e', 60); a.j('braco_d', 60); a.voz.bipes('rindo', 600); await a.esperar(320); }
    a.zerar();
  },
  async piada(a, M) {
    if (a.R.id === 'walle') { await a.falar('Hmm, eu adoraria te contar uma piada. Quer ouvir uma? Tem gente que não está no clima, então só queria conferir.', 'curioso'); await a.esperar(1500); }
    a.emocao.evento('conversa'); await a.falar(a.conversa.frase('piada'), 'feliz'); a.expr('rindo', 2.5); a.voz.bipes('rindo');
  },
  async tempo(a, M) {
    const chuva = new Date().getHours() % 3 === 0;
    for (const ro of a.R.rostos) ro.textoTempo = chuva ? '19°C' : '27°C';
    a.expr(chuva ? 'chuva' : 'sol', 5);
    await a.falar(a.conversa.frase(chuva ? 'tempo_chuva' : 'tempo_sol', { temp: chuva ? '19 graus' : '27 graus' }) + ' (previsão simulada: o programa não usa internet)', chuva ? 'chuva' : 'sol');
  },
  async hora(a) { const d = new Date(); a.expr('neutro', 4, { tipo: 'relogio' }); await a.falar(a.conversa.frase('hora', { hora: `${d.getHours()} e ${String(d.getMinutes()).padStart(2, '0')}` }), null); await a.esperar(2500); a.expr('feliz', 1); },
  async foto(a, M) {
    a.expr('foto', 2); await a.falar(a.conversa.frase('foto'), 'foto'); await a.esperar(600);
    const arq = await M.fotoDoRobo(a); const desc = M.descreverCena(a);
    await a.falar(desc, 'curioso'); if (arq) M.log(`foto salva em ${arq}`);
  },
  async aniversario(a, M) {
    const bolo = M.mostrarBolo(a); a.emocao.evento('aniversario');
    await a.falar(a.conversa.frase('aniversario'), 'aniversario');
    const notas = [[0, .3], [0, .1], [2, .4], [0, .4], [5, .4], [4, .8], [0, .3], [0, .1], [2, .4], [0, .4], [7, .4], [5, .8]];
    for (const [st, d] of notas) { a.voz.bipes('ok', 520 * Math.pow(2, st / 12)); a.j('braco_e', 90); a.j('braco_d', 90); a.j('cabeca', st % 2 ? 6 : -6); await a.esperar(d * 700); }
    await a.falar('Agora assopra a vela! Clica no bolo.', 'muito_feliz'); M.esperaVela = { ator: a, bolo };
    a.zerar();
  },
  async velha(a, M) { M.abrirVelha(a); await a.falar('Bora! Você é o X, eu sou o O. Escolha a casa no painel.', 'determinado'); },
  async voltar_casa(a, M) {
    const alvo=a.encaixar?null:M.mostrarCasa().position;
    const ok=a.encaixar?await a.encaixar():await a.andarPara(alvo.x,alvo.z);
    a.estado.carregando=ok;
    await a.falar(ok?'Alinhado com a base. Carregando!':'Não consegui alinhar com a base.',ok?'carregando':'preocupado');
  },
  async baleado(a) {             // cena do tiro do EMO (TikTok): marca de bala na tela, olhos caem, cambaleia e "morre" de brincadeira
    a.voz.bipes('surpreso'); a.expr('surpreso', 0.6); await a.esperar(500);
    a.expr('baleado', 6); a.tremor = 0.6; a.voz.bipes('triste');
    a.j('cabeca', 10); a.j('tornozelo_e', ladoPe(a, 20)); a.j('quadril_d', -15); await a.falar('Ai! Fui atingido… o vidro rachou…', null);
    await a.esperar(1800); a.j('cabeca', -12); a.j('tornozelo_d', 25); await a.esperar(1500);
    a.zerar(); a.expr('rindo', 2); await a.falar('Brincadeira! Tô vivo! Bip bip!', 'rindo');
  },
  async luz(a, M) { const ligada = M.alternarLuz(); await a.falar(ligada ? 'Luz acesa!' : 'Apaguei a luz.', ligada ? 'feliz' : 'sono'); },
  async dormir(a) { a.estado.dormindo = true; await a.falar(a.conversa.frase('dormir'), 'sono'); a.zerar(); a.j('cabeca', -6); a.j('tronco', 12); a.j('cabeca_inclina', 20); a.j('pescoco', 15); a.expr('dormindo', 3600); },
  async acordar(a) { a.estado.dormindo = false; a.emocao.evento('acordar'); a.zerar(); a.expr('surpreso', 1.2); await a.falar(a.conversa.frase('acordar'), 'feliz'); },
  async doente(a, M) {
    a.estado.doente = true; a.emocao.evento('doenca'); a.expr('doente', 20);
    for (let i = 0; i < 2; i++) { await a.esperar(1200); a.voz.bipes('erro'); a.j('cabeca', 10); a.j('tronco', 15); a.j('cabeca_inclina', 15); await a.esperar(300); a.zerar(); }
    await a.falar('Atchim! Acho que peguei um vírus… de computador. Me dá um remédio?', 'doente'); M.oferecerRemedio(a);
  },
  async remedio(a) { a.estado.doente = false; a.emocao.evento('remedio'); a.expr('feliz', 3); await a.falar('Ufa, melhorei! Obrigado por cuidar de mim.', 'feliz'); },
  async som(a, M) {
    const lado = Math.random() < 0.5 ? -1 : 1; a.emocao.evento('barulho_alto'); a.expr('surpreso', 1.5); a.voz.bipes('surpreso');
    if (a.velMax) await a.girar(lado * 70); else { a.j('cintura', lado * 55); a.j('pescoco_giro', lado * 70); a.j('cabeca_giro', lado * 40); }
    a.expr('curioso', 2); await a.falar('Opa, que barulho foi esse?', 'curioso'); await a.esperar(1500); a.zerar();
  },
  async andar(a, M) {
    await a.falar('Bora dar uma volta pela mesa!', 'curioso');
    for (let i = 0; i < 4; i++) { const ang = Math.random() * Math.PI * 2, d = 120 + Math.random() * 200; await a.andarPara(a.pos.x + Math.sin(ang) * d, a.pos.y + Math.cos(ang) * d).catch(e => { if (e instanceof Cancelado) throw e; }); await a.esperar(300); }
  },
  async conta(a, M) { const r = a.conversa.responder('quanto é a raiz quadrada de 75'); await a.falar('Raiz quadrada de 75? ' + r.texto, 'orgulhoso'); },
  async carinho(a) { await ACOES.toque(a, null, 'cabeca'); },
  async sacudir(a, M) { await ACOES.sacudido(a, M); },
  async levantar(a, M) { await ACOES.levantado(a, M); },
  async virar(a, M) { await ACOES.virado(a, M); },
  // ---------------- reações físicas (vindas dos botões ou do mouse)
  async toque(a, M, regiao = 'cabeca') {
    if (a.estado.dormindo) return ACOES.acordar(a);
    const ev = { cabeca: 'carinho_cabeca', barriga: 'carinho_barriga', costas: 'carinho_costas' }[regiao] || 'carinho_cabeca';
    a.emocao.evento(ev); a.ultimaInteracao = performance.now();
    const expr = { cabeca: sorteio(['feliz', 'apaixonado', 'muito_feliz']), barriga: 'rindo', costas: 'feliz' }[regiao] || 'feliz';
    a.expr(expr, 2.5); a.voz.bipes(regiao === 'barriga' ? 'rindo' : 'apaixonado');
    a.j('cabeca_inclina', 15); a.j('tronco', 8); a.j('cabeca', 6); a.j('braco_e', 40); a.j('braco_d', 40); a.j('orelha_e', -25); a.j('orelha_d', -25);
    await a.falar(a.conversa.frase(ev), expr); await a.esperar(600); a.zerar();
  },
  async toque_duplo(a, M) {
    a.emocao.evento('toque_duplo');
    if (a.R.id === 'aibi') { a.expr(sorteio(['raio', 'furioso']), 3); a.voz.bipes('bravo'); await a.falar(sorteio(['Bzzzt! Raio pra você!', 'Bola de fogo! Para de cutucar!']), null); }
    else { a.expr('bravo', 2.5); a.voz.bipes('bravo'); await a.falar(a.conversa.frase('toque_duplo'), 'bravo'); }
  },
  async sacudido(a, M) {
    a.emocao.evento('sacudir', 1.3); a.tremor = 1.2; a.voz.motor(0.8, 90);
    await a.esperar(1100);
    if (a.R.id === 'aibi') { a.expr('arcoiris', 4); await a.falar('Blééé… olha o arco-íris! Não me sacode assim!', null); }
    else { a.expr(sorteio(['tonto', 'bravo']), 3); await a.falar(a.conversa.frase('sacudir'), null); }
  },
  async levantado(a, M) {
    a.emocao.evento('levantar_alto', 1.4); a.alturaAlvo = 170; a.expr('medo', 4); a.voz.bipes('medo');
    a.j('braco_e', 110); a.j('braco_d', 110); a.j('orelha_e', 35); a.j('orelha_d', 35);
    await a.falar(a.conversa.frase('levantar_alto'), 'medo'); await a.esperar(2500);
    a.alturaAlvo = 0; a.zerar(); await a.esperar(800); a.expr('feliz', 2); await a.falar('Ufa, chão de novo!', 'feliz');
  },
  async virado(a, M) {
    a.emocao.evento('virar_cabeca_baixo'); a.virado = 1; a.expr('tonto', 3); a.voz.bipes('tonto');
    await a.falar(a.conversa.frase('virar'), 'tonto'); await a.esperar(2200); a.virado = 0; a.expr('neutro', 1);
  },
  async borda(a) { a.emocao.evento('quase_caiu'); a.expr('medo', 2.5); a.voz.bipes('medo'); a.falar(a.conversa.frase('quase_caiu'), 'medo'); },
  // ---------------- EMO / LOOI / Loona: bolinha
  async bola(a, M) {
    const b = M.jogarBola(); a.emocao.evento('novidade'); a.expr('curioso', 2); await a.falar('Uma bolinha! É minha!', 'curioso');
    if (!a.velMax) { for (let i = 0; i < 6; i++) { const dir = Math.atan2(b.position.x - a.pos.x, b.position.z - a.pos.y) - a.ang; a.j('cintura', THREE.MathUtils.radToDeg(dir) * 0.6); a.j('pescoco_giro', THREE.MathUtils.radToDeg(dir)); await a.esperar(400); } return; }
    for (let i = 0; i < 3; i++) {
      await a.andarPara(b.position.x, b.position.z).catch(e => { if (e instanceof Cancelado) throw e; });
      M.chutarBola(a); a.voz.bipes('feliz'); a.j('pata_ed', -40); a.j('pata_dd', -40); await a.esperar(500); a.zerar();
    }
    a.expr('muito_feliz', 2); await a.falar('Ganhei da bolinha!', 'muito_feliz');
  },
  // ---------------- Eilik
  async barriga(a) { await ACOES.toque(a, null, 'barriga'); },
  async costas(a) { await ACOES.toque(a, null, 'costas'); },
  async rir(a) { a.emocao.evento('carinho_barriga'); a.expr('rindo', 3); a.voz.bipes('rindo'); a.j('tronco', -8); a.j('braco_e', 60); a.j('braco_d', 60); await a.falar('Hahaha! Para, para, que eu não aguento!', 'rindo'); await a.esperar(800); a.zerar(); },
  async tedio(a) {
    a.emocao.evento('ignorado'); a.expr('entediado', 2); await a.falar(a.conversa.frase('tedio'), 'entediado');
    for (let i = 0; i < 5; i++) { a.j('braco_e', 30 + 80 * (i % 2)); a.j('braco_d', 110 - 80 * (i % 2)); a.j('cintura', i % 2 ? 20 : -20); a.voz.bipes('curioso', 700 + i * 60); await a.esperar(380); }
    a.zerar(); a.expr('feliz', 2); await a.falar('Pronto, me diverti sozinho!', 'feliz');
  },
  async humor(a) {
    const d = new Date(); const bom = (d.getDate() + d.getMonth()) % 3 !== 0;
    a.emocao.evento(bom ? 'elogio' : 'xingamento', 0.6);
    await a.falar(bom ? 'Hoje eu tô num dia bom! Bora brincar!' : 'Hoje eu acordei meio ranzinza… me dá um carinho que passa.', bom ? 'feliz' : 'desconfiado');
  },
  async ouvir(a) { a.expr('ouvindo', 3); a.j('tronco', -10); a.j('cabeca_inclina', -12); a.j('cabeca', 6); a.voz.bipes('curioso'); await a.esperar(1800); await a.falar('Tô te ouvindo! Fala mais!', 'curioso'); a.zerar(); },
  async jogo(a, M) {
    const op = ['pedra', 'papel', 'tesoura']; const meu = sorteio(op);
    await a.falar('Pedra, papel ou tesoura? Jo… ken… pô!', 'determinado'); a.expr('neutro', 3, { tipo: 'texto', texto: { pedra: '✊', papel: '✋', tesoura: '✌️' }[meu], tam: 0.5 });
    a.j('braco_d', 120); await a.esperar(900); a.j('braco_d', 30); M.pedraPapel(a, meu);
  },
  async dupla(a, M) { await M.interacaoDupla(a, 'conversa'); },
  // ---------------- AIBI Pocket
  async acordar_aibi(a) { return ACOES.acordar(a); },
  async cantar(a, M) { await a.falar('Lá lá lá! Vou cantar e dançar!', 'musica'); await dancaGenerica(a, M, 5); },
  async passeio(a, M) {
    await a.falar('Oba, passeio! Me põe no bolso!', 'muito_feliz'); if(a.R.unidadeAibi){a.estado.carregando=false;a.R.unidadeAibi.position.y=40;}else a.alturaAlvo = 40;
    for (let i = 0; i < 8; i++) { a.j('pescoco_giro', (i % 2 ? 1 : -1) * (40 + Math.random() * 40)); a.j('cabeca_inclina', -10 + Math.random() * 20); a.estado.passos += 50 + Math.floor(Math.random() * 30); a.expr(sorteio(['curioso', 'feliz']), 1); await a.esperar(700); }
    if(a.R.unidadeAibi)a.R.unidadeAibi.position.y=0;a.alturaAlvo = 0; a.zerar(); M.atualizarMoedas(a); await a.falar(`Andamos ${a.estado.passos} passos no total!`, 'feliz');
  },
  async moedas(a, M) {
    const novas = Math.floor(a.estado.passos / 100); a.estado.passos -= novas * 100; a.estado.moedas += novas; M.atualizarMoedas(a);
    await a.falar(novas ? `Troquei passos por ${novas} moeda${novas > 1 ? 's' : ''}. Tenho ${a.estado.moedas}.` : `Ainda faltam passos para uma moeda. Tenho ${a.estado.moedas} moedas.`, novas ? 'feliz' : 'neutro');
    M.abrirLojinha(a);
  },
  async fantasia(a, M) { const tipo = M.alternarFantasia(a); a.expr(tipo === 'coelho' ? 'coelho' : 'orgulhoso', 3); await a.falar(tipo === 'coelho' ? 'Virei um coelhinho! Hop hop!' : tipo === 'mago' ? 'Com esse roupão eu sou um mago fofinho!' : 'Tirei a fantasia.', null); },
  async luminaria(a, M) { const lig = M.alternarEstrela(); await a.falar(lig ? 'Acendi a estrela!' : 'Apaguei a estrela.', lig ? 'feliz' : 'sono'); },
  async tarot(a) {
    const cartas = [...TAROT].sort(() => Math.random() - 0.5).slice(0, 3);
    await a.falar('Vou tirar três cartas para você…', 'magica');
    for (const [i, c] of cartas.entries()) { a.expr('magica', 3, { tipo: 'texto', texto: c.split(':')[0], tam: 0.11 }); await a.falar(`${['Passado', 'Presente', 'Futuro'][i]}: ${c}.`, null); await a.esperar(400); }
    a.expr('feliz', 2); await a.falar('Lembrando: é só uma brincadeira, tá?', 'feliz');
  },
  async briga_emo(a, M) { await M.interacaoDupla(a, 'briga'); },
  async lembrete(a, M) { await a.falar('Lembrete de remédio em 10 segundos!', 'determinado'); M.agendar(a, 10, 'Hora do remédio! Não esquece, hein!'); },
  async timer(a, M, s = 5) { await a.falar(a.conversa.frase('timer', { s }), 'determinado'); M.agendar(a, s, a.conversa.frase('timer_fim')); },
  // ---------------- Loona
  async gesto(a, M) { M.abrirGestos(a); await a.falar('Faz um gesto pra mim! Escolha no painel.', 'curioso'); },
  async cachorro(a) {
    a.emocao.evento('carinho_cabeca'); a.expr('apaixonado', 3);
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; a.j('orelha_e', 35 * s); a.j('orelha_d', -35 * s); a.j('cabeca_inclina', 12 * s); a.ang += 0.12 * s; a.voz.bipes('feliz', 900 + i * 20); await a.esperar(220); }
    a.zerar(); await a.falar('Au au! Digo… bip bip! Me dá carinho?', 'apaixonado');
  },
  async vigiar(a, M) { M.ligarVisaoRobo(a, 12); await a.falar('Modo vigia: agora você vê pelo meu olho. Volto ao normal em 12 segundos.', 'determinado'); },
  async seguir_olhos(a, M) { M.seguirMouse(a, 10); await a.falar('Tô de olho em você! Mexe o mouse.', 'curioso'); },
  async chegou(a) {
    a.emocao.evento('novidade'); a.expr('muito_feliz', 3);
    if (a.velMax) await a.girar(360); a.j('orelha_e', 40); a.j('orelha_d', 40); a.j('pata_ed', -50); a.j('pata_dd', -50);
    await a.falar('Você voltou! Que saudade!', 'muito_feliz'); a.zerar();
  },
  async carregar_loona(a,M){ return a.encaixar(); },
  async orelhas(a) { for (let i = 0; i < 6; i++) { a.j('orelha_e', i % 2 ? 80 : -60); a.j('orelha_d', i % 2 ? -60 : 80); await a.esperar(300); } a.zerar(); },
  async conversa(a, M) { M.irPara('conversa'); await a.falar('Fala comigo! Escreve na caixa de conversa.', 'feliz'); },
  // ---------------- LOOI
  async rosto_celular(a) { for (const e of ['feliz', 'surpreso', 'desconfiado', 'apaixonado', 'sono', 'rindo']) { a.expr(e, 1.2); a.voz.bipes(e); await a.esperar(900); } },
  async seguir(a, M) { M.seguirMouse(a, 10, true); await a.falar('Vou te seguir! Mexe o mouse pela mesa.', 'curioso'); },
  async inclinar(a) { for (let i = 0; i < 4; i++) { a.j('pescoco', i % 2 ? 15 : -18); a.voz.motor(0.2, 160); await a.esperar(450); } a.zerar(); await a.falar('Sim, sim! Tô concordando com você.', 'feliz'); },
  async ronronar(a) { a.expr('apaixonado', 4); for (let i = 0; i < 6; i++) { a.j('balanco', i % 2 ? 4 : -4); a.voz.bipes('apaixonado', 300 + i * 10); await a.esperar(500); } a.zerar(); },
  async personalidade(a, M) { const n = a.aprendiz.contagem.notas; await a.falar(n ? `Já recebi ${n} notas suas: tô aprendendo seu jeito.` : 'Ainda tô conhecendo você… me faz carinho com jeitinho.', 'envergonhado'); },
  async drama(a) { a.expr('surpreso', 0.8); a.voz.bipes('surpreso'); await a.esperar(600); a.expr('furioso', 1.2); a.j('orelha_e',-28);a.j('orelha_d',16);await a.esperar(340);a.j('orelha_e',16);a.j('orelha_d',-28);await a.esperar(340);a.zerar();await a.falar('O QUÊ?! Ninguém me avisou?! Isso é um ESCÂNDALO!', 'furioso'); a.expr('triste', 2); await a.falar('…tá bom, eu perdoo. Dessa vez.', 'triste'); },
  async bravo_umi(a) { a.expr('desconfiado', 3); await a.falar('Hum. Não gostei disso. Não gostei NADA.', 'desconfiado'); },
  async lembrar(a) { const ens = Object.entries(a.conversa.ensinado), pal = Object.keys(a.conversa.palavrasNovas).slice(-3);
    await a.falar(ens.length ? `Lembro sim! Você me ensinou "${ens[ens.length - 1][0]}". Continuando de onde paramos…` : pal.length ? `Da última vez você falou de ${pal.join(', ')}. Quer continuar?` : 'Ainda não conversamos… me conta do seu dia?', 'feliz'); },
  async evoluir(a) { const d = new Date(), dias = (d.getDate() % 9) + 1; await a.falar(`Faz ${dias} dias que a gente convive. Tô menos tímido e já sei quando você chega!`, 'feliz'); },
  async balancar(a) { for (let i = 0; i < 8; i++) { a.j('balanco', (i % 2 ? 1 : -1) * (12 - i)); await a.esperar(260); } a.zerar(); },
  async relogio(a) { return ACOES.hora(a); },
  async jogos(a, M) { return ACOES.velha(a, M); },
  async carregar(a) { a.expr('carregando', 5); await a.falar('Celular carregando sem fio pela base: 10 W.', 'carregando'); },
  async rotina(a, M) { const r = M.resumoRotina(a); await a.falar(r, 'pensando'); },
  // ---------------- BMO
  async acordar_bmo(a, M) { await M.cicloBmo(a, 'Oi! Me chamou?'); },
  async estados(a) {
    for (const [e, t] of [['neutro', 'Esperando…'], ['ouvindo', 'Ouvindo!'], ['pensando', 'Pensando…'], ['falando', 'Falando!']]) { a.expr(e, 2); await a.falar(t, null); await a.esperar(700); }
  },
  async frases_espera(a) { for (let i = 0; i < 3; i++) { await a.falar(sorteio(['Já vou!', 'Deixa eu ver…', 'Calculando…', 'Um instantinho!', 'Conferindo aqui…']), 'pensando'); await a.esperar(500); } },
  async poema(a) {
    const temas = Object.keys(a.conversa.palavrasNovas || {}).slice(0, 3);
    const tema = temas[0] || 'dinossauro';
    const poema = [`Lá vem o ${tema}, todo animado,`, 'Pisa na mesa, deixa tudo bagunçado,', 'O BMO olha, solta um bip contente,', 'Amigo de verdade é presente pra gente.'];
    for (const v of poema) { await a.falar(v, 'feliz'); await a.esperar(150); }
  },
  async ver(a, M) { return ACOES.foto(a, M); },
  async pesquisa(a) { await a.falar('Pesquisar na internet eu não posso aqui dentro: este programa funciona sem internet. Mas posso procurar no que você me ensinou!', 'pensando'); const n = Object.keys(a.conversa.ensinado).length; await a.falar(n ? `Eu sei ${n} coisa${n > 1 ? 's' : ''} que você me ensinou.` : 'Você ainda não me ensinou nada. Diga: quando eu disser X, responda Y.', 'neutro'); },
  async botoes(a, M) { M.abrirJogoBmo(a); await a.falar('Use o direcional do painel ou as setas do teclado!', 'determinado'); },
  async jogar(a, M) { return ACOES.botoes(a, M); },
  async poses(a) { const p = sorteio([[60, -40], [-40, 60], [90, 90], [-30, -30], [0, 0]]); a.j('braco_e', p[0]); a.j('braco_d', p[1]); await a.falar('Pose nova!', 'orgulhoso'); },
  async andar_bmo(a) {
    if (!a.R?.quadrisExperimentais) return ACOES.andar_bmo_experimental(a);
    const token = a.token;
    await a.falar('Vou demonstrar a marcha com os braços. Os encaixes das pernas ainda estão em teste.', 'feliz');
    if (token !== a.token) throw new Cancelado();
    a.j('perna_e', 0); a.j('perna_d', 0);
    for (let i = 0; i < 8; i++) {
      if (token !== a.token) throw new Cancelado();
      const s = i % 2 ? 1 : -1;
      a.j('braco_e', -30 * s); a.j('braco_d', 30 * s); a.voz.motor(0.15, 120); await a.esperar(350, token);
    }
    if (token !== a.token) throw new Cancelado();
    a.zerar();
  },
  async andar_bmo_experimental(a) {
    const token = a.token;
    await a.falar(a.R?.quadrisExperimentais ? 'Teste experimental dos quadris: ainda existem interferências nos encaixes.' : 'Olha eu andando! Esquerda, direita!', 'feliz');
    for (let i = 0; i < 8; i++) {
      if (token !== a.token) throw new Cancelado();
      const s = i % 2 ? 1 : -1;
      a.j('perna_e', 25 * s); a.j('perna_d', -25 * s); a.j('braco_e', -30 * s); a.j('braco_d', 30 * s); a.voz.motor(0.15, 120); await a.esperar(350, token);
    }
    if (token !== a.token) throw new Cancelado();
    a.zerar();
  },
  async voz_bmo(a) { await a.falar('Essa é a minha voz! Mais fininha e animada.', 'feliz', { tom: 1.9, vel: 1.15 }); },
  // ---------------- mini WALL-E
  async vir(a, M) { await a.falar('Ok! Deixa eu ir até você.', 'feliz'); if (!await a.andarPara(M.camera.position.x * 0.25, Math.min(220, M.camera.position.z * 0.45))) { await a.falar('Não consegui chegar até você.', 'preocupado'); return; } a.ang = Math.atan2(M.camera.position.x - a.pos.x, M.camera.position.z - a.pos.y); await a.falar('Cheguei, parceiro de oficina!', 'muito_feliz'); },
  async acenar(a) { await a.falar('Olá, pessoal! Estou acenando para todos vocês!', 'muito_feliz'); for (let i = 0; i < 6; i++) { a.ang += (i % 2 ? 0.25 : -0.25); a.giroEsteira = (a.giroEsteira || 0) + (i % 2 ? 8 : -8); a.voz.motor(0.15, 160); await a.esperar(220); } },
  async frente_girar(a) { await a.falar('Acelerando para a frente e girando!', 'determinado'); const p = a.frente(120); if (!await a.andarPara(p.x, p.y)) { await a.falar('Não consegui avançar.', 'preocupado'); return; } await a.girar(360); await a.falar('O que achou?', 'feliz'); },
  async olhar(a, M) { return ACOES.foto(a, M); },
  async idiomas(a) { await a.falar('Eu falo português com jeito brasileiro! E se você me ensinar palavras novas, eu aprendo.', 'feliz'); },
  async acordar_walle(a) { return ACOES.acordar(a); },
};
// aliases (nomes da lista de capacidades -> ação)
Object.assign(ACOES, { acordar_bmo: ACOES.acordar_bmo, idiomas: ACOES.idiomas, rosto_celular: ACOES.rosto_celular });
