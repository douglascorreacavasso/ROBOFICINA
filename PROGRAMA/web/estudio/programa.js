// programa.js: o programa em blocos da mesa 5 (sem tela). Mesma lista de blocos alimenta a simulação, a linha do tempo e o .ino.
export const CATS = { ev: ['Eventos', '#e0a800', 'raio'], mov: ['Movimento', '#3f7fe0', 'girar'], sen: ['Sensores', '#2596b8', 'radar'], exp: ['Expressões', '#9159d6', 'rosto'], som: ['Som', '#d04f79', 'som'], flu: ['Fluxo', '#d98516', 'repetir'], vari: ['Variáveis', '#3a9d5d', 'lista'] };
// campo: [chave, tipo, padrão, min, max]; texto entre campos em `f`
export const DEF = {
  iniciar: { c: 'ev', f: ['quando iniciar'], topo: 1 },
  aoToque: { c: 'ev', f: ['quando tocar na cabeça'], topo: 1 },
  vel: { c: 'mov', f: ['definir velocidade para', ['v', 'num', 80, 10, 100], '%'] },
  servo: { c: 'mov', f: ['mover', ['j', 'junta', ''], 'para', ['g', 'num', 25, -180, 180], '°'] },
  zerar: { c: 'mov', f: ['voltar todas as juntas a 0°'] },
  andar: { c: 'mov', f: ['andar', ['mm', 'num', 60, -1000, 1000], 'mm'], anda: 1 },
  virar: { c: 'mov', f: ['virar', ['g', 'num', 45, -360, 360], '°'], anda: 1 },
  seDist: { c: 'sen', f: ['se a distância for menor que', ['cm', 'num', 15, 2, 400], 'cm'], corpo: 1, senao: 1 },
  seToque: { c: 'sen', f: ['se tocarem na cabeça'], corpo: 1, senao: 1 },
  seRosto: { c: 'sen', f: ['se houver um rosto à vista'], corpo: 1, senao: 1 },
  lerDist: { c: 'sen', f: ['guardar a distância em', ['v', 'txt', 'distancia']] },
  expr: { c: 'exp', f: ['mostrar expressão', ['e', 'expr', 'feliz']] },
  led: { c: 'exp', f: ['LEDs na cor', ['cor', 'cor', '#2ab7a3']] },
  ledPulso: { c: 'exp', f: ['LEDs pulsando em', ['cor', 'cor', '#f0a63c']] },
  dizer: { c: 'som', f: ['dizer', ['fala', 'txt', 'Oi! Eu sou um robô.']] },
  bipe: { c: 'som', f: ['tocar bipe', ['e', 'mel', 'feliz']] },
  esperar: { c: 'flu', f: ['esperar', ['seg', 'num', 0.25, 0.02, 60], 'segundos'] },
  sempre: { c: 'flu', f: ['repetir para sempre'], corpo: 1 },
  repetir: { c: 'flu', f: ['repetir', ['n', 'num', 5, 1, 1000], 'vezes'], corpo: 1 },
  parar: { c: 'flu', f: ['parar o programa'] },
  por: { c: 'vari', f: ['pôr', ['v', 'txt', 'contador'], 'em', ['n', 'num', 0, -9999, 9999]] },
  somar: { c: 'vari', f: ['somar', ['n', 'num', 1, -9999, 9999], 'em', ['v', 'txt', 'contador']] },
  seVar: { c: 'vari', f: ['se', ['v', 'txt', 'contador'], ['o', 'op', '>'], ['n', 'num', 3, -9999, 9999]], corpo: 1, senao: 1 },
};
export const novo = (t, op = {}) => { const d = DEF[t], b = { t }; for (const f of d.f) if (Array.isArray(f)) b[f[0]] = op[f[0]] ?? f[2]; if (d.corpo) b.c = op.c || []; if (d.senao) b.s = op.s || []; return b; };
const N = novo;
export function prontos(R) {
  const js = Object.keys(R.juntas), tem = (...n) => n.find(x => js.includes(x)), j1 = js[0], q = tem('quadril_e') && tem('quadril_d'), anda = ['pernas', 'rodas', 'esteira'].includes(R.locomocao), br = tem('braco_d', 'braco_e', 'ombro_d', 'ombro_e') || j1, cab = tem('pescoco_giro', 'cabeca_giro', 'cintura', 'pescoco', 'cabeca') || j1, mv = (j, g) => j ? [N('servo', { j, g })] : [];
  const p = [['Andar Sincronizado', [N('iniciar'), N('vel', { v: 80 }), N('expr', { e: 'determinado' }), N('sempre', { c: [...(q ? [N('servo', { j: 'quadril_e', g: 18 }), N('servo', { j: 'quadril_d', g: 18 })] : mv(cab, 12)), ...(anda ? [N('andar', { mm: 15 })] : []), N('esperar', { seg: 0.25 }), ...(q ? [N('servo', { j: 'quadril_e', g: -18 }), N('servo', { j: 'quadril_d', g: -18 })] : mv(cab, -12)), ...(anda ? [N('andar', { mm: 15 })] : []), N('bipe', { e: 'curioso' }), N('esperar', { seg: 0.25 })] })]],
    ['Desviar Obstáculos', [N('iniciar'), N('vel', { v: 70 }), N('sempre', { c: [N('seDist', { cm: 15, c: [N('expr', { e: 'surpreso' }), N('bipe', { e: 'surpreso' }), ...(anda ? [N('andar', { mm: -20 }), N('virar', { g: 60 })] : mv(cab, 30)), N('esperar', { seg: 0.3 })], s: [N('expr', { e: 'curioso' }), ...(anda ? [N('andar', { mm: 40 })] : mv(cab, 0)), N('esperar', { seg: 0.05 })] })] })]],
    ['Acenar', [N('iniciar'), N('expr', { e: 'feliz' }), N('dizer', { fala: 'Oi! Que bom te ver.' }), N('repetir', { n: 4, c: [...mv(br, 80), N('esperar', { seg: 0.35 }), ...mv(br, 35), N('esperar', { seg: 0.35 })] }), N('zerar')]],
    ['Procurar Rosto', [N('iniciar'), N('expr', { e: 'curioso' }), N('sempre', { c: [N('seRosto', { c: [N('expr', { e: 'muito_feliz' }), N('led', { cor: '#ff5ca8' }), N('dizer', { fala: 'Achei você!' }), N('esperar', { seg: 2 })], s: [...mv(cab, 35), N('esperar', { seg: 0.6 }), ...mv(cab, -35), N('esperar', { seg: 0.6 })] })] })]]];
  return p.map(([nome, blocos]) => ({ nome, blocos }));
}
const OPS = { '>': (a, b) => a > b, '<': (a, b) => a < b, '=': (a, b) => a === b };
// gera eventos na ordem em que o robô os executa. ctx: { sensor(nome), vel mm/s, vars }
export function* executar(blocos, ctx) {
  let pct = 1; const v = ctx.vars ||= {};
  function* lista(l) {
    for (const b of l) {
      yield { k: 'bloco', b, dur: 0 };
      switch (b.t) {
        case 'vel': pct = b.v / 100; yield { k: 'vel', v: pct, b, dur: 0 }; break;
        case 'servo': yield { k: 'servo', j: b.j, g: +b.g, b, dur: 0 }; break;
        case 'zerar': yield { k: 'zerar', b, dur: 0 }; break;
        case 'andar': if (ctx.vel) yield { k: 'andar', mm: +b.mm, b, dur: Math.abs(b.mm) / (ctx.vel * pct) }; break;
        case 'virar': if (ctx.vel) yield { k: 'virar', g: +b.g, b, dur: Math.abs(b.g) / (180 * pct) }; break;
        case 'expr': yield { k: 'expr', e: b.e, b, dur: 0 }; break;
        case 'led': case 'ledPulso': yield { k: 'led', cor: b.cor, pulso: b.t === 'ledPulso', b, dur: 0 }; break;
        case 'dizer': yield { k: 'dizer', t: String(b.fala || ''), b, dur: 0 }; break;
        case 'bipe': yield { k: 'bipe', e: b.e, b, dur: 0 }; break;
        case 'esperar': yield { k: 'esperar', b, dur: Math.max(0.02, +b.seg || 0) }; break;
        case 'parar': return true;
        case 'por': v[b.v] = +b.n; break; case 'somar': v[b.v] = (v[b.v] || 0) + +b.n; break; case 'lerDist': v[b.v] = ctx.sensor('dist'); break;
        case 'seDist': if (yield* lista(ctx.sensor('dist') < b.cm ? b.c : b.s)) return true; break;
        case 'seToque': if (yield* lista(ctx.sensor('toque') ? b.c : b.s)) return true; break;
        case 'seRosto': if (yield* lista(ctx.sensor('rosto') ? b.c : b.s)) return true; break;
        case 'seVar': if (yield* lista(OPS[b.o](v[b.v] || 0, +b.n) ? b.c : b.s)) return true; break;
        case 'repetir': for (let i = 0; i < b.n; i++) { if (yield* lista(b.c)) return true; yield { k: 'laco', b, dur: 0.01 }; } break;
        case 'sempre': for (;;) { if (yield* lista(b.c)) return true; yield { k: 'laco', b, dur: 0.02 }; }
      }
    }
    return false;
  }
  yield* lista(blocos);
}
// separa os programas por evento de início
export const trilhas = blocos => { const r = []; for (const b of blocos) { if (DEF[b.t].topo) r.push({ ev: b.t, l: [] }); else (r.at(-1) || (r.push({ ev: 'iniciar', l: [] }), r.at(-1))).l.push(b); } return r; };
export const doEvento = (blocos, ev) => trilhas(blocos).filter(t => t.ev === ev).flatMap(t => t.l);
// plano de tempo: roda sem o robô por `max` segundos e devolve eventos com início e fim por trilha
export function planejar(blocos, ctx, max = 8) {
  const ev = [], ult = {}; let t = 0, n = 0, fim = true; const fecha = (tr, q) => { if (ult[tr]) { ult[tr].t1 = Math.max(ult[tr].t0 + 0.04, q); ult[tr] = null; } };
  for (const e of executar(doEvento(blocos, 'iniciar'), { ...ctx, vars: {} })) {
    if (++n > 20000 || t >= max) { fim = false; break; } if (e.k !== 'bloco' && e.k !== 'laco' && e.k !== 'esperar') { const tr = { servo: 's', zerar: 's', andar: 's', virar: 's', vel: 's', expr: 'f', dizer: 'a', bipe: 'a', led: 'l' }[e.k], o = { ...e, tr, t0: t, t1: null }; if (e.k === 'vel') o.t1 = t; else if (tr === 'a') o.t1 = t + (e.k === 'bipe' ? 0.35 : Math.max(0.8, e.t.length / 13)); else { fecha(tr, t); ult[tr] = o; } ev.push(o); } t += e.dur;
  }
  const T = Math.min(max, Math.max(t, 0.5)); for (const k of Object.keys(ult)) fecha(k, T); return { ev, dur: T, repete: !fim };
}
export function conferir(blocos, R) {
  const r = []; let n = 0; const anda = l => l.forEach(b => { n++; if (b.t === 'servo') { const J = R.juntas[b.j]; if (!J) r.push(['er', `A junta "${b.j || '(vazia)'}" não existe neste robô`]); else { const g = 180 / Math.PI; if (b.g < J.min * g - 0.5 || b.g > J.max * g + 0.5) r.push(['at', `${J.rotulo || b.j}: ${b.g}° passa do curso (${Math.round(J.min * g)}° a ${Math.round(J.max * g)}°) e será limitado`]); } } if (DEF[b.t].anda && !['pernas', 'rodas', 'esteira'].includes(R.locomocao)) r.push(['at', 'Este robô é fixo: os blocos de andar não fazem nada']); if (b.c && !b.c.length && !b.s?.length) r.push(['at', `"${DEF[b.t].f[0]}" está vazio`]); if (b.t === 'dizer' && !String(b.fala || '').trim()) r.push(['at', 'Um bloco "dizer" está sem texto']); if (/^(por|somar|seVar|lerDist)$/.test(b.t) && !/^[a-z_][a-z0-9_]*$/i.test(b.v)) r.push(['er', `"${b.v}" não serve como nome de variável (use letras sem acento, números e _)`]); if (b.c) anda(b.c); if (b.s) anda(b.s); });
  anda(blocos); if (!blocos.length) r.push(['er', 'O programa está vazio']); else if (!DEF[blocos[0].t].topo) r.push(['at', 'Comece com um bloco de Eventos']); return { n, r: [...new Map(r.map(x => [x[1], x])).values()] };
}

