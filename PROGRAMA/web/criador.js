// criador.js — "Criar robô" com os 3 modos (regra do doug, 16/11, igual ao CIS):
//   1) RÉPLICA: os robôs reais dos vídeos, já reconstruídos;
//   2) CLONE POR IMAGEM: a pessoa joga uma foto, print ou esboço; o programa mede proporções e cores e monta um robô igual;
//   3) DO ZERO: a pessoa monta respondendo perguntas e pedindo mudanças ("quero rodas", "cabeça maior", "cor laranja"),
//      e o robô é reconstruído na hora (retorno instantâneo).
// Escrito pelo Claude em 16/11/2026 (infraestrutura). O que a pessoa aprova vira receita no grafo GEP.
import * as THREE from 'three';
import { CATALOGO, criarRobo, novoRobo, junta, add, sensorToque, rostoEm } from './robos.js';
import { CORES, mat, caixa, cilindro, esfera, torno, pos, rot, servo, motorN20, placa, bateriaLipo, altoFalante, camera, parafuso, esteira, rodaDentada } from '/nucleo/pecas.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const PADRAO = { nome: 'Meu robô', cabeca: 'caixa', largura: 70, alturaCabeca: 60, corpo: 'pequeno', corpoAltura: 30, locomocao: 'pernas',
  bracos: true, orelhas: 'nenhuma', fones: false, cor: '#e9edf2', cor2: '#3ff0ee', rosto: 'emo', tela: 0.7, base: false };

const PERGUNTAS = [
  ['cabeca', 'Como é a cabeça?', [['caixa', 'quadrada (tipo EMO)'], ['redonda', 'redonda (tipo Eilik)'], ['tv', 'tela grande (tipo BMO)'], ['ovo', 'ovo']]],
  ['locomocao', 'Como ele anda?', [['pernas', 'duas pernas'], ['rodas', 'rodas'], ['esteira', 'esteiras'], ['fixo', 'fica parado'], ['base', 'gira numa base']]],
  ['bracos', 'Tem braços?', [[true, 'sim'], [false, 'não']]],
  ['orelhas', 'Orelhas ou antena?', [['nenhuma', 'nada'], ['orelhas', 'orelhas'], ['antena', 'antena'], ['fones', 'fones de ouvido']]],
  ['rosto', 'Que rosto?', [['emo', 'olhos quadrados'], ['eilik', 'olhos de OLED'], ['loona', 'olhos grandes'], ['bmo', 'carinha desenhada'], ['looi', 'meia-lua'], ['aibi', 'pílula']]],
  ['corpo', 'Corpo?', [['nenhum', 'só cabeça'], ['pequeno', 'pequeno'], ['grande', 'grande']]],
];
const NOMES_COR = { branco: '#eef1f4', preto: '#202226', cinza: '#9aa0a8', azul: '#2f6fd8', vermelho: '#d8343e', verde: '#4fc65a', amarelo: '#f2d33a', laranja: '#f2a018', roxo: '#6a4ad8', rosa: '#ff7ab6', 'verde-agua': '#62d2bd', marrom: '#7a5236', dourado: '#c9a24a' };

