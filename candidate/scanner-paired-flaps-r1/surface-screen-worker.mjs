import {screenDerivative} from './surface-screen.mjs';
self.onmessage=async({data})=>{try{const {result,limits}=data;self.postMessage(await screenDerivative(result,limits))}catch(e){self.postMessage({status:'HOLD_INVALID',reason:String(e.message||e),cutAllowed:false,manufactureAllowed:false,physicalValidated:false})}};
