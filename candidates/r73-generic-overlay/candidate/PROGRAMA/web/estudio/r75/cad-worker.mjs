import {iniciarCAD} from '../carcaca.js';
import {previewSplit} from './cad-segment.mjs';
self.onmessage=async e=>{
 try{
  const K=await iniciarCAD(),{active,plane}=e.data,result=previewSplit(K,active.source,plane,{expectedBaseHash:active.expectedBaseHash});
  self.postMessage({result},result.pieces.flatMap(p=>[p.vertices.buffer,p.faces.buffer]));
 }catch(err){self.postMessage({error:String(err.message||err)})}
};