// --------------------------------------------------------------- robô paramétrico (do zero e clone por imagem)
export function roboParametrico(p) {
  p = { ...PADRAO, ...p };
  const R = novoRobo('meu_' + (p.id || 'robo'), { nome: p.nome, fabricante: 'você (ROBOFICINA)', tipo: 'criado', medidas: { l: 0, p: 0, a: 0, peso: 0, fonte: p.origem || 'criado do zero' },
    locomocao: p.locomocao === 'base' ? 'fixo' : p.locomocao, estiloRosto: p.rosto, voz: p.rosto, personalidade: 'brincalhao', resumo: 'Robô criado na ROBOFICINA.' });
  const c1 = new THREE.Color(p.cor).getHex(), c2 = new THREE.Color(p.cor2).getHex();
  const L = THREE.MathUtils.clamp(+p.largura || 70, 20, 300), H = THREE.MathUtils.clamp(+p.alturaCabeca || 60, 20, 300);
  let y = 0, passo = 1;
  // locomoção
  if (p.locomocao === 'pernas') {
    for (const lado of [-1, 1]) { const q = junta(R, `quadril_${lado < 0 ? 'e' : 'd'}`, R.corpo, lado * L * 0.22, L * 0.6, 0, 'y', -35, 35); add(R, pos(caixa(L * 0.24, L * 0.5, L * 0.2, c1, 3), 0, -L * 0.25, 0), q, 3, { nome: 'Perna', imprimivel: true, explode: [lado * 20, -10, 0] });
      const t = junta(R, `tornozelo_${lado < 0 ? 'e' : 'd'}`, q, 0, -L * 0.5, 0, 'x', -30, 30); add(R, pos(caixa(L * 0.32, L * 0.12, L * 0.6, c1, 3), 0, -L * 0.06, L * 0.1), t, 3, { nome: 'Pé', imprimivel: true, explode: [lado * 25, -20, 0] });
      add(R, pos(servo('Servo da perna', CORES.servo_preto), 0, -L * 0.2, 0), q, 2, null).scale.setScalar(L / 110); }
    y = L * 0.6;
  } else if (p.locomocao === 'rodas') {
    for (const lado of [-1, 1]) { const r = new THREE.Group(); r.position.set(lado * L * 0.45, L * 0.18, 0); R.corpo.add(r); add(R, rot(cilindro(L * 0.18, L * 0.18, L * 0.12, 0x222428, 32), 0, 0, Math.PI / 2), r, 2, { nome: 'Roda com motor N20', categoria: 'motor', spec: 'N20 + roda', explode: [lado * 30, 0, 0] }); R.rodas.push(r); }
    y = L * 0.2;
  } else if (p.locomocao === 'esteira') {
    for (const lado of [-1, 1]) { const g = new THREE.Group(); g.position.set(lado * L * 0.42, L * 0.16, 0); R.corpo.add(g); const e = esteira(L * 0.14, L * 0.6, L * 0.12, c2, 26); g.add(e); R.esteiras.push(e); }
    y = L * 0.2;
  } else if (p.locomocao === 'base') {
    add(R, pos(cilindro(L * 0.6, L * 0.65, 8, c1, 48), 0, 4, 0), R.corpo, 1, { nome: 'Base redonda', imprimivel: true, explode: [0, -20, 0] }); y = 8;
  }
  const giro = junta(R, 'cintura', R.corpo, 0, y, 0, 'y', -60, 60);
  // corpo
  if (p.corpo !== 'nenhum') {
    const ch = p.corpo === 'grande' ? H * 0.9 : H * 0.45;
    const corpo = add(R, pos(caixa(L * 0.75, ch, L * 0.6, c1, Math.min(ch, L) * 0.18), 0, ch / 2, 0), giro, 1, { nome: 'Corpo', imprimivel: true, material: 'PLA', explode: [0, 0, -30] });
    sensorToque(R, 'barriga', [corpo]);
    add(R, pos(bateriaLipo(L * 0.5, 6, L * 0.35, 'Bateria LiPo', '3,7 V'), 0, ch * 0.4, -L * 0.05), giro, 2, { explode: [0, 0, -40] });
    add(R, pos(placa(L * 0.45, L * 0.35, 'Placa ESP32-S3', CORES.pcb_azul, [[0, 0, 7, 7]], 'Wi-Fi + Bluetooth'), 0, ch * 0.7, 0), giro, 2, { explode: [0, 10, 30] }).rotation.x = Math.PI / 2;
    if (p.bracos) for (const lado of [-1, 1]) { const o = junta(R, `braco_${lado < 0 ? 'e' : 'd'}`, giro, lado * L * 0.4, ch * 0.85, 0, 'z', -20, 120); R.juntas[`braco_${lado < 0 ? 'e' : 'd'}`].sinal = lado; add(R, pos(esfera(L * 0.1, c1, 0.7, 2, 0.6), lado * 3, -L * 0.16, 0), o, 3, { nome: 'Braço', imprimivel: true, explode: [lado * 25, 0, 0] }); }
    y = ch;
  } else { y = 0; }
  // cabeça
  const cab = junta(R, 'cabeca_inclina', giro, 0, y, 0, 'x', -20, 20);
  let cabM;
  if (p.cabeca === 'redonda') cabM = esfera(L / 2, c1, 1, H / L, 0.9);
  else if (p.cabeca === 'ovo') cabM = esfera(L / 2, c1, 1, (H / L) * 1.2, 0.95);
  else cabM = caixa(L, H, p.cabeca === 'tv' ? L * 0.55 : L * 0.85, c1, Math.min(L, H) * (p.cabeca === 'tv' ? 0.08 : 0.2), 4);
  cabM.position.y = H / 2; add(R, cabM, cab, 4, { nome: 'Cabeça (casca)', imprimivel: true, material: 'PLA', explode: [0, 30, 0] }); sensorToque(R, 'cabeca', [cabM]);
  const prof = p.cabeca === 'tv' ? L * 0.275 : (p.cabeca === 'caixa' ? L * 0.425 : L * 0.45 * 0.9);
  const tl = L * p.tela, ta = Math.min(H * 0.75, tl * 0.75);
  const t = rostoEm(R, p.rosto, tl, ta, cab, 0, H / 2, prof + 1, 'Tela do rosto', 'TFT/IPS', 0x0a0c10, 1.5, 448); add(R, t.grupo, cab, 5, null); t.grupo.userData.peca.explode = [0, 30, 30];
  if (p.orelhas === 'orelhas') for (const lado of [-1, 1]) { const o = junta(R, `orelha_${lado < 0 ? 'e' : 'd'}`, cab, lado * L * 0.32, H, 0, 'z', -40, 40); R.juntas[`orelha_${lado < 0 ? 'e' : 'd'}`].sinal = lado; add(R, pos(cilindro(2, L * 0.1, L * 0.35, c1, 20), 0, L * 0.17, 0), o, 6, { nome: 'Orelha', imprimivel: true, explode: [lado * 15, 25, 0] }).scale.z = 0.45; }
  if (p.orelhas === 'antena') { add(R, pos(cilindro(1.2, 1.2, H * 0.5, 0x888888, 10), 0, H + H * 0.25, 0), cab, 6, { nome: 'Antena', categoria: 'casca', explode: [0, 30, 0] }); const bola = esfera(4, mat(c2, { emissivo: c2, brilho: 1.3 })); bola.position.y = H * 1.5; cab.add(bola); R.luzes.push(bola); }
  if (p.orelhas === 'fones') { for (const lado of [-1, 1]) add(R, pos(rot(cilindro(H * 0.25, H * 0.25, 8, c2, 32), 0, 0, Math.PI / 2), lado * (L / 2 + 4), H * 0.55, 0), cab, 6, { nome: 'Concha do fone', imprimivel: true, explode: [lado * 20, 0, 0] }); }
  add(R, pos(rot(altoFalante(16, 3, 'Alto-falante', '1 W'), Math.PI / 2, 0, 0), 0, H * 0.4, -prof * 0.8), cab, 2, { explode: [0, 0, -30] });
  add(R, pos(camera('Câmera', 'OV2640/OV3660'), 0, H * 0.92, prof * 0.9), cab, 5, { explode: [0, 30, 20] }).rotation.x = Math.PI / 2;
  const altura = y + H + (p.orelhas === 'antena' ? H * 0.6 : 0);
  R.medidas = { l: Math.round(L * (p.locomocao === 'rodas' || p.locomocao === 'esteira' ? 1.1 : 1)), p: Math.round(L * 0.85), a: Math.round(altura), peso: Math.round(altura * L * 0.025), fonte: p.origem || 'criado do zero' };
  R.capacidades = [['dancar', 'Dançar', 'ROBOFICINA'], ['carinho', 'Carinho', 'ROBOFICINA'], ['piada', 'Piada', 'ROBOFICINA'], ['foto', 'Foto e descrever a cena', 'ROBOFICINA'], ['sacudir', 'Reação a sacudir', 'ROBOFICINA'], ['levantar', 'Medo de altura', 'ROBOFICINA']];
  if (R.locomocao !== 'fixo') R.capacidades.push(['andar', 'Andar sem cair da mesa', 'ROBOFICINA'], ['bola', 'Correr atrás da bolinha', 'ROBOFICINA']);
  R.passos = [['Imprimir', 'Imprima cabeça, corpo e as peças marcadas como "impressa em 3D".'], ['Eletrônica', 'ESP32-S3, bateria e alto-falante dentro do corpo; câmera no topo da cabeça.'], ['Movimento', 'Servos ou motores conforme a locomoção escolhida.'], ['Cabeça', 'Tela na frente da cabeça, orelhas/antena por último.']];
  R.parametros = p;
  return R;
}

