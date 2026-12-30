import type { knitMaps } from './fabric';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PrintSide } from './ArtworkEditor';
import * as THREE from 'three';
import type { TShirtConfig } from '../data/customization';

const { sin, cos, sqrt, PI, exp, abs } = Math;
const { lerp, smoothstep } = THREE.MathUtils;
const bell = (x: number) => exp(-x * x);
type Surface = (u: number, v: number) => THREE.Vector3;

// Sample adjacent panels at identical intervals along their sewn edges.
function panel(cols: number, rows: number, point: Surface, width: number, height: number, flip = false) {
  const xyz: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      xyz.push(...point(u, v).toArray());
      uv.push(u * width, v * height);
      if (!i || !j) continue;
      const d = j * (cols + 1) + i, a = d - cols - 2;
      indices.push(a, a + 1, d, a, d, d - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(flip ? indices.reverse() : indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function tailor(group: THREE.Group, config: TShirtConfig, maps: ReturnType<typeof knitMaps>) {
  const { collarStyle, sleeveStyle, fitStyle, fabricId } = config;
  const sport = fabricId === 'dryfit-160', heavy = fabricId === 'pc-240';
  const smooth = sport || fabricId === 'interlock-200';
  const fabric = (color: string) => new THREE.MeshPhysicalMaterial({
    color, ...maps, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide,
    roughness: sport ? 0.54 : smooth ? 0.66 : heavy ? 0.88 : 0.8,
    sheen: smooth ? 0.32 : 0.21, sheenRoughness: 0.72,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color('white'), 0.24),
  });
  group.scale.x = .79;
  const pinafore=config.category===1&&config.uniform==='pinafore';
  const bib=pinafore?fabric(config.bottomColor??'#243450'):null;
  const body = fabric(config.bodyColor), sleeve = fabric(config.sleevesColor);
  const collar = fabric(config.collarColor), cuff = fabric(config.cuffsColor);
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    // Light reaching the inside of the garment is attenuated by the cloth.
    if (material instanceof THREE.MeshPhysicalMaterial) {
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
          'if (!gl_FrontFacing) outgoingLight *= 0.065;\n#include <opaque_fragment>');
      };
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const long = sleeveStyle.startsWith('full');
  const tipped = !collarStyle.startsWith("shirt-");
  const raglan = sleeveStyle === 'raglan';
  const shirt = collarStyle.startsWith('shirt-');
  const polo = collarStyle.endsWith('polo');
  const sports=collarStyle.endsWith('sports');
  const piping=config.pipingColor?fabric(config.pipingColor):undefined;
  const tipping=sports ? piping??fabric(new THREE.Color(config.collarColor).getHSL({h:0,s:0,l:0}).l>.5?'#142747':'#fafafa') : undefined;
  const stand = sports || shirt || polo || collarStyle === 'mandarin';
  const kurta=config.category===1&&config.uniform==='chudidhar';
  const senior=config.category===1&&config.ageGroup==='higher';
  const fitted=senior&&config.student==='girl';
  const chest = (fitted?.958:senior?1.03:1)* { slim: .89, regular: .94, relaxed: 1, athletic: .99 }[fitStyle];
  const waist = (fitted?.955:1)* { slim: .76, regular: .92, relaxed: .98, athletic: .8 }[fitStyle];
  const drape = (heavy ? .68 : sport ? 1.18 : 1) * (shirt ? .67 : 1);
  const open = sleeveStyle === 'sleeveless';
  const pit = .625;
  const neck = collarStyle === 'crew' ? .5 : .4375;
  const neckWidth = shirt ? .82 : .96;
  const surface = (face: number, s: number, v: number) => {
    const a = abs(s), arm = smoothstep(v, pit, 1);
    const edge = smoothstep(a, .53, 1);
    const top = smoothstep(v, .60, 1);
    const arc = sqrt(Math.max(0, 1 - (s / neck) ** 2));
    const dip = face < 0 ? .038 * arc : collarStyle === 'vneck'
      ? .51 * Math.max(0, 1 - a / neck) :  .25 * arc;
    const flare=1-smoothstep(v,0,.32);
    const width = waist + (shirt ? .088 : .055) * (1 - smoothstep(v, 0, .36))
      + (chest - waist) * smoothstep(v, .34, pit)
      + (kurta?1.22-waist-.055:fitted?.065:0)*flare;

    const shoulder = open ? .86 : raglan ? .48 : chest + .085;
    const x = lerp(width * s, s * neckWidth + Math.sign(s) * Math.max(0, a - neck) / (1 - neck) * (shoulder - neckWidth), arm);
    const ridge = 1.32 - .236 * s * s;
    // The longer back tail and front meet at the same height on the side seam.
    const turn = shirt ? .13 - (face < 0 ? .214 : .155) * (1 - a ** 3) : -.008 * (1 - a * a);
    const y = -1.42 + 2.74 * v - top * (dip + 1.32 - ridge)
      + turn * (1 - smoothstep(v, 0, shirt ? .32 : .15));
    const underarm = Math.max(0, (v - pit) / (1 - pit));
    const opening = .295 * sin(PI * underarm) ** .69;
    const depth = (.36 + .105 * smoothstep(v, .34, .72)) * sqrt(1 - s ** 4);
    // Round the shoulders about a shared ridge, independent of the neck cut.
    const drop = Math.max(0, ridge - y);
    const round = sqrt(1 - exp(-drop * (face > 0 ? 2.6 : 13)));
    const base = Math.hypot(depth * round, opening * edge);
    // Gravity folds, diagonal tension at the armholes and a turned hem.
    const phase = s * 12 + 1.3 * sin(4 * v + s * 3) + face;
    const folds = (.018 * sin(phase) + .005 * sin(phase * 2.12 + v * 4)
      + .015 * cos(9 * s - 3 * v)) * (.57 + .43 * edge) * (1 - smoothstep(v, .32, .82));
    const stress = v - .65 + .39 * (1 - a) + .018 * s;
    const creases = (.028 * bell(stress * 30) - .021 * bell((stress + .043) * 34)
      + .013 * sin(52 * stress) * bell(stress * 8)) * edge;
    const hem = .002 * bell((v - .012) * 85);
    const z = base + (drape * (folds + creases) + hem) * Math.min(1, base * 5);
    const lower=Math.max(0,1-v/.36);
    const dropLength=kurta?(senior?1.55:1.33)*lower**1.45:0;
    const split=kurta?.064*smoothstep(a,.92,1)*smoothstep(lower,.54,.92):0;
    const ease=(kurta?.122*flare:0)*sqrt(1-s**4);
    // Ease the senior uniform over the shoulder blades and taper towards the waist.
    const tailoring=fitted ? (1-s**4)*(.021*bell((v-.68)*6)-.012*bell((v-.37)*8)) : 0;
    return new THREE.Vector3(x, y-dropLength, face*(z+ease+split+tailoring));
  };

  const seam = (path: (u: number) => THREE.Vector3, material: THREE.Material, radius = .002) => {
    const points = Array.from({ length: 97 }, (_, i) => path(i / 96));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, radius, 5), material);
  };
  if(kurta){
    const scarf=fabric(config.bottomColor??'#243450');
    const edge=fabric(config.threadColor??config.bottomColor??'#243450');
    // A gathered U across the chest continuing over each shoulder.
    const drapeFront:Surface=(u,v)=>{
      const t=2*u-1, a=abs(t);
      const s=t*(.46+.29*v);
      const h=1-(.24+.13*v)*(1-a**2);
      const p=surface(1,s,h);
      p.z+=.044+.016*sin(v*7*PI+2*t);
      p.y+=.035*a**4;
      return p;
    };
    add(panel(96,32,drapeFront,1.5,.36),scarf).name='dupatta';
    for(const v of [.035,.965])seam(u=>drapeFront(u,v),edge,.006);
    for(const side of [-1,1]){
      const tail:Surface=(u,v)=>{
        const start=drapeFront(side>0?1:0,u);
        const t=smoothstep(v,0,.2);
        const p=surface(-1,side*(.46+.29*u),1-v);
        p.z-=.048+.023*sin(7*PI*u+3*v);
        p.y+=.035*(1-t);
        p.x+=side*.054*sin(PI*v);
        return p.lerp(start,1-smoothstep(v,0,.085));
      };
      add(panel(32,96,tail,.36,3.4,side>0),scarf);
      seam(u=>tail(u,.98),edge,.006);
      for(const face of [1,-1])seam(t=>surface(face,side*.994,.163*t),edge,.005);
    }
  }
  // Reuse a single recessed, stitched button on the placket and barrel cuffs.
  let fastener: { geometry: THREE.BufferGeometry; material: THREE.Material } | undefined;
  function shirtButton(point: THREE.Vector3, normal: THREE.Vector3) {
    if (!fastener) {
      const finish = config.buttonStyle === 'contrast' ? '#F26522'
        : config.buttonStyle === '3-button' ? '#1F2937' : '#0B1F3A';
      const profile = [[0,0],[.024,0],[.027,.003],[.027,.011],[.024,.014],[.021,.014],[.018,.01],[0,.01]];
      const disc = new THREE.LatheGeometry(profile.map(([x,y]) => new THREE.Vector2(x,y)), 24).rotateX(PI/2);
      const parts: THREE.BufferGeometry[] = [disc];
      for (const x of [-.006,.006]) {
        parts.push(new THREE.CapsuleGeometry(.002, .015, 3, 6).translate(x,0,.011));
      }
      for (const part of parts) {
        const color = new THREE.Color(part === disc ? finish : '#d6d2c8');
        const colors = new Float32Array(3 * part.attributes.position.count);
        for (let i=0; i<colors.length; i+=3) color.toArray(colors, i);
        part.setAttribute('color', new THREE.BufferAttribute(colors,3));
      }
      fastener = { geometry: mergeGeometries(parts), material: new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.32 }) };
      parts.forEach(part => part.dispose());
    }
    const button = add(fastener.geometry, fastener.material);
    button.position.copy(point);
    button.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal.normalize());
    button.scale.x = 1 / group.scale.x;
  }
  const surfaces: Partial<Record<PrintSide, THREE.BufferGeometry>> = {};
  const armPanels: Partial<Record<PrintSide, THREE.BufferGeometry[]>> = {};
  for (const face of [1, -1]) {
    add(panel(128, 128, (u, v) => surface(face, 2 * u - 1, v), 2, 2.74, face < 0), body).name='body'+face;
    if(bib){
      const apron:Surface=(u,v)=>{
        const x=2*u-1;
        const top=.735+.265*smoothstep(abs(x),.31,.66);
        const t=.19+(top-.19)*v;
        const p=surface(face,x*(1-.22*smoothstep(t,.56,.84)),t);
        p.z+=face*.009;
        return p;
      };
      add(panel(96,96,apron,2,2.74,face<0),bib);
      seam(u=>apron(u,1),piping??bib,.008);
      for(const v of [.205,.25])seam(u=>{const p=surface(face,u*2-1,v);p.z+=face*.009;return p},bib,.008);
    }
    for (const v of shirt ? [.002, .012] : [.023, .03]) seam(u => surface(face, 2 * u - 1, v), body);
    if (shirt && face < 0) {
      for (const v of [.836, .842]) seam(u => surface(face, 2*u-1, v + .047*(2*u-1)**2), body);
    }
    for (const side of [1, -1]) {
      const join = (u: number) => surface(face, side, pit + (1 - pit) * u);
      seam(join, open ? cuff : sleeve, open ? .016 : .004);
      if (open) continue;
      const barrel = shirt && sleeveStyle === 'full';
      const wrist = .875;
      const split = tipped ? (long ? .92 : .84) : 1;
      const arm: Surface = (u, t) => {
        const start = join(u);
        const h = 2 * u - 1, round = sqrt(1 - h * h);
        const r = barrel ? .18 : long ? .195 : shirt ? .28 : .265;
        const end = new THREE.Vector3(
          side * (chest + (long ? .51 : shirt ? .36 : .31) + h * r * (long ? .96 : .98)),
          (long ? -1.23 : shirt ? .11 : .19) + h * r * (long ? .28 : shirt ? .23 : .14),
          face * round * r + (long ? .145 : .015),
        );
        if (tipped) {
          const v=Math.max(0,(t-split)/(1-split));
          end.y=(long?-1.23:.19)+(long?.16:.104)*(1-v);
          if(t>=split){
            const angle=PI*u, rib=.0022*(1-cos(64*angle))*sin(PI*v);
            end.x=side*(chest+(long?.51:.31)-cos(angle)*(r*(long?.96:.98)+rib));
            end.z=face*sin(angle)*(r+rib)+(long?.145:.015);
            return end;
          }
          t/=split;
          end.x=side*(chest+(long?.51:.31)-cos(PI*u)*r*(long?.96:.98));
          end.z=face*sin(PI*u)*r+(long?.145:.015);
        }
        if (barrel) {
          // End the soft sleeve in a small gather against a straight, angled cuff.
          const lift = .23 * Math.min(1, (1-t)/(1-wrist));
          end.x -= side * .29 * lift;
          end.y += lift;
          if (t >= wrist) return end;
          t /= wrist;
          const gather = smoothstep(t,.69,.94) * (1-smoothstep(t,.94,1));
          end.x += side * .035 * h * gather;
          end.z += face * round * (.026 + .014*cos(8*PI*u)) * gather;
        }
        const p = start.lerp(end, t);
        const bend = sin(PI * t);
        const fold = .014 * sin(13 * u + t * 5 + side) + .007 * sin(22 * u + 9 * t)
          + (long ? .025 * sin(32 * t + u * 5) * bell((t - .63) * 5) : 0);
        p.x += side * bend * ((raglan ? .28 : .04) + .04 * h);
        p.y += bend * (.045 + .065 * h + (raglan ? .14 : 0));
        p.z += face * round * bend * (fold * drape + .036);
        return p;
      };
      const reverse = face * side > 0;
      if (barrel) {
        for (const t of [wrist, wrist+.011, .988, 1]) seam(u => arm(u,t), cuff, t===wrist ? .004 : .002);
        if (face > 0) {
          seam(t => arm(.71,lerp(wrist,1,t)), cuff, .003);
          const center = arm(.59,.938);
          const across = arm(.60,.938).sub(center);
          const down = arm(.59,.95).sub(center);
          shirtButton(center, down.cross(across).multiplyScalar(side));
        }
      } else if (!tipped) for (const t of [.91, .93]) seam(u => arm(u, t), cuff);
      const fabricPanel = panel(48, long ? 72 : 36, (u, v) => arm(u, v * split), 1, long ? 1.8 : .72, reverse);
      const armMesh: THREE.Mesh = add(fabricPanel, sleeve);
      armMesh.name='arm'+side+':'+face;
      if (barrel) {
        // Keep every triangle index stable for designs anchored to the sleeve.
        const count = 48 * 72 * 6;
        const edge = count * (reverse ? 1-wrist : wrist);
        fabricPanel.addGroup(0, edge, reverse ? 1 : 0);
        fabricPanel.addGroup(edge, count-edge, reverse ? 0 : 1);
        armMesh.material = [sleeve, cuff];
      }
      for (const shoulder of [true, false]) {
        const zone = side > 0 ? (shoulder ? 'leftShoulder' : 'leftSleeve')
          : (shoulder ? 'rightShoulder' : 'rightSleeve');
        const patch = fabricPanel.clone();
        const {position, uv} = patch.attributes;
        for (let i=0; i<position.count; i++) {
          const u = uv.getX(i), t = split * uv.getY(i) / (long ? 1.8 : .72);
          const along = t * (long ? 2.2 : 1);
          const across = Math.acos(2*u-1);
          uv.setXY(i, .5 - side*face*across/1.08, 1 - (along - (shoulder ? .025 : .395)) / (shoulder ? .36 : .43));
          position.setX(i, position.getX(i) + side*.004);
        }
        (armPanels[zone] ??= []).push(patch);
      }
      if (tipped) add(panel(192, 8, (u, v) => arm(u, lerp(split, 1, v)), 1, .14, reverse), cuff).name='cuff'+side+':'+face;
    }

    const band: Surface = (u, v) => {
      const p = surface(face, (2 * u - 1) * neck, 1);
      const scale = stand ? 1 - .07*v : 1 - .16*v;
      const notch = face > 0 ? smoothstep(abs(2*u-1),0,.25) : 1;
      const rise = sports ? .132*(.78+.22*notch) : shirt ? .13*(.83+.17*notch) : stand ? .137*notch : .034+.035*sin(PI*u);
      return new THREE.Vector3(p.x*scale, p.y+rise*v, p.z*scale);
    };
    if (collarStyle !== 'hood') {
      add(panel(128*neck, 12, band, 1, .14, face<0),collar).name='band'+face;
      seam(u=>band(u,.06),collar,.003);
      seam(u=>band(u,1),piping??collar,piping?.009:.004);

      if (shirt && face > 0 && config.buttonStyle !== 'concealed') {
        const along = band(.5,1).sub(band(.5,0));
        shirtButton(band(.5,.5), new THREE.Vector3(1,0,0).cross(along));
      }
    }
    if (face < 0) {
      const lining = fabric(config.innerColor);
      lining.color.multiplyScalar(.28);
      add(panel(128 * neck, 8, (u, v) => {
        const p = surface(face, (2 * u - 1) * neck, 1 - .055 * (1 - v));
        p.z += .007;
        return p;
      }, 1, .15), lining);
    }
    if (sports || polo || (shirt && collarStyle !== 'shirt-band')) {
      for (const side of [1,-1]) {
        // Use the actual top seam as the fold, with a tapered leaf at the placket.
        const flap:Surface = (u,v) => {
          const spread = sports || collarStyle === 'shirt-spread';
          const a=lerp(face>0 ? (spread ? .47 : .21) : 0, PI/2, u);
          const p=band(.5+.5*side*sin(a),1);
          const tip=face>0 ? (1-u)**4 : 0;
          const roll=.029*sin(PI*v);
          if (shirt || sports) {
            // Follow the shoulder ridge around to the back, rolling out over the stand.
            const s = .65*sin(a) + (spread ? .175 : .14)*tip;
            const depth = (face > 0 ? .235 : .122)*cos(a)**2 + (spread ? .158 : .224)*tip;
            const edge = new THREE.Vector3(
              side*(s*neckWidth + Math.max(0,s-neck)/(1-neck)*(chest+.085-neckWidth)),
              1.32-.236*s*s-depth+.027,
              face*(.465*sqrt((1-s**4)*(1-exp(-depth*(face>0 ? 2.6 : 13))))+.034*cos(a)),
            );
            p.lerp(edge,v);
            p.x+=side*roll*sin(a);
            p.y+=.006+roll;
            p.z+=face*(roll+.005)*cos(a);
            return p;
          }
          p.x+=side*((.155*sin(a)+.175*tip)*v+roll*sin(a));
          p.z+=face*(v*(face>0?.106:.171)+roll+.004)*cos(a);
          p.y+=.006-v*(.177+.132*tip+.025*cos(a))+.019*sin(PI*v);
          return p;
        };
        const reverse=side*face>0;
        const leaf=panel(40,sports?32:18,flap,.65,.24,reverse);
        const fold: THREE.Mesh=add(leaf,collar);
        fold.name='leaf'+face+':'+side;
        if(tipping){
          // Keep both stripes flush with the curved fold, including reverse-wound leaves.
          const bands=[0,22,25,27,30,32];
          for(let i=1;i<bands.length;i++){
            const start=reverse?32-bands[i]:bands[i-1];
            leaf.addGroup(start*240,(bands[i]-bands[i-1])*240,(i-1)%2);
          }
          fold.material=[collar,tipping];
        }else seam(u=>flap(u,.95),shirt ? collar : cuff,shirt ? .002 : .004);
        seam(u=>flap(u,1),piping??collar,piping?.009:.005);
        if(face>0) {
          seam(v=>flap(0,v),collar,.004);
          if (shirt) seam(v=>flap(.024,v*.95),collar);
        }
      }
    }
  }

  const front = (s: number, v: number, offset: number) => {
    const p = surface(1, s, v);
    p.z += offset;
    return p;
  };
  if (collarStyle === 'hood') {
    const metal=new THREE.MeshStandardMaterial({color:'#9da5af',metalness:.55,roughness:.36});
    const lining=fabric(config.innerColor);
    lining.color.multiplyScalar(.52);
    // Two mirrored hood halves run from the front zip around the neck to the back seam.
    for(const side of [-1,1]) {
      const neckPoint=(u:number)=>surface(u<.5?1:-1,side*neck*sin(PI*u),1);
      const rim=(u:number)=>{
        const a=PI*u;
        const p=neckPoint(u);
        const spread=sin(a);
        return new THREE.Vector3(
          side*(.59*spread+.1*sin(2*a)),
          p.y+.045+.235*smoothstep(u,0,.83)+.024*sin(3*a),
          .39*cos(a)-.21*u+.013);
      };
      const inside:Surface=(u,v)=>{
        const p=neckPoint(u).lerp(rim(u),v);
        p.y-=.045*sin(PI*v)*sin(PI*u);
        return p;
      };
      const outside:Surface=(u,v)=>{
        const p=rim(u);
        const a=PI*u;
        const back=smoothstep(u,.43,1);
        const end=neckPoint(u);
        end.x+=side*sin(a)*(.12+.21*back);
        end.y-=.83*back+.065*sin(a);
        end.z-=.173*smoothstep(u,.46,.78);
        end.z+=.027*(1-back);
        p.lerp(end,v);
        p.x+=side*sin(PI*v)*sin(a)*(.105+.035*cos(a*7));
        p.z+=sin(PI*v)*(.06*cos(a)-.086*back+.024*sin(7*a));
        p.y+=.04*sin(PI*v)*sin(5*a);
        return p;
      };
      add(panel(80,18,inside,1.65,.32,side>0),lining).name='hoodInside'+side;
      add(panel(80,40,outside,1.8,.92,side>0),collar).name='hoodOuter'+side;
      seam(u=>rim(u),collar,.017);
      seam(u=>outside(u,.07),collar,.005);
      seam(u=>outside(u,1),collar,.009);
      if(side>0) seam(v=>outside(1,v),collar,.006);
      const eye=outside(.077,.32);
      eye.z+=.014;
      add(new THREE.TorusGeometry(.021,.005,8,24),metal).position.copy(eye);
      const cord=(t:number)=>{
        const p=front(side*(.17+.022*sin(5*t)),1-(side===1?.275:.24)*t,.032);
        return p.lerp(eye,(1-t)**8);
      };
      seam(cord,collar,.012);
      add(new THREE.CylinderGeometry(.014,.014,.053,12),metal).position.copy(cord(1));
      seam(v=>front(side*.022,v,.014),collar,.009);
    }
    add(panel(6,128,(u,v)=>front((u-.5)*.028,v,.019),.03,2.6),metal);
    add(new THREE.BoxGeometry(.052,.094,.022),metal).position.copy(front(0,.984,.038));
  }
  const pockets=config.pocket ?? (pinafore||kurta?'none':undefined) ?? (collarStyle==='hood'?'pouch':shirt?'left':'none');
  if(pockets!=='none'){
    const cloth=config.pocketColor?fabric(config.pocketColor):body;
    const scale=config.pocketScale??1;
    for(const side of [-1,1]){
      if((pockets==='left'&&side<0)||(pockets==='right'&&side>0)) continue;
      const pouch=pockets==='pouch';
      const pocket:Surface=(u,v)=>{
        const depth=.015+.023*sin(PI*u)*sin(PI*v);
        if(pouch) return front(side*lerp(.035,(.8-.34*smoothstep(v,.35,1))*scale,u),.065+.31*v*scale,depth);
        const point=config.pocketShape==='point'?.033*(1-abs(2*u-1))*(1-v):0;
        return front(side*(.45+(u-.5)*.41*scale),.75-((1-v)*.144+point)*scale,depth);
      };
      add(panel(36,36,pocket,pouch?.63:.33,pouch?.84:.39,side<0),cloth).name='pocket'+side;
      for(const f of [.02,.98]) seam(v=>pocket(f,v),cloth,.004);
      for(const v of [.02,.94,1]) seam(u=>pocket(u,v),cloth,.004);
      if(!pouch&&config.pocketShape==='flap'){
        const flap:Surface=(u,v)=>{
          const p=pocket(u,.82+v*.21-.065*(1-abs(2*u-1))*(1-v));
          p.z+=.025;
          return p;
        };
        add(panel(24,8,flap,.33,.095,side<0),cloth).name='flap'+side;
        seam(u=>flap(u,.04),cloth,.004);
        const button=add(new THREE.SphereGeometry(.022,12,8),new THREE.MeshStandardMaterial({color:'#243247'}));
        button.position.copy(flap(.5,.45));
      }
    }
  }
  if (stand&&!pinafore) {
    const zip = collarStyle === 'zip-polo';
    const strip = (width: number, offset: number) => panel(12, shirt ? 128 : 36,
      (u, v) => front((u - .5) * width, shirt ? v : .698 + .302 * v,
        shirt ? offset * smoothstep(Math.min(u,1-u),0,.08) : offset), width, shirt ? 2.6 : .58);
    const placket = config.buttonStyle === 'concealed' ? collar : body;
    add(strip(.145, .012), placket);
    if (shirt) {
      for(const sign of [-1,1]) seam(v=>front(sign*.056,v,.013),placket,.002);
    }
    if (zip) {
      const metal = new THREE.MeshStandardMaterial({ color: '#b0bac7', metalness: .42 });
      add(strip(.022, .022), metal);
      add(new THREE.BoxGeometry(.044, .09, .02), metal).position.copy(front(0, .946, .04));
    } else {
      const count = config.buttonStyle === 'concealed' ? 0 : (shirt ? 5 : 0) + (config.buttonStyle === '3-button' ? 3 : 2);
      // The first shirt button is sewn into the stand above the placket.
      for (let i = shirt ? 1 : 0; i < count; i++) {
        const v = shirt ? .979 - i * .88 / (count - 1) : .925 - i * (count === 3 ? .09 : .14);
        if (shirt) {
          const across = front(.01,v,0).sub(front(-.01,v,0));
          const up = front(0,v+.005,0).sub(front(0,v-.005,0));
          shirtButton(front(0,v,.013),across.cross(up));
          continue;
        }
        const button = add(new THREE.CylinderGeometry(.03, .03, .015, 24),
          new THREE.MeshStandardMaterial({ color: config.buttonStyle === 'contrast' ? '#F26522' : '#102039', roughness: .35 }));
        button.position.copy(front(0, v, .026));
        button.rotation.x = PI / 2 - .36;
      }
    }
  }
  // Copy the torso grid so artwork follows the same folds at every fit.
  const printSurface = (face: number) => {
    const geometry = panel(128, 128, (u, v) => {
      const p = surface(face, 2 * u - 1, v);
      p.z += face * .003;
      return p;
    }, 1, 1, face < 0);
    const { position, uv } = geometry.attributes;
    const top = face < 0 ? .88 : stand ? .48 : collarStyle === 'vneck' ? .69 : .74;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, .5 + face * position.getX(i) * group.scale.x / 1.1,
        1 + (position.getY(i) - top) / 1.375);
    }
    return geometry;
  };
  for (const zone of Object.keys(armPanels) as PrintSide[]) {
    surfaces[zone] = mergeGeometries(armPanels[zone]!);
    armPanels[zone]!.forEach(g=>g.dispose());
  }
  return {...surfaces, front: printSurface(1), back: printSurface(-1)};
}
