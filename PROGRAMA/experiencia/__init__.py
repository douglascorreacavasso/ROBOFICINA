"""Experiência embarcada na versão do Roboficina: restauração antes de abrir a UI."""
import hashlib
import json
from pathlib import Path
from .reaplicar_seed import aplicar
ARQUIVO = 'seed-experiencia-20261230.json'
SHA_CANONICO = 'd1678c8fffa95ae28ad38bf6f3d5b4ad6152e3c3779a801b0ca3afb681056fa3'

def aplicar_seed_embutido(programa):
    seed = json.loads((Path(__file__).parent / ARQUIVO).read_text(encoding='utf-8-sig'))
    canonico = json.dumps(seed, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    if hashlib.sha256(canonico).hexdigest() != SHA_CANONICO:
        raise RuntimeError('Seed de experiência da versão ausente, modificado ou corrompido')
    resultado = aplicar(programa, seed)
    print('[roboficina] experiência: {} fichas, {} novos eventos ({} preservados)'.format(
        resultado['fichas'], resultado['novos_eventos'], resultado['eventos_preservados']), flush=True)
    return resultado