// --------------------------------------------------------------- análise de imagem (clone por imagem)
export function analisarImagem(img) {
  const w = img?.naturalWidth || img?.width, h = img?.naturalHeight || img?.height;
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0 || h / w > 20 || w / h > 20) return null;
  const escala = Math.min(200 / w, 800 / h), W = Math.max(1, Math.round(w * escala)), H = Math.max(1, Math.round(h * escala));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, W, H); const d = ctx.getImageData(0, 0, W, H).data;
  const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  // Fundo estimado pelos cantos; preservar a proporção da referência.
  const cantos = [px(1, 1), px(W - 2, 1), px(1, H - 2), px(W - 2, H - 2)];
  const opacos = cantos.filter(c => c[3] >= 32);
  const transparente = opacos.length <= 1;
  const fundo = [0, 1, 2].map(k => opacos.reduce((s, c) => s + c[k], 0) / Math.max(1, opacos.length));
  const dif = c => c[3] < 32 ? 0 : transparente ? 255 : Math.hypot(c[0] - fundo[0], c[1] - fundo[1], c[2] - fundo[2]);
  // Componentes conexos: suprimir ruído isolado, preservando peças separadas relevantes.
  const mascara = new Uint8Array(W * H), fila = new Int32Array(W * H), rotulos = new Int32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dif(px(x,y)) >= 48) mascara[y*W+x] = 1;
  const partes = [];
  for (let i = 0; i < mascara.length; i++) {
    if (!mascara[i] || rotulos[i]) continue;
    const id = partes.length + 1; let ini = 0, fim = 1;
    fila[0] = i; rotulos[i] = id;
    let xmin=W, xmax=0, ymin=H, ymax=0;
    while (ini < fim) {
      const p=fila[ini++], x=p%W, y=Math.floor(p/W);
      xmin=Math.min(xmin,x); xmax=Math.max(xmax,x); ymin=Math.min(ymin,y); ymax=Math.max(ymax,y);
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){
        const nx=x+dx,ny=y+dy;
        if(nx<0||nx>=W||ny<0||ny>=H)continue;
        const q=ny*W+nx;
        if(mascara[q]&&!rotulos[q]){rotulos[q]=id;fila[fim++]=q;}
      }
    }
    partes.push({id,n:fim,xmin,xmax,ymin,ymax});
  }
  if (!partes.length) return null;
  const principal = partes.reduce((a,b)=>a.n>=b.n?a:b);
  if (principal.n < Math.max(6, W*H*0.001)) return null;
  const alcance = Math.max(3, Math.max(principal.xmax-principal.xmin, principal.ymax-principal.ymin)*0.2);
  const aceitos = new Set(partes.filter(p=>p.id===principal.id || (p.n>=Math.max(6,principal.n*0.025) &&
    Math.max(0,p.xmin-principal.xmax,principal.xmin-p.xmax,p.ymin-principal.ymax,principal.ymin-p.ymax)<=alcance)).map(p=>p.id));
  const objeto = (x,y)=>aceitos.has(rotulos[y*W+x]);
  let x0 = W, x1 = 0, y0 = H, y1 = 0; const larguras = new Array(H).fill(0); const cores = [];
  let escuroCima = 0, totalCima = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = px(x, y); if (!objeto(x,y)) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); larguras[y]++;
    if ((x + y) % 3 === 0) cores.push(c);
  }
  if (x1 <= x0 || y1 <= y0) return null;
  const altura = y1 - y0 + 1, largura = x1 - x0 + 1;
  for (let y = y0; y < y0 + altura * 0.55; y++) for (let x = x0; x <= x1; x++) { const c = px(x, y); if (!objeto(x,y)) continue; totalCima++; if (c[0] + c[1] + c[2] < 120) escuroCima++; }
  // k-médias simples (k=3) para as cores principais
  let cent = [cores[0], cores[Math.floor(cores.length / 2)], cores[cores.length - 1]].map(c => [...(c || [128, 128, 128])]);
  for (let it = 0; it < 8; it++) {
    const soma = cent.map(() => [0, 0, 0, 0]);
    for (const c of cores) { let m = 0, md = 1e9; cent.forEach((k, i) => { const dd = (c[0] - k[0]) ** 2 + (c[1] - k[1]) ** 2 + (c[2] - k[2]) ** 2; if (dd < md) { md = dd; m = i; } }); soma[m][0] += c[0]; soma[m][1] += c[1]; soma[m][2] += c[2]; soma[m][3]++; }
    cent = soma.map((s, i) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : [...cent[i].slice(0, 3), 0]);
  }
  cent.sort((a, b) => b[3] - a[3]);
  const ocupadas = cent.filter(c => c[3] > 0);
  const dominante = ocupadas[0] || cent[0];
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  // pescoço: a linha mais estreita entre 35% e 75% da altura
  let pesc = -1, menor = 1e9;
  for (let y = y0 + Math.floor(altura * 0.35); y < y0 + altura * 0.75; y++) if (larguras[y] > 0 && larguras[y] < menor) { menor = larguras[y]; pesc = y; }
  const maxLarg = Math.max(...larguras);
  const temPescoco = pesc > 0 && menor < maxLarg * 0.75;
  const fracCabeca = temPescoco ? (pesc - y0) / altura : 1;
  const larguraCabeca = Math.max(1,...larguras.slice(y0, Math.min(y1+1,y0+Math.max(1,Math.round(altura*fracCabeca)))));
  const proporcao = largura / altura;
  const p = {
    origem: 'clone por imagem', cor: hex(dominante), cor2: hex(ocupadas[1] || dominante),
    cabeca: proporcao > 0.95 && !temPescoco ? 'tv' : (larguras[Math.floor(y0 + altura * fracCabeca * 0.5)] / maxLarg > 0.9 ? 'caixa' : 'redonda'),
    corpo: temPescoco ? (fracCabeca < 0.5 ? 'grande' : 'pequeno') : 'nenhum',
    tela: totalCima && escuroCima / totalCima > 0.18 ? 0.72 : 0.6,
    rosto: totalCima && escuroCima / totalCima > 0.18 ? 'emo' : 'bmo',
    largura: 70, alturaCabeca: Math.round(70 * Math.max(0.5, Math.min(1.6, (altura * fracCabeca) / larguraCabeca))),
  };
  return { p, medidas: { largura, altura, proporcao: +proporcao.toFixed(2), pescoco: temPescoco, fracCabeca: +fracCabeca.toFixed(2), telaEscura: +(totalCima ? escuroCima / totalCima : 0).toFixed(2) }, caixa: [x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H] };
}

