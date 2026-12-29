"""Junta as peças num STL só, para conferência (não é para imprimir assim)."""
import sys, glob, os, trimesh
pasta, nome = sys.argv[1:3]
ps = [trimesh.load(f) for f in sorted(glob.glob(os.path.join(pasta, '*.stl'))) if 'montado' not in f]
trimesh.util.concatenate(ps).export(os.path.join(pasta, nome + '_montado.stl')); print('montado', len(ps))
