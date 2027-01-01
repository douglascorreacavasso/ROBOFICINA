// Same Three.js kernel as Scanner CAD step. Distinct meshes remain in original coordinates.
const invariant=(x,msg)=>{if(!x)throw Error(msg)};
export function buildNativePreview(T,result) {
 invariant(result?.schema==='roboficina.scanner.segment-preview/1'&&result.pieces?.length===2&&result.status==='PREVIEW_REVIEW_REQUIRED'&&result.gif_allowed===false,'Prévia inválida');
 const group=new T.Group();
 const colors=[0x43d6a4,0x628be4];
 for(const [i,p] of result.pieces.entries()){
  invariant(p.vertices instanceof Float32Array&&p.faces instanceof Uint32Array&&p.faces.length>0,'Buffer geométrico inválido');
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p.vertices,3));geo.setIndex(new T.BufferAttribute(p.faces,1));geo.computeVertexNormals();geo.computeBoundingBox();
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:colors[i],roughness:.68,metalness:.05}));
  obj.name='Segmento '+(i+1);obj.userData={preview:true,part:i,sourceSha256:result.sourceSha256};
  group.add(obj);
 }
 group.updateMatrixWorld(true);
 return {group,bounds:new T.Box3().setFromObject(group)};
}
export function showNativePreviewIn(host,T,result) {
 // No file export/screenshot, no persistence. Draw only in existing Scanner host.
 const existing=host.querySelector('[data-segment-preview="r75"]');existing?.disposeNativePreview?.();existing?.remove();
 const doc=host.ownerDocument,section=doc.createElement('section');section.dataset.segmentPreview='r75';
 const title=doc.createElement('h4');title.textContent='Prévia geométrica — dois segmentos';section.append(title);
 const subtitle=doc.createElement('p');subtitle.textContent='Verde e azul: partes distintas, na posição original. Pendente revisão das juntas e motores.';section.append(subtitle);
 const {group,bounds}=buildNativePreview(T,result),scene=new T.Scene();scene.background=new T.Color(0x132530);scene.add(group);
 scene.add(new T.HemisphereLight(0xe2f9ff,0x283c42,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(100,150,180);scene.add(light);
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),radius=Math.max(size.length()/2,1);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(1);
 const w=Math.max(320,Math.min(host.clientWidth||640,900));renderer.setSize(w,380);section.append(renderer.domElement);
 const cam=new T.PerspectiveCamera(40,w/380,Math.max(.01,radius/100),radius*30),draw=(az,explode=0)=>{
  const a=az*Math.PI/180;cam.position.set(center.x+Math.sin(a)*radius*3,center.y+radius*1.3,center.z+Math.cos(a)*radius*3);cam.lookAt(center);
  const normal=result.plane.normal;
  for(let i=0;i<2;i++)group.children[i].position.set(...normal.map(x=>x*radius*explode*(i===0?1:-1)));
  renderer.render(scene,cam);
 };
 const orbit=doc.createElement('input');orbit.type='range';orbit.min='-180';orbit.max='180';orbit.value='40';orbit.setAttribute('aria-label','Orbitar prévia');
 const separate=doc.createElement('input');separate.type='range';separate.min='0';separate.max='0.4';separate.step='0.02';separate.value='0';separate.setAttribute('aria-label','Separar visualmente, não altera geometria');
 const label=doc.createElement('p');label.textContent='Separação visual apenas; zero corresponde à carcaça original.';section.append(orbit,separate,label);
 orbit.oninput=separate.oninput=()=>draw(Number(orbit.value),Number(separate.value));host.append(section);draw(40);
 let disposed=false, observer=null;
 section.disposeNativePreview=()=>{if(disposed)return;disposed=true;observer?.disconnect();orbit.oninput=separate.oninput=null;for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose()}renderer.dispose();};
 if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!section.isConnected)section.disposeNativePreview()});observer.observe(doc.body,{childList:true,subtree:true})}
 return section;
}
