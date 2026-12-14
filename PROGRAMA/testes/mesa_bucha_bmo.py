"""Renderiza variantes CAD e verifica separação topológica, não resistência."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
import trimesh


def auditar(scad):
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for lado in ('d', 'e'):
            for fe in (.1, .2, .4):
                for fi in (.1, .2, .4):
                    out = Path(tmp) / 'conjunto.stl'
                    out.unlink(missing_ok=True)
                    subprocess.run(['openscad', '-D', f'lado="{lado}"', '-D', f'folga_externa={fe}', '-D', f'folga_interna={fi}', '-o', str(out), str(scad.resolve())], check=True, capture_output=True, text=True, timeout=60)
                    mesh = trimesh.load(out, force='mesh')
                    parts = sorted(mesh.split(only_watertight=False), key=lambda p: p.volume)
                    valid = len(parts) == 3 and all(p.is_watertight and p.is_winding_consistent and p.volume > 0 for p in parts)
                    expected = [52, 62] if lado == 'd' else [-62, -52]
                    valid = valid and all(abs(mesh.bounds[k, 0] - expected[k]) < 1e-4 for k in (0, 1))
                    if len(parts) == 3:
                        eixo, bucha, suporte = parts
                        valid = valid and abs(eixo.extents[1] - (2.5-fi)) < 1e-4 and abs(bucha.extents[1]-6.2) < 1e-4 and abs(suporte.extents[0]-8) < 1e-4
                    rows.append(dict(lado=lado, folga_externa_mm=fe, folga_interna_mm=fi, componentes=len(parts), faces=len(mesh.faces), volumes_mm3=[float(p.volume) for p in parts], ok=bool(valid)))
    return rows

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('scad', type=Path)
    args = parser.parse_args()
    rows = auditar(args.scad)
    print(json.dumps(rows, indent=2))
    raise SystemExit(0 if all(r['ok'] for r in rows) else 1)
