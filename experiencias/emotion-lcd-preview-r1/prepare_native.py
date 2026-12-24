"""Copy only six pinned, public source/vendor files from explicit local source trees."""
import argparse,hashlib,json,shutil
from pathlib import Path
PINS={
 'native/lcd.js':('emotion','app/lcd.js','f54d72cb489e7cf16060acf0f8877eec7dc221ef'),
 'native/pecas.js':('robot','PROGRAMA/nucleo/web/pecas.js','ae3b4b13a7836502d2cdd8da7be96cb36e7492f6'),
 'native/three/three.module.min.js':('robot','PROGRAMA/nucleo/web/vendor/three/three.module.min.js','9807b610d02fd0a1833fa7ceae44239652c78f3c'),
 'native/three/addons/geometries/RoundedBoxGeometry.js':('robot','PROGRAMA/nucleo/web/vendor/three/addons/geometries/RoundedBoxGeometry.js','8baa16822365c47ba55695ee439b4981e89d1c65'),
 'native/three/addons/utils/BufferGeometryUtils.js':('robot','PROGRAMA/nucleo/web/vendor/three/addons/utils/BufferGeometryUtils.js','087878da3e5f593f586ea421da522fc0a8244c85'),
 'native/three/LICENSE':('robot','PROGRAMA/nucleo/web/vendor/three/LICENSE','d07e209686512b9ac93d7df5481a4a6f622093e7')}
def blob(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--robot',required=True,type=Path);p.add_argument('--emotion',required=True,type=Path);p.add_argument('--node',action='store_true');a=p.parse_args()
 here=Path(__file__).resolve().parent
 if (here/'native').exists():raise SystemExit('A pasta native já existe; não sobrescrever. Use cópia de trabalho nova.')
 # Verify all source blobs before writing any dependency.
 payload={}
 for dst,(repo,src,h) in PINS.items():
  base=getattr(a,repo).resolve();f=base/src
  if not f.is_file() or not f.resolve().is_relative_to(base) or f.stat().st_size>800000:raise SystemExit('Fonte pinada ausente ou inválida: '+src)
  b=f.read_bytes()
  if blob(b)!=h:raise SystemExit('Blob não coincide: '+src)
  payload[dst]=b
 for dst,b in payload.items():
  f=here/dst;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
 if a.node:
  dest=here/'node_modules'/'three'
  if dest.exists():raise SystemExit('Dependência three existente; não sobrescrever.')
  (here/'native/three/package.json').write_text(json.dumps({'name':'three','version':'0.160.0','type':'module','exports':{'.':'./three.module.min.js','./addons/*':'./addons/*'}}),encoding='utf8')
  shutil.copytree(here/'native/three',dest)
 print('6/6 blobs pinados; dependências originais preservadas.')
if __name__=='__main__':main()
