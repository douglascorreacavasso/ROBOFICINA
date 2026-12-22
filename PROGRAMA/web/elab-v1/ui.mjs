import {FIXTURE,solve,comparePlayback,benchSummary} from './lab.mjs';
const q=new URLSearchParams(location.search), desk=document.querySelector('#desk');
const add=(tag,text,parent=desk)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
const section=title=>{const p=add('section','');add('h2',title,p);return p;};
const names={'4':'M4 — Circuitos & Placas','5':'M5 — Programação & Comportamento',elab:'Projeto de Eletrônica — E-Lab'};
const page=Object.hasOwn(names,q.get('mesa'))?q.get('mesa'):'elab';
add('h1',names[page]);add('p','Bancada virtual demonstrativa. Não controla placas, firmware ou hardware e não orienta testes físicos.');
const project=section('Vínculo de projeto');
const id=q.get('id');
for(const a of document.querySelectorAll('nav a'))if(id&&/^[a-z0-9_-]{1,64}$/i.test(id)){const u=new URL(a.href);u.searchParams.set('id',id);a.href=u.href;}
const info=add('p','Projeto desconhecido',project);
if(id&&/^[a-z0-9_-]{1,64}$/i.test(id))import('../inspecao-v1/project.mjs').then(async m=>{const p=benchSummary(await m.projectSummary(id));info.textContent=p.name+' · revisão '+(p.revision??'desconhecida')+' · malha: '+p.mesh;}).catch(()=>{info.textContent='Dados do projeto indisponíveis. A fixture continua isolada.';});
if(page==='5'){
 const view=section('Linha do tempo virtual');
 const t=add('input','',view);t.type='range';t.min='0';t.max='2';t.value='0';t.setAttribute('aria-label','Passo da linha do tempo');
 const out=add('p','',view);out.setAttribute('aria-live','polite');
 const slots=['0 s · início · estado virtual ocioso','1 s · passo declarado · sinal visual do avatar','2 s · fim · retorna a ocioso'];
 const update=()=>{out.textContent=slots[Number(t.value)];};t.addEventListener('input',update);update();
 add('p','Evento observado: posição do cursor. Comportamento: roteiro sintético. Firmware, compilação e telemetria real: desconhecidos.',view);
}else{
 const work=section(page==='4'?'Esquemático, potência e validação básica':'Construir · calcular · comparar reprodução virtual');
 const controls={};
 for(const [k,title] of [['volts','Fonte virtual (V)'],['r1','R1 (Ω)'],['r2','R2 (Ω)']]){const l=add('label',title,work);const x=add('input','',l);x.type='number';x.value=FIXTURE[k];controls[k]=x;}
 const l=add('label','Cor do fio virtual',work), sw=add('select','',l);
 for(const v of ['ciano','ambar','violeta']){const o=add('option',v,sw);o.value=v;}
sw.value=FIXTURE.wire;
 const scheme=section('Diagrama virtual · V → R1 → nó → R2 → 0 V');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 480 70');svg.setAttribute('role','img');svg.setAttribute('aria-label','Dois resistores em série de uma fixture virtual');
 const line=document.createElementNS(svg.namespaceURI,'line');for(const [k,v] of Object.entries({x1:25,x2:455,y1:35,y2:35,'stroke-width':4}))line.setAttribute(k,v);svg.append(line);for(const x of [135,345]){const r=document.createElementNS(svg.namespaceURI,'rect');for(const [k,v] of Object.entries({x:x-26,y:24,width:52,height:22,fill:'#37516b',stroke:'#edf7ff'}))r.setAttribute(k,v);svg.append(r);}scheme.append(svg);
 const calc=add('button','Calcular fixture DC',work);const out=add('pre','Sem cálculo; SPICE não executado.',work);out.setAttribute('aria-live','polite');
 const read=()=>({kind:FIXTURE.kind,wire:sw.value,...Object.fromEntries(Object.entries(controls).map(([k,x])=>[k,x.valueAsNumber]))});
 const hue=()=>line.setAttribute('stroke',({ciano:'#57dff3',ambar:'#ffbf69',violeta:'#c6a8ff'})[sw.value]);sw.addEventListener('change',hue);hue();
 calc.onclick=()=>{out.textContent=JSON.stringify(solve(read()),null,2);};
 const qa=section('Comparação de reprodução sintética');
 const replay=add('button','Comparar amostra virtual divergente',qa);
 const result=add('p','Sem amostra',qa);result.setAttribute('aria-live','polite');
 replay.onclick=()=>{const c=read();const e=solve(c);result.textContent=JSON.stringify(comparePlayback(c,e.values?{source:'virtual-fixture-generated',nodeV:e.values.nodeV>.2?e.values.nodeV-.2:e.values.nodeV+.2}:null));};
 add('p','Foto externa, OCR, ScanPCB, SPICE, diagnóstico real e exportação PCB/Gerber não foram executados. Não há dados confirmados da placa do projeto.',qa);
}
