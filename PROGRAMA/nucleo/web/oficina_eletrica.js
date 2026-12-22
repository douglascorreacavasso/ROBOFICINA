// oficina_eletrica.js — a "mesa de hardware" da ROBOFICINA: catálogo de componentes REAIS e a conta de "isso funcionaria na vida real?".
// Claude, 07/12/2026, a pedido do doug ("lista de componentes atualizada... ele diz se realmente funcionaria na vida real... eu aperto para frente no controle
// remoto e ele vai na velocidade que foi colocada no circuito"). Infraestrutura minha, não é aprendizado do Nerael. Roda no Node e no navegador.
// Os números são valores TÍPICOS de folha de dados (cada fabricante varia); a conta é de engenharia de bancada (tensão, corrente, queda, calor), não um SPICE.
// Unidades: V, A, ohm, mAh, rpm, mm, g. Tudo que entra em `analisar` é escolhido pelo usuário na tela; nada é adivinhado.

export const CATALOGO = {
  placa: {
    uno: { nome: 'Arduino Uno R3', logica: 5, vinMin: 7, vinMax: 12, vinAbs: 20, reg5vA: 0.8, usbA: 0.5, pinoRecA: 0.020, pinoMaxA: 0.040, totalPinosA: 0.200, consumoA: 0.045, dim: [68.6, 53.4, 16] },
    nano: { nome: 'Arduino Nano', logica: 5, vinMin: 7, vinMax: 12, vinAbs: 20, reg5vA: 0.5, usbA: 0.5, pinoRecA: 0.020, pinoMaxA: 0.040, totalPinosA: 0.200, consumoA: 0.020, dim: [43.2, 18.5, 12] },
    pro_mini: { nome: 'Arduino Pro Mini 5 V', logica: 5, vinMin: 6.5, vinMax: 12, vinAbs: 16, reg5vA: 0.15, usbA: 0, pinoRecA: 0.020, pinoMaxA: 0.040, totalPinosA: 0.200, consumoA: 0.015, dim: [33, 18, 7] },
  },
  driver: {   // ponte H: queda = quedaFixa + rOhm × corrente
    l298n: { nome: 'L298N (módulo vermelho)', vmMin: 5, vmMax: 35, aCanal: 2.0, aPico: 3.0, quedaFixa: 1.4, rOhm: 0.4, protecao: true, tem5v: true, nota: 'bipolar: perde 1,4 a 2,5 V e esquenta' },
    drv8833: { nome: 'DRV8833', vmMin: 2.7, vmMax: 10.8, aCanal: 1.2, aPico: 2.0, quedaFixa: 0, rOhm: 0.36, protecao: true, tem5v: false, nota: 'MOSFET: perde pouco; limite de 10,8 V' },
    tb6612: { nome: 'TB6612FNG', vmMin: 2.5, vmMax: 13.5, aCanal: 1.2, aPico: 3.2, quedaFixa: 0, rOhm: 0.5, protecao: true, tem5v: false, nota: 'MOSFET; precisa do pino STBY em nível alto' },
    l9110s: { nome: 'L9110S', vmMin: 2.5, vmMax: 12, aCanal: 0.8, aPico: 1.5, quedaFixa: 0.4, rOhm: 0.8, protecao: false, tem5v: false, nota: 'barato, sem proteção térmica' },
  },
  motor: {   // rpm e corrente na tensão nominal; torque travado em g·cm
    n20_6v_100: { nome: 'N20 6 V 100 rpm (redução 150:1)', vNom: 6, rpmVazio: 100, iVazio: 0.04, iTravado: 0.67, torqueTravado: 2000, massa: 10 },
    n20_6v_300: { nome: 'N20 6 V 300 rpm (redução 50:1)', vNom: 6, rpmVazio: 300, iVazio: 0.05, iTravado: 0.67, torqueTravado: 700, massa: 10 },
    n20_12v_60: { nome: 'N20 12 V 60 rpm (redução 298:1)', vNom: 12, rpmVazio: 60, iVazio: 0.03, iTravado: 0.40, torqueTravado: 4000, massa: 10 },
    tt_amarelo: { nome: 'Motor TT amarelo 3–6 V (redução 48:1)', vNom: 6, rpmVazio: 200, iVazio: 0.16, iTravado: 1.5, torqueTravado: 800, massa: 30 },
    n20_3v_30: { nome: 'N20 3 V 30 rpm', vNom: 3, rpmVazio: 30, iVazio: 0.03, iTravado: 0.30, torqueTravado: 1500, massa: 10 },
  },
  roda: {
    r34: { nome: 'Roda de borracha 34 mm (N20)', diametro: 34, atritoRolar: 0.03 },
    r43: { nome: 'Roda 43 mm', diametro: 43, atritoRolar: 0.03 },
    r65: { nome: 'Roda 65 mm (TT)', diametro: 65, atritoRolar: 0.035 },
    esteira30: { nome: 'Esteira com roda motriz de 30 mm', diametro: 30, atritoRolar: 0.12 },
  },
  bateria: {   // rInt = resistência interna do conjunto; aMax = corrente que aguenta sem afundar demais
    lipo_1s_1000: { nome: 'LiPo 1 célula 3,7 V 1.000 mAh', vNom: 3.7, vCheia: 4.2, vVazia: 3.3, mAh: 1000, rInt: 0.08, aMax: 2.0 },
    lipo_2s_1000: { nome: 'LiPo 2 células 7,4 V 1.000 mAh', vNom: 7.4, vCheia: 8.4, vVazia: 6.6, mAh: 1000, rInt: 0.12, aMax: 5.0 },
    liion_2s_18650: { nome: '2 × 18650 em série 7,4 V 2.600 mAh', vNom: 7.4, vCheia: 8.4, vVazia: 6.0, mAh: 2600, rInt: 0.14, aMax: 5.0 },
    lipo_3s_1500: { nome: 'LiPo 3 células 11,1 V 1.500 mAh', vNom: 11.1, vCheia: 12.6, vVazia: 9.9, mAh: 1500, rInt: 0.10, aMax: 10 },
    aa4_alcalina: { nome: '4 pilhas AA alcalinas (6 V)', vNom: 6.0, vCheia: 6.4, vVazia: 4.4, mAh: 2000, rInt: 0.8, aMax: 1.0 },
    aa4_nimh: { nome: '4 pilhas AA recarregáveis NiMH (4,8 V)', vNom: 4.8, vCheia: 5.6, vVazia: 4.0, mAh: 2000, rInt: 0.16, aMax: 4.0 },
    aa6_nimh: { nome: '6 pilhas AA recarregáveis NiMH (7,2 V)', vNom: 7.2, vCheia: 8.4, vVazia: 6.0, mAh: 2000, rInt: 0.24, aMax: 4.0 },
    b9v_alcalina: { nome: 'Bateria 9 V alcalina (quadrada)', vNom: 9.0, vCheia: 9.5, vVazia: 6.0, mAh: 500, rInt: 1.7, aMax: 0.3 },
  },
  servo: {
    nenhum: { nome: 'sem servo', iParado: 0, iMovendo: 0, iTravado: 0, vMin: 0, vMax: 99 },
    sg90: { nome: 'Micro servo SG90', iParado: 0.01, iMovendo: 0.22, iTravado: 0.65, vMin: 4.8, vMax: 6.0 },
    mg90s: { nome: 'Micro servo MG90S (metal)', iParado: 0.01, iMovendo: 0.30, iTravado: 0.90, vMin: 4.8, vMax: 6.6 },
    mg996r: { nome: 'Servo MG996R (grande)', iParado: 0.01, iMovendo: 0.90, iTravado: 2.5, vMin: 4.8, vMax: 7.2 },
  },
  led: {
    vermelho: { nome: 'LED vermelho 5 mm', vf: 2.0, iMax: 0.020 }, amarelo: { nome: 'LED amarelo 5 mm', vf: 2.1, iMax: 0.020 }, verde: { nome: 'LED verde 5 mm', vf: 2.2, iMax: 0.020 },
    azul: { nome: 'LED azul 5 mm', vf: 3.2, iMax: 0.020 }, branco: { nome: 'LED branco 5 mm', vf: 3.2, iMax: 0.020 },
  },
  resistor: [0, 100, 150, 220, 330, 470, 1000, 2200, 4700, 10000],
  buzzer: {
    nenhum: { nome: 'sem buzzer', i: 0 }, ativo_5v: { nome: 'Buzzer ativo 5 V', i: 0.030 }, passivo: { nome: 'Buzzer passivo (piezo) com resistor de 100 Ω', i: 0.012 },
  },
  sensor: {
    tcrt5000: { nome: 'Sensor de borda TCRT5000 (infravermelho)', i: 0.025 }, sharp_gp2y: { nome: 'Sensor de distância Sharp GP2Y0A21', i: 0.030 }, hc_sr04: { nome: 'Ultrassom HC-SR04', i: 0.015 },
    chave: { nome: 'Chave de fim de curso (para-choque)', i: 0.0005 },
  },
  controle: {
    nenhum: { nome: 'sem controle remoto', i: 0, logica: 5 },
    ir_vs1838: { nome: 'Controle infravermelho + receptor VS1838B', i: 0.0015, logica: 5, alcance: 8 },
    rc_24g: { nome: 'Controle 2,4 GHz de 4 canais + receptor', i: 0.030, logica: 5, alcance: 100 },
    bt_hc05: { nome: 'Bluetooth HC-05 (controle pelo celular)', i: 0.040, logica: 3.3, alcance: 10 },
  },
};

