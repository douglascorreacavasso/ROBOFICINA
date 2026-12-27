# -*- coding: utf-8 -*-
"""
nucleo_app.py - base comum dos programas ROBOFICINA (33) e XODÓ (32).

Escrito pelo Claude em 16/11/2026 a pedido do doug (infraestrutura, não é aprendizado).

O que faz:
  - abre o programa numa JANELA PRÓPRIA do Windows (pywebview + WebView2), sem cara de navegador;
    se o pywebview faltar, cai para uma janela de aplicativo do Edge/Chrome (--app);
  - serve a interface (pasta web do programa + /nucleo/ = peças comuns: 3D, rosto, emoções, voz);
  - guarda o estado do programa (JSON com cópia .bak, gravação à prova de queda);
  - grava o aprendizado no formato do cérebro (contrato GEP V1, E:\\NERAEL_GEP\\<programa>.gep.sqlite);
  - salva arquivos gerados pela interface (STL para impressora 3D, fotos, relatórios) só dentro da pasta SAIDA.

Tudo roda num processo só e num fio só para o banco (o sqlite não aceita fios misturados).
"""
# Janela do Windows • infraestrutura Codex, 27/12/2026
def janela_desktop(win):
    """Windows. Reutiliza o cabeçalho do aplicativo, sem título duplicado."""
    import sys
    if sys.platform != 'win32' or not hasattr(win.events, 'before_show'):
        return win

    def comando_janela_v2(action):
        import ctypes as c
        from ctypes import wintypes as w
        u = c.WinDLL('user32')
        h = w.HWND(win.native.Handle.ToInt64())
        if action in ('min', 'max', 'close'):
            cmd = {'min':0xf020,'max':0xf120 if u.IsZoomed(h) else 0xf030,'close':0xf060}
            u.PostMessageW(h, 0x112, cmd[action], 0)
        elif action == 'move':
            u.PostMessageW(h, 0xA1, 2, 0)
        elif win.resizable and not u.IsZoomed(h):
            hit = {'w':10,'e':11,'n':12,'nw':13,'ne':14,'s':15,'sw':16,'se':17}
            if action in hit:
                u.PostMessageW(h, 0xA1, hit[action], 0)

    attached = False
    def attach():
        nonlocal attached
        if attached:
            return
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Windows.Forms import FormWindowState, FormBorderStyle, Screen
        form = win.native
        def resize(*args):
            if form.IsDisposed or form.WindowState == FormWindowState.Minimized:
                return
            w, h = int(form.Width), int(form.Height)
            if min(w, h) < 64:
                return
            if form.WindowState == FormWindowState.Maximized:
                form.Region = None
                return
            r = min(30, round(14 * int(getattr(form, 'DeviceDpi', 96)) / 96))
            shape = GraphicsPath()
            try:
                shape.AddArc(0, 0, 2*r, 2*r, 180, 90)
                shape.AddArc(w-2*r, 0, 2*r, 2*r, 270, 90)
                shape.AddLine(w, r, w, h)
                shape.AddLine(w, h, 0, h)
                shape.CloseFigure()
                form.Region = Region(shape)
            finally:
                shape.Dispose()
        def monitor(*args):
            if form.WindowState == FormWindowState.Normal:
                form.MaximizedBounds = Screen.FromControl(form).WorkingArea
        form.FormBorderStyle = getattr(FormBorderStyle, 'None')
        attached = True
        form.Resize += resize
        form.LocationChanged += monitor
        monitor()
        resize()

    def loaded():
        if not win.evaluate_js(r"""
(() => {
 if (document.getElementById('desktop-controls-v2')) return true;
 const api = window.pywebview?.api;
 if (!api?.comando_janela_v2) return false;
 const send = action => api.comando_janela_v2(action);
 const box = document.createElement('div');
 box.id = 'desktop-controls-v2';
 box.setAttribute('role','group');
 box.setAttribute('aria-label','Janela');
 box.style.cssText='display:flex;align-items:center;gap:4px;position:fixed;right:10px;top:8px;z-index:2147483646;color:#fff;user-select:none';
 const grip=document.createElement('span');
 grip.textContent='⠿';
 grip.title='Arrastar janela';
 grip.style.cssText='cursor:move;font:20px/28px Segoe UI Symbol,sans-serif;padding:0 4px;color:inherit';
 box.append(grip);
 for (const [act,icon,label] of [['min','−','Minimizar'],['max','□','Maximizar ou restaurar'],['close','×','Fechar']]) {
   const b=document.createElement('button');
   b.type='button'; b.title=label; b.setAttribute('aria-label',label);
   b.textContent=icon;
   b.style.cssText='all:initial;box-sizing:border-box;display:grid;place-items:center;width:30px;height:30px;cursor:pointer;font:16px/1 Segoe UI,sans-serif;color:inherit;border:1px solid #8886;border-radius:8px;background:#8882';
   b.onmouseenter=()=>b.style.background=act==='close'?'#c03232':'#8885';
   b.onmouseleave=()=>b.style.background='#8882';
   b.onfocus=()=>b.style.outline='2px solid currentColor';
   b.onblur=()=>b.style.outline='';
   b.onclick=e=>{e.stopPropagation();send(act)};
   box.append(b);
 }
 document.body.append(box);
 let head;
 function sync(){
   const next=document.querySelector('header') || document.querySelector('header,.topbar,.topo,.top,.titulo');
   if(next && next!==head){
     head=next;
     head.style.setProperty('padding-right','148px','important');
     head.style.setProperty('box-sizing','border-box','important');
     if(getComputedStyle(head).display==='flex') head.style.flexWrap='wrap';
   }
   const bounds=head?.getBoundingClientRect();
   box.style.top=(bounds && bounds.top>=-1 && bounds.top<32 ? Math.max(5,bounds.top+(Math.min(62,bounds.height)-30)/2):7)+'px';
   box.style.color=head?getComputedStyle(head).color:'white';
   box.style.background=(!bounds || bounds.bottom<34 || bounds.top>32)?'#202329':'transparent';
   if(box.style.background==='#202329'||box.style.background==='rgb(32, 35, 41)') box.style.color='white';
   box.style.borderRadius='8px';
   box.hidden=!!document.fullscreenElement;
   box.style.display=box.hidden?'none':'flex';
 }
 sync();
 window.addEventListener('resize',sync);
 document.addEventListener('fullscreenchange',sync);
 window.addEventListener('scroll',sync,{passive:true});
 new MutationObserver(()=>{if(!head?.isConnected)sync();if(!box.isConnected)document.body.append(box)}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('mousedown',e=>{
   if(e.button!==0 || e.target.closest('button,input,textarea,a,select,[role=button],[onclick],[contenteditable],label,canvas,svg,.chip,[data-action]'))return;
   if(e.target===grip || e.target===head || (head?.contains(e.target)&&e.target.matches('h1,h2,.brand,.marca,strong,small'))){
     e.preventDefault();send(e.detail===2?'max':'move');
   }
 });
 for(const [edge,style] of Object.entries({n:'top:0;left:6px;right:6px;height:4px',s:'bottom:0;left:6px;right:6px;height:4px',w:'left:0;top:6px;bottom:6px;width:4px',e:'right:0;top:6px;bottom:6px;width:4px',sw:'left:0;bottom:0',se:'right:0;bottom:0',nw:'left:0;top:0',ne:'right:0;top:0'})){
   const el=document.createElement('div');
   el.style.cssText='position:fixed;z-index:2147483647;cursor:'+edge+'-resize;'+style+(edge.length===2?';width:9px;height:9px':'');
   el.onmousedown=e=>{if(!e.button){e.preventDefault();send(edge)}};
   document.body.append(el);
 }
 return true;
})()

"""):
            return
        from System import Action
        win.native.Invoke(Action(attach))

    win.expose(comando_janela_v2)
    win.events.loaded += loaded
    return win




