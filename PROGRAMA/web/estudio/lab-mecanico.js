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
function tabelaFicha(titulo,cabecalhos,linhas){
 const box=node('details');box.open=true;box.append(node('summary',titulo));
 const scroll=node('div');scroll.style.cssText='overflow-x:auto;max-width:100%;margin:6px 0';
 const t=node('table');t.style.cssText='width:100%;border-collapse:collapse;font-size:13px';
 const head=node('thead'),hr=node('tr');for(const h of cabecalhos){const c=node('th',h);c.scope='col';c.style.cssText='text-align:left;padding:7px;border-bottom:1px solid #5599bb88';hr.append(c)}head.append(hr);t.append(head);
 const body=node('tbody');for(const row of linhas){const tr=node('tr');for(const v of row){const td=node('td',v);td.style.cssText='padding:6px;border-bottom:1px solid #5599bb44;vertical-align:top';tr.append(td)}body.append(tr)}t.append(body);scroll.append(t);box.append(scroll);return box;
}
const fmtN=v=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2});
const fmtV=v=>v.map(fmtN).join(' / ');
function renderFicha(el,f){
 el.replaceChildren();
 el.append(node('h4','Ficha técnica declarativa (envelopes)'),node('p','Origem: CAD gerado. Não é uma lista de compras ou plano de montagem validado. Dimensões/pivôs em mm; ângulos em graus.'));
 el.append(tabelaFicha('Peças ('+f.pecas.length+')',['ID / tipo','Dimensões (mm)','Centro (XYZ mm)','Rotação (XYZ graus)','Junta / fixação','Material'],f.pecas.map(x=>[x.id+' / '+x.tipo_envelope,Object.entries(x.dimensoes_mm).map(([k,v])=>k+' '+fmtN(v)).join(' · '),fmtV(x.centro_mm),fmtV(x.rotacao_deg),(x.junta||'Base fixa')+' / '+x.fixacao,x.material])));
 el.append(tabelaFicha('Juntas e eixos ('+f.juntas.length+')',['ID / pai','Pivô (XYZ mm)','Eixo unitário XYZ','Limites / curso (graus)','Peças diretas / filhas','Acionador'],f.juntas.map(x=>[x.id+' / '+(x.pai||'Base'),fmtV(x.pivo_mm),fmtV(x.eixo_unitario),fmtV(x.limites_deg)+' / '+fmtN(x.curso_deg),(x.pecas_diretas.join(', ')||'—')+' / '+(x.juntas_filhas.join(', ')||'—'),x.acionador])));
 const lista=node('ul');for(const x of f.lacunas_obrigatorias)lista.append(node('li',x));el.append(node('h4','Lacunas antes de fabricação e movimento real'),lista);
}
export function montarLabMecanico(el,guard=()=>true){
 const sec=node('section');sec.id='lab-mecanico-r54';sec.style.cssText='padding:12px;border:1px solid #5599bb88;border-radius:10px;margin:12px 0';
 sec.append(node('h3','Laboratório mecânico - estudos próprios'),node('p','CADs paramétricos conceituais: não são geometrias homologadas. Consultas reais do serviço local, sem gravação ou acionamento.'));
 const sel=node('select');sel.setAttribute('aria-label','Categoria mecânica');for(const [id,nome] of perfis){const o=node('option',nome);o.value=id;sel.append(o)}
 const gerar=btn('Gerar CAD de estudo'),cain=btn('Consultar CAIN R24'),catalogo=btn('Consultar conhecimento');
 const mecanismo=node('select');mecanismo.setAttribute('aria-label','Mecanismo para simular');for(const [id,t] of [['planetario','Planetário'],['reta','Engrenagem reta'],['quatro_barras','Quatro barras'],['revoluta','Junta revoluta']]){const o=node('option',t);o.value=id;mecanismo.append(o)}
 const sim=btn('Simular mecanismo'),grafo=btn('Consultar grafo privado'),status=node('p'),dados=node('pre'),cv=node('canvas');cv.width=720;cv.height=300;cv.style.cssText='display:none;max-width:100%;border:1px solid #39536a;border-radius:8px';
 status.setAttribute('role','status');status.id='lab-mecanico-status';dados.style.cssText='white-space:pre-wrap;overflow:auto;max-height:360px';dados.id='lab-mecanico-recibo';
 const desc=btn('Baixar CAD conceitual (.scad)'), fichabtn=btn('Baixar ficha consultiva (.json)'), ficha=node('div');desc.disabled=true;fichabtn.disabled=true;ficha.id='lab-mecanico-ficha';let ultimo=null;
 sec.append(sel,gerar,desc,fichabtn,cain,catalogo,mecanismo,sim,grafo,status,cv,ficha,dados);el.append(sec);
 let ocupado=false;
 async function rodar(rota,entrada,render){
  if(ocupado||!guard())return;ocupado=true;for(const b of [gerar,cain,catalogo,sim,grafo])b.disabled=true;status.textContent='Consultando serviço local…';
  try{const r=await api('/api/oficina/'+rota,{entrada});if(!guard())return;if(!r||r.erro||r.estado==='entrada_rejeitada')throw Error(r?.erro||'resposta inválida');render(r)}
  catch(e){if(guard())status.textContent='Consulta recusada: '+e.message}
  finally{ocupado=false;for(const b of [gerar,cain,catalogo,sim,grafo])b.disabled=false}
 }
 const limparFicha=()=>{ultimo=null;desc.disabled=true;fichabtn.disabled=true;cv.style.display='none';ficha.replaceChildren();dados.textContent=''};
 sel.onchange=()=>{limparFicha();dados.textContent='';status.textContent='Perfil alterado; gere novo estudo para consultar a ficha.'};
 gerar.onclick=()=>{if(ocupado||!guard())return;limparFicha();return rodar('mecanismos',{perfil:sel.value},r=>{
  if(r.fabricacao_liberada!==false||!r.cad?.pecas||r.perfil!==sel.value||r.ficha_engenharia?.schema!=='roboficina.ficha-cad-conceitual/1'||r.ficha_engenharia.fabricacao_liberada!==false)throw Error('candidato sem gate ou perfil alterado');
  ultimo=r;desc.disabled=false;fichabtn.disabled=false;renderFicha(ficha,r.ficha_engenharia);status.textContent=r.perfil+' — '+r.cad.pecas.length+' peças, '+r.cad.juntas.length+' juntas. Fabricação NÃO liberada.';
  cv.style.display='block';vista(cv,r.cad.pecas);dados.textContent=JSON.stringify({provas:r.provas,lacunas:r.lacunas,sha256:r.sha256},null,2)
 })};
 fichabtn.onclick=()=>{if(!ultimo||ultimo.fabricacao_liberada!==false||ultimo.ficha_engenharia.fabricacao_liberada!==false)return;const payload={id:ultimo.id,sha256_recibo:ultimo.sha256,...ultimo.ficha_engenharia,provas:ultimo.provas,lacunas_perfil:ultimo.lacunas};const u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=node('a');a.href=u;a.download=ultimo.id+'-ficha-consultiva.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 desc.onclick=()=>{if(!ultimo||ultimo.fabricacao_liberada!==false)return;const u=URL.createObjectURL(new Blob([ultimo.cad.opencad_mm],{type:'text/plain'}));const a=node('a');a.href=u;a.download=ultimo.id+'.scad';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 cain.onclick=()=>rodar('circuito',{perfil:sel.value,consultar_cain:true},r=>{status.textContent='CAIN: '+r.cain.estado+'; fábricas externas: '+r.fabrica_contratos.filter(x=>x.estado==='aguardando_contrato_externo').length+' aguardando contrato.';dados.textContent=JSON.stringify(r,null,2)});
 catalogo.onclick=()=>rodar('conhecimento',{operacao:'catalogo'},r=>{status.textContent='Conhecimento consultivo '+r.schema;dados.textContent=JSON.stringify(r,null,2)});
 grafo.onclick=()=>rodar('grafo_estudos',{revisao:'R54-integral',id:mecanismo.value},r=>{status.textContent='Grafo privado (somente leitura): '+r.estado;dados.textContent=JSON.stringify(r,null,2)});
 sim.onclick=()=>rodar('conhecimento',{operacao:'simular',id:mecanismo.value},r=>{status.textContent='Simulação consultiva '+mecanismo.value+'; não é validação física.';dados.textContent=JSON.stringify(r,null,2)});
}
