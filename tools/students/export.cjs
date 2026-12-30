const fs=require('fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,ImageData}=require('@napi-rs/canvas')
global.ImageData=ImageData
global.HTMLCanvasElement=createCanvas(1,1).constructor
global.document={createElement:()=>{const c=createCanvas(1,1);Object.defineProperty(c,'data',{value:undefined});return c}}
global.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend()})}}
require('esbuild').buildSync({stdin:{contents:"export * from './src/components/bakeStudent';export * from './src/components/schoolModels';export * from './src/components/garment';export * from './src/components/fabric';export * from './src/data/customization';export {Group,Box3,Vector3} from 'three';export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';export {MeshoptDecoder} from 'meshoptimizer';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',outfile:'.work/test.cjs'})
const {decodeBody,MeshoptDecoder,idleMotion,schoolModels,tailor,knitMaps,DEFAULT_CONFIG,Group,Box3,Vector3,GLTFExporter}=require(process.cwd()+'/.work/test.cjs')
loadImage('public/assets/school-fit.png').then(async img=>{
await MeshoptDecoder.ready
const c=createCanvas(1536,1024),t=c.getContext('2d');t.drawImage(img,0,0)
const photo=t.getImageData(0,0,1536,1024).data
for(let i=0;i<4;i++){
decodeBody(i,fs.readFileSync('public/assets/students/'+i+'.mesh').buffer)
const navy='#172748',blue='#adcaee',teal='#026577',lavender='#d6bef4'
const bodyColor=[teal,lavender,blue,blue][i]
const config={...DEFAULT_CONFIG,bodyColor,collarColor:i===1?navy:bodyColor,cuffsColor:i===1?navy:bodyColor,sleevesColor:bodyColor,category:1,student:i===1||i===2?'girl':'boy',ageGroup:i<2?'lower':'higher',bottom:['shorts','skirt','trousers','trousers'][i],uniform:['standard','standard','chudidhar','standard'][i],collarStyle:['polo','sports','mandarin','shirt-point'][i],sleeveStyle:i===2?'full':'half'}
const g=new Group();tailor(g,config,knitMaps(config.fabricId))
const group=schoolModels(g,config.bottom,i===0?teal:navy,config,photo)
group.updateMatrixWorld(true)
let triangles=0
group.traverse(m=>{
 if(!m.isMesh)return
 const g=m.geometry;triangles+=g.index.count/3
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
 if(m.isSkinnedMesh)for(let i=0;i<g.attributes.position.count;i++)assert(Math.abs(g.attributes.skinWeight.getX(i)+g.attributes.skinWeight.getY(i)-1)<1e-6)
})
const size=new Box3().setFromObject(group,true).getSize(new Vector3())
const b=Buffer.from(await new GLTFExporter().parseAsync(group,{binary:true}))
const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
assert(j.skins.length>0 && j.skins.every(s=>s.joints.length===11))
console.log(i,triangles,size.y,b.length)
fs.writeFileSync('exports/student-meshes/'+['Junior-boy','Junior-girl','Senior-girl','Senior-boy'][i]+'.glb',b)
idleMotion(group)(1500);assert(group.getObjectByName('HeadJoint').rotation.y!==0)
}
})
