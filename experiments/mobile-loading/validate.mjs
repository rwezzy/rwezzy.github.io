import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {forward,LIMITS,pose,multiply} from '../../js/den/lite6.js';
import {sampleJointPath} from '../../js/studio-motion.js';
const read=name=>readFileSync(new URL(name,import.meta.url));
const baked=JSON.parse(read('motion.json'));
const expected=pose([.27,0,.29],[1,0,0],[0,1,0]);
const sceneSource=read('../../js/preview-fast-scene.js').toString();
const plaque=runInNewContext('('+sceneSource.match(/const PLAQUE = (\{[^;]+\});/)[1]+')');
// Larger plaques need clear space and matching offline pickup paths.
assert.equal(plaque.thickness,.009);
const facing=Math.atan2(.57,1.04),fs=Math.sin(facing),fc=Math.cos(facing);
const centers=Array.from({length:4},(_,i)=>{const a=facing+(plaque.angleStart+i*plaque.angleStep)*Math.PI/180;return [plaque.radius*Math.cos(a)-fs*plaque.offset,plaque.radius*Math.sin(a)+fc*plaque.offset];});
const attachment=new Float64Array([1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,plaque.thickness/2,1]);
for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
 const dx=centers[j][0]-centers[i][0],dy=centers[j][1]-centers[i][1];
 assert.ok(Math.abs(-fs*dx+fc*dy)>plaque.width+.002 || Math.abs(-fc*dx-fs*dy)>plaque.height+.002,'Plaque faces need at least 2mm clearance');
}
assert.ok(!sceneSource.includes('createDeskLabels'),'No floating label overlay');
for(const [index,p] of baked.paths.entries()){
 assert.deepEqual(p.approach.start,baked.rest);
 assert.deepEqual(p.raise.start,p.approach.end);
 const contact=forward(p.approach.end).tcp,center=centers[index];
 assert.ok(Math.hypot(contact[12]-center[0],contact[13]-center[1],contact[14]-(.006+plaque.thickness))<.002,'The cup must meet the relocated plaque');
 const actual=contact.slice(0,12),target=[-fs,fc,0,0,fc,fs,0,0,0,0,-1,0];
 actual.forEach((value,i)=>assert.ok(Math.abs(value-target[i])<.02,'The cup must be aligned with the plaque'));
 const end=forward(p.raise.end).tcp;
 assert.ok(Math.hypot(...[12,13,14].map(i=>end[i]-expected[i]))<.002);
 for(const path of [p.approach,p.raise])for(let i=0;i<=1000;i++){
  const q=sampleJointPath(path,i/1000);
  q.forEach((n,j)=>assert.ok(Number.isFinite(n)&&n>=LIMITS[j][0]-1e-8&&n<=LIMITS[j][1]+1e-8));
  if(path===p.raise){
   const held=multiply(forward(q).tcp,attachment);
   for(const x of [-plaque.width/2,plaque.width/2])for(const y of [-plaque.height/2,plaque.height/2])for(const z of [-plaque.thickness/2,plaque.thickness/2]){
    assert.ok(held[2]*x+held[6]*y+held[10]*z+held[14]>.001,'The larger plaque must remain above the desk throughout its lift');
   }
  }
 }
}
const arm=read('arm.glb');
assert.equal(arm.readUInt32LE(0),0x46546c67);
assert.equal(arm.readUInt32LE(8),arm.length);
const jsonLength=arm.readUInt32LE(12),gltf=JSON.parse(arm.subarray(20,20+jsonLength).toString());
const binary=arm.subarray(28+jsonLength);
assert.equal(gltf.nodes.length,8);
const data=index=>{
 const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView];
 return {a,bytes:binary.subarray(v.byteOffset,v.byteOffset+v.byteLength)};
};
for(const node of gltf.nodes){
 const p=gltf.meshes[node.mesh].primitives[0];
 const pos=data(p.attributes.POSITION),normal=data(p.attributes.NORMAL),indices=data(p.indices);
 const stl=read('../../models/lite6/'+node.name+'.stl');
 assert.equal(indices.a.count,stl.readUInt32LE(80)*3);
 for(let i=0;i<indices.a.count;i++){
  const ix=indices.a.componentType===5123?indices.bytes.readUInt16LE(i*2):indices.bytes.readUInt32LE(i*4);
  const offset=84+Math.floor(i/3)*50+12+(i%3)*12;
  assert.deepEqual(pos.bytes.subarray(ix*12,ix*12+12),stl.subarray(offset,offset+12));
 }
 for(let i=0;i<normal.a.count;i++){
  const n=[0,4,8].map(j=>normal.bytes.readFloatLE(i*12+j));
  assert.ok(n.every(Number.isFinite));
  const length=Math.hypot(...n);
  assert.ok(length===0||Math.abs(length-1)<1e-6);
 }
}
const hashes=JSON.parse(read('source-hashes.json'));
for(const [file,hash] of Object.entries(hashes)){
 const current=readFileSync(new URL('../../'+file,import.meta.url));
 assert.equal(createHash('sha256').update(current).digest('hex'),hash,`${file} changed`);
}
console.log('Verified all triangle positions, finite normalized normals, motion continuity and joint limits; original site files unchanged.');