// pedidos em português ("quero rodas", "cabeça maior", "cor laranja", "sem braços")
export function aplicarPedido(p, texto) {
  const t=String(texto||'').slice(0,2000).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const mud=[];
  // Operações em cláusulas. Não aplica tamanho de um componente a outro.
  // O modelo atual ainda usa largura global para várias proporções.
  const set=(k,v,d)=>{if(p[k]!==v){p[k]=v;mud.push(d);}};
  const loc={roda:'rodas',rodas:'rodas',perna:'pernas',pernas:'pernas',esteira:'esteira',esteiras:'esteira',base:'base'};
  const acess={orelha:'orelhas',orelhas:'orelhas',antena:'antena',antenas:'antena',fone:'fones',fones:'fones'};
  const formas={quadrada:'caixa',quadrado:'caixa',caixa:'caixa',redonda:'redonda',redondo:'redonda',ovo:'ovo'};
  const partes=t.split(/[,;.!?\n]+|\s+e\s+|\s+(?=(?:sem|nao)\s+)/).filter(Boolean);
  for(let c of partes){
    c=c.trim().replace(/^(?:eu\s+)?(?:quero|coloque|adicione|ponha|deixe|faca)\s+/,'').trim();
    if(!c)continue;
    let m;
    if((m=/^(?:sem|nao(?: quero| use| coloque| tenha)?|remova|retire)\s+(?:as?\s+|os?\s+)?(rodas?|pernas?|esteiras?|base|bracos?|orelhas?|antenas?|fones?|corpo)$/.exec(c))){
      const k=m[1];
      if(Object.hasOwn(loc,k)){if(p.locomocao===loc[k])set('locomocao','fixo','sem '+k+' (fixo)');}
      else if(Object.hasOwn(acess,k)){if(p.orelhas===acess[k])set('orelhas','nenhuma','sem '+k);}
      else if(/^braco/.test(k))set('bracos',false,'sem braços');
      else if(k==='corpo')set('corpo','nenhum','só cabeça');
      continue;
    }
    if((m=/^cabeca\s+(?:nao|sem)\s+(redonda|quadrada|ovo)$/.exec(c))){
      // Negação não escolhe automaticamente uma forma alternativa.
      continue;
    }
    if(/^(?:nao|sem|remova|retire)\b/.test(c))continue;
    if((m=/^(?:com\s+)?(rodas?|pernas?|esteiras?|base)(?: giratoria)?$/.exec(c))){set('locomocao',loc[m[1]],loc[m[1]]);continue;}
    if(/^(?:parado|fixo|sem locomocao)$/.test(c)){set('locomocao','fixo','parado');continue;}
    if(/^(?:com\s+)?bracos?$/.test(c)){set('bracos',true,'com braços');continue;}
    if((m=/^(?:com\s+)?(orelhas?|antenas?|fones?)(?: de ouvido)?$/.exec(c))){set('orelhas',acess[m[1]],acess[m[1]]);continue;}
    if((m=/^cabeca\s+(quadrada|quadrado|caixa|redonda|redondo|ovo)$/.exec(c))){set('cabeca',formas[m[1]],'cabeça '+m[1]);continue;}
    if(/^(?:tela grande|televisao)$/.test(c)){set('cabeca','tv','tela grande');continue;}
    if((m=/^(?:(cabeca|tudo|ele|robo)\s+)?(maior|menor)$/.exec(c))){
      const fator=m[2]==='maior'?1.2:1/1.2;
      const dim=(v,padrao)=>Math.max(20,Math.min(300,(Number.isFinite(+v)&&+v>0?+v:padrao)*fator));
      set('largura',dim(p.largura,70),'escala de largura '+m[2]);
      set('alturaCabeca',dim(p.alturaCabeca,60),'altura da cabeça '+m[2]);
      continue;
    }
    if(/^(?:so cabeca|sem corpo)$/.test(c)){set('corpo','nenhum','só cabeça');continue;}
    if((m=/^corpo (grande|pequeno)$/.exec(c))){set('corpo',m[1],'corpo '+m[1]);continue;}
    const cores=Object.entries(NOMES_COR).sort((a,b)=>b[0].length-a[0].length);
    for(const [nome,hex] of cores){
      const palavra=nome.replace('-','[- ]?');
      if(new RegExp('^(?:(?:cor|detalhes?|segunda cor|luz)\\s+(?:de\\s+)?)?'+palavra+'$').test(c)){
        set(/^(?:detalhe|segunda|luz)/.test(c)?'cor2':'cor',hex,'cor '+nome);break;
      }
    }
  }
  return mud;
}

