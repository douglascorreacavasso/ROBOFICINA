"""Check a recovered MATERIAL_BASE catalog without executing any source."""
import argparse
import csv
import hashlib
import json
from pathlib import Path, PurePosixPath

def verify(root, catalog):
    root = Path(root).resolve(strict=True)
    counts = {"ok": 0, "missing": 0, "mismatch": 0, "unsafe": 0,
              "incomplete": 0, "error": 0}
    issues = []
    with open(catalog, encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            name = row["path"]
            rel = PurePosixPath(name)
            kind = None
            if row["status"] != "ok":
                kind = "incomplete"
            elif (rel.is_absolute() or ".." in rel.parts or "\\" in name
                  or not rel.parts or rel.parts[0] != "MATERIAL_BASE"
                  or any(":" in part for part in rel.parts)):
                kind = "unsafe"
            else:
                try:
                    path = root.joinpath(*rel.parts)
                    if not path.resolve().is_relative_to(root):
                        kind = "unsafe"
                    elif not path.is_file():
                        kind = "missing"
                    elif path.stat().st_size != int(row["bytes"]):
                        kind = "mismatch"
                    else:
                        with path.open("rb") as source:
                            digest = hashlib.file_digest(source, "sha256").hexdigest()
                        if digest != row["sha256"]:
                            kind = "mismatch"
                except (OSError, ValueError, RuntimeError):
                    kind = "error"
            counts[kind or "ok"] += 1
            if kind:
                issues.append({"path": name, "status": kind})
    return {"counts": counts, "issues": issues}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", help="Parent directory of MATERIAL_BASE")
    parser.add_argument("catalog", help="CSV with path,bytes,sha256,status")
    args = parser.parse_args()
    report = verify(args.root, args.catalog)
    print(json.dumps(report, ensure_ascii=True, indent=2))
    return int(any(report["counts"][k] for k in report["counts"] if k != "ok"))

if __name__ == "__main__":
    raise SystemExit(main())
