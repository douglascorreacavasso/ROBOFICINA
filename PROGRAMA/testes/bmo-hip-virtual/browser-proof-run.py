
import pathlib, sys, json, hashlib, time
from playwright.sync_api import sync_playwright
base=pathlib.Path(sys.argv[1])
exe=base/"cft/chrome-headless-shell-linux64/chrome-headless-shell"
host="http://127.0.0.1:18176"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(exe),headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--no-first-run","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-proxy-server"])
 records=[]
 for i in range(2):
  ctx=b.new_context(service_workers="block",viewport={"width":850,"height":660})
  blocked=[];logs=[];errors=[];requests=[]
  def route(r):
   if r.request.url.startswith(host+"/"):r.continue_()
   else:blocked.append(r.request.url.split(":",1)[0]);r.abort()
  ctx.route("**/*",route)
  page=ctx.new_page()
  page.on("console",lambda m: logs.append((m.type,m.text[:200])))
  page.on("pageerror",lambda f: errors.append(str(f)[:250]))
  page.on("request",lambda r: requests.append(r.url.replace(host,"")))
  page.goto(host+"/",wait_until="load",timeout=15000)
  # Render and expression callbacks update only the fixture's own DOM.
  page.wait_for_function("document.querySelector('#result').textContent.startsWith('{')",timeout=12000)
  v=json.loads(page.locator("#result").text_content())
  v["blockedNonLoopbackRequests"]=len(blocked);v["observedRequests"]=len(requests)
  if v.get("error"):v["localConsole"]=logs[-6:];v["pageErrors"]=errors
  records.append(v)
  ctx.close()
 b.close()
p1,p2=records
stable=lambda x:{k:v for k,v in x["observation"].items() if k!="metrics"}
result={"runs":records,"browser":"Chrome Headless Shell 151.0.7922.34 / software WebGL","passes":all(x.get("virtual_world_reused") and x["checks"]==10 and not x["blockedNonLoopbackRequests"] for x in records)}
if result["passes"]:
 result["repeat_trace_equal"]=stable(p1)==stable(p2)
 result["trace_sha256"]=hashlib.sha256(json.dumps(stable(p1),sort_keys=True,separators=(",",":")).encode()).hexdigest()
 result["observation_source"]="ROBOFICINA native WebGL world + native Ator/Rosto on isolated display carrier"
 result["full_native_application"]=False
 result["hip_dungeon_runner"]=False
 result["browser_binary_sha256"]=hashlib.sha256(exe.read_bytes()).hexdigest()
base.joinpath("browser-evidence.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="runs"},ensure_ascii=False))
print(json.dumps(p1,ensure_ascii=False))
assert result["passes"] and result["repeat_trace_equal"]
