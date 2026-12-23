'use strict';
const fs=require('node:fs'),path=require('node:path'),api=require(path.resolve(process.argv[2])),items=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const toRGBA=(b,w,h)=>{const x=Buffer.from(b,'base64');if(x.length!==w*h)throw Error('mask length');const a=new Uint8ClampedArray(w*h*4);for(let i=0;i<x.length;i++){a[i*4]=a[i*4+1]=a[i*4+2]=x[i]?255:0;a[i*4+3]=255;}return a;};
const results=items.map(({w,h,masks})=>{const [r,a,b]=masks.map(x=>toRGBA(x,w,h));const fmt=x=>({mae:x.mae,similarity:x.similarity,changedFraction:x.changedFraction,edgeMAE:x.edgeMAE});return {baseline:fmt(api.compare(r,a,w,h)),candidate:fmt(api.compare(r,b,w,h))};});console.log(JSON.stringify(results));
