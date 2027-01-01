// Existing Three.js scanner host; preview only, no export, storage, print or cut.
const need=(v,m)=>{if(!v)throw Error('HOLD: '+m)};
export function buildNativeRepairPreview(T,{result,kernel,removedPatch}){
 need(result?.schema==='roboficina.scanner.paired-flap-preview/1'&&kernel?.schema==='roboficina.scanner.kernel-repair-check/1'&&result.derivativeIndexedDigest===kernel.derivativeIndexedDigest&&!result.cutAllowed&&!kernel.cutAllowed,'recibo geométrico inválido');
 need(result.vertices instanceof Float32Array&&result.faces instanceof Uint32Array&&removedPatch instanceof Float32Array&&removedPatch.length===result.removedFaces.length*9,'mapa de faces inválido');
 const group=new T.Group(),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(result.vertices.slice(),3));geo.setIndex(new T.BufferAttribute(result.faces.slice(),1));geo.computeVertexNormals();geo.computeBoundingBox();
 const retained=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x74bfc3,roughness:.72,metalness:.04}));retained.name='Derivada provisória';group.add(retained);
 const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(removedPatch.slice(),3));rg.computeVertexNormals();
 const removed=new T.Mesh(rg,new T.MeshStandardMaterial({color:0xff732a,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));removed.name='Faces propostas para remoção — fantasma';group.add(removed);
 group.updateMatrixWorld(true);return {group,removed,bounds:new T.Box3().setFromObject(retained)};
}
export function showNativeRepairPreviewIn(host,T,packet){
 const previous=host.querySelector('[data-native-repair-viewer]');previous?.disposeNativePreview?.();previous?.remove();
 const doc=host.ownerDocument,section=doc.createElement('section');section.dataset.nativeRepairViewer='r1';
 const title=doc.createElement('h4');title.textContent='Prévia de reparo — faces propostas em laranja';section.append(title);
 const msg=doc.createElement('p');msg.textContent='Azul: carcaça provisória. Laranja: regiões propostas para remoção. Revisão independente pendente. Sem corte, sem fabricação e sem salvar.';section.append(msg);
 const {group,removed,bounds}=buildNativeRepairPreview(T,packet),scene=new T.Scene();scene.background=new T.Color(0x132530);scene.add(group);
 scene.add(new T.HemisphereLight(0xe2f9ff,0x283c42,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(100,150,180);scene.add(light);
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),radius=Math.max(size.length()/2,1),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(1);
 const w=Math.max(320,Math.min(host.clientWidth||640,900));renderer.setSize(w,380);section.append(renderer.domElement);
 const cam=new T.PerspectiveCamera(40,w/380,Math.max(.01,radius/100),radius*30);const orbit=doc.createElement('input');orbit.type='range';orbit.min='-180';orbit.max='180';orbit.value='40';orbit.setAttribute('aria-label','Orbitar prévia de reparo');
 const ghost=doc.createElement('input');ghost.type='checkbox';ghost.checked=true;const lab=doc.createElement('label');lab.append(ghost,doc.createTextNode(' Mostrar faces propostas'));
 const draw=()=>{const a=Number(orbit.value)*Math.PI/180;cam.position.set(center.x+Math.sin(a)*radius*3,center.y+radius*1.3,center.z+Math.cos(a)*radius*3);cam.lookAt(center);removed.visible=ghost.checked;renderer.render(scene,cam)};
 orbit.oninput=ghost.onchange=draw;section.append(orbit,lab);host.append(section);draw();
 let disposed=false,observer=null;section.disposeNativePreview=()=>{if(disposed)return;disposed=true;observer?.disconnect();orbit.oninput=ghost.onchange=null;for(const m of group.children){m.geometry.dispose();m.material.dispose()}renderer.dispose()};
 if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!section.isConnected)section.disposeNativePreview()});observer.observe(doc.body,{childList:true,subtree:true})}
 return section;
}
