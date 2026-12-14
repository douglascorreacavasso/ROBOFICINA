"""Auditoria geométrica do gabarito CAD; sem ensaio mecânico."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import trimesh


def auditar(scad):
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / 'teste.stl'
        for lado in ('d', 'e'):
            for folga, passo in ((.1, 8), (.2, 9), (.4, 10)):
                out.unlink(missing_ok=True)
                run = subprocess.run(['openscad', '-D', f'lado="{lado}"', '-D', f'folga={folga}', '-D', f'passo_furos={passo}', '-o', str(out), str(scad.resolve())], capture_output=True, text=True, timeout=60)
                if run.returncode or 'ERROR:' in run.stderr or not out.exists():
                    raise RuntimeError(run.stderr)
                mesh = trimesh.load(out, force='mesh')
                parts = sorted(mesh.split(only_watertight=False), key=lambda p: p.volume)
                valid = len(parts) == 5 and all(p.is_watertight and p.is_winding_consistent and p.volume > 0 for p in parts)
                proxy = [p for p in parts if np.allclose(p.extents,[10,14,14],atol=1e-4)]
                expected = [52,74.7] if lado == 'd' else [-74.7,-52]
                valid = valid and len(proxy)==1 and np.allclose(mesh.bounds[:,0],expected,atol=1e-4) and abs(mesh.bounds[0,1]+10.5)<1e-4
                rows.append(dict(lado=lado,folga_mm=folga,passo_mm=passo,componentes=len(parts),faces=len(mesh.faces),volumes_mm3=[float(p.volume) for p in parts],ok=bool(valid)))
    return rows

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('scad',type=Path)
    args=parser.parse_args()
    rows=auditar(args.scad)
    print(json.dumps(rows,indent=2))
    raise SystemExit(0 if all(r['ok'] for r in rows) else 1)
