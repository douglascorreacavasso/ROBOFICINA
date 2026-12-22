# -*- coding: utf-8 -*-
"""Grafo de aprendizado local da ROBOFICINA, na pasta DADOS do programa.

Funciona em qualquer PC, com ou sem o disco E: do grafo GEP. Com o GEP ligado, guarda uma cópia do que foi
ensinado (contexto --ação--> gostou/não gostou); sem ele, responde no lugar dele com os mesmos pedidos.
"""
import uuid

from uso_do_grafo import UsoDoGrafo


class AprendizadoLocal:
    def __init__(self, caminho, programa):
        self.uso, self.programa, self.episodios = UsoDoGrafo(caminho, programa), programa, {}

    def lembrar(self, ident, pedido):
        nomes = [str(n.get('nome', '')) for n in pedido.get('nos', [])[:2] if isinstance(n, dict)]
        if len(nomes) == 2 and nomes[0].startswith('ctx_') and nomes[1].startswith('acao_'):
            self.episodios[ident] = nomes
            while len(self.episodios) > 2000:
                self.episodios.pop(next(iter(self.episodios)))

    def nota(self, ident, nota):
        par = self.episodios.get(ident)
        nota = float(nota)
        if par and nota != 0.5:                       # 0,5 é neutro: não ensina nada
            self.uso.passo(par[1], nota > 0.5, origem=par[0], destino='gostou' if nota > 0.5 else 'nao_gostou')

    def pesos(self, prefixo=''):
        with self.uso.grafo() as g:
            somas = {}
            for a in g.arestas():
                s = somas.setdefault((a['origem'], a['acao']), [0, 0])
                s[0] += a['acertos']
                s[1] += a['erros']
        return [{'de': f'{self.programa}:{o}', 'para': f'{self.programa}:{ac}', 'tipo': 'gera', 'usos': c + e, 'sucessos': c, 'falhas': e,
                 'peso': max(0.0, 0.5 + 0.1 * (c - e))}          # mesma conta da interface: cada nota move 0,1
                for (o, ac), (c, e) in somas.items() if o.startswith(prefixo)]

    def pedir(self, p):
        acao = p.get('acao')
        if acao == 'episodio':
            ident = 'local-' + uuid.uuid4().hex
            self.lembrar(ident, p)
            return {'episodio': ident, 'nos': []}
        if acao == 'feedback':
            self.nota(str(p.get('episodio')), p['nota'])
            return {'feito': True}
        if acao == 'pesos':
            return self.pesos(str(p.get('prefixo', '')))
        if acao == 'resumo':
            with self.uso.grafo() as g:
                r = g.estatisticas()
            return {'nos': r['estados'] + r['acoes'], 'arestas': r['arestas'], 'episodios': r['eventos'], 'arquivo': str(self.uso.caminho)}
        if acao == 'exportar_mnemos':
            return {'eventos': self.uso.exportar_mnemos()}
        raise ValueError('ação desconhecida: ' + str(acao))