export const PROJETO_PADRAO = () => ({
  placa: 'uno', driver: 'l298n', motor: 'n20_6v_100', roda: 'r34', bateria: 'lipo_2s_1000', alimentacaoPlaca: 'vin',   // 'vin' | 'usb' | '5v_driver'
  servo: 'sg90', fonteServo: '5v_placa',                                                                                // '5v_placa' | 'bateria' | 'regulador_5v'
  led: 'vermelho', resistorLed: 220, buzzer: 'ativo_5v', sensores: ['tcrt5000', 'tcrt5000', 'sharp_gp2y', 'chave'],
  controle: 'rc_24g', divisorBluetooth: false, terraComum: true, duty: 1.0,
});

// juntas de solda: cada fio soldado. tempo = segundos com o ferro encostado. <1 s fria; 1 a 3,5 s boa; >3,5 s excesso (ponte com a ilha vizinha ou ilha descolada)
export const SOLDA = { friaAte: 1.0, boaAte: 3.5 };
export function estadoDaSolda(tempo) {
  if (!(tempo > 0)) return 'faltando';
  if (tempo < SOLDA.friaAte) return 'fria';
  if (tempo <= SOLDA.boaAte) return 'boa';
  return 'excesso';
}

const arred = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// Ponto de trabalho dos 2 motores: resolve a tensão que chega no motor (bateria − queda interna − queda do driver) junto com a corrente (que depende da carga).
// massa em g; devolve velocidade em mm/s com o robô andando reto num piso plano.
export function pontoDoMotor({ motor, driver, bateria, roda, massa = 250, duty = 1, vBat = null, outrosA = 0 }) {
  const raio = roda.diametro / 2 / 10;                                   // cm
  const forca = roda.atritoRolar * massa;                                // gf para rolar (g × coeficiente)
  const torque = forca * raio / 2;                                       // g·cm por motor (2 motores)
  const v0 = vBat ?? bateria.vNom;
  let vm = v0 * duty, i = motor.iVazio, anda = true, tStall = 0;
  for (let k = 0; k < 30; k++) {                                         // ponto fixo: converge em poucas voltas
    const escala = Math.max(0.05, vm / motor.vNom);
    tStall = motor.torqueTravado * escala;
    const frac = Math.min(1, torque / Math.max(1e-6, tStall));
    anda = frac < 1;
    i = motor.iVazio + (motor.iTravado * escala - motor.iVazio) * frac;
    const iTotal = 2 * i * duty + outrosA;
    const vBarramento = v0 - iTotal * bateria.rInt;
    const novo = Math.max(0, (vBarramento - driver.quedaFixa - driver.rOhm * i)) * duty;
    if (Math.abs(novo - vm) < 1e-4) { vm = novo; break; }
    vm = (vm + novo) / 2;
  }
  const escala = vm / motor.vNom;
  const frac = Math.min(1, torque / Math.max(1e-6, motor.torqueTravado * Math.max(0.05, escala)));
  const rpmVazio = motor.rpmVazio * escala;
  const rpm = anda ? rpmVazio * (1 - frac) : 0;
  const circ = Math.PI * roda.diametro;                                   // mm por volta
  return { vMotor: arred(vm), iMotor: arred(i, 3), rpmVazio: arred(rpmVazio, 1), rpm: arred(rpm, 1), velVazio: arred(rpmVazio / 60 * circ, 1), vel: arred(rpm / 60 * circ, 1),
    torqueNecessario: arred(torque, 1), torqueTravado: arred(tStall, 1), anda, iTravadoAqui: arred(motor.iTravado * Math.max(0.05, escala), 3) };
}