// Contrato do visor: rejeitar dados inválidos antes de enviar à GPU.
export function validarVisorIA(visor, decodificar = atob) {
  if (!visor || typeof visor !== 'object') throw Error('Visor ausente');
  const ler = (s, T, max) => {
    if (typeof s !== 'string' || !s.length || s.length > max) throw Error('Dados do visor ausentes ou excessivos');
    const b = decodificar(s), u = new Uint8Array(b.length);
    if (u.length % T.BYTES_PER_ELEMENT) throw Error('Alinhamento binário inválido');
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new T(u.buffer);
  };
  const posicoes = ler(visor.posicoes, Float32Array, 32000000);
  const indices = ler(visor.indices, Uint32Array, 48000000);
  if (posicoes.length < 9 || posicoes.length % 3 || indices.length < 3 || indices.length % 3) throw Error('Malha incompleta');
  // Limite de segurança do visor em mm; não certifica escala de fabricação.
  for (const v of posicoes) if (!Number.isFinite(v) || Math.abs(v)>1e6) throw Error('Coordenada inválida ou excessiva');
  for (const i of indices) if (i >= posicoes.length / 3) throw Error('Índice fora da malha');
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(a===b||a===c||b===c)throw Error('Triângulo com índices repetidos');
    const ax=posicoes[3*b]-posicoes[3*a],ay=posicoes[3*b+1]-posicoes[3*a+1],az=posicoes[3*b+2]-posicoes[3*a+2];
    const bx=posicoes[3*c]-posicoes[3*a],by=posicoes[3*c+1]-posicoes[3*a+1],bz=posicoes[3*c+2]-posicoes[3*a+2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    if(nx===0&&ny===0&&nz===0)throw Error('Triângulo de área zero');
  }
  const cores = visor.cores == null ? null : ler(visor.cores, Uint8Array, 8000000);
  if (cores && cores.length !== posicoes.length) throw Error('Cores incompatíveis com os vértices');
  return { posicoes, indices, cores };
}

