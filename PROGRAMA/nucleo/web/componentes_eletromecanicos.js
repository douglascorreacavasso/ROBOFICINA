/* Electromechanical catalog and virtual stationary assembly. Own code, no external assets. */
export const COMPONENT_SCHEMA='roboficina.component.v1';
const kinds=new Set(['shaft','bore','joint','cable','fluid','electric','mount']);
const categories=new Set(['motor_dc','motor_brushless','motor_stepper','servo','gear','pulley','cable','joint','bearing','transmission','valve','pump','sensor','board','mount','power']);
const num=(x,min=0,max=1e4)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const idOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(x);
const vec=(a,min,max)=>Array.isArray(a)&&a.length===3&&a.every(v=>num(v,min,max));
const axisOK=a=>vec(a,-1,1)&&a.filter(x=>Math.abs(x)===1).length===1&&a.filter(x=>x===0).length===2;
const nullableDimension=x=>x===null||num(x,0.01);
const clone=x=>structuredClone(x);
const keys=(o,allowed)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>allowed.includes(k));
function fail(m){throw Error(m);}
export function validateComponent(c){
 if(!keys(c,['schema','id','name','category','dimensions_mm','mass_g','ports','source','confidence','spec','geometry','legacy_ref'])||c.schema!==COMPONENT_SCHEMA||!idOK(c.id)||typeof c.name!=='string'||!c.name.trim()||c.name.length>100||!categories.has(c.category))fail('componente inválido');
 if(!Array.isArray(c.dimensions_mm)||c.dimensions_mm.length!==3||!c.dimensions_mm.every(nullableDimension)||!(c.mass_g===null||num(c.mass_g,0.001,1e6)))fail('dimensões/massa inválidas');
 if(!['manufacturer_partial','legacy_estimate','synthetic','user_declared'].includes(c.confidence)||!keys(c.source,['kind','url','note'])||typeof c.source.note!=='string'||c.source.note.length>500||!['manufacturer','legacy','author','user'].includes(c.source.kind))fail('origem inválida');
 if(c.source.url!==null&&(typeof c.source.url!=='string'||!/^https:\/\/[a-z0-9.-]+(?:\/[^\s]*)?$/i.test(c.source.url)))fail('URL inválida');
 if(c.confidence==='manufacturer_partial'&&(c.source.kind!=='manufacturer'||!c.source.url))fail('fonte do fabricante necessária');
 if(!(c.legacy_ref===null||typeof c.legacy_ref==='string'&&/^[a-z0-9_]+\.[a-z0-9_]+$/.test(c.legacy_ref)))fail('referencia anterior invalida');
 if(!['box','cylinder','ring','gear','cable'].includes(c.geometry))fail('geometria inválida');
 if(!keys(c.spec,['module_mm','teeth','pitch_diameter_mm','voltage_v','pin_count','shape','notes']))fail('spec inválida');
 for(const k of ['module_mm','pitch_diameter_mm','voltage_v'])if(k in c.spec&&!num(c.spec[k],.001,1e4))fail('spec numérica inválida');
 for(const k of ['teeth','pin_count'])if(k in c.spec&&(!Number.isInteger(c.spec[k])||!num(c.spec[k],1,1000)))fail('spec inteira inválida');
 if('shape'in c.spec&&typeof c.spec.shape!=='string')fail('shape inválida');
 if('notes'in c.spec&&typeof c.spec.notes!=='string')fail('notes inválidas');
 if(!Array.isArray(c.ports)||c.ports.length>32)fail('portas inválidas');const seen=new Set();
 for(const p of c.ports){
  if(!keys(p,['id','kind','position_mm','axis','diameter_mm','interface','certainty'])||!idOK(p.id)||seen.has(p.id)||!kinds.has(p.kind)||!axisOK(p.axis)||!(p.position_mm===null||vec(p.position_mm,-1e4,1e4))||!nullableDimension(p.diameter_mm)||!(p.interface===null||idOK(p.interface))||!['nominal','estimated','unknown'].includes(p.certainty))fail('porta inválida');
  seen.add(p.id);
 }
 return clone(c);
}
const port=(id,kind,position_mm,axis,diameter_mm=null,iface=null,certainty='estimated')=>({id,kind,position_mm,axis,diameter_mm,interface:iface,certainty});
const author={kind:'author',url:null,note:'Geometria e valores sintéticos de bancada; não são peça comprável nem projeto fabricável.'};
const mk=(id,name,category,d,m,ports,geometry='box',spec={},source=author,confidence='synthetic',legacy_ref=null)=>validateComponent({schema:COMPONENT_SCHEMA,id,name,category,dimensions_mm:d,mass_g:m,ports,geometry,spec,source,confidence,legacy_ref});
const p3=(id,kind,z,d=3,iface='round')=>port(id,kind,[0,0,z],[0,0,1],d,iface);
export function defaults(){
 const entries=[
 mk('sim-dc','Motor DC pequeno','motor_dc',[14,14,25],10,[p3('shaft','shaft',12.5),port('power','electric',null,[0,0,-1],null,'dc_pair')],'cylinder'),
 mk('sim-brushless','Motor brushless genérico — conceito','motor_brushless',[null,null,null],null,[port('rotor','shaft',null,[0,0,1],null,null,'unknown'),port('power','electric',null,[0,0,-1],null,null,'unknown')],'cylinder'),
 mk('sim-stepper','Motor de passo de mesa','motor_stepper',[28,28,20],25,[p3('shaft','shaft',10),port('power','electric',null,[0,0,-1],null,'stepper_pair')]),
 mk('sim-servo','Servo didático','servo',[24,12,28],9,[p3('shaft','shaft',14,null,'servo_spline')]),
 mk('sim-gear','Engrenagem didática 20 dentes','gear',[22,22,4],4,[p3('bore','bore',0,3.2)],'gear',{teeth:20,module_mm:1}),
 mk('sim-gear40','Engrenagem didática 40 dentes','gear',[42,42,4],7,[p3('bore','bore',0,3.2)],'gear',{teeth:40,module_mm:1}),
 mk('sim-pulley','Polia didática','pulley',[18,18,7],3,[p3('bore','bore',0,3.2),port('cable','cable',[9,0,0],[1,0,0],1,'cord')],'ring',{pitch_diameter_mm:16}),
 mk('sim-cable','Cabo flexível de bancada','cable',[40,1,1],1,[port('a','cable',[-20,0,0],[1,0,0],1,'cord'),port('b','cable',[20,0,0],[-1,0,0],1,'cord')],'cable'),
 mk('sim-hinge','Junta articulada de bancada','joint',[16,12,8],5,[p3('joint','joint',0,3,'pin_joint')]),
 mk('sim-bearing','Rolamento didático','bearing',[10,10,4],1.5,[p3('bore','bore',0,3.2)],'ring'),
 mk('sim-transmission','Acoplamento de transmissão','transmission',[12,12,16],5,[p3('in','bore',-8,3.2),p3('out','bore',8,3.2)],'cylinder'),
 mk('sim-valve','Válvula de bancada virtual','valve',[22,15,12],12,[port('fluid-in','fluid',[-11,0,0],[1,0,0],3,'tube'),port('fluid-out','fluid',[11,0,0],[-1,0,0],3,'tube')]),
 mk('sim-pump','Microbomba virtual (sem pressão/fluxo)','pump',[30,18,18],20,[port('fluid','fluid',[15,0,0],[1,0,0],3,'tube'),port('power','electric',null,[0,0,1],null,'dc_pair')]),
 mk('sim-sensor','Sensor genérico de bancada','sensor',[15,15,5],3,[port('signal','electric',null,[0,0,1],null,'signal')]),
 mk('sim-base','Bloco de montagem','mount',[30,30,5],8,[p3('mount','mount',2.5,null,'mount')]),
 mk('pololu-2365','Pololu 2365 — motorredutor DC','motor_dc',[10,12,25],9.5,[port('shaft','shaft',null,[0,0,1],3,'D','nominal')],'box',{notes:'Corpo nominal; comprimento total e posição de referência não confirmados.'},{kind:'manufacturer',url:'https://www.pololu.com/product/2365/specs',note:'Dados de tamanho/peso/eixo nominal do fabricante; nota do comprimento total diverge. Sem imagem/CAD.'},'manufacturer_partial','motor.n20_6v_300'),
 mk('towerpro-sg90','TowerPro SG90 analógico','servo',[23,12.2,29],9,[port('shaft','shaft',null,[0,0,1],null,'servo_spline','unknown')],'box',{notes:'Tabela dimensional alternativa diverge; envelope de montagem não validado.'},{kind:'manufacturer',url:'https://towerpro.com.tw/product/sg90-analog/',note:'Especificação nominal do corpo e massa; posição do spline não confirmada.'},'manufacturer_partial','servo.sg90'),
 mk('skf-w623','SKF W 623 — rolamento','bearing',[10,10,4],null,[port('bore','bore',null,[0,0,1],3,'round','nominal')],'ring',{}, {kind:'manufacturer',url:'https://www.skf.com/ca/en/products/rolling-bearings/ball-bearings/deep-groove-ball-bearings/productid-W%20623',note:'Diâmetros externo/interno e largura nominais; massa e origem geométrica não verificadas.'},'manufacturer_partial'),
 mk('arduino-nano','Arduino Nano clássico','board',[45,18,null],7,[port('signals','electric',null,[0,0,1],null,null,'unknown')],'box',{}, {kind:'manufacturer',url:'https://docs.arduino.cc/hardware/nano/',note:'Comprimento, largura e massa publicados; altura não confirmada.'},'manufacturer_partial','placa.nano')];
 return Object.fromEntries(entries.map(c=>[c.id,c]));
}
export function importLegacy(CATALOGO){
 const rows={};const map={motor:'motor_dc',servo:'servo',placa:'board',sensor:'sensor',driver:'board',roda:'transmission',bateria:'power'};
 for(const [group,cat] of Object.entries(map))for(const [id,v] of Object.entries(CATALOGO[group]||{})){
  if(id==='nenhum'||typeof v!=='object'||!v.nome)continue;
  const d=Array.isArray(v.dim)&&v.dim.length===3&&v.dim.every(x=>num(x,.01))?v.dim:[null,null,null];
  const c=mk('legacy-'+id,v.nome,cat,d,num(v.massa,.001,1e6)?v.massa:null,[],'box',{},
    {kind:'legacy',url:null,note:'Valores típicos do catálogo anterior, sem metrologia ou portas coordenadas.'},'legacy_estimate',group+'.'+id);
  rows[c.id]=c;
 }
 return rows;
}
export function addComponent(catalog,c){c=validateComponent(c);if(Object.hasOwn(catalog,c.id))fail('ID já existe; criar variante com novo ID');return {...catalog,[c.id]:c};}
export function replaceCustom(catalog,c){c=validateComponent(c);if(!Object.hasOwn(catalog,c.id)||catalog[c.id].confidence!=='user_declared'||c.confidence!=='user_declared')fail('somente variantes próprias podem ser editadas');return {...catalog,[c.id]:c};}
function rot(v,q){let [x,y,z]=v;for(let k=0;k<q;k++) [x,y]=[-y,x];return[x,y,z];}
function instance(catalog,i){
 if(!keys(i,['id','component_id','position_mm','rotation_quarters'])||!idOK(i.id)||!Object.hasOwn(catalog,i.component_id)||!vec(i.position_mm,-1e4,1e4)||![0,1,2,3].includes(i.rotation_quarters))fail('instância inválida');
 return {...i,c:catalog[i.component_id]};
}
function world(i,p){if(p.position_mm===null)return null;return {position:rot(p.position_mm,i.rotation_quarters).map((v,k)=>v+i.position_mm[k]),axis:rot(p.axis,i.rotation_quarters)};}
const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
export function compatible(a,pa,b,pb,tolerance_mm=.25){
 if(!num(tolerance_mm,0,5))fail('tolerância inválida');
 const p=a.c.ports.find(v=>v.id===pa),q=b.c.ports.find(v=>v.id===pb);
 if(!p||!q) return {status:'rejected',reason:'porta inexistente'};
 const pair=[p.kind,q.kind].sort().join('/');
 if(!['bore/shaft','joint/joint','cable/cable','fluid/fluid','mount/mount','electric/electric'].includes(pair))return{status:'rejected',reason:'tipos incompatíveis'};
 if(!p.interface||!q.interface)return{status:'unknown',reason:'interface não especificada'};
 if(p.interface!==q.interface)return{status:'rejected',reason:'interfaces diferentes'};
 if(pair==='electric/electric')return{status:'unknown',reason:'classe elétrica igual não valida pinagem/energia'};
 const A=world(a,p),B=world(b,q);if(!A||!B)return{status:'unknown',reason:'posição não medida'};
 if(Math.abs(A.axis.reduce((s,v,k)=>s+v*B.axis[k],0))!==1)return{status:'rejected',reason:'eixos não alinhados'};
 const offset=dist(A.position,B.position);if(offset>tolerance_mm)return{status:'rejected',reason:'centros afastados',offset_mm:offset};
 let clearance=null;
 if(pair==='bore/shaft'){if(p.diameter_mm===null||q.diameter_mm===null)return{status:'unknown',reason:'diâmetro não informado'};
   clearance=(p.kind==='bore'?p.diameter_mm-q.diameter_mm:q.diameter_mm-p.diameter_mm);
   if(clearance<0)return{status:'rejected',reason:'interferência nominal',clearance_mm:clearance};
 }else if(p.diameter_mm!==null&&q.diameter_mm!==null&&Math.abs(p.diameter_mm-q.diameter_mm)>tolerance_mm)return{status:'rejected',reason:'diâmetros incompatíveis'};
 return{status:'virtual_match',clearance_mm:clearance,offset_mm:offset,reason:'compatibilidade nominal CAD; tolerância física não certificada'};
}
function envelope(i){const d=i.c.dimensions_mm;if(d.some(x=>x===null))return null;const dims=i.rotation_quarters%2?[d[1],d[0],d[2]]:d;return {min:dims.map((x,k)=>i.position_mm[k]-x/2),max:dims.map((x,k)=>i.position_mm[k]+x/2)};}
export function auditAssembly(catalog,assembly){
 if(!assembly||assembly.schema!=='roboficina.assembly.v1'||!Array.isArray(assembly.instances)||assembly.instances.length>100||!Array.isArray(assembly.connections)||assembly.connections.length>200)fail('montagem inválida');
 const arr=assembly.instances.map(i=>instance(catalog,i)), m=new Map(arr.map(i=>[i.id,i]));if(m.size!==arr.length)fail('instâncias repetidas');
 const connections=assembly.connections.map(c=>{if(!keys(c,['a','pa','b','pb'])||!m.has(c.a)||!m.has(c.b)||c.a===c.b)fail('ligação inválida');return{...c,...compatible(m.get(c.a),c.pa,m.get(c.b),c.pb)};});
 const overlaps=[];let unknown_envelopes=0;
 for(let a=0;a<arr.length;a++){const A=envelope(arr[a]);if(!A){unknown_envelopes++;continue}for(let b=a+1;b<arr.length;b++){const B=envelope(arr[b]);if(!B)continue;const penetration=A.max.map((v,k)=>Math.min(v,B.max[k])-Math.max(A.min[k],B.min[k]));if(penetration.every(v=>v>1e-7))overlaps.push({a:arr[a].id,b:arr[b].id,penetration_mm:penetration});}}
 let knownMass=0,unknownMass=0;const bom={};
 for(const i of arr){if(i.c.mass_g===null)unknownMass++;else knownMass+=i.c.mass_g;const row=bom[i.component_id]??={id:i.component_id,name:i.c.name,mass_g:i.c.mass_g,count:0,confidence:i.c.confidence,source:i.c.source};row.count++;}
 return{schema:'roboficina.audit.v1',known_mass_g:knownMass,unknown_mass_count:unknownMass,total_mass_g:unknownMass?null:knownMass,unknown_envelopes,overlaps,connections,bom:Object.values(bom),status:'virtual_only',limits:'AABB candidato conservador, não calcula malha, cargas, forças ou fabricação.'};
}
export function transmissionPair(a,b){
 if(a.category==='gear'&&b.category==='gear'&&a.spec.module_mm===b.spec.module_mm&&num(a.spec.module_mm,.001)&&Number.isInteger(a.spec.teeth)&&Number.isInteger(b.spec.teeth)){
 return{kind:'gear_ratio_ideal',ratio:b.spec.teeth/a.spec.teeth,center_distance_mm:a.spec.module_mm*(a.spec.teeth+b.spec.teeth)/2,note:'cinemática nominal de mesa; sem torque/atrito'};}
 if(a.category==='pulley'&&b.category==='pulley'&&num(a.spec.pitch_diameter_mm,.001)&&num(b.spec.pitch_diameter_mm,.001))return{kind:'pulley_ratio_ideal',ratio:b.spec.pitch_diameter_mm/a.spec.pitch_diameter_mm,note:'sem escorregamento ou carga'};
 return{kind:'unknown',note:'geometria insuficiente ou incompatível'};
}
export function pecaMetadata(c){return{nome:c.name,categoria:c.category,spec:c.dimensions_mm.map(v=>v===null?'?':v).join(' × ')+' mm',imprimivel:false,fonte:c.source.url||c.source.note,obs:c.confidence};}
export function example(){
 return{schema:'roboficina.assembly.v1',instances:[{id:'motor',component_id:'sim-dc',position_mm:[0,0,0],rotation_quarters:0},{id:'gear',component_id:'sim-gear',position_mm:[0,0,12.5],rotation_quarters:0},{id:'bearing',component_id:'sim-bearing',position_mm:[30,0,0],rotation_quarters:0}],connections:[{a:'motor',pa:'shaft',b:'gear',pb:'bore'}]};
}

