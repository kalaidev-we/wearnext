import * as THREE from 'three';

const { PI, sin, cos, exp, abs } = Math;
const gaussian = (x: number, y: number) => exp(-x*x-y*y);
const { smoothstep, lerp } = THREE.MathUtils;

// Filter fine detail at the projected pixel footprint. All sampling is in
// object space so it stays still during rotation and needs no image resources.
export function skinMaterial(color?: string) {
  const mat = new THREE.MeshStandardMaterial({color:color??'#ffffff',vertexColors:!color,roughness:.59});
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 skinPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nskinPoint = position;');
    shader.fragmentShader = 'varying vec3 skinPoint;\n' + shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 qSkin = skinPoint * 26.0;
      float warmth = sin(qSkin.x + 1.3*sin(qSkin.y)) * cos(qSkin.z + 1.15*cos(qSkin.x));
      float poreFade = 1.0-smoothstep(.06,.36,length(fwidth(qSkin)));
      vec3 micro = sin(31.0*qSkin + 2.2*sin(19.0*qSkin.zyx)) * cos(21.0*qSkin.yzx);
      diffuseColor.rgb *= vec3(1.0) + warmth*vec3(.023,.012,.008) + .025*micro.z*poreFade;
      roughnessFactor += .025*warmth + .042*micro.x*poreFade;
      normal = normalize(normal + .034*poreFade*mat3(viewMatrix)*micro);`
    ).replace('#include <opaque_fragment>', `
      float glancing = 1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
      outgoingLight += diffuseColor.rgb*vec3(.078,.031,.016)*(.24+glancing*glancing);
      #include <opaque_fragment>`);
  };
  return mat;
}

