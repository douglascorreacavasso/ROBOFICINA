import {indexSTL} from './r75-native-access.mjs';
self.onmessage=e=>{
 try{const result=indexSTL(e.data.buffer,e.data.options);self.postMessage({result},[result.vertices.buffer,result.faces.buffer]);}
 catch(err){self.postMessage({error:String(err.message||err)})}
};
