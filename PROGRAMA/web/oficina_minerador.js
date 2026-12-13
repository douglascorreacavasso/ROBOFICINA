// oficina_minerador.js — a ROBOFICINA minera REGRAS, FÓRMULAS e RECEITAS do que faz e testa e guarda no grafo do próprio programa
// (contrato GEP V1, E:\NERAEL_GEP\roboficina.gep.sqlite) para entrar de uma vez no Nerael mais tarde. Claude, 18/11/2026.
// Pedido do doug (18/11): todo programa que não é jogo aprende regras, fórmulas e receitas das próprias atividades e dos ajustes.
// Nós gravados: tipo "regra" | "receita" (fórmula = regra com nome formula_* e camada "formulas", porque o contrato não tem tipo próprio), camada "desenvolvimento", ligados ao contexto da atividade (aresta "gera").
// Nada é apagado; o mesmo nome de nó volta a reforçar o mesmo conhecimento (o grafo junta pelo nome). Origem: simulacao_propria.
const CHAVE = 'roboficina_minerador_v1';
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60);
function hash(s) { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h.toString(36); }

// fórmulas que a física e o simulador usam de verdade (conferidas pelos testes em _NUCLEO_ROBOS\testes)
export const FORMULAS = [
  ['giro_diferencial', 'taxa de giro (rad/s) = (velocidade da roda esquerda − velocidade da roda direita) ÷ bitola; girar no lugar: rodas em sentidos opostos', 'oficina_fisica_teste: giro no lugar 3,3 rad/s com bitola 70 mm e 120 mm/s'],
  ['velocidade_pwm', 'velocidade no chão = (duty do PWM ÷ 255) × velocidade máxima do motor; PWM de 976 Hz no Timer0 (prescaler 64)', 'oficina_avr_teste: OCR0B=64 dá 25% de duty'],
  ['pulso_servo', 'servo: ângulo = (largura do pulso em µs − 500) ÷ 2000 × 180°; pulso de 20 ms no Timer1 com contagem de 0,5 µs; contagens = 1000 + 22 × graus', 'oficina_compilador_teste: 90° = 1500 µs'],
  ['tensao_sensor_distancia', 'tensão do sensor de distância = 5 V × (1 − distância ÷ alcance); leitura analógica de 8 bits = tensão ÷ 5 V × 255', 'oficina_bancada_teste: desvio de muro'],
  ['atraso_um_ms', 'espera de 1 ms no AVR a 16 MHz = 16.000 ciclos: laço interno de 3.998 voltas de 4 ciclos', 'oficina_compilador_teste: 20 bordas em 1 s'],
  ['frenagem_borda', 'o sensor de borda precisa estar à frente do centro por mais que velocidade × tempo de reação (≈ tau do motor + volta do programa); abaixo disso o robô cai da mesa', 'oficina_estresse_200: 28 casos sem queda com o sensor a 0,48 do comprimento'],
  ['lipo_e_ranhura', 'metades com lábio: lábio na metade interna da parede (espessura ÷ 2), altura 2,4 mm, folga de 0,25 mm de cada lado na ranhura; parede mínima 1,2 mm', 'dividir_pecas.py: invasão 0 mm³ em 24 peças'],
  ['torre_parafuso', 'torre de parafuso M2,5 autorroscante: raio 3,2 mm, altura 6 mm, furo-guia 2,0 mm numa metade e furo passante 3,0 mm na outra; centro 1,8 mm para dentro da parede', 'dividir_pecas.py'],
];
const RECEITAS_FIXAS = [
  ['metades_stl_com_encaixe', 'receita: cortar a peça oca no meio do eixo mais fundo (Z se tem 20 mm de fundo, senão X) → parede = casca(sólido, espessura) → A = parede ∩ meio A − ranhura − furos-guia + torres; B = parede ∩ meio B + lábio + torres − furos passantes; se a malha não fechar, tentar resolução +8 até 3 vezes'],
  ['programa_robo_explorador', 'receita: motores com ponte H (in1/in2 + PWM), dois sensores de borda nas pontas da frente; laço: andar para a frente; se borda esquerda ou direita: dar ré 300–350 ms e girar 400–450 ms'],
];

