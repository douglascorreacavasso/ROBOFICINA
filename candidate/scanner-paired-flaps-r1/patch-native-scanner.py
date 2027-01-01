"""Explicit incremental integration of own R75 native scanner candidate only."""
import hashlib
EXPECTED='208f70457992a00909de07a497636b5069a5660f0efc1f2acb20ddd0fda5c24b'
def patch(data):
    if hashlib.sha256(data).hexdigest()!=EXPECTED: raise ValueError('HOLD: R75 native controller preimage changed')
    s=data.decode('utf-8')
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError('HOLD: native anchor ambiguous')
        s=s.replace(a,b,1)
    one("import {showNativePreviewIn} from './native-preview.mjs';","import {showNativePreviewIn} from './native-preview.mjs';\nimport {mountR75Repair} from './mount-r75-repair.mjs';")
    one(" const doc=host.ownerDocument,make=", " const {selecionarFoco}=await import('../foco-estudo.mjs');\n const {LOCAL_FOCUS_PLANS}=await import('../foco-estudo-local.mjs');\n const foco=selecionarFoco(project,LOCAL_FOCUS_PLANS);\n ensure(!isCat||foco,'Robocat sentado exige plano de foco local verificado');\n const doc=host.ownerDocument,make=")
    one("for(const [i,m] of imp.malhas.entries()){const opt=", "for(const [i,m] of imp.malhas.entries()){if(foco&&m!==foco.mesh)continue;const opt=")
    one(" let generation=0;"," let generation=0, repairMount=null;")
    one(" const drop=()=>{generation++;"," const drop=()=>{generation++;repairMount?.drop();")
    one(" host.append(panel);return panel;"," repairMount=mountR75Repair({panel,previewHost:resultHost,state,PJ,CAD,T});\n host.append(panel);return panel;")
    return s.encode('utf-8')
