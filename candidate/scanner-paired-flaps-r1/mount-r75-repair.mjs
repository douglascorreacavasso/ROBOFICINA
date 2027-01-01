import {bindR75RepairAdapters} from './r75-repair-adapters.mjs';
import {mountRepairPreview} from './native-repair-preview.mjs';
import {showNativeRepairPreviewIn} from './native-repair-viewer.mjs';
// Existing R75 installNativeAssistedScanner controller supplies panel, previewHost and state.
// On any source/scale/confirmation change controller calls drop(), which must invoke dispose.
export function mountR75Repair({panel,previewHost,state,PJ,CAD,T}){
 if(!panel||!previewHost||typeof state!=='function'||!PJ||!CAD||!T)throw Error('HOLD: contexto Scanner R75 indisponível');
 const drop=()=>{const old=previewHost.querySelector('[data-native-repair-viewer]');old?.disposeNativePreview?.();old?.remove()};
 const adapter=bindR75RepairAdapters({PJ,getSelection:state,iniciarCAD:CAD.iniciarCAD,showNativePreview:packet=>showNativeRepairPreviewIn(previewHost,T,packet)});
 const repairPanel=mountRepairPreview(panel,{...adapter,getMeasurementBasis:()=>state().measurementBasis});
 return {repairPanel,drop};
}
