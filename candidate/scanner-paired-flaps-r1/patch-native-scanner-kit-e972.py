"""Exact incremental adapter for the R73/R75d/R76 KIT e972 controller only.
Never modifies original PR28 guard or writes files. No private source in this patch.
"""
import hashlib
EXPECTED='e972c5e5991d5ad46b9ed2d2f844cf1fa60318c3fda640a0b47dd37222c5f184'
REPLACEMENTS=(
("import {showNativePreviewIn} from './native-preview.mjs';","import {showNativePreviewIn} from './native-preview.mjs';\nimport {mountR75Repair} from './mount-r75-repair.mjs';"),
(" const doc=host.ownerDocument,make=", """ const {selecionarFoco}=await import('../foco-estudo.mjs');
 const {LOCAL_FOCUS_PLANS}=await import('../foco-estudo-local.mjs');
 const foco=selecionarFoco(project,LOCAL_FOCUS_PLANS);
 ensure(!isCat||foco,'Robocat sentado exige plano de foco local verificado');
 const focoIndex=foco?imp.malhas.indexOf(foco.mesh):-1;
 ensure(!foco||focoIndex>=0,'Foco principal não encontrado');
 const originalRead=readPJ.lerProjeto;
 readPJ.lerProjeto=async id=>{const p=await originalRead(id);if(foco){const f=selecionarFoco(p,LOCAL_FOCUS_PLANS);ensure(f&&p.importado.malhas.indexOf(f.mesh)===focoIndex&&f.mesh.shaOrigem===foco.mesh.shaOrigem,'Foco principal mudou durante leitura')}return p};
 const doc=host.ownerDocument,make="""),
("for(const [i,m] of imp.malhas.entries()){const opt=", "for(const [i,m] of imp.malhas.entries()){if(foco&&i!==focoIndex)continue;const opt="),
(" let generation=0;\n const state=()=>({role:'base',projectId,packageHash:imp.proveniencia.shaPacote,meshIndex:Number(choices.value),unitConfirmed:confirmation.checked,mmPerRaw:Number(scale.value),measurementBasis:basis.value,generation});", """ let generation=0, repairMount=null;
 const state=()=>{const meshIndex=Number(choices.value);ensure(!foco||meshIndex===focoIndex,'Seleção fora da malha principal');return {role:'base',projectId,packageHash:imp.proveniencia.shaPacote,meshIndex,unitConfirmed:confirmation.checked,mmPerRaw:Number(scale.value),measurementBasis:basis.value,generation}};"""),
(" const drop=()=>{generation++;"," const drop=()=>{generation++;repairMount?.drop();"),
(" ensure(host.isConnected,'A bancada foi fechada durante a leitura');host.append(panel);return panel;", """ ensure(host.isConnected,'A bancada foi fechada durante a leitura');
 repairMount=mountR75Repair({panel,previewHost:resultHost,state,PJ:readPJ,CAD,T});
 ensure(host.isConnected,'A bancada foi fechada durante a montagem');host.append(panel);return panel;"""),
)
def patch(data):
    if hashlib.sha256(data).hexdigest()!=EXPECTED:raise ValueError('HOLD: KIT e972 native controller preimage changed')
    s=data.decode('utf-8')
    for old,new in REPLACEMENTS:
        if s.count(old)!=1:raise ValueError('HOLD: KIT e972 semantic anchor ambiguous')
        s=s.replace(old,new,1)
    return s.encode('utf-8')
