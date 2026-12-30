import { bakeStudent } from './bakeStudent';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Bottom = 'pair' | 'shorts' | 'trousers' | 'skirt';
type Ring = [y: number, radiusX: number, radiusZ: number, x?: number, z?: number];
const { sin, cos, PI } = Math;

// Sections run from the feet towards the head in the shirt's local units.
function loft(sections: Ring[], folds = 0) {
  const n = folds ? folds * 8 : 32;
  const vertices: number[] = [], indices: number[] = [];
  sections.forEach(([y, width, depth, x = 0, z = 0], j) => {
    for (let i = 0; i < n; i++) {
      const angle = i * 2 * PI / n;
      const pleat = folds ? Math.min(1, width) * (.047 * cos(folds * angle) + .016 * sin(2 * folds * angle)) : 0;
      vertices.push(x + (width + pleat) * sin(angle), y, z + (depth + pleat) * cos(angle));
      const a = j * n + i, b = j * n + (i + 1) % n;
      if (j) indices.push(a - n, b - n, b, a - n, b, a);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function schoolModels(shirt: THREE.Group, bottom: Bottom, color: string, options:import('../data/customization').TShirtConfig, photo:Uint8ClampedArray): THREE.Group {
  const group = new THREE.Group();
  const material = (color: THREE.ColorRepresentation, roughness = .78) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const cloth = material(color);
  const trim = material(options?.hemColor??cloth.color.clone().multiplyScalar(.63));
  const leather=material('#221f25',.4),sole=material('#111116',.8),stitch=material('#49454b',.57);
  const sock = material(options?.sockColor??'#f6f5ed');
  const thread = material(options?.threadColor ?? color);
  const young = options?.ageGroup !== 'higher';

  const sleeve = shirt.getObjectByName('cuff1:1') ?? shirt.getObjectByName('arm1:1');
  const edge = sleeve instanceof THREE.Mesh ? sleeve.geometry.getAttribute('position') : null;
  // Last vertex is the outer end of the sleeve. Read it for all fits and cuff styles.
  const long = edge && edge.getY(edge.count - 1) < 0;
  const armX = edge ? (edge.getX(edge.count - 1) - (long ? .1872 : .2597)) * shirt.scale.x : .79;
  for (const index of options?[options.student==="girl"?1:-1]:[-1,1]) {
    const girl = index === 1;
    const legScale=young?(girl?.925:.958):girl?1.105:1.083;
    const style = bottom === 'pair' ? (girl ? 'skirt' : 'trousers') : bottom;
    const person = new THREE.Group();
    person.name = 'student';
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    function add(mat: THREE.Material, geometry: THREE.BufferGeometry) {
      geometry.deleteAttribute('uv');
      if (!parts.has(mat)) parts.set(mat, []);
      parts.get(mat)!.push(geometry);
    }
    const foot=young?(girl?.357:.382):girl?.337:.395;
    const fitted=bakeStudent(young?(girl?1:0):(girl?2:3),photo,{armX,long:!!long,foot,legScale,trousers:style==='trousers'});
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1024;
    canvas.getContext('2d')!.putImageData(new ImageData(fitted.atlas,1024,1024),0,0);
    const texture=new THREE.CanvasTexture(canvas);
    texture.flipY=true;texture.colorSpace=THREE.SRGBColorSpace;
    texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
    fitted.material.map=texture;
    const garment=shirt.clone();
    garment.name='Live garment';
    garment.visible=true;
    person.add(garment,fitted.group);
    // Sample the actual pleat vertices to keep the piping against the cloth
    // for every combination of hem width, garment length and fold count.
    function sewnPanel(sections: Ring[], folds: number, sides: number[]) {
      const geometry = loft(sections,folds);
      const position = geometry.getAttribute('position');
      const n = position.count / sections.length;
      for (const side of sides) {
        const path = new THREE.CurvePath<THREE.Vector3>();
        let prev: THREE.Vector3 | undefined;
        for (let row=1; row<sections.length-1; row++) {
          const i = row*n + Math.round(n*(side>0 ? .211 : .789));
          const point = new THREE.Vector3().fromBufferAttribute(position,i);
          point.x += side*.006;
          point.z += .004;
          if (prev) path.add(new THREE.LineCurve3(prev,point));
          prev=point;
        }
        add(thread,new THREE.TubeGeometry(path,72,.013,8));
      }
      add(cloth,geometry);
    }
    const width=options?.bottomWidth??1, length=options?.bottomLength??0;
    const kurta=options?.uniform==='chudidhar';
    const pinafore=options?.uniform==='pinafore';
    if (style === 'skirt') {
      const y=-2.91-length*.34, w=.976*width,d=.55*width, folds=options?.pleats??18;
      if(pinafore){
        add(cloth,loft([[-.95,.843,.453],[-.91,.848,.457],[-.746,.823,.448],[-.73,.816,.437]]));
        for(const h of [-.927,-.765])add(trim,loft([[h,.853,.462],[h+.012,.853,.462]]));
      }
      add(trim,loft([[y+.035,w+.004,d+.004],[y+.08,w+.004,d+.004]],folds));
      sewnPanel([
        [y,0,0], [y,w-.007,d-.006], [y+.022,w,d], [y+.08,w,d],
        ...(pinafore? [[-1.78,.881,.48],[-1.42,.863,.469],[-.95,.786,.412],[-.86,.78,.394]] as Ring[] :
          [[-1.8,.745,.41], [-1.42,.605,.325], [-1.24,.55,.287]] as Ring[]),
      ], folds, [-1,1]);
    } else {
      add(cloth, loft([[-1.764,0,0], [-1.743,.58,.22], [-1.63,.7,.317],
        [-1.42,.667,.36], [-1.2,.553,.257]]));
    }
    for (const s of [-1, 1]) {
      const foot = s*(young?(girl?.357:.382):girl?.337:.395);
      if (style !== 'trousers') {
        add(sock, loft([[-4.68,.14,.158,foot], [-4.462,.136,.151,foot],
          [-4.318,.13,.145,foot,-.008], [-4.111,.149,.164,foot,-.018],
          [-3.923,.178,.193,foot,-.026], [-3.772,.201,.215,foot,-.024],
          [-3.677,.211,.224,foot,-.017], [-3.58,.214,.221,foot,-.01],
          [-3.494,.207,.211,foot,-.01],[-3.442,.212,.217,foot,-.01],
          [-3.422,.207,.215,foot,-.01], [-3.426,.184,.192,foot,-.01]]));
        for (const y of [-3.603, -3.522]) {
          add(cloth, loft([[y,.218,.225,foot,-.01], [y+.038,.217,.224,foot,-.01]]));
        }
      }
      // Rounded shoe last. Voxel Tools box SDF defines the welt and sole profile.
      const boxDistance=(x:number,z:number)=>{
        const a=Math.abs(x)-.085,b=Math.abs(z)-.25;
        return Math.min(Math.max(a,b),0)+Math.hypot(Math.max(a,0),Math.max(b,0))-.143;
      };
      function last(y:number,scale:number,heel:number){
        const ring:number[][]=[];
        for(let i=0;i<64;i++){
          const a=i*Math.PI/32;
          let lo=0,hi=.65;
          for(let k=0;k<14;k++){
            const r=(lo+hi)*.5;
            if(boxDistance(r*sin(a),r*cos(a))>0)hi=r;else lo=r;
          }
          ring.push([foot+s*.024+scale*lo*sin(a),y,heel+scale*lo*cos(a)]);
        }
        return ring;
      }
      const shoe=(mat:THREE.Material,rings:number[][][])=>{
        const geom=new THREE.BufferGeometry();
        geom.setAttribute('position',new THREE.Float32BufferAttribute(rings.flat(2),3));
        const idx:number[]=[];
        for(let j=1;j<rings.length;j++)for(let i=0;i<64;i++){
          const a=j*64+i,b=j*64+(i+1)%64;
          idx.push(a-64,b-64,b,a-64,b,a);
        }
        geom.setIndex(idx);geom.computeVertexNormals();add(mat,geom);
      };
      shoe(sole,[last(-4.992,0,.137),last(-4.992,.974,.137),last(-4.965,1.045,.137),last(-4.89,1.045,.137),last(-4.875,.987,.137)]);
      shoe(stitch,[last(-4.91,1.052,.137),last(-4.898,1.052,.137)]);
      shoe(leather,[last(-4.885,1,.137),last(-4.79,.974,.137),last(-4.752,.908,.12),last(-4.717,.764,.065),last(-4.634,.65,.025),last(-4.575,.62,.023),last(-4.57,0,.023)]);
      for(let k=0;k<4;k++){
        const z=.29+.045*k,y=-4.64-.031*k;
        add(stitch,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(foot-.098,y,z-.03),new THREE.Vector3(foot,y,z+.012),new THREE.Vector3(foot+.108,y,z-.03)]),12,.009,8));
      }
      if (style !== 'skirt') {
        const trousers = style === 'trousers';
        const hem = trousers ? -4.667-length*.12 : -2.756-length*.23;
        const w = (kurta?.159:trousers ? .245 : .306)*width;
        sewnPanel([
          [hem,.174,.18,foot], [hem,w,w+.022,foot], [hem+.067,w+.002,w+.024,foot],
          ...(kurta? [[hem+.12,w+.028,w+.042,foot],[hem+.19,w,w+.015,foot],[hem+.23,w+.026,w+.035,foot],
          [hem+.28,w,w+.012,foot],[-4.1,.18,.2,foot],[-3.68,.218,.235,foot],[-3.12,.213,.228,foot,.025],[-2.88,.234,.253,foot]] as Ring[] :
          trousers ? [[hem+.15,.252*width,.267*width,foot,.018], [-4.35,.238*width,.255*width,foot],
            [-3.21,.261,.263,foot], [-3,.281,.289,foot,.025], [-2.83,.28,.278,foot]] as Ring[] : []),
          [-2.43,.309,.32,foot], [-1.944,.354,.35,s*.361], [-1.728,.368,.37,s*.345],
          [-1.48,.337,.319,s*.329], [-1.314,.276,.245,s*.29],
        ], 0, [s]);
        add(trim, loft([[hem+.045,w+.004,w+.026,foot], [hem+.063,w+.004,w+.026,foot]]));
      }
    }
    // Change the leg-to-torso ratio without scaling the shirt, its print or hands.
    for (const geometries of parts.values()) {
      for (const geometry of geometries) {
        const p = geometry.getAttribute('position');
        for (let i=0;i<p.count;i++) {
          const y=p.getY(i);
          if (y < -1.42) p.setY(i,-1.42+(y+1.42)*legScale);
        }
        geometry.computeVertexNormals();
      }
    }
    // Batch only the mannequin parts. Keep both live shirt clones independently editable.
    for (const [mat, geometries] of parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geometries), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      person.add(mesh);
      geometries.forEach(g => g.dispose());
    }
    const scale = girl ? .961 : 1;
    // Apply silhouette adjustments to the entire dressed rig to preserve all joins.
    const breadth=young?(girl?.958:.986):girl?.971:1;
    person.scale.set(scale*breadth,scale,scale*(young?.98:1));
    person.position.set(options?0:index*1.666, (-1.42-3.572*legScale)*(1-scale), 0);
    person.rotation.y = options?0:-index*.088;
    group.add(person);
  }
  const bounds=new THREE.Box3();
  group.updateMatrixWorld(true);
  group.traverse(m=>{
    if(!(m instanceof THREE.Mesh))return;
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
  });
  const scale = 3 / (bounds.max.y - bounds.min.y);
  group.scale.setScalar(scale);
  group.position.y = -(bounds.max.y + bounds.min.y)*scale/2;
  return group;
}
