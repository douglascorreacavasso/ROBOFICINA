export const BED=220;
export const FIXTURE='rf-lab-fixture-220/1';
export function fixture(){return [
 {id:'placa',label:'Placa geométrica',x:55,y:70,w:54,d:30,h:4,rotation:0,scale:1},
 {id:'bloco',label:'Bloco de teste',x:143,y:138,w:26,d:40,h:12,rotation:0,scale:1},
 {id:'marcador',label:'Marcador quadrado',x:160,y:57,w:20,d:20,h:6,rotation:0,scale:1}
]}
const radians=t=>t*Math.PI/180;
function xy(p,x,y){const a=radians(p.rotation),c=Math.cos(a),s=Math.sin(a);return [p.x+(x*c-y*s)*p.scale,p.y+(x*s+y*c)*p.scale];}
export function corners(p){return [[-p.w/2,-p.d/2],[p.w/2,-p.d/2],[p.w/2,p.d/2],[-p.w/2,p.d/2]].map(([x,y])=>xy(p,x,y));}
const span=(a,axis)=>{const v=a.map(([x,y])=>x*axis[0]+y*axis[1]);return [Math.min(...v),Math.max(...v)]}
function overlaps(a,b){
 const aa=corners(a),bb=corners(b);
 for(const p of [a,b]){const q=radians(p.rotation);for(const axis of [[Math.cos(q),Math.sin(q)],[-Math.sin(q),Math.cos(q)]]){
 const [amin,amax]=span(aa,axis),[bmin,bmax]=span(bb,axis);
 // Exact rectangles under a tolerance for display coordinates. Shared edges are not acceptable.
 if(amax < bmin-1e-8||bmax < amin-1e-8)return false;
 }}return true;
}
export function layout(items){
 const outside=items.filter(p=>corners(p).some(([x,y])=>x<-1e-8||x>BED+1e-8||y<-1e-8||y>BED+1e-8)).map(p=>p.id),collisions=[];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)if(overlaps(items[i],items[j]))collisions.push([items[i].id,items[j].id]);
 return {outside,collisions,ok:!outside.length&&!collisions.length};
}
const FACES=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
export function mesh(p){
 const c=corners(p),v=[...c.map(([x,y])=>[x,y,0]),...c.map(([x,y])=>[x,y,p.h*p.scale])];
 return {v,f:FACES};
}
export function audit(items,native){
 return items.map(p=>{const {v,f}=mesh(p);const out=native.repararMalha(Float32Array.from(v.flat()),Uint32Array.from(f.flat()),{tolerancia:0,fecharTriangulosAte:0}).antes;
 return {id:p.id,faces:out.faces,open:out.arestasAbertas,edgeNonManifold:out.arestasNaoManifold,vertexNonManifold:out.verticesNaoManifold,degenerate:out.degeneradas,duplicate:out.duplicadas,orientation:out.orientacao,components:out.componentes,ok:out.faces===12&&out.componentes===1&&![out.arestasAbertas,out.arestasNaoManifold,out.verticesNaoManifold,out.degeneradas,out.duplicadas,out.orientacao,out.contradicoes].some(Boolean)}});
}
export function stl(items){
 if(!layout(items).ok)throw Error('Arranjo inválido.');
 const lines=['solid RF_LAB_FIXTURE_220'];
 for(const p of items){const {v,f}=mesh(p);for(const tri of f){
 const [a,b,c]=tri.map(i=>v[i]),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],size=Math.hypot(...n);
 lines.push('  facet normal '+n.map(x=>(x/size).toFixed(6)).join(' '),'    outer loop');
 for(const point of [a,b,c])lines.push('      vertex '+point.map(x=>x.toFixed(5)).join(' '));
 lines.push('    endloop','  endfacet');
 }}
 lines.push('endsolid RF_LAB_FIXTURE_220','');return lines.join('\n');
}