// A pergunta do doug: "funcionaria na vida real?". Devolve erros (não funciona ou queima), avisos (funciona mal ou por pouco tempo) e as medidas calculadas.
export function analisar(projeto, { massa = 250, soldas = null } = {}) {
  const p = { ...PROJETO_PADRAO(), ...projeto }, C = CATALOGO, erros = [], avisos = [], ok = [];
  const pl = C.placa[p.placa], dr = C.driver[p.driver], mo = C.motor[p.motor], ro = C.roda[p.roda], ba = C.bateria[p.bateria];
  const sv = C.servo[p.servo] || C.servo.nenhum, ld = C.led[p.led], bz = C.buzzer[p.buzzer] || C.buzzer.nenhum, ct = C.controle[p.controle] || C.controle.nenhum;
  for (const [n, v] of [['placa', pl], ['ponte H', dr], ['motor', mo], ['roda', ro], ['bateria', ba]]) if (!v) erros.push(`${n} desconhecida no catálogo`);
  if (erros.length) return { ok: false, erros, avisos, certos: ok, medidas: {} };

  // ---- consumo do lado de 5 V (placa, sensores, LED, buzzer, receptor, servo se estiver no 5 V da placa)
  const iSens = (p.sensores || []).reduce((s, k) => s + (C.sensor[k]?.i || 0), 0);
  let iLed = 0;
  if (ld) {
    const r = +p.resistorLed || 0;
    if (r <= 0) { iLed = (pl.logica - ld.vf) / 25; erros.push(`LED ${p.led} sem resistor: passariam ~${Math.round(iLed * 1000)} mA (o pino aguenta 40 mA no máximo e o LED 20 mA). Queima o LED ou o pino. Use 220 Ω.`); }
    else {
      iLed = Math.max(0, (pl.logica - ld.vf) / r);
      if (iLed > pl.pinoMaxA) erros.push(`LED com ${r} Ω puxa ${Math.round(iLed * 1000)} mA: acima dos 40 mA que o pino aguenta.`);
      else if (iLed > Math.min(ld.iMax, pl.pinoRecA) + 1e-9) avisos.push(`LED com ${r} Ω puxa ${Math.round(iLed * 1000)} mA: acima dos 20 mA recomendados. Use 220 Ω ou mais.`);
      else if (iLed < 0.001) avisos.push(`LED com ${r} Ω recebe só ${arred(iLed * 1000, 2)} mA: quase não acende.`);
      else ok.push(`LED: ${arred(iLed * 1000, 1)} mA com ${r} Ω (dentro dos 20 mA).`);
    }
  }
  if (bz.i > pl.pinoRecA) avisos.push(`${bz.nome} puxa ${Math.round(bz.i * 1000)} mA direto do pino: acima dos 20 mA recomendados. Funciona, mas o certo é um transistor (BC547) entre o pino e o buzzer.`);
  const iPinos = Math.min(iLed, pl.pinoMaxA) + bz.i;
  if (iPinos > pl.totalPinosA) erros.push(`Soma das correntes dos pinos ${Math.round(iPinos * 1000)} mA passa dos ${pl.totalPinosA * 1000} mA do chip.`);
  if (ct.logica < pl.logica && p.controle === 'bt_hc05' && !p.divisorBluetooth) avisos.push('Bluetooth HC-05: o pino RX dele é de 3,3 V e o Arduino manda 5 V. Sem o divisor de 2 resistores (1 kΩ e 2 kΩ) ele pode queimar com o tempo.');
  const servoNo5v = p.servo !== 'nenhum' && p.fonteServo === '5v_placa';
  const i5vBase = pl.consumoA + iSens + iPinos + ct.i;
  const i5vMedio = i5vBase + (servoNo5v ? sv.iMovendo : 0), i5vPico = i5vBase + (servoNo5v ? sv.iTravado : 0);

  // ---- motores: ponto de trabalho com a bateria no nominal e quase vazia
  const outros = p.alimentacaoPlaca === 'usb' ? 0 : i5vMedio;
  const pt = pontoDoMotor({ motor: mo, driver: dr, bateria: ba, roda: ro, massa, duty: Math.max(0, Math.min(1, p.duty ?? 1)), outrosA: outros });
  const ptVazia = pontoDoMotor({ motor: mo, driver: dr, bateria: ba, roda: ro, massa, duty: 1, vBat: ba.vVazia, outrosA: outros });
  if (ba.vCheia > dr.vmMax) erros.push(`${ba.nome} cheia tem ${ba.vCheia} V e a ${dr.nome} só aguenta ${dr.vmMax} V na alimentação dos motores: queima a ponte H.`);
  if (ba.vVazia < dr.vmMin) avisos.push(`${ba.nome} quase vazia cai a ${ba.vVazia} V, abaixo do mínimo da ${dr.nome} (${dr.vmMin} V): os motores param antes de a bateria acabar.`);
  const vCheioMotor = ba.vCheia - dr.quedaFixa;
  if (vCheioMotor > mo.vNom * 2) erros.push(`O motor é de ${mo.vNom} V e receberia até ${arred(vCheioMotor, 1)} V: mais que o dobro. Queima as escovas em pouco tempo.`);
  else if (vCheioMotor > mo.vNom * 1.3) avisos.push(`O motor é de ${mo.vNom} V e receberia até ${arred(vCheioMotor, 1)} V: anda mais rápido que o nominal, esquenta e dura menos. Limite o PWM a ${Math.round(mo.vNom / vCheioMotor * 100)}%.`);
  if (pt.vMotor < mo.vNom * 0.5) avisos.push(`Chegam só ${pt.vMotor} V no motor de ${mo.vNom} V (bateria ${ba.vNom} V menos ${arred(ba.vNom - pt.vMotor, 1)} V de queda na bateria e na ponte H): fica fraco e lento.`);
  if (!pt.anda) erros.push(`Os motores não têm força para mover ${massa} g com esta roda: precisam de ${pt.torqueNecessario} g·cm cada e travam com ${pt.torqueTravado} g·cm. O robô não sai do lugar.`);
  else if (pt.torqueNecessario > pt.torqueTravado * 0.5) avisos.push(`Os motores trabalham acima de metade da força máxima (${pt.torqueNecessario} de ${pt.torqueTravado} g·cm): anda, mas esquenta e não sobe rampa.`);
  const iTrav = pt.iTravadoAqui;
  if (iTrav > dr.aPico) erros.push(`Se a roda travar, cada motor puxa ${iTrav} A e a ${dr.nome} aguenta ${dr.aPico} A de pico${dr.protecao ? ' (ela desliga para se proteger: o robô dá trancos)' : ' e não tem proteção: queima'}.`);
  else if (iTrav > dr.aCanal) avisos.push(`Com a roda travada cada motor puxa ${iTrav} A, acima dos ${dr.aCanal} A contínuos da ${dr.nome}: ${dr.protecao ? 'ela esquenta e desliga sozinha' : 'ela não tem proteção e pode queimar'}.`);
  const perdaDriver = arred(2 * (dr.quedaFixa * pt.iMotor + dr.rOhm * pt.iMotor ** 2), 2);
  if (perdaDriver > 2) avisos.push(`A ${dr.nome} dissipa ${perdaDriver} W andando: precisa do dissipador.`);

  // ---- alimentação da placa
  const vBarraAndando = ba.vNom - (2 * pt.iMotor + outros) * ba.rInt, vBarraTravado = ba.vVazia - (2 * iTrav + outros) * ba.rInt;
  let limite5v = pl.reg5vA;
  if (p.alimentacaoPlaca === 'vin') {
    if (ba.vCheia > pl.vinAbs) erros.push(`${ba.vCheia} V no VIN passa do máximo absoluto da placa (${pl.vinAbs} V).`);
    else if (ba.vCheia > pl.vinMax) avisos.push(`${ba.vCheia} V no VIN é acima do recomendado (${pl.vinMax} V): o regulador da placa esquenta.`);
    if (ba.vNom < pl.vinMin - 0.6) erros.push(`${ba.nome} tem ${ba.vNom} V e o VIN da placa precisa de ${pl.vinMin} V ou mais (o regulador perde uns 2 V). A placa nem liga direito. Use um elevador de tensão para 5 V ou outra bateria.`);
    else if (ba.vNom < pl.vinMin || vBarraAndando < pl.vinMin - 0.5) avisos.push(`Com os motores ligados a bateria cai para ${arred(vBarraAndando, 1)} V; o VIN quer ${pl.vinMin} V: o 5 V fica baixo e a placa pode reiniciar.`);
    if (vBarraTravado < pl.vinMin - 1.2) avisos.push(`Com a bateria quase vazia e a roda travada a tensão cai a ${arred(Math.max(0, vBarraTravado), 1)} V: a placa reinicia (o robô "pisca" e recomeça o programa).`);
    const calor = (ba.vNom - 5) * i5vMedio;                                   // regulador linear: o resto vira calor
    limite5v = Math.min(pl.reg5vA, 1.0 / Math.max(0.1, ba.vNom - 5));         // ~1 W sem dissipador
    if (calor > 1.0) avisos.push(`O regulador da placa teria de jogar fora ${arred(calor, 2)} W de calor (${ba.vNom} V → 5 V com ${Math.round(i5vMedio * 1000)} mA): ele desliga por temperatura.`);
  } else if (p.alimentacaoPlaca === 'usb') { limite5v = pl.usbA; if (pl.usbA <= 0) erros.push(`${pl.nome} não tem USB: não dá para alimentar por USB.`); avisos.push('Placa alimentada por USB: o robô fica preso ao cabo (só serve para testar na mesa).'); }
  else if (p.alimentacaoPlaca === '5v_driver') {
    if (!dr.tem5v) erros.push(`A ${dr.nome} não tem saída de 5 V para alimentar a placa (só a L298N tem).`);
    else { limite5v = 0.5; if (ba.vNom < 7) erros.push(`O regulador de 5 V da L298N precisa de 7 V ou mais na bateria; com ${ba.vNom} V a placa não liga.`); if (ba.vCheia > 12) avisos.push('Acima de 12 V tire o jumper do regulador de 5 V da L298N (ele queima).'); }
  }
  if (i5vPico > limite5v) (servoNo5v ? erros : avisos).push(`O lado de 5 V precisa de até ${Math.round(i5vPico * 1000)} mA${servoNo5v ? ' quando o servo força' : ''} e a fonte dá ${Math.round(limite5v * 1000)} mA: ${servoNo5v ? 'a placa reinicia quando o servo se mexe. Alimente o servo por um regulador de 5 V separado (BEC) ligado na bateria.' : 'a tensão de 5 V afunda.'}`);
  else if (i5vMedio > limite5v * 0.8) avisos.push(`O lado de 5 V usa ${Math.round(i5vMedio * 1000)} mA de ${Math.round(limite5v * 1000)} mA: no limite.`);
  else ok.push(`5 V: ${Math.round(i5vMedio * 1000)} mA em uso (pico ${Math.round(i5vPico * 1000)} mA) de ${Math.round(limite5v * 1000)} mA disponíveis.`);
  if (p.servo !== 'nenhum' && p.fonteServo === 'bateria') {
    if (ba.vCheia > sv.vMax) erros.push(`Servo ligado direto na bateria: ${ba.vCheia} V é mais que os ${sv.vMax} V que o ${sv.nome} aguenta. Queima.`);
    else if (ba.vVazia < sv.vMin) avisos.push(`Servo direto na bateria: com ela quase vazia (${ba.vVazia} V) fica abaixo dos ${sv.vMin} V do servo.`);
  }

  // ---- bateria: aguenta a corrente? quanto dura?
  const iAndando = 2 * pt.iMotor + i5vMedio + (p.servo !== 'nenhum' && !servoNo5v ? sv.iMovendo * 0.3 : 0);
  const iPico = 2 * iTrav + i5vPico + (p.servo !== 'nenhum' && !servoNo5v ? sv.iTravado : 0);
  if (iAndando > ba.aMax) erros.push(`${ba.nome} não aguenta: o robô andando puxa ${arred(iAndando, 2)} A e ela fornece bem até ${ba.aMax} A. A tensão desaba e nada funciona.`);
  else if (iPico > ba.aMax) avisos.push(`No pico (rodas travadas) o robô puxa ${arred(iPico, 2)} A e a ${ba.nome} fornece bem até ${ba.aMax} A: a tensão afunda nesses momentos.`);
  const autonomia = Math.round(ba.mAh * 0.8 / (iAndando * 1000) * 60);
  if (autonomia < 15) avisos.push(`Autonomia curta: cerca de ${autonomia} minutos andando sem parar.`);
  if (!p.terraComum) erros.push('Os terras (GND) da bateria, da ponte H e da placa não estão ligados juntos: os sinais não têm referência e os motores não obedecem (ou giram sozinhos).');
  else ok.push('Terra comum entre bateria, ponte H e placa.');
  if (pt.anda) ok.push(`Motor: ${pt.vMotor} V no motor, ${pt.rpm} rpm com carga → ${pt.vel} mm/s (${arred(pt.vel * 0.0036, 2)} km/h).`);

  // ---- soldas (se a mesa de solda foi usada): { nome: tempo em s } ou { nome: {tempo, vizinhaDeOutraTrilha} }
  const juntas = {};
  if (soldas) for (const [nome, v] of Object.entries(soldas)) {
    const tempo = typeof v === 'number' ? v : v?.tempo, est = estadoDaSolda(tempo); juntas[nome] = est;
    if (est === 'faltando') erros.push(`Solda faltando em "${nome}": circuito aberto, essa peça não liga.`);
    else if (est === 'fria') avisos.push(`Solda fria em "${nome}" (ferro por menos de 1 s): fica fosca e quebradiça; funciona na mesa e falha quando o robô vibra.`);
    else if (est === 'excesso') ((typeof v === 'object' && v?.vizinhaDeOutraTrilha === false) ? avisos : erros).push(`Solda demais em "${nome}" (ferro por mais de 3,5 s): ${typeof v === 'object' && v?.vizinhaDeOutraTrilha === false ? 'a ilha pode descolar da placa.' : 'o estanho escorre e faz ponte com a ilha vizinha: curto-circuito.'}`);
  }
  const medidas = { ...pt, velBateriaVazia: ptVazia.vel, i5vMedio: arred(i5vMedio, 3), i5vPico: arred(i5vPico, 3), limite5v: arred(limite5v, 3), iAndando: arred(iAndando, 2), iPico: arred(iPico, 2),
    autonomiaMin: autonomia, perdaDriverW: perdaDriver, iLedmA: arred(iLed * 1000, 1), vBarramentoAndando: arred(vBarraAndando, 2), juntas };
  return { ok: erros.length === 0, erros, avisos, certos: ok, medidas };
}

