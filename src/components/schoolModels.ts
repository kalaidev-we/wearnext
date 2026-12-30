import { skinMaterial, studentHead } from './studentAnatomy';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Bottom = 'pair' | 'shorts' | 'trousers' | 'skirt';
type Ring = [y: number, radiusX: number, radiusZ: number, x?: number, z?: number];
type Point = [number, number, number];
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

export function schoolModels(shirt: THREE.Group, bottom: Bottom, color: string, options?:Partial<import("../data/customization").TShirtConfig>): THREE.Group {
  const group = new THREE.Group();
  const material = (color: THREE.ColorRepresentation, roughness = .78) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const cloth = material(color);
  const trim = material(options?.hemColor??cloth.color.clone().multiplyScalar(.63));
  const sock = material(options?.sockColor??'#f6f5ed');
  const shoe = material('#202534', .38), sole = material('#10131e');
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
    const skin = skinMaterial(girl ? '#b97856' : '#cf8f65');
    const nail = material(skin.color.clone().lerp(new THREE.Color('#efb399'), .44),.4);

    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    function add(mat: THREE.Material, geometry: THREE.BufferGeometry) {
      geometry.deleteAttribute('uv');
      if (!parts.has(mat)) parts.set(mat, []);
      parts.get(mat)!.push(geometry);
    }
    function curve(mat: THREE.Material, radius: number, ...path: Point[]) {
      const spline = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
      add(mat, new THREE.TubeGeometry(spline, 16, radius, 8));
    }
    person.add(shirt.clone());
    person.add(studentHead(skin, girl, young));
    const neck=young ? .204 : girl ? .194 : .222;
    add(skin, loft([[.92,.309,.23], [1.22,.253,.19], [1.44,neck+.012,.195], [1.64,neck,.201], [1.861,.225,.235]]));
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
          [[-1.8,.745,.41], [-1.42,.645,.356], [-1.24,.55,.287]] as Ring[]),
      ], folds, [-1,1]);
    } else {
      add(cloth, loft([[-1.89,0,0], [-1.78,.58,.319], [-1.63,.7,.378],
        [-1.42,.667,.36], [-1.2,.553,.257]]));
    }
    for (const s of [-1, 1]) {
      const wrist = long ? armX : armX + (edge ? .046 : .213);
      if (!long) {
        add(skin, loft([
          [-1.35,.095,.107,s*wrist,.161], [-1.282,.1,.108,s*(wrist+.01),.149],
          [-1.201,.103,.114,s*(wrist+.024),.126], [-1.03,.116,.131,s*(wrist+.042),.083],
          [-.875,.139,.152,s*(wrist+.059),.049], [-.72,.155,.164,s*(wrist+.061),.008],
          [-.61,.157,.164,s*(wrist+.052),-.013], [-.485,.146,.15,s*(wrist+.029),-.037],
          [-.409,.142,.149,s*(wrist+.017),-.029],
          [-.137,.164,.188,s*(armX+.055),.017], [.19,.178,.196,s*armX,.015], [.334,.166,.184,s*(armX-.05)],
          ...(!edge ? [[.74,.184,.24,s*.68], [.94,.115,.163,s*.65], [1,0,0,s*.638]] as Ring[] : []),
        ]));
      }
      // Taper from the wrist into the palm, then articulate the four fingers
      // in a relaxed curl with the thumb across the front of the hand.
      const x=s*wrist, hand = young ? .96 : 1.064;
      const knuckle = -1.34-.322*hand;
      add(skin,loft([
        [knuckle-.051,.039,.103,x-s*.05,.194], [knuckle,.064,.148*hand,x-s*.035,.198],
        [knuckle+.063,.076,.153*hand,x-s*.022,.202], [-1.521,.084,.149*hand,x-s*.009,.207],
        [-1.449,.094,.14,x,.196], [-1.389,.097,.116,x,.176],
        [-1.35,.095,.107,x,.161], [long?-1.119:-1.336,.095,.106,x,.151],
      ]));
      for (let f=0; f<4; f++) {
        const z=.201+(f-1.5)*.07*hand;
        const len=[.235,.308,.339,.307][f]*hand, y=knuckle-len;
        const r=[.029,.034,.037,.036][f]*hand;
        const curl = .17-.022*f+(s===1?.014:0);
        const tip = x-s*curl, end = z+.013*(f-1.5);
        add(skin, loft([
          [y,0,0,tip,end], [y+.009,r*.66,r*.68,tip+s*.008,end],
          [y+.026,r*.86,r*.83,tip+s*.02,end], [y+.061,r*.9,r*.87,tip+s*.037,end],
          [y+len*.31,r*.88,r*.89,x-s*curl*.666,z+.006*(f-1.5)],
          [y+len*.54,r*1.032,r*.97,x-s*curl*.464,z],
          [y+len*.65,r*.985,r*.96,x-s*curl*.379,z],
          [knuckle-.012,r*1.11,r*1.036,x-s*.035,z],
          [knuckle+.058,r*1.13,r*1.05,x-s*.024,z],
        ]));
        add(nail,new THREE.SphereGeometry(1,12,8).scale(.006,.027,r*.632)
          .rotateZ(-s*.48).translate(tip+s*(.027+r*.809),y+.043,end));
      }
      add(skin,loft([[knuckle-.076,0,0,x-s*.162,.338],[knuckle-.068,.025,.021,x-s*.156,.343],
        [knuckle-.044,.037,.035,x-s*.145,.349], [knuckle+.015,.041,.041,x-s*.117,.358],
        [-1.563,.052,.05,x-s*.085,.339],[-1.502,.058,.061,x-s*.055,.308],
        [-1.427,.031,.041,x-s*.035,.25]]));
      add(nail,new THREE.SphereGeometry(1,12,8).scale(.023,.039,.007)
        .rotateZ(-s*.44).translate(x-s*.143,knuckle-.035,.383));
      const foot = s*(young?(girl?.357:.382):girl?.337:.395);
      if (style !== 'trousers') {
        const knee=foot-s*.043;
        add(skin, loft([
          [-3.55,.17,.179,foot], [-3.424,.194,.199,foot-s*.005,-.013],
          [-3.32,.193,.208,foot-s*.016,-.01], [-3.185,.18,.186,knee+s*.009,.014],
          [-3.095,.184,.179,knee,.039], [-3.02,.193,.191,knee,.052],
          [-2.951,.194,.2,knee,.052], [-2.87,.19,.208,knee,.033],
          [-2.757,.204,.227,knee+s*.008,.02], [-2.562,.233,.247,knee+s*.015,.005],
          [-2.35,.242,.25,foot],
        ]));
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
          [-2.43,.309,.32,foot], [-1.944,.346,.35,s*.361], [-1.728,.362,.363,s*.345],
          [-1.48,.337,.319,s*.329], [-1.314,.276,.245,s*.29],
        ], 0, [s]);
        add(trim, loft([[hem+.045,w+.004,w+.026,foot], [hem+.063,w+.004,w+.026,foot]]));
      }
      // Low leather shoes with a rolled welt and laces.
      const toe = foot + s*.034;
      add(sole, loft([[-4.992,0,0,toe,.15], [-4.992,.234,.417,toe,.15],
        [-4.965,.257,.443,toe,.15], [-4.894,.257,.443,toe,.15], [-4.88,.235,.42,toe,.15]]));
      add(shoe, loft([[-4.904,.249,.428,toe,.15], [-4.826,.247,.423,toe,.15],
        [-4.775,.227,.389,toe,.126], [-4.713,.202,.284,foot,.044],
        [-4.605,.189,.222,foot], [-4.584,.14,.151,foot]]));
      for (let i=0; i<3; i++) {
        const y = -4.659-i*.032, z = .266+i*.046;
        curve(sole, .013, [foot-.119,y,z-.046], [foot,y,z], [foot+.119,y,z-.046]);
      }
    }
    // Change the leg-to-torso ratio without scaling the shirt, its print or hands.
    for (const [mat,geometries] of parts) {
      for (const geometry of geometries) {
        const p = geometry.getAttribute('position');
        if (mat===nail || (mat===skin && p.getY(0)>-2.18)) continue;
        for (let i=0;i<p.count;i++) {
          const y=p.getY(i);
          if(girl&&!young&&y < -2.35){
            // Offset the free foot from the supporting leg, keeping both soles level.
            const reach=THREE.MathUtils.smoothstep(-y,2.35,4.58);
            const free=THREE.MathUtils.smoothstep(p.getX(i),-.15,.15);
            p.setX(i,p.getX(i)-reach*(.037+.123*free));
            p.setZ(i,p.getZ(i)+reach*(.31*free-.09));
          }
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
  const bounds = new THREE.Box3().setFromObject(group, true);
  const scale = 3 / (bounds.max.y - bounds.min.y);
  group.scale.setScalar(scale);
  group.position.y = -(bounds.max.y + bounds.min.y)*scale/2;
  return group;
}

