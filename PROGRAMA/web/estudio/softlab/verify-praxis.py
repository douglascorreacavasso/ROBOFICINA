"""Independent PRAXIS actual FK check of first two links of the virtual servo chain; no robot/hardware."""
import json,hashlib,sys,importlib.util,math,pathlib
source=pathlib.Path(sys.argv[1]); expected='d21faa1bcab5f82c065075a3be50109d84003169531563381a94343b95e90113'
assert hashlib.sha256(source.read_bytes()).hexdigest()==expected
spec=importlib.util.spec_from_file_location('praxis_approved_core',source);m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m)
rows=json.load(open(sys.argv[2],encoding='utf-8-sig'));res=[]
for r in rows:
 theta=math.radians(r['angle'])/r['segments']; l=r['lengthMm']/r['segments']/1000
 points=m.fk((theta/2,theta),(l,l));err=max(math.dist((a[0]*1000,a[1]*1000),tuple(b[:2])) for a,b in zip(points[1:],r['firstTwo']))
 assert err<=1e-9;res.append(err)
print(json.dumps({'source_sha256':expected,'cases':len(rows),'max_error_mm':max(res),'scope':'PRAXIS actual planar FK two links only; no dynamic or continuum model integration'},indent=2))
