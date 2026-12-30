// documento.js: Documento do robô em Word. Junta fotos, camadas, circuitos, GIF, peças, fios e programa num arquivo só.
// Só libera depois que a etapa de Circuitos foi concluída: sem ela o documento sairia sem as ligações.
import { E } from './nucleo.js';
import * as PJ from './projeto.js';
import * as F from './ficha.js';
import * as MV from './movimentos.js';
import { num, lado, avisar } from './base.js';
import { itens, CATEG } from './bom.js';
import { paraINO } from './programa.js';
import { exportar, pedir } from '/correcoes.js';

const dorme = ms => new Promise(r => setTimeout(r, ms)), R = () => E.A.ator.R, pj = () => PJ.estado.projeto;
export const chaveDoc = (p = pj()) => p ? 'prj_' + p.id : R().id, circuito = () => PJ.CIRCUITOS[F.chaveCirc()];
// a marca guarda o circuito de quando a etapa foi concluída: mexeu depois, precisa concluir de novo
const marca = c => { const s = JSON.stringify([c.mcu, c.blocos.map(b => [b.peca, b.fios, b.end])]); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + '_' + s.length; };
export function situacaoCircuito() {
  const c = circuito(); if (!c?.blocos?.length) return { ok: false, t: 'O circuito está vazio. Monte e conclua a etapa 4, Circuitos.' };
  if (!pj()) return { ok: true, t: '' }; const m = pj().etapas?.circuitos;
  return m === marca(c) ? { ok: true, t: '' } : { ok: false, t: m ? 'O circuito mudou depois de concluído. Conclua a etapa de Circuitos de novo.' : 'Libera quando você concluir a etapa 4, Circuitos.' };
}
export function concluirCircuito() {
  const c = circuito(), id = F.chaveCirc(); if (!pj()) return { ok: true, t: '' }; if (!c?.blocos?.length) return { ok: false, t: 'O circuito está vazio.' };
  const a = PJ.auditarCircuito(id); if (a.erros.length) return { ok: false, t: `Resolva antes: ${a.erros[0]}` };
  (pj().etapas ||= {}).circuitos = marca(c); PJ.mudou(); return { ok: true, t: '' };
}

// imagens e GIF: servem para a pasta de fichas e para o documento
export async function capturar(diz = () => {}, parar = () => false) {
  const id = chaveDoc(), fios = F.chaveFios(), im = {};
  if ((await pedir('fiacao', { robo: fios })).falta) {
    diz('Passando os fios'); await pedir('fiar', { robo: fios, dados: exportar(R()) }); let e;
    do { await dorme(700); e = await pedir('estado', { robo: fios }); diz(`${e.passo || 'Passando os fios'} (${e.segundos} s)`); } while (e.fase === 'rodando');
    if (e.fase === 'erro') throw Error(e.erro); if (e.fase === 'parado') return null;
  }
  F.esqueceFios(); for (const r of R().rostos) { for (let i = 0; i < 30; i++) r.passo(0.05); r.desenhar(); }
  for (const [q, k] of [['1-fora', 'fora'], ['8-recarga','recarga'], ['2-camadas', 'camadas'], ['3-circuitos', 'circuitos'], ['5-logica', 'logica']]) {
    if (parar()) return null; diz(`Desenhando: ${F.FOLHAS[k][0].toLowerCase()}`); await dorme(30); const c = await F.FOLHAS[k][1](); if (!c) continue;
    im[k] = c.toDataURL('image/png'); await pedir('ficha', { robo: id, qual: q, png: im[k] });
  }
  await F.filme(async (c, n, t) => { diz(`Gravando o movimento: ${n + 1} de ${t}`); await pedir('ficha', { robo: id, qual: 'quadro', n, png: c.toDataURL('image/png') }); await dorme(0); }, { quadros: 44 });
  diz('Montando o GIF'); await pedir('ficha', { robo: id, qual: 'gif' }); im.gif = true;
  for (const [tp, nome, t] of [['motores', '6-motores', 'cada motor sozinho'], ['acoes', '7-acoes', 'os movimentos do corpo']]) {
    if (parar()) return null; const poe = async (c, n) => pedir('ficha', { robo: id, qual: 'quadro', n, png: c.toDataURL('image/png') }); poe.passo = (n, k) => diz(`Gravando ${t}: ${n} de ${k}`); diz(`Gravando ${t}`); await dorme(30);
    const r = await MV.filme(tp, poe); if (r) { await pedir('ficha', { robo: id, qual: 'gif', nome }); im[tp] = r.cenas; }
  } return im;
}