export class Criador {
  constructor(ctx) { this.ctx = ctx; this.modo = 'replica'; this.p = { ...PADRAO }; this.img = null; this.analise = null; this.ep = null; }
  sair() { this._cancelarIA(); this._pedidoImagem = (this._pedidoImagem || 0) + 1; }
  reconstruir(origem = 'do zero') {
    const R = roboParametrico({ ...this.p, origem });
    this.ator = this.ctx.colocarRobo(R);
    this.ep = this.ctx.aprendiz.episodio(`criar_${this.modo}`, `params_${this.p.cabeca}_${this.p.locomocao}_${this.p.corpo}_${this.p.orelhas}`, JSON.stringify(this.p).slice(0, 500), 'uso_programa');
    return R;
  }
  render(painel) {
    this._cancelarIA();
    this.painel = painel;
    const abas = `<div class="chips" style="margin-bottom:8px">${[['replica', '1. Réplica (dos vídeos)'], ['imagem', '2. Clone por imagem'], ['zero', '3. Do zero']].map(([k, n]) => `<span class="chip ${this.modo === k ? 'on' : ''}" data-modo="${k}">${n}</span>`).join('')}</div>`;
    let corpo = '';
    if (this.modo === 'replica') corpo = `<div class="texto"><p>Réplicas dos robôs reais, montadas a partir dos vídeos, das medidas do fabricante e das peças publicadas.</p></div>
      <div class="grade">${CATALOGO.map(c => `<button class="cap" data-rep="${c.id}">${esc(c.nome)}</button>`).join('')}</div>
      <div class="dica">Original ao lado da réplica: galeria em REFERENCIAS\\GALERIA_ORIGINAL_X_REPLICA.html.</div>`;
    else if (this.modo === 'imagem') corpo = `<div class="texto"><p>Jogue uma foto, print ou esboço de papel. O programa estima o contorno, proporções, pescoço, área escura e cores para montar um modelo paramétrico aproximado. Uma foto não determina a profundidade nem o tamanho real. Depois é só pedir ajustes.</p></div>
      <input type="file" id="arqImg" accept="image/*"><div id="imgArea"></div><div id="medidasImg" class="log"></div>
      <div class="linha"><button class="btn" id="bIA" title="Motor 3D aberto e offline (E:\\MOTOR_3D_ABERTO). Põe a forma ao lado do robô montado.">Forma 3D da foto com IA local</button></div><div class="dica" id="msgIA"></div>${this._ajustes()}`;
    else corpo = `<div class="texto"><p>Responda e veja o robô mudar na hora. Também dá para escrever o que quer ("quero rodas", "cabeça maior", "cor laranja", "sem braços").</p></div>${this._ajustes()}`;
    painel.innerHTML = `<h3>Criar robô</h3>${abas}${corpo}`;
    painel.querySelectorAll('[data-modo]').forEach(c => c.onclick = () => { this.modo = c.dataset.modo; this.render(painel); if (this.modo === 'zero') this.reconstruir(); });
    painel.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { const R = criarRobo(b.dataset.rep); this.ctx.colocarRobo(R); });
    this._ligarAjustes(painel);
    const arq = painel.querySelector('#arqImg');
    if (arq) arq.onchange = () => { const f = arq.files[0]; if (!f) return; this._cancelarIA(); const pedido = this._pedidoImagem = (this._pedidoImagem || 0) + 1; const url = URL.createObjectURL(f); const im = new Image(); im.onload = () => { if (pedido !== this._pedidoImagem || !arq.isConnected) { URL.revokeObjectURL(url); return; } try { this._clonar(im, url, f.name); } catch (e) { const msg = this.painel.querySelector('#medidasImg'); if (msg) msg.textContent = 'Não consegui analisar a imagem: ' + e.message; if (this.img?.url !== url) URL.revokeObjectURL(url); } }; im.onerror = () => { URL.revokeObjectURL(url); if (pedido === this._pedidoImagem && arq.isConnected) { const msg = this.painel.querySelector('#medidasImg'); if (msg) msg.textContent = 'Arquivo de imagem inválido ou não suportado.'; } }; im.src = url; };
    if (this.img && painel.querySelector('#imgArea')) this._mostrarImg();
    const bIA = painel.querySelector('#bIA');
    if (bIA) bIA.onclick = () => this._formaIA(painel);
  }
  // Opção nova (20/11): forma 3D da foto pelo MOTOR 3D aberto (serviço local 127.0.0.1:8851). Não mexe no robô montado:
  // a malha aparece AO LADO, com cor, e com links para baixar GLB/STL. O clone por medidas continua igual.
  _cancelarIA() {
    this._controleIA?.abort();
    this._controleIA = null;
    const botao = this.painel?.querySelector('#bIA');
    if (botao) botao.disabled = false;
  }
  async _formaIA(painel) {
    const msg = painel.querySelector('#msgIA'), botao = painel.querySelector('#bIA');
    if (!msg) return;
    if (!this.img) { msg.textContent = 'Escolha a foto primeiro.'; return; }
    this._cancelarIA();
    const controle = new AbortController();
    this._controleIA = controle;
    const fonte = this.img;
    const atual = () => this._controleIA === controle && this.img === fonte && msg.isConnected && !controle.signal.aborted;
    const MOTOR = 'http://127.0.0.1:8851';
    const limite = setTimeout(() => controle.abort(), 300000);
    const json = async (url, opts = {}) => {
      const r = await fetch(url, { ...opts, signal: controle.signal });
      if (!r.ok) throw Error('HTTP ' + r.status);
      return r.json();
    };
    const esperar = () => new Promise((ok, fail) => {
      if (controle.signal.aborted) { fail(Error('Cancelado')); return; }
      const cancelar = () => { clearTimeout(t); fail(Error('Cancelado')); };
      const t = setTimeout(() => { controle.signal.removeEventListener('abort', cancelar); ok(); }, 2000);
      controle.signal.addEventListener('abort', cancelar, { once: true });
    });
    if (botao) botao.disabled = true;
    msg.textContent = 'Motor 3D local trabalhando...';
    try {
      const img = fonte.img, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw Error('Dimensões inválidas');
      const escala = Math.min(1, 2048 / Math.max(w, h));
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * escala)); cv.height = Math.max(1, Math.round(h * escala));
      const ctx = cv.getContext('2d'); if (!ctx) throw Error('Canvas indisponível');
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const { tarefa, erro } = await json(MOTOR + '/api/gerar', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagem: cv.toDataURL('image/png'), altura_mm: Math.round(this.p.alturaCabeca + (this.p.corpoAltura || 0) + 20), nome: 'roboficina_ia' }) });
      if (!atual()) return;
      if (!tarefa) throw Error(erro || 'o motor recusou o pedido');
      let t;
      for (;;) {
        await esperar(); if (!atual()) return;
        t = await json(MOTOR + '/api/tarefa?id=' + encodeURIComponent(tarefa));
        if (!atual()) return;
        if (t.estado === 'pronto' || t.estado === 'erro') break;
        msg.textContent = 'Motor 3D local: ' + (Array.isArray(t.passos) ? t.passos.slice(-1)[0] || 'na fila' : 'na fila');
      }
      if (t.estado === 'erro') throw Error(t.erro || 'falha no motor');
      const v = validarVisorIA(t.visor);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(v.posicoes, 3));
      g.setIndex(new THREE.BufferAttribute(v.indices, 1));
      if (v.cores) g.setAttribute('color', new THREE.BufferAttribute(v.cores, 3, true));
      g.computeVertexNormals();
      const nova = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: !!v.cores, color: v.cores ? 0xffffff : 0xcfd3da, roughness: 0.6 }));
      nova.position.set(160, 0, 40); nova.castShadow = true; nova.name = 'forma_ia';
      this.ctx.M.cena.add(nova);
      if (this.malhaIA) { this.ctx.M.cena.remove(this.malhaIA); this.malhaIA.geometry.dispose(); this.malhaIA.material.dispose(); }
      this.malhaIA = nova;
      msg.textContent = 'Forma pronta (ao lado do robô). ' + (t.impressao?.imprimivel ? 'Motor informa malha fechada; fabricação ainda requer validação.' : 'Precisa de ajuste para imprimir.') + ' A parte de trás foi estimada pelo modelo. Baixar: ';
      for (const [k, valor] of Object.entries(t.arquivos || {})) {
        if (typeof valor !== 'string') continue;
        let url; try { url = new URL(valor, MOTOR); } catch { continue; }
        if (url.origin !== MOTOR || url.username || url.password) continue;
        const a = document.createElement('a'); a.href = url.href; a.download = ''; a.textContent = k.toUpperCase(); msg.append(a, ' · ');
      }
      if (this.ep) this.ctx.aprendiz.nota(this.ep, 0, 'forma 3D pela IA local', 'uso_programa');
    } catch (e) {
      if (this._controleIA === controle && this.img === fonte && msg.isConnected) msg.textContent = controle.signal.aborted ? 'Tempo limite do motor 3D atingido.' : 'Motor 3D local: ' + e.message;
    } finally {
      clearTimeout(limite);
      if (this._controleIA === controle) { this._controleIA = null; if (botao?.isConnected) botao.disabled = false; }
    }
  }
  _ajustes() {
    return `<h3>Perguntas</h3>${PERGUNTAS.map(([k, perg, ops]) => `<div class="dica">${perg}</div><div class="chips">${ops.map(([v, n]) => `<span class="chip ${String(this.p[k]) === String(v) ? 'on' : ''}" data-k="${k}" data-v="${v}">${n}</span>`).join('')}</div>`).join('')}
      <div class="linha"><label>cor</label><input type="color" id="cor1" value="${this.p.cor}"><label>detalhes</label><input type="color" id="cor2" value="${this.p.cor2}"></div>
      <div class="linha"><label>tamanho</label><input type="range" id="tam" min="30" max="200" value="${Math.round(this.p.largura)}"></div>
      <div class="linha"><input type="text" id="pedido" placeholder="Peça mudanças: quero rodas, cabeça maior, cor laranja…"></div><div class="dica" id="respPedido"></div>
      <div class="linha"><input type="text" id="nomeRobo" value="${esc(this.p.nome)}"><button class="btn" id="bAprovar">👍 Ficou bom (guardar receita)</button></div>`;
  }
  _ligarAjustes(painel) {
    painel.querySelectorAll('[data-k]').forEach(c => c.onclick = () => { let v = c.dataset.v; if (v === 'true') v = true; if (v === 'false') v = false; this.p[c.dataset.k] = v; this.reconstruir(this.modo === 'imagem' ? 'clone por imagem (ajustado)' : 'do zero'); this.render(painel); });
    const c1 = painel.querySelector('#cor1'), c2 = painel.querySelector('#cor2'), tam = painel.querySelector('#tam');
    if (c1) c1.onchange = () => { this.p.cor = c1.value; this.reconstruir(); };
    if (c2) c2.onchange = () => { this.p.cor2 = c2.value; this.reconstruir(); };
    if (tam) tam.onchange = () => { const k = +tam.value / this.p.largura; this.p.largura = +tam.value; this.p.alturaCabeca *= k; this.reconstruir(); };
    const ped = painel.querySelector('#pedido');
    if (ped) ped.onkeydown = e => { if (e.key !== 'Enter') return; const m = aplicarPedido(this.p, ped.value); painel.querySelector('#respPedido').textContent = m.length ? 'Feito: ' + m.join(', ') : 'Não entendi o pedido. Tente: rodas, pernas, esteira, orelhas, antena, maior, menor, cor azul…'; if (m.length) { this.reconstruir(); this.ctx.log('pedido: ' + ped.value); } ped.value = ''; };
    const ap = painel.querySelector('#bAprovar');
    if (ap) ap.onclick = async () => {
      this.p.nome = painel.querySelector('#nomeRobo').value || 'Meu robô';
      if (this.ep) this.ctx.aprendiz.nota(this.ep, 1, 'receita de robô aprovada', 'douglas_feedback');
      try { const r = await this.ctx.api('/api/salvar', { caminho: `criados/${this.p.nome.replace(/[^A-Za-z0-9]+/g, '_')}.json`, texto: JSON.stringify(this.p, null, 1) }); this.ctx.log('receita salva: ' + r.salvo); } catch (e) { this.ctx.log('erro: ' + e.message); }
    };
  }
  _clonar(img, url, nome) {
    this._cancelarIA();
    if (this.img?.url && this.img.url !== url) URL.revokeObjectURL(this.img.url);
    this.img = { img, url, nome }; this.analise = null;
    const a = analisarImagem(img);
    if (!a) { this._mostrarImg(); const msg = this.painel.querySelector('#medidasImg'); if (msg) msg.textContent = 'Não achei um contorno utilizável do robô (fundo distinto ou transparente, imagem com proporção válida).'; return; }
    this.analise = a; Object.assign(this.p, a.p, { nome: 'Clone de ' + nome.replace(/\.[a-z]+$/i, '') });
    this.reconstruir('clone por imagem'); this.render(this.painel);
  }
  _mostrarImg() {
    const area = this.painel.querySelector('#imgArea'); if (!area) return;
    area.innerHTML = `<div style="position:relative"><img class="ref-img" src="${this.img.url}">${this.analise ? `<div style="position:absolute;border:2px dashed #f59e0b;left:${this.analise.caixa[0] * 100}%;top:${this.analise.caixa[1] * 100}%;width:${(this.analise.caixa[2] - this.analise.caixa[0]) * 100}%;height:${(this.analise.caixa[3] - this.analise.caixa[1]) * 100}%"></div>` : ''}</div>`;
    if (this.analise) this.painel.querySelector('#medidasImg').textContent = `Medi: proporção ${this.analise.medidas.proporcao} (largura/altura), ${this.analise.medidas.pescoco ? 'tem pescoço' : 'sem pescoço'}, cabeça ${Math.round(this.analise.medidas.fracCabeca * 100)}% da altura, área escura de tela ${Math.round(this.analise.medidas.telaEscura * 100)}%. Cores: ${this.p.cor} e ${this.p.cor2}.`;
  }
}
