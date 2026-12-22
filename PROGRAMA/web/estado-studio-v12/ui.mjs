import {sourceSummary,create,projects,change,diff} from './state.mjs';
const model=new URLSearchParams(location.search).get('id'),src=sourceSummary(model),app=document.querySelector('#state'),storage=localStorage;
const e=(type,text,parent=app,cls='')=>{const x=document.createElement(type);x.textContent=text;x.className=cls;parent.append(x);return x};
const action=(text,parent,fn)=>{const b=e('button',text,parent,'primary');b.onclick=fn;return b};
function field(label,val,parent,type='input'){const l=e('label',label,parent),x=e(type,'',l);x.value=val;return x}
function status(x,value){x.textContent=value;x.setAttribute('role','status')}
function render(selected){
 app.replaceChildren();
 if(!src){e('h1','Origem não verificada');return}
 document.querySelector('#return').href='../inspecao-v1/?id='+encodeURIComponent(src.id);
 const hero=e('section','',app,'hero');e('span','DADOS ORIGINAIS EM LEITURA',hero,'kicker');e('h1',src.name,hero);e('p','Revisão da fonte '+src.revision.slice(0,8)+' · sem cópia de malha, textura ou firmware',hero);
 const w=e('section','',app,'workspace'),left=e('section','',w,'panel'),right=e('section','',w,'panel');
 e('h2','BOM-mãe: origem e lacunas',left);
 e('p','Lista de fabricação: não verificada. Itens virtuais parciais não são lista para compra.',left);
 if(src.bom){const list=e('ul','',left);for(const r of src.bom)e('li',r.name+' × '+r.quantity+' · '+r.path,list)}else e('p','Não há itens de origem conferidos para esta variante.',left);
 e('h3','Provas observadas',left);
 for(const p of src.proof)e('p',p.label+' · '+p.scope+' · '+p.notes,left);
 if(!src.proof.length)e('p','Sem provas catalogadas.',left);
 e('h2','Remix editável local',right);
 e('p','Edite planos, notas e sua própria lista de materiais. Não é um editor CAD. Limite de 20 versões por remix.',right);
 const result=e('p','',right);let all;
 try{all=projects(storage).filter(x=>x.model===model)}catch{status(result,'Histórico inválido ou indisponível; nada foi sobrescrito.');return}
 const run=fn=>{try{const p=fn();render(p.id)}catch(err){status(result,err.message)}};
 action('Criar remix versionado',right,()=>run(()=>create(storage,model,src.name.slice(0,64)+' — Remix',crypto.randomUUID())));
 for(const p of all)action(p.history.at(-1).data.name,right,()=>render(p.id));
 const p=all.find(x=>x.id===selected)||all.at(-1);if(!p)return;
 const head=p.history.at(-1);e('h3','Revisão '+head.number,right);
 const name=field('Nome do remix',head.data.name,right),notes=field('Notas próprias',head.data.notes,right,'textarea');
 const rows=field('BOM própria: uma linha por item, no formato quantidade;nome',head.data.rows.map(r=>r.quantity+';'+r.name).join('\n'),right,'textarea');
 action('Salvar snapshot',right,()=>run(()=>change(storage,p.id,head.number,{name:name.value,notes:notes.value,rows:rows.value.trim()?rows.value.trim().split('\n').map(s=>{const j=s.indexOf(';');return {quantity:/^\d+$/.test(s.slice(0,j))?Number(s.slice(0,j)):0,name:s.slice(j+1)}}):[]})));
 const l=e('label','Comparar com revisão',right),select=e('select','',l);
 for(const r of p.history){const o=e('option','Revisão '+r.number+' · '+r.kind,select);o.value=r.number}
 const details=e('pre','',right);details.style.whiteSpace='pre-wrap';
 const compare=()=>{const old=p.history.find(r=>r.number===Number(select.value));details.textContent=JSON.stringify(diff(old.data,head.data),null,2)};
 select.onchange=compare;compare();
 action('Restaurar como nova revisão',right,()=>run(()=>change(storage,p.id,head.number,null,Number(select.value))));
}
render();
