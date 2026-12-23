// base.js: ferramentas comuns das telas do estúdio (ícones, janelas, avisos, PDF, ZIP e gravação de arquivos).
import { api } from '/nucleo/aprendizado.js';
export { api };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Os catálogos marcam o lado só com "e" ou "d" no fim do nome; na tela sai por extenso.
export const lado = s => String(s ?? '').replace(/ ([ed])(?= nº \d+$| \(| com |$)/i, (_, l) => l.toLowerCase() === 'e' ? ' (esq.)' : ' (dir.)');
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const num = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: d }) : '—';
export const fixo = (v, d = 1) => Number.isFinite(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
export const novoId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12);
export const arquivoSeguro = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'projeto';
export const horas = h => !Number.isFinite(h) ? '—' : h < 1 ? `${Math.round(h * 60)} min` : `${Math.floor(h)} h ${String(Math.round(h % 1 * 60) % 60).padStart(2, '0')} min`;

const P = {
  hub: 'M3 6.5h6l2 2.5h10v10.5H3zM3 9V5', estrela: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z', cubo: 'M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4zM4 7.4l8 4.6 8-4.6M12 12v9.2',
  chave: 'M14.5 6.5a4 4 0 0 1 5-3.8l-2.6 2.6 1.8 1.8 2.6-2.6a4 4 0 0 1-5.4 4.6L8 17a2.2 2.2 0 1 1-3-3l8-8', radar: 'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14',
  chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4', codigo: 'M3 4.5h18v15H3zM7 9l3 3-3 3M12 15h5', arena: 'M3 17l9 4 9-4M3 12l9 4 9-4M12 3L3 7.5 12 12l9-4.5z', impressora: 'M4 4h16v4H4zM12 8v5M9.5 13h5M5 20h14M8 20v-3h8v3',
  raio: 'M13 2.5L5 13.5h6l-1 8 8-11h-6z', ok: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12.2l2.8 2.8L16.2 9.4', atencao: 'M12 3.5L2.5 20h19zM12 10v5M12 17.6v.1', erro: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 9l6 6M15 9l-6 6', nada: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12h8', bola: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
  mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', fechar: 'M6 6l12 12M18 6L6 18', buscar: 'M10.5 10.5m-6.5 0a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M15.5 15.5L21 21', camera: 'M3 7.5h4L9 5h6l2 2.5h4V19H3zM12 13m-3.6 0a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0', importar: 'M12 3v11M7.5 9.5L12 14l4.5-4.5M4 15v5h16v-5', exportar: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v5h16v-5',
  explodir: 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5M9.5 9.5h5v5h-5z', foto: 'M3 4h18v16H3zM12 4v16M6 14l3-3M15 9h3M15 12h3M15 15h3', camadas: 'M3 8l9-4.5L21 8l-9 4.5zM3 12.5L12 17l9-4.5M3 16.5L12 21l9-4.5', corte: 'M4 5h16v14H4zM12 3v18M15 9h3M15 13h3', grade: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16', ajuda: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.5 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1.9-1.1 1.7M12 16.8v.1',
  ajustes: 'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1M15 7m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 17m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0', play: 'M7 4.5l12 7.5-12 7.5z', pausa: 'M8 5v14M16 5v14', parar: 'M6 6h12v12H6z', voltar: 'M4 9h11a5 5 0 0 1 0 10H8M8 5L4 9l4 4', refazer: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5', lista: 'M4 6h16M4 12h16M4 18h16', quadros: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  menu: 'M12 5.5v.1M12 12v.1M12 18.5v.1', lapis: 'M4 20l1-5L16.5 3.5l4 4L9 19zM14 6l4 4', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', copia: 'M8 8h12v12H8zM4 16V4h12', cadeado: 'M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11', mic: 'M9 4.5a3 3 0 0 1 6 0V11a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21', som: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', mudo: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM17 9.5l5 5M22 9.5l-5 5', regua: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2.5 2.5M13 6l2 2', parafuso: 'M8 3h8v4H8zM10 7v11l2 3 2-3V7M10 11h4M10 14.5h4',
  esfera: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0M3.5 12c4 3 13 3 17 0', cone: 'M12 3L4 18c3 3 13 3 16 0z', cilindro: 'M5 6c0-3.5 14-3.5 14 0v12c0 3.5-14 3.5-14 0zM5 6c0 3.5 14 3.5 14 0', divisor: 'M12 3v18M4 7l5-2v14l-5-2zM20 7l-5-2v14l5-2z', ventila: 'M4 4h16v16H4zM7.5 8h9M7.5 12h9M7.5 16h9', torre: 'M7 20h10M8.5 20V11h7v9M10 11V7h4v4M12 4v3', giro: 'M20 12a8 8 0 1 1-3-6.2M20 3v4h-4', esfera3: 'M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 2v4M12 18v4M2 12h4M18 12h4', dobra: 'M4 5h7v14H4zM13 5h7v14h-7zM11 9h2M11 15h2', linear: 'M3 9h9v6H3zM12 12h9M18 9l3 3-3 3',
  osso: 'M6 18L18 6M6 18m-2.4 0a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0M18 6m-2.4 0a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0', arco: 'M4 18A14 14 0 0 1 18 4M18 4l-4 .3M18 4l-.3 4', alvo: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 4v16M4 12h16', colisao: 'M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l2.6 2.6M14.9 14.9l2.6 2.6M17.5 6.5l-2.6 2.6M9.1 14.9l-2.6 2.6', onda: 'M2 12c2-7 4-7 6 0s4 7 6 0 4-7 6 0', bateria: 'M3 8h15v9H3zM18 11h3v3h-3M6 11v3M9 11v3', tela: 'M3 5h18v11H3zM9 20h6M12 16v4', fio: 'M4 5v5a5 5 0 0 0 5 5h6a5 5 0 0 1 5 5M4 5m-1.6 0a1.6 1.6 0 1 0 3.2 0', olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  servo: 'M4 7h12v11H4zM2 10h2M16 10h2M10 7V4.5M6.5 4.5h12M13 12h.1', motor: 'M3 8h11v8H3zM14 10h3v4h-3zM17 12h4M6 8V6M10 8V6M6 16v2M10 16v2', girar: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4',
  boss: 'M6 20h12M8 20l1-9h6l1 9M9 11V6.5c0-2 6-2 6 0V11M12 6.5v.1', varinha: 'M4 20L15 9M13 7l4 4M18 3v4M16 5h4M7 4v3M5.5 5.5h3M19 13v3M17.5 14.5h3', baixo: 'M6 9.5l6 6 6-6',
  mao: 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.5-1.5-6-4l-2-3.5c1-1.5 2.5-1 3.5.5L8 15', nota: 'M9 18V5l11-2v13M9 18m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M20 16m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0', lua: 'M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z', fala: 'M4 4.5h16v11H11l-4 4v-4H4z', rosto: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 14.5c2 2.5 6 2.5 8 0M8.7 9.5v.1M15.3 9.5v.1', multimetro: 'M6 2.5h12v19H6zM8.5 5h7v4.5h-7zM12 15.5m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 15.5l1.5-2', placa: 'M3 5h18v14H3zM6.5 9h4v4h-4zM14 9h4M14 12h4M6.5 16h11', grafo: 'M5 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 6m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 18m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 11l9-4M7 13l9 4', relogio: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5.5l3.5 2', pasta: 'M3 6h6l2 2.5h10V19H3z', livro: 'M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14', robo: 'M5 8h14v10H5zM12 8V4M12 4m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0M9 12v1.5M15 12v1.5M2.5 11.5v3M21.5 11.5v3', bolt: 'M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2z', sombra: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 3v18M12 12l8-4.5M12 15l6-3.3M12 18l4-2.2', seta: 'M5 12h14M13 6l6 6-6 6', zoom: 'M10.5 10.5m-6.5 0a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6', ajuste: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
};
Object.assign(P, { orientar: 'M4 20h16M7 20l3-12 8 3-2 9M12 3v3M10 4.5l2 2 2-2', escala: 'M4 14v6h6M20 10V4h-6M4 20l6-6M20 4l-6 6', imprimir: 'M5 4h14M8 4v6M16 4v6M8 10h8l-3 4h-2zM4 20h16M7 17h10', pdf: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6', alerta: 'M12 4l9 16H3zM12 10v4M12 17v.1', lampada: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3', bandeira: 'M6 21V4h12l-3 4 3 4H6', labirinto: 'M4 4h16v16H4zM4 9h7M15 4v7h-4M9 20v-6M15 20v-5h5', pista: 'M4 18c0-6 6-3 8-7s4-7 8-5', rampa: 'M3 19h18L16 8h-3z', sumo: 'M12 12m-9 0a9 4.5 0 1 0 18 0 9 4.5 0 1 0-18 0M12 9v3', passo: 'M6 5l9 7-9 7zM18 5v14', repetir: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3', copiar: 'M9 9h11v11H9zM5 15H4V4h11v1', baixar: 'M12 4v11M7 11l5 5 5-5M4 20h16' });
export const ic = (n, extra = '') => `<svg class="i ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.bola}"/></svg>`;
export const NIVEL = { ok: 'ok', at: 'atencao', er: 'erro', nd: 'nada' };

export function avisar(texto, tipo = 'ok', ms = 4500) {
  const d = document.createElement('div'); d.className = 'av ' + tipo; d.innerHTML = ic(NIVEL[tipo] || 'ok') + `<span>${esc(texto)}</span>`;
  $('#avisos').append(d); while ($('#avisos').children.length > 4) $('#avisos').firstChild.remove();
  setTimeout(() => d.remove(), tipo === 'er' ? ms * 2 : ms); return d;
}
// janela: devolve {el, corpo, fechar}. botoes: [[texto, classe, fn]] (fn devolve false para manter aberta)
export function janela({ titulo, html = '', botoes = [], grande = false, aoFechar = null }) {
  const c = document.createElement('div'); c.className = 'camada';
  c.innerHTML = `<div class="jan ${grande ? 'g' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><header><h2>${esc(titulo)}</h2><button class="ico" data-x title="Fechar (Esc)" aria-label="Fechar">${ic('fechar')}</button></header><div class="co">${html}</div>${botoes.length ? '<footer></footer>' : ''}</div>`;
  const antes = document.activeElement; let aberta = true;
  const fechar = () => { if (!aberta) return; aberta = false; c.remove(); document.removeEventListener('keydown', tecla, true); aoFechar?.(); antes?.focus?.(); };
  const tecla = e => { if (e.key === 'Escape' && c === $('#camadas').lastElementChild) { e.stopPropagation(); fechar(); } };
  document.addEventListener('keydown', tecla, true);
  c.addEventListener('pointerdown', e => { if (e.target === c) fechar(); }); $('[data-x]', c).onclick = fechar;
  for (const [t, k, fn] of botoes) { const b = document.createElement('button'); b.className = 'btn ' + (k || ''); b.innerHTML = t; b.onclick = async () => { if (await fn?.(c) !== false) fechar(); }; $('footer', c).append(b); }
  $('#camadas').append(c); setTimeout(() => ($('.co input,.co select,.co textarea', c) || $('footer .btn', c) || $('[data-x]', c))?.focus(), 30);
  return { el: c, corpo: $('.co', c), fechar };
}
export const confirmar = (titulo, texto, sim = 'Continuar', classe = '') => new Promise(res => {
  let r = false; janela({ titulo, html: `<p>${esc(texto)}</p>`, botoes: [['Cancelar', 's', () => {}], [esc(sim), classe, () => { r = true; }]], aoFechar: () => res(r) });
});
export function menu(x, y, itens) {
  $$('.menu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  for (const [icone, texto, fn, classe] of itens.filter(Boolean)) { const b = document.createElement('button'); b.className = classe || ''; b.setAttribute('role', 'menuitem'); b.innerHTML = ic(icone) + esc(texto); b.onclick = () => { m.remove(); fn(); }; m.append(b); }
  $('#camadas').append(m); const r = m.getBoundingClientRect();
  m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'; m.firstChild.focus();
  const fora = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !m.contains(e.target)) { m.remove(); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', fora, true); } };
  setTimeout(() => { addEventListener('pointerdown', fora, true); addEventListener('keydown', fora, true); }, 0);
}
export const escolherArquivos = (aceita, varios = false) => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = aceita; i.multiple = varios; i.onchange = () => res([...i.files]); i.addEventListener('cancel', () => res([])); i.click(); });
export const lerDataURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
// reduz a foto para o lado maior pedido e devolve {url, w, h}
export async function reduzirFoto(f, lado = 1600, q = 0.86) {
  const url = typeof f === 'string' ? f : await lerDataURL(f); const im = new Image(); im.src = url; await im.decode();
  const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { url: c.toDataURL('image/jpeg', q), w: c.width, h: c.height };
}
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
// grava dentro da pasta SAIDA do programa e avisa onde ficou
export async function salvar(caminho, conteudo, quieto = false) {
  try {
    const corpo = { caminho }; if (typeof conteudo === 'string') { if (conteudo.startsWith('data:')) corpo.base64 = conteudo; else corpo.texto = conteudo; } else corpo.base64 = b64(conteudo instanceof Uint8Array ? conteudo : new Uint8Array(conteudo));
    const r = await api('/api/salvar', corpo); if (!quieto) avisar('Salvo em ' + r.salvo); return r;
  } catch (e) { avisar(`Não consegui salvar ${caminho}: ${e.message}. Confira se há espaço no disco e se o arquivo não está aberto em outro programa.`, 'er'); return null; }
}

// ---- ZIP sem compressão (3MF e pacotes)
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = d => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(arquivos) {
  const te = new TextEncoder(), partes = [], dir = []; let pos = 0;
  for (const [nome, cont] of arquivos) {
    const n = te.encode(nome), d = typeof cont === 'string' ? te.encode(cont) : cont, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5a21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x5a21, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    partes.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(c.buffer), n); pos += 30 + n.length + d.length;
  }
  const tam = dir.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arquivos.length, true); f.setUint16(10, arquivos.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  const tudo = [...partes, ...dir, new Uint8Array(f.buffer)], r = new Uint8Array(tudo.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of tudo) { r.set(x, o); o += x.length; } return r;
}

