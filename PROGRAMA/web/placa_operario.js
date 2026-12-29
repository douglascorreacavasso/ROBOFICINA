// placa_operario.js: posiciona e traça a placa fora da tela, para a janela não travar.
import { completa, posicionar, rotear } from './placa.js';
onmessage = async ({ data: { tipo, b, op } }) => {
  const aviso = t => postMessage({ aviso: t }), volta = (i, r) => aviso(`Volta ${i}: ${r.nf ? r.nf + (r.nf > 1 ? ' ligações faltando' : ' ligação faltando') : 'todas as trilhas feitas'}`);
  try { if (tipo === 'completa') b = await completa(op, aviso); else { if (tipo === 'posiciona') { aviso('Procurando o melhor lugar de cada peça…'); posicionar(b, { semente: Date.now() % 1e6 }); } await rotear(b, { rodadas: 18, aviso: volta }); } postMessage({ b }); } catch (e) { postMessage({ erro: e.message }); }
};
