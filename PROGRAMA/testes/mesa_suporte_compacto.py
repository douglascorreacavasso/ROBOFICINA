"""Auditoria do protótipo CAD (não valida resistência ou montagem)."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
import trimesh

parser = argparse.ArgumentParser()
parser.add_argument('scad', type=Path)
args = parser.parse_args()
rows = []
with tempfile.TemporaryDirectory() as tmp:
    for lado in ('d', 'e', 'par'):
        for diametro in (2, 3.2, 4.2):
            out = Path(tmp) / f'{lado}_{diametro}.stl'
            subprocess.run(['openscad', '-D', f'lado="{lado}"', '-D',
                            f'diametro_furo={diametro}', '-o', str(out), str(args.scad.resolve())],
                           check=True, capture_output=True, text=True)
            m = trimesh.load(out, force='mesh')
            bounds = m.bounds.tolist()
            expected = {'d': (54, 62), 'e': (-62, -54), 'par': (-62, 62)}[lado]
            components = len(m.split())
            ok = bool(m.is_watertight and m.is_winding_consistent and m.volume > 0
                      and components == (2 if lado == 'par' else 1)
                      and all(abs(bounds[k][0] - expected[k]) < 1e-4 for k in (0, 1))
                      and abs(bounds[0][1] + 5) < 1e-4 and abs(bounds[1][1] - 14.064) < 1e-4
                      and abs(bounds[0][2] - 10) < 1e-4 and abs(bounds[1][2] - 22) < 1e-4)
            rows.append(dict(lado=lado, diametro=diametro, ok=ok, faces=len(m.faces),
                             componentes=components, volume_mm3=float(m.volume), limites=bounds))
print(json.dumps(rows, indent=2))
raise SystemExit(0 if all(row['ok'] for row in rows) else 1)
