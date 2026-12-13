# -*- coding: utf-8 -*-
"""voz_bmo.py — o BMO falando PORTUGUÊS com a voz aberta do Bren Poly (06/12/2026, Claude; o doug autorizou baixar o modelo e converter para o português).
Modelo: VOZ_BMO\\bmo.onnx (+ .json), release v1.0-voice de github.com/brenpoly/be-more-agent (Piper, MIT; ajustado do "Amy" sem clonar a atriz). É uma voz em INGLÊS: aqui o texto
em português é convertido em fonemas IPA do português do Brasil (regras próprias abaixo, sem espeak) e entregue ao modelo, que usa o seu conjunto de fonemas estendido
(tem ɐ ɾ ʁ ɲ ʎ ʃ ʒ e o til de nasalização). O resultado é a voz do BMO com sotaque de inglês falando português: não é perfeito, e nada aqui vira aprendizado do Nerael.
Uso:  python voz_bmo.py "Oi! Eu sou o BMO." saida.wav        |   importado: sintetizar(texto) -> bytes de WAV 16 bits mono 22050 Hz
"""
import io
import json
import os
import re
import threading
import unicodedata
import wave

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PASTA = os.path.join(AQUI, 'VOZ_BMO')
MODELO = os.path.join(PASTA, 'bmo.onnx')
CONFIG = os.path.join(PASTA, 'bmo.onnx.json')
_trava = threading.Lock()
_sessao = None
_cfg = None

VOGAIS = 'aeiouáéíóúâêôãõàü'
NASAL = '̃'


# ------------------------------------------------------------------ português -> fonemas
def _silabas_nucleos(p):
    """índices (início, fim) dos núcleos vocálicos da palavra p (ditongos e glides contam como um núcleo)."""
    nucleos, i, n = [], 0, len(p)
    while i < n:
        if p[i] in VOGAIS:
            j = i + 1
            while j < n and p[j] in VOGAIS:
                a, b = p[j - 1], p[j]
                ditongo = (a in 'aeoáéóâêôãõ' and b in 'iu') or (a in 'iu' and b in 'aeoáéóâêô' and not (a == 'í' or a == 'ú')) or (a in 'ãõ' and b in 'oe')
                if not ditongo:
                    break
                j += 1
            nucleos.append((i, j)); i = j
        else:
            i += 1
    return nucleos


def _tonica(p, nucleos):
    """índice do núcleo tônico: acento gráfico; senão penúltima, exceto palavras terminadas em i, u, l, r, z, im, um, ã, ão, ons (oxítonas)."""
    for k, (a, b) in enumerate(nucleos):
        if any(c in 'áéíóúâêôãõ' for c in p[a:b]):
            return k
    if len(nucleos) <= 1:
        return 0
    if re.search(r'(i|u|l|r|z|im|um|is|us|ns)$', p) and not re.search(r'(ei|ou|ai|oi|ui|au|eu)s?$', p[-3:]):
        return len(nucleos) - 1
    return len(nucleos) - 2


