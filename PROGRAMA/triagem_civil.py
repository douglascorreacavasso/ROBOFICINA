"""Triagem experimental de medições de montagens passivas de objetos cotidianos."""
import argparse
import json
import math
import statistics
from pathlib import Path

FAMILIAS = {'porta-lapis', 'bandeja', 'organizador', 'caixa-de-pecas',
            'porta-cartoes', 'brinquedo-de-encaixe', 'suporte-de-livro'}
MATERIAIS = {'pla', 'madeira', 'papel-cartao', 'cortica', 'petg'}
CAMPOS = {'familia', 'material', 'folga_mm', 'incerteza_mm', 'rugosidade_mm'}


def medir(dados):
    if not isinstance(dados, dict) or set(dados) != CAMPOS:
        raise ValueError('somente medidas dos cinco campos civis previstos')
    if dados['familia'] not in FAMILIAS or dados['material'] not in MATERIAIS:
        raise ValueError('família ou material fora do escopo de brinquedos e objetos cotidianos')
    folga, erro, rug = (dados[k] for k in ('folga_mm', 'incerteza_mm', 'rugosidade_mm'))
    if not all(type(v) in (float, int) and math.isfinite(v) for v in (folga, erro, rug)):
        raise ValueError('medidas precisam ser números finitos em mm')
    if not (-10 <= folga <= 10 and 0 < erro <= 2 and 0 <= rug <= 2):
        raise ValueError('medida fora dos limites do piloto')
    return folga, erro, rug


def deterministico(folga, erro, rug):
    # Modelo normal de erro + rugosidade como consumo conservador de folga.
    return statistics.NormalDist().cdf((rug - folga) / erro)


def sinais(folga, erro, rug):
    return (1., max(-8., min(8., (rug - folga) / erro)), min(8., rug / erro))


def prob(w, x):
    z = max(-40., min(40., sum(a*b for a, b in zip(w, x))))
    return 1. / (1. + math.exp(-z))


def ajustar(observacoes):
    """Ajuste logístico batch; os rótulos vêm de revisão confirmada, nunca de previsão."""
    if len(observacoes) < 30:
        raise ValueError('mínimo de 30 medições avaliadas')
    xy, medidas = [], []
    for observacao in observacoes:
        if set(observacao) != {'medidas', 'interferiu'} or type(observacao['interferiu']) is not bool:
            raise ValueError('somente avaliações explícitas de interferência (booleano)')
        m = medir(observacao['medidas'])
        medidas.append(m)
        xy.append((sinais(*m), observacao['interferiu']))
    if min(sum(y for _, y in xy), sum(not y for _, y in xy)) < 5:
        raise ValueError('pelo menos cinco observações de cada classe')
    w = [0., 1., 0.]
    for _ in range(350):
        grad = [0., 0., 0.]
        for x, y in xy:
            p = prob(w, x)
            for j, val in enumerate(x):
                grad[j] += (p-y)*val
        w = [v - 0.11*(g/len(xy) + (0.005*v if i else 0.)) for i, (v, g) in enumerate(zip(w, grad))]
    return {'versao': 1, 'coeficientes': w, 'intervalos': [[min(c), max(c)] for c in zip(*medidas)], 'n': len(xy)}


def triagem(dados, modelo=None):
    m = medir(dados)
    base = deterministico(*m)
    resposta = {'prioridade': base, 'referencia': base, 'metodo': 'deterministico',
                'interferencia_nominal': m[0] <= 0,
                'aviso': 'Prioridade de revisão, não aprovação de montagem.'}
    if not modelo:
        resposta['abstencao'] = 'sem_modelo'
        return resposta
    if (modelo.get('versao') != 1 or len(modelo.get('intervalos', [])) != 3
            or len(modelo.get('coeficientes', [])) != 3
            or not all(type(v) in (float, int) and math.isfinite(v) for v in modelo['coeficientes'])
            or not all(isinstance(l, list) and len(l) == 2 and all(type(v) in (float, int) and math.isfinite(v) for v in l) and l[0] <= l[1] for l in modelo['intervalos'])):
        resposta['abstencao'] = 'modelo_incompativel'
        return resposta
    if any(not a <= v <= b for v, (a,b) in zip(m, modelo['intervalos'])):
        resposta['abstencao'] = 'fora_da_faixa_observada'
        return resposta
    p = prob(modelo['coeficientes'], sinais(*m))
    if m[0] <= 0:
        resposta['abstencao'] = 'interferencia_nominal'
        return resposta
    resposta.update(prioridade=p, metodo='ajuste_experimental')
    return resposta


def pacote_gep(dados, interferiu):
    """Somente categorias permitidas e a revisão booleana; sem dimensões nem CAD."""
    medir(dados)
    if type(interferiu) is not bool:
        raise ValueError('resultado de revisão precisa ser booleano')
    familia, material = dados['familia'], dados['material']
    nome = 'interferencia_confirmada' if interferiu else 'encaixe_sem_interferencia_observada'
    return {'acao': 'episodio', 'entrada': 'Revisão de encaixe civil', 'origem': 'triagem_civil_v1',
            'nos': [{'nome': f'civil_{familia}_{material}', 'tipo': 'estado','camada': 'triagem_civil'},
                    {'nome': f'civil_{nome}', 'tipo': 'conceito','camada': 'triagem_civil'}],
            'arestas': [{'de': 0, 'para': 1, 'tipo': 'causa', 'peso': 0.5}]}


def registrar(dados, interferiu):
    import time
    from nucleo.nucleo_app import FioGEP
    fio = FioGEP('ROBOFICINA-CIVIL', '1')
    fio.start()
    try:
        for _ in range(40):
            if fio.ok or fio.erro:
                break
            time.sleep(0.05)
        if not fio.ok:
            return {'registrado': False, 'motivo': 'contrato GEP local indisponível'}
        retorno = fio.pedir(pacote_gep(dados, interferiu))
        return {'registrado': True, 'episodio': retorno['episodio']}
    finally:
        fio.fila.put((None, None))
        fio.join(timeout=2)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    modos = cli.add_subparsers(dest='modo', required=True)
    t = modos.add_parser('triagem')
    t.add_argument('medidas', type=Path)
    t.add_argument('--modelo-experimental', type=Path)
    a = modos.add_parser('ajustar')
    a.add_argument('observacoes', type=Path)
    g = modos.add_parser('registrar-gep')
    g.add_argument('observacao', type=Path)
    args = cli.parse_args()
    ler = lambda p: json.loads(p.read_text(encoding='utf8'))
    try:
        if args.modo == 'ajustar':
            r = ajustar(ler(args.observacoes))
        elif args.modo == 'triagem':
            r = triagem(ler(args.medidas), ler(args.modelo_experimental) if args.modelo_experimental else None)
        else:
            x = ler(args.observacao)
            if set(x) != {'medidas', 'interferiu'}:
                raise ValueError('revisão inválida')
            pacote_gep(x['medidas'], x['interferiu'])
            r = registrar(x['medidas'], x['interferiu'])
    except (ValueError, TypeError, KeyError, AttributeError, OSError) as exc:
        cli.error(str(exc))
    print(json.dumps(r, ensure_ascii=False, allow_nan=False, indent=2))


if __name__ == '__main__':
    main()
