import * as T from 'three';
import {foleArticulado} from './fole-flexivel.mjs';
// Generic segmented trunk construction. The host passes the explicit named model
// parts, owners, matchers and joint parameters; no local project identity or geometry
// inventory is embedded here. This constructs a virtual exterior, not physical CAD.
export function articularDorso(r,junta,add,config){
 const P=r.corpo, find=n=>r.pecas.find(o=>o.userData.peca?.nome===n);
 const front=find(config.front),rear=find(config.rear),core=find(config.core);
 if(!front||!rear||!core)throw Error('Native body parts missing');
 const f={cy:front.position.y,cz:front.position.z,rx:front.scale.x,ry:front.scale.y,rz:front.scale.z};
 const b={cy:rear.position.y,cz:rear.position.z,rx:rear.scale.x,ry:rear.scale.y,rz:rear.scale.z};
 if(![...Object.values(f),...Object.values(b)].every(Number.isFinite)||[f.rx,f.ry,f.rz,b.rx,b.ry,b.rz].some(v=>v<=0))throw Error('Body envelope invalid');
 const {pivotY,pivotZ,gap,limit,coreZ,coreRadius,hatchOffset}=config;
 if(![pivotY,pivotZ,gap,limit,coreZ,coreRadius,hatchOffset].every(Number.isFinite)||gap<=0||limit<=0||limit>10||coreRadius<=0)throw Error('Articulation bounds invalid');
 const fEdge=pivotZ+gap/2,bEdge=pivotZ-gap/2;
 if(fEdge<=f.cz-f.rz||fEdge>=f.cz+f.rz||bEdge<=b.cz-b.rz||bEdge>=b.cz+b.rz)throw Error('Segment aperture outside envelope');
 const pivot=junta(r,config.joint,P,0,pivotY,pivotZ,'x',-limit,limit,40,'Dorso articulado — estudo virtual');
 const R=new T.Group();R.position.set(0,-pivotY,-pivotZ);pivot.add(R);
 const transfer=o=>R.add(o);
 // The native add() records posMontada when registering each mesh, and its
 // view controller restores that position for mounted, X-ray and exploded
 // views. Geometry moved to body-local coordinates must update this record.
 const syncMounted=o=>{
  if(!o.userData.peca)throw Error('Registered shell part required');
  if(o.userData.posMontada?.isVector3)o.userData.posMontada.copy(o.position);
  else o.userData.posMontada=o.position.clone();
 };
 transfer(rear);
 for(const name of config.rearJoints){const j=r.juntas[name];if(!j||j.obj.parent!==P)throw Error('Rear joint owner invalid');transfer(j.obj)}
 for(const o of [...P.children]){
  const n=o.userData.peca?.nome||'';
  if(config.rearExact.includes(n)||config.rearPrefixes.some(p=>n.startsWith(p)))transfer(o)
 }
 function section(o,e,zmin,zmax){
  const {cy,cz,rx,ry,rz}=e,pos=[],idx=[],seg=32,rad=48;
  for(let i=0;i<=seg;i++){const z=zmin+(zmax-zmin)*i/seg;const q=Math.sqrt(Math.max(0,1-((z-cz)/rz)**2));for(let j=0;j<rad;j++){const a=2*Math.PI*j/rad;pos.push(rx*q*Math.cos(a),cy+ry*q*Math.sin(a),z)}}
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*rad+j,b=i*rad+(j+1)%rad,c=a+rad,d=b+rad;idx.push(a,b,c,b,d,c)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  // Intentional exterior of study. Ends mate with the flexible cover, not printable.
  o.geometry=geo;o.position.set(0,0,0);o.scale.set(1,1,1);syncMounted(o);
 }
 section(front,f,fEdge,f.cz+f.rz-.02);section(rear,b,b.cz-b.rz+.02,bEdge);
 core.scale.z=coreRadius;core.position.z=coreZ;syncMounted(core);
 const lid=find(config.hatch);
 if(lid){const dz=b.cz+hatchOffset,shift=dz-lid.position.z;lid.position.z=dz;lid.position.y=b.cy+b.ry*Math.sqrt(1-((dz-b.cz)/b.rz)**2)-5;syncMounted(lid);
  for(const o of r.pecas){const n=o.userData.peca?.nome||'';if(n.startsWith(config.hatchFinPrefix)){o.position.z+=shift;o.position.y=lid.position.y+11;syncMounted(o)}if(n===config.hatchPort){o.position.z+=shift;o.position.y=lid.position.y+2;syncMounted(o)}}
 }
 const a=new T.Group();a.position.set(0,f.cy,fEdge);P.add(a);const c=new T.Group();c.position.set(0,b.cy,bEdge);R.add(c);
 const radii=(e,z)=>[e.rx,e.ry].map(v=>v*Math.sqrt(1-((z-e.cz)/e.rz)**2));
 const bridge=foleArticulado(r,[a,c],{name:'Fole entre peito e bacia',wall:2,endpoint:[0,0,0],ribs:2,sub:20,radial:48,axisFrames:true,register:add,radii:[radii(f,fEdge),radii(b,bEdge)]});
 r.dorso={pivot,frames:[a,c],bridge};
 r.sequencias.push({t:'Flexão dorsal virtual',s:'Apenas inspeção geométrica; apoios e equilíbrio não comprovados',alvo:[],assistida:true,pose:u=>({[config.joint]:limit*Math.PI/180*Math.sin(2*Math.PI*u)})});
 r.passos.push(['Dorso','Articulação traseira digital; sustentação, curso físico, carga, distribuição de cabos, motor e acesso a bateria ainda requerem projeto e ensaio. Não usar para fabricação.']);
 return r.dorso;
}
