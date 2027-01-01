// Dedicated preview-only worker. Caller must bind readActiveBase result to current generation.
import {previewPairedFlaps} from './paired-flaps-preview.mjs';
self.onmessage=async ({data})=>{try{const result=await previewPairedFlaps(data.source,data.request);self.postMessage({result},[result.vertices.buffer,result.faces.buffer,result.removedFaces.buffer])}catch(error){self.postMessage({error:String(error.message||error)})}};
