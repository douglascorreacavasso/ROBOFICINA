#!/usr/bin/env python3
"""Inventário heurístico somente leitura. Nunca imprime o segredo encontrado."""
import argparse
import json
import re
import subprocess
from pathlib import Path

PADROES = {
    'chave_privada': rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----',
    'token_github': rb'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b',
    'token_aws': rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b',
    'chave_openai': rb'\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b',
    'chave_google': rb'\bAIza[A-Za-z0-9_-]{35}\b',
    'credencial_literal': rb'(?i)\b(?:api[_-]?key|access[_-]?token|client[_-]?secret|password|senha)\s*[:=]\s*[\x22\x27][^\x22\x27\r\n]{12,}[\x22\x27]',
}


def auditar(repo, max_bytes=1024 * 1024):
    if max_bytes < 1 or max_bytes > 16 * 1024 * 1024:
        raise ValueError('Limite: 1 byte–16 MiB')
    def git(*args, **kwargs):
        return subprocess.run(['git', '-C', str(repo), *args], check=True, **kwargs)
    objetos = git('rev-list', '--objects', '--all', stdout=subprocess.PIPE).stdout.splitlines()
    nomes = {}
    for linha in objetos:
        sha, _, caminho = linha.partition(b' ')
        if re.fullmatch(rb'[0-9a-f]{40,64}', sha):
            nomes.setdefault(sha, caminho.decode('utf-8', 'replace'))
    meta = git('cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)',
               input=b'\n'.join(nomes) + b'\n', stdout=subprocess.PIPE).stdout.splitlines()
    out = {'escopo': 'blobs únicos dos refs locais; caminho representativo, sem valores',
           'max_bytes': max_bytes, 'blobs': 0, 'textos': 0, 'grandes': 0,
           'binarios': 0, 'sem_objeto': 0, 'alertas': []}
    with subprocess.Popen(['git', '-C', str(repo), 'cat-file', '--batch'],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        for linha in meta:
            campos = linha.split()
            if len(campos) != 3:
                out['sem_objeto'] += 1
                continue
            sha, tipo, tamanho = campos
            if tipo != b'blob':
                continue
            out['blobs'] += 1
            n = int(tamanho)
            if n > max_bytes:
                out['grandes'] += 1
                continue
            proc.stdin.write(sha + b'\n'); proc.stdin.flush()
            cab = proc.stdout.readline().split()
            if len(cab) != 3 or cab[0] != sha or int(cab[2]) != n:
                raise RuntimeError('Leitura Git divergente')
            raw = proc.stdout.read(n)
            if len(raw) != n or proc.stdout.read(1) != b'\n':
                raise RuntimeError('Blob truncado')
            if b'\x00' in raw:
                out['binarios'] += 1
                continue
            out['textos'] += 1
            for nome, padrao in PADROES.items():
                for m in re.finditer(padrao, raw):
                    out['alertas'].append({'blob': sha.decode(), 'caminho': nomes[sha],
                                           'detector': nome, 'linha': raw.count(b'\n', 0, m.start()) + 1})
        proc.stdin.close()
        if proc.wait() != 0:
            raise RuntimeError('git cat-file falhou')
    return out


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('repo', nargs='?', type=Path, default=Path('.'))
    p.add_argument('--max-bytes', type=int, default=1024 * 1024)
    args = p.parse_args()
    print(json.dumps(auditar(args.repo, args.max_bytes), ensure_ascii=False, indent=2))
