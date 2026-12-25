#!/usr/bin/env node
// Deterministic, dependency-free low-poly valley GLB generator.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "../pico-app/app/src/main/assets/afterlight_valley.glb");
const meshes = [
  {name:"node_valley_terrain", color:[0.34,0.43,0.34,1], size:[3.2,0.12,2.5], pos:[0,-0.08,-2.5]},
  {name:"node_water", color:[0.12,0.43,0.58,1], size:[1.45,0.025,0.42], pos:[0,0.015,-2.52]},
  {name:"node_site_shelter", color:[0.62,0.43,0.27,1], size:[0.34,0.38,0.34], pos:[-0.82,0.18,-2.25]},
  {name:"node_site_water", color:[0.48,0.62,0.67,1], size:[0.25,0.48,0.25], pos:[0.72,0.24,-2.45]},
  {name:"node_site_farm", color:[0.34,0.58,0.28,1], size:[0.55,0.045,0.42], pos:[0.82,0.06,-2.9]},
];
const chunks=[], views=[], accessors=[], materials=[], nodes=[], meshDocs=[];
let offset=0;
function align4(){while(offset%4){chunks.push(0);offset++;}}
function append(bytes){align4();const start=offset;chunks.push(...bytes);offset+=bytes.length;return {byteOffset:start,byteLength:bytes.length};}
function addAccessor(bytes, componentType, type, count, min, max, target=34962){
 const v=append(bytes); const vi=views.push({buffer:0,byteOffset:v.byteOffset,byteLength:v.byteLength,target})-1;
 return accessors.push({bufferView:vi,componentType,count,type,...(min?{min,max}:{})})-1;
}
for(const [i,m] of meshes.entries()){
 const [sx,sy,sz]=m.size;
 const verts=new Float32Array([
 -sx/2,-sy/2,-sz/2, sx/2,-sy/2,-sz/2, sx/2,sy/2,-sz/2, -sx/2,sy/2,-sz/2,
 -sx/2,-sy/2,sz/2, sx/2,-sy/2,sz/2, sx/2,sy/2,sz/2, -sx/2,sy/2,sz/2
 ]);
 const indices=new Uint16Array([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);
 const normals=new Float32Array(verts.length); for(let j=1;j<normals.length;j+=3) normals[j]=1;
 const pos=addAccessor(new Uint8Array(verts.buffer),5126,"VEC3",8,[-sx/2,-sy/2,-sz/2],[sx/2,sy/2,sz/2]);
 const nor=addAccessor(new Uint8Array(normals.buffer),5126,"VEC3",8);
 const ind=addAccessor(new Uint8Array(indices.buffer),5123,"SCALAR",indices.length,undefined,undefined,34963);
 materials.push({name:m.name+"_material",pbrMetallicRoughness:{baseColorFactor:m.color,metallicFactor:0,roughnessFactor:0.92}});
 meshDocs.push({name:m.name,primitives:[{attributes:{POSITION:pos,NORMAL:nor},indices:ind,material:i,mode:4}]});
 nodes.push({name:m.name,mesh:i,translation:m.pos});
}
const binary=Buffer.from(chunks);
const doc={asset:{version:"2.0",generator:"Afterlight deterministic valley generator"},scene:0,scenes:[{nodes:[0,1,2,3,4]}],nodes,meshes:meshDocs,materials,accessors,bufferViews:views,buffers:[{byteLength:binary.length}]};
let json=Buffer.from(JSON.stringify(doc)); while(json.length%4) json=Buffer.concat([json,Buffer.from(" ")]);
const binPad=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]);
const total=12+8+json.length+8+binPad.length;
const header=Buffer.alloc(12); header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(total,8);
const jh=Buffer.alloc(8);jh.writeUInt32LE(json.length,0);jh.writeUInt32LE(0x4e4f534a,4);
const bh=Buffer.alloc(8);bh.writeUInt32LE(binPad.length,0);bh.writeUInt32LE(0x004e4942,4);
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.concat([header,jh,json,bh,binPad]));
const written=fs.readFileSync(out);
if(written.readUInt32LE(0)!==0x46546c67||written.readUInt32LE(4)!==2||written.readUInt32LE(8)!==written.length)throw new Error("GLB header validation failed");
const parsed=JSON.parse(written.subarray(20,20+json.length).toString("utf8").trim());
const required=["node_valley_terrain","node_water","node_site_shelter","node_site_water","node_site_farm"];
for(const name of required)if(!parsed.nodes.some(n=>n.name===name))throw new Error("Missing node "+name);
console.log(JSON.stringify({output:out,bytes:written.length,nodes:parsed.nodes.map(n=>n.name),materials:parsed.materials.length}));
