"""FIAÇÃO: liga as peças elétricas do robô por fios que andam por dentro dele.

Cada fio sai da superfície da placa certa, desvia das peças, passa pelo eixo de cada junta que cruza (para não esticar no giro)
e termina na superfície da peça de verdade. Nada é posto "mais ou menos perto". Quando não há passagem, o fio atravessa a parede
mais fina e isso é contado em `furos`: é onde a casca precisa de um furo.
Uso: python fiacao.py <pasta dos robôs exportados> <pasta de saída> [robô…]"""
import base64, json, os, re, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, '..', 'nucleo', 'motores')]
import p_solido as S
b2 = lambda s, t: np.frombuffer(base64.b64decode(s), t)
VM, PT, LA, AM, VD, AZ, BR, RX, CZ = '#e5383b', '#23262b', '#ff9f1c', '#ffd60a', '#38b000', '#2f80ed', '#f1f3f5', '#9b5de5', '#8d99ae'
PWR = [('+', VM), ('−', PT)]
# papel de cada peça: (padrão no nome, papel, fios). A primeira que casar vale.
PAPEL = [
    (r'^placa de carga e proteção', 'forca', PWR),
    (r'^porta usb-c|^bobina de recarga|^contato de peito|^contato inferior|^conector de bateria', 'entrada', PWR),
    (r'^controlador de carga', None, None),
    (r'^placa da base e driver', 'base', PWR),
    (r'^vidro|catraca|corrente|esteira|contatos|janela preta|janela de carga|^tela oled do rosto|cooler do processador|painel da tela|fiação|furos', None, None),
    (r'^(placa principal|placa de controle|placa de som|placa com|arduino uno|esp32|seeed xiao|raspberry pi 5|placa-mãe)', 'cerebro', None),
    (r'^celular', 'radio', None),
    (r'placa das costas|pca9685|ponte h|l298', 'driver', [('+', VM), ('−', PT), ('SDA', AZ), ('SCL', VD)]),
    (r'conversor', 'forca', None), (r'módulo de carga|ups 5 v|x1203', 'forca', None), (r'chave liga', 'chave', None),
    (r'bateria|pilha', 'bateria', PWR),
    (r'servo|motor da cabeça|motor da inclinação|motor do giro|motor do braço', 'motor', [('sinal', LA), ('+', VM), ('−', PT)]),
    (r'bobinas de cobre', 'motor', [('fase U', AM), ('fase V', AZ), ('fase W', VD)]), (r'estator', None, None),
    (r'motor', 'motor', [('M+', VM), ('M−', PT)]),
    (r'bobina.*(carga|recarga)', 'peca', [('Qi +', VM), ('Qi −', PT)]),
    (r'placa dos botões|feather|nvme', 'peca', [('D+', VD), ('D−', BR), ('+', VM), ('−', PT)]),
    (r'usb', 'peca', [('D+', VD), ('D−', BR), ('+', VM), ('−', PT)]),
    (r'amplificador|max98357', 'amp', [('BCLK', AZ), ('LRC', VD), ('DIN', LA), ('+', VM), ('−', PT)]),
    (r'alto-falante', 'som', [('SPK+', RX), ('SPK−', CZ)]),
    (r'câmera|nariz', 'peca', [('dados', AZ), ('clock', AM), ('SDA', VD), ('SCL', BR), ('+', VM), ('−', PT)]),
    (r'tela|oled', 'peca', [('SCL', AZ), ('SDA', VD), ('DC', AM), ('CS', BR), ('+', VM), ('−', PT)]),
    (r'microfone', 'peca', [('SCK', AZ), ('WS', AM), ('SD', VD), ('+', VM), ('−', PT)]),
    (r'toque', 'peca', [('toque', AM)]), (r'antena', 'peca', [('RF', BR)]),
    (r'hc-sr04', 'peca', [('TRIG', AZ), ('ECHO', VD), ('+', VM), ('−', PT)]),
    (r'imu|acelerômetro', 'peca', [('SDA', AZ), ('SCL', VD), ('+', VM), ('−', PT)]),
    (r'led|luz|luzes', 'peca', [('dado', VD), ('+', VM), ('−', PT)]),
    (r'sensor|lente|infravermelho', 'peca', [('sinal', AM), ('+', VM), ('−', PT)]), (r'placa', 'peca', [('SDA', AZ), ('SCL', VD), ('+', VM), ('−', PT)])]
