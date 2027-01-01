import * as T from 'three';
// Implicit skin of a capsule union through actual native joint centers. The exterior
// is one signed-distance envelope, so elbow zones do not split into intersecting
// rigid sleeves. Inner channel is subtracted; ends open by extended inner channel.
// This is a virtual compliant envelope, not a constitutive elastomer/FEM model.
const C=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const TETS=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
const E=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
function seg(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];return {a,dx,dy,dz,L:Math.hypot(dx,dy,dz)}}
function dist(x,y,z,s){const px=x-s.a[0],py=y-s.a[1],pz=z-s.a[2],t=Math.max(0,Math.min(1,(px*s.dx+py*s.dy+pz*s.dz)/(s.L*s.L)));return [Math.hypot(px-t*s.dx,py-t*s.dy,pz-t*s.dz),t]}
export function envelopeCervical(r,anchors,{radius=55,inner=49,step=8,register}={}){
 const root=r.corpo; let geo=new T.BufferGeometry(); const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x111820,roughness:.73,side:T.DoubleSide}));
 const ficha={nome:'Fole cervical — envelope contínuo',categoria:'casca',imprimivel:false,spec:'Membrana de estudo por união implícita de volumes; não é modelo de material nem molde'};
 mesh.castShadow=true;mesh.receiveShadow=true;if(typeof register!=='function')throw Error('Registro nativo obrigatório');
 let key='',last=null;
 function update(){
  const inv=root.matrixWorld.clone().invert(),cs=anchors.map(g=>new T.Vector3().setFromMatrixPosition(g.matrixWorld).applyMatrix4(inv).toArray()),signature=cs.flat().map(x=>x.toFixed(4)).join(',');
  if(signature===key)return last;key=signature;
  const segs=cs.slice(1).map((b,i)=>seg(cs[i],b));
  const A=cs[0],B=cs.at(-1),first=segs[0],end=segs.at(-1),ext=radius*1.6;
  const innerSegs=[seg(A.map((x,i)=>x-[first.dx,first.dy,first.dz][i]*ext/first.L),A),...segs,seg(B,B.map((x,i)=>x+[end.dx,end.dy,end.dz][i]*ext/end.L))];
  function field(x,y,z){
   let outer=Infinity,inside=Infinity;
   for(const s of segs){const [d,t]=dist(x,y,z,s);const rib=(1-Math.cos(2*Math.PI*t*Math.max(2,Math.round(s.L/15))))*1.6*Math.sin(Math.PI*t)**2;outer=Math.min(outer,d-radius-rib)}
   for(const s of innerSegs)inside=Math.min(inside,dist(x,y,z,s)[0]-inner);
   return Math.max(outer,-inside)
  }
  const lo=[0,1,2].map(i=>Math.floor((Math.min(...cs.map(c=>c[i]))-radius-2*step)/step)*step),hi=[0,1,2].map(i=>Math.ceil((Math.max(...cs.map(c=>c[i]))+radius+2*step)/step)*step);
  const n=hi.map((h,i)=>Math.round((h-lo[i])/step)+1),N=n[0]*n[1]*n[2];if(N>250000)throw Error('Envelope exceeds budget');
  const values=new Float32Array(N),idx=(x,y,z)=>(z*n[1]+y)*n[0]+x,point=(x,y,z)=>[lo[0]+x*step,lo[1]+y*step,lo[2]+z*step];
  for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++){const v=field(...point(x,y,z));values[idx(x,y,z)]=Math.abs(v)<1e-5?1e-5:v;}
  const vertices=[],faces=[],vmap=new Map();
  const cross=(a,b,c)=>new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).cross(new T.Vector3().subVectors(new T.Vector3(...c),new T.Vector3(...a)));
  const add=(a,b,c,ref)=>{if(a.i===b.i||b.i===c.i||c.i===a.i)return;const e=b.p.map((v,k)=>v-a.p[k]),f=c.p.map((v,k)=>v-a.p[k]),n0=e[1]*f[2]-e[2]*f[1],n1=e[2]*f[0]-e[0]*f[2],n2=e[0]*f[1]-e[1]*f[0],dot=n0*(ref[0]-a.p[0])+n1*(ref[1]-a.p[1])+n2*(ref[2]-a.p[2]);if(dot<0)faces.push(a.i,c.i,b.i);else faces.push(a.i,b.i,c.i)};
  const edgeVertex=(ga,gb,pa,pb,va,vb)=>{if(ga>gb){[ga,gb]=[gb,ga];[pa,pb]=[pb,pa];[va,vb]=[vb,va]}const key=ga+':'+gb;
    if(vmap.has(key))return vmap.get(key);const u=va/(va-vb),p=pa.map((x,k)=>x+(pb[k]-x)*u),o={p,i:vertices.length/3};vertices.push(...p);vmap.set(key,o);return o};

  for(let z=0;z<n[2]-1;z++)for(let y=0;y<n[1]-1;y++)for(let x=0;x<n[0]-1;x++){
   const vs=C.map(q=>values[idx(x+q[0],y+q[1],z+q[2])]);if(vs.every(v=>v>0)||vs.every(v=>v<=0))continue;
   const ps=C.map(q=>point(x+q[0],y+q[1],z+q[2])),gs=C.map(q=>idx(x+q[0],y+q[1],z+q[2]));
   for(const tet of TETS){
    const inside=tet.filter(j=>vs[j]<=0),outside=tet.filter(j=>vs[j]>0);
    if(!inside.length||!outside.length)continue;
    const iv=(a,b)=>edgeVertex(gs[a],gs[b],ps[a],ps[b],vs[a],vs[b]);
    const ref=ps[outside[0]];
    if(inside.length===1){const [a,b,c]=outside.map(y=>iv(inside[0],y));add(a,b,c,ref)}
    else if(outside.length===1){const [a,b,c]=inside.map(x=>iv(x,outside[0]));add(a,b,c,ref)}
    else {const a=iv(inside[0],outside[0]),b=iv(inside[0],outside[1]),c=iv(inside[1],outside[1]),d=iv(inside[1],outside[0]);add(a,b,c,ref);add(a,c,d,ref)}

   }
  }
  // Replace geometry as a unit and explicitly dispose the previous buffer; no GPU
  // buffer leak during motion. Exact unchanged poses remain cached.
  const old=geo;geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();mesh.geometry=geo;old.dispose();
  last={centers:cs,triangleCount:faces.length/3,finite:vertices.every(Number.isFinite),innerClearance:p=>inner-Math.min(...innerSegs.map(s=>dist(...p,s)[0])),field:grid=>field(...grid),gridCount:N};
  return last;
 }
 r.grupo.updateMatrixWorld(true);update();register(r,mesh,root,4,ficha);
 const orig=r.grupo.updateMatrixWorld;r.grupo.updateMatrixWorld=function(...args){orig.apply(this,args);update()};
 mesh.onBeforeRender=update;
 return {mesh,update,measure:()=>last};
}
