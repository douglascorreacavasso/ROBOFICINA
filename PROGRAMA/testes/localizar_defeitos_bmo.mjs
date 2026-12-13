// Diagnóstico localizado, somente leitura. Coordenadas do visor em mm.
export function localizarDefeitos(pos, idx, {tol=0.0001, planoFrontal=null}={}) {
  if (!Number.isFinite(tol)||tol<=0||pos.length%3||idx.length%3) throw Error('Entrada inválida');
  const pts=[], mapa=new Map(), weld=new Uint32Array(pos.length/3), edges=new Map(), seen=new Map(), degenerados=[], duplicados=[], invertidos=[];
  for(let i=0;i<pos.length;i+=3){
    const p=[pos[i],pos[i+1],pos[i+2]];
    if(!p.every(Number.isFinite))throw Error('Vértice inválido '+i/3);
    const k=p.map(v=>Math.round(v/tol)).join(',');
    if(!mapa.has(k)){mapa.set(k,pts.length);pts.push(p);}
    weld[i/3]=mapa.get(k);
  }
  for(let i=0;i<idx.length;i+=3){
    const face=i/3, raw=[idx[i],idx[i+1],idx[i+2]];
    if(raw.some(v=>!Number.isInteger(v)||v<0||v>=weld.length))throw Error('Índice inválido '+face);
    const f=raw.map(v=>weld[v]), [a,b,c]=raw.map(v=>[pos[3*v],pos[3*v+1],pos[3*v+2]]);
    const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(new Set(f).size<3||Math.hypot(...n)<1e-9){degenerados.push({face,centro:a.map((v,k)=>(v+b[k]+c[k])/3)});continue;}
    if(planoFrontal!==null&&[a,b,c].every(p=>Math.abs(p[2]-planoFrontal)<tol)&&n[2]<0)invertidos.push({face,centro:a.map((v,k)=>(v+b[k]+c[k])/3)});
    const fk=[...f].sort((a,b)=>a-b).join(',');
    if(seen.has(fk))duplicados.push({face,original:seen.get(fk)});else seen.set(fk,face);
    for(let k=0;k<3;k++){const x=f[k],y=f[(k+1)%3],lo=Math.min(x,y),hi=Math.max(x,y),key=lo+','+hi;
      let e=edges.get(key);if(!e){e={lo,hi,faces:[],saldo:0};edges.set(key,e);}
      e.faces.push(face);e.saldo+=x===lo?1:-1;
    }
  }
  const abertas=[],naoManifold=[],orientacao=[];
  for(const e of edges.values()){if(e.faces.length===1)abertas.push(e);else if(e.faces.length>2)naoManifold.push(e);else if(e.saldo!==0)orientacao.push(e);}
  const detalhar=e=>({a:pts[e.lo],b:pts[e.hi],faces:e.faces,comprimento:Math.hypot(...pts[e.lo].map((v,k)=>v-pts[e.hi][k]))});
  const adj=new Map();
  for(const e of abertas){for(const [a,b] of [[e.lo,e.hi],[e.hi,e.lo]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push(b);}}
  const visit=new Set(), componentes=[];
  for(const start of adj.keys()){if(visit.has(start))continue;const q=[start];visit.add(start);
    for(let i=0;i<q.length;i++)for(const b of adj.get(q[i]))if(!visit.has(b)){visit.add(b);q.push(b);}
    const graus=q.map(v=>adj.get(v).length), min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let comprimento=0;
    for(const v of q){for(let k=0;k<3;k++){min[k]=Math.min(min[k],pts[v][k]);max[k]=Math.max(max[k],pts[v][k]);}for(const w of adj.get(v))comprimento+=Math.hypot(...pts[v].map((x,k)=>x-pts[w][k]))/2;}
    componentes.push({tipo:graus.every(d=>d===2)?'ciclo':graus.filter(d=>d===1).length===2&&graus.every(d=>d<=2)?'cadeia':'ramificado',vertices:q.length,arestas:graus.reduce((s,d)=>s+d,0)/2,comprimento,min,max});
  }
  return {criterio:{tol,planoFrontal,agrupamento:'célula arredondada, não distância euclidiana'},contagem:{degenerados:degenerados.length,duplicados:duplicados.length,invertidos:invertidos.length,abertas:abertas.length,naoManifold:naoManifold.length,orientacao:orientacao.length},componentes,degenerados,duplicados,invertidos,abertas:abertas.map(detalhar),naoManifold:naoManifold.map(detalhar),orientacao:orientacao.map(detalhar)};
}
