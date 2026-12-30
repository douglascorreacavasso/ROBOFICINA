// Bancada própria, exclusivamente simulação: nunca chama hardware.
import * as C from './estacao-core.js';
let rascunho=null;
export async function abrir(el){
 const req=async(rota,d)=>{const r=await fetch('/api/estado/'+rota,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});if(!r.ok)throw Error('Falha no estado nativo');return r.json()};
 const slot='estacao_celula_v1', saved=await req('ler',{slot}), acervo=await req('ler',{slot:'acervo_robodk'}).catch(()=>({estado:null}));
 let s=rascunho|| (saved.estado?C.validar(saved.estado):C.novo()),sel='mundo',dirty=!!rascunho;
 const refs=acervo.estado?.fichas||[];
 const node=(tag,txt,cl)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cl)n.className=cl;return n};
 const button=(txt,fn,id)=>{const b=node('button',txt,'btn s');b.type='button';if(id)b.id=id;b.onclick=()=>{try{Promise.resolve(fn()).catch(e=>msg.textContent=e.message)}catch(e){msg.textContent=e.message}};return b};
 const input=(label,type='text')=>{const n=node('input');n.type=type;n.setAttribute('aria-label',label);return [node('label',label),n]};
 const pick=(label)=>{const n=node('select');n.setAttribute('aria-label',label);return [node('label',label),n]};
 const opts=(n,rows,selected)=>{n.replaceChildren();for(const [value,name] of rows){const o=node('option',name);o.value=value;n.append(o)}if(rows.some(r=>r[0]===selected))n.value=selected;};
 const root=node('section');root.id='estacao-celula';root.style.cssText='max-width:1350px;margin:auto;padding:12px;overflow:auto;max-height:82vh';
 const head=node('h2','Estação / Célula — simulação');const msg=node('p','Modelo esquemático, sem comunicação com robôs.');msg.id='station-msg';msg.setAttribute('role','status');
 const flex=node('div');flex.style.cssText='display:flex;gap:15px;flex-wrap:wrap;align-items:flex-start';
 const control=node('div');control.style.cssText='flex:1 1 350px';const right=node('div');right.style.cssText='flex:2 1 420px';
 const [ln,nome]=input('Nome'),[lt,tipo]=pick('Tipo'),[lp,pai]=pick('Referencial / pai'),[lx,x]=input('X local (mm)','number'),[ly,y]=input('Y local (mm)','number'),[lz,z]=input('Z local (mm)','number'),[lr,r]=input('Rotação Z (°)','number'),[lb,box]=input('Caixa de obstáculo X,Y,Z (mm)');
 const [lf,ref]=pick('Referência do acervo (opcional)'),[ls,selected]=pick('Item ativo'),[lattach,tcp]=pick('Ferramenta / TCP para anexar');
 const form=node('div');form.style.cssText='display:grid;grid-template-columns:minmax(125px,1fr) minmax(125px,1.5fr);gap:6px;align-items:center';
 for(const [a,b] of [[ls,selected],[ln,nome],[lt,tipo],[lp,pai],[lx,x],[ly,y],[lz,z],[lr,r],[lb,box],[lf,ref],[lattach,tcp]]){form.append(a,b);}
 const actions=node('div');actions.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:12px 0';
 const route=node('ol');route.id='station-route';const result=node('pre');result.id='station-result';result.style.whiteSpace='pre-wrap';
 const tree=node('ul');tree.id='station-tree';const plan=document.createElementNS('http://www.w3.org/2000/svg','svg');plan.id='station-plan';plan.setAttribute('viewBox','-550 -350 1100 700');plan.style.cssText='width:100%;height:350px;background:#101820;border:1px solid #7778';
 const svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
 const mark=(newState,text)=>{s=newState;rascunho=s;dirty=true;msg.textContent=text+' • não gravado';result.textContent='';render()};
 const selectedRef=()=>refs.find(f=>f.id===ref.value);
 const fields=()=>{const a={nome:nome.value.trim(),tipo:tipo.value,pai:pai.value,p:[x,y,z].map(n=>n.value===''?0:Number(n.value)),r:Number(r.value||0)};
 if(!a.nome)throw Error('Informe um nome.');if(box.value.trim()){a.caixa=box.value.split(',').map(Number);if(a.tipo!=='objeto')throw Error('Caixa apenas em objeto esquemático');}
 const f=selectedRef();if(f)a.referencia=C.referenciar(f);return a};
 const fill=()=>{const a=C.obter(s,sel);nome.value=a.nome;tipo.value=a.tipo;pai.value=a.pai||'mundo';[x.value,y.value,z.value]=a.p;r.value=a.r;box.value=a.caixa?.join(',')||'';ref.value=a.referencia?.id||''};
 const render=()=>{
 const a=C.obter(s,sel)||C.obter(s,'mundo');sel=a.id;opts(selected,s.itens.map(q=>[q.id,q.nome+' · '+q.tipo]),sel);opts(tipo,C.TIPOS.map(k=>[k,k]),a.tipo);opts(pai,s.itens.filter(q=>q.id!==sel).map(q=>[q.id,q.nome]),a.pai||'mundo');opts(tcp,s.itens.filter(q=>q.tipo==='ferramenta').map(q=>[q.id,q.nome]),tcp.value);opts(ref,[['','Nenhuma'],...refs.map(f=>[f.id,f.nome+' · '+f.grupo])],a.referencia?.id||'');fill();
 tree.replaceChildren();plan.replaceChildren(svg('path',{d:'M -550 0 H550 M0 -350 V350',stroke:'#555','stroke-width':2}));
 const ordered=s.itens.map(q=>({q,...C.pose(s,q.id)})), extent=Math.max(100,...ordered.flatMap(q=>[Math.abs(q.p[0]),Math.abs(q.p[1])])), sc=Math.min(1,310/extent);
 for(const o of ordered){const li=node('li',o.q.nome+' · '+o.q.tipo+' • mundo ['+o.p.map(v=>v.toFixed(1)).join(', ')+'] mm, Rz '+o.r.toFixed(1)+'°'+(o.q.referencia?' • referência consultiva':''));li.style.cursor='pointer';li.onclick=()=>{sel=o.q.id;render()};tree.append(li);
 const g=svg('g',{transform:'translate('+o.p[0]*sc+' '+(-o.p[1]*sc)+') rotate('+(-o.r)+')'});
 const color=o.q.id===sel?'#f4d14e':o.q.tipo==='alvo'?'#7ef7da':'#77b3e2';g.append(svg('rect',{x:-(o.q.caixa?.[0]||20)*sc/2,y:-(o.q.caixa?.[1]||20)*sc/2,width:(o.q.caixa?.[0]||20)*sc,height:(o.q.caixa?.[1]||20)*sc,fill:'none',stroke:color,'stroke-width':3}));g.onclick=()=>{sel=o.q.id;render()};plan.append(g);
 const label=svg('text',{x:o.p[0]*sc+8,y:-o.p[1]*sc-8,fill:color,'font-size':14});label.textContent=o.q.nome;plan.append(label);}
 const pts=s.trajetoria.map(id=>C.pose(s,id).p);if(pts.length>=2)plan.append(svg('polyline',{points:pts.map(p=>[p[0]*sc,-p[1]*sc].join(',')).join(' '),fill:'none',stroke:'#7ef7da','stroke-width':2,'stroke-dasharray':'7 4'}));
 route.replaceChildren();s.trajetoria.forEach((id,i)=>{const li=node('li',C.obter(s,id).nome);li.append(button('Remover passo',()=>mark(C.validar({...s,trajetoria:s.trajetoria.filter((_,j)=>i!==j)}),'Passo removido')));route.append(li)});
 };
 selected.onchange=()=>{sel=selected.value;render()};
 actions.append(button('Novo item',()=>{const d=fields();if(!d.pai)d.pai='mundo';const id=crypto.randomUUID();sel=id;mark(C.adicionar(s,{...d,id}),'Item criado')},'station-add'),button('Atualizar',()=>{const d=fields();d.caixa=d.caixa||null;d.referencia=d.referencia||null;mark(C.editar(s,sel,d),'Item atualizado')},'station-edit'),button('Reparentar mantendo pose',()=>mark(C.reparentar(s,sel,pai.value),'Referencial alterado'),'station-parent'),button('Remover item',()=>{if(!confirm('Remover somente o item selecionado? Filhos mantêm pose mundial.'))return;const q=C.remover(s,sel);sel='mundo';mark(q,'Item removido')},'station-delete'),button('Anexar objeto ao TCP',()=>mark(C.anexar(s,sel,tcp.value),'Objeto anexado'),'station-attach'),button('Soltar no mundo',()=>mark(C.reparentar(s,sel,'mundo'),'Objeto solto'),'station-detach'),button('Adicionar alvo à trajetória',()=>{if(C.obter(s,sel).tipo!=='alvo')throw Error('Selecione um alvo');mark(C.validar({...s,trajetoria:[...s.trajetoria,sel]}),'Alvo adicionado')},'station-target'),button('Simular trajetória',()=>{const sim=C.simular(s);result.textContent=JSON.stringify(sim,null,2)},'station-sim'),button('Gravar estação',async()=>{const q=await req('gravar',{slot,estado:s});if(!q.gravado)throw Error('Gravação não confirmada');dirty=false;rascunho=null;msg.textContent='Estação gravada no estado próprio do Roboficina.'},'station-save'));
 control.append(form,actions);right.append(node('h3','Planta XY esquemática (mm)'),plan,node('h3','Hierarquia e poses mundiais'),tree,node('h3','Trajetória ordenada'),route,result);flex.append(control,right);root.append(head,msg,node('p','Referências externas não são CAD de fabricação. A simulação testa somente segmentos pontuais contra caixas explícitas. Não gera comandos reais.'),flex);el.replaceChildren(root);render();
 const warn=e=>{if(dirty){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',warn);return ()=>removeEventListener('beforeunload',warn);
}
