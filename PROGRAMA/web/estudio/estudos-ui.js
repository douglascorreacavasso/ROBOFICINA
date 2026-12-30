// Tela livre nativa. Documentação consultiva e inventários privados, sem hardware.
import {REFERENCIAS} from './estudos-referencias.js';
import {montarLabMecanico} from './lab-mecanico.js';
import {catalogo,validar,vazio,SLOT,unir,desafio,conjunto,inspecionarArquivo,dimensoes,MAX_PREVIEW_TRI} from './estudos-core.js';
import {api,avisar,novoId,salvar} from './base.js';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n};
function link(t,url){const a=node('a',t);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
const lista=(xs)=>{const ul=node('ul');xs.forEach(v=>ul.append(node('li',v)));return ul};
const button=(t)=>{const b=node('button',t,'btn');b.type='button';return b};
const file=(accept,multiple=false)=>{const i=node('input');i.type='file';i.accept=accept;i.multiple=multiple;return i};
const txt=(label)=>{const i=node('input');i.placeholder=label;i.setAttribute('aria-label',label);return i};
let tick=0;
export async function abrir(el){
  const session=++tick,refs=catalogo(REFERENCIAS),guard=()=>session===tick,stop=()=>{if(guard())tick++};
  el.textContent='';
  el.append(node('h2','Estudos — referências, geometria e mecanismos'));
  el.append(node('p','As fichas são referências documentais. Malhas não comprovam juntas, motores, circuitos, montagem, impressão ou marcha. Nenhuma atividade de hardware é iniciada.'));
  const msg=node('p');msg.setAttribute('role','status');el.append(msg);
  montarLabMecanico(el,guard);
  let estado=vazio(),ok=false;
  try{const r=await api('/api/estado/ler',{slot:SLOT});estado=r.estado===null||r.estado===undefined?vazio():validar(r.estado);ok=true}catch(e){msg.textContent='Dados privados indisponíveis: gravação bloqueada.'}
  if(!guard())return stop;
  const filtro=txt('Buscar referências por nome / tipo / fonte'),sel=node('select');sel.setAttribute('aria-label','Grupo');for(const g of ['Todos',...new Set(refs.map(x=>x.grupo))]){const o=node('option',g);o.value=g;sel.append(o)}
  const cards=node('div');cards.style.cssText='display:grid;gap:8px';
  const render=()=>{cards.textContent='';const q=filtro.value.toLocaleLowerCase('pt-BR');for(const r of refs.filter(x=>(sel.value==='Todos'||x.grupo===sel.value)&&[x.nome,x.grupo,x.origem,x.mecanica].join(' ').toLocaleLowerCase('pt-BR').includes(q))){
    const d=node('details',null,'cartao');d.style.cssText='padding:12px;border:1px solid #7778;border-radius:8px';d.append(node('summary',r.nome+' — '+r.grupo),node('p','Origem: '+r.origem),node('p','Licença/limites: '+r.licenca),node('p','Geometria: '+r.geometria),node('p','Mecânica: '+r.mecanica),node('p','Eletrônica/controle: '+r.eletrica),node('h4','Pendências antes de promover projeto'),lista(r.lacunas),node('h4','Desafios de motores e validação'),lista(r.desafios));
    const a=node('ul');r.fontes.forEach((u,i)=>{const li=node('li');li.append(link('Fonte '+(i+1),u));a.append(li)});d.append(a);
    if(r.imagens.length){const a=node('ul');r.imagens.forEach((u,i)=>{const li=node('li');li.append(link('Imagem oficial '+(i+1)+' (externa)',u));a.append(li)});d.append(a)}
    const exp=button('Ver contrato de estudo');const p=node('pre');p.style.cssText='overflow:auto;max-width:100%;white-space:pre-wrap';p.hidden=true;exp.onclick=()=>{p.textContent=JSON.stringify(desafio(r),null,2);p.hidden=!p.hidden};d.append(exp,p);cards.append(d);
  }};
  filtro.oninput=sel.onchange=render;el.append(filtro,sel,cards);render();
  const priv=node('section');priv.append(node('h3','Inventário privado de conjuntos'));el.append(priv);
  const records=node('div');const show=()=>{records.textContent='';const all=estado.conjuntos;records.append(node('p',all.length+' conjunto(s), '+all.reduce((s,c)=>s+c.pecas.length,0)+' peças e '+all.reduce((s,c)=>s+c.triangulos,0).toLocaleString('pt-BR')+' triângulos. Originais permanecem privados.'));
    for(const x of all){const d=node('details');d.append(node('summary',x.nome+' — '+x.pecas.length+' peça(s)'),node('p','Referência: '+(x.referencia||'origem não associada')+' | '+x.licenca),node('p','Unidade: '+(x.unidade||'não confirmada')+' • montagem, juntas, motores e impressão não homologados.'),node('p','SHA do pacote: '+(x.shaPacote||'não aplicável')));const a=node('ul');for(const p of x.pecas){const b=dimensoes(p,x.unidade);a.append(node('li',p.nome+' · '+p.triangulos.toLocaleString('pt-BR')+' tri · '+b.dim.map(v=>v.toFixed(2)).join(' × ')+' '+b.unidade+' · SHA-256 '+p.sha256))};d.append(a);records.append(d)}
    if(estado.notas.length){records.append(node('h4','Projetos conceituais separados'),lista(estado.notas.map(x=>x.id+': '+x.texto)))}};
  priv.append(records);show();
  const importar=file('.json'),bImport=button('Registrar inventário privado validado');priv.append(node('p','Importe o JSON de inventário preparado pela auditoria. Nenhuma malha, arquivo compactado ou caminho privado é copiado para o catálogo público.'),importar,bImport);bImport.disabled=!ok;
  let busy=false;
  const persistir=async(n)=>{if(!ok||!guard())throw Error('gravação indisponível');await api('/api/estado/gravar',{slot:SLOT,estado:n});if(guard()){estado=n;show()}};
  bImport.onclick=async()=>{if(busy)return;busy=true;bImport.disabled=true;try{const f=importar.files[0];if(!f||f.size>4000000)throw Error('selecione JSON de inventário até 4 MB');const r=unir(estado,JSON.parse(await f.text()));await persistir(r.estado);msg.textContent='Inventário registrado: '+r.novas+' novos, '+r.existentes+' já existentes.'}catch(e){msg.textContent='Recusado: '+e.message}finally{busy=false;bImport.disabled=!ok}};
  const nome=txt('Nome do conjunto privado'),lic=txt('Licença / permissão confirmada ou pendente'),ref=node('select');ref.setAttribute('aria-label','Referência associada');for(const r of [{id:'',nome:'Sem correspondência confirmada'},...refs]){const o=node('option',r.nome);o.value=r.id;ref.append(o)}
  const unidade=node('select');unidade.setAttribute('aria-label','Unidade confirmada');for(const [k,t] of [['','Unidade não confirmada'],['mm','mm'],['cm','cm'],['m','m'],['pol','polegadas']]){const o=node('option',t);o.value=k;unidade.append(o)}
  const files=file('.stl',true),b=button('Verificar STL selecionados'),save=button('Registrar somente metadados'),open=button('Abrir como geometria de estudo');save.disabled=open.disabled=true;
  const check=node('pre');check.style.cssText='white-space:pre-wrap;overflow:auto';priv.append(node('h4','Inspeção multiparte'),node('p','Selecione apenas arquivos STL binários próprios/autorizados. Unidades podem ficar pendentes; abertura CAD exige unidade confirmada. O arranjo dos arquivos não é uma montagem verificada.'),nome,lic,ref,unidade,files,b,save,open,check);
  let staged=null,selecionados=[];
  const invalidate=()=>{staged=null;selecionados=[];save.disabled=open.disabled=true;check.textContent=''};for(const i of [files,nome,lic,ref,unidade])i.addEventListener('change',invalidate);
  b.onclick=async()=>{if(busy)return;busy=true;invalidate();b.disabled=true;try{
    const fs=[...files.files];if(!fs.length||fs.length>256||fs.reduce((s,f)=>s+f.size,0)>500000000)throw Error('selecione 1–256 STL, total até 500 MB');
    const ps=[];for(const f of fs){ps.push(await inspecionarArquivo(f));if(!guard())return}
    const r=conjunto({id:'estudo_'+novoId(),nome:nome.value,referencia:ref.value||null,origem:'arquivos selecionados pelo usuário',licenca:lic.value||'licença pendente: uso privado',unidade:unidade.value||null,pecas:ps});
    staged=r;selecionados=fs;check.textContent=r.pecas.length+' peças / '+r.triangulos.toLocaleString('pt-BR')+' triângulos. Nenhuma junta, motor ou material inferido.';save.disabled=!ok;open.disabled=!ok||!r.unidade||r.triangulos>MAX_PREVIEW_TRI;
  }catch(e){msg.textContent='Recusado: '+e.message}finally{busy=false;b.disabled=false}};
  save.onclick=async()=>{if(!staged||busy)return;busy=true;try{await persistir(unir(estado,{schema:estado.schema,conjuntos:[staged],notas:[]}).estado);msg.textContent='Metadados privados preservados.';save.disabled=true}catch(e){msg.textContent=e.message}finally{busy=false}};
  open.onclick=async()=>{if(!staged||busy||!staged.unidade||staged.triangulos>MAX_PREVIEW_TRI)return;busy=true;open.disabled=true;try{
    // A escolha explícita não homologa fabricação. O importador grava somente após preflight.
    const {importarEstudoSTL}=await import('./importar.js');await importarEstudoSTL(selecionados,staged);
  }catch(e){msg.textContent='Abertura recusada: '+e.message}finally{busy=false;if(guard())open.disabled=false}};
  b.disabled=!ok;return stop;
}
