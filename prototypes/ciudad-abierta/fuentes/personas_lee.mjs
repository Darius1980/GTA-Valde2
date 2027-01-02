import fs from 'fs';
globalThis.window=globalThis; globalThis.self=globalThis;
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}}),createElement:()=>({})};
const T=await import('three'); const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js');
console.warn=()=>{};
export const THREE=T, R=process.env.ROCKETBOX+'/Assets/' // clon de github.com/microsoft/Microsoft-Rocketbox;
export const fbx=p=>{const b=fs.readFileSync(R+p);return new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');};