// velocidade máxima (mm/s) que o circuito dá: é o que a Bancada usa no lugar do número fixo antigo
export function velocidadeDoCircuito(projeto, massa = 250) {
  const a = analisar({ ...projeto, duty: 1 }, { massa });
  return a.medidas.anda ? a.medidas.vel : 0;
}

export function listaDeCompras(projeto) {
  const p = { ...PROJETO_PADRAO(), ...projeto }, C = CATALOGO, l = [];
  const add = (q, n) => { if (n) l.push({ qtd: q, nome: n }); };
  add(1, C.placa[p.placa]?.nome); add(1, C.driver[p.driver]?.nome); add(2, C.motor[p.motor]?.nome); add(2, C.roda[p.roda]?.nome); add(1, C.bateria[p.bateria]?.nome);
  if (p.servo !== 'nenhum') add(1, C.servo[p.servo]?.nome);
  if (p.led) { add(1, C.led[p.led]?.nome); if (p.resistorLed > 0) add(1, `Resistor de ${p.resistorLed} Ω`); }
  if (p.buzzer !== 'nenhum') add(1, C.buzzer[p.buzzer]?.nome);
  const cont = {}; for (const s of p.sensores || []) cont[s] = (cont[s] || 0) + 1;
  for (const [k, q] of Object.entries(cont)) add(q, C.sensor[k]?.nome);
  if (p.controle !== 'nenhum') add(1, C.controle[p.controle]?.nome);
  if (p.fonteServo === 'regulador_5v' && p.servo !== 'nenhum') add(1, 'Regulador 5 V 3 A (BEC / UBEC)');
  return l;
}
