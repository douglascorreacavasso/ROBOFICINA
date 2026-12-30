import {reagir,perfis} from '../reacoes.js';
// visao.js: Visão Geral do Robô. O projeto inteiro numa tela: modelo vivo, conversa, dados, validação e ações.
import * as THREE from 'three';
import { $, $$, ic, esc, num, horas, avisar, janela, NIVEL } from './base.js';
import { E } from './nucleo.js';
import { ponte } from './ponte.js';
import * as PJ from './projeto.js';
import { palco, montar, enquadrarLivre, barraVista, ligarBarra, vista, rotulo, tirarRotulo } from './palco.js';
import { itens, custos, reais, htmlLista, exportarCSV, exportarJSON, manualPDF, marcar } from './bom.js';

import { ligarBotao } from './documento.js';

let FOTOS = null;
export async function fotosDe() { FOTOS ||= await fetch('estudio/fotos/fotos.json').then(r => r.json()).catch(() => ({})); const p = PJ.estado.projeto; if (p?.fotos?.length) return p.fotos.map(f => ({ foto: f.url, nome: f.nome, vista: { Frente: 'frente', Lado: 'lado', Trás: 'tras', Cima: 'cima' }[f.nome] || 'tres4', modo: 'montado', fonte: 'foto sua' })); return FOTOS[p?.base || PJ.estado.catalogo] || []; }
const bracos = R => Object.keys(R.juntas).filter(j => /ombro|braco|braço/.test(j));
async function acenar(a) { a.cancelar(); const t = a.token, js = bracos(a.R), j = js.find(x => /_d$/.test(x)) || js[0], J = a.R.juntas[j], g = v => v * 180 / Math.PI, alto = Math.abs(g(J.max)) > Math.abs(g(J.min)) ? g(J.max) : g(J.min); a.expr('feliz', 3); a.falar('Oi! Tudo bem?', 'feliz'); for (let i = 0; i < 4; i++) { a.j(j, alto * 0.95); await a.esperar(260, t); a.j(j, alto * 0.6); await a.esperar(260, t); } a.j(j, 0); }

