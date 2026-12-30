import * as THREE from 'three';
import {MeshoptDecoder} from 'meshoptimizer';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Part={kind:number;points:Float32Array;indices:Uint32Array};
type Fit={armX:number;long:boolean;legScale:number;foot:number;trousers:boolean};
const bodies:Part[][]=[];
export function decodeBody(id:number,data:ArrayBuffer){
  const view=new DataView(data),parts:Part[]=[];
  let pos=0;
  while(pos<data.byteLength){
    const next=()=>{const n=view.getUint32(pos,true);pos+=4;return n};
    const kind=next(),count=next(),size=next(),v=next(),f=next();
    if(count>500000||size>3000000||kind>4)throw Error('Invalid student mesh');
    const coords=new Int16Array(count*4),indices=new Uint32Array(size);
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(coords.buffer),count,8,new Uint8Array(data,pos,v));
    pos+=v;
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),size,4,new Uint8Array(data,pos,f));
    pos+=f;
    const points=new Float32Array(count*3);
    for(let i=0;i<points.length;i++)points[i]=coords[i+Math.floor(i/3)]/6000;
    parts.push({kind,points,indices});
  }
  bodies[id]=parts;
}
export async function loadBodies(){
  await MeshoptDecoder.ready;
  await Promise.all([0,1,2,3].map(async id=>{
    if(bodies[id])return;
    const res=await fetch('/assets/students/'+id+'.mesh');
    if(!res.ok)throw Error('Student unavailable');
    decodeBody(id,await res.arrayBuffer());
  }));
}

