// Opt-in synthetic resource benchmark; not part of production execution.
import {webcrypto} from 'node:crypto';import {indexedDigest} from './paired-flaps-preview.mjs';import {screenDerivative} from './surface-screen.mjs';globalThis.crypto??=webcrypto;
const n=1433372,vertices=new Float32Array(n*9),faces=new Uint32Array(n*3);
for(let i=0;i<n;i++){const x=(i%128)*3,y=(Math.floor(i/128)%128)*3,z=Math.floor(i/16384)*3;
 vertices.set([x,y,z,x+1,y,z,x,y+1,z],i*9);faces.set([i*3,i*3+1,i*3+2],i*3)}
const contact=process.argv.includes('--contact');if(contact)vertices.set(vertices.subarray((n-2)*9,(n-1)*9),(n-1)*9);
const derivativeIndexedDigest=await indexedDigest(vertices,faces),t=performance.now();
const receipt=await screenDerivative({vertices,faces,derivativeIndexedDigest},{method:'bvh',maxFaces:n,maxBroadPairs:30000000,maxNodePairs:6000000,maxBytes:128*1024*1024,maxMs:60000});
console.log(JSON.stringify({fixture:contact?'controlled late duplicate contact, NOT a private mesh':'isolated controlled triangles, NOT a closed volume and NOT a private mesh',elapsedMs:Math.round(performance.now()-t),memory:process.memoryUsage(),receipt}));
if(receipt.cutAllowed!==false||(contact?receipt.status!=='HOLD_CONTACT_OR_UNCERTAIN'||receipt.exact!==1:receipt.status!=='CLEAN_CONSERVATIVE_SCREEN'||receipt.exact!==0||receipt.faces!==n))process.exitCode=1;
