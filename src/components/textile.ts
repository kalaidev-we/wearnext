import * as THREE from 'three';
import type {TShirtConfig, SeamLine} from '../data/customization';
import {tones} from './Tailoring';

export function seamHeight(line:SeamLine,x:number){
  return line[0]*(1-x)**2 + 2*line[1]*x*(1-x) + line[2]*x*x;
}

export function decorate(group:THREE.Group,c:TShirtConfig){
  if(!c.cuts?.length&&(!c.check||c.check==='plain'))return;
  const canvas=document.createElement('canvas');
  const w=canvas.width=1024,h=canvas.height=1536;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle=c.bodyColor;
  ctx.fillRect(0,0,w,h);
  function curve([a,b,d]:SeamLine,shift=0){
    ctx.beginPath();
    ctx.moveTo(0,a*h+shift);
    ctx.quadraticCurveTo(w/2,b*h+shift,w,d*h+shift);
  }
  c.cuts?.forEach((line,i)=>{
    curve(line);
    ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
    ctx.fillStyle=(c.panelColors??tones)[i];
    ctx.fill();
    ctx.setLineDash([]);
    curve(line);ctx.lineWidth=3;ctx.strokeStyle='#0005';ctx.stroke();
    ctx.setLineDash([5,4]);
    curve(line,5);ctx.lineWidth=1.5;ctx.strokeStyle='#ffffffa0';ctx.stroke();
  });
  if(c.check&&c.check!=='plain'){
    const size=w/(c.checkSize??16);
    ctx.fillStyle=c.checkColor??'#213858';
    for(let axis=0;axis<2;axis++){
      for(let i=0;i<h;i+=size){
        const stripe=(offset:number,thickness:number,opacity:number)=>{
          ctx.globalAlpha=opacity;
          if(axis)ctx.fillRect(0,i+offset*size,w,thickness*size);
          else ctx.fillRect(i+offset*size,0,thickness*size,h);
        };
        if(c.check==='gingham')stripe(0,.5,.53);
        if(c.check==='windowpane')stripe(0,.07,.88);
        if(c.check==='tartan'){stripe(0,.34,.6);stripe(.42,.05,.9);stripe(.77,.03,.8);}
      }
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(.5,1/2.74);
  map.anisotropy=4;
  const materials:THREE.MeshPhysicalMaterial[]=[];
  for(const obj of group.children){
    if(!(obj instanceof THREE.Mesh)||!obj.name.startsWith('body'))continue;
    const mat=obj.material.clone();
    mat.onBeforeCompile=obj.material.onBeforeCompile;
    mat.map=map;
    mat.color.set('#ffffff');
    obj.material=mat;
    materials.push(mat);
  }
  return ()=>{map.dispose();materials.forEach(m=>m.dispose());};
}
