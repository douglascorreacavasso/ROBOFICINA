// Auditoria/reparo conservador de malhas triangulares. Originais nunca alterados.
export function dec64(s){
 if(typeof s!=='string'||s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Base64 inválido');
 const tab='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',out=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));
 let p=0;for(let i=0;i<s.length;i+=4){const n=(tab.indexOf(s[i])<<18)|(tab.indexOf(s[i+1])<<12)|(Math.max(0,tab.indexOf(s[i+2]))<<6)|Math.max(0,tab.indexOf(s[i+3]));if(p<out.length)out[p++]=n>>16;if(p<out.length)out[p++]=n>>8;if(p<out.length)out[p++]=n;}return out;
}
export function enc64(a){const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),t='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let s='';for(let i=0;i<b.length;i+=3){const n=(b[i]<<16)|((b[i+1]||0)<<8)|(b[i+2]||0);s+=t[n>>18]+t[(n>>12)&63]+(i+1<b.length?t[(n>>6)&63]:'=')+(i+2<b.length?t[n&63]:'=');}return s;}
export function lerVisor(j){const p=dec64(j.posicoes),i=dec64(j.indices);if(p.length%12||i.length%12||!p.length||!i.length)throw Error('Formato inválido');const pos=new Float32Array(p.buffer),idx=new Uint32Array(i.buffer);if(j.n_vertices!=null&&j.n_vertices!==pos.length/3||j.n_triangulos!=null&&j.n_triangulos!==idx.length/3)throw Error('Contagem divergente');return {pos,idx};}
function preparar(p,idx,tol){
 if(!p.length||p.length%3||!idx.length||idx.length%3||!Number.isFinite(tol)||tol<0||tol>.001)throw Error('Entrada inválida');
 const v=[],map=new Map(),ids=new Uint32Array(p.length/3),f=[],seen=new Set();let deg=0,dup=0;
 for(let i=0;i<p.length;i+=3){const a=[p[i],p[i+1],p[i+2]];if(a.some(x=>!Number.isFinite(x)||Math.abs(x)>1e6))throw Error('Vértice inválido');const k=a.map(x=>tol?Math.round(x/tol):x).join(',');if(!map.has(k)){map.set(k,v.length);v.push(a);}ids[i/3]=map.get(k);}
 for(let i=0;i<idx.length;i+=3){const raw=[idx[i],idx[i+1],idx[i+2]];if(raw.some(x=>!Number.isSafeInteger(x)||x<0||x>=ids.length))throw Error('Índice inválido');const a=raw.map(x=>ids[x]),[x,y,z]=a.map(i=>v[i]),u=y.map((n,k)=>n-x[k]),w=z.map((n,k)=>n-x[k]);if(new Set(a).size!==3||Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])<=1e-9){deg++;continue;}const key=a.slice().sort((a,b)=>a-b).join(',');if(seen.has(key)){dup++;continue;}seen.add(key);f.push(a);}
 return {v,f,deg,dup};
}
function top(v,f){
 const edges=new Map(),adj=Array.from({length:f.length},()=>[]),border=new Map();
 const parent=Int32Array.from({length:f.length*3},(_,i)=>i);
 const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;},union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
 const corner=(i,x)=>i*3+f[i].indexOf(x),add=(a,b)=>{if(!border.has(a))border.set(a,[]);border.get(a).push(b);};
 for(let i=0;i<f.length;i++)for(let k=0;k<3;k++){const a=f[i][k],b=f[i][(k+1)%3],lo=Math.min(a,b),hi=Math.max(a,b),key=lo+','+hi;let e=edges.get(key);if(!e){e={lo,hi,u:[]};edges.set(key,e);}e.u.push({i,dir:a===lo?1:-1});}
 let abertas=0,nm=0,ori=0;for(const e of edges.values()){if(e.u.length===1){abertas++;add(e.lo,e.hi);add(e.hi,e.lo);}else if(e.u.length>2)nm++;else{const [a,b]=e.u,flip=a.dir===b.dir;if(flip)ori++;adj[a.i].push([b.i,flip]);adj[b.i].push([a.i,flip]);union(corner(a.i,e.lo),corner(b.i,e.lo));union(corner(a.i,e.hi),corner(b.i,e.hi));}}
 const fans=new Map();for(let i=0;i<f.length;i++)for(let k=0;k<3;k++){const a=f[i][k];if(!fans.has(a))fans.set(a,new Set());fans.get(a).add(find(i*3+k));}
 const loops=[],visited=new Set();let complexas=0;for(const a of border.keys()){if(visited.has(a))continue;const q=[a],c=[];visited.add(a);while(q.length){const x=q.pop();c.push(x);for(const y of border.get(x))if(!visited.has(y)){visited.add(y);q.push(y);}}if(c.every(x=>border.get(x).length===2))loops.push(c);else complexas++;}
 const flags=new Int8Array(f.length).fill(-1),comps=[];let contrad=0;for(let i=0;i<f.length;i++){if(flags[i]!==-1)continue;flags[i]=0;const q=[i],c=[];while(q.length){const x=q.pop();c.push(x);for(const [y,flip] of adj[x]){const n=flags[x]^(flip?1:0);if(flags[y]===-1){flags[y]=n;q.push(y);}else if(flags[y]!==n)contrad++;}}comps.push(c);}
 return {edges,flags,comps,loops,abertas,nm,ori,verticesNM:[...fans.values()].filter(x=>x.size>1).length,complexas,contrad:contrad/2};
}
const resumo=(m,t)=>({vertices:m.v.length,faces:m.f.length,degeneradas:m.deg,duplicadas:m.dup,arestasAbertas:t.abertas,arestasNaoManifold:t.nm,verticesNaoManifold:t.verticesNM,orientacao:t.ori,loopsAbertos:t.loops.length,bordasComplexas:t.complexas,componentes:t.comps.length,contradicoes:t.contrad});
const vol=(v,f)=>{const [a,b,c]=f.map(i=>v[i]);return (a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;};
export function repararMalha(pos,idx,{tolerancia=.0001,fecharTriangulosAte=0}={}){
 if(!Number.isFinite(fecharTriangulosAte)||fecharTriangulosAte<0||fecharTriangulosAte>2)throw Error('Fechamento: 0–2 mm');
 const m=preparar(pos,idx,tolerancia),t=top(m.v,m.f),antes=resumo(m,t),f=m.f.map(x=>x.slice());let invertidas=0,fechadas=0;
 if(!t.contrad)for(let i=0;i<f.length;i++)if(t.flags[i]){[f[i][1],f[i][2]]=[f[i][2],f[i][1]];invertidas++;}
 if(fecharTriangulosAte&&!t.nm&&!t.contrad){const u=top(m.v,f);for(const loop of u.loops){if(loop.length!==3)continue;const [a,b,c]=loop,d=(x,y)=>Math.hypot(...m.v[x].map((n,k)=>n-m.v[y][k]));if(d(a,b)+d(b,c)+d(c,a)>fecharTriangulosAte)continue;const e=u.edges.get(Math.min(a,b)+','+Math.max(a,b)),face=e.u[0].dir===(a<b?1:-1)?[b,a,c]:[a,b,c];if(f.some(x=>x.every(y=>face.includes(y))))continue;f.push(face);fechadas++;}}
 const u=top(m.v,f);if(!u.contrad&&!u.nm){const abertas=new Set();for(const e of u.edges.values())if(e.u.length!==2)for(const a of e.u)abertas.add(a.i);for(const c of u.comps)if(!c.some(i=>abertas.has(i))&&c.reduce((n,i)=>n+vol(m.v,f[i]),0)<0)for(const i of c){[f[i][1],f[i][2]]=[f[i][2],f[i][1]];invertidas++;}}
 const outPos=Float32Array.from(m.v.flat()),outIdx=Uint32Array.from(f.flat());if(!outIdx.length)return {antes,depois:null,invertidas,fechadas,aprovadoTopologia:false,pos:outPos,idx:outIdx};
 const mm=preparar(outPos,outIdx,0),depois=resumo(mm,top(mm.v,mm.f));
 return {antes,depois,invertidas,fechadas,aprovadoTopologia:!(depois.degeneradas||depois.duplicadas||depois.arestasAbertas||depois.arestasNaoManifold||depois.verticesNaoManifold||depois.orientacao||depois.contradicoes),pos:outPos,idx:outIdx};
}
