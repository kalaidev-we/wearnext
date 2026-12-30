import fs from 'node:fs'
import {MeshoptEncoder as encoder} from 'meshoptimizer'
await encoder.ready
for(let id=0;id<4;id++){
 const data=fs.readFileSync('.work/'+id+'.raw')
 const output=[]
 let n=0
 for(let pos=0;pos<data.length;){
   const [kind,count,len]=new Uint32Array(data.buffer,data.byteOffset+pos,3)
   pos+=12
   const points=new Float32Array(data.buffer,data.byteOffset+pos,count*3)
   pos+=count*12
   const indices=new Uint32Array(data.buffer,data.byteOffset+pos,len)
   pos+=len*4
   const [remap,size]=encoder.reorderMesh(indices,true,false)
   const xyz=new Int16Array(size*4)
   for(let i=0;i<count;i++)for(let k=0;k<3;k++)xyz[remap[i]*4+k]=Math.round(points[i*3+k]*6000)
   const v=encoder.encodeVertexBuffer(new Uint8Array(xyz.buffer),size,8)
   const f=encoder.encodeIndexBuffer(indices,len,4)
   output.push(Buffer.from(new Uint32Array([kind,size,len,v.length,f.length]).buffer),v,f)
   n+=len/3
 }
 const file=Buffer.concat(output)
 console.log(id,n,file.length)
 fs.writeFileSync('public/assets/students/'+id+'.mesh',file)
}
