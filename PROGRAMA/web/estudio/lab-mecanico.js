// Laboratório consultivo, sem gravação nem acionamento.
import {api} from './base.js';
const node=(tag,t)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;return x};
const btn=t=>{const x=node('button',t);x.type='button';x.className='btn';return x};
const perfis=[['aspirador','Aspirador'],['humanoide','Humanoide'],['mao','Mão'],['inseto','Inseto hexápode']];
function vista(cv,pecas){
 const ctx=cv.getContext('2d'); const W=cv.width,H=cv.height;
 ctx.fillStyle='#101a29';ctx.fillRect(0,0,W,H);
 ctx.font='13px sans-serif';ctx.fillStyle='#a8c9dc';ctx.fillText('Planta XY',12,18);ctx.fillText('Elevação XZ',W/2+12,18);
 const raio=(p,i)=>p.tipo==='caixa'?p.dim_m[i]/2:p.raio_m;
 for(let v=0;v<2;v++){
  const iy=v===0?1:2,mid=(v+.5)*W/2,centroY=H/2+6;
  const lim=Math.max(.01,...pecas.map(p=>Math.max(Math.abs(p.centro_m[0])+raio(p,0),Math.abs(p.centro_m[iy])+raio(p,iy))));
  const sc=Math.min(W/4-18,H/2-30)/lim;
  ctx.strokeStyle='#39536a';ctx.beginPath();ctx.moveTo(mid,28);ctx.lineTo(mid,H-10);ctx.moveTo(mid-W/4+12,centroY);ctx.lineTo(mid+W/4-12,centroY);ctx.stroke();
  for(const p of pecas){
   const x=mid+p.centro_m[0]*sc,y=centroY-p.centro_m[iy]*sc,rx=Math.max(1,raio(p,0)*sc),ry=Math.max(1,raio(p,iy)*sc);
   ctx.fillStyle=p.junta?'#21b4b04d':'#60a8ee40';ctx.strokeStyle=p.junta?'#43dbce':'#83bfff';
   ctx.fillRect(x-rx,y-ry,rx*2,ry*2);ctx.strokeRect(x-rx,y-ry,rx*2,ry*2);
  }
 }
}
export function montarLabMecanico(el,guard=()=>true){
 const sec=node('section');sec.id='lab-mecanico-r54';sec.style.cssText='padding:12px;border:1px solid #5599bb88;border-radius:10px;margin:12px 0';
 sec.append(node('h3','Laboratório mecânico - estudos próprios'),node('p','CADs paramétricos conceituais: não são geometrias homologadas. Consultas reais do serviço local, sem gravação ou acionamento.'));
 const sel=node('select');sel.setAttribute('aria-label','Categoria mecânica');for(const [id,nome] of perfis){const o=node('option',nome);o.value=id;sel.append(o)}
 const gerar=btn('Gerar CAD de estudo'),cain=btn('Consultar CAIN R24'),catalogo=btn('Consultar conhecimento');
 const mecanismo=node('select');mecanismo.setAttribute('aria-label','Mecanismo para simular');for(const [id,t] of [['planetario','Planetário'],['reta','Engrenagem reta'],['quatro_barras','Quatro barras'],['revoluta','Junta revoluta']]){const o=node('option',t);o.value=id;mecanismo.append(o)}
 const sim=btn('Simular mecanismo'),grafo=btn('Consultar grafo privado'),status=node('p'),dados=node('pre'),cv=node('canvas');cv.width=720;cv.height=300;cv.style.cssText='display:none;max-width:100%;border:1px solid #39536a;border-radius:8px';
 status.setAttribute('role','status');status.id='lab-mecanico-status';dados.style.cssText='white-space:pre-wrap;overflow:auto;max-height:360px';dados.id='lab-mecanico-recibo';
 const desc=btn('Baixar CAD conceitual (.scad)');desc.disabled=true;let ultimo=null;
 sec.append(sel,gerar,desc,cain,catalogo,mecanismo,sim,grafo,status,cv,dados);el.append(sec);
 let ocupado=false;
 async function rodar(rota,entrada,render){
  if(ocupado||!guard())return;ocupado=true;for(const b of [gerar,cain,catalogo,sim,grafo])b.disabled=true;status.textContent='Consultando serviço local…';
  try{const r=await api('/api/oficina/'+rota,{entrada});if(!guard())return;if(!r||r.erro||r.estado==='entrada_rejeitada')throw Error(r?.erro||'resposta inválida');render(r)}
  catch(e){if(guard())status.textContent='Consulta recusada: '+e.message}
  finally{ocupado=false;for(const b of [gerar,cain,catalogo,sim,grafo])b.disabled=false}
 }
 gerar.onclick=()=>rodar('mecanismos',{perfil:sel.value},r=>{
  if(r.fabricacao_liberada!==false||!r.cad?.pecas)throw Error('candidato sem gate');
  ultimo=r;desc.disabled=false;status.textContent=r.perfil+' — '+r.cad.pecas.length+' peças, '+r.cad.juntas.length+' juntas. Fabricação NÃO liberada.';
  cv.style.display='block';vista(cv,r.cad.pecas);dados.textContent=JSON.stringify({provas:r.provas,lacunas:r.lacunas,sha256:r.sha256},null,2)
 });
 desc.onclick=()=>{if(!ultimo||ultimo.fabricacao_liberada!==false)return;const u=URL.createObjectURL(new Blob([ultimo.cad.opencad_mm],{type:'text/plain'}));const a=node('a');a.href=u;a.download=ultimo.id+'.scad';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 cain.onclick=()=>rodar('circuito',{perfil:sel.value,consultar_cain:true},r=>{status.textContent='CAIN: '+r.cain.estado+'; fábricas externas: '+r.fabrica_contratos.filter(x=>x.estado==='aguardando_contrato_externo').length+' aguardando contrato.';dados.textContent=JSON.stringify(r,null,2)});
 catalogo.onclick=()=>rodar('conhecimento',{operacao:'catalogo'},r=>{status.textContent='Conhecimento consultivo '+r.schema;dados.textContent=JSON.stringify(r,null,2)});
 grafo.onclick=()=>rodar('grafo_estudos',{revisao:'R54-integral',id:mecanismo.value},r=>{status.textContent='Grafo privado (somente leitura): '+r.estado;dados.textContent=JSON.stringify(r,null,2)});
 sim.onclick=()=>rodar('conhecimento',{operacao:'simular',id:mecanismo.value},r=>{status.textContent='Simulação consultiva '+mecanismo.value+'; não é validação física.';dados.textContent=JSON.stringify(r,null,2)});
}