import base64
import json
import os
import queue
import re
import sqlite3
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

AQUI = os.path.dirname(os.path.abspath(__file__))
if AQUI not in sys.path:
    sys.path.insert(0, AQUI)
from aprendizado_local import AprendizadoLocal  # noqa: E402
WEB_NUCLEO = os.path.join(AQUI, 'web')
GEP_PASTA = r'C:\Users\Douglas\Downloads\ARCH-NEURAL 3D-MNLS v3\FORJA\CONTRATO_GRAFO_PROGRAMAS'
GEP_DESTINO = os.environ.get('NUCLEO_GEP_DIR', r'E:\NERAEL_GEP')
_TRAVA_VOZ = threading.Lock()

TIPOS = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
         '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
         '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
         '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.stl': 'model/stl', '.txt': 'text/plain; charset=utf-8',
         '.md': 'text/markdown; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.wasm': 'application/wasm', '.pdf': 'application/pdf'}

RESERVADOS = {'CON', 'PRN', 'AUX', 'NUL', *(f'COM{i}' for i in range(1, 10)), *(f'LPT{i}' for i in range(1, 10))}
LIMITE_CORPO = 40 * 1024 * 1024          # nenhum pedido maior que 40 MB (bancada de ataque)
STUDIO_XODO = os.environ.get('STUDIO_XODO', r'C:\Users\Douglas\Documents\GitHub\Studio XODO')
PONTE_XODO = r'E:\PROJETOS NERAEL\32 - XODÓ – bichinho virtual que evolui\PROGRAMA\SAIDA\ponte_roboficina'
NOME_SEGURO = re.compile(r'^[A-Za-z0-9_\-. ÀÁÂÃÇÉÊÍÓÔÕÚàáâãçéêíóôõú/]{1,180}$')