function hairMaterial() {
  const mat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,side:THREE.DoubleSide});
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 hairUV;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nhairUV = uv;');
    shader.fragmentShader = 'varying vec2 hairUV;\n' + shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float across = 6.2831853*hairUV.x;
      float phase = 362.0*across + 2.2*sin(39.0*across+hairUV.y*6.0) + 1.3*sin(7.0*hairUV.y);
      float strand = (sin(phase)+.46*sin(phase*2.5))*(1.0-smoothstep(.8,4.0,fwidth(phase)));
      diffuseColor.rgb *= 1.0+.29*strand;
      roughnessFactor += .075*strand;
      vec3 dp = dFdx(vViewPosition)*dFdy(hairUV.y)-dFdy(vViewPosition)*dFdx(hairUV.y);
      normal = normalize(normal + .056*strand*dp/max(length(dp),.0000001));`);
  };
  return mat;
}

// Height, temple width, front and back depths, measured from the eye line.
const profile = [
  [-.52, .001, .284, .28], [-.5, .116, .353, .098], [-.43, .221, .384, -.101],
  [-.349, .291, .391, -.218], [-.22, .349, .395, -.351], [-.12, .385, .401, -.432],
  [.01, .39, .39, -.486], [.132, .393, .411, -.5], [.247, .399, .393, -.479],
  [.354, .377, .343, -.437], [.462, .31, .257, -.364], [.548, .207, .142, -.267],
  [.602, .088, .024, -.145], [.615, 0, -.062, -.062],
];

// Indexed, coloured surfaces keep the shading attached when the model rotates.
function surface(cols: number, rows: number, sample: (u: number, v: number, point: THREE.Vector3, tint: THREE.Color) => void) {
  const xyz = [], colors = [], faces = [], uv = [];
  const p = new THREE.Vector3(), c = new THREE.Color();
  for (let j=0;j<=rows;j++) {
    for (let i=0;i<=cols;i++) {
      sample(i/cols, j/rows, p, c);
      xyz.push(p.x,p.y,p.z);
      colors.push(c.r,c.g,c.b);
      uv.push(i/cols,j/rows);
      if (!i || !j) continue;
      const d = j*(cols+1)+i, a = d-cols-2;
      faces.push(a,a+1,d, a,d,d-1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(faces);
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function studentHead(skin: THREE.MeshStandardMaterial, girl: boolean, young: boolean) {
  const head = new THREE.Group();
  const complexion = skinMaterial();
  const hair = hairMaterial();
  const gloss = new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.22,clearcoat:.36,clearcoatRoughness:.16});
  const hairTint = new THREE.Color(girl ? '#251b19' : '#211b1b');
  const blush = new THREE.Color('#b95746'), brown = new THREE.Color('#5c3027');
  const lip = new THREE.Color(girl ? '#974a45' : '#974f43');
  const sclera = new THREE.Color('#e6dbd3'), iris = new THREE.Color('#71472c');
  const pupil = new THREE.Color('#151114'), light = new THREE.Color('#fef7da');
  const jaw = young ? (girl ? 1.052 : 1.021) : girl ? .966 : 1.016;
  // Portrait cues for the two front-facing juniors and the tilted senior pose.
  const eyeLine = young ? (girl ? -.021 : -.009) : .008;
  const eyeOffset = young ? (girl ? .161 : .156) : girl ? .151 : .154;
  const smileWidth = young ? (girl ? .158 : .137) : girl ? .146 : .133;
  const smileLift = young ? (girl ? .047 : .029) : girl ? .038 : .023;
  const cheekHeight = young && girl ? -.104 : -.125;
  function add(g: THREE.BufferGeometry, m: THREE.Material) {
    const mesh = new THREE.Mesh(g,m);
    mesh.castShadow = mesh.receiveShadow = true;
    head.add(mesh);
  }
  function skull(y: number) {
    let i = 1;
    while (i<profile.length-1 && profile[i][0]<y) i++;
    const a = profile[i-1], b = profile[i], t = (y-a[0])/(b[0]-a[0]);
    const prev=profile[Math.max(0,i-2)],next=profile[Math.min(profile.length-1,i+1)];
    const cubic = (axis:number) => {
      const incoming = (b[axis]-prev[axis])*(b[0]-a[0])/(b[0]-prev[0]);
      const outgoing = (next[axis]-a[axis])*(b[0]-a[0])/(next[0]-a[0]);
      return lerp(a[axis],b[axis],t*t*(3-2*t))+t*(1-t)*((1-t)*incoming-t*outgoing);
    };
    const radius = cubic(1)*(1+(jaw-1)*(1-smoothstep(y,-.24,.05)));
    return { radius, front:cubic(2), back:cubic(3) };
  }
  function face(x: number, y: number, tint?: THREE.Color) {
    const ax = abs(x), e = y-eyeLine, {radius, front, back} = skull(y);
    const round = Math.max(0, 1-(x/Math.max(.00001,radius))**2);
    const g = (cx:number,cy:number,w:number,h:number) => gaussian((ax-cx)/w,(e-cy)/h);
    const socket = g(eyeOffset+.005,0,.097,.066), cheek = g(.204,cheekHeight,.105,.103);
    const nostril = g(.042,-.18,.018,.009);
    const crease = e+(young?.281:.299)-smileLift*(ax/smileWidth)**2;
    const mouth = 1-smoothstep(ax,smileWidth*.64,smileWidth);
    const upper = mouth*gaussian(0,(crease-.016-.008*sin(65*ax))/.017);
    const lower = mouth*gaussian(0,(crease+.021)/.023);
    const z = (front+back)/2 + (front-back)/2 * round**.398;
    const relief = -(young?.036:.044)*socket + (young?.021:.029)*g(.145,.085,.129,.052)
      + (young ? .037 : .023)*cheek + .023*g(0,-.26,.112,.105)
      + .073*g(0,-.067,.045,.133) + (young ? .075 : .098)*g(0,-.144,.055,.049)
      + .048*g(.054,-.156,.031,.03) - .017*nostril
      + .015*upper + .019*lower - .011*mouth*gaussian(0,crease/.009)
      - .014*g(0,-.365,.094,.023) + .028*g(0,-.427,.107,.062);
    if (tint) {
      const browY = .083+(young&&!girl?.021:.033)*sin((ax-.065)*15)-.027*smoothstep(ax,.204,.28);
      const brow = smoothstep(ax,.061,.093)*(1-smoothstep(ax,.195,.292))*gaussian(0,(e-browY)/(girl?.015:.019));
      tint.copy(skin.color).lerp(blush,.22*cheek).lerp(brown,.32*socket+.85*nostril)
        .lerp(lip,.8*(upper+lower)).lerp(brown,mouth*gaussian(0,crease/.01))
        .lerp(hairTint,.96*brow);
    }
    return z+relief*smoothstep(round,0,.18);
  }
  add(surface(196,148,(u,v,p,c)=>{
    const y=lerp(-.52,.615,v), a=(u-.5)*2*PI, section=skull(y);
    const x=section.radius*sin(a);
    c.copy(skin.color);
    p.set(x,y,cos(a)>=0?face(x,y,c):(section.front+section.back+(section.front-section.back)*cos(a))/2);
  }),complexion);
  for (const s of [-1,1]) {
    // Sculpt the helix and concha in a single cupped ear.
    add(surface(36,16,(u,v,p,c)=>{
      const a=2*PI*u*s, rim=gaussian((v-.8)/.16,0);
      p.set(s*(.389+.065*v*sin(a)), -.071+.123*v*cos(a), -.017+.037*rim-.038*v*sin(a));
      c.copy(skin.color).lerp(brown,.48*(1-v));
    }),complexion);
    add(new THREE.SphereGeometry(1,20,14).scale(.062,.119,.041).translate(s*.388,-.071,-.047),skin);
    // Use a common outline for the cornea and both lid margins.
    function eye(u:number,v:number) {
      const f=2*u-1, r=Math.max(0,1-f*f)**.76, w=young?(girl?.085:.079):.077;
      const x=s*eyeOffset+w*f, y=eyeLine+.007*f*s+r*((young&&girl?.062:.055)*v-.024);
      return {x,y,r};
    }
    add(surface(68,26,(u,v,p,c)=>{
      const {x,y,r}=eye(u,v);
      const dx=x-s*eyeOffset, dy=y-eyeLine-.005;
      const dist=Math.hypot(dx,dy), theta=Math.atan2(dy,dx);
      const glint=gaussian((dx+.011)/.005,(dy-.009)/.004);
      const flecks=.17*sin(33*theta+dist*100)+.1*cos(17*theta);
      c.copy(iris).multiplyScalar(1+flecks-.32*smoothstep(dy,-.015,.018))
        .lerp(pupil,.82*smoothstep(dist,.024,.032)).lerp(sclera,smoothstep(dist,.03,.033))
        .lerp(pupil,1-smoothstep(dist,.014,.017)).lerp(light,glint)
        .lerp(brown,.29*smoothstep(v,.69,1)+.16*(1-r));
      p.set(x,y,face(x,y)+.004+.016*r*(1-(2*v-1)**2)+.003*gaussian(dist/.026,0));
    }),gloss);
    for (const top of [false,true]) {
      add(surface(44,9,(u,v,p,c)=>{
        const {x,y,r}=eye(u,top?1:0), t=top?v:1-v;
        const h=y+(top?.029:-.019)*r*t;
        const rim=.005*(1-t)+r*.006*sin(PI*t);
        p.set(x,h,face(x,h)+rim);
        c.copy(skin.color).lerp(brown,top?.37:.18)
          .lerp(hairTint,(top?.92:.32)*(1-smoothstep(t,.03,.28)))
          .lerp(skin.color,smoothstep(t,.48,1));
      }),complexion);
    }
  }
  // Sweep the hair from the temples and nape to the crown, varying the
  // direction, thickness and colour of locks along the parting.
  add(surface(224,54,(u,v,p,c)=>{
    const a=PI*(2*u-1), t=abs(a);
    const front=1-smoothstep(t,.82,1.53);
    const start=.017-.271*smoothstep(t,1.53,2.14)+front*(girl?(young?.235:.273):young?.192+.055*sin(3*a+.6):.213+.084*sin(3*a+.25))
      -.09*gaussian((t-1.36)/.094,0)+.012*sin(23*a);
    const h=sin(v*PI/2), y=lerp(start,.615,h);
    const b=a+(girl?.26:young?-.94:-.69)*h, k=skull(y);
    const lock=sin(26*a+2*sin(5*b))+ .4*sin(83*a+4*h);
    const root=smoothstep(v,0,.083);
    const volume=lerp(-.017,(girl?.033:.055)+.009*lock*(1-h**6)+(girl?0:(young?.031:.053)*front*sin(PI*v)),root);
    const radius=k.radius+volume*cos(v*PI/2);
    const z=(k.front+k.back)/2+((k.front-k.back)/2+volume*cos(v*PI/2))*cos(b);
    p.set(radius*sin(b),y+volume*h,z+.024*front*cos(v*PI/2)*root);
    c.copy(hairTint).multiplyScalar(1+.24*lock+.13*cos(95*a)+.19*sin(PI*v));
  }),hair);
  head.children[head.children.length-1].name='crown';
  if (girl) {
    // Gather the hair at the crown, with a curled junior tail and longer senior fall.
    if(young){
      add(surface(64,24,(u,v,p,c)=>{
        const a=2*PI*u, radius=.143*sin(PI*v);
        p.set(radius*cos(a),.515+.157*cos(PI*v),-.277+radius*sin(a));
        c.copy(hairTint).multiplyScalar(1+.23*cos(18*a));
      }),hair);
    }
    add(surface(96,48,(u,v,p,c)=>{
      const a=2*PI*u, r=(.021+.16*sin(PI*v)**.48)*(1+.044*sin(17*a+5*v));
      if(young){
        const curl=(1-v)**2;
        p.set(.064*sin(13*v)*curl+r*sin(a),-.55+1.10*v,
          -.59+.33*v**5+.049*cos(14*v)*curl+r*cos(a));
      }else p.set(.075*sin(v*5)+r*sin(a),-1.03+v*1.32,-.715+.34*v**5+.048*sin(8*v)+r*cos(a));
      c.copy(hairTint).multiplyScalar(1+.26*sin(24*a+2*v));
    }),hair);
    head.children[head.children.length-1].name='ponytail';
  }
  // At 10–12 the cranium is already near adult size relative to the shoulders.
  // At 17–18, longer legs and a taller neck bring the figure to ~7.5 heads.
  const scale=young?(girl?1.068:1.047):.923;
  head.scale.setScalar(scale);
  head.position.set(0,(young?1.555:1.617)+.52*scale,.022);
  head.rotation.y=young?0:girl?-.105:.038;
  head.rotation.z=young?(girl?.018:0):girl?.065:0;
  return head;
}
