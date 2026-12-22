import {projectSummary} from '../inspecao-v1/project.mjs';
import {BED,FIXTURE,fixture,corners,layout,audit,stl} from './layout.mjs';
const $=id=>document.getElementById(id), ps=new URLSearchParams(location.search);
const id=ps.get('id')||'',project=projectSummary(id);
let items=[],selected='',check=null,audited=null;
function node(tag,t,cls){const x=document.createElement(tag);if(t!==undefined)x.textContent=t;if(cls)x.className=cls;return x}
function svg(tag,attrs,t){const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);if(t!==undefined)x.textContent=t;return x}
function row(dst,title,subtitle,cls=''){const d=node('div',undefined,'row '+cls);d.append(node('b',title),node('span',subtitle));dst.append(d);return d}
function button(dst,text,action,opt={}){const b=node('button',text);b.type='button';if(opt.id)b.id=opt.id;if(opt.active!==undefined)b.setAttribute('aria-pressed',String(opt.active));b.onclick=action;dst.append(b);return b}
function message(t){$('message').hidden=!t;$('message').textContent=t}
function invalidate(){$('approve').checked=false;audited=null;}
function active(){return items.find(x=>x.id===selected)}
function setPart(id){selected=id;render()}
function toggle(){
 if(items.length){items=[];selected='';message('Fixture fechada. Nenhum modelo do catálogo foi modificado.')}
 else{items=fixture();selected=items[0].id;message('Fixture autoral carregada, isolada do catálogo.')}
 invalidate();render();
}
function bed(){
 const b=$('bed');b.replaceChildren();
 b.append(svg('rect',{x:10,y:10,width:220,height:220,rx:4,fill:'#082a35',stroke:'#67aaa9'}));
 for(let k=0;k<=BED;k+=10){
  const m=k+10,stroke=k%50===0?'#427785':'#254c56';
  b.append(svg('path',{d:`M${m} 10v220M10 ${m}h220`,stroke,'stroke-width':k%50===0?.62:.28}));
  if(k%50===0)b.append(svg('text',{x:m+1,y:236,fill:'#b0ced3','font-size':4.2},String(k)));
 }
 b.append(svg('text',{x:10,y:7,fill:'#b0ced3','font-size':5.1},'PLANTA · X/Y, mm'));
 if(!items.length)b.append(svg('text',{x:120,y:120,fill:'#ffd087','font-size':6,'text-anchor':'middle'},'Abra a fixture geométrica autoral'));
 for(const p of items){const bad=check.outside.includes(p.id)||check.collisions.some(pair=>pair.includes(p.id));
   const poly=svg('polygon',{points:corners(p).map(([x,y])=>[x+10,y+10].join(',')).join(' '),fill:bad?'#a647426e':p.id===selected?'#65ddd568':'#409f9580',stroke:bad?'#ffaaa5':p.id===selected?'#c1fff3':'#65ddd5','stroke-width':p.id===selected?1.25:.7});
   poly.addEventListener('pointerdown',()=>setPart(p.id));b.append(poly);
   b.append(svg('text',{x:p.x+10,y:p.y+11,fill:'#ecfefa','font-size':5,'text-anchor':'middle'},p.id));
 }
}
function checks(){
 check=layout(items);
 const g=$('checks');g.replaceChildren();
 if(!items.length)row(g,'Aguardando fixture','Nenhuma peça de catálogo será exportada.','fail');
 else{
  row(g,'Limite do leito',check.outside.length?check.outside.join(', ')+' fora de 220 × 220 mm':'Todas as peças no leito',check.outside.length?'fail':'pass');
  row(g,'Contato / sobreposição',check.collisions.length?check.collisions.map(p=>p.join(' × ')).join(', '):'Nenhum contato 2D',check.collisions.length?'fail':'pass');
  row(g,'Topologia da entrada',audited?(audited.every(x=>x.ok)?'Aprovada para malha da fixture; '+audited.length+' componentes separados.':'Falha detectada pelo motor nativo'):'Não verificada para este arranjo.',audited?.every(x=>x.ok)?'pass':'');
 }
 const ready=!!items.length&&check.ok&&!!audited&&audited.every(x=>x.ok);
 $('approve').disabled=!ready;$('export-stl').disabled=$('export-json').disabled=!ready||!$('approve').checked;
 $('topology').disabled=$('restore').disabled=!items.length;
}
function controls(){
 const g=$('controls');g.replaceChildren();const p=active();if(!p)return;
 row(g,'Selecionada',p.label+' · '+p.w+' × '+p.d+' × '+p.h+' mm antes da escala.');
 for(const [key,title,min,max,step] of [['x','Posição X (mm)',0,220,.5],['y','Posição Y (mm)',0,220,.5],['rotation','Rotação visual (°)',-180,180,1],['scale','Escala uniforme (%)',50,150,1]]){
  const label=node('label',title),input=node('input');input.id='edit-'+key;input.type='number';input.min=min;input.max=max;input.step=step;input.value=key==='scale'?Math.round(p[key]*100):p[key];label.htmlFor=input.id;g.append(label,input);
  input.onchange=()=>{const v=input.valueAsNumber;if(!Number.isFinite(v)||v<min||v>max){input.value=key==='scale'?p[key]*100:p[key];message(title+' fora dos limites.');return;}
   p[key]=key==='scale'?v/100:v;invalidate();checks();bed();textTables();message('Arranjo alterado. Faça nova auditoria antes do download.');
  };
 }
}
function textTables(){
 const b=$('bom'),m=$('manual');b.replaceChildren(node('h2','BOM · origem e quantidade'));m.replaceChildren(node('h2','Manual de conferência'));
 if(!items.length)row(b,'BOM indisponível no registro atual','A lista não é inferida da imagem ou do nome do projeto.');
 else for(const p of items)row(b,p.label,'1 unidade · fixture autoral · escala '+Math.round(p.scale*100)+'%.');
 row(m,'1 · Seleção e arranjo','Selecione uma peça e ajuste posição, rotação e escala. Confirme limite e contato.');
 row(m,'2 · Auditoria','Execute a topologia nativa na geometria original deste arranjo e revise o relatório.');
 row(m,'3 · Download','A exportação é uma amostra geométrica. Perfil de material, suporte, impressão e montagem não foram validados.');
}
function render(){
 $('project').textContent=project?.nome||'Sem projeto de catálogo';$('origin').textContent=project?'Catálogo protegido · '+project.revision.slice(0,8):'Sessão de demonstração isolada';
 $('return').href='../inspecao-v1/'+(project?'?id='+encodeURIComponent(id):'');
 const b=$('parts');b.replaceChildren();button(b,items.length?'Fechar fixture':'Abrir fixture autoral',toggle,{id:'fixture',active:!!items.length});
 for(const p of items)button(b,p.label,()=>setPart(p.id),{id:'part-'+p.id,active:selected===p.id});
 $('stage-note').textContent=items.length?'Fixture autoral independente · não é o robô do catálogo':'Modo inspeção · sem autorização de exportação do catálogo';
 controls();checks();bed();textTables();
}
function safeExport(){
 if(!items.length||!layout(items).ok||!audited?.every(x=>x.ok)||!$('approve').checked)throw Error('Revise o arranjo e confirme a exportação.');
}
function download(data,type,name){const u=URL.createObjectURL(new Blob([data],{type})),a=node('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('approve').onchange=checks;
$('restore').onclick=()=>{items=fixture();selected=items[0].id;invalidate();render();message('Arranjo autoral padrão restaurado.')};
$('topology').onclick=async()=>{
 const button=$('topology'),snapshot=JSON.stringify(items);button.disabled=true;message('Executando auditoria nativa local…');
 try{const native=await import('../malha_topologia_v5.js');if(snapshot!==JSON.stringify(items))return;
 audited=audit(items,native);message('Topologia de entrada conferida. Nenhum arquivo original foi alterado.');}
 catch(e){audited=null;message('Motor nativo indisponível. Exportação bloqueada.');}
 finally{checks()}
};
$('export-stl').onclick=()=>{try{safeExport();download(stl(items),'model/stl','rf-lab-fixture-220.stl');message('STL geométrico exportado; nenhum comando enviado.')}catch(e){message(e.message)}};
$('export-json').onclick=()=>{try{safeExport();download(JSON.stringify({schema:FIXTURE,origin:'fixture-autoral',bed_mm:[220,220],units:'mm',parts:items.map(x=>({...x,quantity:1})),topology:audited,manual:['Posicionar dentro do leito e sem contato','Auditar geometria','Revisar impressão fora desta bancada, se aplicável'],not_validated:['material','suporte','impressão','resistência']},null,2),'application/json','rf-lab-bom-manual.json');message('BOM e manual da fixture exportados.')}catch(e){message(e.message)}};
render();
