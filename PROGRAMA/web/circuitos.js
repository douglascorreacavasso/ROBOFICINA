// circuitos.js — circuito pino a pino e lógica de estados de cada robô. Escrito pelo Claude em 17/11/2026.
// Projetos caseiros (BMO do Bren Poly, mini WALL-E do HVT Lab): peças e ligações do autor (vídeo, README e lista de peças).
// Robôs comerciais (EMO, Eilik, AIBI, Loona, LOOI, Moflin, Umi, Linkiki, KATA, Pophie): o fabricante não publica o esquema;
// aqui está o circuito PROPOSTO pela ROBOFICINA para construir igual, com ESP32-S3 (N16R8) e pinos sem conflito
// (GPIO 26–37 ficam livres por causa da PSRAM octal; 19/20 = USB).

const COR = { spi: '#e8a33d', i2c: '#3d9be8', i2s: '#9b6be8', pwm: '#e85b5b', dvp: '#4cc39a', gpio: '#c7c7c7', usb: '#5bc0e8', pot: '#e84b4b', terra: '#777', dsi: '#e8d03d', uart: '#e87fd0' };

// blocos reaproveitáveis (ESP32-S3) — cada um diz pino do MCU -> pino da peça
const B = {
  tela_spi: (nome = 'Tela ST7789 (SPI)') => ({ peca: nome, bus: 'spi', fios: [['GPIO21', 'SCL (clock)'], ['GPIO47', 'SDA (MOSI)'], ['GPIO14', 'CS'], ['GPIO48', 'DC'], ['EN', 'RST (junto com o reset do chip; libera o GPIO3 para o toque)'], ['GPIO45', 'BL (luz, PWM)']] }),
  oled_i2c: (nome = 'OLED 1,54" SSD1309 128×64 (I2C)') => ({ peca: nome, bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x3C' }),
  camera: (nome = 'Câmera OV2640 (DVP)') => ({ peca: nome, bus: 'dvp', fios: [['GPIO15', 'XCLK'], ['GPIO4', 'SIOD'], ['GPIO5', 'SIOC'], ['GPIO11', 'D0'], ['GPIO9', 'D1'], ['GPIO8', 'D2'], ['GPIO10', 'D3'], ['GPIO12', 'D4'], ['GPIO18', 'D5'], ['GPIO17', 'D6'], ['GPIO16', 'D7'], ['GPIO6', 'VSYNC'], ['GPIO7', 'HREF'], ['GPIO13', 'PCLK']] }),
  pca: (n) => ({ peca: `PCA9685 (16 canais PWM) — ${n} servos`, bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x40', saidas: Array.from({ length: n }, (_, i) => [`CH${i}`, `servo ${i + 1} (sinal)`]) }),
  mic4: () => ({ peca: 'ES7210 (4 microfones MEMS)', bus: 'i2s', fios: [['GPIO40', 'MCLK'], ['GPIO41', 'SCLK'], ['GPIO42', 'LRCK'], ['GPIO39', 'SDOUT'], ['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x40→0x41' }),
  mic1: () => ({ peca: 'Microfone MEMS INMP441 (I2S)', bus: 'i2s', fios: [['GPIO41', 'SCK'], ['GPIO42', 'WS'], ['GPIO39', 'SD']] }),
  alto: (w = '1 W') => ({ peca: `MAX98357A + alto-falante ${w} (I2S)`, bus: 'i2s', fios: [['GPIO38', 'BCLK'], ['GPIO43', 'LRC'], ['GPIO44', 'DIN']] }),
  toque: (n, onde) => ({ peca: `Toque capacitivo nativo (${onde})`, bus: 'gpio', fios: [['GPIO3', 'T3 cabeça'], ['GPIO14', 'T14 barriga'], ['GPIO12', 'T12 costas']].slice(0, n) }),
  ads: (o) => ({ peca: `ADS1115 (ADC 4 canais) — ${o}`, bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x48' }),
  imu: () => ({ peca: 'IMU MPU-6050 (acelerômetro + giroscópio)', bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x68' }),
  leds: (n) => ({ peca: `${n} LEDs WS2812-2020`, bus: 'gpio', fios: [['GPIO46', 'DIN']] }),
  ponteH: (nome = 'DRV8833 (2 motores)') => ({ peca: nome, bus: 'pwm', fios: [['GPIO0', 'AIN1'], ['GPIO46', 'AIN2'], ['GPIO38', 'BIN1'], ['GPIO39', 'BIN2']] }),
  carga: (bat, qi) => ({ peca: `${qi ? 'Receptor Qi 5 V → ' : 'USB-C 5 V → '}carregador TP4056 + proteção DW01 → ${bat}`, bus: 'pot', fios: [['3V3', 'regulador AP2112K-3.3 (saída)'], ['GND', 'terra comum']] }),
};

export const CIRCUITOS = {
  emo: { mcu: 'ESP32-S3-WROOM-1 N16R8 (proposta; o EMO usa SoC próprio com NPU de 1,2 TOPS)', blocos: [B.tela_spi('Tela IPS 2" ST7789 240×280 (curva atrás do vidro)'), B.camera('Câmera OV2640 na gota do vidro'), B.pca(4), B.mic4(), B.alto('1 W 20 mm'), B.toque(1, 'cabeça'), B.ads('2 sensores de borda IR ITR8307 + tensão da bateria'), B.leds(26), B.carga('LiPo 603450 3,7 V 1200 mAh', true)],
    logica: [['inicio', 'acordar (tela liga, olhar em volta)'], ['ocioso', 'olhar em volta, passos curtos; tédio > 40 s → explorar'], ['explorar', 'andar; sensor de borda → parar, recuar, "medo"'], ['ouvir', '4 microfones acham a direção → virar'], ['reagir', 'toque/sacudir/música → emoção → animação'], ['bateria baixa', 'procurar a luz verde da base → andar até ela → carregar'], ['dormir', 'à noite ou bateria < 5%']] },
  emo_original: null,
  eilik: { mcu: 'ESP32-S3-WROOM-1 N8 (proposta; placa do Eilik não divulgada)', blocos: [B.oled_i2c(), B.pca(4), B.toque(3, 'cabeça, barriga, costas'), B.imu(), B.alto('3 W'), B.ads('IR de presença + tensão da bateria'), B.carga('LiPo 3,7 V 450 mAh', false)],
    logica: [['ocioso', 'piscar, olhar; humor do dia sorteado'], ['toque', 'cabeça → feliz; barriga → cócegas; costas → relaxa'], ['sacudir', 'IMU > 2 g → bravo'], ['levantar', 'IMU sem apoio → medo de altura'], ['dois Eiliks', 'conversa por BLE e briga/conversa'], ['tédio', 'brinca sozinho']] },
  eilik_dq: null,
  aibi: { mcu: 'ESP32-S3-MINI-1 N8R2 (proposta)', blocos: [B.tela_spi('Tela 1,3" ST7789 240×135'), B.camera('Câmera OV2640 no ressalto (gira com a cabeça)'), B.pca(2), B.mic1(), B.alto('0,5 W'), B.toque(1, 'cabeça'), B.imu(), B.leds(12), B.carga('LiPo ~300 mAh', false)],
    logica: [['bolso', 'detecta o ímã/pocket → modo passeio, conta passos (IMU)'], ['toque duplo', 'raios/fogo'], ['sacudir', 'arco-íris'], ['de cabeça para baixo', 'reclama'], ['moedas', '100 passos = 1 moeda → comida/acessório']] },
  loona: { mcu: 'Processador quad-core A53 + BPU 5 TOPS (como a Loona) + ESP32-S3 para motores e sensores (proposta)', blocos: [B.tela_spi('LCD 2,4" 320×240'), B.camera('Câmera 720p'), B.pca(4), { peca: '2 ESC dos motores brushless das rodas (sinal de servo)', bus: 'pwm', fios: [['PCA9685 CH4', 'ESC roda esquerda'], ['PCA9685 CH5', 'ESC roda direita']] }, B.imu(), B.mic4(), B.alto('2 W'), B.ads('ToF do peito (VL53L5CX por I2C 0x29) + 2 IR laterais + bateria'), B.carga('Li-ion 2S 7,4 V 2.500 mAh', false)],
    logica: [['sentada', 'conversa, carrega na base'], ['deitar', 'servo do eixo traseiro → 4 rodas no chão'], ['correr', 'equilíbrio pela IMU; ToF desvia de obstáculos'], ['perseguir bola', 'câmera acha a bola → segue'], ['vigiar', 'câmera transmitida pelo app']] },
  looi: { mcu: 'ESP32-C3 (proposta) + o celular (rosto, câmera e IA pelo app)', blocos: [{ peca: 'DRV8833 (2 motores N20 dos rolos)', bus: 'pwm', fios: [['GPIO2', 'AIN1'], ['GPIO3', 'AIN2'], ['GPIO4', 'BIN1'], ['GPIO5', 'BIN2']] }, { peca: 'Servo SG90 da inclinação do suporte', bus: 'pwm', fios: [['GPIO10', 'sinal']] }, { peca: '8 LEDs WS2812 (faixa azul de baixo)', bus: 'gpio', fios: [['GPIO8', 'DIN']] }, { peca: 'Bobina Qi 10 W transmissora (carrega o celular)', bus: 'pot', fios: [['5V', 'TX Qi'], ['GND', 'terra']] }, B.carga('LiPo 6.000 mAh', false)],
    logica: [['celular conectado', 'app via BLE manda: mover, inclinar, cor da luz'], ['seguir', 'câmera do celular acha o rosto → rolos seguem'], ['relógio', 'parado, mostra a hora'], ['carregar', 'carga sem fio do celular sempre ligada']] },
  bmo: { mcu: 'Raspberry Pi 5 16 GB (projeto do Bren Poly)', blocos: [
    { peca: 'Tela Freenove 5" 800×480 (toque)', bus: 'dsi', fios: [['DSI1', 'cabo flat DSI'], ['5V/GND (pino 2/6)', 'alimentação'], ['I2C toque', 'pelo flat']] },
    { peca: 'Câmera Raspberry Pi v2 (IMX219)', bus: 'dsi', fios: [['CSI0', 'cabo flat CSI']] },
    { peca: 'Microfone USB', bus: 'usb', fios: [['USB2 porta 1', 'mic']] }, { peca: 'Alto-falante USB', bus: 'usb', fios: [['USB2 porta 2', 'alto-falante']] },
    { peca: 'Hub/extensão → 2 portas USB da frente', bus: 'usb', fios: [['USB3 porta 1', 'hub']] },
    { peca: 'Feather 32u4 na placa de botões (teclado USB; pinos sugeridos)', bus: 'usb', fios: [['USB3 porta 2', 'micro-USB do Feather']], saidas: [['D5', 'cima'], ['D6', 'baixo'], ['D9', 'esquerda'], ['D10', 'direita'], ['D11', 'triângulo azul'], ['D12', 'verde'], ['D13', 'vermelho (gravar voz / Enter)']] },
    { peca: 'Pimoroni NVMe Base Duo (SSD + acelerador)', bus: 'usb', fios: [['PCIe FPC', 'cabo PCIe']] },
    { peca: 'Geekworm X1203 (UPS 5 V)', bus: 'pot', i2c: true, end: '0x36', fios: [['pogo pins 5V/GND', 'alimenta o Pi'], ['GPIO2 (SDA)', 'SDA — nível da bateria (I2C 0x36)'], ['GPIO3 (SCL)', 'SCL — nível da bateria']] },
    { peca: 'Servos dos braços e pernas (versão do doug) via PCA9685', bus: 'i2c', fios: [['GPIO2 (SDA)', 'SDA'], ['GPIO3 (SCL)', 'SCL']], end: '0x40', saidas: [['CH0', 'ombro E'], ['CH1', 'ombro D'], ['CH2', 'quadril E (MG996R)'], ['CH3', 'quadril D (MG996R)']] }],
    logica: [['aquecer', 'carrega os modelos na memória (warmup)'], ['esperando', 'Open Wake Word ouve "Ei, BMO" ou botão vermelho'], ['ouvindo', 'grava e transcreve (Whisper)'], ['pensando', 'modelo decide: responder ou usar ferramenta (foto/pesquisa); frases de espera'], ['falando', 'voz Piper (BMO afinado) + rosto falando'], ['erro', 'rosto de erro + som de erro']] },
  walle: { mcu: 'Seeed XIAO ESP32-S3 Sense (câmera OV3660 e microfone já na placa) — projeto do HVT Lab', blocos: [
    { peca: 'TFT 1,54" ST7789 240×240 (PCB recortada)', bus: 'spi', fios: [['D8 (GPIO7)', 'SCL'], ['D10 (GPIO9)', 'SDA'], ['D7 (GPIO44)', 'CS'], ['D6 (GPIO43)', 'DC'], ['3V3', 'RST (preso no 3V3)'], ['3V3', 'BL']] },
    { peca: 'MAX98357A + alto-falante 20×14 mm', bus: 'i2s', fios: [['D0 (GPIO1)', 'BCLK'], ['D1 (GPIO2)', 'LRC'], ['D2 (GPIO3)', 'DIN']] },
    { peca: 'Mini L298N (2 motores N20 das esteiras)', bus: 'pwm', fios: [['D3 (GPIO4)', 'IN1'], ['D4 (GPIO5)', 'IN2'], ['D5 (GPIO6)', 'IN3'], ['D9 (GPIO8)', 'IN4']] },
    { peca: 'Módulo de carga (TP4056 + 5 V) → chave → 5V da XIAO; 1 pilha 3,7 V', bus: 'pot', fios: [['5V', 'saída 5 V pela chave'], ['GND', 'terra = estrutura de latão']] }],
    logica: [['configurar', 'modo Wi-Fi do firmware: idioma, voz, personalidade'], ['ouvir', 'microfone da XIAO → servidor de IA do firmware'], ['agir', 'comandos de fala viram movimentos (vir, girar, dançar)'], ['olhar', 'foto pela câmera → descrição'], ['dormir', '"vá dormir" → suspensão']] },
  moflin: { mcu: 'ESP32-C3 (proposta)', blocos: [{ peca: 'IMU MPU-6050', bus: 'i2c', fios: [['GPIO6', 'SDA'], ['GPIO7', 'SCL']], end: '0x68' }, { peca: '4 sensores de toque TTP223 sob o pelo (o C3 não tem toque nativo)', bus: 'gpio', fios: [['GPIO2', 'cabeça'], ['GPIO3', 'costas'], ['GPIO4', 'barriga'], ['GPIO5', 'lado']] }, { peca: 'Motor de vibração (transistor AO3400)', bus: 'pwm', fios: [['GPIO10', 'gate']] }, { peca: '2 micro-servos de "respiração" e cabeça', bus: 'pwm', fios: [['GPIO20', 'servo 1'], ['GPIO21', 'servo 2']] }, { peca: 'MAX98357A + alto-falante 0,5 W', bus: 'i2s', fios: [['GPIO0', 'BCLK'], ['GPIO1', 'LRC'], ['GPIO8', 'DIN']] }, B.carga('LiPo 1.000 mAh', true)],
    logica: [['segurado com jeito', 'fica mais calmo (personalidade +)'], ['ignorado', 'na próxima vez reage diferente'], ['carinho', 'sons baixinhos e movimento suave']] },
  ortomi_umi: { mcu: 'ESP32-S3 (proposta)', blocos: [B.tela_spi('LCD 2,4"'), B.mic1(), B.alto('1 W'), { peca: '2 servos SG90 (orelhas)', bus: 'pwm', fios: [['GPIO4', 'orelha E'], ['GPIO5', 'orelha D']] }, B.carga('LiPo 800 mAh', false)], logica: [['drama', 'qualquer coisa vira reação exagerada'], ['atenção', 'fica radiante']] },
  linkiki: { mcu: 'ESP32-S3 + 8 MB PSRAM (proposta)', blocos: [B.mic1(), B.alto('1 W'), B.leds(2), B.toque(1, 'pelo'), B.carga('LiPo 800 mAh', false)], logica: [['conversa', 'guarda o assunto na memória'], ['voltar', 'retoma de onde parou']] },
  kata: { mcu: 'ESP32-S3-WROOM-1 N16R8 (proposta; a SwitchBot não publica a placa)', blocos: [B.camera('Câmera OV2640 atrás do nariz'),
    { peca: '2 telas redondas GC9A01 1,28" (olhos azuis)', bus: 'spi', fios: [['GPIO21', 'SCL'], ['GPIO47', 'SDA'], ['GPIO14', 'CS olho E'], ['GPIO3', 'CS olho D'], ['GPIO48', 'DC'], ['EN', 'RST (os dois)'], ['GPIO45', 'BL']] },
    B.mic1(), B.alto('1 W'), B.imu(),
    { peca: 'PCA9685 → DRV8833 (2 motores N20 das rodas) e 2 servos dos braços', bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x40', saidas: [['CH0', 'AIN1'], ['CH1', 'AIN2'], ['CH2', 'BIN1'], ['CH3', 'BIN2'], ['CH4', 'servo do braço E'], ['CH5', 'servo do braço D']] },
    B.carga('LiPo 3,7 V 2.000 mAh', false)],
    logica: [['semana 1', 'curioso e tímido: olha de longe, chega devagar'], ['rotina', 'aprende os horários da casa e vai até a pessoa'], ['carinho', 'olhos fecham contentes; chega mais perto'], ['depois', 'fica mais próximo e brincalhão'], ['bateria baixa', 'volta para a base']] },
  pophie: { mcu: 'ESP32-S3 (proposta)', blocos: [{ peca: '2 telas redondas GC9A01 1,28" (olhos)', bus: 'spi', fios: [['GPIO21', 'SCL'], ['GPIO47', 'SDA'], ['GPIO14', 'CS olho E'], ['GPIO13', 'CS olho D'], ['GPIO48', 'DC'], ['EN', 'RST (os dois)'], ['GPIO45', 'BL']] }, B.mic1(), B.alto('1 W'), { peca: '2 servos SG90 (giro e inclinação do corpo)', bus: 'pwm', fios: [['GPIO4', 'giro'], ['GPIO5', 'inclinação']] }, B.toque(1, 'cabeça'), B.carga('LiPo 1.000 mAh', false)], logica: [['toque', 'responde'], ['conversa', 'espera sua vez de falar'], ['tempo', 'personalidade vai se formando']] },
};
CIRCUITOS.emo_original = CIRCUITOS.emo; CIRCUITOS.eilik_dq = CIRCUITOS.eilik;

// robôs-aranha (27/12): o azul de fábrica não tem processador publicado; os demais são propostas, menos o mePed (pinos do projeto aberto github.com/tdorssers/mePed)
const pca2 = (n, end) => ({ peca: `PCA9685 nº 2 (16 canais) — ${n} servos`, bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end, saidas: Array.from({ length: n }, (_, i) => [`CH${i}`, `servo ${i + 17} (sinal)`]) });
const forca = (bat, v) => ({ peca: `${bat} → chave → conversor de ${v} dos servos e 3,3 V do ESP32`, bus: 'pot', fios: [['5V', 'saída do conversor'], ['GND', 'terra comum']] });
Object.assign(CIRCUITOS, {
  aranha_azul: { mcu: 'Placa de som e luz com chip sob resina (provável; o brinquedo não divulga)', blocos: [{ peca: '3 pilhas AA na cabeça → chave liga/desliga', bus: 'pot', fios: [['VCC', '4,5 V'], ['GND', 'terra']] }, { peca: 'Motor das pernas com redução (came)', bus: 'pwm', fios: [['M1 (transistor)', 'motor +']] }, { peca: 'Motor dos braços com redução', bus: 'pwm', fios: [['M2 (transistor)', 'motor +']] }, { peca: 'LEDs azuis: olhos, painel, orelhas, bicos e pés', bus: 'gpio', fios: [['LED1', 'olhos e boca'], ['LED2', 'corpo e pés']] }, { peca: 'Alto-falante 8 Ω 0,5 W', bus: 'gpio', fios: [['SPK+', '+'], ['SPK-', '−']] }],
    logica: [['ligar', 'chave: som, luzes e motores juntos'], ['andar', 'o came ergue 3 pernas de cada vez'], ['dançar', 'braços vão e voltam com a música']] },
  aranha_azul_plus: { mcu: 'ESP32-S3-WROOM-1 N16R8 (proposta)', blocos: [B.pca(15), B.tela_spi('Tela IPS 2" ST7789 (rosto)'), B.imu(), B.alto('1 W'), B.mic1(), B.toque(1, 'cabeça'), B.leds(12), forca('2 × 18350 (7,4 V)', '5 V e 6 A')],
    logica: [['andar', 'tripé: 3 pernas apoiam enquanto 3 avançam'], ['equilíbrio', 'IMU corrige a altura do corpo'], ['conversar', 'microfone e alto-falante com o rosto animado'], ['bateria baixa', 'abaixa o corpo e avisa']] },
  aranha_metal: { mcu: 'ESP32-S3-WROOM-1 N16R8 (proposta)', blocos: [B.pca(16), B.imu(), B.alto('1 W'), B.toque(1, 'cabeça'), { peca: 'LEDs: farol de 1 W e 7 verdes (transistores AO3400)', bus: 'pwm', fios: [['GPIO15', 'farol'], ['GPIO16', 'antena esquerda'], ['GPIO17', 'antena direita']] }, { peca: 'Servo da cabeça', bus: 'pwm', fios: [['GPIO18', 'sinal']] }, B.leds(24), forca('2 × 18500 (7,4 V)', '5 V e 8 A')],
    logica: [['andar', '4 pernas apoiam enquanto 4 avançam'], ['olhar', 'a cabeça gira para o som'], ['alerta', 'antenas piscam e o farol acende'], ['dormir', 'luzes baixam devagar']] },
  aranha_hexapode: { mcu: 'ESP32-WROOM-32U com antena externa (proposta que combina com a antena da foto)', blocos: [{ ...B.pca(16), fios: [['GPIO21', 'SDA'], ['GPIO22', 'SCL']] }, { ...pca2(2, '0x41'), fios: [['GPIO21', 'SDA'], ['GPIO22', 'SCL']] }, { peca: 'Medidor da bateria (divisor 100 k / 47 k)', bus: 'gpio', fios: [['GPIO34', 'meio do divisor']] }, forca('2 × 18650 (7,4 V)', '6 V e 10 A')],
    logica: [['andar', 'tripé: pernas 1, 3 e 5 contra 2, 4 e 6'], ['controle', 'página Wi-Fi própria no celular'], ['bateria baixa', 'senta e corta os servos']] },
  aranha_meped: { mcu: 'Arduino UNO (ATmega328P) — pinos do projeto aberto tdorssers/mePed', blocos: [{ peca: '8 servos SG90', bus: 'pwm', fios: Array.from({ length: 8 }, (_, i) => [`D${i + 2}`, `servo ${i + 1} (sinal)`]) }, { peca: 'Sensor HC-SR04', bus: 'gpio', fios: [['A3', 'TRIG'], ['A2', 'ECHO']] }, { peca: '2 sensores de luz GL5528', bus: 'gpio', fios: [['A0', 'esquerdo'], ['A1', 'direito']] }, { peca: 'Receptor infravermelho 1838', bus: 'gpio', fios: [['D12', 'sinal']] }, { peca: 'Bússola QMC5883L', bus: 'i2c', end: '0x0D', fios: [['A4', 'SDA'], ['A5', 'SCL']] }, { peca: '4 pilhas AA recarregáveis (4,8 V)', bus: 'pot', fios: [['5V', 'servos e placa'], ['GND', 'terra comum']] }],
    logica: [['andar', 'marcha de 4 pernas com 2 servos por perna'], ['obstáculo a 30 cm', 'vira para o lado mais claro'], ['obstáculo a 15 cm', 'volta para trás e vira'], ['controle', 'controle remoto infravermelho ou serial']] },
});

// conferência: nenhum pino do MCU usado por duas peças (só o barramento I2C e as linhas SPI comuns podem ser divididos)
// Auditoria estática de sinais declarados; não é homologação elétrica.
// circuito proposto para um robô montado no gerador. canais diz em que saída do PCA9685 fica cada junta.
export function circuitoGerado({ juntas = [], dc = false, tela = false, toque = false, imu = false, dist = false, bateria = 'LiPo', amperes = 3 }) {
  const n = juntas.length, bl = []; if (n) bl.push({ ...B.pca(Math.min(16, n)), canais: Object.fromEntries(juntas.map((j, i) => [j, i])), saidas: juntas.slice(0, 16).map((j, i) => [`CH${i}`, j]) }); if (n > 16) bl.push({ ...pca2(n - 16, '0x41'), saidas: juntas.slice(16).map((j, i) => [`CH${i}`, j]) });
  if (tela) bl.push(B.tela_spi('Tela do rosto (SPI, ST7789)')); if (dc) bl.push({ peca: 'DRV8833 (motor das pernas ou das rodas)', bus: 'pwm', fios: [['GPIO15', 'AIN1'], ['GPIO16', 'AIN2'], ['GPIO17', 'BIN1'], ['GPIO18', 'BIN2']] }); if (imu) bl.push(B.imu()); if (dist) bl.push({ peca: 'Distância VL53L0X (I2C)', bus: 'i2c', fios: [['GPIO1', 'SDA'], ['GPIO2', 'SCL']], end: '0x29' }); if (toque) bl.push(B.toque(1, 'cabeça'));
  bl.push(forca(bateria, `5 V e ${amperes} A`)); return { mcu: 'ESP32-S3 (proposta do gerador)', blocos: bl, logica: [] };
}

export function auditarCircuito(id) {
  const C=Object.hasOwn(CIRCUITOS,id)?CIRCUITOS[id]:null;
  if(!C)return {estado:'ausente',erros:[],avisos:[]};
  const erros=[],avisos=[],uso=new Map(),enderecos=new Map();
  const s3=/ESP32-S3/.test(C.mcu),c3=/ESP32-C3/.test(C.mcu);
  const sinal=(b,a)=>{
    const n=a.trim().toUpperCase();
    const m=/^(SDA|SCL)(?:\s|$|[(:—-])/.exec(n);
    if(m&&(b.bus==='i2c'||b.end||b.i2c===true))return 'i2c:'+m[1];
    if(b.bus==='spi'){
      if(/^(SCL|SCK|CLK|SCLK)(?:\s|$|\()/.test(n))return 'spi:SCK';
      if(/^(SDA|MOSI|DIN)(?:\s|$|\()/.test(n))return 'spi:MOSI';
      if(/^(MISO|SDO)(?:\s|$|\()/.test(n))return 'spi:MISO';
    }
    return null;
  };
  for(const b of C.blocos){
    const par={};
    for(const [p,a] of b.fios){
      const m=/(?:^|\()GPIO(\d+)(?=$|[\s)])/i.exec(p);
      if(!m)continue;
      const k=Number(m[1]),papel=sinal(b,a),anterior=uso.get(k)||[];
      if(s3&&(k>48||(k>=22&&k<=25)))erros.push('GPIO'+k+' não existe no S3');
      if(c3&&k>21)erros.push('GPIO'+k+' não existe no C3');
      if(s3&&!/XIAO/.test(C.mcu)&&((k>=26&&k<=37)||k===19||k===20))erros.push('GPIO'+k+' reservado (memória/USB)');
      for(const x of anterior)if(!papel||x.papel!==papel)erros.push('GPIO'+k+': '+x.peca+' × '+b.peca+' (sinais incompatíveis)');
      anterior.push({peca:b.peca,papel});uso.set(k,anterior);
      if(papel?.startsWith('i2c:')){
        if(Object.hasOwn(par,papel)&&par[papel]!==k)erros.push(b.peca+': sinal '+papel+' ligado a múltiplos pinos');
        par[papel]=k;
      }
    }
    if(b.end!=null){
      const m=/^0x([0-9a-f]{1,2})(?:\s*→\s*0x([0-9a-f]{1,2}))?$/i.exec(String(b.end).trim());
      if(!m){avisos.push(b.peca+': endereço I2C não interpretado');continue;}
      const endereco=parseInt(m[2]||m[1],16);
      if(endereco<8||endereco>119)erros.push(b.peca+': endereço I2C reservado ou inválido');
      if(m[2])avisos.push(b.peca+': confirmar configuração física do endereço alternativo '+b.end);
      if(!Object.hasOwn(par,'i2c:SDA')||!Object.hasOwn(par,'i2c:SCL')){
        avisos.push(b.peca+': barramento I2C incompleto para conferência');continue;
      }
      const chave=[par['i2c:SDA'],par['i2c:SCL'],endereco].join('/');
      if(enderecos.has(chave))erros.push('Endereço I2C 0x'+endereco.toString(16)+' duplicado: '+enderecos.get(chave)+' × '+b.peca);
      else enderecos.set(chave,b.peca);
    }
  }
  avisos.push('Conferência estática parcial: validar placa, alimentação, corrente, níveis lógicos e firmware antes de ligar.');
  return {estado:erros.length?'conflito':'sem_conflito_detectado',erros:[...new Set(erros)],avisos:[...new Set(avisos)]};
}
// API legada; ausência é explícita em auditarCircuito.
export function conferirPinos(id){return auditarCircuito(id).erros;}

// desenha o esquema: MCU à esquerda, peças à direita, um fio colorido por ligação
export function svgCircuito(id) {
  const C = Object.hasOwn(CIRCUITOS, id) ? CIRCUITOS[id] : undefined; if (!C) return '<p class="dica">Sem circuito para este robô.</p>';
  const linhas = []; let y = 20;
  // fio reto: cada ligação tem a sua altura, então os nomes dos pinos nunca se encostam
  const blocos = C.blocos.map(b => { const n = b.fios.length + (b.saidas || []).length; const h = 30 + 18 * n; const r = { ...b, y, h }; y += h + 12; return r; });
  const H = Math.max(y, 140), mcuH = H - 22;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  linhas.push(`<rect x="8" y="14" width="150" height="${mcuH}" rx="10" fill="#22262e" stroke="#8a93a6"/><text x="83" y="36" fill="#e8ecf4" font-size="14" text-anchor="middle" font-weight="600">Placa</text>`);
  (C.mcu.match(/.{1,20}(\s|$)/g) || []).slice(0, 6).forEach((t, i) => linhas.push(`<text x="83" y="${56 + i * 15}" fill="#aab3c5" font-size="11" text-anchor="middle">${esc(t.trim())}</text>`));
  for (const b of blocos) {
    const cor = COR[b.bus] || '#999';
    linhas.push(`<rect x="290" y="${b.y}" width="400" height="${b.h}" rx="8" fill="#1f2229" stroke="${cor}"/><text x="300" y="${b.y + 19}" fill="#e8ecf4" font-size="12.5" font-weight="600">${esc(b.peca.slice(0, 66))}${b.end ? ' · I2C ' + esc(b.end) : ''}</text>`);
    b.fios.forEach(([pino, alvo], i) => {
      const yy = b.y + 38 + i * 18;
      linhas.push(`<line x1="158" y1="${yy}" x2="290" y2="${yy}" stroke="${cor}" stroke-width="1.6"/><circle cx="158" cy="${yy}" r="2.6" fill="${cor}"/><circle cx="290" cy="${yy}" r="2.6" fill="${cor}"/>`);
      linhas.push(`<text x="164" y="${yy - 4}" fill="${cor}" font-size="11">${esc(pino)}</text><text x="300" y="${yy + 4}" fill="#c9d1df" font-size="11.5">${esc(alvo)}</text>`);
    });
    (b.saidas || []).forEach(([p, a], i) => linhas.push(`<text x="312" y="${b.y + 42 + (b.fios.length + i) * 18}" fill="#9fb0c8" font-size="11">↳ ${esc(p)} → ${esc(a)}</text>`));
  }
  return `<svg viewBox="0 0 700 ${H + 6}" width="100%" style="background:#171a20;border-radius:10px">${linhas.join('')}</svg>`;
}
export function textoCircuito(id) {
  const C = Object.hasOwn(CIRCUITOS, id) ? CIRCUITOS[id] : undefined; if (!C) return '';
  let t = `MCU: ${C.mcu}\n\n`;
  for (const b of C.blocos) { t += `• ${b.peca}${b.end ? ' (endereço ' + b.end + ')' : ''} [${b.bus}]\n`; for (const [p, a] of b.fios) t += `    ${p}  →  ${a}\n`; for (const [p, a] of b.saidas || []) t += `    ${p}  →  ${a}\n`; }
  t += id === 'bmo' ? '\nAlimentação: X1203 dá 5 V/5 A ao Pi 5 pelos pinos de mola; os servos dos braços e pernas usam um regulador 5 V/3 A separado (UBEC) ligado na bateria, com terra comum ao Pi e capacitor de 1000 µF no PCA9685.\n'
    : id === 'bmo_brux' ? '\nAlimentação: bateria 5,4 Ah com carregador USB-C PD de 65 W ligado na entrada DC da placa do notebook.\n'
    : '\nAlimentação: bateria → proteção (DW01) → regulador 3,3 V para a lógica; servos e motores na tensão da bateria (ou 5 V por conversor boost) com capacitor de 470–1000 µF perto deles; terra comum a todas as peças.\n';
  t += '\nLógica (estados):\n' + C.logica.map(([e, d]) => `  ${e}: ${d}`).join('\n');
  return t;
}

// Topologia proposta, com os dois lados de cada interface separados.
for(const [id,origem,receptor] of [
  ['emo','Home Station • USB-C e transmissor','Bobina no pé esquerdo'],
  ['emo_original','Skate fixo • USB-C e transmissor','Bobina no pé esquerdo'],
  ['loona','Base USB-C • par de pinos de mola','Dois contatos no peito'],
  ['aibi','Base USB-C • driver do prato e contatos','Contatos inferiores do AIBI'],
  ['moflin','Ninho de carga','Contatos inferiores'],
  ['kata','Ninho KATA','Acoplador da cauda'],
  ['pophie','Base de carga','Entrada do corpo']
]){
 const c=CIRCUITOS[id]=structuredClone(CIRCUITOS[id]);
 for(const b of c.blocos){
   if(b.bus==='pot'&&/TP4056/.test(b.peca)){
     const pack=b.peca.split(' → ').at(-1);
     b.peca=receptor+' → controle e proteção '+(id==='loona'?'para pack 2S':'do pack')+' → '+pack;
   }
 }
 c.blocos.push({peca:origem,bus:'pot',fios:[['BASE+','alimentação da estação'],['BASE−','retorno da estação']]},
 {peca:receptor+' → gerenciamento de carga',bus:'pot',fios:[['BAT+','bateria protegida'],['BAT−','retorno']]});
 c.logica.push(['recarga','Confirmar o acoplamento antes de sinalizar carga. Interromper ao desconectar.']);
}
