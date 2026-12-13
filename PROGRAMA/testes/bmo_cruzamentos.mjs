// Diagnóstico de cruzamento transversal entre triângulos, em mm.
// Não detecta contenção, faces coplanares ou contato tangente; não é certificado de colisão.
const sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function bounds(p){return {lo:[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),hi:[0,1,2].map(k=>Math.max(...p.map(v=>v[k])))};}
const overlap=(a,b)=>[0,1,2].every(k=>a.lo[k]<=b.hi[k]+1e-7&&b.lo[k]<=a.hi[k]+1e-7);
function hit(a,b,t){
 const d=sub(b,a),u=sub(t[1],t[0]),v=sub(t[2],t[0]),h=cross(d,v),det=dot(u,h);
 const scale=Math.hypot(...d)*Math.hypot(...u)*Math.hypot(...v);
 if(!scale||Math.abs(det)<=1e-10*scale)return null;
 const q=sub(a,t[0]),s=dot(q,h)/det,w=cross(q,u),z=dot(d,w)/det,f=dot(v,w)/det,e=1e-7;
 if(s<=e||z<=e||s+z>=1-e||f<=e||f>=1-e)return null;
 return a.map((x,i)=>x+f*d[i]);
}
export function cruzamento(A,B){
 for(const [p,t] of [[A,B],[B,A]])for(let k=0;k<3;k++){const x=hit(p[k],p[(k+1)%3],t);if(x)return x;}
 return null;
}
function faces(p,idx){
 if(p.length%3||idx.length%3)throw Error('Malha desalinhada');
 const out=[];
 for(let i=0;i<idx.length;i+=3){const ids=[idx[i],idx[i+1],idx[i+2]];
 if(ids.some(k=>!Number.isInteger(k)||k<0||k>=p.length/3))throw Error('Índice inválido');
 const t=ids.map(k=>[p[3*k],p[3*k+1],p[3*k+2]]);
 if(t.some(v=>!v.every(Number.isFinite)))throw Error('Vértice inválido');
 out.push({id:i/3,t,...bounds(t)});
 }return out;
}
function tree(a){
 if(!a.length)return null;
 const b={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
 for(const t of a)for(let k=0;k<3;k++){b.lo[k]=Math.min(b.lo[k],t.lo[k]);b.hi[k]=Math.max(b.hi[k],t.hi[k]);}
 if(a.length<=12)return {...b,a};
 const axis=[0,1,2].sort((i,j)=>(b.hi[j]-b.lo[j])-(b.hi[i]-b.lo[i]))[0];
 a.sort((x,y)=>x.lo[axis]+x.hi[axis]-y.lo[axis]-y.hi[axis]);const mid=a.length>>1;
 return {...b,L:tree(a.slice(0,mid)),R:tree(a.slice(mid))};
}
export function prepararMalha(p,idx){return tree(faces(p,idx));}
export function girarX(p,py,pz,a){
 if(![py,pz,a].every(Number.isFinite))throw Error('Pose inválida');
 const q=new Float64Array(p.length),c=Math.cos(a),s=Math.sin(a);
 for(let i=0;i<p.length;i+=3){q[i]=p[i];q[i+1]=py+(p[i+1]-py)*c-(p[i+2]-pz)*s;q[i+2]=pz+(p[i+1]-py)*s+(p[i+2]-pz)*c;}
 return q;
}
export function auditarCruzamentos(fixa,p,idx,{limite=2000000}={}){
 if(!Number.isSafeInteger(limite)||limite<1)throw Error('Limite inválido');
 let pares=0,cruzamentos=0,facesMoveis=0,completo=true;const exemplos=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const m of faces(p,idx)){
 let achou=false;
 function visit(n){
 if(!n||!completo||!overlap(n,m))return;
 if(n.a){for(const f of n.a){if(!overlap(f,m))continue;if(pares>=limite){completo=false;return;}pares++;
 const x=cruzamento(m.t,f.t);if(!x)continue;
 achou=true;cruzamentos++;for(let k=0;k<3;k++){min[k]=Math.min(min[k],x[k]);max[k]=Math.max(max[k],x[k]);}
 if(exemplos.length<8)exemplos.push({movel:m.id,fixa:f.id,ponto:x});
 }}else{visit(n.L);visit(n.R);}
 }
 visit(fixa);if(achou)facesMoveis++;if(!completo)break;
 }
 return {pares,cruzamentos,facesMoveis,completo,limites:cruzamentos?{min,max}:null,exemplos};
}
