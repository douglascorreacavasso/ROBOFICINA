#!/usr/bin/env python3
"""QA civil, somente malhas do EMO ficticio/comercial e fixtures CPU."""
import argparse
import base64
import hashlib
import json
import pathlib
import subprocess
import sys
import cv2
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from gerar_emo_fiel import PECAS, preparar_visor

EXPECTED = {'cabeca_casca': 640, 'camera_recorte': 16,
            'pe_base_d': 320, 'pe_base_e': 320}
BASE = '80ab95fd9833847548f9dd2157376bd0fc16f7fc'

def metrics(v, f):
    v = v.astype(np.float64); f = f.astype(np.int64)
    p = v[f]
    cross = np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0])
    area = np.linalg.norm(cross, axis=1) * .5
    directed = np.concatenate((f[:, [0,1]], f[:, [1,2]], f[:, [2,0]]))
    edges, inv, count = np.unique(np.sort(directed, axis=1), axis=0,
                                  return_inverse=True, return_counts=True)
    wind = np.bincount(inv, weights=np.where(directed[:,0]<directed[:,1],1,-1))
    mat = csr_matrix((np.ones(len(edges)), (edges[:,0], edges[:,1])),
                     shape=(len(v),len(v)))
    n,_ = connected_components(mat,directed=False)
    return dict(vertices=len(v), triangles=len(f), degenerate=int((area<1e-10).sum()),
                open_edges=int((count==1).sum()), nonmanifold_edges=int((count>2).sum()),
                winding_errors=int((wind!=0).sum()), components=int(n),
                euler=len(v)-len(edges)+len(f), area_mm2=float(area.sum()),
                signed_volume_mm3=float(np.einsum('ij,ij->i', p[:,0], np.cross(p[:,1],p[:,2])).sum()/6),
                bounds_mm=[v.min(0).tolist(),v.max(0).tolist()],
                finite=bool(np.isfinite(v).all()), indices_valid=bool(f.min()>=0 and f.max()<len(v)))

def compare(before, after):
    for k in ('open_edges','nonmanifold_edges','winding_errors','components','euler','bounds_mm'):
        assert before[k] == after[k], (k, before[k], after[k])
    for k in ('area_mm2','signed_volume_mm3'):
        assert np.isclose(before[k], after[k], rtol=1e-11, atol=1e-9), (k,before[k],after[k])
    assert after['finite'] and after['indices_valid'] and after['degenerate']==0

def raster(v, f, basis, lo, scale, S=384):
    q=np.rint(((v.astype(np.float64)@basis-lo)*scale+4)*16).astype(np.int32)
    img=np.zeros((S,S),np.uint8)
    for tri in q[f]:
        cv2.fillConvexPoly(img,tri,1,shift=4)
    return img

def silhouette(v,f,w,g):
    cv2.setNumThreads(1)
    bases = [np.eye(3)[:,[0,1]],np.eye(3)[:,[2,1]],np.eye(3)[:,[0,2]]]
    for a in (30,60,135):
        theta=np.deg2rad(a)
        bases.append(np.array([[np.cos(theta),.25*np.sin(theta)],[0,.9682458366],[-np.sin(theta),.25*np.cos(theta)]]))
    out=[]
    for Q in bases:
        xy=v@Q
        lo=xy.min(0); hi=xy.max(0); scale=376/np.max(hi-lo)
        p=raster(v,f,Q,lo,scale); q=raster(w,g,Q,lo,scale)
        out.append(dict(iou=float((p&q).sum()/max(1,(p|q).sum())),changed_pixels=int((p!=q).sum())))
    return out

def raw(repo,name):
    p='PROGRAMA/web/modelos/emo/'+name+'.visor.json'
    data=json.loads(subprocess.check_output(['git','-C',str(repo),'show',BASE+':'+p]))
    v=np.frombuffer(base64.b64decode(data['posicoes'],validate=True),dtype='<f4').reshape(-1,3)
    f=np.frombuffer(base64.b64decode(data['indices'],validate=True),dtype='<u4').reshape(-1,3)
    assert len(v)==data['n_vertices'] and len(f)==data['n_triangulos']
    return v,f,data

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--repo',type=pathlib.Path,required=True)
    cli.add_argument('--out',type=pathlib.Path,required=True)
    args=cli.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    pieces={}
    for name,fn in PECAS.items():
        v,f,d=raw(args.repo,name)
        w,g=preparar_visor(v,f)
        a,b=metrics(v,f),metrics(w,g)
        compare(a,b)
        assert a['degenerate']==EXPECTED.get(name,0), (name,a)
        idv,idf=preparar_visor(w,g)
        assert np.array_equal(idv,w) and np.array_equal(idf,g)
        assert a['triangles']-b['triangles']==EXPECTED.get(name,0)
        s=[]
        if name in EXPECTED:
            p=v[f]
            nz=np.linalg.norm(np.cross((p[:,1]-p[:,0]).astype(np.float64),
                                       (p[:,2]-p[:,0]).astype(np.float64)),axis=1)>2e-10
            assert np.array_equal(p[nz],w[g]), name
            s=silhouette(v,f,w,g)
            assert all(z['changed_pixels']==0 for z in s), (name,s)
            d.update(n_vertices=len(w),n_triangulos=len(g),
                     posicoes=base64.b64encode(w.tobytes()).decode(),
                     indices=base64.b64encode(g.tobytes()).decode())
            (args.out/(name+'.visor.json')).write_text(json.dumps(d),encoding='utf-8')
        else:
            assert np.array_equal(v,w) and np.array_equal(f,g)
        gv,gf=preparar_visor(*fn())
        gen=metrics(gv,gf)
        assert gen['degenerate']==0 and gen['open_edges']==0 and gen['nonmanifold_edges']==0 and gen['winding_errors']==0
        assert np.array_equal(gf,g) and gv.shape==w.shape, (name,gv.shape,w.shape)
        delta=float(np.max(np.abs(gv-w)))
        assert delta<1e-4, (name,delta)
        pieces[name]={'before':a,'after':b,'six_silhouettes':s,'generator_vs_committed_repair_max_abs_mm':delta}
        print(name, a['degenerate'], '->', b['degenerate'], flush=True)
    assert len(pieces)==32
    # Contraprova: nao soldar dois vertices separados por um valor representavel.
    vv=np.array([[0,0,0],[1e-7,0,0],[0,1,0],[0,0,1]],dtype='<f4')
    ff=np.array([[0,2,1],[0,1,3],[0,3,2],[1,2,3]],dtype='<u4')
    x,y=preparar_visor(vv,ff);assert np.array_equal(x,vv) and np.array_equal(y,ff)
    try:
        preparar_visor(vv,np.array([[0,1,4]],dtype='<u4'))
        raise AssertionError('accepted invalid index')
    except ValueError:
        pass
    s=dict(base=BASE, scope='audit of virtual visual meshes, no manufacturing or physical safety claim',
           pieces=pieces, total_pieces=len(pieces), total_degenerate_before=sum(x['before']['degenerate'] for x in pieces.values()),
           total_degenerate_after=sum(x['after']['degenerate'] for x in pieces.values()),
           unchanged_nonaffected=28, silhouette_projections=24, silhouette_changed_pixels=sum(y['changed_pixels'] for x in pieces.values() for y in x['six_silhouettes']),
           negative_checks=2)
    print(json.dumps({k:v for k,v in s.items() if k!='pieces'}))
    (args.out/'emo-topology-receipt.json').write_text(json.dumps(s,indent=2,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':
    main()

