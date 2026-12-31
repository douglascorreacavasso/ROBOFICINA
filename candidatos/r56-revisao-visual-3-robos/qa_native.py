
import os,pathlib,threading,mimetypes,json,base64,time,sys,traceback
from urllib.parse import urlparse,unquote
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from playwright.sync_api import sync_playwright
local=pathlib.Path(os.environ["LOCALAPPDATA"]);base=local/"Programs/ROBOFICINA/PROGRAMA";stage=local/"ROBOFICINA/revisoes/R56-referencias-20261231";out=stage/"provas";out.mkdir(exist_ok=True)
web=base/"web";nuc=base/"nucleo/web";over=stage/"web"
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def response(self,body,status=200,typ="application/json"):
  self.send_response(status);self.send_header("Content-Type",typ);self.send_header("Cache-Control","no-store");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
 def do_POST(self):
  # No real native service calls, no writes to production, no learned data.
  self.response(b'{"ok":false,"erro":"Auditoria isolada: operacao indisponivel"}')
 def do_GET(self):
  path=unquote(urlparse(self.path).path);rel=path.strip("/")
  if ".." in pathlib.PurePosixPath(rel).parts or "\\" in rel:self.response(b"denied",403,"text/plain");return
  if rel.startswith("nucleo/"):roots=[nuc];rel=rel[len("nucleo/"):]
  elif rel.startswith("legacy/"):roots=[web];rel=rel[len("legacy/"):]
  elif rel.startswith("api/"):self.response(b'{"ok":false,"erro":"Auditoria isolada"}');return
  else:roots=[over,web]
  rel=rel or "index.html"
  for root in roots:
   f=(root/rel).resolve()
   if f.is_relative_to(root.resolve()) and f.is_file():
    typ=mimetypes.guess_type(f.name)[0] or "application/octet-stream"
    if f.suffix==".js":typ="text/javascript"
    self.response(f.read_bytes(),typ=typ);return
  self.response(b"not found",404,"text/plain")