MOTORES = ('kirchhoff', 'testpilot', 'scanpcb')
_TRAVA_MOTOR = threading.Lock()


def motor(nome):
    """Carrega um motor de cálculo só na primeira vez que ele é usado (o numpy demora para abrir)."""
    import importlib
    with _TRAVA_MOTOR:
        pasta = os.path.join(AQUI, 'motores')
        if pasta not in sys.path:
            sys.path.insert(0, pasta)
        try:
            return importlib.import_module(nome)
        except ImportError as e:
            raise RuntimeError(f'o motor {nome} não abriu ({e}). Reinstale o programa.')


def gravar_seguro(caminho, dados_bytes):
    """grava em .tmp, força no disco, guarda o anterior como .bak e troca (queda de luz não deixa arquivo pela metade)."""
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    tmp = caminho + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(dados_bytes)
        f.flush()
        os.fsync(f.fileno())
    if os.path.exists(caminho):
        try:
            os.replace(caminho, caminho + '.bak')
        except OSError:
            pass
    os.replace(tmp, caminho)


def ler_json(caminho, padrao=None):
    for c in (caminho, caminho + '.bak'):
        try:
            with open(c, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            continue
    return padrao


class FioGEP(threading.Thread):
    """Um fio só fala com o grafo GEP. Os pedidos chegam por fila e esperam a resposta."""

    def __init__(self, programa, versao):
        super().__init__(daemon=True)
        self.programa, self.versao = programa, versao
        self.fila = queue.Queue()
        self.ok = False
        self.erro = ''
        self.caminho = os.path.join(GEP_DESTINO, f'{programa}.gep.sqlite')

    def run(self):
        try:
            if GEP_PASTA not in sys.path:
                sys.path.insert(0, GEP_PASTA)
            from gep import GEP
            self.g = GEP(self.programa, self.caminho, versao_programa=self.versao, autor=self.programa)
            self.ok = True
        except Exception as e:                       # sem o E: ou sem o contrato: o programa funciona, só não aprende
            self.erro = f'{type(e).__name__}: {e}'
        while True:
            pedido, resp = self.fila.get()
            if pedido is None:
                break
            try:
                if not isinstance(pedido, dict):
                    raise ValueError('pedido inválido')
                resp.put(('ok', self._fazer(pedido)))
            except Exception as e:
                resp.put(('erro', f'{type(e).__name__}: {e}'))
        if self.ok:
            try:
                self.g.fechar()
            except Exception:
                pass

    def pedir(self, pedido, espera=20):
        if not self.ok:
            raise RuntimeError('aprendizado desligado: ' + (self.erro or 'iniciando'))
        r = queue.Queue()
        self.fila.put((pedido, r))
        tipo, valor = r.get(timeout=espera)
        if tipo == 'erro':
            raise ValueError(valor)          # dado ruim no pedido: responde 400, o programa segue
        return valor

    def _fazer(self, p):
        g = self.g
        acao = p.get('acao')
        if acao == 'episodio':
            ids = []
            with g.lote():
                for n in p.get('nos', [])[:40]:
                    ids.append(g.no(str(n['nome'])[:100], str(n.get('texto', n['nome']))[:600], tipo=n.get('tipo', 'conceito'),
                                    camada=n.get('camada', 'geral'), fatos=n.get('fatos'), origem=p.get('origem', 'uso_programa')))
                for a in p.get('arestas', [])[:40]:
                    i, j = int(a['de']), int(a['para'])
                    if not (0 <= i < len(ids) and 0 <= j < len(ids)):
                        raise ValueError('aresta aponta para nó que não existe')
                    de, para = ids[i], ids[j]
                    g.aresta(de, para, a.get('tipo', 'gera'), float(a.get('peso', 0.5)), origem=p.get('origem', 'uso_programa'))
                ep = g.episodio(entrada=str(p.get('entrada', ''))[:600], nos=ids, origem=p.get('origem', 'uso_programa'))
            return {'episodio': ep, 'nos': ids}
        if acao == 'feedback':
            nota = max(0.0, min(1.0, float(p['nota'])))
            if not g.con.execute('SELECT 1 FROM gep_episodios WHERE id=?', (str(p.get('episodio')),)).fetchone():
                raise ValueError('episódio não existe')
            g.feedback(p['episodio'], nota, str(p.get('texto', ''))[:600], origem=p.get('origem', 'douglas_feedback'))
            return {'feito': True}
        if acao == 'pesos':
            pref = f"{g.programa}:{p.get('prefixo', '')}"
            linhas = g.con.execute('SELECT de, para, tipo, peso, usos, sucessos, falhas FROM gep_arestas '
                                   'WHERE de LIKE ? AND tipo IN ("gera","usa","causa") LIMIT 5000', (pref + '%',)).fetchall()
            return [dict(zip(('de', 'para', 'tipo', 'peso', 'usos', 'sucessos', 'falhas'), l)) for l in linhas]
        if acao == 'resumo':
            c = g.con
            return {'nos': c.execute('SELECT COUNT(*) FROM gep_nos').fetchone()[0],
                    'arestas': c.execute('SELECT COUNT(*) FROM gep_arestas').fetchone()[0],
                    'episodios': c.execute('SELECT COUNT(*) FROM gep_episodios').fetchone()[0],
                    'arquivo': self.caminho}
        raise ValueError('ação desconhecida: ' + str(acao))


class Programa:
    def __init__(self, nome, titulo, pasta_programa, porta, versao='1.0'):
        self.nome, self.titulo, self.porta, self.versao = nome, titulo, porta, versao
        self.pasta = pasta_programa
        self.web = os.path.join(pasta_programa, 'web')
        self.dados = os.path.join(pasta_programa, 'DADOS')
        self.saida = os.path.join(pasta_programa, 'SAIDA')
        os.makedirs(self.dados, exist_ok=True)
        os.makedirs(self.saida, exist_ok=True)
        self.local = AprendizadoLocal(os.path.join(self.dados, 'grafo-aprendizado.sqlite'), nome)
        self.gep = FioGEP(nome, versao)
        self.gep.start()
        self.servidor = None
        self.trava_estado = threading.Lock()

    # ------------------------------------------------------------------ servidor
    def criar_servidor(self):
        prog = self

        class Pedido(BaseHTTPRequestHandler):
            server_version = 'NucleoRobos/1.0'

            def log_message(self, *a):
                pass

            def _responder(self, codigo, corpo, tipo='application/json; charset=utf-8'):
                if isinstance(corpo, (dict, list)):
                    corpo = json.dumps(corpo, ensure_ascii=False).encode('utf-8')
                elif isinstance(corpo, str):
                    corpo = corpo.encode('utf-8')
                self.send_response(codigo)
                self.send_header('Content-Type', tipo)
                self.send_header('Content-Length', str(len(corpo)))
                self.send_header('Cache-Control', 'no-store')
                self.send_header('X-Content-Type-Options', 'nosniff')
                self.end_headers()
                self.wfile.write(corpo)

            def do_GET(self):
                try:
                    caminho = unquote(urlparse(self.path).path)
                    if caminho == '/api/ping':
                        return self._responder(200, {'ok': True, 'app': prog.nome, 'versao': prog.versao,
                                                     'aprende': True, 'gep': prog.gep.ok, 'erro_gep': prog.gep.erro})
                    if caminho.startswith('/api/'):
                        return self._responder(405, {'erro': 'use POST'})
                    if caminho in ('', '/'):
                        caminho = '/index.html'
                    if caminho.startswith('/nucleo/'):
                        base, rel = WEB_NUCLEO, caminho[len('/nucleo/'):]
                    elif caminho.startswith('/saida/'):
                        base, rel = prog.saida, caminho[len('/saida/'):]
                    elif caminho.startswith('/ref/'):
                        base, rel = os.path.join(prog.pasta, '..', 'REFERENCIAS'), caminho[len('/ref/'):]
                    else:
                        base, rel = prog.web, caminho.lstrip('/')
                    alvo = os.path.realpath(os.path.join(base, rel))
                    if not alvo.startswith(os.path.realpath(base) + os.sep) or not os.path.isfile(alvo):
                        return self._responder(404, {'erro': 'não achei', 'caminho': caminho})
                    with open(alvo, 'rb') as f:
                        dados = f.read()
                    self._responder(200, dados, TIPOS.get(os.path.splitext(alvo)[1].lower(), 'application/octet-stream'))
                except (ConnectionError, BrokenPipeError):
                    pass
                except Exception as e:
                    try:
                        self._responder(500, {'erro': str(e)})
                    except Exception:
                        pass

            def do_POST(self):
                try:
                    n = int(self.headers.get('Content-Length') or 0)
                    if n < 0 or n > LIMITE_CORPO:
                        return self._responder(413, {'erro': 'pedido grande demais'})
                    corpo = self.rfile.read(n) if n else b'{}'
                    try:
                        dados = json.loads(corpo.decode('utf-8') or '{}')
                    except Exception:
                        return self._responder(400, {'erro': 'JSON inválido'})
                    if not isinstance(dados, dict):
                        return self._responder(400, {'erro': 'esperava um objeto JSON'})
                    rota = urlparse(self.path).path
                    return self._responder(200, prog.api(rota, dados))
                except ValueError as e:
                    self._responder(400, {'erro': str(e)})
                except RuntimeError as e:
                    self._responder(503, {'erro': str(e)})
                except (ConnectionError, BrokenPipeError):
                    pass
                except Exception as e:
                    traceback.print_exc()
                    try:
                        self._responder(500, {'erro': f'{type(e).__name__}: {e}'})
                    except Exception:
                        pass

        ThreadingHTTPServer.daemon_threads = True
        self.servidor = ThreadingHTTPServer(('127.0.0.1', self.porta), Pedido)
        return self.servidor

    # ------------------------------------------------------------------ API
    def aprender(self, d):
        """GEP quando existe; senão o grafo local. As notas vão sempre para o local também."""
        acao, ep = d.get('acao'), str(d.get('episodio'))
        if not self.gep.ok or acao == 'exportar_mnemos' or (acao == 'feedback' and ep.startswith('local-')):
            return self.local.pedir(d)
        r = self.gep.pedir(d)
        if acao == 'episodio':
            self.local.lembrar(r['episodio'], d)
        elif acao == 'feedback':
            self.local.nota(ep, d['nota'])
        return r

    def api(self, rota, d):
        if rota == '/api/estado/ler':
            return {'estado': ler_json(os.path.join(self.dados, self._nome_estado(d)), None)}
        if rota == '/api/estado/gravar':
            est = d.get('estado')
            if est is None:
                raise ValueError('faltou "estado"')
            bruto = json.dumps(est, ensure_ascii=False).encode('utf-8')
            if len(bruto) > 8 * 1024 * 1024:
                raise ValueError('estado grande demais (8 MB)')
            with self.trava_estado:
                gravar_seguro(os.path.join(self.dados, self._nome_estado(d)), bruto)
            return {'gravado': True, 'bytes': len(bruto)}
        if rota == '/api/voz_piper':   # 07/12: voz do BMO (Piper bmo.onnx do Bren Poly, autorizada pelo doug) falando português; só existe no programa que tem voz_bmo.py (ROBOFICINA)
            alvo = os.path.join(self.pasta, 'voz_bmo.py')
            if not os.path.exists(alvo) or not os.path.exists(os.path.join(self.pasta, 'VOZ_BMO', 'bmo.onnx')):
                raise ValueError('sem voz_bmo neste programa')
            import importlib.util
            with _TRAVA_VOZ:
                mod = sys.modules.get('voz_bmo_prog')
                if mod is None or not hasattr(mod, 'sintetizar'):
                    esp = importlib.util.spec_from_file_location('voz_bmo_prog', alvo); mod = importlib.util.module_from_spec(esp); esp.loader.exec_module(mod); sys.modules['voz_bmo_prog'] = mod
            if d.get('teste'):     # aquece o modelo (63 MB) em segundo plano para a 1ª fala não demorar
                threading.Thread(target=lambda: mod._carregar(), daemon=True).start()
                return {'ok': True}
            wav, taxa, fon, faltou = mod.sintetizar(str(d.get('texto', '')), float(d.get('velocidade', 1.0) or 1.0))
            return {'wav_base64': base64.b64encode(wav).decode('ascii'), 'taxa': taxa, 'fonemas': fon}
        if rota == '/api/motor':       # motores de cálculo da Bancada E-Lab (nucleo/motores, vindos do MOTRIZ)
            nome = str(d.get('nome', ''))
            if nome not in MOTORES:
                raise ValueError('motor desconhecido: ' + nome[:40])
            return motor(nome).executar(d.get('entrada'), d.get('parametros') or {})
        if rota == '/api/mostrar':
            if not getattr(self, 'janela', None):
                return {'mostrou': False}
            self.janela.restore()
            self.janela.show()
            return {'mostrou': True}
        if rota == '/api/gep':
            return self.aprender(d)
        if rota == '/api/salvar':
            rel = str(d.get('caminho', '')).replace('\\', '/').strip('/')
            if not NOME_SEGURO.match(rel) or '..' in rel.split('/'):
                raise ValueError('nome de arquivo não permitido')
            if any(parte.split('.')[0].strip().upper() in RESERVADOS for parte in rel.split('/')):
                raise ValueError('nome reservado do Windows (CON, NUL, COM1…) não é permitido')
            alvo = os.path.realpath(os.path.join(self.saida, rel))
            if not alvo.startswith(os.path.realpath(self.saida) + os.sep):
                raise ValueError('fora da pasta SAIDA')
            if 'base64' in d:
                dados = base64.b64decode(str(d['base64']).split(',')[-1], validate=False)
            else:
                dados = str(d.get('texto', '')).encode('utf-8')
            gravar_seguro(alvo, dados)
            return {'salvo': alvo, 'bytes': len(dados)}
        if rota in ('/api/ponte/listar', '/api/ponte/ler'):
            # ponte XODÓ -> ROBOFICINA: só LÊ fichas .json da pasta fixa de saída do XODÓ (nunca outro caminho)
            pasta = os.path.realpath(PONTE_XODO)
            if rota == '/api/ponte/listar':
                fichas = []
                if os.path.isdir(pasta):
                    for n in sorted(os.listdir(pasta)):
                        c = os.path.join(pasta, n)
                        if n.lower().endswith('.json') and os.path.isfile(c):
                            fichas.append({'nome': n, 'bytes': os.path.getsize(c), 'modificado': time.strftime('%Y-%m-%d %H:%M', time.localtime(os.path.getmtime(c)))})
                return {'fichas': fichas[:100]}
            nome = str(d.get('nome', ''))
            if not NOME_SEGURO.match(nome) or '/' in nome or not nome.lower().endswith('.json'):
                raise ValueError('nome de ficha não permitido')
            alvo = os.path.realpath(os.path.join(pasta, nome))
            if not alvo.startswith(pasta + os.sep) or not os.path.isfile(alvo):
                raise ValueError('ficha não encontrada')
            if os.path.getsize(alvo) > 1024 * 1024:
                raise ValueError('ficha grande demais (1 MB)')
            return {'ficha': ler_json(alvo, None)}
        if rota in ('/api/studio/listar', '/api/studio/mundo'):
            # XODÓ Studio (06/12): lê SÓ os mundos da pasta do Studio (catalogo.json e mundos/<id>.json); nunca grava, nunca sai dessa pasta
            base = os.path.realpath(STUDIO_XODO)
            if not os.path.isdir(base):
                raise ValueError('pasta do XODÓ Studio não encontrada')
            if rota == '/api/studio/listar':
                lista = []
                for e in ler_json(os.path.join(base, 'catalogo.json'), []) or []:
                    if isinstance(e, dict) and e.get('kind') in (None, 'world', 'mundo') and re.match(r'^[A-Za-z0-9_]{1,40}$', str(e.get('id', ''))) and os.path.isfile(os.path.join(base, 'mundos', str(e['id']) + '.json')):
                        lista.append({'id': e['id'], 'nome': str(e.get('name', ''))[:90], 'categoria': str(e.get('category', ''))[:40], 'pecas': e.get('pieceCount'), 'dificuldade': e.get('difficulty')})
                if not lista:      # catálogo sem 'kind': lista os arquivos
                    for n in sorted(os.listdir(os.path.join(base, 'mundos')))[:400]:
                        if n.endswith('.json'): lista.append({'id': n[:-5], 'nome': n[:-5], 'categoria': '', 'pecas': None, 'dificuldade': None})
                return {'mundos': lista[:500]}
            mid = str(d.get('id', ''))
            if not re.match(r'^[A-Za-z0-9_]{1,40}$', mid):
                raise ValueError('id de mundo não permitido')
            alvo = os.path.realpath(os.path.join(base, 'mundos', mid + '.json'))
            if not alvo.startswith(os.path.join(base, 'mundos') + os.sep) or not os.path.isfile(alvo):
                raise ValueError('mundo não encontrado')
            if os.path.getsize(alvo) > 3 * 1024 * 1024:
                raise ValueError('mundo grande demais (3 MB)')
            return {'mundo': ler_json(alvo, None)}
        if rota == '/api/log':
            linha = time.strftime('%Y-%m-%d %H:%M:%S ') + str(d.get('msg', ''))[:2000]
            with open(os.path.join(self.dados, 'registro_interface.txt'), 'a', encoding='utf-8') as f:
                f.write(linha + '\n')
            return {'ok': True}
        if rota == '/api/abrir_pasta':
            qual = {'saida': self.saida, 'dados': self.dados, 'programa': self.pasta}.get(d.get('qual'), self.saida)
            if os.name == 'nt' and not os.environ.get('NUCLEO_SEM_EXPLORER'):
                os.startfile(qual)
            return {'pasta': qual}
        raise ValueError('rota desconhecida: ' + rota)

    def _nome_estado(self, d):
        slot = re.sub(r'[^a-z0-9_]', '', str(d.get('slot', 'estado')).lower())[:40] or 'estado'
        return slot + '.json'

    # ------------------------------------------------------------------ janela
    def rodar(self, sem_janela=False):
        srv = self.criar_servidor()
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{self.porta}/'
        print(f'[{self.nome}] servindo em {url} (aprendizado GEP: {"ligado" if self.gep.ok else "aguardando"})', flush=True)
        if sem_janela:
            try:
                while True:
                    time.sleep(3600)
            except KeyboardInterrupt:
                return
        try:
            import webview
            icone = os.path.join(self.web, 'icone.ico')
            self.janela = janela_desktop(webview.create_window(self.titulo, url, width=1440, height=920, min_size=(1024, 680),
                                                background_color='#101a24', text_select=False))
            webview.start(private_mode=False, storage_path=os.path.join(self.dados, 'webview'),
                          icon=icone if os.path.exists(icone) else None)
        except Exception as e:
            print('A janela do programa não abriu:', e, flush=True)
            avisar_sem_janela(self.titulo, e)
        finally:
            self.gep.fila.put((None, None))


def avisar_sem_janela(titulo, erro):
    """O programa só abre em janela própria. Se ela falhar, explica em vez de abrir um navegador."""
    if os.name != 'nt':
        return
    import ctypes
    ctypes.windll.user32.MessageBoxW(None, 'Não consegui abrir a janela do programa.\n\nConfira se o "Microsoft Edge WebView2 Runtime" está '
                                     f'instalado neste Windows e abra de novo.\n\nDetalhe: {erro}', titulo, 0x10)


def mostrar_janela_aberta(porta):
    """Segundo clique no ícone: traz para a frente a janela que já existe. Devolve False se não há janela."""
    import urllib.request
    try:
        req = urllib.request.Request(f'http://127.0.0.1:{porta}/api/mostrar', b'{}', {'Content-Type': 'application/json'})
        with urllib.request.urlopen(req, timeout=3) as r:
            return bool(json.loads(r.read().decode()).get('mostrou'))
    except Exception:
        return False


def preparar_saida_sem_console(nome):
    """aberto pelo atalho (pythonw): avisos vão para um registro em vez de sumir."""
    if sys.stdout is None or sys.stderr is None or os.path.basename(sys.executable).lower() == 'pythonw.exe':
        d = os.path.join(os.environ.get('LOCALAPPDATA', os.path.expanduser('~')), 'NucleoRobos', nome)
        os.makedirs(d, exist_ok=True)
        reg = os.path.join(d, 'registro.txt')
        if os.path.exists(reg) and os.path.getsize(reg) > 512 * 1024:
            os.replace(reg, reg + '.antigo')
        sys.stdout = sys.stderr = open(reg, 'a', encoding='utf-8', buffering=1)


def ja_aberto(porta, nome):
    import urllib.request
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{porta}/api/ping', timeout=1.5) as r:
            return json.loads(r.read().decode()).get('app') == nome
    except Exception:
        return False