// ---- Arduino (ESP32)
const cpp = s => JSON.stringify(String(s)), num = p => /GPIO(\d+)/.exec(p || '')?.[1];
export function paraINO(nome, blocos, R, C) {
  const bl = C?.blocos || [], acha = re => bl.find(b => re.test(b.peca)), pca = acha(/PCA9685/), js = [], vars = new Set(), usa = new Set(), av = []; const varre = l => l.forEach(b => { usa.add(b.t); if (b.t === 'servo' && !js.includes(b.j)) js.push(b.j); if (b.t === 'zerar') Object.keys(R.juntas).forEach(j => js.includes(j) || js.push(j)); if (/^(por|somar|seVar|lerDist)$/.test(b.t)) vars.add(b.v); if (b.c) varre(b.c); if (b.s) varre(b.s); }); varre(blocos);
  const marcha=R.locomocao==='pernas' && (usa.has('andar')||usa.has('virar'));
  if(marcha&&!R.semDirecao)for(const j of Object.keys(R.juntas)){
    if(/^(quadril_|tornozelo_|coxa_|giro_|perna_|joelho_)/.test(j)&&!js.includes(j))js.push(j);
  }
  if(R.semDirecao)js.length=0;
  const uno=/Arduino UNO/i.test(C?.mcu||'');
  const pinoDe = (re,sinal)=>{
    const b=acha(re), pin=b?.fios.find(([,s])=>sinal.test(s))?.[0];
    return uno&&/^A[0-5]$/.test(pin)?pin:num(pin);
  }, dist = usa.has('seDist') || usa.has('lerDist'), toque = usa.has('seToque') || blocos.some(b => b.t === 'aoToque'), rosto = usa.has('seRosto'), anda = usa.has('andar') || usa.has('virar'), rodas = R.locomocao === 'rodas' || R.locomocao === 'esteira', led = usa.has('led') || usa.has('ledPulso'), som = usa.has('bipe');
  if (/Raspberry|i7|A53/i.test(C?.mcu || '')) av.push(`A placa principal deste projeto é ${C.mcu.split(' (')[0]}. Este arquivo é para um ESP32 que cuida dos servos.`);
  const trig = pinoDe(/HC-SR04|ultrass/i, /TRIG/i), echo = pinoDe(/HC-SR04|ultrass/i, /ECHO/i), pt = pinoDe(/TTP223|toque/i, /./), pled = pinoDe(/WS2812|LED/i, /DIN|dado|sinal|./i), pin = (n, v, d) => { if (v == null) av.push(`${n}: o circuito não define o pino. Confira o valor ${d} antes de ligar.`); return v ?? d; };
  if(uno&&R.id==='aranha_meped'){
    js.sort((a,b)=>Object.keys(R.juntas).indexOf(a)-Object.keys(R.juntas).indexOf(b));
    av.push('mePed • canais D2 a D9 em pares de giro e elevação. Verifique a ordem física.');
  }
  const D = [], S = [], F = [], dono = { ...(pca?.canais || {}) }, canal = (j, i) => { if (!pca?.canais) return i; if (dono[j] == null) dono[j] = Math.max(-1, ...Object.values(dono)) + 1; return dono[j]; }, dois = pca && js.some((j, i) => canal(j, i) > 15); if (pca) { D.push('#include <Wire.h>', '#include <Adafruit_PWMServoDriver.h>   // biblioteca "Adafruit PWM Servo Driver"', 'Adafruit_PWMServoDriver pwm(0x40);'); if (dois) D.push('Adafruit_PWMServoDriver pwm2(0x41);'); const sda = num(pca.fios.find(([, s]) => /SDA/i.test(s))?.[0]), scl = num(pca.fios.find(([, s]) => /SCL/i.test(s))?.[0]); S.push(sda && scl ? `  Wire.begin(${sda}, ${scl});` : '  Wire.begin();', '  pwm.begin();', '  pwm.setPWMFreq(50);'); if (dois) S.push('  pwm2.begin();', '  pwm2.setPWMFreq(50);'); } else if(js.length&&uno)D.push('#include <Servo.h>'); else if (js.length) D.push('#include <ESP32Servo.h>   // biblioteca "ESP32Servo"');
  const g = 180 / Math.PI, serv = bl.filter(b => /servo/i.test(b.peca)).flatMap(b => b.fios.filter(([p])=>/^GPIO/.test(p)||uno&&/^D[0-9]+$/.test(p)).map(([p])=>uno?p.slice(1):num(p))).filter(v=>v!=null); if (js.length) { D.push('', 'struct Junta { int canal; int minimo; int maximo; int centro; };', `const int TOTAL_JUNTAS = ${js.length};`, 'Junta juntas[TOTAL_JUNTAS] = {', ...js.map((j, i) => `  { ${pca ? canal(j, i) : serv[i] ?? [4, 5, 6, 7, 15, 16, 17, 18][i % 8]}, ${Math.round((R.juntas[j]?.min ?? -1) * g)}, ${Math.round((R.juntas[j]?.max ?? 1) * g)}, ${R.juntas[j]?.mecanismo ? 0 : 90} },   // ${i}: ${R.juntas[j]?.rotulo || j}`), '};', ...js.map((j, i) => `const int ${j.toUpperCase()} = ${i};`)); if (!pca) { D.push('Servo servos[TOTAL_JUNTAS];'); S.push('  for (int i = 0; i < TOTAL_JUNTAS; i++) servos[i].attach(juntas[i].canal, 500, 2400);'); if (serv.length < js.length) av.push('Nem todos os servos têm pino no circuito: confira a tabela de juntas.'); } else av.push('Confira se a ordem dos canais do PCA9685 é a mesma da tabela de juntas.');
    F.push('// centro: ângulo do servo quando a junta está em 0 grau (90 nas articulações, 0 nos mecanismos).', 'void moverServo(int junta, int graus) {', '  graus = constrain(graus, juntas[junta].minimo, juntas[junta].maximo);', '  int angulo = constrain(juntas[junta].centro + graus, 0, 180);', pca ? dois ? '  int canal = juntas[junta].canal, pulso = map(angulo, 0, 180, 102, 492);   // 0,5 a 2,4 ms em 50 Hz\n  if (canal < 16) pwm.setPWM(canal, 0, pulso); else pwm2.setPWM(canal - 16, 0, pulso);' : '  pwm.setPWM(juntas[junta].canal, 0, map(angulo, 0, 180, 102, 492));   // 0,5 a 2,4 ms em 50 Hz' : '  servos[junta].write(angulo);', '}', 'void zerarJuntas() { for (int i = 0; i < TOTAL_JUNTAS; i++) moverServo(i, 0); }', ''); }
  D.push('', 'float velocidade = 1.0;   // 1.0 = 100 %', ...[...vars].map(v => `float ${v} = 0;`));
  if(rosto||toque&&pt==null||dist&&(trig==null||echo==null)){
    F.push('bool toquePendente=false;', 'unsigned long ultimoRosto=0, ultimaDist=0; float cmRecebido=-1;',
      'void lerPonte(){ while(Serial.available()){ int t=Serial.read();',
      '  if(t==82)ultimoRosto=millis(); if(t==84)toquePendente=true;',
      '  if(t==68){cmRecebido=Serial.parseFloat();ultimaDist=millis();}',
      '}}');
  }
  if(dist && (trig==null||echo==null)){
    av.push('Distância por Serial em cm com prefixo D. Sem leitura válida o movimento permanece suspenso.');
    F.push('float distanciaCm(){ lerPonte();return ultimaDist && millis()-ultimaDist<1000 && cmRecebido>0 ? cmRecebido:-1; }');
  }else if (dist) { D.push(`const int PINO_TRIG = ${pin('Sensor de distância (TRIG)', trig, 12)};`, `const int PINO_ECHO = ${pin('Sensor de distância (ECHO)', echo, 13)};   // com divisor de 5 V para 3,3 V`); S.push('  pinMode(PINO_TRIG, OUTPUT);', '  pinMode(PINO_ECHO, INPUT);'); F.push('float distanciaCm() {', '  digitalWrite(PINO_TRIG, LOW); delayMicroseconds(3);', '  digitalWrite(PINO_TRIG, HIGH); delayMicroseconds(10);', '  digitalWrite(PINO_TRIG, LOW);', '  unsigned long us = pulseIn(PINO_ECHO, HIGH, 25000);', '  return us == 0 ? 400.0 : us / 58.0;   // sem eco: nada por perto', '}', ''); }
  if(toque && pt==null){
    av.push('Toque por comando T da interface serial. Nenhum GPIO de toque foi presumido.');
    F.push('bool tocado(){ lerPonte(); bool v=toquePendente; toquePendente=false;return v; }');
  }else if (toque) { D.push(`const int PINO_TOQUE = ${pin('Sensor de toque', pt, 14)};`); S.push('  pinMode(PINO_TOQUE, INPUT);'); F.push('bool tocado() { return digitalRead(PINO_TOQUE) == HIGH; }', ''); }
  if (rosto) { av.push('Use a ponte de visão pela Serial. Envie R a cada detecção.'); F.push('// Entrada da ponte de visão, expira em 1 segundo.', 'bool rostoAVista() { lerPonte(); return ultimoRosto && millis()-ultimoRosto<1000; }', ''); }
  if (led) { D.push('#include <Adafruit_NeoPixel.h>   // biblioteca "Adafruit NeoPixel"', `Adafruit_NeoPixel leds(8, ${pin('LEDs', pled, 48)}, NEO_GRB + NEO_KHZ800);`); S.push('  leds.begin();'); F.push('void corDosLeds(uint32_t cor) { leds.fill(cor); leds.show(); }', ''); }
  if(som)F.push('void bipe(int nota){ Serial.print("bipe: "); Serial.println(nota); }');
  if (usa.has('expr')) { av.push('A expressão sai pela Serial: ligue mostrarExpressao() à biblioteca da sua tela.'); F.push('void mostrarExpressao(const char* nome) { Serial.print("expressao: "); Serial.println(nome); }', ''); } if (usa.has('dizer')) F.push('void dizer(const char* texto) { Serial.print("fala: "); Serial.println(texto); }', '');
  if (anda) { if (rodas) { const m = acha(/DRV8833|ponte|TB6612|L298/i), p = (m?.fios || []).map(x => num(x[0])).filter(Boolean), q = [0, 1, 2, 3].map(i => pin('Motor ' + (i + 1), p[i], [35, 36, 37, 38][i])); const vm = 160; D.push(`const int MOTORES[4] = { ${q.join(', ')} };   // esquerdo frente, esquerdo trás, direito frente, direito trás`, `const float MM_POR_SEGUNDO = ${vm};   // meça no chão e corrija`, 'const float GRAUS_POR_SEGUNDO = 180;'); S.push('  for (int i = 0; i < 4; i++) pinMode(MOTORES[i], OUTPUT);'); F.push('void motores(int esquerdo, int direito) {', '  analogWrite(MOTORES[0], max(0, esquerdo)); analogWrite(MOTORES[1], max(0, -esquerdo));', '  analogWrite(MOTORES[2], max(0, direito));  analogWrite(MOTORES[3], max(0, -direito));', '}', 'void andar(float mm) {', '  int f = (mm > 0 ? 255 : -255) * velocidade;', '  motores(f, f); delay(abs(mm) / (MM_POR_SEGUNDO * velocidade) * 1000); motores(0, 0);', '}', 'void virar(float graus) {', '  int f = (graus > 0 ? 255 : -255) * velocidade;', '  motores(-f, f); delay(abs(graus) / (GRAUS_POR_SEGUNDO * velocidade) * 1000); motores(0, 0);', '}', '');
    } else if(R.semDirecao){
      av.push('Réplica ESP32 com duas saídas para drivers DC. A placa original é desconhecida. Sem comando de direção.');
      D.push('const int CAME=4, BRACOS=5;');
      S.push('  pinMode(CAME,OUTPUT); pinMode(BRACOS,OUTPUT);','  digitalWrite(CAME,LOW); digitalWrite(BRACOS,LOW);');
      F.push('void andar(float mm){ if(mm<=0)return; digitalWrite(CAME,HIGH); delay(mm*1000/max(1.0f,45.0f*velocidade)); digitalWrite(CAME,LOW); }','void virar(float){ Serial.println("Sem motor de direcao"); }');
    } else if(marcha && js.length){
      av.push('Passo e velocidade de giro estimados. Calibre com a réplica suspensa.');
      const pe=js.includes('tornozelo_e');
      const passo=pe?[
        '    moverServo(TORNOZELO_E, lado>0?-12:0); moverServo(TORNOZELO_D,lado<0?12:0);',
        '    delay(130/v); moverServo(QUADRIL_E,18*lado*sentido); moverServo(QUADRIL_D,18*lado*sentido*(giro?-1:1));'
      ]:js.filter(j=>/^(coxa_|perna_)[0-9]+$/.test(j)).flatMap(j=>{
        const n=Number(j.split('_').pop()),pivot=js.find(k=>k==='giro_'+n||k==='perna_giro_'+n);
        const sinal=n%2?1:-1;
        const dir=R.id==='aranha_meped'?([1,4].includes(n)?-1:1):n<=js.filter(k=>/^coxa_\d+$|^perna_\d+$/.test(k)).length/2?1:-1;
        return [`    moverServo(${j.toUpperCase()},lado==${sinal}?10:0);`,...(pivot?[`    moverServo(${pivot.toUpperCase()},lado*sentido*${sinal*12}*(giro?1:${dir}));`]:[])];
      });
      F.push('void ciclo(float valor,bool giro){','  if(valor==0)return;','  float v=max(0.1f,velocidade); int sentido=valor>0?1:-1;',
      '  int n=max(2,(int)ceil(abs(valor)/(giro?9.0:12.0)));','  for(int k=0;k<n;k++){ int lado=k%2?1:-1;',...passo,'    delay(190/v);','  }','  zerarJuntas();','}','void andar(float mm){ciclo(mm,false);}','void virar(float graus){ciclo(graus,true);}');
    } else {av.push('Sem tração compatível. Deslocamento bloqueado.');F.push('void andar(float){}','void virar(float){}');}
  }
  const corpo = (l, i) => { const p = '  '.repeat(i), o = []; for (const b of l) { const J = b.j?.toUpperCase(); switch (b.t) {
    case 'vel': o.push(`${p}velocidade = ${(b.v / 100).toFixed(2)};`); break; case 'servo': if(R.semDirecao){o.push(p+'digitalWrite(BRACOS,'+(b.g>0?'HIGH':'LOW')+');');break;} o.push(`${p}moverServo(${J}, ${Math.round(b.g)});`); break; case 'zerar': if (js.length) o.push(p + 'zerarJuntas();'); break; case 'andar': o.push(`${p}andar(${+b.mm});`); break; case 'virar': o.push(`${p}virar(${+b.g});`); break;
    case 'expr': o.push(`${p}mostrarExpressao(${cpp(b.e)});`); break; case 'led': o.push(`${p}corDosLeds(0x${b.cor.slice(1).toUpperCase()});`); break; case 'ledPulso': o.push(`${p}for (int k = 0; k < 2; k++) { corDosLeds(0x${b.cor.slice(1).toUpperCase()}); delay(120); corDosLeds(0); delay(120); }`); break; case 'dizer': o.push(`${p}dizer(${cpp(b.fala)});`); break; case 'bipe': o.push(`${p}bipe(${{ feliz: 880, triste: 330, bravo: 220, surpreso: 1175 }[b.e] || 660});`); break;
    case 'esperar': o.push(`${p}delay(${Math.max(20, Math.round(b.seg * 1000))});`); break; case 'parar': o.push(p + 'while (true) delay(1000);   // fim do programa'); break; case 'por': o.push(`${p}${b.v} = ${+b.n};`); break; case 'somar': o.push(`${p}${b.v} += ${+b.n};`); break; case 'lerDist': o.push(`${p}${b.v} = distanciaCm();`); break;
    case 'repetir': o.push(`${p}for (int i${i} = 0; i${i} < ${+b.n}; i${i}++) {`, ...corpo(b.c, i + 1), p + '}'); break; case 'sempre': o.push(p + 'while (true) {', ...corpo(b.c, i + 1), p + '  delay(1);', p + '}'); break;
    default: { if(b.t==='seDist')o.push(p+'{ float leitura=distanciaCm(); if(leitura<0){delay(80);return;}'); const c = { seDist: `leitura < ${+b.cm}`, seToque: 'tocado()', seRosto: 'rostoAVista()', seVar: `${b.v} ${b.o === '=' ? '==' : b.o} ${+b.n}` }[b.t]; if (c) { o.push(`${p}if (${c}) {`, ...corpo(b.c, i + 1), p + '}');if (b.s?.length) o.push(p.length ? `${p}else {` : 'else {', ...corpo(b.s, i + 1), p + '}');if(b.t==='seDist')o.push(p+'}'); } } } } return o; };
  const tq = doEvento(blocos, 'aoToque'), ini = doEvento(blocos, 'iniciar'); if (tq.length && ini.some(b => b.t === 'sempre')) av.push('O evento de toque só é lido quando o programa principal termina: use "se tocarem na cabeça" dentro do laço.');
  av.push('Protótipo para bancada. Habilite somente após validar placa, drivers, alimentação, pinos e limites.');
  return { avisos: [...new Set(av)], ino: [`// ${nome}`, `// Robô: ${R.nome}. Gerado pela ROBOFICINA a partir dos blocos.`, ...[...new Set(av)].map(a => '// ATENÇÃO: ' + a), '', ...D, 'const bool HABILITAR_BANCADA = false;', '', ...F, 'void setup() {', '  Serial.begin(115200);', '  if(!HABILITAR_BANCADA) return;', ...S, ...(js.length ? ['  zerarJuntas();', '  delay(500);'] : []), ...corpo(ini.filter(b=>b.t!=='sempre'), 1), '}', '', 'void loop() {', '  if(!HABILITAR_BANCADA){delay(100);return;}', ...ini.filter(b=>b.t==='sempre').flatMap(b=>corpo(b.c,1)), ...(tq.length ? ['  if (tocado()) {', ...corpo(tq, 2), '    while (tocado()) delay(10);', '  }'] : []), '  delay(10);', '}', ''].join('\n') };
}