// ---- PDF A4 simples. blocos: {t:'titulo'|'sub'|'texto'|'linha', v} ou {img:dataURL jpeg, w, h} ou {tabela:[[...]], larg:[...]}
export function pdf(blocos, { paisagem = false } = {}) {
  const W = paisagem ? 842 : 595, H = paisagem ? 595 : 842, M = 42, objs = [], paginas = []; let ops = '', y = H - M, imgs = [];
  // Helvetica com WinAnsi cobre o português; o que fica fora vira equivalente legível
  const limpo = s => String(s).replace(/Ω/g, 'ohm').replace(/[µμ]/g, 'u').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/✓/g, 'OK').replace(/[^\x20-\xff\n]/g, '');
  const ec = s => limpo(s).replace(/[\\()]/g, m => '\\' + m);
  const larg = (s, t, n) => { let w = 0; for (const c of s) w += 'iljtfrI.,:;|!()\' '.includes(c) ? 0.3 : 'mwMW@%'.includes(c) ? 0.86 : c >= 'A' && c <= 'Z' ? 0.68 : 0.54; return w * t * (n ? 1.06 : 1); };
  const quebra = (s, t, w, n) => limpo(s).split('\n').flatMap(par => { const r = []; let l = ''; for (let p of par.split(' ')) { while (larg(p, t, n) > w && p.length > 4) { const k = Math.max(3, Math.floor(p.length * w / larg(p, t, n)) - 1); if (l) { r.push(l); l = ''; } r.push(p.slice(0, k)); p = p.slice(k); } if (l && larg(l + ' ' + p, t, n) > w) { r.push(l); l = p; } else l = l ? l + ' ' + p : p; } r.push(l); return r; });
  const vira = () => { paginas.push({ ops, imgs }); ops = ''; imgs = []; y = H - M; };
  const texto = (s, x, yy, t, n, cor = '0.1 0.15 0.2') => { ops += `BT /${n ? 'F2' : 'F1'} ${t} Tf ${cor} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${ec(s)}) Tj ET\n`; };
  for (const b of blocos) {
    if (b.img) {
      const k = Math.min((W - 2 * M) / b.w, (H - 2 * M - 30) / b.h, b.max ? b.max / b.w : 9), w = b.w * k, h = b.h * k; if (y - h < M) vira();
      const bin = atob(b.img.split(',')[1]); objs.push({ jpeg: bin, w: b.w, h: b.h }); const id = objs.length - 1; imgs.push(id);
      ops += `q ${w.toFixed(1)} 0 0 ${h.toFixed(1)} ${M} ${(y - h).toFixed(1)} cm /I${id} Do Q\n`; y -= h + 12;
    } else if (b.tabela) {
      const tot = b.larg.reduce((a, c) => a + c, 0), ls = b.larg.map(l => l / tot * (W - 2 * M));
      b.tabela.forEach((lin, i) => { const n = i === 0, cel = lin.map((c, j) => quebra(c ?? '', 9, ls[j] - 8, n)), h = Math.max(...cel.map(c => c.length)) * 11 + 6; if (y - h < M) vira(); if (n) ops += `0.86 0.93 0.92 rg ${M} ${(y - h).toFixed(1)} ${W - 2 * M} ${h} re f\n`; let x = M; cel.forEach((c, j) => { c.forEach((s, k) => texto(s, x + 4, y - 11 - k * 11, 9, n)); x += ls[j]; }); ops += `0.75 0.8 0.84 RG 0.5 w ${M} ${(y - h).toFixed(1)} m ${W - M} ${(y - h).toFixed(1)} l S\n`; y -= h; }); y -= 10;
    } else {
      const [t, n, dep] = { titulo: [18, 1, 10], sub: [12.5, 1, 5], texto: [10, 0, 6] }[b.t] || [10, 0, 5]; if (b.t === 'sub') y -= 6;
      for (const l of quebra(b.v, t, W - 2 * M, n)) { if (y - t * 1.35 < M) vira(); texto(l, M, y - t, t, n, b.t === 'sub' ? '0.05 0.42 0.37' : undefined); y -= t * 1.35; } y -= dep;
    }
  }
  vira();
  const saida = [], off = []; let tam = 0; const p = s => { saida.push(s); tam += s.length; }; const ob = (n, s) => { off[n] = tam; p(`${n} 0 obj\n${s}\nendobj\n`); };
  p('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); const nImg = i => 5 + i, nPag = i => 5 + objs.length + i * 2;
  ob(1, '<< /Type /Catalog /Pages 2 0 R >>'); ob(2, `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => nPag(i) + ' 0 R').join(' ')}] >>`);
  ob(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); ob(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  objs.forEach((o, i) => ob(nImg(i), `<< /Type /XObject /Subtype /Image /Width ${o.w} /Height ${o.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.jpeg.length} >>\nstream\n${o.jpeg}\nendstream`));
  paginas.forEach((g, i) => { ob(nPag(i), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${g.imgs.map(k => `/I${k} ${nImg(k)} 0 R`).join(' ')} >> >> /Contents ${nPag(i) + 1} 0 R >>`); ob(nPag(i) + 1, `<< /Length ${g.ops.length} >>\nstream\n${g.ops}endstream`); });
  const x = tam, total = 5 + objs.length + paginas.length * 2; p(`xref\n0 ${total}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`);
  return Uint8Array.from(saida.join(''), c => c.charCodeAt(0) & 255);
}
// SVG da tela -> JPEG (para o PDF)
export async function svgParaJpeg(svg, w, h, fundo = '#ffffff') {
  const s = svg.cloneNode(true); s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await im.decode();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = fundo; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); return { img: c.toDataURL('image/jpeg', 0.9), w, h };
}
// deslizador com número: html + ligação por data-d
export const des = (id, rot, v, a, b, passo = 1, un = '') => `<div class="des"><label for="d_${id}">${rot}</label><input type="range" id="d_${id}" data-d="${id}" min="${a}" max="${b}" step="${passo}" value="${v}"><input type="number" data-d="${id}" min="${a}" max="${b}" step="${passo}" value="${v}" aria-label="${rot} ${un}" title="${un}"></div>`;
export function ligarDes(raiz, fn) {
  $$('[data-d]', raiz).forEach(i => { i.oninput = () => { const v = +i.value; if (i.value === '' || !Number.isFinite(v)) return; if (i.type === 'number' && (v < +i.min || v > +i.max)) return; $$(`[data-d="${i.dataset.d}"]`, raiz).forEach(o => { if (o !== i) o.value = v; }); fn(i.dataset.d, v); };
    if (i.type === 'number') i.onchange = () => { const v = lim(+i.value || 0, +i.min, +i.max); i.value = v; i.oninput(); }; });
}
