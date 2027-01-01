"""Verificador somente leitura para suplemento consultivo MATERIAL_BASE."""
import json
import pathlib
import sys
import unittest

CATALOG = pathlib.Path(__file__).resolve().parents[1] / "biblioteca" / "material_base" / "referencias_tendoes_quadrupedes_r1.json"
KINDS = {"regra", "formula", "receita", "metacognicao"}
STATES = {"source_verified_not_reproduced", "source_reported_experiment", "existing_concept_extended", "proposed_validation_workflow"}
def validate(doc):
    if doc.get("schema") != "roboficina.material_base.references/1":
        raise ValueError("schema")
    if doc.get("non_authority") != {"hardware":False,"manufacturing":False,"medical":False,"training":False,"public_source_assets_copied":False}:
        raise ValueError("authority")
    sources = doc["sources"]
    ids = [s["id"] for s in sources]
    if len(ids) != len(set(ids)) or len({s["url"] for s in sources}) != len(sources):
        raise ValueError("duplicate source")
    if any(not s["url"].startswith("https://") or not s["rights"] or not s["evidence"] for s in sources):
        raise ValueError("source")
    entries = doc["entries"]
    if len({e["id"] for e in entries}) != len(entries):
        raise ValueError("duplicate entry")
    if {e["kind"] for e in entries} != KINDS:
        raise ValueError("four categories")
    for e in entries:
        if e["status"] not in STATES or not e["hold"] or not e["summary"] or not e["sources"] or not set(e["sources"]).issubset(ids):
            raise ValueError("entry evidence")
        if e["kind"] == "formula" and not e.get("formula", {}).get("units"):
            raise ValueError("units")
    return {"entries":len(entries),"sources":len(sources)}
class TestCatalog(unittest.TestCase):
    def load(self):
        return json.loads(CATALOG.read_text(encoding="utf-8-sig"))
    def test_valid(self):
        self.assertEqual(validate(self.load()),{"entries":13,"sources":20})
    def test_reject_authority(self):
        d=self.load(); d["non_authority"]["hardware"]=True
        with self.assertRaises(ValueError): validate(d)
    def test_reject_duplicate(self):
        d=self.load(); d["entries"].append(d["entries"][0])
        with self.assertRaises(ValueError): validate(d)
    def test_reject_missing_source(self):
        d=self.load(); d["entries"][0]["sources"]=["unknown"]
        with self.assertRaises(ValueError): validate(d)
    def test_reject_missing_units(self):
        d=self.load(); del next(e for e in d["entries"] if e["kind"]=="formula")["formula"]["units"]
        with self.assertRaises(ValueError): validate(d)
    def test_reject_missing_hold(self):
        d=self.load(); d["entries"][0]["hold"]=[]
        with self.assertRaises(ValueError): validate(d)
if __name__ == "__main__":
    unittest.main()