// Eye midpoint, spacing, smile height and head tilt in the studio plate.
const landmarks=[[308,213,31,239,.09],[615,215,29,242,.09],[869,150,31,176,-.21],[1211,107,34,133,-.115]];
const skin=[[190,133,101],[202,142,110],[179,118,89],[177,119,88]];
const {smoothstep,clamp,lerp}=THREE.MathUtils;
function bakeAtlas(index:number,photo:Uint8ClampedArray){
  const atlas=new Uint8ClampedArray(1024*1024*4);
  const [cx,cy,span,mouth,tilt]=landmarks[index];
  const base=skin[index];
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    const n=(y*1024+x)*4;
    const grain=Math.sin(12.7*x+4.62*y)*2+Math.sin(y*.71+x)*1.4;
    atlas[n+3]=255;
    if(x>=768){
      const strand=Math.sin(x*.64+Math.sin(y*.018)*2)+.36*Math.sin(x*1.4+y*.027);
      for(let k=0;k<3;k++)atlas[n+k]=[31,24,23][k]+7*strand+grain;
      continue;
    }
    const u=(x-384)/640,v=(384-y)/640;
    const dx=u*span/.316*(index===1&&u>0?.76:1),dy=-v*(mouth-cy)/(v<0?.323:.274);
    const a=cx+dx-tilt*dy,b=cy+dy+tilt*dx;
    const px=Math.floor(a),py=Math.floor(b),i=(py*1536+px)*4;
    const fade=(1-smoothstep(Math.abs(u),.235,.358))*(1-smoothstep(v,.156,.251))*smoothstep(v,-.468,-.326);
    for(let k=0;k<3;k++){
      const sample=(j:number)=>lerp(photo[j+k],photo[j+k+4],a-px);
      const color=lerp(sample(i),sample(i+6144),b-py);
      atlas[n+k]=lerp(base[k],color,fade)+grain;
    }
  }
  return atlas;
}
const atlases=new Map<number,Uint8ClampedArray<ArrayBuffer>>();
export function bakeStudent(index:number,photo:Uint8ClampedArray,fit:Fit){
  const parts=bodies[index],group=new THREE.Group();
  const atlas=atlases.get(index)??bakeAtlas(index,photo);
  atlases.set(index,atlas);
  const material=new THREE.MeshStandardMaterial({roughness:.75,side:THREE.DoubleSide});
  const eyeY=index<2?2.125:2.075;
  function make(part:Part,mirror=false){
    const pos=part.points.slice(),idx=part.indices.slice(),uv=new Float32Array(pos.length/3*2);
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2],j=i/3*2;
      let u=70+32*Math.sin(3*x),v=810+y*35;
      if(part.kind<=1){
        pos[i+1]-=index<2?.125:.078;

        u=384+640*x;
        if(z<.32)u=lerp(x<0?4:760,u,smoothstep(z,.15,.32));
        v=384-640*(y-eyeY);
        if(z<.15)v=747;
        u=clamp(u,2,762);v=clamp(v,2,764);
      }else if(part.kind===2){
        pos[i+1]-=index<2?.125:.078;
        u=892+Math.atan2(x,z)*39;v=clamp((y-.1)*356,1,1022);
      }else if(part.kind===3){
        const bend=smoothstep(-y,.35,1.78);
        pos[i]=(mirror?1:-1)*(fit.armX-x*.91-.072*bend+.036*Math.sin(bend*Math.PI));
        pos[i+1]=fit.long?Math.min(y*.925,-1.15):y*.925;
        pos[i+2]=z*.88+.054*bend;
        const cap=smoothstep(y,-.18,.42);
        pos[i+2]*=1-.75*cap;
        pos[i]*=1-.07*cap;
      }else{
        pos[i]=(mirror?1:-1)*(fit.foot-x*(fit.trousers?.58:.9));
        const inside=fit.trousers?1:smoothstep(-y,3.41,3.47);
        pos[i+2]*=1-.60*inside;
        if(!fit.trousers)pos[i]=(mirror?1:-1)*(fit.foot-x*(.9-.46*inside));
        pos[i+1]=-1.42+(y+1.42)*fit.legScale;
      }
      uv[j]=u/1024;uv[j+1]=1-v/1024;
    }
    if(mirror)for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    geo.setIndex(new THREE.BufferAttribute(idx,1));
    return geo;
  }
  function attach(geo:THREE.BufferGeometry,name:string){
    geo.computeVertexNormals();
    const m=new THREE.SkinnedMesh(geo,material);
    m.name=name;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
    group.add(m);
  }
  const head=parts.filter(p=>p.kind<=2).map(p=>make(p));
  attach(mergeGeometries(head),'Head');
  head.forEach(g=>g.dispose());
  const neck=new THREE.CylinderGeometry(.19,.268,.75,64,16).translate(0,1.3,.004);
  const tex=neck.getAttribute('uv');
  for(let i=0;i<tex.count;i++)tex.setXY(i,.05+.1*tex.getX(i),.09+.09*tex.getY(i));
  attach(neck,'Neck');
  for(const mirror of [false,true])attach(make(parts.find(p=>p.kind===3)!,mirror),mirror?'Left arm':'Right arm');
  for(const mirror of [false,true])attach(make(parts.find(p=>p.kind===4)!,mirror),mirror?'Left leg':'Right leg');
  rigStudent(group);
  return {group,atlas,material};
}
// Shared skeleton, with blended joint weights along each traced section.
function rigStudent(group:THREE.Group){
  const meshes=group.children.slice() as THREE.SkinnedMesh[];
  const bones:THREE.Bone[]=[];
  const points:THREE.Vector3[]=[];
  const joint=(name:string,part:number,v:number,parent=-1)=>{
    const geo=meshes[part].geometry;
    geo.computeBoundingBox();
    const box=geo.boundingBox!,point=box.getCenter(new THREE.Vector3());
    point.y=THREE.MathUtils.lerp(box.max.y,box.min.y,v);
    const bone=new THREE.Bone();
    bone.name=name;
    bone.position.copy(point);
    if(parent>=0)bone.position.sub(points[parent]);
    (bones[parent]??group).add(bone);
    points.push(point);bones.push(bone);
    return bones.length-1;
  };
  const root=joint('Hips',1,.95);
  const spine=joint('Spine',1,.42,root);
  const head=joint('HeadJoint',0,.96,spine);
  const links=[[head,head],[spine,root]];
  for(let i=2;i<6;i++){
    const arm=i<4,side=i%2?'Left':'Right';
    const start=joint(side+(arm?'Shoulder':'Hip'),i,.04,arm?spine:root);
    links.push([start,joint(side+(arm?'Elbow':'Knee'),i,.5,start)]);
  }
  group.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);
  meshes.forEach((mesh,i)=>{
    const geo=mesh.geometry,p=geo.getAttribute('position'),box=geo.boundingBox!;
    const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
    for(let j=0;j<p.count;j++){
      const v=(box.max.y-p.getY(j))/(box.max.y-box.min.y);
      const mix=THREE.MathUtils.smoothstep(v,.34,.66);
      ids[4*j]=links[i][0];ids[4*j+1]=links[i][1];
      weights[4*j]=1-mix;weights[4*j+1]=mix;
    }
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
    mesh.bind(skeleton,new THREE.Matrix4());
    mesh.frustumCulled=false;
  });
}

export function idleMotion(group:THREE.Group){
  const head=group.getObjectByName('HeadJoint')!;
  const right=group.getObjectByName('RightElbow')!,left=group.getObjectByName('LeftElbow')!;
  let last=-1;
  return (ms:number)=>{
    if(ms-last<40)return false;
    last=ms;
    const t=ms*.001;
    const noise=(x:number)=>Math.sin(x)+.38*Math.sin(2.37*x+.83)+.13*Math.cos(3.71*x);
    head.rotation.y=.036*noise(t*.66);
    head.rotation.x=.012*noise(t*1.3);
    left.rotation.x=.014*noise(t*.92);right.rotation.x=.014*noise(t*.83+.67);
    return true;
  };
}
