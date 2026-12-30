"""Atende a tela: guarda o robô, roda o corretor em outro processo (a janela não trava) e guarda o resultado."""
import base64, io, json, os, re, shutil, subprocess, sys, threading, time
AQ = os.path.dirname(os.path.abspath(__file__)); _T = threading.Lock(); _FILA = {}; _QUADROS = {}; _GIFS = ('4-movimento', '6-motores', '7-acoes')
def _gif(l, arq):
    """uma paleta só (sem piscar) e, em cada quadro, só o que mudou: o arquivo fica com menos da metade do tamanho"""
    import numpy as np
    from PIL import Image
    am = Image.new('RGB', (l[0].width, l[0].height * 4)); [am.paste(l[k * (len(l) - 1) // 3], (0, k * l[0].height)) for k in range(4)]
    cor = am.quantize(200); pal = cor.getpalette()[:600] + [0] * (603 - len(cor.getpalette()[:600])); g, p = [], None
    for x in l:
        a = np.array(x.quantize(palette=cor, dither=0)); q = Image.fromarray(a if p is None else np.where(a == p, 200, a).astype('uint8')); q.putpalette(pal); g.append(q); p = a
    g[0].save(arq, save_all=True, append_images=g[1:], duration=111, loop=0, optimize=False, disposal=1, transparency=200)
def _id(d):
    i = str(d.get('robo', ''))
    if not re.fullmatch(r'[a-z0-9_]{1,60}', i): raise ValueError('robô desconhecido')
    return i
def _le(p):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except (OSError, ValueError): return None
def _doc(prog, i): return os.path.join(prog.saida, 'documentos', f'{i}.docx'), os.path.join(prog.web, 'documentos', f'{i}.docx')
def _foto(d):
    t = str(d.get('png', ''))
    if not t.startswith('data:image/png;base64,'): raise ValueError('a imagem não veio em PNG')
    return base64.b64decode(t.split(',', 1)[1], validate=True)
def _roda(modo, i, ent, sai, est):
    cmd = [sys.executable, '-X', 'utf8', os.path.join(AQ, 'fiacao.py' if modo == 'fiar' else 'corrigir.py'), '--' + modo, ent, sai]; op = dict(creationflags=0x08004000) if os.name == 'nt' else {}   # sem janela preta e com prioridade baixa
    try:
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, text=True, encoding='utf-8', errors='replace', **op); est['proc'] = p; fim = []
        for l in p.stdout:
            if l.startswith('PASSO '): est['passo'] = l[6:].strip()
            else: fim = (fim + [l.strip()])[-6:]
        if p.wait() == 0 and os.path.exists(sai + '.novo'): os.replace(sai + '.novo', sai); est['fase'] = 'pronto'
        elif est.get('parar'): est['fase'] = 'parado'
        else: est['fase'] = 'erro'; est['erro'] = next((x for x in reversed(fim) if x), 'o corretor parou sem dizer por quê')
    except Exception as x: est['fase'] = 'erro'; est['erro'] = str(x)
    finally:
        est.pop('proc', None); est['fim'] = time.time()
        for f in (ent, sai + '.novo'):
            try: os.remove(f)
            except OSError: pass
def atender(prog, acao, d):
    if acao == 'grafo_estudos':
        from .consulta_grafo_privado import executar
        return executar(d.get('entrada'))
    if acao == 'conhecimento':
        from nucleo.conhecimento_mecanico_r3 import executar
        return executar(d.get('entrada'))
    if acao == 'circuito':
        from .integracao_mecanica import executar
        return executar(d.get('entrada'), d.get('parametros') or {})
    if acao == 'mecanismos':
        from .mecanismos_parametricos import executar
        return executar(d.get('entrada'), d.get('parametros') or {})
    if acao == 'replanejamento':
        from .planejador_apoio import executar
        return executar(d.get('entrada'), d.get('parametros') or {})
    if acao == 'biomecanica':
        from .biomecanica import executar
        return executar(d.get('entrada'), d.get('parametros') or {})
    i = _id(d); pasta = os.path.join(prog.dados, 'oficina'); meu = os.path.join(pasta, i + '.json'); fab = os.path.join(prog.web, 'modelos', 'corrigido', i + '.json'); conf = os.path.join(pasta, i + '.conferido.json')
    if acao == 'ler':
        r = _le(meu); r = r if r is not None else _le(fab); return r or {}
    fios = os.path.join(pasta, i + '.fios.json')
    if acao == 'fiacao':
        if os.path.exists(meu) and (not os.path.exists(fios) or os.path.getmtime(fios) < os.path.getmtime(meu)): return {'falta': True}   # o robô mudou: os fios precisam ser refeitos
        return _le(fios) or _le(os.path.join(prog.web, 'modelos', 'fiacao', i + '.json')) or {'falta': True}
    if acao == 'desfazer':   # volta ao que veio com o programa, ou ao desenho cru
        os.makedirs(pasta, exist_ok=True)
        if d.get('cru'): 
            with open(meu, 'w', encoding='utf-8') as f: json.dump({'cru': True}, f)
        elif os.path.exists(meu): os.replace(meu, os.path.join(pasta, i + '.anterior.json'))
        return {'ok': True}
    if acao == 'documento':   # Word do robô, montado com as imagens e o GIF da ficha
        from . import documento
        x = d.get('doc'); fot = os.path.realpath(os.path.join(prog.web, 'estudio', 'fotos'))
        if not isinstance(x, dict) or not x.get('titulo'): raise ValueError('faltou o conteúdo do documento')
        for b in x.get('blocos') or []:
            if b.get('gif') and b['gif'] not in _GIFS: raise ValueError('GIF desconhecido')
            if b.get('gif'): b['v'] = open(os.path.join(prog.saida, 'fichas', i, f'{i}-{b["gif"]}.gif'), 'rb').read()
            elif b.get('foto'):
                p = os.path.realpath(os.path.join(prog.web, str(b['foto'])))
                if not p.startswith(fot + os.sep): raise ValueError('foto fora da pasta de fotos')
                b['v'] = open(p, 'rb').read()
        t = documento.montar(x); os.makedirs(os.path.dirname(_doc(prog, i)[0]), exist_ok=True)
        try:
            with open(_doc(prog, i)[0], 'wb') as f: f.write(t)
        except PermissionError: raise ValueError('o documento está aberto no Word: feche e tente de novo') from None
        return {'ok': True, 'bytes': len(t), 'arquivo': _doc(prog, i)[0]}
    if acao == 'documentos': return {'feitos': [r for r in d.get('ids') or [] if re.fullmatch(r'[a-z0-9_]{1,60}', str(r)) and any(map(os.path.exists, _doc(prog, r)))]}
    if acao == 'abrir_documento':
        meu_, fab_ = _doc(prog, i)
        if not os.path.exists(meu_):   # o que veio com o programa é copiado antes de abrir: editar no Word não estraga o original
            if not os.path.exists(fab_): raise ValueError('este robô ainda não tem documento')
            os.makedirs(os.path.dirname(meu_), exist_ok=True); shutil.copyfile(fab_, meu_)
        if os.name == 'nt' and not os.environ.get('NUCLEO_SEM_EXPLORER'): os.startfile(meu_)
        return {'arquivo': meu_}
    if acao == 'ficha':   # imagens da ficha e quadros do GIF, sempre dentro de SAIDA/fichas/<robô>
        sai = os.path.join(prog.saida, 'fichas', i); os.makedirs(sai, exist_ok=True); q = str(d.get('qual', ''))
        if q in ('1-fora', '2-camadas', '3-circuitos', '5-logica'):
            with open(os.path.join(sai, f'{i}-{q}.png'), 'wb') as f: f.write(_foto(d))
        elif q == 'quadro':
            from PIL import Image
            n = int(d.get('n', -1)); l = _QUADROS.setdefault(i, []) if n else _QUADROS.__setitem__(i, []) or _QUADROS[i]
            if n != len(l) or n >= 120: raise ValueError('quadro fora de ordem')
            l.append(Image.open(io.BytesIO(_foto(d))).convert('RGB'))
        elif q == 'gif':
            nm = str(d.get('nome') or _GIFS[0])
            if nm not in _GIFS: raise ValueError('GIF desconhecido')
            from PIL import Image
            l = _QUADROS.pop(i, [])
            if not l: raise ValueError('faltaram os quadros do filme')
            _gif(l, os.path.join(sai, f'{i}-{nm}.gif'))
        else: raise ValueError('folha desconhecida')
        return {'ok': True, 'pasta': sai}
    if acao in ('corrigir', 'conferir', 'fiar'):
        dados = d.get('dados')
        if not isinstance(dados, dict) or not dados.get('pecas'): raise ValueError('faltaram as peças do robô')
        with _T:
            if any(e['fase'] == 'rodando' for e in _FILA.values()): raise ValueError('a oficina já está trabalhando em um robô')
            os.makedirs(pasta, exist_ok=True); ent = os.path.join(pasta, f'{i}.entrada.json')
            with open(ent, 'w', encoding='utf-8') as f: json.dump(dados, f)
            est = _FILA[i] = dict(fase='rodando', modo=acao, passo='Começando', inicio=time.time()); threading.Thread(target=_roda, args=(acao, i, ent, {'corrigir': meu, 'fiar': fios}.get(acao, conf), est), daemon=True).start()
        return {'ok': True}
    if acao == 'estado': e = {k: v for k, v in _FILA.get(i, {'fase': 'nada'}).items() if k != 'proc'}; e['segundos'] = round((e.get('fim') or time.time()) - e['inicio']) if 'inicio' in e else 0; return e
    if acao == 'conferido': return _le(conf) or {}
    if acao == 'parar':
        e = _FILA.get(i, {}); p = e.get('proc')
        if p: e['parar'] = True; p.terminate()
        return {'ok': True}
    raise ValueError('ação desconhecida')