export class Minerador {
  constructor({ api, log, aprendiz }) {
    this.api = api; this.log = log || (() => {}); this.aprendiz = aprendiz;
    this.vistos = new Set(); try { this.vistos = new Set(JSON.parse(localStorage.getItem(CHAVE) || '[]')); } catch (e) { /* sem armazenamento */ }
    this.contagem = { regra: 0, formula: 0, receita: 0 };
    this.fila = Promise.resolve();
  }
  _guardarVistos() { try { localStorage.setItem(CHAVE, JSON.stringify([...this.vistos].slice(-2000))); } catch (e) { /* ignora */ } }
  // grava um episódio "ctx → conhecimento" com os nós de regra/fórmula/receita; só uma vez por nome por instalação (o grafo reforça se repetir)
  gravar(ctx, entrada, itens) {
    const novos = itens.filter(i => !this.vistos.has(i.nome));
    if (!novos.length) return 0;
    for (const i of novos) { this.vistos.add(i.nome); this.contagem[i.tipo] = (this.contagem[i.tipo] || 0) + 1; }
    this._guardarVistos();
    const nos = [{ nome: 'ctx_' + slug(ctx), texto: String(ctx).slice(0, 300), tipo: 'estado', camada: 'contexto' },
      ...novos.slice(0, 12).map(i => ({ nome: `${i.tipo}_${i.nome}`.slice(0, 100), texto: String(i.texto).slice(0, 600), tipo: i.tipo === 'formula' ? 'regra' : i.tipo, camada: i.tipo === 'formula' ? 'formulas' : 'desenvolvimento' }))];   // o contrato GEP V1 não tem tipo "formula": fórmula = regra com nome formula_* e camada formulas
    const arestas = nos.slice(1).map((_, k) => ({ de: 0, para: k + 1, tipo: 'gera', peso: 0.6 }));
    this.fila = this.fila.then(() => this.api('/api/gep', { acao: 'episodio', entrada: String(entrada).slice(0, 600), origem: 'simulacao_propria', nos, arestas }).catch(() => {}));
    this.log(`aprendizado: ${novos.map(n => n.tipo).join(', ')} novos guardados no grafo (${entrada.slice(0, 60)})`);
    return novos.length;
  }
  // 1) ao abrir a oficina: as fórmulas e receitas que o programa já usa
  semear() {
    this.gravar('roboficina_formulas_base', 'fórmulas do simulador e das metades', [
      ...FORMULAS.map(([n, t, prova]) => ({ tipo: 'formula', nome: n, texto: `${t} (prova: ${prova})` })),
      ...RECEITAS_FIXAS.map(([n, t]) => ({ tipo: 'receita', nome: n, texto: t }))]);
  }
  // 2) cada compilação: erro vira regra (o que causou → como corrigir); acerto não grava nada ainda (só vira receita se passar na bancada)
  compilacao(R, fonte, r) {
    if (!r.erros.length) return;
    const itens = [];
    for (const e of r.erros.slice(0, 4)) {
      const padrao = String(e.msg).replace(/"[^"]*"/g, '"…"').replace(/\d+/g, 'N');
      const dica = /não existe|não tem PWM|D9 e D10|Timer1/.test(e.msg) ? 'conferir o pino na Montagem: PWM só em D3 D5 D6 D9 D10 D11; servo só em D9/D10; Timer1 não mistura PWM e servo'
        : /não foi criada/.test(e.msg) ? 'declarar a variável antes de usar: variavel x = 0'
          : /senao/.test(e.msg) ? '"senao:" vai logo depois do bloco "se" e no mesmo recuo'
            : /fora do limite|no máximo/.test(e.msg) ? 'respeitar os limites do AVR: variáveis de 8 bits (0–255), no máximo 6 variáveis, espera até 65 s'
              : 'ler a mensagem, corrigir a linha indicada e compilar de novo';
      itens.push({ tipo: 'regra', nome: 'erro_' + slug(padrao), texto: `Erro de programa "${padrao}" → ${dica}` });
    }
    this.gravar(`${R.id}_oficina_programacao`, `erros de compilação em ${R.id}`, itens);
  }
  // 3) fiação conferida → receita de fiação
  fiacao(R, fiacao, conf) {
    if (!conf.ok) {
      this.gravar(`${R.id}_oficina_montagem`, 'fiação com erro', conf.erros.slice(0, 3).map(e => ({ tipo: 'regra', nome: 'fiacao_' + slug(String(e).replace(/D\d+|A\d/g, 'PINO')), texto: `Erro de fiação "${e}" → escolher outro pino que sirva para o papel da peça` })));
      return;
    }
    const txt = Object.entries(fiacao).map(([k, l]) => `${k}: ${Object.entries(l).map(([p, n]) => `${p}=${n}`).join(' ')}`).join('; ');
    this.gravar(`${R.id}_oficina_montagem`, 'fiação conferida', [{ tipo: 'receita', nome: 'fiacao_' + hash(txt), texto: `Fiação sem pino repetido e com os papéis certos: ${txt}` }]);
  }
  // 4) bancada: o resultado de rodar o programa no mundo com física vira regra (por que caiu / por que não caiu) e receita (o que funcionou)
  bancada(R, b, compilado, fonte, motivo) {
    const usa = (p) => compilado?.usados && (compilado.usados.entrada?.has?.(p) || compilado.usados.saida?.has?.(p));
    const bordas = usa('D2') && usa('D3'), anda = usa('D5') || usa('D6');
    const caiu = b.mundo.eventos.some(e => e.tipo === 'saiu_da_mesa');
    const itens = [];
    if (caiu && anda && !bordas) itens.push({ tipo: 'regra', nome: 'sem_sensor_de_borda_cai', texto: `Programa que anda sem ler os sensores de borda (D2/D3) caiu da mesa aos ${b.t.toFixed(1)} s (robô ${R.id}) → ler os dois sensores a cada volta do laço e dar ré antes da borda` });
    else if (caiu) itens.push({ tipo: 'regra', nome: 'caiu_mesmo_com_sensor', texto: `Robô ${R.id} caiu mesmo lendo os sensores aos ${b.t.toFixed(1)} s → conferir o tempo de espera dentro dos laços (blocos longos ficam cegos) e a velocidade` });
    if (!caiu && anda && bordas && b.t >= 8) itens.push({ tipo: 'regra', nome: 'sensor_a_cada_volta_nao_cai', texto: `Com os sensores de borda lidos a cada volta e esperas curtas, o robô ${R.id} andou ${(b.robo.odometro / 1000).toFixed(2)} m em ${b.t.toFixed(0)} s sem cair` });
    if (!caiu && b.t >= 8 && b.placa.travada === null && fonte.length < 1500) itens.push({ tipo: 'receita', nome: 'programa_' + hash(fonte), texto: `Programa que funcionou na bancada (${R.id}, ${b.t.toFixed(0)} s, ${(b.robo.odometro / 1000).toFixed(2)} m, ${compilado.tamanho} bytes):\n${fonte}` });
    if (b.placa.travada) itens.push({ tipo: 'regra', nome: 'placa_travou', texto: `A placa travou (${String(b.placa.travada).slice(0, 80)}) → o código de máquina saiu do programa; recompilar com a Programação em português` });
    if (itens.length) this.gravar(`${R.id}_oficina_bancada`, `bancada ${motivo}: ${R.id}`, itens);
  }
}
