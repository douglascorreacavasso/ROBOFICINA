// R75 CAD preview on ROBOFICINA's existing Manifold WASM. No files or project writes.
const MAX_FACES=1600000, MAX_VERTICES=2000000;
function req(ok,msg){if(!ok)throw Error(msg)}
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/i.test(s);
function copyMesh(m){
 const q=m.getMesh(), n=q.numProp;
 const vertices=new Float32Array(q.vertProperties.length/n*3);
 for(let i=0,j=0;i<q.vertProperties.length;i+=n){vertices[j++]=q.vertProperties[i];vertices[j++]=q.vertProperties[i+1];vertices[j++]=q.vertProperties[i+2];}
 return {vertices,faces:new Uint32Array(q.triVerts),triangles:q.triVerts.length/3,volume:m.volume(),box:m.boundingBox()};
}
export function previewSplit(K, source, plane, {expectedBaseHash, maxFaces=MAX_FACES}={}) {
 req(K?.Manifold&&K?.Mesh,'Kernel Manifold nativo indisponível');
 req(source?.role==='base'&&hex(source.sha256)&&source.sha256===expectedBaseHash,'Somente malha base da revisão atual');
 req(source.unit==='mm','Confirme a escala física em mm antes da prévia');
 req(finite3(plane?.normal)&&Number.isFinite(plane.offset),'Plano inválido');
 const norm=Math.hypot(...plane.normal);req(Math.abs(norm-1)<1e-7,'Normal deve ter magnitude unitária');
 const V=source.vertices,F=source.faces;
 req(V instanceof Float32Array&&F instanceof Uint32Array&&V.length%3===0&&F.length%3===0&&V.length>=12&&F.length>=12&&F.length/3<=Math.min(MAX_FACES,maxFaces)&&V.length/3<=MAX_VERTICES,'Malha indexada inválida ou excede limite');
 req(V.every(Number.isFinite)&&F.every(i=>i<V.length/3),'Vértice/índice inválido');
 for(let i=0;i<F.length;i+=3)req(F[i]!==F[i+1]&&F[i+1]!==F[i+2]&&F[i]!==F[i+2],'Triângulo degenerado');
 let low=Infinity,high=-Infinity;
 for(let i=0;i<V.length;i+=3){const q=V[i]*plane.normal[0]+V[i+1]*plane.normal[1]+V[i+2]*plane.normal[2];low=Math.min(low,q);high=Math.max(high,q);}
 req(plane.offset>low&&plane.offset<high,'Plano não atravessa a malha');
 const owned=[];
 try {
  const m=new K.Manifold(new K.Mesh({numProp:3,vertProperties:new Float32Array(V),triVerts:new Uint32Array(F)}));owned.push(m);
  const v=m.volume();req(m.status()==='NoError'&&Number.isFinite(v)&&v>0,'Malha aberta, orientação incorreta ou volume inválido: reparar antes');
  const out=m.splitByPlane(plane.normal,plane.offset);owned.push(...out);
  req(out.length===2&&out.every(x=>x.status()==='NoError'&&!x.isEmpty()&&x.volume()>0),'Corte não gera duas peças válidas');
  const vol=out.map(x=>x.volume()), error=Math.abs(vol[0]+vol[1]-v);
  const tol=Math.max(1e-6,v*1e-5);req(error<=tol,'Volume não conservado dentro da tolerância');
  // The two Manifold outputs touch only at cut surface; verify zero positive common volume.
  const common=out[0].intersect(out[1]);owned.push(common);
  req(common.status()==='NoError'&&Math.abs(common.volume())<=tol,'Sobreposição volumétrica do corte');
  const union=out[0].add(out[1]);owned.push(union);
  req(union.status()==='NoError'&&Math.abs(union.volume()-v)<=tol,'Recomposição falhou');
  const pieces=out.map(copyMesh);
  return {schema:'roboficina.scanner.segment-preview/1',sourceSha256:source.sha256,plane:{normal:[...plane.normal],offset:plane.offset},pieces,metrics:{sourceVolume:v,volumes:vol,volumeError:error,overlapVolume:common.volume(),reunionVolume:union.volume(),tolerance:tol},sourcePreserved:true,status:'PREVIEW_REVIEW_REQUIRED',geometryOnly:true,mechanics_validated:false,manufacture_allowed:false,power_allowed:false,gif_allowed:false};
 } finally {for(const x of owned.reverse())x.delete();}
}
export function mountAssistedCut(host,{getActiveBase,verifyActiveBase,iniciarCAD,showNativePreview,calculatePreview}) {
 req(host&&typeof getActiveBase==='function'&&typeof iniciarCAD==='function'&&typeof showNativePreview==='function','Entrada nativa indisponível');
 const old=host.querySelector('[data-assisted-cut="r75"]');if(old)return old;
 const doc=host.ownerDocument, el=(t,s)=>{const n=doc.createElement(t);n.textContent=s;return n};
 const panel=el('section','');panel.dataset.assistedCut='r75';
 panel.append(el('h4','Segmentação assistida — prévia não destrutiva'),el('p','Apenas a malha base ativa. A referência doadora não será cortada. Confirme unidade, peça e plano de corte; nenhuma junta será inferida.'));
 const axis=el('select','');for(const a of ['X','Y','Z']){const o=el('option',a);o.value=a;axis.append(o)}
 axis.setAttribute('aria-label','Eixo normal do corte');
 const off=el('input','');off.type='number';off.step='any';off.setAttribute('aria-label','Distância do plano ao ponto zero, em mm');
 const btn=el('button','Prévia sem salvar');btn.type='button';
 const msg=el('p','Selecione malha base, eixo e distância.');msg.setAttribute('role','status');
 panel.append(axis,off,btn,msg);host.append(panel);
 btn.onclick=async()=>{btn.disabled=true;try{
  req(off.value.trim()!=='','Informe distância do plano');
  const active=await getActiveBase();
  const plane={normal:['X','Y','Z'].map(v=>v===axis.value?1:0),offset:Number(off.value)};
  const result=calculatePreview?await calculatePreview(active,plane):previewSplit(await iniciarCAD(),active.source,plane,{expectedBaseHash:active.expectedBaseHash});
  // Native preview must not save; caller is responsible for checking project still active.
  const now=await (verifyActiveBase||getActiveBase)();req(now.expectedBaseHash===result.sourceSha256&&now.projectId===active.projectId&&now.meshIndex===active.meshIndex&&now.generation===active.generation,'Projeto mudou durante o cálculo');
  await showNativePreview(result);
  msg.textContent='2 volumes: '+result.metrics.volumes.map(v=>v.toFixed(3)).join(' + ')+' mm³. Revisão pendente; sem juntas nem gravação.';
 }catch(e){msg.textContent='HOLD: '+e.message}finally{btn.disabled=false}};
 return panel;
}