export async function abrir(el, op) {
  const A = E.A, a = () => A.ator, R = a().R, pj = PJ.estado.projeto, fotos = await fotosDe(), at = PJ.atuadores(R), pl = PJ.placaBase(pj?.base || R.id), en = PJ.energia(R, pj?.base || R.id), c = PJ.contarPecas(R), criado = R.tipo === 'criado', tem = k => R.capacidades.some(x => x[0] === k) || (criado && R.rostos.length > 0);
  const pil = (k, i, t, ok, por) => `<button class="btn s mini" data-p="${k}" ${ok ? '' : `disabled title="${esc(por)}"`}>${ic(i)}${t}</button>`, m = R.medidas;
  const spec = (t, v, d = '') => `<div class="spec" title="${esc(d)}"><small>${t}</small><b>${v}</b></div>`;
  el.innerHTML = `<div class="mesa sem-esq" style="--dir:336px"><section class="palco" id="pc">${barraVista('', { semFoto: fotos.length ? '' : 'Este projeto não tem foto do original' })}
      <div class="flut" style="left:10px;top:10px;flex-direction:column"><button id="vz" title="Voz do robô" aria-label="Voz">${ic(A.vozLigada ? 'som' : 'mudo')}</button><button id="mx" title="Mexer com ele: sacudir, levantar, bolinha…" aria-label="Mexer com ele">${ic('mao')}</button><button id="nt" title="Ensinar: gostei ou não gostei" aria-label="Ensinar">${ic('grafo')}</button></div>
      <div class="flut" id="ficha" hidden style="left:56px;top:10px;padding:10px;width:270px;display:block"></div>
      <div id="cmp" hidden></div>
      <div class="flut" style="left:50%;bottom:12px;transform:translateX(-50%);flex-direction:column;align-items:stretch;gap:8px;padding:10px;width:min(620px,calc(100% - 170px))"><div class="fila" style="justify-content:center;gap:6px">${R.energia?pil('energia','lista','Recarga',true):''}${R.juntas.giro_base?pil('prato','rosto','Girar na base',true):''}${perfis[R.id]?pil('reagir','rosto','Reagir',true):''}${pil('acenar', 'mao', 'Acenar', bracos(R).length, 'Este robô não tem braço que se mexe')}${pil('dancar', 'nota', 'Dançar', tem('dancar') || Object.keys(R.juntas).length > 1, 'Este robô não dança')}${pil('dormir', 'lua', 'Dormir', tem('dormir') || R.rostos.length, 'Este robô não tem rosto nem modo de dormir')}${pil('piada', 'fala', 'Piada', R.rostos.length, 'Este robô não conversa')}${pil('expr', 'rosto', 'Expressões', R.rostos.length, 'Este robô não tem tela de rosto')}${pil('tudo', 'lista', 'Tudo que faz', R.capacidades.length, 'Sem lista de capacidades')}</div>
      <form class="fila nq" id="fc"><input type="text" id="tx" maxlength="400" placeholder="Converse com ${esc(a().conversa.nome || R.nome.split(' ')[0])}…" aria-label="Conversar com o robô" autocomplete="off"><button type="button" class="ico" id="mc" title="Falar (segure enquanto fala)" aria-label="Falar">${ic('mic')}</button><button class="btn">Enviar</button></form></div></section>
    <aside class="pn"><header>Visão geral do projeto</header><div class="co"><h2 style="font-size:17px;font-weight:600;line-height:1.25">${esc(pj?.nome || R.nome)}</h2><div class="fila" style="margin:6px 0 2px">${pj ? `<span class="tag ac">${ic('lapis')}Projeto seu, editável</span>` : `<span class="tag at" title="O original do catálogo não pode ser alterado">${ic('cadeado')}Modo Inspeção</span>`}<button class="tag" id="vs" style="cursor:pointer">${ic('relogio')}Versões${pj?.snapshots.length ? ' (' + pj.snapshots.length + ')' : ''}</button></div>${!pj && PJ.versoesDe(R.id).length ? `<div class="seg" id="alt" style="margin:8px 0 2px;width:100%" role="group" aria-label="Versões deste robô">${PJ.versoesDe(R.id).map(v => `<button data-alt="${v.id}" class="${v.id === R.id ? 'on' : ''}" style="flex:1" title="${esc(v.nome)}">${v.alternativaDe ? 'Alternativa' : 'Principal'}</button>`).join('')}</div>` : ''}
      <div class="tt">Especificações técnicas</div><div class="specs">${spec('Dimensões', `${num(m.l)} × ${num(m.p)} × ${num(m.a)} mm`, 'Largura × profundidade × altura. Fonte: ' + m.fonte)}${spec('Peso total', m.peso ? m.peso >= 1000 ? num(m.peso / 1000, 2) + ' kg' : m.peso + ' g' : 'não informado', m.fonte)}${spec('Peças', c.total + ' peças')}${spec('Atuadores', at.texto + (at.modelos.length ? ` <span style="font-weight:400;color:var(--tx2)">(${at.modelos.join(', ')})</span>` : ''), at.lista.map(x => `${x.qtd}× ${x.nome}: ${x.spec}`).join('\n'))}${spec('Placa base', esc(pj?.receita?.placa || pl.nome) + (pl.proposta ? ' <span class="tag at" style="font-weight:400">proposta</span>' : ''), pl.completo || '')}${spec('Autonomia', en.bateria ? en.horas ? (en.bateria.publicado ? esc(en.bateria.publicado) : '≈ ' + horas(en.horas)) : 'capacidade não divulgada' : 'sem bateria', en.horas ? `Conta: ${num(en.wh)} Wh ÷ ${num(en.medio, 2)} W de consumo típico (${en.itens.length} componentes, motores ligados 15 % do tempo).${en.bateria.publicado ? ' O tempo mostrado é o publicado.' : ''}` : '')}</div>
      <div class="tt">Validação de engenharia<button class="btn s mini" id="vf">Verificar agora</button></div><div id="sem"></div>
      <div class="tt">Projeto</div><button class="sem nd" id="bm">${ic('lista')}<span>Lista de materiais e custo<small id="cst"></small></span></button>
      ${pj?.base ? `<button class="sem nd" id="df">${ic('camadas')}<span>O que mudou em relação ao original<small>${diferencas(pj).length} mudança(s)</small></span></button>` : ''}
      <button class="sem nd" id="dc">${ic('pdf')}<span></span></button>
      <button class="sem nd" id="uc">${ic('arena')}<span>Última corrida na Bancada 3D<small id="uct"></small></span></button></div>
      <footer class="pilha"><button class="btn larga" id="ar">${ic('play')}Testar na Arena 3D</button><button class="btn am larga" id="ed">${ic('lapis')}${pj ? 'Continuar editando' : 'Editar / Remixar (Criar Cópia)'}</button><button class="btn con larga" id="im">${ic('impressora')}Imprimir e Fabricar</button><div class="fila nq"><button class="btn s" style="flex:1" id="pr">${ic('chip')}Enviar para Placa Real</button><button class="btn ruim" id="pt" aria-label="Parar tudo" title="Para o robô, a voz e os motores (Espaço)">${ic('parar')}Parar</button></div></footer></aside></div>`;
  montar($('#pc')); const enq = () => enquadrarLivre('tres4', { baixo: 0.2, folga: R.doca ? 1.55 : 1.2 }); enq(); requestAnimationFrame(() => requestAnimationFrame(enq)); A.esperarModelos().then(() => { if (E.tela === 'visao') enq(); }); ponte.toque = true;
  const semaforo = () => { const s = E.saudeAtual(); $('#sem').innerHTML = s.map((x, i) => `<button class="sem ${x.n}" data-s="${i}">${ic(NIVEL[x.n])}<span>${x.nome}: ${esc(x.t)}</span></button>`).join(''); $$('[data-s]', el).forEach(b => b.onclick = () => { const x = s[+b.dataset.s]; x.mesa === 'lic' ? E.licenca() : E.ir(x.mesa); }); E.topo(); }; semaforo();
  const custo = () => { const k = custos(); $('#cst').textContent = `${k.g ? num(k.g, 0) + ' g de filamento' + (k.kg ? ' (' + reais(k.fil) + ')' : '') + ' · ' : ''}${k.comPreco ? `${reais(k.comprados)} em ${k.comPreco} de ${k.total} itens comprados` : 'preços dos componentes a informar'}`; }; A.esperarModelos().then(() => { if ($('#cst')) custo(); }); custo();
  const co = PJ.verif(E.chave()).corrida; $('#uct').textContent = co ? `${co.arena}: ${num(co.dist / 10)} cm em ${num(co.t)} s, ${co.batidas} batida(s)` : 'nenhuma ainda';
  ligarBotao($('#dc'));
  $('#vf').onclick = async () => { const b = $('#vf'); b.disabled = true; b.textContent = 'Verificando…'; try { const [f, m2] = await Promise.all([import('./fabrica.js'), import('./mesa2.js')]); m2.verificar(); await f.verificarMalhas((i, n) => { b.textContent = `${i} de ${n}`; }); avisar('Verificação concluída.'); } catch (e) { avisar('A verificação parou: ' + e.message, 'er'); } if (b.isConnected) { b.disabled = false; b.textContent = 'Verificar agora'; semaforo(); } };
  ligarBarra(el, () => {}, () => comparar(fotos, el));
  const F = (n, extra = {}) => A.executar(a(), n, extra);
  $$('[data-p]', el).forEach(b => b.onclick = () => { const k = b.dataset.p; a().ultimaInteracao = performance.now(); if(k==='energia'){
    const ator=a(), carga=ator.estado.carregando, auto=R.doca&&ator.velMax;
    const botoes=R.energia.via.includes('removí')?[]:[[carga?'Desconectar':auto?'Ir à base':'Simular conexão manual','',()=>{
      ator.cancelar();ator.ocupado=true;
      const token=ator.token;
      const seguir=()=>{
        if(ator.token!==token||!ator.ocupado||E.tela!=='visao'||a()!==ator)return;
        enq();requestAnimationFrame(seguir);
      };
      seguir();
      (async()=>{
      try{
      if(carga){await ator.desencaixar();if(R.id==='moflin')ator.pos.set(0,0);}
      else if(auto){if(!await ator.encaixar())avisar('Encaixe interrompido','er')}
      else if(R.doca){ator.pos.set(R.doca.x,R.doca.z);ator.ang=0;ator.estado.carregando=true}
      else ator.estado.carregando=true;
      }catch(e){if(e.constructor.name!=='Cancelado')avisar(e.message,'er')}
      finally{if(ator.token===token){ator.ocupado=false;if(E.tela==='visao')enq()}}
      })();
    }]];
    janela({titulo:'Energia e recarga',html:`<h3>${esc(R.energia.via)}</h3><p>${esc(R.energia.circuito)}</p><p>${Math.round(100*ator.estado.bateria)}% · ${carga?'Carregando':'Em uso'}</p><p class="dica">Simulação de uma réplica. Circuito interno estimado.</p>`,botoes});
  }else if(k==='prato'){
    const at=a();at.cancelar();at.ocupado=true;
    const t=at.token;
    (async()=>{try{
      for(const alvo of [-180,180,0]){
        if(t!==at.token)return;
        at.j('giro_base',alvo);const j=R.juntas.giro_base;
        while(Math.abs(j.alvo-j.valor)>.01)await at.esperar(50,t);
      }
    }catch(err){if(err.constructor.name!=='Cancelado')avisar(err.message,'er')}
    finally{if(t===at.token)at.ocupado=false}})();
  }else if(k==='reagir')reagir(a()).catch(e=>{if(e.constructor.name!=='Cancelado')avisar(e.message,'er')});else if (k === 'acenar') acenar(a()).catch(() => {}); else if (k === 'expr') E.gaveta('emocoes'); else if (k === 'tudo') E.gaveta('capacidades'); else F(k); });
  $('#fc').onsubmit = e => { e.preventDefault(); const t = $('#tx').value.trim(); if (!t) return; $('#tx').value = ''; A.conversarCom(t); };
  const V = window.SpeechRecognition || window.webkitSpeechRecognition, mc = $('#mc'); let rec = null;
  if (!V) { mc.disabled = true; mc.style.opacity = 0.45; mc.title = 'O reconhecimento de fala não está disponível nesta janela. Escreva a frase.'; } else { mc.onpointerdown = () => { try { rec = new V(); rec.lang = 'pt-BR'; rec.onresult = e => { const t = e.results[0][0].transcript; $('#tx').value = ''; A.conversarCom(t); }; rec.onerror = e => avisar(e.error === 'not-allowed' ? 'O Windows não liberou o microfone para o programa.' : 'Não ouvi. O reconhecimento de fala do Windows precisa de internet.', 'at'); rec.onend = () => mc.classList.remove('on'); rec.start(); mc.classList.add('on'); } catch (e) { avisar('Microfone: ' + e.message, 'er'); } }; mc.onpointerup = mc.onpointerleave = () => { try { rec?.stop(); } catch { /* já parado */ } rec = null; }; }
  $$('[data-alt]', el).forEach(b => b.onclick = () => b.dataset.alt !== R.id && E.abrirCatalogo(b.dataset.alt));
  $('#vz').onclick = () => { $('#bVoz').click(); $('#vz').innerHTML = ic(A.vozLigada ? 'som' : 'mudo'); };
  const caixa = $('#ficha'), abre = (id, b) => { const o = $(id), aberto = !caixa.hidden && caixa.contains(o); $('#deposito').append($('#mexer'), $('#notas')); caixa.hidden = aberto; $('#mx').classList.toggle('on', !aberto && b === 'mx'); $('#nt').classList.toggle('on', !aberto && b === 'nt'); if (!aberto) caixa.append(o); }; $('#mx').onclick = () => abre('#mexer', 'mx'); $('#nt').onclick = () => abre('#notas', 'nt');
  $('#vs').onclick = () => E.snapshots(); $('#bm').onclick = janelaBOM; $('#uc').onclick = () => E.ir('m6'); if ($('#df')) $('#df').onclick = () => { const d = diferencas(pj); janela({ titulo: 'Original e sua cópia', html: d.length ? `<table class="tb"><thead><tr><th>Item</th><th>Original</th><th>Sua cópia</th></tr></thead><tbody>${d.map(x => `<tr>${x.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="vazio">Nada mudou ainda.</p>' }); };
  $('#ar').onclick = () => E.ir('m6'); $('#im').onclick = () => E.ir('fab'); $('#pr').onclick = () => E.preflight(); $('#pt').onclick = () => E.pararTudo(); $('#ed').onclick = () => pj ? E.ir('m1') : E.exigirEdicao(() => { E.ir('m1'); }, 'editar');
  E.rodape(pj ? 'editável' : 'cópia segura: modelo original protegido'); E.fotoCena = fotoCena;
  return () => { rec?.abort?.(); };
}
export function fotoCena(lado = 900) { const A = E.A, M = A.M; if (!ponte.visivel) return null; M.renderer.render(ponte.alternativa?.cena || M.cena, ponte.alternativa?.camera || M.camera); const s = M.renderer.domElement, k = Math.min(1, lado / s.width), c = document.createElement('canvas'); c.width = Math.round(s.width * k); c.height = Math.round(s.height * k); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); return { img: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height, max: 380 }; }
E.miniatura = async () => { const f = fotoCena(1200); if (!f) return null; const im = new Image(); im.src = f.img; await im.decode(); const s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256); return c.toDataURL('image/webp', 0.8); };
export function diferencas(p) {
  const R = PJ.robo(p.base), d = [], g = v => Math.round(v * 57.2958) + '°'; for (const [k, [a, b]] of Object.entries(p.limites || {})) { const J = R.juntas[k]; if (J && (Math.round(J.min * 57.2958) !== a || Math.round(J.max * 57.2958) !== b)) d.push(['Limite: ' + J.rotulo, `${g(J.min)} a ${g(J.max)}`, `${a}° a ${b}°`]); }
  for (const x of [...(p.extras || []), ...(p.sensores || [])]) d.push(['Componente', '—', x.nome]); if (p.carcaca?.usar) d.push(['Carcaça', 'original', `${p.carcaca.l} × ${p.carcaca.p} × ${p.carcaca.a} mm`]); if (p.programa?.blocos?.length) d.push(['Programa', '—', `${p.programa.nome || 'seu programa'}`]); if (p.nome) d.push(['Nome', R.nome, p.nome]); return d;
}
export function janelaBOM() {
  const j = janela({ titulo: 'Lista de materiais', grande: true, html: '<div id="bl"></div>', botoes: [['CSV', 's', () => { exportarCSV(); return false; }], ['JSON', 's', () => { exportarJSON(); return false; }], ['Manual em PDF', '', () => { manualPDF(); return false; }]] });
  const f = () => { const l = itens(), k = custos(l); $('#bl', j.el).innerHTML = `<div class="specs" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px"><div class="spec"><small>Itens</small><b>${l.reduce((s, x) => s + x.qtd, 0)}</b></div><div class="spec"><small>Ainda falta</small><b>${k.faltam} de ${l.length}</b></div><div class="spec"><small>Filamento (peça maciça)</small><b>${num(k.g, 0)} g${k.kg ? ' · ' + reais(k.fil) : ''}</b></div><div class="spec"><small>Comprados, com preço</small><b>${k.comPreco} de ${k.total} · ${reais(k.comprados)}</b></div></div><p class="dica">Os preços são seus: o programa não busca loja. O preço do filamento fica em Ajustes.</p>
    <table class="tb"><thead><tr><th>Tenho</th><th>Qtd</th><th>Peça</th><th>Especificação</th><th>Origem do dado</th><th class="n">R$ unitário</th></tr></thead><tbody>${l.map((x, i) => `<tr><td><input type="checkbox" data-t="${i}" ${x.tem ? 'checked' : ''} aria-label="Tenho"></td><td>${x.qtd}</td><td>${esc(x.nome)}</td><td>${esc(x.spec)}${x.material ? ' · ' + esc(x.material) : ''}</td><td><span class="tag ${x.proc === 'observada' ? 'ok' : 'at'}">${x.proc === 'observada' ? 'Observada' : 'Inferida'}</span></td><td class="n">${x.imp ? 'impressa' : `<input type="number" min="0" step="0.5" data-c="${i}" value="${x.preco || ''}" style="width:84px;padding:4px 7px" aria-label="Preço">`}</td></tr>`).join('')}</tbody></table>`;
    $$('[data-t]', j.el).forEach(b => b.onchange = () => { marcar(l[+b.dataset.t].chave, 'tem', b.checked); f(); }); $$('[data-c]', j.el).forEach(b => b.onchange = () => { marcar(l[+b.dataset.c].chave, 'preco', Math.max(0, +b.value || 0)); f(); }); }; f();
}
function comparar(fotos, el) {
  const c = $('#cmp'), b = $('[data-vb=foto]', el); if (!c.hidden) { c.hidden = true; b.classList.remove('on'); return; } let i = 0, op = 100, sobre = false; c.hidden = false; b.classList.add('on');
  const f = () => { const x = fotos[i]; c.style.cssText = sobre ? 'position:absolute;inset:0;z-index:1;pointer-events:none' : 'position:absolute;left:10px;top:60px;bottom:120px;width:42%;z-index:5'; c.innerHTML = sobre ? `<img src="${x.foto}" alt="Foto do original" style="width:100%;height:100%;object-fit:contain;opacity:${op / 100}"><div class="flut" style="left:10px;bottom:110px;pointer-events:auto"><label>Opacidade <input type="range" min="5" max="90" value="${op}" id="op"></label><button id="sb">Lado a lado</button></div>` : `<div class="pn" style="height:100%"><header>${esc(x.nome)}<span class="fila nq" style="gap:4px">${fotos.length > 1 ? `<button class="btn s mini" id="nx">Foto ${i + 1} de ${fotos.length}</button>` : ''}<button class="btn s mini" id="sb">Sobrepor</button></span></header><div style="flex:1;min-height:0;background:#0b121a;display:grid;place-items:center"><img src="${x.foto}" alt="Foto do original" style="max-width:100%;max-height:100%;object-fit:contain;min-height:0"></div><footer class="dica">Original: ${esc(x.fonte)}. O modelo está no mesmo ângulo.</footer></div>`;
    $('#sb').onclick = () => { sobre = !sobre; op = 50; f(); }; if ($('#nx')) $('#nx').onclick = () => { i = (i + 1) % fotos.length; vai(); f(); }; if ($('#op')) $('#op').oninput = e => { op = +e.target.value; $('img', c).style.opacity = op / 100; }; };
  const vai = () => { vista(fotos[i].modo, el); E.A.ator.ang = 0; E.A.enquadrar(fotos[i].vista); if (!sobre) { const M = E.A.M, d = M.camera.position.distanceTo(M.controles.target), r = new THREE.Vector3(1, 0, 0).applyQuaternion(M.camera.quaternion).multiplyScalar(-d * 0.22); M.camera.position.add(r); M.controles.target.add(r); M.controles.update(); } }; vai(); f();
}
