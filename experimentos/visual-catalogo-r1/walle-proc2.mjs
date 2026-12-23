import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import * as THREE from 'three';
const [src,out]=process.argv.slice(2);
// Browser canvas stub affects texture only; geometry is actual Three.js procedural factory.
globalThis.document={createElement(tag){if(tag!=='canvas')throw Error('DOM unavailable: '+tag);return {width:1,height:1,getContext(){return new Proxy({}, {get(_,k){if(k==='measureText')return ()=>({width:0});return ()=>{};}});}}}};
const {criarRobo}=await import(pathToFileURL(src).href);
const r=criarRobo('walle');r.grupo.updateMatrixWorld(true);
const meshes=[]; const trackGroups=new Set(r.rodas),screenGroups=new Set(r.telas.map(t=>t.grupo));
function category(o){for(let p=o;p;p=p.parent){if(trackGroups.has(p))return 'track';if(screenGroups.has(p))return 'screen';}return 'body';}
r.grupo.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;const p=o.geometry.attributes.position, v=new Float32Array(p.count*3);
 const tmp=new THREE.Vector3();for(let i=0;i<p.count;i++){tmp.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);v.set([tmp.x,tmp.y,tmp.z],i*3);}
 const idx=o.geometry.index;const f=idx?Uint32Array.from(idx.array):Uint32Array.from({length:p.count},(_,i)=>i);
 if(f.length%3!==0)return;meshes.push({group:category(o),v:Buffer.from(v.buffer).toString('base64'),f:Buffer.from(f.buffer).toString('base64'),n:p.count,tri:f.length/3});});
const box=new THREE.Box3().setFromObject(r.grupo);writeFileSync(out,JSON.stringify({meshes,extent:box.getSize(new THREE.Vector3()).toArray()}));
console.log(JSON.stringify({meshCount:meshes.length,verts:meshes.reduce((s,x)=>s+x.n,0),tris:meshes.reduce((s,x)=>s+x.tri,0),extent:box.getSize(new THREE.Vector3()).toArray()}));
