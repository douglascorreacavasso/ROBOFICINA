// Bancada E-Lab: esconde cada defeito possível em 4 circuitos de exemplo e confere se o detetive acha, contando as medidas.
// Uso: deixe o programa aberto (ou rode `python main.py --sem-janela`) e execute `node testes/elab_detetive.mjs`.
import * as C from '../web/estudio/elab/circuito.js';
const PORTA = process.env.ROBOFICINA_PORTA || 47871;
const motor = async (nome, entrada) => (await fetch(`http://127.0.0.1:${PORTA}/api/motor`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, entrada }) })).json();
let fail = 0, casos = 0, medidas = 0; const falha = (...t) => { fail++; console.log('FALHA', ...t); };
for (const [t, e] of [['220', 220], ['4k7', 4700], ['4,7k', 4700], ['marrom preto vermelho dourado', 1000], ['smd 103', 10000], ['2.2M', 2.2e6], ['0R5', 0.5], ['abc', null]]) if (Math.abs((C.lerValor(t, 'resistor') ?? -1) - (e ?? -1)) > 1e-9 * Math.abs(e || 1)) falha('valor', t, C.lerValor(t, 'resistor'));
for (const nome of ['led', 'luminaria', 'regulador', 'motor']) {
  const M = C.paraMotor(C.exemplo(nome)); if (M.erros.length) falha(nome, M.erros);
  for (const c of M.pecas) for (const defeito of C.possiveis(c)) {
    const real = await motor('kirchhoff', { pecas: C.comDefeito(M.pecas, c.nome, defeito) }); if (!real.tensoes_v) { falha(nome, c.nome, defeito, real.erro); continue; }
    const feitas = []; let r;
    for (let i = 0; i < 12; i++) {
      r = await motor('testpilot', { pecas: M.pecas, medidas: feitas }); if (r.erro || r.terminou) break;
      const p = r.proximo; feitas.push(p.o_que === 'tensão' ? { ponto: p.ponto, volts: +(real.tensoes_v[p.ponto] * (1 + 0.004 * (i % 3 - 1))).toFixed(3) } : { peca: p.peca, boa: p.peca !== c.nome });
    }
    casos++; medidas += feitas.length; if (!r.laudo?.trocar?.some(x => x.peca === c.nome)) falha(nome, c.nome, defeito, JSON.stringify(r.laudo || r.erro));
  }
}
console.log(JSON.stringify({ ok: casos - fail, fail, media_de_medidas: +(medidas / casos).toFixed(1) })); process.exit(fail ? 1 : 0);
