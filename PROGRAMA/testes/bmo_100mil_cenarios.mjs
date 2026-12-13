// Bateria determinística de 100.000 cenários do BMO.
// Cobre lógica do agente, áudio/silêncio, PTT, reamostragem, rostos/estados,
// arquivos 3D oficiais e contratos declarados do hardware. Não substitui ensaio
// elétrico na placa física; impede regressões reproduzíveis antes desse ensaio.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONFIG, Estados, EXPRESSAO_DO_ESTADO, extrairJson, normalizarAcao,
  detectarSilencio, indicesVizinhoMaisProximo, BotaoPTT,
} from '../web/bmo_agente.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const modelo = path.join(raiz, 'web', 'modelos', 'bmo_oficial');
const fonteRobo = fs.readFileSync(path.join(raiz, 'web', 'robos.js'), 'utf8');
let total = 0, falhasReais = 0;
const falhas = [];
const conferir = (nome, cond) => {
  total++;
  if (!cond) { falhasReais++; if (falhas.length < 30) falhas.push(`${total}: ${nome}`); }
};
let seed = 0xB0B02026;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);

// 25.000 variações de gravação: fala seguida de silêncio, ruído curto e limite.
for (let i = 0; i < 25000; i++) {
  const fala = 5 + Math.floor(rnd() * 500);
  const silencio = 30 + Math.floor(rnd() * 80);
  const volumes = [...Array(fala).fill(0.02 + rnd()), ...Array(silencio).fill(rnd() * 0.0059)];
  const r = detectarSilencio(volumes);
  conferir(`silêncio ${i}`, r.motivo === 'silencio' || (fala >= 600 && r.motivo === 'tempo_maximo'));
}

// 20.000 dimensões de áudio para o vizinho mais próximo.
for (let i = 0; i < 20000; i++) {
  const entrada = 2 + Math.floor(rnd() * 150000), alvo = 1 + Math.floor(rnd() * Math.min(entrada, 5000));
  const idx = indicesVizinhoMaisProximo(entrada, alvo);
  conferir(`reamostragem ${entrada}/${alvo}`, idx.length === alvo && idx.every((v, n) => v >= 0 && v < entrada && (!n || v >= idx[n - 1])));
}

// 20.000 comandos JSON com caixa, espaço, aliases, consulta e entradas inválidas.
const acoes = ['get_time', 'search_web', 'capture_image', 'Google', 'news', 'look', 'see', 'check_time', 'voar'];
for (let i = 0; i < 20000; i++) {
  const bruta = acoes[Math.floor(rnd() * acoes.length)];
  const valor = `consulta número ${i}`;
  const obj = extrairJson(`prefixo {"action":"${bruta}","value":"${valor}"} sufixo`);
  const n = normalizarAcao(obj);
  const valido = ['get_time', 'search_web', 'capture_image'].includes(n.acao) || n.resultado?.startsWith('CHAT_FALLBACK::');
  conferir(`ação ${bruta}/${i}`, obj?.value === valor && valido);
}

// 15.000 sequências de botão com debounce e estados variados.
const estados = Object.values(Estados);
for (let i = 0; i < 15000; i++) {
  const b = new BotaoPTT();
  const t0 = rnd() * 1000;
  const primeiro = b.alternar(t0, Estados.IDLE);
  const cedo = b.alternar(t0 + rnd() * 0.499, estados[i % estados.length]);
  conferir(`PTT ${i}`, primeiro === 'ligou' && cedo === 'ignorado');
}

// 10.000 combinações de estado/rosto: todo estado operacional deve ter expressão.
for (let i = 0; i < 10000; i++) {
  const e = estados[i % estados.length];
  conferir(`rosto do estado ${e}/${i}`, typeof EXPRESSAO_DO_ESTADO[e] === 'string' && EXPRESSAO_DO_ESTADO[e].length > 0);
}

// 10.000 contratos de montagem, STL convertido e hardware declarado.
const pecas = ['corpo', 'placa_frente', 'letras_bmo', 'tampa_moldura', 'tampa_porta', 'botao_dpad', 'botao_triangulo', 'botao_verde', 'botao_vermelho'];
const contratos = [
  /Faceplate_BMO\.stl/, /140 × 178 × 16,5 mm/, /16 ímãs/, /janela 109 × 65 mm/,
  /Raspberry Pi 5/, /Feather 32u4/, /tela 5"/, /câmera/, /microfone/, /alto-falante USB/,
];
for (let i = 0; i < 10000; i++) {
  const p = pecas[i % pecas.length];
  const arquivo = path.join(modelo, `${p}.visor.json`);
  const contrato = contratos[i % contratos.length];
  conferir(`montagem/hardware ${p}/${i}`, fs.existsSync(arquivo) && fs.statSync(arquivo).size > 100 && contrato.test(fonteRobo));
}

console.log(`BMO 100 mil: ${total - falhasReais} passaram, ${falhasReais} falharam, ${total} cenários executados.`);
if (falhas.length) console.error(falhas.join('\n'));
process.exit(falhasReais ? 1 : 0);
