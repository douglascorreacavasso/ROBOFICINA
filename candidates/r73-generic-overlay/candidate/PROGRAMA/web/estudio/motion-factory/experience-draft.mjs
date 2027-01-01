// Native graph experience intake proposal only. Never mutates graph or claims training.
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/i.test(x);
export function prepareExperienceDraft({projectId,revisionHash,calculation,sourceRefs,goal,receiptHash},{verifyNativeReceipt}={}){
 if(typeof projectId!=='string'||!projectId||!hex(revisionHash)||!hex(receiptHash)||typeof verifyNativeReceipt!=='function'||verifyNativeReceipt(projectId,revisionHash,receiptHash)!==true)throw Error('Recibo/revisão do projeto não verificados');
 if(!calculation||calculation.nativeInternalPass!==true||calculation.physicalValidated!==false||calculation.gifAllowed!==false)throw Error('Não admitir resultado hipotético ou prova falsa');
 if(!goal||typeof goal.mode!=='string'||!Array.isArray(sourceRefs)||sourceRefs.some(x=>!hex(x.hash)))throw Error('Origem documental não conferida');
 return {schema:'roboficina.motion-experience-draft/1',projectId,revisionHash,receiptHash,
   movementGoal:goal.mode,mechanism:calculation.kind,sourceRefs:sourceRefs.map(x=>({hash:x.hash,page:Number.isInteger(x.page)?x.page:null})),
   conclusion:'resultado interno de cálculo, não validação física',
   state:'awaiting_native_review',trainingClaim:false,physicalValidated:false,publishAllowed:false,graphWriteAllowed:false};
}