def _palavra(p):
    p = unicodedata.normalize('NFC', p.lower())
    if not p:
        return ''
    nuc = _silabas_nucleos(p)
    tn = _tonica(p, nuc) if nuc else -1
    nuc_de = {}
    for k, (a, b) in enumerate(nuc):
        for i in range(a, b):
            nuc_de[i] = k
    out, i, n = [], 0, len(p)
    marcados = set()

    def prox(i, k=1):
        return p[i + k] if i + k < n else ''

    def eh_v(x):
        return x != '' and x in VOGAIS

    def ant(i, k=1):
        return p[i - k] if i - k >= 0 else ''

    while i < n:
        c = p[i]
        k = nuc_de.get(i)
        tonico = (k is not None and k == tn)
        marca = 'ˈ' if tonico and k not in marcados else ''
        if marca: marcados.add(k)
        # ---- vogais
        if c in VOGAIS:
            nasal = c in 'ãõ' or (prox(i) != '' and prox(i) in 'mn' and not eh_v(prox(i, 2)) and prox(i, 2) != 'h')
            pos = (i == n - 1) or (nuc_de.get(i) == len(nuc) - 1 and all(ch not in VOGAIS for ch in p[i + 1:]) and len(p[i + 1:]) <= 1 and prox(i) in 's')
            final = pos
            if c in 'aáàâã':
                f = 'ɐ' if (final and not tonico) else 'a'
                if c == 'ã' or (nasal and c == 'a'):
                    f = 'ɐ' + NASAL
                elif c == 'â':
                    f = 'ɐ'
                elif not tonico and not final:
                    f = 'a'
            elif c in 'eéê':
                f = 'ɛ' if c == 'é' else 'e'
                if final and not tonico:
                    f = 'i'
                if nasal:
                    f = 'e' + NASAL
            elif c in 'iíî':
                f = 'i' + (NASAL if nasal else '')
            elif c in 'oóô':
                f = 'ɔ' if c == 'ó' else 'o'
                if final and not tonico:
                    f = 'u'
                if c == 'õ' or nasal:
                    f = 'o' + NASAL
            elif c in 'uúü':
                f = 'u' + (NASAL if nasal else '')
            else:
                f = c
            # semivogais: i/u depois de vogal no mesmo núcleo
            if nuc_de.get(i) is not None and i > 0 and ant(i) in VOGAIS and nuc_de.get(i - 1) == nuc_de.get(i):
                if c in 'iu':
                    f = 'j' if c == 'i' else 'w'
                elif c in 'õ' and ant(i) == 'ã':
                    f = 'õ'
            if c == 'ã' and prox(i) == 'o':          # ão -> ɐ̃w̃
                out.append(marca + 'ɐ' + NASAL); out.append('w' + NASAL); i += 2; continue
            if c == 'ã' and prox(i) == 'e':          # ãe -> ɐ̃ȷ̃
                out.append(marca + 'ɐ' + NASAL); out.append('j' + NASAL); i += 2; continue
            if c == 'õ' and prox(i) == 'e':
                out.append(marca + 'o' + NASAL); out.append('j' + NASAL); i += 2; continue
            out.append(marca + f)
            if nasal and c not in 'ãõ':
                i += 1                                   # pula o m/n que só marca a nasalização
            i += 1
            if nasal and c in 'ãõ' and prox(i - 1, 0) == '':
                pass
            continue
        # ---- consoantes
        d = prox(i)
        if c == 'c':
            if d == 'h': out.append('ʃ'); i += 2; continue
            if d in 'eiéêí': out.append('s'); i += 1; continue
            if d == 'c' and prox(i, 2) in 'eiéêí': out.append('k'); out.append('s'); i += 2; continue
            out.append('k'); i += 1; continue
        if c == 'ç': out.append('s'); i += 1; continue
        if c == 'g':
            if d in 'eiéêí': out.append('ʒ'); i += 1; continue
            if d == 'u' and prox(i, 2) != '' and prox(i, 2) in 'eiéêí': out.append('g'); i += 2; continue
            out.append('g'); i += 1; continue
        if c == 'q':
            if d == 'u':
                out.append('k')
                if prox(i, 2) != '' and prox(i, 2) in 'aáâãoóô': out.append('w')
                i += 2; continue
            out.append('k'); i += 1; continue
        if c == 'l':
            if d == 'h': out.append('ʎ'); i += 2; continue
            if d == '' or d not in VOGAIS: out.append('w'); i += 1; continue
            out.append('l'); i += 1; continue
        if c == 'n':
            if d == 'h': out.append('ɲ'); i += 2; continue
            out.append('n'); i += 1; continue
        if c == 'r':
            if d == 'r': out.append('ʁ'); i += 2; continue
            if i == 0 or ant(i) in 'nls': out.append('ʁ'); i += 1; continue
            out.append('ɾ'); i += 1; continue
        if c == 's':
            if d == 's': out.append('s'); i += 2; continue
            if i == 0: out.append('s'); i += 1; continue
            if ant(i) in VOGAIS and d in VOGAIS: out.append('z'); i += 1; continue
            if d in 'bdgvzjlmnr': out.append('z'); i += 1; continue
            out.append('s'); i += 1; continue
        if c == 'x':
            if i == 0 or ant(i) in 'aeiouáéíóúâêôãõ' and d in VOGAIS and ant(i) != 'e':
                out.append('ʃ')
            else:
                out.append('ʃ')
            i += 1; continue
        if c == 'z':
            out.append('z' if i != n - 1 else 's'); i += 1; continue
        if c == 'd':
            if d in 'i' or (d == 'e' and i + 1 == n - 1):
                out.append('dʒ'); i += 1; continue
            out.append('d'); i += 1; continue
        if c == 't':
            if d in 'i' or (d == 'e' and i + 1 == n - 1):
                out.append('tʃ'); i += 1; continue
            out.append('t'); i += 1; continue
        if c == 'h': i += 1; continue
        if c == 'j': out.append('ʒ'); i += 1; continue
        if c == 'w': out.append('w'); i += 1; continue
        if c == 'y': out.append('i'); i += 1; continue
        if c in 'bfkmpv': out.append(c); i += 1; continue
        if c in "-'’": i += 1; continue
        if c.isalpha(): out.append(c); i += 1; continue
        i += 1
    return ''.join(out)


