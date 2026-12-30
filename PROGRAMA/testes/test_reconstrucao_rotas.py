import base64,io,sys,pathlib,unittest
import numpy as np
from PIL import Image,ImageDraw
from scipy.spatial import ConvexHull
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT),str(ROOT/'nucleo/motores'),str(ROOT/'modelagem/aranhas')]
from oficina_mecanica.servico import atender
import p_camera as K
def png(m):
 f=io.BytesIO();m.save(f,format='PNG');return 'data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
class Rota(unittest.TestCase):
 def test_previa_e_borda(self):
  m=Image.new('L',(130,130));ImageDraw.Draw(m).ellipse((20,40,110,90),fill=255)
  r=atender(None,'foto_reconstruir',dict(vistas=[dict(mascara=png(m))],permitir_previa_relativa=True))
  self.assertGreater(r['meta']['triangulos'],0);self.assertFalse(r['meta']['homologado']);self.assertFalse(r['meta']['fabricavel']);self.assertFalse(r['meta']['escala_confirmada'])
  ImageDraw.Draw(m).rectangle((0,50,50,100),fill=255)
  with self.assertRaises(ValueError):atender(None,'foto_reconstruir',dict(vistas=[dict(mascara=png(m))],permitir_previa_relativa=True))
 def test_calibra_e_reconstroi_tres_cameras(self):
  P=np.array([[x,y,z] for x in (-.5,.5) for y in (-.3,.3) for z in (-.2,.2)])
  vistas=[]
  for gy,gx in ((0,0),(90,0),(0,90)):
   uv,_=K.projeta(K.giro(gy,gx),np.array([0,0,-3.]),200.,160.,160.,P)
   im=Image.new('L',(320,320));h=ConvexHull(uv);ImageDraw.Draw(im).polygon([tuple(uv[i]) for i in h.vertices],fill=255)
   d=dict(pontos_3d=P.tolist(),pontos_2d=uv.tolist(),tamanho=[320,320],foco_px=200.)
   c=atender(None,'foto_calibrar',d);self.assertTrue(c['calibrada'],c)
   vistas.append(dict(mascara=png(im),calibracao=d,oclusao_nao_resolvida=False))
  r=atender(None,'foto_reconstruir',dict(vistas=vistas,limites=[[-.8,.8],[-.6,.6],[-.5,.5]]))
  self.assertEqual(r['meta']['vistas'],3);self.assertGreater(r['meta']['triangulos'],0);self.assertFalse(r['meta']['homologado'])
  vistas[0]['oclusao_nao_resolvida']=True
  with self.assertRaises(ValueError):atender(None,'foto_reconstruir',dict(vistas=vistas,limites=[[-.8,.8],[-.6,.6],[-.5,.5]]))
 def test_montagem(self):
  r=atender(None,'foto_montagem',dict(raiz='base',pecas=[dict(id='base',pai=None,pose=np.eye(4).tolist()),dict(id='motor',pai='base')]))
  self.assertEqual(r['poses_pendentes'],['motor']);self.assertFalse(r['montagem_validada'])
  parts=[dict(id='base',pai=None,pose=np.eye(4).tolist(),unidade='mm',escala_confirmada=True),dict(id='motor',pai='base',pose=np.eye(4).tolist(),unidade='relativa',escala_confirmada=False)]
  r=atender(None,'foto_montagem',dict(raiz='base',pecas=parts));self.assertEqual(r['escalas_pendentes'],['motor']);self.assertFalse(r['montagem_validada'])
  parts[1].update(unidade='mm',escala_confirmada=True);r=atender(None,'foto_montagem',dict(raiz='base',pecas=parts));self.assertTrue(r['montagem_validada']);self.assertFalse(r['homologado_fisicamente'])
  parts[1]['pose_status']='estimada';r=atender(None,'foto_montagem',dict(raiz='base',pecas=parts));self.assertFalse(r['montagem_validada']);self.assertIn('motor',r['poses_pendentes'])
 def test_calibra_nao_inventa_plano(self):
  with self.assertRaises(ValueError):atender(None,'foto_calibrar',dict(pontos_3d=[[i,j,0] for i in range(3) for j in range(2)],pontos_2d=[[i,j] for i in range(3) for j in range(2)],tamanho=[50,50]))
if __name__=='__main__':unittest.main()
