"""Exercise actual ROBOFICINA comparison API on independent, generated geometry."""
from pathlib import Path
import argparse,ast,sys,json,hashlib,math,time,types,importlib.util
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
import numpy as np,cv2
import audit_v2 as audit
def load_inputs(baseline,src):
    # Fail closed on stale consumer or metric source. No network or filesystem search.
    b=baseline.read_bytes()
    actual=hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()
    if actual!='de7a5da27e5a9bf0e4eb4a921a4799f628b4045f':raise ValueError('baseline blob mismatch')
    if hashlib.sha256(src.read_bytes()).hexdigest()!='f5d980c3fe1c41afd1f90556d169385dc036c944b43028eb0a70b31daa046ae9':raise ValueError('metric source mismatch')
    spec=importlib.util.spec_from_file_location('audit_baseline',baseline);old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
    s=src.read_text(encoding='utf-8-sig')
    fn=next(n for n in ast.parse(s).body if isinstance(n,ast.FunctionDef) and n.name=='_dist_contornos')
    ns={'np':np,'cv2':cv2};exec(compile(ast.Module(body=[fn],type_ignores=[]),'scan3d_metric','exec'),ns)
    return old,types.SimpleNamespace(_dist_contornos=ns['_dist_contornos'])
def rectangles(rects,scale=1,duplicate=False):
    verts=[];faces=[]
    for x0,y0,x1,y1 in rects:
        start=len(verts);verts.extend([[x0*scale,y0,0],[x1*scale,y0,0],[x1*scale,y1,0],[x0*scale,y1,0]]);faces.extend([[start,start+1,start+2],[start,start+2,start+3]])
    if duplicate:faces=faces+faces
    return {'surface':types.SimpleNamespace(v=np.array(verts,float),f=np.array(faces,int))}
def camera(theta,offset):
    t=math.radians(theta);R=np.array([[math.cos(t),-math.sin(t),0],[math.sin(t),math.cos(t),0],[0,0,1.]])
    return R,np.zeros(3),1.,np.array(offset,float)
def truth(rects,cam):
    R,_,sc,off=cam;yy,xx=np.indices((112,128));uv=np.stack([xx-off[0],-(yy-off[1]),np.zeros_like(xx)],axis=-1)/sc;p=uv@R
    ans=np.zeros(xx.shape,bool)
    for x0,y0,x1,y1 in rects:ans|=(p[:,:,0]>=x0)&(p[:,:,0]<=x1)&(p[:,:,1]>=y0)&(p[:,:,1]<=y1)
    return ans
def main():
    p=argparse.ArgumentParser();p.add_argument('--baseline',type=Path,required=True);p.add_argument('--scan-render',type=Path,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args();src=args.scan_render;old,render=load_inputs(args.baseline,src)
    if args.out.exists():raise ValueError('output exists')
    cases=[];rows=[
      ('rect-0',[(-27,-17,27,17)],0,(61,53)),
      ('rect-23',[(-25,-14,25,14)],23,(62.5,52.25)),
      ('L-17',[(-25,-22,-4,22),(-4,-22,27,-3)],17,(67.25,49.5)),
      ('multi-32',[(-30,-15,-8,12),(4,-9,29,18)],32,(63,54)),
      ('offset-clip',[(-26,-17,26,17)],-19,(17,40))]
    for name,rects,theta,offset in rows:
        cam=camera(theta,offset);ref=truth(rects,cam);base=rectangles(rects,.7);can=rectangles(rects)
        t=time.perf_counter();a,b,ma,mb=old.compare(base,can,ref,cam,render);oldms=(time.perf_counter()-t)*1000
        d0,d1,da,db=audit.compare(base,can,ref,cam,render)
        t=time.perf_counter();c,d,mc,md=audit.compare(base,can,ref,cam,render,raster_backend='motriz_cpu');newms=(time.perf_counter()-t)*1000
        dd=audit.raster(can,cam,ref.shape)
        dup=audit.compare(base,rectangles(rects,duplicate=True),ref,cam,render,raster_backend='motriz_cpu')[3]
        cases.append({'name':name,'cv2_base':a['iou'],'cv2_candidate':b['iou'],'cpu_base':c['iou'],'cpu_candidate':d['iou'],'candidate_mask_agreement':audit.iou(mb,md),'base_mask_agreement':audit.iou(ma,mc),'score_diff':max(abs(a['iou']-c['iou']),abs(b['iou']-d['iou'])),'default_unchanged':d0==a and d1==b and np.array_equal(da,ma) and np.array_equal(db,mb),'cv2_raster_exact':np.array_equal(dd,mb),'duplicate_idempotent':np.array_equal(dup,md),'rank_same':b['iou']>a['iou'] and d['iou']>c['iou'],'cv2_ms':oldms,'cpu_ms':newms})
    ref=truth(rows[0][1],camera(0,(61,53)));m=rectangles(rows[0][1]);m['surface'].f[0,0]=999
    try:audit.compare(m,m,ref,camera(0,(61,53)),render,raster_backend='motriz_cpu')
    except ValueError:bad=True
    else:bad=False
    try:audit.compare(rectangles(rows[0][1]),rectangles(rows[0][1]),ref,camera(0,(61,53)),render,raster_backend='unknown')
    except ValueError:backend=True
    else:backend=False
    checks={'default_regression':all(x['default_unchanged'] and x['cv2_raster_exact'] for x in cases),'same_ranking':all(x['rank_same'] for x in cases),'mask_agreement_min_0_94':min(min(x['candidate_mask_agreement'],x['base_mask_agreement']) for x in cases)>=.94,'score_difference_max_0_05':max(x['score_diff'] for x in cases)<=.05,'duplicate_idempotent':all(x['duplicate_idempotent'] for x in cases),'bad_mesh_reject':bad,'unknown_backend_reject':backend}
    rec={'checks':checks,'gate':all(checks.values()),'cases':cases,'baseline_blob':'de7a5da27e5a9bf0e4eb4a921a4799f628b4045f','consumer_metric_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'scope':'actual ROBOFICINA compare API, fixed synthetic orthographic camera, raw geometry generated here, old default unchanged; CPU candidate raster only, original downstream CV2 contour metric retained, no complete guard or observed robot validation'}
    args.out.write_text(json.dumps(rec,indent=2),encoding='utf8');print(json.dumps(rec))
if __name__=='__main__':main()