// oficina_exemplos.js — programas de exemplo da "Programação" (fiação padrão da Montagem). Claude, 18/11/2026.
// Pinos da fiação padrão: motor esquerdo D7/D8 (PWM D5), motor direito D4/D12 (PWM D6), borda esq. D2, borda dir. D3,
// distância A0, para-choque D11, LED D13, buzzer D10, servo D9.
const MOTORES = `entrada D2
entrada D3
saida D7
saida D8
saida D4
saida D12
pwm D5 = 255
pwm D6 = 255
`;
const FRENTE = `    ligar D7
    desligar D8
    ligar D4
    desligar D12
`;
const RE = `        desligar D7
        ligar D8
        desligar D4
        ligar D12
`;
const GIRA = `        ligar D7
        desligar D8
        desligar D4
        ligar D12
`;
const FUGA = (ms1, ms2) => `${RE}        esperar ${ms1} ms
${GIRA}        esperar ${ms2} ms
`;

export const EXEMPLOS = [
  { id: 'piscar', nome: 'Piscar o LED (olá, mundo)', dica: 'O "olá, mundo" do Arduino: o LED liga e desliga a cada meio segundo.',
    fonte: `# O LED do robô pisca a cada meio segundo
saida D13
repetir sempre:
    ligar D13
    esperar 500 ms
    desligar D13
    esperar 500 ms
` },
  { id: 'borda', nome: 'Andar sem cair da mesa', dica: 'Anda para a frente; se um sensor de borda enxergar o vazio, dá ré e vira.',
    fonte: `# Anda para a frente e foge da borda da mesa
${MOTORES}saida D13
repetir sempre:
${FRENTE}    se D2 = alto:
        ligar D13
${FUGA(350, 450)}        desligar D13
    se D3 = alto:
        ligar D13
${FUGA(350, 450)}        desligar D13
` },
  { id: 'desvio', nome: 'Desviar de obstáculos', dica: 'Usa o sensor de distância (A0) além dos de borda. Ponha uma caixa ou parede na mesa e veja desviar.',
    fonte: `# Anda, desvia do que estiver na frente e foge da borda
${MOTORES}repetir sempre:
${FRENTE}    se A0 > 90:
${FUGA(200, 400)}    se D2 = alto:
${FUGA(300, 400)}    se D3 = alto:
${FUGA(300, 400)}` },
  { id: 'servo', nome: 'Servo varrendo (cabeça / braço)', dica: 'Move o servo do D9 de 0 a 180 graus, de 10 em 10, a cada 60 ms.',
    fonte: `# O servo do D9 varre de 0 a 180 graus
variavel g = 0
repetir sempre:
    repetir 18 vezes:
        g = g + 10
        servo D9 = g
        esperar 60 ms
    g = 0
` },
  { id: 'buzzer', nome: 'Buzzer ao bater (para-choque)', dica: 'Quando o para-choque da frente é apertado, o buzzer apita e o LED acende.',
    fonte: `# Apita quando bate
entrada D11
saida D10
saida D13
repetir sempre:
    se D11 = alto:
        ligar D13
        repetir 120 vezes:
            inverter D10
            esperar 1 ms
    senao:
        desligar D13
` },
  { id: 'contador', nome: 'Contar bordas encontradas (Serial)', dica: 'Cada vez que acha a borda, conta e escreve o número no monitor Serial.',
    fonte: `# Conta quantas vezes achou a borda e escreve no Serial
${MOTORES}variavel n = 0
repetir sempre:
${FRENTE}    se D2 = alto:
        n = n + 1
        serial n
${FUGA(350, 450)}    se D3 = alto:
        n = n + 1
        serial n
${FUGA(350, 450)}` },
  { id: 'duas_velocidades', nome: 'Aceleração suave (PWM)', dica: 'Sobe a velocidade aos poucos (PWM dos motores) olhando os sensores a cada volta. Quando acha a borda, volta a ir devagar.',
    fonte: `# Sobe a velocidade aos poucos; ao achar a borda recomeça devagar
${MOTORES}variavel v = 60
repetir sempre:
    pwm D5 = v
    pwm D6 = v
${FRENTE}    se v < 250:
        v = v + 3
    esperar 25 ms
    se D2 = alto:
        v = 60
${FUGA(300, 400)}    se D3 = alto:
        v = 60
${FUGA(300, 400)}` },
  { id: 'bmo_ptt', nome: 'BMO: botão de gravar (PTT) com trava de 0,5 s', dica: 'Do agent.py do Bren Poly: o botão alterna "gravando" (LED D13) e toques em menos de meio segundo são ignorados. No BMO real o Feather 32u4 manda a tecla Enter.',
    fonte: `# BMO (Bren Poly): botão de falar liga/desliga a gravação; trava de 0,5 s como no agent.py
entrada D12
saida D13
variavel g = 0
repetir sempre:
    se D12 = alto:
        se g = 0:
            g = 1
            ligar D13
        senao:
            g = 0
            desligar D13
        esperar 500 ms
` },
  { id: 'controle_remoto', nome: 'Controle remoto (frente, ré e curvas; a força vira velocidade)', dica: 'O receptor entrega 0 a 5 V em A1 (frente), A2 (ré), A3 (esquerda) e A4 (direita). O programa lê, escolhe o sentido na ponte H e usa a força do comando como PWM; na borda da mesa ele se recusa a ir para a frente. Na Bancada, use as setas do teclado ou os botões do controle.',
    fonte: `# Controle remoto: o robô só anda quando você manda
# A1 = frente, A2 = ré, A3 = esquerda, A4 = direita (0 a 255 conforme a força)
# Proteção: se um sensor de borda (D2, D3) vê o vazio, ele NÃO anda para a frente (só ré e curvas)
entrada D2
entrada D3
saida D7
saida D8
saida D4
saida D12
saida D13
variavel f = 0
variavel t = 0
variavel e = 0
variavel d = 0
variavel b = 0
repetir sempre:
    b = 0
    se D2 = alto:
        b = 1
    se D3 = alto:
        b = 1
    f = A1
    se b == 1:
        f = 0
    t = A2
    e = A3
    d = A4
    desligar D13
    se f > 40:
        pwm D5 = f
        pwm D6 = f
        ligar D7
        desligar D8
        ligar D4
        desligar D12
        ligar D13
    senao:
        se t > 40:
            pwm D5 = t
            pwm D6 = t
            desligar D7
            ligar D8
            desligar D4
            ligar D12
        senao:
            se e > 40:
                pwm D5 = e
                pwm D6 = e
                desligar D7
                ligar D8
                ligar D4
                desligar D12
            senao:
                se d > 40:
                    pwm D5 = d
                    pwm D6 = d
                    ligar D7
                    desligar D8
                    desligar D4
                    ligar D12
                senao:
                    desligar D7
                    desligar D8
                    desligar D4
                    desligar D12
    esperar 20 ms
` },
];