NUMEROS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']


def _num(n):
    if n < 20: return NUMEROS[n]
    if n < 100: return DEZENAS[n // 10] + ('' if n % 10 == 0 else ' e ' + NUMEROS[n % 10])
    if n == 100: return 'cem'
    if n < 1000:
        c = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'][n // 100]
        return c + ('' if n % 100 == 0 else ' e ' + _num(n % 100))
    if n < 10000: return ('mil' if n // 1000 == 1 else _num(n // 1000) + ' mil') + ('' if n % 1000 == 0 else ' e ' + _num(n % 1000))
    return ' '.join(NUMEROS[int(d)] for d in str(n))


def fonemas(texto):
    """texto em português -> sequência de fonemas IPA (com pausas por pontuação)."""
    t = re.sub(r'\d+', lambda m: ' ' + _num(int(m.group())) + ' ', texto)
    t = t.replace('BMO', 'bê ême ô').replace('bmo', 'bê ême ô')
    partes = re.findall(r"[A-Za-zÀ-ÿ'’-]+|[.,!?;:…]", t)
    out = []
    for p in partes:
        if p in '.,!?;:…':
            out.append(' ' if p in ',;:' else '.')
            out.append(' ') if p in '.!?…' else None
            if p == '?': out.append('?')
            continue
        out.append(_palavra(p)); out.append(' ')
    s = ''.join(out)
    s = re.sub(r' +', ' ', s).strip()
    return s


def adaptar_ao_modelo(f):
    """O modelo foi treinado em inglês: medido com o Whisper local (8 frases), trocar as nasais por vogal+n, o r por ɹ e o a fraco por ʌ baixou o erro de palavras de 92% para 37-50%."""
    f = re.sub('([aeiouɐ])' + NASAL, lambda m: m.group(1) + 'n', f)
    f = f.replace('w' + NASAL, 'w').replace('j' + NASAL, 'j')
    f = f.replace('ʁ', 'ɹ').replace('ʎ', 'lj').replace('ɲ', 'nj').replace('ɐ', 'ʌ').replace('ɾ', 'ɹ')
    return f


# ------------------------------------------------------------------ modelo
def _carregar():
    global _sessao, _cfg
    if _sessao is None:
        import onnxruntime as ort
        _cfg = json.load(open(CONFIG, encoding='utf-8'))
        _sessao = ort.InferenceSession(MODELO, providers=['CPUExecutionProvider'])
    return _sessao, _cfg


def _ids(fon, cfg):
    mapa = cfg['phoneme_id_map']
    ids = list(mapa['^'])
    faltou = set()
    for ch in fon:
        if ch in mapa:
            ids += mapa[ch] + mapa['_']
        else:
            faltou.add(ch)
    ids += mapa['$']
    return ids, faltou


def sintetizar(texto, velocidade=1.0, ruido=0.667, ruido_w=0.8):
    """devolve (bytes WAV, taxa, fonemas, fonemas que o modelo não conhece)."""
    texto = (texto or '').strip()[:400]
    if not texto:
        return b'', 22050, '', set()
    with _trava:
        sess, cfg = _carregar()
        fon = adaptar_ao_modelo(fonemas(texto))
        ids, faltou = _ids(fon, cfg)
        entrada = {'input': np.array([ids], dtype=np.int64), 'input_lengths': np.array([len(ids)], dtype=np.int64),
                   'scales': np.array([ruido, 1.0 / max(0.5, velocidade), ruido_w], dtype=np.float32)}
        if any(i.name == 'sid' for i in sess.get_inputs()):
            entrada['sid'] = np.array([0], dtype=np.int64)
        audio = sess.run(None, entrada)[0].squeeze()
    audio = np.clip(audio / max(1e-6, float(np.abs(audio).max())) * 0.9, -1, 1)
    pcm = (audio * 32767).astype('<i2')
    taxa = int(cfg['audio']['sample_rate'])
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(taxa); w.writeframes(pcm.tobytes())
    return buf.getvalue(), taxa, fon, faltou


if __name__ == '__main__':
    import sys
    txt = sys.argv[1] if len(sys.argv) > 1 else 'Oi! Eu sou o BMO e adoro jogar videogame com você.'
    saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, 'SAIDA', 'voz_bmo_teste.wav')
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    wav, taxa, fon, faltou = sintetizar(txt)
    open(saida, 'wb').write(wav)
    print('fonemas:', fon, '| faltaram:', faltou, '| bytes:', len(wav), '| segundos:', round((len(wav) - 44) / 2 / taxa, 2), '|', saida)
