import test from 'node:test';import assert from 'node:assert/strict';import {enumerateBVH} from './surface-bvh.mjs';
const opt={maxNodePairs:1000000,maxBytes:1<<25,maxBroadPairs:1000000,expired:()=>false};
function brute(boxes){const n=boxes.length/6,p=new Set();for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if([0,1,2].every(k=>boxes[6*i+k]<=boxes[6*j+k+3]&&boxes[6*j+k]<=boxes[6*i+k+3]))p.add(i+':'+j);return p}
test('BVH exact pair correspondence on 100 deterministic random sets including zero-gap contacts',()=>{let r=17;function rand(){r=(Math.imul(r,1664525)+1013904223)>>>0;return r%11}
 for(let sample=0;sample<100;sample++){const n=1+sample,boxes=new Float32Array(n*6);for(let i=0;i<n;i++){for(let k=0;k<3;k++){const lo=rand();boxes[6*i+k]=lo;boxes[6*i+k+3]=lo+rand()%4}}
 const seen=new Set(),result=enumerateBVH(boxes,[0,0,0,14,14,14],{...opt,onPair(i,j){const key=Math.min(i,j)+':'+Math.max(i,j);assert.ok(!seen.has(key));seen.add(key);return true}});assert.equal(result.status,'COMPLETE');assert.deepEqual(seen,brute(boxes))}
});
test('caps cannot produce a COMPLETE result',()=>{const boxes=new Float32Array(20*6);for(const opts of [{maxBytes:1},{maxNodePairs:1},{maxBroadPairs:1},{expired:()=>true}])assert.equal(enumerateBVH(boxes,[0,0,0,0,0,0],{...opt,...opts,onPair:()=>true}).status,'HOLD_BUDGET')});
