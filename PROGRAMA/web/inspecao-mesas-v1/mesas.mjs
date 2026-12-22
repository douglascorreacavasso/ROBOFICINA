import { projectSummary } from '../inspecao-v1/project.mjs';
const $=id=>document.getElementById(id);
const ctx=$('canvas').getContext('2d');
const args=new URLSearchParams(location.search);
const id=args.get('id')||'';
const stage=Number(args.get('mesa'))>=1&&Number(args.get('mesa'))<=3&&Number.isInteger(Number(args.get('mesa')))?Number(args.get('mesa')):1;
const project=projectSummary(id);
const fixture={
 label:'RF-LAB · geometria inédita de demonstração',
 parts:[
 {id:'corpo',label:'Carcaça simples',p:[0,3,0],d:[96,117,61],color:'#3d8f83',origin:'Fixture autoral'},
 {id:'tela',label:'Face gráfica',p:[0,21,33],d:[65,48,6],color:'#162633',origin:'Fixture autoral'},
 {id:'olho-a',label:'Olho gráfico A',p:[-15,24,36.4],d:[8,12,2],color:'#87e5ce',origin:'Fixture autoral'},
 {id:'olho-b',label:'Olho gráfico B',p:[15,24,36.4],d:[8,12,2],color:'#87e5ce',origin:'Fixture autoral'},
 {id:'base-a',label:'Base A',p:[-28,-66,0],d:[28,20,50],color:'#39696d',origin:'Fixture autoral'},
 {id:'base-b',label:'Base B',p:[28,-66,0],d:[28,20,50],color:'#39696d',origin:'Fixture autoral'},
 {id:'braço-a',label:'Braço gráfico A',p:[-61,-2,5],d:[18,55,29],color:'#316571',origin:'Fixture autoral'},
 {id:'braço-b',label:'Braço gráfico B',p:[61,-2,5],d:[18,55,29],color:'#316571',origin:'Fixture autoral'},
 {id:'modulo',label:'Marcador de percepção',p:[0,50,25],d:[18,12,10],color:'#d9a75d',origin:'Fixture autoral'}],
 joints:[{id:'J1',label:'Braço gráfico A',p:[-48,12,5],parent:[0,10,0],min:-25,max:25},{id:'J2',label:'Braço gráfico B',p:[48,12,5],parent:[0,10,0],min:-25,max:25},{id:'J3',label:'Base A',p:[-28,-55,0],parent:[0,-42,0],min:-10,max:10},{id:'J4',label:'Base B',p:[28,-55,0],parent:[0,-42,0],min:-10,max:10}],
 sensors:[{id:'S1',label:'Cones de visão · marcador frontal',p:[0,50,25],axis:'front',angle:44,reach:82},{id:'S2',label:'Campo de proximidade · marcador base',p:[0,-50,28],axis:'ground',angle:28,reach:45}]
};
const descriptions={
 1:['Corpo e Carcaça','Inspecione a casca publicada, contagens, envelope e procedência sem editar o projeto.','Ferramentas CAD · inspeção','Inspetor CAD'],
 2:['Mecânica e Articulação','Observe a casca ou ligue os diagramas de juntas da fixture isolada.','Camadas mecânicas','Inspetor de articulação'],
 3:['Visão e Sensores','Consulte dados disponíveis; cones ilustrativos só na fixture, sem câmera ou leituras reais.','Biblioteca de percepção','Inspetor de sensor']
};
let mode='stage',data=null,audit=null,demo=args.get('demo')==='1',chosen='',view='isometrica',zoom=1,yaw=-.52,pitch=.22,explode=0,drag=null;
function n(tag,text,cls){const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a}
function addButton(p,label,fn,opts={}){const b=n('button',label);b.type='button';if(opts.id)b.id=opts.id;if(opts.disabled)b.disabled=true;if(opts.reason)b.title=opts.reason;if(opts.active!==undefined)b.setAttribute('aria-pressed',String(opts.active));b.onclick=fn;p.append(b);return b}
function row(p,title,desc){const d=n('div',undefined,'row');d.append(n('b',title),n('span',desc));p.append(d);return d}
function h(p,title){p.append(n('h3',title))}
function status(text){$('message').textContent=text;$('message').hidden=!text}
function activeURL(k){const q=new URLSearchParams({id,mesa:String(k)});if(demo)q.set('demo','1');return 'index.html?'+q}
function renderNav(){
 $('steps').replaceChildren();
 for(const [k,name] of [[1,'1 Corpo'],[2,'2 Mecânica'],[3,'3 Sensores']]){const a=n('a',name);a.href=activeURL(k);if(k===stage)a.setAttribute('aria-current','page');$('steps').append(a)}
 $('return').href='../inspecao-v1/'+(project?'?id='+encodeURIComponent(id):'');
}
function boundedResponse(path){
 const real=new URL(path,location.href),allowed=new URL('../modelos/bmo_oficial/corpo.visor.json',location.href);
 if(real.href!==allowed.href)throw Error('Não há malha local autorizada pelo contrato.');
 return fetch(real,{credentials:'omit',redirect:'error'});
}
async function meshLoad(){
 if(!project?.mesh)return;
 try{
  const r=await boundedResponse(project.mesh);
  if(!r.ok||!r.body)throw Error('Ativo do catálogo não está disponível localmente.');
  const rd=r.body.getReader(), td=new TextDecoder();let s='',count=0;
  for(;;){const v=await rd.read();if(v.done)break;count+=v.value.length;if(count>4500000){await rd.cancel();throw Error('Arquivo de malha além do orçamento.')}s+=td.decode(v.value,{stream:true})}s+=td.decode();
  const j=JSON.parse(s),topo=await import('../malha_topologia_v5.js');
  const g=topo.lerVisor(j); if(g.pos.length>600000||g.idx.length>420000)throw Error('Arquivo de malha além do orçamento.');
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<g.pos.length;i++){const v=g.pos[i];if(!Number.isFinite(v)||Math.abs(v)>1000000)throw Error('Vértice inválido.');lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)}
  for(const k of g.idx)if(k>=g.pos.length/3)throw Error('Triângulo com índice inválido.');
  data={...g,lo,hi,license:typeof j.fonte==='string'?j.fonte.slice(0,180):'Sem origem declarada.',topo};
  if(!demo)status('Casca lida. A montagem, encaixe e licença para redistribuição não foram homologados.');
 }catch(e){if(!demo)status('Casca indisponível: '+e.message)}
 render();
}
function toggleDemo(){
 demo=!demo;chosen='';mode='stage';explode=0;
 const u=new URL(location.href);if(demo)u.searchParams.set('demo','1');else u.searchParams.delete('demo');history.replaceState(null,'',u);
 status(demo?'Fixture isolada. Nenhum dado ou parte do catálogo foi usado nesse desenho.':'Retornou à inspeção do catálogo.');
 render();
}
function orientation(which){view=which;[yaw,pitch]={frente:[0,0],superior:[0,Math.PI/2],isometrica:[-.52,.22]}[which];draw();renderCube()}
function renderCube(){
 $('cube').replaceChildren();
 for(const [which,label] of [['frente','FRONTAL'],['superior','TOPO'],['isometrica','ISO']])
 addButton($('cube'),label,()=>orientation(which),{id:'view-'+which,active:view===which,disabled:!data&&!demo});
}
function tools(){
 const p=$('tools');p.replaceChildren();
 addButton(p,demo?'Voltar ao projeto':'Abrir fixture virtual',toggleDemo,{id:'fixture-toggle',active:demo});
 if(stage===1){
   addButton(p,'Envelope da carcaça',()=>{mode=mode==='bounds'?'stage':'bounds';render()},{id:'box-toggle',active:mode==='bounds',disabled:!data&&!demo});
   addButton(p,'Mapa de procedência',()=>{mode=mode==='origin'?'stage':'origin';render()},{id:'origin-toggle',active:mode==='origin',disabled:!data&&!demo});
   addButton(p,'Plano de corte',()=>{}, {disabled:true,reason:'Sólido e corte não comprovados nesta camada.'});
   addButton(p,'Editar sólido / fixadores',()=>{}, {disabled:true,reason:'Projeto protegido. Modo somente leitura.'});
 }else if(stage===2){
   for(const [k,label] of [['joints','Esqueleto de juntas'],['xray','Casca translúcida'],['exploded','Vista explodida']])
     addButton(p,label,()=>{mode=mode===k?'stage':k;render()},{id:k+'-toggle',active:mode===k,disabled:k==='xray'?!demo&&!data:!demo,reason:k!=='xray'&&!demo?'Eixos e montagem não atestados para o catálogo. Use a fixture.':''});
   addButton(p,'Colisão / torque / IK',()=>{}, {disabled:true,reason:'Nenhuma simulação física executada por esta tela.'});
 }else{
   addButton(p,'Cones declarados',()=>{mode=mode==='sensors'?'stage':'sensors';render()},{id:'cones-toggle',active:mode==='sensors',disabled:!demo,reason:!demo?'Não há pose de sensores atestada para o catálogo.':''});
   addButton(p,'Vista superior',()=>orientation('superior'),{disabled:!demo&&!data});
   addButton(p,'Câmera / raycast real',()=>{}, {disabled:true,reason:'Sem feed, obstáculos detectados ou medição por sensores.'});
 }
 const l=$('legend');l.replaceChildren(n('span','● Teal · destaque visual'),n('span','◇ Âmbar · pendência / origem'),n('span','▲ Coral · indisponível'));
}
function inspects(){
 const p=$('inspector');p.replaceChildren();
 h(p,'LEITURA E PROVENIÊNCIA');
 if(demo){row(p,'Fixture autoral isolada','Demonstra apenas os controles desta tela. Nenhum resultado de fabricação ou física.');}
 else if(project){row(p,project.nome,'Catálogo · revisão '+project.revision.slice(0,8));row(p,'Licença informada',data?.license||project.licence||'Não verificada');}
 else row(p,'Projeto não encontrado','Volte ao Hub ou abra a fixture virtual.');
 if(stage===1){
  h(p,'CARCAÇA E CONTAGENS');
  if(demo){row(p,'Dados da fixture',fixture.parts.length+' elementos gráficos.');const list=$('fixture-parts')||n('div');list.id='fixture-parts';p.append(list);for(const part of fixture.parts.slice(0,5))addButton(list,part.label,()=>{chosen=chosen===part.id?'':part.id;render()},{active:chosen===part.id});}
  else if(data){row(p,'Malha de visualização',data.pos.length/3+' vértices · '+data.idx.length/3+' triângulos');row(p,'Envelope X · Y · Z',data.hi.map((v,k)=>(v-data.lo[k]).toFixed(2)).join(' · ')+' unidades do ativo, escala física não atestada.');
   row(p,'Tipo de dado','Malha indexada, não sólido editável.');addButton(p,'Analisar topologia original',async event=>{const control=event.currentTarget;control.disabled=true;control.textContent='Analisando…';status('Auditoria local em memória; não modifique a malha.');await new Promise(requestAnimationFrame);try{audit=data.topo.repararMalha(data.pos,data.idx,{tolerancia:0,fecharTriangulosAte:0}).antes;status('Leitura do diagnóstico original. Não homologa impressão ou resistência.')}catch(e){status('Análise indisponível: '+e.message)}inspects()},{id:'run-topology'});
   if(audit){const d=row(p,'Topologia de entrada',audit.arestasAbertas+' arestas abertas · '+audit.arestasNaoManifold+' não-manifold · '+audit.degeneradas+' degeneradas · '+audit.componentes+' componentes');d.id='topology-result'}
  }else row(p,'Malha indisponível','Sem ativo confirmado para este modelo.');
  h(p,'PARÂMETROS E BOM');row(p,'Espessura, massa e fixadores','Não verificados. Sem recalcular a carcaça.');
 }else if(stage===2){
  h(p,'JUNTAS E LIMITES');
  if(demo){
   for(const j of fixture.joints)addButton(p,j.id+' · '+j.label,()=>{chosen=j.id;mode='joints';render()},{id:'joint-'+j.id,active:chosen===j.id});
   const j=fixture.joints.find(x=>x.id===chosen);if(j)row(p,j.id+' · Limites ilustrativos',j.min+'° a '+j.max+'° · não calibrados');
   const label=n('label','Afastamento visual (%)');const slide=n('input');slide.type='range';slide.min=0;slide.max=100;slide.value=explode;slide.id='explode';slide.oninput=()=>{explode=Number(slide.value);mode='exploded';draw()};label.append(slide);p.append(label);
  }else row(p,'Árvore cinemática indisponível','A casca não comprova articulação, torque, colisão ou centro de massa.');
  h(p,'VALIDAÇÃO');row(p,'Física não executada','Nenhum status de aprovação, carga, torque ou FPS físico.');
 }else{
  h(p,'SENSORES / VISÃO VIRTUAL');
  if(demo){
    for(const s of fixture.sensors)addButton(p,s.id+' · '+s.label,()=>{chosen=s.id;mode='sensors';render()},{id:'sensor-'+s.id,active:chosen===s.id});
    const sensor=fixture.sensors.find(x=>x.id===chosen);if(sensor)row(p,'Parâmetros da fixture',sensor.angle+'° · alcance de '+sensor.reach+' unidades de desenho. Sem medição.');
  }else row(p,'Dados de sensor indisponíveis','Sem posição, alcance, frustum ou auto-oclusão atestados.');
  h(p,'OBSERVAÇÃO');row(p,'Nada capturado','Nenhum acesso ao microfone, câmera ou dispositivo. O cone não comprova cobertura.');
 }
}
function render(){
 renderNav();const x=descriptions[stage];$('overline').textContent='INSPEÇÃO / MESA '+String(stage).padStart(2,'0');$('title').textContent=x[0];$('subtitle').textContent=x[1];$('tool-title').textContent=x[2];$('inspector-title').textContent=x[3];
 $('project').textContent=demo?fixture.label:(project?.nome||'Nenhum projeto');
 $('revision').textContent=demo?'Synthetic fixture · sem vínculo com catálogo':project?'Catálogo · '+project.revision.slice(0,8):'Somente leitura';
 $('stage-note').textContent=demo?'Forma e camadas sintéticas, nenhum resultado físico.':data?'Amostragem gráfica da malha publicada; não é montagem.':'Sem geometria atestada para mostrar.';
 const o=$('overlay');o.hidden=!!data||demo;o.replaceChildren();
 if(!o.hidden){o.append(n('h3',project?'Ativo indisponível nesta mesa':'Escolha um projeto'),n('p','A ausência de malha atestada não é evidência de que o modelo não existe. A fixture separada permite inspecionar os controles sem preencher lacunas com dados inventados.'));addButton(o,'Ver fixture virtual',toggleDemo,{id:'fixture-overlay'})}
 $('canvas-tag').textContent=demo?'FIXTURE AUTORAL · NÃO É O ROBÔ DO CATÁLOGO':data?'ATIVO EXISTENTE · PROJEÇÃO · SEM HOMOLOGAÇÃO':'SEM MALHA LOCAL CONFIRMADA';
 $('canvas').dataset.orbit=String(!!data||demo);
 tools();inspects();renderCube();draw();
}
const C=$('canvas'), W=C.width,H=C.height;
function screen(x,y,z,scale,center){
 x-=center[0];y-=center[1];z-=center[2];
 const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.sin(pitch),e=Math.cos(pitch),u=x*c-z*s,v=x*s+z*c;
 return [W/2+u*scale,H*.49-(y*e-v*d)*scale,y*d+v*e];
}
function stroke(points,color,width=1){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const q of points.slice(1))ctx.lineTo(q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function poly(points,fill,line,width=1){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const q of points.slice(1))ctx.lineTo(q[0],q[1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}}
function points(lo,hi){return [[lo[0],lo[1],lo[2]],[hi[0],lo[1],lo[2]],[hi[0],hi[1],lo[2]],[lo[0],hi[1],lo[2]],[lo[0],lo[1],hi[2]],[hi[0],lo[1],hi[2]],[hi[0],hi[1],hi[2]],[lo[0],hi[1],hi[2]]]}
const SQUARES=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]];
function draw(){
 const canvas=C,dim=data?data.hi.map((v,k)=>v-data.lo[k]):[148,154,72],shift=demo?[0,0,0]:data?data.hi.map((v,k)=>(v+data.lo[k])/2):[0,0,0],
 sc=Math.min(4,510/Math.max(...(demo?[150,172,92]:dim),1))*zoom;
 const sp=p=>screen(...p,sc,shift);
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#082b37');bg.addColorStop(1,'#031720');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.font='16px monospace';ctx.fillStyle='#87aeb5';ctx.fillText('ROBOFICINA / VISOR TÉCNICO',24,35);
 const span=demo?360:Math.max(...dim,1)*2,step=span/18,level=demo?-78:shift[1]-dim[1]/2-4;
 for(let i=-9;i<=9;i++){const t=i*step;stroke([sp([shift[0]+t,level,shift[2]-span/2]),sp([shift[0]+t,level,shift[2]+span/2])],'#16404b');stroke([sp([shift[0]-span/2,level,shift[2]+t]),sp([shift[0]+span/2,level,shift[2]+t])],'#16404b')}
 if(demo){
  const faces=[];
  for(const part of fixture.parts){
   const factor=mode==='exploded'?1+explode/90:1,p=part.p.map(x=>x*factor),d=part.d,cs=points(p.map((x,k)=>x-d[k]/2),p.map((x,k)=>x+d[k]/2)).map(sp);
   for(let k=0;k<SQUARES.length;k++){const f=SQUARES[k].map(i=>cs[i]);faces.push({f,z:f.reduce((s,q)=>s+q[2],0)/4,c:part.color,active:chosen===part.id,i:k})}
  }
  for(const v of faces.sort((a,b)=>a.z-b.z)){if(mode==='xray')ctx.globalAlpha=.35;poly(v.f,v.active?'#aef2e5':mode==='origin'?'#387e76':v.c,v.active?'#d8fff7':'#73bfaf',v.active?3:1);ctx.globalAlpha=1}
  if(stage===2&&(mode==='joints'||mode==='exploded'))for(const j of fixture.joints){
   const a=sp(j.p),b=sp(j.parent);stroke([a,b],'#63f2d5',3);ctx.beginPath();ctx.arc(a[0],a[1],chosen===j.id?9:6,0,Math.PI*2);ctx.fillStyle='#ffd087';ctx.fill();ctx.fillText(j.id,a[0]+10,a[1]-10);
  }
  if(stage===3&&mode==='sensors')for(const s of fixture.sensors){
   if(chosen&&s.id!==chosen)continue;const [x,y,z]=s.p,w=Math.tan(s.angle*Math.PI/360)*s.reach, p=s.axis==='front'?[[x-w,y-w*.65,z+s.reach],[x+w,y-w*.65,z+s.reach],[x+w,y+w*.65,z+s.reach],[x-w,y+w*.65,z+s.reach]]:[[x-w,y-s.reach,z-w],[x+w,y-s.reach,z-w],[x+w,y-s.reach,z+w],[x-w,y-s.reach,z+w]];
   poly(p.map(sp),'#48ddce32','#72f6e5',2);const a=sp(s.p);for(const q of p)stroke([a,sp(q)],'#72f6e5',2);ctx.fillStyle='#d5fff4';ctx.fillText(s.id+' / declaração',a[0]+14,a[1]-4);
  }
  if(mode==='bounds'){const b=points([-70,-76,-31],[70,62,38]).map(sp);for(const e of SQUARES)poly(e.map(i=>b[i]),null,'#ffd087',2);}
 }else if(data){
  const positions=data.pos;
  const skip=Math.max(1,Math.ceil(positions.length/3/18000)),pred=data.hi[2]-data.lo[2];
  for(let i=0;i<positions.length;i+=3*skip){const a=sp([positions[i],positions[i+1],positions[i+2]]);ctx.fillStyle=mode==='origin'?'#e7b875':a[2]>pred*.13?'#83eddb':a[2]>0?'#5cbfb7':'#397f8e';ctx.globalAlpha=mode==='xray'?.35:1;ctx.fillRect(a[0],a[1],2.05,2.05)}
  ctx.globalAlpha=1;
  if(mode==='bounds'){const b=points(data.lo,data.hi).map(sp);for(const e of SQUARES)poly(e.map(i=>b[i]),null,'#ffd087',2);}
 }
 ctx.fillStyle='#96bdc1';ctx.font='14px monospace';ctx.fillText('PROJEÇÃO / '+view.toUpperCase(),28,H-38);
}
$('fit').onclick=()=>{zoom=1;orientation('isometrica')};
$('zoom-in').onclick=()=>{zoom=Math.min(2.2,zoom+.15);draw()};
$('zoom-out').onclick=()=>{zoom=Math.max(.45,zoom-.15);draw()};
C.addEventListener('pointerdown',e=>{if(!data&&!demo)return;drag=[e.clientX,e.clientY];C.setPointerCapture(e.pointerId)});
C.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.53,Math.min(1.53,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];view='órbita';draw();renderCube()});
for(const k of ['pointerup','pointercancel','lostpointercapture'])C.addEventListener(k,()=>{drag=null});
render();meshLoad();
