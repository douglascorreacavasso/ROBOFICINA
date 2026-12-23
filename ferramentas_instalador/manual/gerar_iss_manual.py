"""Geração de fonte .iss (não compila, instala ou executa nada)."""
import argparse
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
from verificar_atualizacao import version, VerificationError, REPO, HEX64, digest, stable_read, strict_object
EXE = "ROBOFICINA.exe"
SAFE_SEG = re.compile(r"[A-Za-z0-9À-ÿ _.,()\[\]+@#=-]{1,120}")
BANNED = {"_atualizador", "atualizador.ps1", "atualizacao.json", ".git", ".github"}
SCRIPT = {".ps1",".psm1",".bat",".cmd",".vbs",".vbe",".jse",".wsf",".wsh",".hta",".lnk",".url"}

def safe_relative(rel):
    if any(not SAFE_SEG.fullmatch(s) or s in {".",".."} or s.endswith((" ", ".")) for s in rel.parts):
        raise VerificationError("nome em payload fora da política")
    if any(s.casefold() in BANNED for s in rel.parts) or rel.suffix.casefold() in SCRIPT:
        raise VerificationError("atualizador legado ou script de sistema no payload: revisão humana necessária")
    if rel.parts[0].casefold() not in {"programa","python","roboficina.exe","lancador.cfg","versao.txt"}:
        raise VerificationError("item não permitido no payload")
    if rel.parts[0].casefold() in {"roboficina.exe","lancador.cfg","versao.txt"} and len(rel.parts) != 1:
        raise VerificationError("estrutura inválida de payload")

def validate_manifest(files, manifest_path, trusted_manifest_sha):
    digest(trusted_manifest_sha, HEX64, "SHA-256 independente do manifesto do payload")
    raw = stable_read(manifest_path, 16 * 1024**2)
    if not hmac.compare_digest(hashlib.sha256(raw).hexdigest(), trusted_manifest_sha):
        raise VerificationError("manifesto do payload diverge do pino")
    data = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=strict_object)
    expected = {rel.as_posix() for _, rel in files}
    if not isinstance(data, dict) or set(data) != expected:
        raise VerificationError("manifesto do payload não coincide com a lista de arquivos")
    for p, rel in files:
        wanted = digest(data[rel.as_posix()], HEX64, f"SHA de {rel}")
        h = hashlib.sha256()
        count = 0
        with p.open("rb") as f:
            a = os.fstat(f.fileno())
            while block := f.read(1024 * 1024):
                count += len(block)
                h.update(block)
                if count > a.st_size:
                    raise VerificationError("payload cresceu")
            b = os.fstat(f.fileno())
        if count != a.st_size or a.st_size != b.st_size or a.st_mtime_ns != b.st_mtime_ns:
            raise VerificationError("payload alterado durante leitura")
        if not hmac.compare_digest(h.hexdigest(), wanted):
            raise VerificationError(f"payload divergente: {rel}")

def generate(payload_dir, target, output_dir, manifest_path, trusted_manifest_sha):
    version(target)
    d = Path(payload_dir)
    out = Path(output_dir)
    if d.is_symlink() or not d.is_dir() or not out.is_dir() or out.is_symlink():
        raise VerificationError("diretórios locais explícitos obrigatórios")
    d = d.resolve()
    out = out.resolve()
    # Inno paths can interpolate braces, quotes, linebreaks. Only conservative path characters.
    for p in (str(d), str(out)):
        if not re.fullmatch(r"[A-Za-z0-9À-ÿ_ .()/\\:\-]+",p) or p.startswith(("\\\\","//")):
            raise VerificationError("caminho de build fora da política")
    if out == d or d in out.parents or out in d.parents:
        raise VerificationError("saída e payload devem ser distintos")
    files = []
    for p in sorted(d.rglob("*")):
        rel = p.relative_to(d)
        safe_relative(rel)
        if p.is_symlink() or not (p.is_dir() or p.is_file()):
            raise VerificationError("link/objeto especial não permitido")
        if p.is_file():
            files.append((p, rel))
    paths = {str(rel).replace("\\", "/").casefold() for _, rel in files}
    if not {"roboficina.exe","lancador.cfg","versao.txt","programa/main.py","python/pythonw.exe"} <= paths:
        raise VerificationError("payload incompleto")
    if (d/"versao.txt").read_text(encoding="utf-8").strip() != target:
        raise VerificationError("versão do payload não corresponde")
    validate_manifest(files, manifest_path, trusted_manifest_sha)
    # Explicit file list, not wildcards; no run section or updater payload.
    lines = [
        "; Candidato manual, fonte para revisão. Compilação/homologação Windows pendentes.",
        "[Setup]",f"AppId=DouglasCorreaCavasso.ROBOFICINA","AppName=ROBOFICINA",f"AppVersion={target}",
        "AppPublisher=Douglas Correa Cavasso",f"AppPublisherURL={REPO}",f"AppUpdatesURL={REPO}/releases",
        r"DefaultDirName={localappdata}\Programs\ROBOFICINA","DefaultGroupName=ROBOFICINA",
        "PrivilegesRequired=lowest","ArchitecturesAllowed=x64compatible","ArchitecturesInstallIn64BitMode=x64compatible",
        "UsePreviousAppDir=yes","DisableDirPage=no","CloseApplications=no","RestartApplications=no",
        "WizardStyle=modern","SetupLogging=yes",f"OutputDir={out}","OutputBaseFilename=ROBOFICINA-Setup-Windows-x64",
        r"UninstallDisplayIcon={app}\ROBOFICINA.exe","Compression=lzma2","SolidCompression=yes",
        "[Languages]",'Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\\BrazilianPortuguese.isl"',
        "[Files]"
    ]
    for absolute, rel in files:
        parent = str(rel.parent).replace("/", "\\")
        dest = r"{app}" + ("" if parent == "." else "\\"+parent)
        lines.append(f'Source: "{absolute}"; DestDir: "{dest}"; Flags: ignoreversion')
    lines.extend(["[Icons]",r'Name: "{autoprograms}\ROBOFICINA"; Filename: "{app}\ROBOFICINA.exe"; WorkingDir: "{app}"'])
    return "\n".join(lines)+"\n"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for field in ("payload","versao","saida","manifesto","sha256-manifesto-confiavel"):
        parser.add_argument("--"+field, required=True)
    a = parser.parse_args()
    try:
        text = generate(a.payload,a.versao,a.saida,a.manifesto,a.sha256_manifesto_confiavel)
        target = Path(a.saida)/"ROBOFICINA-manual.iss"
        with target.open("x",encoding="utf-8-sig") as f:
            f.write(text)
    except (VerificationError,OSError,UnicodeError,json.JSONDecodeError) as e:
        print("Bloqueado:", e)
        return 2
    print(target)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
