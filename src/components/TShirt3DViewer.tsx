import {idleMotion,loadBodies} from './bakeStudent';
import {schoolModels} from './schoolModels';
import {decorate,seamHeight} from './textile';
import type {SeamLine} from '../data/customization';
import {pickSurface,projectPrint,type Anchor} from './surfacePrint';
import {addLabel,labelView} from './labelDetails';
import { drawPrint, hasArt, zones, type Prints, type PrintSide } from './ArtworkEditor';
import { knitMaps } from './fabric';
import { tailor } from './garment';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { download } from './studio';
import { Download, Pause, Play, RotateCcw } from 'lucide-react';
import type { TShirtConfig } from '../data/customization';

interface TShirt3DViewerProps {
  output:TShirtConfig[];
  scope:'lower'|'higher'|'both';
  setScope:(scope:'lower'|'higher'|'both')=>void;
  students:boolean;
  cutsPanel:boolean;
  onCut:(lines:SeamLine[])=>void;
  placing:boolean;
  place:(a:Anchor)=>void;
  stopPlacing:()=>void;
  inspect: 'labels'|'fabric'|null;
  config: TShirtConfig;
  prints: Prints;
  editing: PrintSide | null;
  select: (index:number)=>void;
  move: (index:number,x:number,y:number)=>void;
}

type CameraView = 'front' | 'angle' | 'back' | 'side';

