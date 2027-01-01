// Conservative preview for paired dangling triangles. No edits, cuts or export.
const S=/^[a-f0-9]{64}$/;
const requireIt=(ok,msg)=>{if(!ok)throw Error('HOLD: '+msg)};
const next=i=>i-i%3+(i+1)%3;
const dist=(v,a,b)=>Math.hypot(v[3*a]-v[3*b],v[3*a+1]-v[3*b+1],v[3*a+2]-v[3*b+2]);
function dsu(n){const p=new Int32Array(n);for(let i=0;i<n;i++)p[i]=i;const size=new Uint32Array(n);size.fill(1);function root(i){while(p[i]!==i){p[i]=p[p[i]];i=p[i]}return i}
return {root,join(a,b){a=root(a);b=root(b);if(a===b)return;if(size[a]<size[b])[a,b]=[b,a];p[b]=a;size[a]+=size[b]}}}
function area(v,a,b,c){let ax=v[3*b]-v[3*a],ay=v[3*b+1]-v[3*a+1],az=v[3*b+2]-v[3*a+2],bx=v[3*c]-v[3*a],by=v[3*c+1]-v[3*a+1],bz=v[3*c+2]-v[3*a+2];return Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2}
function volume(v,a,b,c){const ax=v[3*a],ay=v[3*a+1],az=v[3*a+2],bx=v[3*b],by=v[3*b+1],bz=v[3*b+2],cx=v[3*c],cy=v[3*c+1],cz=v[3*c+2];return (ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6}
export async function indexedDigest(V,F,api=globalThis.crypto){requireIt(api?.subtle,'SHA indisponível');const buf=new Uint8Array(16+V.byteLength+F.byteLength),d=new DataView(buf.buffer);d.setBigUint64(0,BigInt(V.length),true);d.setBigUint64(8,BigInt(F.length),true);for(let i=0;i<V.length;i++)d.setFloat32(16+4*i,V[i],true);for(let i=0;i<F.length;i++)d.setUint32(16+V.byteLength+4*i,F[i],true);return Array.from(new Uint8Array(await api.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function previewPairedFlaps(source,request){
 const V=source?.vertices,F=source?.faces;
 requireIt(source?.role==='base'&&source.unit==='mm'&&S.test(source.sha256)&&source.sha256===request?.expectedBaseHash,'base não verificada');
 requireIt(request.reviewPattern===true&&typeof request.measurementBasis==='string'&&request.measurementBasis.trim().length>=8&&Number.isFinite(request.surfaceBudgetMm)&&request.surfaceBudgetMm>0,'orçamento e padrão exigem revisão explícita');
 requireIt(V instanceof Float32Array&&F instanceof Uint32Array&&V.length%3===0&&F.length%3===0&&V.length>=12&&F.length>=12&&V.length/3<=2000000&&F.length/3<=1600000,'limites da malha');
 requireIt(S.test(request.expectedIndexedDigest)&&await indexedDigest(V,F)===request.expectedIndexedDigest,'índice da fonte diverge');
 const nv=V.length/3,nf=F.length/3,k=nv+1,key=(a,b)=>Math.min(a,b)*k+Math.max(a,b);
 requireIt(V.every(Number.isFinite)&&F.every(x=>x<nv),'coordenadas inválidas');
 const keys=new Float64Array(F.length);
 for(let i=0;i<F.length;i+=3){const a=F[i],b=F[i+1],c=F[i+2];requireIt(a!==b&&a!==c&&b!==c&&area(V,a,b,c)>0,'triângulo degenerado: revisão separada');for(let j=i;j<i+3;j++)keys[j]=key(F[j],F[next(j)])}
 keys.sort();
 const counts=new Uint8Array(keys.length);let n=0,open=0,nm=0;
 for(let i=0;i<keys.length;){let j=i+1;while(j<keys.length&&keys[j]===keys[i])j++;const degree=j-i;requireIt(degree<=3,'mais de três faces por aresta');keys[n]=keys[i];counts[n++]=degree;open+=degree===1;nm+=degree===3;i=j}
 requireIt(open>0&&open===nm,'não corresponde a abas pareadas');
 function lookup(x){let lo=0,hi=n-1;while(lo<=hi){const m=(lo+hi)>>>1;if(keys[m]===x)return m;if(keys[m]<x)lo=m+1;else hi=m-1}throw Error('HOLD: aresta ausente')}
 const edgeIndex=new Uint32Array(F.length);
 for(let i=0;i<F.length;i++)edgeIndex[i]=lookup(key(F[i],F[next(i)]));
 const selected=new Uint8Array(nf),removedIncidences=new Uint8Array(n);
 let num=0,removedArea=0;
 for(let i=0;i<F.length;i+=3){const deg=[counts[edgeIndex[i]],counts[edgeIndex[i+1]],counts[edgeIndex[i+2]]].sort();if(deg[0]===1&&deg[1]===2&&deg[2]===3){selected[i/3]=1;num++;removedArea+=area(V,F[i],F[i+1],F[i+2]);for(let j=i;j<i+3;j++)removedIncidences[edgeIndex[j]]++}}
 requireIt(num===open&&num>0,'nem todas as anomalias pertencem ao padrão');
 for(let e=0;e<n;e++){const c=counts[e],r=removedIncidences[e];requireIt(c===1?r===1:c===3?r===1:r===0||r===2,'remoção não fecha todas as arestas')}
 const kept=new Uint8Array(nv),outF=new Uint32Array((nf-num)*3),removedFaces=new Uint32Array(num);let off=0,rm=0;
 for(let i=0;i<nf;i++){if(selected[i]){removedFaces[rm++]=i;continue}for(let j=0;j<3;j++){const a=F[3*i+j];kept[a]=1;outF[off++]=a}}
 let deviation=0;
 for(const i of removedFaces){const a=[F[3*i],F[3*i+1],F[3*i+2]],shared=a.filter(x=>kept[x]);requireIt(shared.length,'aba sem vértice comum retido');deviation=Math.max(deviation,Math.min(...shared.map(x=>Math.max(...a.map(y=>dist(V,x,y))))))}
 requireIt(deviation<=request.surfaceBudgetMm,'limite superior de desvio excede orçamento');
 // Degree-two orientation and vertex fan proof; no shared vertices among distinct fans.
 const facesDsu=dsu(outF.length/3),cornerDsu=dsu(outF.length);
 const first=new Int32Array(n);first.fill(-1);
 for(let i=0;i<outF.length;i++){const a=outF[i],b=outF[next(i)],e=lookup(key(a,b)),j=first[e];if(j<0){requireIt(j===-1,'aresta repetida');first[e]=i}else{requireIt(a===outF[next(j)]&&b===outF[j],'orientação incompatível');cornerDsu.join(i,next(j));cornerDsu.join(next(i),j);facesDsu.join(Math.floor(i/3),Math.floor(j/3));first[e]=-2}}
 for(let e=0;e<n;e++)requireIt(counts[e]-removedIncidences[e]===0?first[e]===-1:first[e]===-2,'aresta residual');
 const fan=new Int32Array(nv);fan.fill(-1);for(let i=0;i<outF.length;i++){const a=outF[i],r=cornerDsu.root(i);if(fan[a]===-1)fan[a]=r;else requireIt(fan[a]===r,'vértice com múltiplos leques')}
 const shells=new Map();let retainedArea=0;
 for(let i=0;i<outF.length;i+=3){const r=facesDsu.root(i/3),a=outF[i],b=outF[i+1],c=outF[i+2],row=shells.get(r)||{faces:0,signedVolume:0};row.faces++;row.signedVolume+=volume(V,a,b,c);shells.set(r,row);retainedArea+=area(V,a,b,c)}
 requireIt([...shells.values()].every(x=>Number.isFinite(x.signedVolume)&&x.signedVolume>0),'casca sem volume orientado positivo');
 const map=new Uint32Array(nv);let count=0;for(let i=0;i<nv;i++)if(kept[i])map[i]=count++;const outV=new Float32Array(count*3);for(let i=0;i<nv;i++)if(kept[i])outV.set(V.subarray(i*3,i*3+3),map[i]*3);for(let i=0;i<outF.length;i++)outF[i]=map[outF[i]];
 requireIt(await indexedDigest(V,F)===request.expectedIndexedDigest,'fonte mudou durante prévia');
 return {schema:'roboficina.scanner.paired-flap-preview/1',status:'HOLD_INDEPENDENT_KERNEL_AND_REVIEW',sourceSha256:source.sha256,sourceIndexedDigest:request.expectedIndexedDigest,derivativeIndexedDigest:await indexedDigest(outV,outF),vertices:outV,faces:outF,removedFaces,metrics:{boundaryBefore:open,nonmanifoldBefore:nm,boundaryAfter:0,nonmanifoldAfter:0,shells:[...shells.values()],removedAreaMm2:removedArea,retainedAreaMm2:retainedArea,surfaceDeviationUpperBoundMm:deviation,physicalVolumeComparison:null},geometryOnly:true,sourcePreserved:true,cutAllowed:false,manufactureAllowed:false,powerAllowed:false,mechanicsValidated:false,electronicsValidated:false};
}

