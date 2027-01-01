import * as T from 'three';
// Continuous open-ended wall, both faces joined at rim. Real virtual joint transforms,
// not a rigid tube attached to a single vertebra. No material/print claim.
export function foleArticulado(r,anchorGroups,{name='Fole',radius=55,wall=2,ribs=3,sub=12,radial=40,endpoint=[0,38,0],radii=null,axisFrames=false,handleRatio=.37,register}={}){
 const root=r.corpo, n=(anchorGroups.length-1)*sub+1, frames=n*radial;
 const positions=new Float32Array(frames*2*3), indices=[];
 const geo=new T.BufferGeometry(), attr=new T.BufferAttribute(positions,3);
 geo.setAttribute('position',attr);
 let id=(side,i,j)=>side*frames+i*radial+(j%radial);
 for(let q=0;q<2;q++)for(let i=0;i<n-1;i++)for(let j=0;j<radial;j++){
  let a=id(q,i,j),b=id(q,i,j+1),c=id(q,i+1,j),d=id(q,i+1,j+1);
  if(q===0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c)
 }
 for(let i of [0,n-1])for(let j=0;j<radial;j++){let a=id(0,i,j),b=id(0,i,j+1),c=id(1,i,j),d=id(1,i,j+1);if(i===0)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d)}
 geo.setIndex(indices);
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x111820,roughness:.7,metalness:0,side:T.DoubleSide}));
 mesh.name=name;const ficha={nome:name,categoria:'casca',imprimivel:false,spec:'Fole flexível candidato, curso virtual; requer elastômero e teste físico; não fabricável'};
 mesh.castShadow=true;mesh.receiveShadow=true;if(typeof register!=='function')throw Error('Registro nativo obrigatório');
 let last=null;
 function update(){
  const inv=root.matrixWorld.clone().invert();
  const centers=anchorGroups.map((g,i)=>new T.Vector3(...(i===anchorGroups.length-1?endpoint:[0,0,0])).applyMatrix4(g.matrixWorld).applyMatrix4(inv));
  // A single smooth Bezier control polygon avoids hard curvature jumps at each
  // cervical joint; it follows the actual endpoints, with all intermediate joints
  // as control handles. A two-ring waist uses linear center interpolation.
  let controls=centers;
  if(!axisFrames&&centers.length>3){
    const a=centers[0],b=centers.at(-1),d=centers[1].clone().sub(a).normalize(),e=b.clone().sub(centers.at(-2)).normalize(),len=centers.slice(1).reduce((sum,c,k)=>sum+c.distanceTo(centers[k]),0);
    controls=[a,a.clone().addScaledVector(d,len*handleRatio),b.clone().addScaledVector(e,-len*handleRatio),b];
  }
  const bezier=(t)=>{const work=controls.map(p=>p.clone());for(let k=work.length-1;k>0;k--)for(let j=0;j<k;j++)work[j].lerp(work[j+1],t);return work[0]};
  const curve={getPoint:bezier,getTangent:t=>bezier(Math.min(1,t+1e-4)).sub(bezier(Math.max(0,t-1e-4))).normalize()};
  const tangent=new T.Vector3(), lateral=new T.Vector3(1,0,0), bin=new T.Vector3();
  let minSpacing=Infinity,maxSpan=0,prev=null,prevCenter=null,foldback=0,minAdvance=Infinity;const rings=[];
  for(let i=0;i<n;i++){let t=i/(n-1);let c=curve.getPoint(t);tangent.copy(curve.getTangent(t)).normalize();
   if(axisFrames){const a=new T.Vector3(0,0,-1).transformDirection(anchorGroups[0].matrixWorld).transformDirection(inv);const b=new T.Vector3(0,0,-1).transformDirection(anchorGroups.at(-1).matrixWorld).transformDirection(inv);tangent.copy(a.lerp(b,t)).normalize()}
   lateral.set(1,0,0).addScaledVector(tangent,-tangent.x).normalize();bin.crossVectors(tangent,lateral).normalize();
   const rib=2.5*Math.cos(2*Math.PI*ribs*(anchorGroups.length-1)*t)*Math.sin(Math.PI*t)**2;
   const rx=(radii?radii[0][0]*(1-t)+radii[1][0]*t:radius)+rib,ry=(radii?radii[0][1]*(1-t)+radii[1][1]*t:radius)+rib;
   const ring=[];
   for(let j=0;j<radial;j++){const a=j*2*Math.PI/radial;
    const at=(q)=>c.clone().addScaledVector(lateral,Math.cos(a)*(rx-q*wall)).addScaledVector(bin,Math.sin(a)*(ry-q*wall));
    ring.push(at(0));for(let q=0;q<2;q++)positions.set(at(q).toArray(),3*id(q,i,j))
   }
   if(prev){const advance=c.clone().sub(prevCenter).normalize();for(let j=0;j<radial;j++){const delta=ring[j].clone().sub(prev[j]);const d=delta.length(),forward=delta.dot(advance);minSpacing=Math.min(d,minSpacing);maxSpan=Math.max(maxSpan,d);minAdvance=Math.min(minAdvance,forward);if(forward<=0)foldback++}}
   prev=ring;prevCenter=c;rings.push({center:c.toArray(),rx,ry});
  }
  attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  last={minSpacing,maxSpan,minAdvance,foldback,rings,finite:positions.every(Number.isFinite)};
  return last;
 }
 r.grupo.updateMatrixWorld(true);update();register(r,mesh,root,4,ficha);
 const orig=r.grupo.updateMatrixWorld;
 r.grupo.updateMatrixWorld=function(...args){orig.apply(this,args);update()};
 mesh.onBeforeRender=update;
 return {mesh,update,measure:()=>last};
}