def papel(q):
    if q['categoria'] not in ('motor', 'eletronica', 'sensor', 'tela', 'audio', 'bateria', 'placa'): return None, None
    for p, k, f in PAPEL:
        if re.search(p, q['nome'], re.I): return k, f
    return None, None
def liga(P):
    """pares (de, para, fios): quem se liga em quem, só entre peças que existem no robô"""
    por = {}; [por.setdefault(q['papel'], []).append(q) for q in P if q.get('papel')]
    if not por.get('cerebro'):   # projeto próprio: a placa pode ter qualquer nome conhecido
        for r in (r'esp-?32|esp8266|xiao|arduino|raspberry|\bpico\b|teensy|stm32|nodemcu|micro:bit|\bmega\b|\buno\b|\bnano\b|jetson', r'controlador|placa'):
            l = [q for q in P if q['categoria'] in ('eletronica', 'placa') and re.search(r, q['nome'], re.I) and q.get('papel') not in ('driver', 'forca', 'motor', 'amp', 'chave')]
            if l: q = max(l, key=lambda q: float(np.prod(np.sort(np.ptp(q['V'], axis=0))[1:]))); q['papel'] = 'cerebro'; por = {}; [por.setdefault(x['papel'], []).append(x) for x in P if x.get('papel')]; break
    ce = sorted(por.get('cerebro', []), key=lambda q: -float(np.prod(np.sort(np.ptp(q['V'], axis=0))[1:])))
    if not ce: return [], None
    c = ce[0]; perto = lambda q, l: min(l, key=lambda x: float(np.linalg.norm(q['c'] - x['c']))); L = []; dr = por.get('driver', []); amp = por.get('amp', []); fo = por.get('forca', []); ch = por.get('chave', []); ba = por.get('bateria', [])
    base = por.get('base', [])
    for q in por.get('entrada', []):
        dest = base if base and 'USB' in q['nome'] else fo or dr or ba or [c]
        fios = PWR
        if 'de peito' in q['nome'] or 'inferior do AIBI' in q['nome']:
            fios = [PWR[int(q['c'][0] > 0)]]
        L.append((q, perto(q,dest), fios))
    for q in base:
        for t in P:
            if 'Contatos e ímã da base' in t['nome']: L.append((q,t,PWR))
    for q in ce[1:]: L.append((c, q, [('D+', VD), ('D−', BR), ('+', VM), ('−', PT)]))
    for q in dr: L.append((c, q, q['fios']))
    vez = {id(d): 0 for d in dr}
    for q in por.get('motor', []):
        if base and 'Motor de giro da base' in q['nome']:
            L.append((base[0],q,q['fios']))
            continue
        livres = [d for d in dr if not re.search('pca', d['nome'], re.I) or vez[id(d)] < 16]; so_dc = [d for d in livres if re.search('ponte h|l298', d['nome'], re.I)]
        servo = q['fios'][0][0] == 'sinal'; l = [d for d in livres if d not in so_dc] if servo else so_dc or livres
        d = perto(q, l) if l else c; vez[id(d)] = vez.get(id(d), 0) + 1; L.append((d, q, q['fios']))
    for q in por.get('peca', []): L.append((c, q, q['fios']))
    for q in amp: L.append((c, q, q['fios']))
    for q in por.get('som', []): L.append((amp[0] if amp else c, q, q['fios']))
    # corrente: pilha -> pilha -> chave -> conversor -> placa e drivers
    ba = sorted(ba, key=lambda q: float(np.linalg.norm(q['c'] - (fo[0] if fo else c)['c']))); cad = ba[::-1] + ch + fo
    for a, b in zip(cad, cad[1:]): L.append((a, b, PWR[:1] if a in ba and b in ba else PWR))
    if cad: L.append((cad[-1], c, PWR)); L += [(cad[-1], d, PWR) for d in dr if fo]
    return L, c