export function TShirt3DViewer({ output,scope,setScope,config, students, cutsPanel, onCut, prints, editing, select, move, inspect, placing, place, stopPlacing }: TShirt3DViewerProps) {
  const [editCuts,setEditCuts]=useState(false);
  const canEditCuts=cutsPanel&&!!config.cuts?.length;
  const cutting=canEditCuts&&editCuts;
  useEffect(()=>{if(!canEditCuts)setEditCuts(false)},[canEditCuts]);
  const seamDrag=useRef<{id:number;line:number;point:number}|null>(null);
  const placementPointer=useRef<number|null>(null);
  const dirty = useRef(true);
  const motion=useRef<ReturnType<typeof idleMotion>>(undefined);
  const dressed=useRef<THREE.Group|null>(null);
  const plate=useRef<Uint8ClampedArray|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [failed,setFailed]=useState(false);
  const [animateStudent,setAnimateStudent]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [exporting,setExporting]=useState(false);
  const [exportError,setExportError]=useState(false);
  useEffect(()=>{
    if(!students||plate.current)return;
    const img=new Image();
    let cancelled=false;
    img.onload=async()=>{
      try{await loadBodies()}catch{setFailed(true);return}
      if(cancelled)return;
      const canvas=document.createElement('canvas');
      canvas.width=1536;canvas.height=1024;
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(img,0,0);
      plate.current=ctx.getImageData(0,0,1536,1024).data;
      setLoaded(true);
    };
    img.onerror=()=>setFailed(true);
    img.src='/assets/school-fit.png';
    return ()=>{cancelled=true;img.onload=img.onerror=null};
  },[students]);
  async function exportStudent(){
    if(!plate.current||exporting)return;
    setExporting(true);setExportError(false);
    const {model,release}=presentation(config,prints,plate.current);
    try{
      const {GLTFExporter}=await import('three/examples/jsm/exporters/GLTFExporter.js');
      const result=await new GLTFExporter().parseAsync(model,{binary:true});
      if(result instanceof ArrayBuffer)download(new Blob([result],{type:'model/gltf-binary'}),[config.ageGroup,config.student,'uniform.glb'].join('-'));
    }catch{setExportError(true)}finally{release();setExporting(false)}
  }
  const dialog=useRef<HTMLDialogElement>(null);
  const sheet=useRef<HTMLCanvasElement>(null);
  const capture=useRef<(output:TShirtConfig[],prints:Prints,save:boolean)=>void>(()=>{});
  const rowsFor=(choice:typeof scope)=>output.filter((c)=>c.category!==1||choice==='both'||(c.ageGroup??'lower')===choice);
  const saveSheet=()=>sheet.current?.toBlob(blob=>{if(blob)download(blob,'WearNext-uniform-views.png')});
  const drag = useRef<{id:number; index:number; x:number; y:number} | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shirtGroupRef = useRef<THREE.Group | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const layers = useRef<Partial<Record<PrintSide, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>>>({});
  const [autoRotate, setAutoRotate] = useState(false);
  const [activeView, setActiveView] = useState<CameraView>('front');

  const autoRotateRef = useRef(autoRotate);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.36, 5.55);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(THREE.MathUtils.clamp(window.devicePixelRatio, 1.5, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.addEventListener('change', () => { dirty.current = true; });
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = .62;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.05;
    controls.target.set(0, -0.05, 0);
    controls.addEventListener('start', () => {
      targetCamPosRef.current = null;
    });
    controlsRef.current = controls;

    // Crisp studio lighting rig
    const hemi = new THREE.HemisphereLight(0xffffff, 0xaaaab0, 0.48);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffdfb, 2.85);
    key.position.set(4.8, 6, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048,2048);
    Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 4, far: 13 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = 0.009;
    key.shadow.bias = -0.0003;
    key.shadow.radius = 4;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xe8eeff, 0.34);
    fill.position.set(-5, 1, 4);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xfffafa, 2.35);
    rim.position.set(-2, 3, -5.5);
    scene.add(rim);

    const shirtGroup = new THREE.Group();
    scene.add(shirtGroup);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(18,18),new THREE.ShadowMaterial({opacity:.32}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-1.505;floor.receiveShadow=true;
    floor.name='Contact shadows';floor.visible=false;
    scene.add(floor);
    shirtGroupRef.current = shirtGroup;

    capture.current=(rows,art,save)=>{
      const canvas=sheet.current!;
      const ctx=canvas.getContext('2d')!;
      const tile=rows.length===1?880:560;
      canvas.width=tile*6;canvas.height=(tile+80)*rows.length+64;
      ctx.fillStyle='#101d30';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.textAlign='center';ctx.font='bold 26px Arial';ctx.fillStyle='#fff';
      const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();
      const stage=new THREE.Scene();
      for(const light of scene.children)if(light instanceof THREE.Light)stage.add(light.clone());
      const views=[['Front',0,0,1],['Back',0,0,-1],['Left',1,0,0],['Right',-1,0,0],['Top',0,1,0],['Bottom',0,-1,0]] as const;
      try{
        renderer.setPixelRatio(1);renderer.setSize(tile,tile,false);
        rows.forEach((c,row)=>{
          const {model,release}=presentation(c,art,plate.current);
          stage.add(model);
          try{
            const y=64+row*(tile+80);
            ctx.fillStyle='#ff955a';ctx.textAlign='left';
            ctx.fillText(c.category===1?[(c.ageGroup==='higher'?'Higher (17–18)':'Lower (10–12)'),c.student==='girl'?'Girl':'Boy',c.uniform&&c.uniform!=='standard'?c.uniform:c.bottom&&c.bottom!=='pair'?c.bottom:c.student==='girl'?'Skirt':'Trousers'].join('   /   '):'WearNEXT   /   Garment',22,y+40);
            const box=new THREE.Box3().setFromObject(model,true);
            const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3());
            views.forEach(([name,x,dy,z],i)=>{
              const radius=.56*Math.max(x?extent.z:extent.x,dy?extent.z:extent.y);
              const cam=new THREE.OrthographicCamera(-radius,radius,radius,-radius,.01,30);
              if(dy)cam.up.set(0,0,-dy);
              cam.position.set(x,dy,z).multiplyScalar(9).add(center);cam.lookAt(center);
              renderer.render(stage,cam);
              ctx.fillStyle='#e3e8ee';ctx.fillRect(tile*i+4,y+64,tile-8,tile-8);
              ctx.drawImage(renderer.domElement,tile*i+4,y+64,tile-8,tile-8);
              if(!row){ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(name,tile*(i+.5),43)}
            });
          }finally{stage.remove(model);release()}
        });
      }finally{
        stage.children.forEach(l=>{if(l instanceof THREE.DirectionalLight)l.shadow.dispose()});
        renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y);renderer.render(scene,camera);
      }
      if(save)saveSheet();else if(!dialog.current?.open)dialog.current?.showModal();
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 500;
      dirty.current = true;
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect * 1.12);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);


      if (targetCamPosRef.current) {
        const goal = targetCamPosRef.current;
        const orbit = new THREE.Spherical().setFromVector3(camera.position);
        const delta = Math.atan2(goal.x, goal.z) - orbit.theta;
        orbit.theta += .13 * Math.atan2(Math.sin(delta), Math.cos(delta));
        orbit.radius = THREE.MathUtils.lerp(orbit.radius, goal.length(), .13);
        orbit.phi = THREE.MathUtils.lerp(orbit.phi, Math.acos(goal.y / goal.length()), .13);
        camera.position.setFromSpherical(orbit);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.01) {
          camera.position.copy(goal);
          targetCamPosRef.current = null;
        }
      }
      controls.update();
      if(!document.hidden&&motion.current?.(performance.now()))dirty.current=true;
      if (dirty.current) {
        renderer.render(scene, camera);
        dirty.current = false;
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();

      shirtGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      floor.geometry.dispose();floor.material.dispose();key.shadow.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Only rebuild the mesh when its cut or material changes.
  const meshKey=JSON.stringify({...config,cuts:null,panelColors:null,check:null,checkColor:null,checkSize:null,spec:null,bottom:null,bottomColor:null});
  useEffect(() => {
    const group = shirtGroupRef.current;
    if (!group) return;

    // Dispose previous meshes
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    const maps = knitMaps(config.fabricId);
    const surfaces = tailor(group, config, maps);
    const releaseLabel = addLabel(group,config,inspect==='labels');
    for (const side of zones) {
      const geometry = surfaces[side];
      if (!geometry) continue;
      const texture = new THREE.CanvasTexture(document.createElement('canvas'));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      const ink = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: { embroidery: .9, 'screen-print': .76, dtf: .55, 'heat-transfer': .38 }[config.logoMethod],
        normalMap: config.logoMethod === 'embroidery' ? maps.normalMap : null,
        normalScale: new THREE.Vector2(.7,.7),
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
      });
      const layer = new THREE.Mesh(geometry, ink);
      layer.receiveShadow = true;
      layers.current[side] = layer;
      group.add(layer);
    }
    return () => {
      for (const layer of Object.values(layers.current)) layer.material.map?.dispose();
      layers.current = {};
      releaseLabel?.();
      maps.map.dispose();
      maps.normalMap.dispose();
    };
  }, [meshKey, inspect]);

  useEffect(()=>{
    const group=shirtGroupRef.current;
    if(!group)return;
    dirty.current=true;
    const originals=group.children.filter(o=>o.name.startsWith('body')&&o instanceof THREE.Mesh) as THREE.Mesh[];
    const base=originals.map(o=>o.material);
    const release=decorate(group,config);
    return ()=>{release?.();originals.forEach((o,i)=>{o.material=base[i];});};
  },[meshKey,inspect,config.cuts,config.check,config.checkColor,config.checkSize,config.panelColors]);

  useEffect(() => {
    const group=shirtGroupRef.current;
    if(!group) return;
    const dispose:Array<()=>void>=[];
    dirty.current=true;
    for (const side of zones) {
      prints[side].forEach((design,i)=>{
        if(!design.anchor || !hasArt(design)) return;
        const release=projectPrint(group,design,i);
        if(release) dispose.push(release);
      });
      const layer = layers.current[side];
      if (!layer) continue;
      if (layer.userData.stack === prints[side]) continue;
      layer.userData.stack = prints[side];
      dirty.current = true;
      const regular=prints[side].filter(d=>!d.anchor);
      layer.visible = regular.some(hasArt);
      const map = layer.material.map;
      if (layer.visible && map) {
        drawPrint(map.image as HTMLCanvasElement, regular);
        map.needsUpdate = true;
      }
    }
    return ()=>dispose.forEach(fn=>fn());
  }, [prints, meshKey, inspect]);

  // Reuse the heavy student geometry for print dragging, cut edits and colour changes.
  const studentKey=JSON.stringify([config.ageGroup,config.student,config.sleeveStyle,config.fitStyle,
    config.collarStyle,config.bottom,config.bottomColor,config.bottomLength,config.bottomWidth,
    config.uniform,config.hemColor,config.sockColor,config.pleats,config.threadColor]);
  const rig=useRef<THREE.Group|null>(null);
  useEffect(()=>{
    const shirt=shirtGroupRef.current;
    if(!shirt?.parent)return;
    shirt.visible=!students;
    const floor=shirt.parent.getObjectByName('Contact shadows')!;
    floor.visible=students;
    if(!students||!plate.current)return;
    const pair=schoolModels(shirt,config.bottom??'pair',config.bottomColor??'#243450',config,plate.current);
    dressed.current=pair.getObjectByName('Live garment') as THREE.Group;
    rig.current=pair;
    shirt.parent.add(pair);
    pair.updateMatrixWorld(true);
    dirty.current=true;
    return ()=>{
      motion.current=undefined;dressed.current=null;rig.current=null;
      pair.removeFromParent();
      pair.getObjectByName('Live garment')?.removeFromParent();
      disposeStudent(pair);
      dirty.current=true;
    };
  },[students,studentKey,loaded]);

  useEffect(()=>{
    const garment=dressed.current,source=shirtGroupRef.current;
    if(!garment||!source)return;
    // Share live material and geometry references. Only the view transform differs.
    garment.clear();
    for(const panel of source.children)garment.add(panel.clone());
    garment.updateMatrixWorld(true);
    dirty.current=true;
  },[config,prints,inspect,loaded,students]);

  useEffect(()=>{
    const pair=rig.current;
    if(!pair)return;
    const active=animateStudent&&!editing&&!cutting&&!inspect;
    motion.current=active?idleMotion(pair):undefined;
    if(!active)pair.traverse(obj=>{if(obj instanceof THREE.Bone)obj.rotation.set(0,0,0)});
    dirty.current=true;
  },[animateStudent,editing,cutting,inspect,studentKey,students,loaded]);

  const setView = (view: CameraView) => {
    setActiveView(view);
    setAutoRotate(false);
    controlsRef.current?.target.set(0,-.05,0);
    const distance = config.collarStyle==='hood' ? 6.08 : 5.55;
    const theta = { front: 0, angle: -Math.PI / 4, side: Math.PI / 2, back: Math.PI }[view];
    targetCamPosRef.current = new THREE.Vector3(distance * Math.sin(theta), .36, distance * Math.cos(theta));
  };

  const previousDetail=useRef(false);
  const detailLabel=inspect==='labels'?config.labelType:null;
  useEffect(()=>{
    const camera=cameraRef.current,controls=controlsRef.current;
    if (!camera || !controls) return;
    if (inspect) {
      setAutoRotate(false);
      setActiveView('front');
      targetCamPosRef.current=null;
      const detail=detailLabel ? labelView(detailLabel) :
        {target:new THREE.Vector3(.32,.09,.41),offset:new THREE.Vector3(.14,.09,.91)};
      if(students&&dressed.current){
        const model=dressed.current.parent!;
        detail.target.applyMatrix4(model.matrixWorld);
        detail.offset.multiplyScalar(model.getWorldScale(new THREE.Vector3()).y);
      }
      controls.target.copy(detail.target);
      camera.position.copy(detail.target).add(detail.offset);
      controls.update();
      dirty.current=true;
    } else if(previousDetail.current) setView('front');
    previousDetail.current=!!inspect;
  },[inspect,detailLabel,students,loaded]);

  useEffect(() => {
    if (!editing) return;
    if (editing==='front'||editing==='back') setView(editing);
    else {
      setView('side');
      targetCamPosRef.current = new THREE.Vector3(editing.startsWith('left') ? 6 : -6, editing.endsWith('Shoulder') ? 1.9 : .45, 0);
    }
    const camera = cameraRef.current;
    if (camera && targetCamPosRef.current) {
      camera.position.copy(targetCamPosRef.current);
      targetCamPosRef.current = null;
      controlsRef.current?.update();
    }
  }, [editing,config.collarStyle]);

  function hit(e:React.PointerEvent<HTMLDivElement>) {
    const source=editing&&layers.current[editing];
    const layer=source&&dressed.current?dressed.current.children[shirtGroupRef.current!.children.indexOf(source)]:source;
    if (!layer?.visible || !cameraRef.current) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)*2/rect.width-1,
      1-(e.clientY-rect.top)*2/rect.height),cameraRef.current);
    return ray.intersectObject(layer,false)[0]?.uv;
  }
  function positionArt(e:React.PointerEvent<HTMLDivElement>) {
    const group=dressed.current??shirtGroupRef.current,camera=cameraRef.current;
    if(!camera||!group) return false;
    const r=e.currentTarget.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
    const anchor=pickSurface(ray,group);
    if(!anchor) return false;
    place(anchor);
    return true;
  }
  useEffect(()=>{
    if(cutting||students) setView('front');
  },[cutting,students]);

  function editSeam(e:React.PointerEvent<HTMLDivElement>,start:boolean) {
    const camera=cameraRef.current,group=dressed.current??shirtGroupRef.current,lines=config.cuts;
    if(!camera||!group||!lines?.length)return false;
    const rect=e.currentTarget.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)*2/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
    const uv=ray.intersectObjects(group.children.filter(o=>o.name.startsWith('body')),false)[0]?.uv;
    if(!uv)return false;
    const x=uv.x/2,y=1-uv.y/2.74;
    if(start){
      const line=lines.reduce((best,l,i)=>Math.abs(seamHeight(l,x)-y)<Math.abs(seamHeight(lines[best],x)-y)?i:best,0);
      seamDrag.current={id:e.pointerId,line,point:x<.3?0:x>.7?2:1};
    }
    const grab=seamDrag.current;
    if(!grab)return false;
    const {line,point}=grab;
    const weight=[(1-x)**2,2*x*(1-x),x*x][point];
    const value=lines[line][point]+(y-seamHeight(lines[line],x))/Math.max(.1,weight);
    const h=THREE.MathUtils.clamp(value,line?lines[line-1][point]+.04:.03,lines[line+1]?lines[line+1][point]-.04:.97);
    onCut(lines.map((l,i)=>i===line?l.map((v,j)=>j===point?h:v) as SeamLine:l));
    return true;
  }
  function beginDrag(e:React.PointerEvent<HTMLDivElement>) {
    if(cutting&&e.isPrimary&&e.button===0&&editSeam(e,true)){
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setAutoRotate(false);
      targetCamPosRef.current=null;
      return;
    }
    if (!editing || !e.isPrimary || e.button!==0) return;
    if(placing && positionArt(e)){
      e.stopPropagation();
      placementPointer.current=e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      setAutoRotate(false);
      targetCamPosRef.current=null;
      return;
    }
    const uv=hit(e);
    if (!uv || uv.x<0 || uv.x>=1 || uv.y<=0 || uv.y>1) return;
    const mask=document.createElement('canvas');
    const stack=prints[editing];
    for(let i=stack.length-1;i>=0;i--) {
      if (stack[i].anchor || !hasArt(stack[i])) continue;
      drawPrint(mask,[stack[i]]);
      if (!mask.getContext('2d')!.getImageData(uv.x*mask.width,(1-uv.y)*mask.height,1,1).data[3]) continue;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current={id:e.pointerId,index:i,x:stack[i].x-100*uv.x,y:stack[i].y+100*uv.y};
      setAutoRotate(false);
      targetCamPosRef.current=null;
      select(i);
      break;
    }
  }
  return (
    <div className="relative flex h-full w-full flex-col">
      {students&&<div className="absolute top-1 left-3 z-20 flex gap-2 text-xs text-white">
        {!loaded?<span>{failed?'Student texture could not load':'Loading student…'}</span>:<>
        <button className="rounded-full bg-white/15 px-3 py-2" aria-pressed={animateStudent} onClick={()=>setAnimateStudent(v=>!v)}>Motion {animateStudent?'on':'off'}</button>
        <button className="rounded-full bg-white/15 px-3 py-2" disabled={exporting} onClick={exportStudent}>{exporting?'Exporting…':exportError?'Retry GLB':'Download GLB'}</button>
        </>}
      </div>}
      {canEditCuts&&<button type="button" aria-pressed={cutting}
        className="absolute top-2 right-4 z-20 cursor-pointer rounded-full border border-white/40 bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow aria-pressed:bg-orange-600"
        onClick={()=>{seamDrag.current=null;setAutoRotate(false);setEditCuts(!cutting)}}>
        {cutting?'Done · Rotate model':'Edit cuts'}
      </button>}
      <dialog ref={dialog} className="m-auto w-[96vw] max-w-none rounded-2xl bg-slate-900 p-4 text-white backdrop:bg-black/70">
        <div className="mb-3 flex flex-wrap items-center gap-4"><strong className="mr-auto">Final preview</strong>
          {config.category===1&&<label>Include <select aria-label="Final output" className="rounded-lg bg-slate-700 p-2" value={scope} onChange={e=>{
            const next=e.target.value as typeof scope;
            setScope(next);capture.current(rowsFor(next),prints,false)
          }}><option value="lower">Lower (10–12)</option><option value="higher">Higher (17–18)</option><option value="both">Both ages</option></select></label>}
          <button className="cursor-pointer rounded-lg bg-orange-600 px-4 py-2" onClick={saveSheet}>Download PNG</button>
          <button className="cursor-pointer" onClick={()=>dialog.current?.close()}>Close</button>
        </div>
        <div className="overflow-auto"><canvas className="w-full min-w-[900px]" ref={sheet}/></div>
      </dialog>
      {/* Interactive WebGL 3D Stage filling full available studio height */}
      <div
        ref={containerRef}
        onPointerDownCapture={beginDrag}
        onPointerMoveCapture={e=>{
          if(cutting&&seamDrag.current?.id===e.pointerId){editSeam(e,false);return;}
          if(placementPointer.current===e.pointerId){positionArt(e);return;}
          const active=drag.current;
          if (active?.id!==e.pointerId) return;
          const uv=hit(e);
          const clamp=(v:number)=>Math.round(THREE.MathUtils.clamp(v,0,100));
          if(uv) move(active.index,clamp(active.x+uv.x*100),clamp(active.y-uv.y*100));
        }}
        onLostPointerCapture={()=>{
          seamDrag.current=null;
          drag.current=null;
          if(placementPointer.current!==null) stopPlacing();
          placementPointer.current=null;
        }}
        style={{cursor:cutting?'ns-resize':placing?'crosshair':undefined}}
        className="relative min-h-[320px] w-full flex-1 cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D customizable T-shirt preview"
      />

      {/* Floating Compact Camera Controls at bottom of canvas */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center gap-1.5 pb-3 pt-1">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#0B1F3A]/10 bg-white/80 p-1 shadow-[0_6px_24px_rgba(11,31,58,0.08)] backdrop-blur-md">
          {(['front', 'angle', 'side', 'back'] as CameraView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-all duration-200 ${
                activeView === v
                  ? 'bg-[#0B1F3A] text-white shadow-sm'
                  : 'text-[#4B5C70] hover:bg-[#F1F5FA] hover:text-[#0B1F3A]'
              }`}
            >
              {v}
            </button>
          ))}

          <button className="cursor-pointer px-1 text-xs font-bold" disabled={students&&!loaded} onClick={()=>capture.current(rowsFor(scope),prints,false)}>Final preview</button>
          <button className="inline-flex cursor-pointer items-center gap-1 px-2 text-xs font-semibold" disabled={students&&!loaded} onClick={()=>capture.current(rowsFor(scope),prints,true)} title="Download all six views">
            <Download size={15}/> PNG
          </button>
          <span className="mx-0.5 h-4 w-px bg-[#0B1F3A]/12" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setAutoRotate((p) => !p)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition-colors hover:bg-[#F1F5FA]"
          >
            {autoRotate ? <Pause className="h-3 w-3 text-[#F26522]" /> : <Play className="h-3 w-3 text-[#F26522]" />}
            {autoRotate ? 'Pause' : 'Spin'}
          </button>

          <button
            type="button"
            onClick={() => {
              setView('front');
              setAutoRotate(false);
            }}
            aria-label="Reset camera view"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#0B1F3A] transition-colors hover:bg-[#F1F5FA]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-[10px] font-medium tracking-wide text-white/65">
          {cutting?'Drag a seam to adjust it · Select Done to rotate':placing?'Tap the fabric to place the selected design':'Drag 360° · Scroll to zoom'}
        </p>
      </div>
    </div>
  );
}

function disposeStudent(root:THREE.Object3D){
  const skeletons=new Set<THREE.Skeleton>();
  root.traverse(obj=>{
    if(obj instanceof THREE.SkinnedMesh){
      skeletons.add(obj.skeleton);obj.material.map?.dispose();
    }
    if(obj instanceof THREE.Mesh){
      obj.geometry.dispose();
      for(const mat of [obj.material].flat())mat.dispose();
    }
  });
  skeletons.forEach(s=>s.dispose());
}

function presentation(c:TShirtConfig,art:Prints,photo:Uint8ClampedArray|null){
  const group=new THREE.Group(), maps=knitMaps(c.fabricId);
  const surfaces=tailor(group,c,maps);
  const label=addLabel(group,c,false);
  const finish=decorate(group,c);
  const cleanup:Array<()=>void>=[];
  for(const side of zones){
    const regular=art[side].filter(d=>!d.anchor&&hasArt(d));
    const geo=surfaces[side];
    if(geo&&regular.length){
      const canvas=document.createElement('canvas');
      drawPrint(canvas,regular);
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
      cleanup.push(()=>map.dispose());
      group.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,roughness:.76})));
    }else geo?.dispose();
    art[side].forEach((d,i)=>{if(d.anchor&&hasArt(d)){const fn=projectPrint(group,d,i);if(fn)cleanup.push(fn)}});
  }
  const model=c.category===1?schoolModels(group,c.bottom??'pair',c.bottomColor??'#243450',c,photo!):group;
  return {model,release(){
    disposeStudent(model);
    cleanup.forEach(fn=>fn());label?.();finish?.();maps.map.dispose();maps.normalMap.dispose();
  }};
}
