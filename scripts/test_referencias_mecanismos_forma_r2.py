"""Valida somente o suplemento consultivo, sem executar hardware ou consultar dados privados."""
import json,pathlib,unittest
P=pathlib.Path(__file__).resolve().parents[1]/"biblioteca"/"material_base"/"referencias_mecanismos_forma_r2.json"
def read():return json.loads(P.read_text(encoding="utf-8-sig"))
def validate(x):
 if x.get("schema")!="roboficina.material_base.references/2":raise ValueError("schema")
 if set(x.get("no_authority",{}))!={"physical","medical","training","identity","publish_originals"} or any(v is not False for v in x["no_authority"].values()):raise ValueError("authority")
 s=x["source_links"]; e=x["entries"];ids={a["id"] for a in s}
 if len(ids)!=len(s) or len({a["url"] for a in s})!=len(s):raise ValueError("source duplicate")
 if any(not a["url"].startswith("https://") or not a["rights"] or not a["evidence"] for a in s):raise ValueError("source evidence")
 if len({a["id"] for a in e})!=len(e) or {a["kind"] for a in e}!={"regra","formula","receita","metacognicao"}:raise ValueError("entries")
 for a in e:
  if not a["hold"] or not a["summary"] or not set(a["sources"]).issubset(ids) or (not a["sources"] and a["status"]!="proposed_validation_workflow"):raise ValueError("evidence")
  if a["kind"]=="formula" and not a.get("formula",{}).get("units"):raise ValueError("units")
 text=json.dumps(x)
 if any(v in text for v in ("libfile_","file_0000","C:\\\\Users","originais/",".jpg")):raise ValueError("private reference")
 return len(e),len(s)
class TestR2(unittest.TestCase):
 def test_counts(self):self.assertEqual(validate(read()),(8,4))
 def test_authority(self):
  x=read();x["no_authority"]["physical"]=True
  with self.assertRaises(ValueError):validate(x)
 def test_source(self):
  x=read();x["entries"][0]["sources"]=["unlisted"]
  with self.assertRaises(ValueError):validate(x)
 def test_duplicate(self):
  x=read();x["entries"].append(x["entries"][0])
  with self.assertRaises(ValueError):validate(x)
 def test_formula(self):
  x=read();del next(a for a in x["entries"] if a["kind"]=="formula")["formula"]["units"]
  with self.assertRaises(ValueError):validate(x)
 def test_private(self):
  x=read();x["entries"][0]["summary"]="libfile_unsafe"
  with self.assertRaises(ValueError):validate(x)
if __name__=="__main__":unittest.main()