def fiar(d, passo=None):
    from skimage.graph import MCP_Geometric
    from scipy.ndimage import binary_dilation, binary_fill_holes, label
    J = {j['nome']: j for j in d['juntas']}; P = []
    for q in d['pecas']:
        q = dict(q); q['V'] = b2(q['v'], '<f4').reshape(-1, 3).astype(float); q['F'] = b2(q['f'], '<u4').reshape(-1, 3).astype(int)
        if not len(q['F']): continue
        q['c'] = (q['V'].min(0) + q['V'].max(0)) / 2; q['papel'], q['fios'] = papel(q); P.append(q)
    L, cer = liga(P)
    if not L: return dict(ligacoes=[], sem_placa=True)
    al = np.concatenate([q['V'] for q in P]); lo, up = al.min(0), al.max(0); h = passo or max(1., float((up - lo).max()) / 130); lo = lo - 4 * h; n = np.ceil((up - lo) / h).astype(int) + 5
    k = lambda X: np.clip(np.round((np.atleast_2d(X) - lo) / h).astype(int), 0, n - 1); dono = np.zeros(n, np.int32); mapa = {}
    for i, q in enumerate(P, 1): q['pt'] = S.pontos(q['V'][q['F']], h * .7); t = k(q['pt']); dono[tuple(t.T)] = i; mapa[i] = q
    casca = dono > 0; cheio = casca.copy()
    for ax in range(3): m = np.moveaxis(casca, ax, 0); cheio |= np.moveaxis(np.stack([binary_fill_holes(x) for x in m]), 0, ax)
    custo = np.where(cheio, 1., 7.); custo[casca] = 45.; perto = binary_dilation(casca) & ~casca; custo[perto] += .6
    # fio novo ganha preço onde outro já passou, para o chicote abrir em leque e não virar um fio só
    cadeia = lambda j: [] if j is None else cadeia(J[j]['pai']) + [j]; saida = []; ordem = sorted(L, key=lambda t: -np.linalg.norm(t[0]['c'] - t[1]['c'])); usados = {}
    for a, b, fios in ordem:
        ca, cb = cadeia(a['junta']), cadeia(b['junta']); c0 = 0
        while c0 < min(len(ca), len(cb)) and ca[c0] == cb[c0]: c0 += 1
        # vai pelo eixo de cada junta entre as duas peças: sobe da primeira até o tronco comum e desce até a segunda
        voltas = [(j, J[j]['pai']) for j in reversed(ca[c0:])] + [(J[j]['pai'], j) for j in cb[c0:]]; C = custo.copy()
        for q in (a, b): C[tuple(k(q['pt']).T)] = 1.5
        trechos = []; ini = k(a['pt']); quadro = a['junta']; ini = np.unique(ini, axis=0)
        for passo_j in voltas + [None]:
            if passo_j: j = passo_j[1] if passo_j[0] == J.get(passo_j[1] or '', {}).get('pai') and passo_j[1] else passo_j[0]; fim = junta_livre(J[j], k, h, casca, b if passo_j is voltas[-1] else None)
            else: fim = np.unique(k(b['pt']), axis=0)
            m = MCP_Geometric(C); cum, _ = m.find_costs(ini.tolist(), fim.tolist(), find_all_ends=False); vals = cum[tuple(fim.T)] + (np.linalg.norm(lo + fim * h - b['c'], axis=1) * 1.3 / h if passo_j else 0); t = np.array(m.traceback(fim[int(np.argmin(vals))].tolist())); trechos.append((quadro, t)); ini = t[-1:]
            if passo_j: quadro = passo_j[1]
        ps = []; quad = []; furo = 0
        for q0, t in trechos:
            X = lo + t * h
            for x, y in zip(t, X): ps.append(y); quad.append(q0)
            dn = dono[tuple(t.T)]; ruim = [i for i in dn if i and mapa[i] is not a and mapa[i] is not b]; furo += len(ruim)
            custo[tuple(t[2:-2].T)] += .8 if len(t) > 4 else 0
        ps = np.array(ps); ps = alisa(ps, quad); ps[0] = perto_de(a['pt'], ps[0]); ps[-1] = perto_de(b['pt'], ps[-1])
        comp = float(np.linalg.norm(np.diff(ps, axis=0), axis=1).sum()); idx = reduz(ps, quad, h * .35)
        saida.append(dict(de=a['nome'], de_ip=a['ip'], para=b['nome'], para_ip=b['ip'], fios=[list(f) for f in fios], comprimento_mm=round(comp), furo_mm=round(furo * h, 1), pontos=[[quad[i]] + [round(float(x), 2) for x in ps[i]] for i in idx]))
    return dict(cerebro=cer['nome'], ligacoes=saida, fios=sum(len(l['fios']) for l in saida), total_mm=sum(l['comprimento_mm'] * len(l['fios']) for l in saida), furos=[dict(de=l['de'], para=l['para'], mm=l['furo_mm']) for l in saida if l['furo_mm'] > 0], passo_mm=round(h, 2))