server=ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();port=server.server_port
models=[("cao_azul_grande","atento"),("bailarina_22","arabesque"),("aranha_azul_pro","inclinar")]
proof={"engine":"Installed native ROBOFICINA web app plus exact scoped candidate JS overlay; offline API stub, no production mutations","port":port,"models":{},"errors":[]}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--disable-extensions","--use-angle=swiftshader","--enable-unsafe-swiftshader","--renderer-process-limit=1","--disable-background-networking"])
 context=browser.new_context(viewport={"width":1280,"height":900},device_scale_factor=1)
 context.route("**/*", lambda route: route.continue_() if route.request.url.startswith("http://127.0.0.1:"+str(port)+"/") or route.request.url.startswith(("data:","blob:")) else route.abort())
 for rid,pose in models:
  print("TEST",rid,flush=True)
  page=context.new_page();errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  try:
   page.goto(f"http://127.0.0.1:{port}/?robo={rid}&foto=1&cru=1&vista=tres4",wait_until="domcontentloaded",timeout=45000)
   page.wait_for_function("rid=>window.__app && window.__pronto===true && window.__app.ator?.R?.id===rid",arg=rid,timeout=45000)
   page.wait_for_timeout(600)
   r=page.evaluate("""async ([id,pose])=>{
    const a=window.__app,R=a.ator.R,T=await import('three').catch(()=>null),THREE=T||await import('/nucleo/vendor/three/three.module.min.js');
    const load=[];R.grupo.traverse(o=>{if(o.userData.carga)load.push(o.userData.carga)});await Promise.all(load);
    const snap=()=>{R.grupo.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(R.grupo,true),s=b.getSize(new THREE.Vector3());let meshes=0,triangles=0,finite=true;R.grupo.traverse(o=>{if(o.isMesh){meshes++;const p=o.geometry?.attributes.position;triangles+=(o.geometry?.index?.count||p?.count||0)/3;if(p)for(let i=0;i<p.array.length;i++)if(!Number.isFinite(p.array[i]))finite=false;}});return {bounds:s.toArray(),min:b.min.toArray(),max:b.max.toArray(),meshes,triangles,finite}};
    const initial=snap(), joints=Object.entries(R.juntas).map(([n,j])=>({name:n,axis:j.eixo,min:j.min,max:j.max}));
    const poses={};for(const name of Object.keys(R.posesVirtuais)){R.aplicarPoseVirtual(name);poses[name]=snap();if(!poses[name].finite)throw Error("invalid geometry "+name);}
    // Native renderer and transferred candidate actual geometry. Studio crop only removes environmental desk/plant.
    const M=a.M,renderer=M.renderer,scene=M.cena;renderer.setPixelRatio(1);renderer.setSize(1440,1000,false);renderer.setScissorTest(false);renderer.setViewport(0,0,1440,1000);
    M.camera.aspect=1.44;M.camera.updateProjectionMatrix();
    for(const o of scene.children)if(o!==R.grupo&&!o.isLight)o.visible=false;
    R.grupo.visible=true;scene.background=new THREE.Color(0x283d50);
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(10000,10000),new THREE.MeshStandardMaterial({color:0x637587,roughness:.79,metalness:.02}));plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
    renderer.shadowMap.enabled=true;M.sol.castShadow=true;M.sol.shadow.mapSize.set(1024,1024);
    const capture=(mode)=>{
      R.grupo.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(R.grupo,true),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),d=Math.max(s.x,s.y,s.z)*2.48+s.z*.22;
      plane.position.y=b.min.y-.45;
      M.sol.shadow.camera.left=-Math.max(s.x,s.y,s.z);M.sol.shadow.camera.right=Math.max(s.x,s.y,s.z);M.sol.shadow.camera.top=Math.max(s.x,s.y,s.z);M.sol.shadow.camera.bottom=-Math.max(s.x,s.y,s.z);M.sol.shadow.camera.updateProjectionMatrix();
      if(mode==='front')M.camera.position.set(c.x,c.y+.08*d,c.z+d);
      else if(mode==='side')M.camera.position.set(c.x+d,c.y+.08*d,c.z);
      else M.camera.position.set(c.x-.54*d,c.y+.14*d,c.z+.84*d);
      M.camera.lookAt(c);renderer.render(scene,M.camera);return renderer.domElement.toDataURL('image/png');
    };
    R.aplicarPoseVirtual('neutra');const neutral=capture('three');
    R.aplicarPoseVirtual(pose);const posed=capture('three');
    const front=capture('front'),side=capture('side');
    let originalLegProof=null;
    if(id==='aranha_azul_pro'){
      const {criarRobo}=await import('/robos.js'),old=criarRobo('aranha_azul',true);
      const p=[];old.grupo.traverse(o=>{if(o.userData.carga)p.push(o.userData.carga)});await Promise.all(p);
      const names=['Alavanca da perna','Casca de cima da perna','Marca branca da perna (pintura)','Casca de baixo da perna','Sapata preta','Luz do pé'];
      let checked=0;const rows=[];
      const sameGeometry=(o,q)=>{
        const ma=[],mb=[];o.traverse(x=>{if(x.isMesh)ma.push(x)});q.traverse(x=>{if(x.isMesh)mb.push(x)});
        if(ma.length!==mb.length||!ma.length)return false;
        for(let k=0;k<ma.length;k++){const a=ma[k].geometry.attributes.position.array,b=mb[k].geometry.attributes.position.array;if(a.length!==b.length||a.some((v,i)=>v!==b[i]))return false;}
        return true;
      };
      for(const n of names){const a=R.pecas.filter(o=>o.userData.peca.nome===n),b=old.pecas.filter(o=>o.userData.peca.nome===n);
        if(a.length!==6||b.length!==6||!a.every((o,i)=>sameGeometry(o,b[i])))throw Error('Malha original divergiu '+n);
        checked+=a.length;rows.push({part:n,exactCopies:a.length});
      }
      originalLegProof={mode:'exact numeric position attribute equality to installed original constructor',pieces:checked,rows};
    }
    const geom=R.pecas.map(o=>({nome:o.userData.peca.nome,categoria:o.userData.peca.categoria,imprimivel:!!o.userData.peca.imprimivel}));
    return {originalLegProof,id,Rnome:R.nome,initial,poses,joints,parts:geom,legCount:joints.filter(j=>/^perna_[1-6]$/.test(j.name)).length,oldSkirt:geom.some(x=>/petala|saia|tutu/i.test(x.nome)),oldSphere:geom.some(x=>/esfera de tra/i.test(x.nome)),evidence:R.evidencia,images:{neutral,posed,front,side},pageErrors:window.__erros||[]};
   }""",[rid,pose])
   for typ,data in r.pop("images").items():
    (out/(rid+"-"+typ+".png")).write_bytes(base64.b64decode(data.split(",",1)[1]))
   assert r["evidence"]["revisaoVisual"]=="R56" and r["initial"]["finite"] and r["initial"]["meshes"]>10
   assert not r["oldSkirt"] and not r["oldSphere"]
   assert not any(x["imprimivel"] for x in r["parts"])
   if rid=="aranha_azul_pro":assert r["legCount"]==6
   if rid=="bailarina_22":assert 218<=r["poses"]["neutra"]["bounds"][1]<=222
   r["javascript_pageerrors"]=errors
   proof["models"][rid]=r
   print("OK",rid,"parts",len(r["parts"]),"joints",len(r["joints"]),"meshes",r["initial"]["meshes"],"triangles",r["initial"]["triangles"],"size",r["poses"]["neutra"]["bounds"],"errors",errors,flush=True)
  except Exception as e:
   proof["errors"].append({"id":rid,"error":str(e),"pageerrors":errors});print("FAIL",rid,str(e),errors,flush=True)
   try:page.screenshot(path=str(out/(rid+"-debug.png")))
   except:pass
  finally:page.close()
 browser.close()
server.shutdown()
(out/"QA-NATIVO-R56.json").write_text(json.dumps(proof,ensure_ascii=False,indent=2),encoding="utf-8")
print("SUMMARY",len(proof["models"]),len(proof["errors"]),flush=True)
if proof["errors"]:sys.exit(1)

