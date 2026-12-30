import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {bakeStudent} from './bakeStudent';
import {download} from './studio';
import {renderPhoto} from './PhotoPreview';
import type {Prints} from './ArtworkEditor';
import type {TShirtConfig} from '../data/customization';

export function PhotoMesh({image,rows,prints,index}:{image:HTMLImageElement;rows:TShirtConfig[];prints:Prints;index:number}){
  const mount=useRef<HTMLDivElement>(null);
  const scene=useRef<THREE.Scene|null>(null);
  const current=useRef<THREE.Group|null>(null);
  const [status,setStatus]=useState('');
  useEffect(()=>{
    const target=mount.current!;
    const world=new THREE.Scene();
    scene.current=world;
    const camera=new THREE.PerspectiveCamera(31,1,.01,40);
    camera.position.set(0,0,5.8);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
    target.appendChild(renderer.domElement);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.minDistance=1;controls.maxDistance=10;
    world.add(new THREE.HemisphereLight(0xffffff,0xe5e0dd,2.55));
    const key=new THREE.DirectionalLight(0xfff9ef,1.1);
    key.position.set(-3,4,5);world.add(key);
    const draw=()=>renderer.render(world,camera);
    controls.addEventListener('change',draw);
    const resize=new ResizeObserver(()=>{
      const w=Math.max(target.clientWidth,1),h=Math.max(target.clientHeight,1);
      camera.aspect=w/h;camera.updateProjectionMatrix();
      renderer.setSize(w,h);draw();
    });
    resize.observe(target);
    world.addEventListener('childadded',draw);
    return ()=>{resize.disconnect();controls.dispose();renderer.dispose();renderer.domElement.remove();scene.current=null};
  },[]);
  useEffect(()=>{
    const world=scene.current!;
    const frame=requestAnimationFrame(()=>{
      const plate=document.createElement('canvas');
      renderPhoto(plate,image,rows,prints);
      const {group,atlas,material}=bakeStudent(index,plate.getContext('2d')!.getImageData(0,0,1536,1024).data);
      const sheet=document.createElement('canvas');
      sheet.width=sheet.height=1024;
      sheet.getContext('2d')!.putImageData(new ImageData(atlas,1024,1024),0,0);
      const map=new THREE.CanvasTexture(sheet);
      map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
      material.map=map;
      current.current=group;
      world.add(group);
    });
    return ()=>{
      cancelAnimationFrame(frame);
      const group=current.current;
      if(group){
        world.remove(group);
        group.children.forEach(m=>{if(m instanceof THREE.Mesh)m.geometry.dispose()});
        const mat=(group.children[0] as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>).material;
        mat.map?.dispose();mat.dispose();current.current=null;
      }
    };
  },[image,rows,prints,index]);
  async function save(){
    const model=current.current;
    if(!model)return;
    setStatus('Baking…');
    try{
      const result=await new GLTFExporter().parseAsync(model,{binary:true});
      if(!(result instanceof ArrayBuffer))throw Error();
      download(new Blob([result],{type:'model/gltf-binary'}),model.name.replace(' ','-')+'.glb');
      setStatus('');
    }catch{setStatus('Export failed. Retry')}
  }
  return <>
    <div className="min-h-0 w-full flex-1" ref={mount}/>
    <p>Drag to rotate · Fixed outfit · Side and back textures estimated</p>
    <button className="rounded-full bg-white px-4 py-2 font-semibold text-slate-900" onClick={save} disabled={status==='Baking…'}>{status||'Download GLB'}</button>
  </>;
}
