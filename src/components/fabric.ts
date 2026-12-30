import * as THREE from 'three';

const {sin, cos, PI, exp, abs} = Math;
const tileSize = 256;
const cache = new Map<string, ReturnType<typeof weave>>();

function weave(id: string) {
  const pique = id==='pique-220', mesh = id==='dryfit-160';
  const heavy = id==='pc-240', interlock = id==='interlock-200';
  const n = tileSize;
  const heights = new Float32Array(n*n);
  const color = new Uint8Array(n*n*4);
  const normals = new Uint8Array(color.length);
  const preview = new Uint8ClampedArray(color.length);
  const clamp = (v:number)=>Math.min(255, Math.max(0,Math.round(v)));
  let seed = 937;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const k=j*n+i;
    const x = i*16*PI/n, y=j*16*PI/n;
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    const fuzz = seed/4294967296-.5;
    // Material Maker weave.mmg, evaluated over a seamless 16 by 16 thread tile.
    const warp=i/16, weft=j/16;
    const over=(a:number,b:number)=>Math.abs(b%1-.5)<.45?.5+.5*sin(PI*(a+Math.floor(b))):0;
    const weaveHeight=Math.max(over(warp,weft),over(weft+1,warp))-.5;
    const yarn = cos(2*x + 1.7*abs(sin(y))) * .55 + cos(2*y)*.18;
    const pore = exp(-4*(1-cos(x)*cos(y)));
    // Staggered pockets, ventilation holes, crossed twill, paired ribs and jersey loops.
    const h = pique ? .35*yarn-.93*pore+.22*cos(x)*cos(y)
      : mesh ? .12*cos(4*x+2*y)+.12*cos(4*x-2*y)-1.25*pore
      : heavy ? .44*cos(2*x-2*y)+.25*cos(4*x)*cos(2*y)+.14*sin(4*y)
      : interlock ? .36*cos(2*x)+.24*cos(4*x+sin(2*y))+.12*cos(2*y)
      : yarn + .15*cos(4*x-2*y);
    heights[k]=h+weaveHeight*(heavy?.44:.16)+fuzz*(mesh || interlock ? .08 : .23);
    const c=clamp(239+heights[k]*20-(mesh?80:pique?38:0)*pore);
    color.set([c,c,c,255],4*k);
  }
  const at=(i:number,j:number)=>heights[((j+n)%n)*n+(i+n)%n];
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const k=j*n+i;
    const dx=at(i-1,j)-at(i+1,j),dy=at(i,j-1)-at(i,j+1);
    const inv=127/Math.hypot(dx,dy,1);
    normals.set([clamp(128+dx*inv),clamp(128+dy*inv),clamp(128+inv),255],4*k);
    const c=176+(color[4*k]-239)*.9+52*(dx+dy);
    preview.set([c-5,c,c+5,255],4*k);
  }
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  canvas.getContext('2d')!.putImageData(new ImageData(preview,n,n),0,0);
  return {color,normals,swatch:canvas.toDataURL(),repeat:pique?4.5:mesh?6:heavy?5:interlock?7:6.5};
}

function tile(id:string) {
  if (!cache.has(id)) cache.set(id,weave(id));
  return cache.get(id)!;
}

export const fabricSwatch=(id:string)=>tile(id).swatch;

export function knitMaps(id:string) {
  const {color,normals,repeat}=tile(id);
  function texture(data:Uint8Array) {
    // GLTFExporter draws the normal map to a canvas when adjusting tangent orientation.
    const surface=document.createElement('canvas');
    surface.width=surface.height=tileSize;
    surface.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data),tileSize,tileSize),0,0);
    const map=new THREE.CanvasTexture(surface);
    map.flipY=false;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(repeat,repeat);
    map.generateMipmaps=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.anisotropy=8;
    map.needsUpdate=true;
    return map;
  }
  const strength=id==='interlock-200' ? .28 : id==='biowash-180' ? .38 : id==='pc-240' ? .56 : .68;
  return {map:texture(color),normalMap:texture(normals),normalScale:new THREE.Vector2(strength,strength)};
}
