/* Explicit, revision-bound geometry focus; no persistent edits, no fabrication or joint claim. */
const SHA=/^[a-f0-9]{64}$/;
const ID=/^[A-Za-z0-9_-]{1,100}$/;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const fail=s=>{throw Error('Foco de estudo HOLD: '+s);};
const roles=new Set(['principal','duplicate_translation','excluded_unrelated']);
export function selecionarFoco(project,plans=[]){
 const matches=plans.filter(x=>x?.projectId===project?.id);
 if(!matches.length)return null;if(matches.length!==1)fail('planos ambíguos');
 const plan=matches[0],I=project.importado;
 if(plan.schema!=='roboficina.study-focus/1'||!ID.test(project.id||'')||!I?.estudo||I.urdf||I.zParaCima!==true||!SHA.test(plan.packageSha||'')||I.proveniencia?.shaPacote!==plan.packageSha||plan.sourceUnit!=='unknown'||!Number.isFinite(plan.heightMm)||plan.heightMm<=0||plan.heightMm>2000)fail('identidade, revisão ou unidade alvo divergente');
 if(!Array.isArray(plan.rows)||!Array.isArray(I.malhas)||plan.rows.length!==I.malhas.length||!plan.rows.length||new Set(plan.rows.map(r=>r.sha)).size!==plan.rows.length||new Set(I.malhas.map(m=>m.shaOrigem)).size!==I.malhas.length)fail('inventário de fontes divergente');
 const source=new Map(I.malhas.map(m=>[m.shaOrigem,m]));
 for(const r of plan.rows){
  const m=source.get(r.sha);
  if(!SHA.test(r.sha||'')||!m||m.nome!==r.name||m.triangulos!==r.triangles||!Number.isInteger(r.bytes)||r.bytes!==84+r.triangles*50||!Number.isInteger(r.triangles)||r.triangles<=0||r.triangles>2000000||!roles.has(r.role)||!/^projetos\/malhas\/[A-Za-z0-9_-]+\.stl$/.test(m.arquivo||''))fail('fonte, formato ou papel divergente');
  if(r.role==='duplicate_translation'&&(!Number.isFinite(r.residual)||r.residual<0||r.residual>0.0001))fail('equivalência geométrica não comprovada');
 }
 const primary=plan.rows.filter(r=>r.role==='principal');
 if(primary.length!==1||primary[0].sha!==plan.principalSha||!vec(plan.principalBounds?.min)||!vec(plan.principalBounds?.max))fail('principal ou limites ambíguos');
 const extent=plan.principalBounds.max.map((v,i)=>v-plan.principalBounds.min[i]);
 if(extent.some(v=>!Number.isFinite(v)||v<=0))fail('limites degenerados');
 return {mesh:source.get(plan.principalSha),primary:primary[0],bounds:plan.principalBounds,scale:plan.heightMm/extent[2],heightMm:plan.heightMm,excluded:plan.rows.length-1,sourceUnit:'unknown',mechanicalVerified:false,electronicsVerified:false,manufacture:false};
}
export function confirmarLimites(positions,focus){
 if(!(positions instanceof Float32Array)||positions.length!==focus.primary.triangles*9)fail('quantidade de vértices difere');
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i++){const x=positions[i],k=i%3;if(!Number.isFinite(x))fail('vértice não finito');min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);}
 for(let k=0;k<3;k++)if(Math.abs(min[k]-focus.bounds.min[k])>0.001||Math.abs(max[k]-focus.bounds.max[k])>0.001)fail('limites não correspondem ao recibo');
 const height=(max[2]-min[2])*focus.scale;if(Math.abs(height-focus.heightMm)>0.005)fail('altura de apresentação não confirmada');
 return {min,max,height};
}
export async function verificarBytes(buffer,focus,digest=async b=>crypto.subtle.digest('SHA-256',b)){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==focus.primary.bytes||buffer.byteLength<84||new DataView(buffer).getUint32(80,true)!==focus.primary.triangles)fail('tamanho ou STL binário divergente');
 const hash=Array.from(new Uint8Array(await digest(buffer)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==focus.primary.sha)fail('SHA-256 da fonte divergente');
 return true;
}
export function habilitarOrbitEstudo({ponte,A,R,raiz,abrirScanner}) {
 if(!R?.focoEstudo)return false;
 ponte.toque=false;ponte.proativo=false;
 if(A?.M?.controles){A.M.controles.enabled=true;A.M.controles.enableRotate=true;A.M.controles.enableZoom=true;}
 for(const sel of ['#mx','#nt','#ar','#im','#pr','[data-vb="explodido"]','[data-vb="raiox"]','[data-explode]']){
  const control=raiz?.querySelector?.(sel);if(control){control.disabled=true;control.title='Indisponível: fonte estática, sem peças ou juntas verificadas.';}
 }
 const p=document.createElement('p');p.className='tag at';p.textContent='Vista focada: '+R.focoEstudo.heightMm+' mm de altura por escala declarada. '+R.focoEstudo.excluded+' outras fontes preservadas, fora desta vista. Arraste para orbitar. Sem juntas ou circuito comprovados.';
 const barra=raiz?.querySelector?.('[data-barra]');barra?.after(p); if(typeof abrirScanner==='function'){const b=document.createElement('button');b.type='button';b.className='btn s mini';b.textContent='Abrir Escaneamento — análise separada';b.onclick=()=>abrirScanner();p.append(b);}
 return true;
}
