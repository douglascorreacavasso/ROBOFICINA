import {catalog,projectSummary,remixOf} from './project.mjs';
const app=document.querySelector('#app'), key='roboficina.inspecao.v1.remixes';
function tag(type,text,parent=app,cls){const e=document.createElement(type);if(text)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e}
function link(parent,text,href,cls){const a=tag('a',text,parent,cls);a.href=href;return a}
function saved(){try{const x=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(x)?x.filter(r=>r?.schema==='roboficina.remix.v1').slice(-32):[]}catch{return []}}
function hub(){
 const hero=tag('section','',app,'hero');tag('span','HUB DE PROJETOS',hero,'kicker');tag('h1','Sua oficina começa aqui',hero);tag('p','Escolha um robô para inspecionar seu projeto original ou crie um remix independente.',hero);
 const label=tag('label','Buscar no catálogo');label.htmlFor='buscar';const field=tag('input');field.id='buscar';field.type='search';const g=tag('section','',app,'grid');
 const fill=()=>{g.replaceChildren();for(const m of catalog.filter(x=>x.nome.toLocaleLowerCase().includes(field.value.toLocaleLowerCase().trim())))link(g,m.nome,'?id='+encodeURIComponent(m.id),'card');if(!g.childElementCount)tag('p','Nenhum modelo encontrado.',g)};field.oninput=fill;fill();
 link(app,'Mapa de ferramentas e acesso clássico','../mapa-studio-v13/');
 tag('h2','Meus remixes locais');const s=tag('ul');for(const r of saved())tag('li',String(r.nome)+' · '+String(r.source?.id),s);if(!s.childElementCount)tag('li','Nenhum remix criado.',s);
}
function inspection(m){
 const hero=tag('section','',app,'hero');link(hero,'← Hub de Projetos','./');tag('h1',m.nome,hero);tag('p','Modo Inspeção · catálogo protegido · revisão '+m.revision.slice(0,8),hero);
 link(hero,'Mapa de ferramentas','../mapa-studio-v13/?id='+encodeURIComponent(m.id));
 const nav=tag('nav','',app,'steps');const names=['Corpo','Mecânica','Visão','Circuitos','Programação','Arena 3D','Fabricação'];
 for(const [i,name] of names.entries()){const path=i<3?'../inspecao-mesas-v1/index.html':(i===3||i===4)?'../elab-v1/index.html':i===5?'../arena-studio-v11/index.html':i===6?'../fabricacao-v11/index.html':null; if(path)link(nav,`${i+1} ${name}`,path+'?id='+encodeURIComponent(m.id)+'&mesa='+(i+1));else tag('span',`${i+1} ${name} · pendente`,nav,'disabled')}
 const w=tag('section','',app,'workspace'),stage=tag('article','',w,'stage'),side=tag('aside','',w,'panel');tag('h2','Palco do projeto',stage);
 tag('p','Vista montada completa, Raio-X, Explodido e Comparar foto não homologados nesta candidata.',stage);
 if(m.mesh){const canvas=tag('canvas','',stage);canvas.width=600;canvas.height=450;canvas.setAttribute('aria-label','Prévia rotativa somente da casca existente do BMO');const label=tag('p','Carregando prévia somente da casca…',stage);import('./preview.mjs').then(x=>x.preview(canvas,m.mesh,label)).catch(()=>{label.textContent='Prévia indisponível.'})}else tag('p','Prévia da malha ainda não ligada para esta variante.',stage);
 tag('h2','Visão geral do projeto',side);tag('p','BOM e quantidade de peças não verificadas.',side);tag('p',m.licence,side);
 link(side,'Abrir E-Lab virtual','../elab-v1/index.html?id='+encodeURIComponent(m.id)+'&mesa=elab');
 link(side,'BOM, estado e revisões','../estado-studio-v12/?id='+encodeURIComponent(m.id));
 const ul=tag('ul','',side,'gates');for(const g of m.gates)tag('li',g.name+' · '+g.status,ul);
 const form=tag('form','',side);const label=tag('label','Nome do remix',form);label.htmlFor='nome';const inp=tag('input','',form);inp.id='nome';inp.value=m.nome.slice(0,65)+' — Remix';inp.maxLength=80;inp.required=true;tag('button','Criar remix local',form,'primary');const msg=tag('p','Nada do projeto original será alterado.',side);msg.setAttribute('role','status');
 form.onsubmit=e=>{e.preventDefault();try {const items=saved();if(items.length>=32)throw new Error();const r=remixOf(m.id,inp.value,crypto.randomUUID());localStorage.setItem(key,JSON.stringify([...items,r]));msg.textContent='Remix criado: '+r.nome+' · '+r.id+' (metadados locais, sem cópia de malhas).'}catch{msg.textContent='Não foi possível gravar o remix local.'}};
}
const m=projectSummary(new URLSearchParams(location.search).get('id'));if(m)inspection(m);else hub();
