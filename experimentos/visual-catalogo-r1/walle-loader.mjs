import {pathToFileURL,fileURLToPath} from 'node:url';
import path from 'node:path';
const base=process.env.ROBO_NUCLEO;
export async function resolve(specifier,context,nextResolve){
 if(specifier==='three')return {url:pathToFileURL(path.join(base,'vendor/three/three.module.min.js')).href,shortCircuit:true};
 if(specifier.startsWith('three/addons/'))return {url:pathToFileURL(path.join(base,'vendor/three/addons',specifier.slice(13))).href,shortCircuit:true};
 if(specifier.startsWith('/nucleo/'))return {url:pathToFileURL(path.join(base,specifier.slice(8))).href,shortCircuit:true};
 return nextResolve(specifier,context);
}
