"""Documento em Word e GIF: o arquivo abre, as imagens entram e o GIF continua com todos os quadros. Uso: python testes/test_documento.py (precisa de pillow)"""
import io, os, re, sys, tempfile, unittest, zipfile
import xml.dom.minidom as X
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, RAIZ)
from PIL import Image, ImageDraw, ImageSequence
from oficina_mecanica import documento, servico
def quadros(n=6):
    l = []
    for i in range(n): im = Image.new('RGB', (120, 80), '#e3eaee'); ImageDraw.Draw(im).rectangle((10 + i * 8, 20, 40 + i * 8, 60), fill='#ff7a1a'); l.append(im)
    return l
class TDocumento(unittest.TestCase):
    def gif(self, l):
        with tempfile.TemporaryDirectory() as t: p = os.path.join(t, 'a.gif'); servico._gif(l, p); f = open(p, 'rb'); b = f.read(); f.close(); return b
    def test_gif_fiel(self):   # guardar só o que mudou não pode estragar nenhum quadro
        l = quadros(); f = [x.convert('RGB') for x in ImageSequence.Iterator(Image.open(io.BytesIO(self.gif(l))))]; self.assertEqual(len(f), len(l))
        for a, b in zip(l, f): self.assertLess(max(abs(p - q) for x, y in zip(a.tobytes()[::7], b.tobytes()[::7]) for p, q in [(x, y)]), 12)
    def test_word(self):
        g = self.gif(quadros()); b = io.BytesIO(); quadros()[0].save(b, 'PNG')
        t = documento.montar(dict(titulo='Robô <1> & cia', sub='teste', blocos=[dict(t='h1', v='Fotos'), dict(t='img', v=b.getvalue(), leg='foto', alt='foto'), dict(t='img', v=g, leg='gif', alt='gif'), dict(t='tabela', v=[['A', 'B'], ['1 < 2', 'x & y']], larg=[1, 2]), dict(t='codigo', v='if (a < b) {}\n}'), dict(t='item', v='fim')]))
        z = zipfile.ZipFile(io.BytesIO(t)); self.assertIsNone(z.testzip()); [X.parseString(z.read(n)) for n in z.namelist() if n.endswith(('.xml', '.rels'))]
        self.assertIn(g, [z.read(n) for n in z.namelist() if n.endswith('.gif')]); d = z.read('word/document.xml').decode(); self.assertIn('Robô &lt;1&gt; &amp; cia', d); r = z.read('word/_rels/document.xml.rels').decode(); self.assertTrue(all(f'Id="{i}"' in r for i in re.findall(r'r:embed="(\w+)"', d)))
if __name__ == '__main__': unittest.main()
