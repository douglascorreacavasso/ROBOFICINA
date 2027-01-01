import * as T from 'three';import {envelopeCervical} from './fole-envolvente.mjs';import {articularDorso} from './carcaca-canina.mjs';
const rad=d=>d*Math.PI/180;
export function makeFixture(){
 const r={grupo:new T.Group(),corpo:new T.Group(),pecas:[],juntas:{},sequencias:[],passos:[]};r.grupo.add(r.corpo);
 const add=(R,o,p,s,d)=>{o.userData.peca={...d,passo:s};p.add(o);R.pecas.push(o);return o};
 const joint=(R,n,p,x,y,z,e,l,h)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);R.juntas[n]={obj:g,eixo:e,min:rad(l),max:rad(h)};return g};
 const sphere=(name,position,scale)=>{const m=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:0x729bbf}));m.position.set(...position);m.scale.set(...scale);return add(r,m,r.corpo,1,{nome:name,imprimivel:false})};
 sphere('Cabin',[0,30,40],[26,30,42]);sphere('Rear',[0,31,-29],[24,25,40]);sphere('Core',[0,30,7],[15,16,38]);
 const mounts=['rearLeft','rearRight','tail'];for(const name of mounts)joint(r,name,r.corpo,name==='rearLeft'?-18:name==='rearRight'?18:0,30,-35,'x',-15,15);
 let p=r.corpo;const anchors=[];for(let i=0;i<4;i++){p=joint(r,'neck'+i,p,0,i?15:60,i?12:40,'x',-22,22);anchors.push(p)}
 const end=new T.Group();end.position.set(0,33,0);p.add(end);anchors.push(end);
 const neck=envelopeCervical(r,anchors,{radius:17,inner:11,step:3,register:add});
 const trunk=articularDorso(r,joint,add,{front:'Cabin',rear:'Rear',core:'Core',joint:'flex',pivotY:30,pivotZ:4,gap:10,limit:6,coreZ:25,coreRadius:16,hatchOffset:0,rearJoints:mounts,rearExact:[],rearPrefixes:[],hatch:'none',hatchFinPrefix:'none',hatchPort:'none'});
 function pose(t){for(let i=0;i<4;i++)r.juntas['neck'+i].obj.rotation.x=rad(18)*Math.sin(2*Math.PI*t);r.juntas.flex.obj.rotation.x=rad(6)*Math.sin(2*Math.PI*t);r.grupo.updateMatrixWorld(true)}
 return{r,neck,trunk,pose};
}
export function assertChecks(f){let n=0,clear=Infinity,topology=0;for(let i=0;i<=24;i++){f.pose(i/24);const a=f.neck.measure(),b=f.trunk.bridge.measure();if(!a.finite||!b.finite||!a.triangleCount||b.foldback)throw Error('Virtual fixture invalid');
 for(const p of a.centers){clear=Math.min(clear,a.innerClearance(p));if(a.innerClearance(p)<=0)throw Error('Inner canal missed a joint')}
 const counts=new Map(),ix=f.neck.mesh.geometry.index.array;for(let k=0;k<ix.length;k+=3)for(let j=0;j<3;j++){const x=ix[k+j],y=ix[k+(j+1)%3],key=x<y?x+':'+y:y+':'+x;const m=counts.get(key)||[0,0];m[0]++;m[1]+=x<y?1:-1;counts.set(key,m)}
 if([...counts.values()].some(x=>x[0]!==2||x[1]!==0))throw Error('Unexpected topology');topology++;n++}
 f.pose(.25);const g=f.neck.mesh.geometry;f.pose(.25);if(f.neck.mesh.geometry!==g)throw Error('Cache failed');return {poses:n,topology,clearance:clear,physical:false,source:'synthetic generic fixture'};
}
