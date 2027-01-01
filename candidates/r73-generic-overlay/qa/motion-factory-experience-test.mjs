import assert from 'node:assert/strict';import {prepareExperienceDraft} from '../candidate/PROGRAMA/web/estudio/motion-factory/experience-draft.mjs';
const h='a'.repeat(64),q={projectId:'fixture',revisionHash:h,receiptHash:h,goal:{mode:'limited'},calculation:{kind:'engrenar',nativeInternalPass:true,physicalValidated:false,gifAllowed:false},sourceRefs:[{hash:h,page:2}]};
assert.equal(prepareExperienceDraft(q,{verifyNativeReceipt:()=>true}).state,'awaiting_native_review');assert.equal(prepareExperienceDraft(q,{verifyNativeReceipt:()=>true}).graphWriteAllowed,false);console.log('PASS genuine receipt only creates held experience draft');
assert.throws(()=>prepareExperienceDraft({...q,calculation:{...q.calculation,nativeInternalPass:false}},{verifyNativeReceipt:()=>true}));console.log('PASS unproven alternative not admitted');
assert.throws(()=>prepareExperienceDraft(q,{verifyNativeReceipt:()=>false}));console.log('PASS unverified receipt blocked');
assert.throws(()=>prepareExperienceDraft({...q,calculation:{...q.calculation,physicalValidated:true}},{verifyNativeReceipt:()=>true}));console.log('PASS false physical claim blocked');
