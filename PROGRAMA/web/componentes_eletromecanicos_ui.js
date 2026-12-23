import {defaults,importLegacy,validateComponent,addComponent,replaceCustom,auditAssembly,example,COMPONENT_SCHEMA} from '/nucleo/componentes_eletromecanicos.js';
import {CATALOGO} from '/nucleo/oficina_eletrica.js';
const $=id=>document.getElementById(id);
let catalog={...importLegacy(CATALOGO),...defaults()}, assembly=example(), selected='sim-dc', view=0;
const safe=(id,msg)=>$(id).textContent=String(msg);
const json=(x)=>JSON.stringify(x,null,2);
const colors={motor_dc:'#53afa7',motor_brushless:'#53afa7',motor_stepper:'#438aa1',servo:'#438aa1',gear:'#d6a65b',pulley:'#a17dcc',bearing:'#bcc9d1',joint:'#e09567',board:'#58a57b',sensor:'#73b8bd',pump:'#889fd0',cable:'#ae8cb8'};
function list(){
 $('catalog').replaceChildren();
 const filter=$('filter').value.toLowerCase(), cat=$('category').value;
 for(const c of Object.values(catalog).filter(c=>(!cat||c.category===cat)&&(c.id+' '+c.name).toLowerCase().includes(filter))){
  const b=document.createElement('button');b.className='card';b.textContent=c.name+' · '+c.confidence;b.dataset.id=c.id;b.setAttribute('aria-pressed',String(c.id===selected));
  b.onclick=()=>{selected=c.id;show();list()};const li=document.createElement('li');li.append(b);$('catalog').append(li);
 }
}
function show(){
 const c=catalog[selected];if(!c)return;$('component').value=json(c);
 safe('info','ID: '+c.id+'\nDimensões: '+c.dimensions_mm.map(x=>x===null?'?':x).join(' × ')+' mm\nMassa: '+(c.mass_g??'?')+' g\n'+c.source.note+'\n'+(c.source.url||''));
}
function draw(){
 const cv=$('viewport'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height,s=5;
 ctx.clearRect(0,0,W,H);ctx.strokeStyle='#23384a';
 for(let z=-80;z<=80;z+=10){const p=project([z,-80,0]),q=project([z,80,0]);line(p,q);const a=project([-80,z,0]),b=project([80,z,0]);line(a,b);}
 function project([x,y,z]){for(let i=0;i<view;i++)[x,y]=[-y,x];return [W/2+(x-y)*s*.75,H/2+(x+y)*s*.35-z*s*.9];}
 function line(p,q){ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();}
 function polygon(points,col){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#15202c';ctx.stroke();}
 for(const i of [...assembly.instances].sort((a,b)=>a.position_mm[0]+a.position_mm[1]-b.position_mm[0]-b.position_mm[1])){
  const c=catalog[i.component_id]; if(!c||c.dimensions_mm.some(x=>x===null))continue;
  let [x,y,z]=c.dimensions_mm.map(a=>a/2);if(i.rotation_quarters%2)[x,y]=[y,x];
  const [a,b,d]=i.position_mm;
  if(['cylinder','ring','gear'].includes(c.geometry)){
   const count=c.geometry==='gear'?Math.max(16,(c.spec.teeth||20)*4):32, top=[],bottom=[];
   for(let k=0;k<count;k++){const ang=2*Math.PI*k/count,rr=c.geometry==='gear'&&k%4<2?.86:1;top.push(project([a+x*rr*Math.cos(ang),b+y*rr*Math.sin(ang),d+z]));bottom.push(project([a+x*rr*Math.cos(ang),b+y*rr*Math.sin(ang),d-z]));}
   polygon(bottom,'#2c424e');for(let k=0;k<count;k++)polygon([bottom[k],bottom[(k+1)%count],top[(k+1)%count],top[k]],'#315261');
   polygon(top,colors[c.category]||'#687b8e');
  }else{
   const v=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]].map(([u,v,w])=>project([a+u,b+v,d+w]));
   polygon([v[0],v[1],v[5],v[4]],'#405464');polygon([v[1],v[2],v[6],v[5]],'#315261');polygon([v[4],v[5],v[6],v[7]],colors[c.category]||'#687b8e');
  }
  const pos=project([a,b,d+z]);ctx.fillStyle='#e9f2f7';ctx.font='12px system-ui';ctx.fillText(i.id,pos[0]+4,pos[1]-4);
 }
}
function render(){const report=auditAssembly(catalog,assembly);$('assembly').value=json(assembly);safe('audit',json(report));draw();return report;}
function action(fn){try{fn();safe('status','Atualizado · somente simulação virtual')}catch(e){safe('status',e.message)}}
function loadAssembly(){const n=JSON.parse($('assembly').value);auditAssembly(catalog,n);assembly=n;return n;}
function dl(name,data){const url=URL.createObjectURL(new Blob([json(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),100);}
for(const c of [...new Set(Object.values(catalog).map(x=>x.category))].sort()){$('category').append(new Option(c,c));}
$('filter').oninput=list;$('category').onchange=list;
$('new').onclick=()=>action(()=>{const c=structuredClone(catalog[selected]);c.id='custom-'+Date.now();c.name='Minha variante';c.confidence='user_declared';c.source={kind:'user',url:null,note:'Dados declarados pelo autor da variante; não verificados.'};c.legacy_ref=null;$('component').value=json(c);});
$('save').onclick=()=>action(()=>{const c=validateComponent(JSON.parse($('component').value));if(c.confidence!=='user_declared')throw Error('Crie uma variante própria primeiro');const next=Object.hasOwn(catalog,c.id)?replaceCustom(catalog,c):addComponent(catalog,c);catalog=next;selected=c.id;show();list();render();});
$('exportComponent').onclick=()=>action(()=>dl('componente-'+selected+'.json',validateComponent(JSON.parse($('component').value))));
$('rotate').onclick=()=>{view=(view+1)%4;draw();};$('reset').onclick=()=>{assembly=example();render();};
$('applyAssembly').onclick=()=>action(()=>{loadAssembly();render();});
$('add').onclick=()=>action(()=>{loadAssembly();const c=catalog[selected];if(c.dimensions_mm.some(x=>x===null))throw Error('Componente sem dimensões suficientes. Crie e preencha uma variante própria.');const i={id:'p'+Date.now(),component_id:selected,position_mm:['x','y','z'].map(id=>Number($(id).value)),rotation_quarters:Number($('rot').value)};const n={...assembly,instances:[...assembly.instances,i]};auditAssembly(catalog,n);assembly=n;render();});
$('export').onclick=()=>action(()=>{loadAssembly();dl('montagem-virtual.json',{...assembly,components:Object.values(catalog).filter(c=>assembly.instances.some(i=>i.component_id===c.id))});});
$('bom').onclick=()=>action(()=>{loadAssembly();dl('bom-virtual.json',auditAssembly(catalog,assembly));});
list();show();render();