def junta_livre(j, k, h, casca, b):
    """pontos na linha do eixo da junta, a até 25 mm do centro dela: os livres primeiro"""
    e = np.array(j['eixo'], float); e /= np.linalg.norm(e); X = np.array(j['ponto']) + e * np.arange(-25, 25.1, h * .8)[:, None]; t = np.unique(k(X), axis=0); l = t[~casca[tuple(t.T)]]; return l if len(l) else t
def perto_de(pt, x): return pt[int(np.argmin(np.linalg.norm(pt - x, axis=1)))]
def alisa(ps, quad, voltas=6):
    ps = ps.copy(); fixo = np.zeros(len(ps), bool); fixo[[0, -1]] = True
    for i in range(1, len(quad)):
        if quad[i] != quad[i - 1]: fixo[i] = fixo[i - 1] = True
    for _ in range(voltas):
        m = ps.copy(); m[1:-1] = (ps[:-2] + 2 * ps[1:-1] + ps[2:]) / 4; m[fixo] = ps[fixo]; ps = m
    return ps
def reduz(ps, quad, tol):
    """menos pontos na mesma curva"""
    fica = {0, len(ps) - 1} | {i for i in range(1, len(quad)) if quad[i] != quad[i - 1]} | {i - 1 for i in range(1, len(quad)) if quad[i] != quad[i - 1]}; pilha = list(zip(sorted(fica), sorted(fica)[1:]))
    while pilha:
        a, b = pilha.pop()
        if b - a < 2: continue
        u = ps[b] - ps[a]; L = np.linalg.norm(u); w = ps[a + 1:b] - ps[a]; d = np.linalg.norm(w - np.outer(np.clip(w @ u / max(L * L, 1e-9), 0, 1), u), axis=1); i = int(np.argmax(d))
        if d[i] > tol: fica.add(a + 1 + i); pilha += [(a, a + 1 + i), (a + 1 + i, b)]
    return sorted(fica)
if __name__ == '__main__':
    import glob, time
    if sys.argv[1] == '--fiar':   # chamado pela tela
        print('PASSO Passando os fios', flush=True); r = fiar(json.load(open(sys.argv[2], encoding='utf-8')))
        with open(sys.argv[3] + '.novo', 'w', encoding='utf-8') as f: json.dump(r, f, ensure_ascii=False, separators=(',', ':'))
        sys.exit(0)
    e, s = sys.argv[1:3]; ids = sys.argv[3:] or [os.path.basename(x)[:-5] for x in sorted(glob.glob(os.path.join(e, '*.json')))]; os.makedirs(s, exist_ok=True)
    for i in ids:
        t = time.time(); r = fiar(json.load(open(os.path.join(e, i + '.json'), encoding='utf-8'))); json.dump(r, open(os.path.join(s, i + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(f"{i} {time.time() - t:.0f}s | {len(r['ligacoes'])} ligações, {r.get('fios')} fios, {r.get('total_mm', 0) / 1000:.1f} m | parede no caminho: {len(r.get('furos', []))}", flush=True)