export async function conteudo(im) {
  const r = R(), p = pj(), nome = p?.nome || r.nome, C = circuito(), at = PJ.atuadores(r), en = PJ.energia(r, F.chaveCirc()), d = await F.carregaFios(), m = r.medidas, b = [], poe = (t, v, x = {}) => b.push({ t, v, ...x }), g = v => Math.round(v * 180 / Math.PI) + '°', comercial = r.tipo === 'comercial', criado = r.tipo === 'criado';
  const { fotosDe } = await import('./visao.js'), fotos = await fotosDe(), txt = v => lado(String(v ?? ''));
  poe('img', im.fora, { leg: 'O robô por fora: de lado, de frente e por trás.', alt: `${nome} por fora` });
  if(r.energia){poe('h1','Energia e recarga');if(im.recarga)poe('img',im.recarga,{alt:'Alimentação'});poe('p',r.energia.via+' • '+r.energia.circuito);}
  if(r.estacao)poe('nota','A estação fica independente do corpo. O corretor verifica o robô separadamente e não certifica o encaixe elétrico.');
  if (r.resumo) poe('p', r.resumo);
  poe('tabela', [['Dado', 'Valor'], ['Tamanho', `${num(m.l)} × ${num(m.p)} × ${num(m.a)} mm (largura × fundo × altura)`], ['Peso', m.peso ? `${num(m.peso, 0)} g` : 'não informado'], ['De onde vêm as medidas', m.fonte || 'projeto'], ['Peças', String(PJ.contarPecas(r).total)], ['Motores', at.texto + (at.modelos.length ? ` (${at.modelos.join(', ')})` : '')], ['Placa', C?.mcu || 'não definida'], ['Bateria', en.bateria ? `${en.bateria.nome}${en.bateria.mah ? `, ${num(en.bateria.mah, 0)} mAh` : ''}` : 'sem bateria'], ...(en.horas ? [['Duração da bateria', en.bateria?.publicado || `cerca de ${num(en.horas, 1)} h de uso típico (conta do programa)`]] : [])], { larg: [1, 2.6] });
  poe('nota', comercial ? 'O fabricante não publica o interior deste robô. Placas, motores internos, fios e programa são uma proposta da ROBOFICINA, feita pelo formato do corpo e por peças que existem à venda. Uso para estudo pessoal.' : criado ? 'Projeto feito na ROBOFICINA.' : 'Feito a partir do projeto aberto ou das fotos. O que nenhuma foto mostra é estimado.');
  if (fotos.length) { poe('h1', criado ? 'Fotos do projeto' : 'Fotos do original'); for (const f of fotos) { const x = { cm: 11, alto: 12, leg: `${f.nome}. Fonte: ${f.fonte}.`, alt: f.nome }; /^data:/.test(f.foto) ? poe('img', f.foto, x) : b.push({ t: 'img', foto: f.foto, ...x }); } }
  poe('h1', 'Movimento'); if (im.gif) b.push({ t: 'img', gif: '4-movimento', leg: 'GIF: à esquerda o robô, à direita a corrente passando nos fios. O Word do Microsoft 365 toca a animação; versões antigas mostram só o primeiro quadro.', alt: `${nome} em movimento` });
  for (const [k, n, h, leg] of [['motores', '6-motores', 'Cada motor sozinho', 'GIF: um motor por quadrinho. Em laranja, tudo o que ele leva junto.'], ['acoes', '7-acoes', 'Movimentos do corpo', 'GIF: os motores trabalhando juntos. Apoio fixo ou calculado pela geometria das peças.']]) if (im[k]) { poe('h2', h); b.push({ t: 'img', gif: n, leg, alt: `${nome}: ${h.toLowerCase()}` }); poe('tabela', [['Movimento', 'O que faz'], ...im[k]], { larg: [1.4, 3] }); }
  poe('h2', 'Limites de cada junta'); const J = Object.entries(r.juntas).filter(([, j]) => !j.virtual); if (J.length) poe('tabela', [['Junta', 'Eixo', 'Giro'], ...J.map(([n, j]) => [txt(j.rotulo || n), { x: 'lado a lado', y: 'em pé', z: 'frente e trás' }[j.eixo] || j.eixo, `${g(j.min)} a ${g(j.max)}`])], { larg: [3, 1.2, 1.2] });
  poe('h1', 'Peças em camadas'); poe('img', im.camadas, { leg: 'Vista explodida e as peças separadas por camada.', alt: 'Peças em camadas' });
  poe('h2', 'Lista de peças'); const l = itens(); poe('tabela', [['Qtd', 'Peça', 'Especificação', 'Grupo', 'Dado'], ...l.map(x => [String(x.qtd), txt(x.nome), [x.spec, x.material].filter(Boolean).join(' · '), x.imp ? 'Impressa' : CATEG[x.cat] || x.cat, x.proc === 'observada' ? 'observado' : 'estimado'])], { larg: [0.5, 2.6, 3.4, 1.3, 1] });
  poe('h1', 'Circuitos e fios'); if (im.circuitos) poe('img', im.circuitos, { leg: 'Cada fio sai da placa e termina na superfície da peça que ele liga.', alt: 'Circuitos e fios' });
  if (C?.blocos?.length) { poe('h2', 'Ligações nos pinos'); poe('tabela', [['Módulo', 'Pino da placa', 'Vai em'], ...C.blocos.flatMap(q => q.fios.map(([a, z], i) => [i ? '' : q.peca, a, z]))], { larg: [2.6, 1.3, 2] }); }
  if (d.ligacoes?.length) { poe('h2', 'Cabos'); poe('tabela', [['De', 'Para', 'Fios', 'Comprimento'], ...d.ligacoes.map(x => [txt(x.de), txt(x.para), x.fios.map(f => f[0]).join(', '), `${num(x.comprimento_mm, 0)} mm`])], { larg: [2, 2.4, 1.5, 1.2] }); if (d.furos?.length) poe('p', `${d.furos.length} ${d.furos.length > 1 ? 'cabos passam' : 'cabo passa'} por uma parede e ${d.furos.length > 1 ? 'precisam' : 'precisa'} de furo. O programa marcou o lugar, mas não abriu os furos.`); }
  poe('h1', 'Programação'); if (im.logica) poe('img', im.logica, { leg: p?.programa?.blocos?.length ? 'O programa deste projeto.' : 'Exemplo de lógica, estimado pelo corpo, pelos motores e pelos sensores.', alt: 'Lógica de programação' });
  const bl = p?.programa?.blocos?.length ? p.programa.blocos : F.logicaDe(r).blocos, ino = paraINO(nome, bl, r, C); poe('h2', 'Programa para a placa (Arduino, C++)'); poe('codigo', ino.ino); poe('nota', 'Ponto de partida para testar. Não foi gravado em nenhuma placa.');
  poe('h1', 'Conferência mecânica'); const c = r.correcao; if (c?.depois) { poe('p', c.depois.aprovado && !c.avisos?.length ? 'A oficina do programa conferiu: nada atravessa nada, tudo que gira está num eixo e nada está solto.' : 'A oficina do programa corrigiu o que deu e ainda falta acertar:'); for (const x of c.depois.problemas || []) poe('item', `${x.tipo[0].toUpperCase() + x.tipo.slice(1)}: ${x.pecas.map(txt).join(' com ')}`); for (const x of c.avisos || []) poe('item', txt(x)); const q = {}; for (const x of c.relato || []) (q[x.o] ||= []).push(x); if (Object.keys(q).length) { poe('h2', 'O que a oficina ajustou'); for (const [k, v] of Object.entries(q)) poe('item', `${k[0].toUpperCase() + k.slice(1)}: ${v.length} ${v.length > 1 ? 'vezes' : 'vez'}`); } } else poe('p', 'Este robô ainda não passou pela oficina mecânica do programa.');
  poe('h2', 'O que ainda não foi provado'); for (const t of ['A conferência foi feita no computador. Nada foi impresso nem montado.', 'Dentes de engrenagem, fios e tecido são conferidos só com o robô parado.', ...(comercial ? ['A placa e os pinos são uma proposta, não a placa do fabricante.'] : [])]) poe('item', t);
  return { titulo: nome, sub: `Documento do robô · ROBOFICINA · ${new Date().toLocaleDateString('pt-BR')}`, blocos: b };
}
export async function fazer(diz = () => {}, parar = () => false) {
  const s = situacaoCircuito(); if (!s.ok) throw Error(s.t); await E.A.esperarModelos?.();
  const im = await capturar(diz, parar); if (!im) return null; diz('Montando o documento'); return pedir('documento', { robo: chaveDoc(), doc: await conteudo(im) });
}
export const abrir = id => pedir('abrir_documento', { robo: id }).catch(e => avisar(e.message, 'er'));
export const feitos = ids => pedir('documentos', { robo: 'todos', ids }).then(r => new Set(r.feitos)).catch(() => new Set());
// botão pronto: explica por que está travado, mostra o andamento e abre no fim
let ocupado = false;
export function ligarBotao(b, texto = 'Fazer documento (Word)') {
  const s = b.querySelector('span') || b, pinta = () => { const q = situacaoCircuito(); b.setAttribute('aria-disabled', !q.ok); b.style.opacity = q.ok ? '' : 0.55; b.title = q.ok ? 'Word com fotos, camadas, circuitos, GIF, peças e programa' : q.t; }; s.textContent = texto; pinta();
  b.onclick = async () => {
    const q = situacaoCircuito(); if (!q.ok) return avisar(q.t, 'at', 6000); if (ocupado) return; ocupado = true; b.disabled = true;
    try { const id = chaveDoc(); if (await fazer(t => { s.textContent = t; })) { avisar('Documento pronto, na pasta de saída, em documentos.', 'ok', 6000); await abrir(id); } } catch (e) { avisar(e.message, 'er', 7000); } finally { ocupado = false; if (b.isConnected) { b.disabled = false; s.textContent = texto; pinta(); } }
  }; return pinta;
}

