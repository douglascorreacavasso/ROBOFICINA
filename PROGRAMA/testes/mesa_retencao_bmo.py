"""Auditoria geométrica de quatro componentes; não testa instalação ou carga."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import trimesh


def render(scad, path, lado, fe, fi, parte='conjunto'):
    path.unlink(missing_ok=True)
    run = subprocess.run(['openscad', '-D', f'lado="{lado}"', '-D', f'parte="{parte}"',
                           '-D', f'folga_externa={fe}', '-D', f'folga_interna={fi}',
                           '-o', str(path), str(scad.resolve())], capture_output=True, text=True, timeout=60)
    if run.returncode or 'ERROR:' in run.stderr or not path.exists():
        raise RuntimeError(run.stderr)
    return trimesh.load(path, force='mesh')


def auditar(scad):
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'teste.stl'
        for lado in ('d', 'e'):
            for fe in (.1, .2, .4):
                for fi in (.1, .2, .4):
                    mesh = render(scad, path, lado, fe, fi)
                    parts = sorted(mesh.split(only_watertight=False), key=lambda m: m.extents[0])
                    valid = len(parts) == 4 and all(p.is_watertight and p.is_winding_consistent and p.volume > 0 for p in parts)
                    if valid:
                        anel, bucha, suporte, eixo = parts
                        # Ordem por comprimento axial.
                        valid = np.allclose([p.extents[0] for p in parts], [.6, 4.84, 8, 9.5], atol=1e-4)
                        expected = [52,62] if lado == 'd' else [-62,-52]
                        valid = valid and np.allclose(mesh.bounds[:,0], expected, atol=1e-4)
                        # Compara conjunto com as peças isoladas, detectando perdas por fusão.
                        if fe == fi == .2:
                            for nome,p in zip(('anel','bucha','suporte','eixo'),parts):
                                individual = render(scad, path, lado, fe, fi, nome)
                                valid = valid and individual.is_watertight and abs(individual.volume-p.volume)<1e-3
                    rows.append(dict(lado=lado,fe=fe,fi=fi,componentes=len(parts),faces=len(mesh.faces),volumes_mm3=[float(p.volume) for p in parts],ok=bool(valid)))
    return rows

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('scad',type=Path)
    args=parser.parse_args()
    rows=auditar(args.scad)
    print(json.dumps(rows,indent=2))
    raise SystemExit(0 if all(r['ok'] for r in rows) else 1)
