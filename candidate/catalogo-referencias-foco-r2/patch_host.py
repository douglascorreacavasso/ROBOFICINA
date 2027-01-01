"""Review-only transformations. Caller supplies exact authorized host bytes and hashes."""
import hashlib,re
class Refused(ValueError):pass
def sha(data):return hashlib.sha256(data).hexdigest()
def one(t,a,b):
 if t.count(a)!=1:raise Refused('host anchor missing or ambiguous: '+a[:60])
 return t.replace(a,b,1)
def decode(data,expected):
 if not re.fullmatch('[a-f0-9]{64}',expected) or sha(data)!=expected:raise Refused('host preimage changed')
 nl='\r\n' if b'\r\n' in data else '\n'
 return data.decode('utf-8').replace('\r\n','\n'),nl
def encode(t,nl):return t.replace('\n',nl).encode('utf-8')
def patch_hub(data,expected):
 t,nl=decode(data,expected)
 t=one(t,"import { abrir as abrirAcervo } from './acervo_robodk.js';","import {lerReferencias,buscarReferencias,anexarReferencias} from './catalogo-referencias-integradas.mjs';")
 t=one(t,"['meus', 'Meus Projetos'], ['replica'","['meus', 'Meus Projetos'], ['referencias', 'Referências'], ['replica'")
 t=one(t,'<button id="acervo-atalho" class="btn s mini" hidden></button>','')
 t=one(t,'<section id="hub-acervo" aria-label="Referencias externas verificadas" style="margin-top:24px"></section>','')
 a=t.index('  let painelAcervo = null;');b=t.index('  const conta = g =>',a)
 if t.count('  let painelAcervo = null;')!=1:raise Refused('legacy acervo block')
 t=t[:a]+"  const pr=await lerReferencias(api,[...PJ.indice.projetos.map(p=>p.id),...PJ.CATALOGO.map(c=>c.id)]);\n"+t[b:]
 t=one(t,"g === 'todos' ? n + PJ.indice.projetos.length + (painelAcervo?.count || 0) :","g === 'todos' ? n + PJ.indice.projetos.length + pr.rows.length : g === 'referencias' ? pr.rows.length :")
 t=one(t,"meus: 'Meus Projetos', replica:","meus: 'Meus Projetos', referencias: 'Referências', replica:")
 t=one(t,"cat = F.grupo === 'meus' ? [] : selecionarPrincipais","cat = ['meus','referencias'].includes(F.grupo) ? [] : selecionarPrincipais")
 t=one(t,"    $('#qt').textContent = it.length + (it.length === 1 ? ' cartão' : ' cartões');\n    areaAcervo.hidden = F.grupo !== 'todos';\n    if(buscaAcervo !== F.busca){ buscaAcervo = F.busca; painelAcervo?.setQuery(F.busca); } const med",
   "    const refs=buscarReferencias(pr,F.busca,F.grupo,Boolean(F.placa||F.servos||F.loco));\n    $('#qt').textContent=(it.length+refs.length)+' resultados · '+refs.length+' referências'+(!pr.available?' · acervo indisponível':pr.conflicts.length?' · '+pr.conflicts.length+' conflitos em revisão':'');\n    const med")
 t=one(t,"$('#ls').innerHTML = !it.length ?","$('#ls').innerHTML = !it.length && refs.length ? (F.tabela ? '<div class=\"pn\"><table class=\"tb cl\"><thead><tr><th>Nome</th><th>Tipo</th><th>Formato</th><th colspan=\"5\">Consulta</th></tr></thead><tbody></tbody></table></div>' : '<div class=\"cartoes\"></div>') : !it.length ?")
 # Append only AFTER legacy card context menu bindings; refs never get editable actions.
 target="  };\n\n  const opcoes ="
 t=one(t,target,"    anexarReferencias($('#ls'),refs,F.tabela,janela,miniaturasN10);\n"+target)
 return encode(t,nl)
def patch_import(data,expected):
 t,nl=decode(data,expected)
 anchor="import { E } from './nucleo.js';"
 t=one(t,anchor,anchor+"\nimport {selecionarFoco,confirmarLimites,verificarBytes} from './foco-estudo.mjs';\nimport {LOCAL_FOCUS_PLANS} from './foco-estudo-local.mjs';")
 t=one(t,"  const I = p.importado, R = novoRobo(","  const I = p.importado, foco=selecionarFoco(p,LOCAL_FOCUS_PLANS), lista=foco?[foco.mesh]:I.malhas, R = novoRobo(")
 t=one(t,"passos: I.malhas.map(m =>","passos: lista.map(m =>")
 t=one(t,"const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(lerSTL(await r.arrayBuffer()), 3)); g.computeVertexNormals(); return g;",
   "const bytes=await r.arrayBuffer(); if(foco)await verificarBytes(bytes,foco); const pos=lerSTL(bytes); if(foco)confirmarLimites(pos,foco); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;")
 t=one(t,"} else for (const [i, m] of I.malhas.entries()) { const g = await geo(m), o = malha(g, m.cor), gr = new THREE.Group(); if (I.zParaCima) o.rotation.x = -Math.PI / 2; gr.add(o); const an = i / I.malhas.length * 6.283;",
   "} else for (const [i, m] of lista.entries()) { const g = await geo(m), o = malha(g, m.cor), gr = new THREE.Group(); if (I.zParaCima) o.rotation.x = -Math.PI / 2; if(foco)o.scale.setScalar(foco.scale); gr.add(o); const an = i / lista.length * 6.283;")
 t=one(t,"explode: I.malhas.length > 1 ?", "explode: lista.length > 1 ?")
 t=one(t,"Object.assign(R.medidas, { l: Math.round(s.x), p: Math.round(s.z), a: Math.round(s.y) }); }\n  return R;",
   "Object.assign(R.medidas, { l: Math.round(s.x), p: Math.round(s.z), a: Math.round(s.y) }); if(foco){if(Math.abs(s.y-foco.heightMm)>0.005)throw Error('Foco HOLD: altura de cena divergente'); R.focoEstudo={heightMm:foco.heightMm,excluded:foco.excluded,sourceUnit:foco.sourceUnit,mechanicalVerified:false,electronicsVerified:false,manufacture:false}; R.evidencia={...(R.evidencia||{}),fabricacao:false,atuacao:false,geometria:'estudo_focado'}; R.medidas.fonte='escala declarada pelo usuário; unidade original desconhecida'; R.resumo='Vista única de estudo estático: fontes restantes preservadas. Sem montagem, impressão, juntas ou circuito validados.';} }\n  return R;")
 return encode(t,nl)
def patch_visao(data,expected):
 t,nl=decode(data,expected)
 anchor="import { ponte } from './ponte.js';"
 t=one(t,anchor,anchor+"\nimport {habilitarOrbitEstudo} from './foco-estudo.mjs';")
 t=one(t,"enq(); requestAnimationFrame(() => requestAnimationFrame(enq)); A.esperarModelos().then(() => { if (E.tela === 'visao') enq(); }); ponte.toque = true;",
   "const focoEstudo=habilitarOrbitEstudo({ponte,A,R,raiz:el,abrirScanner:()=>E.ir('scanner')}); enq(); if(!focoEstudo){requestAnimationFrame(() => requestAnimationFrame(enq)); A.esperarModelos().then(() => { if (E.tela === 'visao') enq(); }); ponte.toque = true;}")
 return encode(t,nl)
