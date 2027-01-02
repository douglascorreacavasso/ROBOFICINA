// Bounding-volume hierarchy enumerates every overlapping AABB pair once.
// Spatial ordering affects performance only; parent boxes are exact unions.
const overlap=(B,a,b)=>!(B[a+3]<B[b]||B[b+3]<B[a]||B[a+4]<B[b+1]||B[b+4]<B[a+1]||B[a+5]<B[b+2]||B[b+5]<B[a+2]);
const spread=v=>{v=(v|(v<<16))&0x030000ff;v=(v|(v<<8))&0x0300f00f;v=(v|(v<<4))&0x030c30c3;return (v|(v<<2))&0x09249249};
export function enumerateBVH(boxes,ext,{maxNodePairs,maxBytes,maxBroadPairs,expired,onPair}){
 const n=boxes.length/6,chunk=8;let leaves=1;while(leaves*chunk<n)leaves*=2;
 const bytes=n*8+leaves*2*6*4;if(bytes>maxBytes)return {status:'HOLD_BUDGET',reason:'Orçamento de memória BVH excedido',bytes};
 const keys=new Uint32Array(n),order=new Uint32Array(n);
 const quant=(x,k)=>{const d=ext[k+3]-ext[k];return d?Math.max(0,Math.min(1023,Math.floor(1023*(x-ext[k])/d))):0};
 for(let i=0;i<n;i++){if(i%4096===0&&expired())return {status:'HOLD_BUDGET',reason:'Tempo BVH excedido'};const b=i*6;order[i]=i;keys[i]=spread(quant((boxes[b]+boxes[b+3])/2,0))|(spread(quant((boxes[b+1]+boxes[b+4])/2,1))<<1)|(spread(quant((boxes[b+2]+boxes[b+5])/2,2))<<2)}
 order.sort((a,b)=>keys[a]-keys[b]||a-b);if(expired())return {status:'HOLD_BUDGET',reason:'Tempo BVH excedido'};
 const B=new Float32Array(leaves*2*6),lo=i=>i*6;
 for(let i=1;i<leaves*2;i++){const o=lo(i);B[o]=B[o+1]=B[o+2]=Infinity;B[o+3]=B[o+4]=B[o+5]=-Infinity}
 for(let i=0;i<n;i++){const o=lo(leaves+Math.floor(i/chunk)),b=order[i]*6;for(let k=0;k<3;k++){B[o+k]=Math.min(B[o+k],boxes[b+k]);B[o+k+3]=Math.max(B[o+k+3],boxes[b+k+3])}}
 for(let i=leaves-1;i>0;i--){const o=lo(i),a=lo(2*i),b=lo(2*i+1);for(let k=0;k<3;k++){B[o+k]=Math.min(B[a+k],B[b+k]);B[o+k+3]=Math.max(B[a+k+3],B[b+k+3])}}
 let broad=0,nodePairs=0,exact=0,stop=null;
 function candidates(a,b){const a0=(a-leaves)*chunk,b0=(b-leaves)*chunk;for(let i=a0;i<Math.min(n,a0+chunk);i++)for(let j=a===b?i+1:b0;j<Math.min(n,b0+chunk);j++){if(++broad>maxBroadPairs){stop={status:'HOLD_BUDGET',reason:'Limite de pares de folhas excedido'};return}if(!overlap(boxes,6*order[i],6*order[j]))continue;exact++;if(!onPair(order[i],order[j])){stop={status:'HOLD_CONTACT_OR_UNCERTAIN',reason:'Interseção/contato não excluído',pair:[order[i],order[j]]};return}}}
 function walk(a,b){if(stop)return;if(++nodePairs>maxNodePairs||(nodePairs%1024===0&&expired())){stop={status:'HOLD_BUDGET',reason:'Limite de nós/tempo excedido'};return}if(!overlap(B,lo(a),lo(b)))return;
  const al=a>=leaves,bl=b>=leaves;
  if(al&&bl){candidates(a,b);return}
  if(a===b){walk(a*2,a*2);walk(a*2,a*2+1);walk(a*2+1,a*2+1);return}
  if(!al&&(bl||a<=b)){walk(a*2,b);walk(a*2+1,b)}else{walk(a,b*2);walk(a,b*2+1)}
 }
 walk(1,1);if(!stop&&expired())stop={status:'HOLD_BUDGET',reason:'Tempo BVH excedido'};
 return {...(stop||{status:'COMPLETE'}),broad,exact,nodePairs,bytes};
}
