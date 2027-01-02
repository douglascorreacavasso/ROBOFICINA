// Independent conservative screen. It never grants cutting, manufacture or physical approval.
import {indexedDigest} from './paired-flaps-preview.mjs';
import {enumerateBVH} from './surface-bvh.mjs';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const edges=t=>[sub(t[1],t[0]),sub(t[2],t[1]),sub(t[0],t[2])];
const normal=e=>cross(e[0],e[1]);
function unit(a){const n=Math.hypot(...a);return n>0&&Number.isFinite(n)?a.map(v=>v/n):null}
function axes(a,b){const ae=edges(a),be=edges(b),an=normal(ae),bn=normal(be);return [an,bn,...ae.flatMap(x=>be.map(y=>cross(x,y))),...ae.map(x=>cross(an,x)),...be.map(x=>cross(bn,x))]}
function opposite(a,b,axis,eps){return (a.every(x=>x>eps)&&b.every(x=>x< -eps))||(a.every(x=>x< -eps)&&b.every(x=>x>eps))}
function separated(A,B,idsA,idsB){
 const bs=A[0],a=A.map(v=>sub(v,bs)),b=B.map(v=>sub(v,bs));
 const extent=Math.max(...a.concat(b).map(x=>Math.hypot(...x)),1),eps=Math.max(1e-9,extent*1e-10);
 const an=normal(edges(a)),bn=normal(edges(b)); if(Math.hypot(...an)<=eps*extent||Math.hypot(...bn)<=eps*extent)return false;
 const shared=idsA.filter(x=>idsB.includes(x));
 if(shared.length===3)return false;
 if(shared.length===2){
  const o=a[idsA.indexOf(shared[0])],e=sub(a[idsA.indexOf(shared[1])],o),p=sub(a[idsA.findIndex(x=>!shared.includes(x))],o),q=sub(b[idsB.findIndex(x=>!shared.includes(x))],o),u=unit(an);
  // Noncoplanar planes intersect only along the shared edge. Alternatively an
  // exact separating half-plane through that edge proves legal adjacency.
  const w=unit(cross(e,p));if(!w)return false;
  if(Math.abs(dot(q,u))>eps)return true;
  const bisector=unit(cross(w,e));return !!bisector&&opposite([dot(p,bisector)],[dot(q,bisector)],bisector,eps);
 }
 const all=axes(a,b);
 if(shared.length===1){
  const o=a[idsA.indexOf(shared[0])],pa=a.filter((_,i)=>idsA[i]!==shared[0]).map(v=>sub(v,o)),pb=b.filter((_,i)=>idsB[i]!==shared[0]).map(v=>sub(v,o));
  // Candidate half-planes include separating axes and perpendiculars to individual rays.
  const rays=pa.concat(pb),n=unit(an);all.push(...rays.flatMap(v=>[v,cross(n,v)]));
  return all.some(x=>{const u=unit(x);return u&&opposite(pa.map(v=>dot(v,u)),pb.map(v=>dot(v,u)),u,eps)});
 }
 return all.some(x=>{const u=unit(x);if(!u)return false;const p=a.map(v=>dot(v,u)),q=b.map(v=>dot(v,u));return Math.max(...p)+eps<Math.min(...q)||Math.max(...q)+eps<Math.min(...p)});
}
export async function screenDerivative(result,{maxFaces=150000,maxBroadPairs=2000000,maxMs=15000,method='sweep',maxNodePairs=4000000,maxBytes=64*1024*1024}={}){
 const start=performance.now(),V=result?.vertices,F=result?.faces,digest=result?.derivativeIndexedDigest;
 const base={schema:'roboficina.scanner.independent-surface-screen/1',derivativeIndexedDigest:digest,cutAllowed:false,manufactureAllowed:false,physicalValidated:false};
 const done=(status,reason,extra={})=>({...base,status,reason,...extra});
 if(!(V instanceof Float32Array)||!(F instanceof Uint32Array)||V.length%3||!F.length||F.length%3||!Number.isSafeInteger(maxFaces)||maxFaces<1||!Number.isSafeInteger(maxBroadPairs)||maxBroadPairs<1||!Number.isFinite(maxMs)||maxMs<=0||!['sweep','bvh'].includes(method)||!Number.isSafeInteger(maxNodePairs)||maxNodePairs<1||!Number.isSafeInteger(maxBytes)||maxBytes<1)return done('HOLD_INVALID','Entrada/limites inválidos');
 const n=F.length/3;if(n>maxFaces)return done('HOLD_BUDGET','Limite de faces excedido',{faces:n});
 if(await indexedDigest(V,F)!==digest)return done('HOLD_INVALID','SHA derivado divergente');
 const ids=i=>[F[3*i],F[3*i+1],F[3*i+2]],vert=i=>Array.from(V.subarray(3*i,3*i+3)),tri=i=>ids(i).map(vert);
 if(n*24>maxBytes)return done('HOLD_BUDGET','Orçamento de caixas excedido');
 const boxes=new Float32Array(6*n),ext=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(let i=0;i<n;i++){
  if(i%256===0&&performance.now()-start>maxMs)return done('HOLD_BUDGET','Tempo na preparação excedido');
  const ix=ids(i);if(new Set(ix).size!==3||ix.some(x=>x>=V.length/3))return done('HOLD_INVALID','Índice inválido',{face:i});
  const t=tri(i);if(t.flat().some(x=>!Number.isFinite(x)))return done('HOLD_INVALID','Coordenada inválida',{face:i});
  const e=edges(t),scale=Math.max(...e.map(x=>Math.hypot(...x)),1);if(Math.hypot(...normal(e))<=Math.max(1e-9,scale*1e-10)*scale)return done('HOLD_CONTACT_OR_UNCERTAIN','Face degenerada',{face:i});
  for(let k=0;k<3;k++){const p=t.map(x=>x[k]),lo=Math.min(...p),hi=Math.max(...p);boxes[6*i+k]=lo;boxes[6*i+k+3]=hi;ext[k]=Math.min(ext[k],lo);ext[k+3]=Math.max(ext[k+3],hi)}
 }
 if(method==='bvh'){
  const rr=enumerateBVH(boxes,ext,{maxBytes:maxBytes-boxes.byteLength,maxBroadPairs,maxNodePairs,expired:()=>performance.now()-start>maxMs,onPair:(i,j)=>separated(tri(i),tri(j),ids(i),ids(j))});
  if(rr.status!=='COMPLETE')return done(rr.status,rr.reason,rr);
  if(await indexedDigest(V,F)!==digest)return done('HOLD_INVALID','Derivada mudou');
  if(performance.now()-start>maxMs)return done('HOLD_BUDGET','Tempo de verificação excedido',{broad:rr.broad,exact:rr.exact,nodePairs:rr.nodePairs});
  return done('CLEAN_CONSERVATIVE_SCREEN','Todos os pares examinados separados ou adjacentes admissíveis; revisão independente humana ainda obrigatória',{faces:n,broad:rr.broad,exact:rr.exact,nodePairs:rr.nodePairs,bytes:rr.bytes+boxes.byteLength});
 }
 let axis=0;for(let k=1;k<3;k++)if(ext[k+3]-ext[k]>ext[axis+3]-ext[axis])axis=k;
 const order=Uint32Array.from({length:n},(_,i)=>i);order.sort((a,b)=>boxes[6*a+axis]-boxes[6*b+axis]||a-b);
 let broad=0,exact=0;
 for(let z=0;z<n;z++){const i=order[z],ia=6*i;if(performance.now()-start>maxMs)return done('HOLD_BUDGET','Tempo de triagem excedido',{broad,exact});
  for(let jx=z+1;jx<n;jx++){const j=order[jx],ja=6*j;if(boxes[ja+axis]>boxes[ia+axis+3])break;
   if(++broad>maxBroadPairs)return done('HOLD_BUDGET','Limite de pares excedido',{broad,exact});
   if(broad%256===0&&performance.now()-start>maxMs)return done('HOLD_BUDGET','Tempo de triagem excedido',{broad,exact});
   if([0,1,2].some(k=>boxes[ia+k+3]<boxes[ja+k]||boxes[ja+k+3]<boxes[ia+k]))continue;
   exact++;if(!separated(tri(i),tri(j),ids(i),ids(j)))return done('HOLD_CONTACT_OR_UNCERTAIN','Interseção/contato não excluído',{pair:[i,j],broad,exact});
  }
 }
 if(await indexedDigest(V,F)!==digest)return done('HOLD_INVALID','Derivada mudou');
 if(performance.now()-start>maxMs)return done('HOLD_BUDGET','Tempo de verificação excedido',{broad,exact});
 return done('CLEAN_CONSERVATIVE_SCREEN','Todos os pares examinados separados ou adjacentes admissíveis; revisão independente humana ainda obrigatória',{faces:n,broad,exact});
}
