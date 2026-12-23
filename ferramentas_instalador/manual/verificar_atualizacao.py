"""Verificação offline, sem baixar, instalar nem executar o artefato."""
import argparse
import hashlib
import hmac
import json
import os
import re
import stat
from pathlib import Path

REPO = "https://github.com/douglascorreacavasso/ROBOFICINA"
SETUP = "ROBOFICINA-Setup-Windows-x64.exe"
MAX_BYTES = 2 * 1024**3
VERSION = re.compile(r"(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})")
HEX64 = re.compile(r"[0-9a-f]{64}")
HEX40 = re.compile(r"[0-9a-f]{40}")

class VerificationError(ValueError):
    pass

def version(value):
    if not isinstance(value, str) or not VERSION.fullmatch(value):
        raise VerificationError("versão estável X.Y.Z obrigatória")
    return tuple(map(int, value.split(".")))

def digest(value, pattern, label):
    if not isinstance(value, str) or not pattern.fullmatch(value):
        raise VerificationError(f"{label} confiável obrigatório; recusa por padrão")
    return value

def regular(path, maximum):
    path = Path(path)
    if path.is_symlink() or not path.is_file():
        raise VerificationError("arquivo regular local obrigatório")
    size = path.stat().st_size
    if not 0 < size <= maximum:
        raise VerificationError("tamanho fora da política")
    return path

def stable_read(path, limit):
    p = regular(path, limit)
    with p.open("rb") as file:
        start = os.fstat(file.fileno())
        data = file.read(limit + 1)
        end = os.fstat(file.fileno())
    if len(data) != start.st_size or start.st_size != end.st_size or start.st_mtime_ns != end.st_mtime_ns:
        raise VerificationError("arquivo alterado durante leitura")
    return data

def strict_object(pairs):
    out = {}
    for key, val in pairs:
        if key in out:
            raise VerificationError("metadado duplicado")
        out[key] = val
    return out

def verify(installed, target, trusted_sha, trusted_commit, metadata_path, setup_path):
    if version(target) <= version(installed):
        raise VerificationError("reinstalação/downgrade não aprovado")
    digest(trusted_sha, HEX64, "SHA-256 independente")
    digest(trusted_commit, HEX40, "commit")
    metadata = json.loads(stable_read(metadata_path, 65536).decode("utf-8-sig"), object_pairs_hook=strict_object)
    if not isinstance(metadata, dict):
        raise VerificationError("metadado inválido")
    if metadata.get("nome") != "ROBOFICINA" or metadata.get("versao") != target or metadata.get("instalador") != SETUP:
        raise VerificationError("metadado de outro projeto, versão ou arquivo")
    if metadata.get("commit") != trusted_commit or metadata.get("sha256") != trusted_sha:
        raise VerificationError("metadado não corresponde aos pinos independentes")
    size = metadata.get("bytes")
    if type(size) is not int or not 2 < size <= MAX_BYTES:
        raise VerificationError("tamanho declarado inválido")
    p = regular(setup_path, MAX_BYTES)
    if p.name != SETUP:
        raise VerificationError("nome do instalador incorreto")
    h = hashlib.sha256()
    count = 0
    with p.open("rb") as file:
        start = os.fstat(file.fileno())
        if not stat.S_ISREG(start.st_mode) or start.st_size != size:
            raise VerificationError("tamanho/tipo não corresponde")
        header = file.read(2)
        if header != b"MZ":
            raise VerificationError("cabeçalho PE ausente")
        h.update(header)
        count += len(header)
        while chunk := file.read(1024 * 1024):
            count += len(chunk)
            if count > size:
                raise VerificationError("arquivo cresceu durante leitura")
            h.update(chunk)
        end = os.fstat(file.fileno())
    if count != size or start.st_size != end.st_size or start.st_mtime_ns != end.st_mtime_ns:
        raise VerificationError("arquivo alterado durante leitura")
    if not hmac.compare_digest(h.hexdigest(), trusted_sha):
        raise VerificationError("SHA-256 divergente")
    return {
        "status": "integridade_confere_com_pinos_informados",
        "versao": target, "sha256": h.hexdigest(), "commit": trusted_commit, "bytes": count,
        "release_oficial": f"{REPO}/releases/tag/v{target}",
        "arquivo": SETUP,
        "execucao": "nenhuma",
        "av": "não avaliado",
        "assinatura": "não avaliada; pinos devem vir de fonte confiável independente",
        "aviso": "Não autoriza executar nem atesta ausência de malware. Se houver alerta, não execute e consulte o relatório do antivírus."
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("instalada","alvo","sha256-confiavel","commit-confiavel","metadado","arquivo"):
        parser.add_argument("--" + name, required=True)
    a = parser.parse_args()
    try:
        result = verify(a.instalada,a.alvo,a.sha256_confiavel,a.commit_confiavel,a.metadado,a.arquivo)
    except (VerificationError, OSError, UnicodeError, TypeError, json.JSONDecodeError) as exc:
        print(json.dumps({"status":"bloqueado","causa":str(exc),"execucao":"nenhuma"},ensure_ascii=False))
        return 2
    print(json.dumps(result,ensure_ascii=False))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
