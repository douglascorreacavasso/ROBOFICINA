export async function preview(canvas,path,status){
 const response=await fetch(path,{credentials:'omit',redirect:'error'});
 if(!response.ok)throw new Error('Sem malha');
 const reader=response.body.getReader();const dec=new TextDecoder();let n=0,s='';
 for(;;){const r=await reader.read();if(r.done)break;n+=r.value.length;if(n>9000000){await reader.cancel();throw new Error('Malha excede limite')}s+=dec.decode(r.value,{stream:true})}s+=dec.decode();
 const mesh=JSON.parse(s); if(typeof mesh.posicoes!=='string'||mesh.posicoes.length>4500000)throw new Error('Formato');
 const bytes=Uint8Array.from(atob(mesh.posicoes),c=>c.charCodeAt(0));
 if(bytes.length%12!==0)throw new Error('Formato');const verts=new Float32Array(bytes.buffer),pts=[];let max=1,minY=Infinity,maxY=-Infinity;
 for(let i=0;i<verts.length;i+=15){const x=verts[i],y=verts[i+1],z=verts[i+2];if(![x,y,z].every(Number.isFinite))throw new Error('Coordenada');pts.push([x,y,z]);max=Math.max(max,Math.hypot(x,z));minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 const ctx=canvas.getContext('2d');if(!ctx||!pts.length)throw new Error('Vazio');
 const scale=Math.min(2.2,240/max,375/Math.max(1,maxY-minY)),y0=(minY+maxY)/2;
 let angle=.55;
 function draw(){ctx.clearRect(0,0,600,450);let c=Math.cos(angle),s=Math.sin(angle);for(const [x,y,z] of pts){const d=x*s+z*c;ctx.fillStyle=d>0?'#61d6c3':'#245a5d';ctx.fillRect(300+scale*(x*c-z*s),225-scale*(y-y0),1.6,1.6)}}
 draw();const btn=document.createElement('button');btn.textContent='Girar prévia da casca';btn.onclick=()=>{angle+=Math.PI/8;draw()};canvas.after(btn);status.textContent='Casca do modelo original · projeção de pontos da malha, não é montagem nem validação.';
}
