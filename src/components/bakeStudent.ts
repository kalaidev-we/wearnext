import * as THREE from 'three';

// Cross sections traced on the generated WearNext studio plate (1536 x 1024).
// Each row holds image y, left/right silhouette, depth radius and forward offset.
type Ring=[number,number,number,number,number?];
type Figure={head:Ring[],body:Ring[],arms:Ring[][],legs:Ring[][]};
const figures:Figure[]=[
  {
    head:[[151,298,315,9],[161,272,337,35],[184,256,355,49],[211,261,353,50],[232,267,345,43],[251,279,333,34],[262,297,319,16,18]],
    body:[[238,279,329,22],[266,270,328,29],[284,227,366,45],[305,212,381,55],[360,225,367,56],[441,229,373,51],[540,217,383,52],[565,218,381,51],[609,214,381,54],[624,217,378,49]],
    arms:[[[292,208,235,13],[326,191,230,24],[398,174,223,26],[410,189,220,17],[477,183,218,19],[562,189,214,14,12],[598,191,229,16,22],[638,197,223,12,26],[646,210,219,5,27]],
      [[292,350,375,12],[323,361,396,22],[403,369,416,26],[414,375,406,16],[470,378,411,18],[559,384,409,13,12],[591,361,413,17,24],[636,371,409,13,27],[645,381,395,6,28]]],
    legs:[[[558,222,303,47],[616,214,298,46],[705,208,292,43],[715,221,276,30],[758,220,268,23],[831,217,254,21],[917,222,252,16],[949,212,259,40,17],[976,204,258,45,20]],
      [[558,298,378,47],[618,296,379,45],[707,301,386,44],[716,319,374,29],[757,325,373,24],[837,339,383,21],[915,349,382,16],[949,339,395,40,17],[974,338,407,46,20]]]
  },{
    head:[[151,589,612,11],[166,564,633,31],[195,554,645,49],[223,556,641,49],[251,570,631,37],[264,593,615,16,15]],
    body:[[243,575,618,23],[274,565,625,27],[301,526,666,47],[364,535,659,53],[433,528,663,47],[452,532,661,46],[527,509,681,53],[629,486,692,61],[664,479,698,64],[678,529,666,54]],
    arms:[[[300,522,548,14],[332,509,541,20],[401,493,531,22],[414,502,530,15],[511,493,523,15],[577,486,509,13,20],[607,485,515,14,39],[642,501,512,6,44]],
      [[298,642,666,14],[340,654,685,19],[401,656,701,22],[414,662,690,15],[518,663,696,15],[576,675,697,12,20],[610,664,698,15,39],[641,669,682,6,44]]],
    legs:[[[658,525,583,30],[713,529,578,25],[765,531,575,23],[869,546,576,17],[909,547,579,16],[942,536,587,37,15],[968,529,588,42,21]],
      [[657,604,662,30],[714,612,660,25],[771,610,656,23],[866,615,647,17],[911,615,647,16],[942,610,657,37,15],[966,608,663,42,21]]]
  },{
    head:[[92,878,899,9],[105,849,928,34],[134,838,935,52],[167,843,933,51],[197,857,918,39],[210,878,898,16,17]],
    body:[[184,869,918,24],[229,848,945,33],[249,806,977,50],[331,817,971,59],[439,819,965,49],[554,805,981,58],[720,790,1005,71],[732,807,980,62]],
    arms:[[[244,807,832,17],[304,789,827,24],[380,779,821,24],[468,772,816,22],[477,778,811,16],[544,781,812,15,34],[577,784,818,14,57],[607,796,813,9,62]],
      [[242,946,972,16],[299,958,994,24],[393,963,1008,24],[463,970,1014,23],[475,975,1009,16],[536,978,1004,15,34],[577,969,1007,16,57],[615,978,994,8,62]]],
    legs:[[[701,821,885,34],[812,827,882,30],[899,828,880,27],[923,831,874,25],[953,827,887,43,18],[968,827,886,43,19]],
      [[700,900,972,35],[812,905,969,31],[901,912,966,27],[920,914,961,25],[952,906,965,43,18],[966,905,966,43,19]]]
  },{
    head:[[44,1225,1254,12],[58,1189,1278,42],[84,1169,1296,61],[118,1175,1291,60],[148,1192,1276,50],[166,1217,1252,27,17]],
    body:[[137,1209,1263,29],[176,1201,1266,34],[205,1148,1315,56],[271,1146,1319,65],[350,1150,1314,59],[418,1149,1319,54],[448,1145,1322,55],[517,1133,1331,63],[552,1139,1329,54]],
    arms:[[[207,1140,1167,17],[248,1118,1152,27],[325,1083,1146,32],[342,1099,1134,19],[416,1096,1130,20],[506,1092,1120,15,12],[548,1094,1139,19,29],[584,1109,1128,8,32]],
      [[206,1299,1326,16],[251,1315,1350,26],[322,1310,1366,31],[337,1328,1362,19],[411,1326,1367,21],[508,1325,1350,15,12],[545,1313,1353,19,29],[590,1323,1337,8,32]]],
    legs:[[[476,1145,1239,52],[550,1135,1232,48],[676,1139,1220,41],[805,1151,1220,36],[902,1157,1222,33],[925,1167,1214,26],[954,1149,1217,49,20],[970,1148,1215,47,23]],
      [[477,1230,1322,53],[548,1229,1329,48],[672,1243,1326,41],[803,1247,1319,37],[902,1248,1316,34],[925,1254,1305,26],[950,1250,1324,49,20],[964,1250,1324,46,22]]]
  }
];

function section(rings:Ring[],v:number){
  const y=THREE.MathUtils.lerp(rings[0][0],rings[rings.length-1][0],v);
  let i=1;
  while(i<rings.length-1&&rings[i][0]<y)i++;
  const a=rings[i-1],b=rings[i];
  const sample=(k:number)=>THREE.MathUtils.lerp(a[k]??0,b[k]??0,(y-a[0])/(b[0]-a[0]));
  return {y,center:(sample(1)+sample(2))/2,radius:(sample(2)-sample(1))/2,depth:sample(3),z:sample(4)};
}

const tiles=[[0,0,512,256],[0,256,512,768],[512,0,256,512],[768,0,256,512],[512,512,256,512],[768,512,256,512]];
export function bakeStudent(index:number,photo:Uint8ClampedArray){
  const f=figures[index],parts=[f.head,f.body,...f.arms,...f.legs];
  const group=new THREE.Group();
  const atlas=new Uint8ClampedArray(1024*1024*4);
  const origin=section(f.body,.4).center;
  group.name=['Junior boy','Junior girl','Senior girl','Senior boy'][index];
  const material=new THREE.MeshStandardMaterial({roughness:.84,side:THREE.DoubleSide});
  parts.forEach((rings,part)=>{
    const [x,y,w,h]=tiles[part];
    const rows=part===0?72:96, cols=part===0?96:64;
    const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let j=0;j<=rows;j++){
      const v=j/rows,s=section(rings,v);
      for(let i=0;i<=cols;i++){
        const u=i/cols,t=(u-.5)*2*Math.PI;
        const a=Math.sin(t),b=Math.cos(t);
        // Local relief for the bridge, eye sockets, cheeks and chin.
        const bump=(p:number,q:number,dx:number,dy:number)=>Math.exp(-(((Math.abs(a)-p)/dx)**2+((v-q)/dy)**2));
        const face=part===0&&b>0?.27*bump(0,.62,.16,.12)-.075*bump(.36,.51,.21,.07)+.08*bump(.52,.66,.27,.12)+.11*bump(0,.86,.45,.1):0;
        vertices.push(s.center-origin+s.radius*a,510-s.y,s.z+s.depth*(b+face));
        uv.push((x+3+u*(w-6))/1024,1-(y+3+v*(h-6))/1024);
        if(i&&j){
          const k=j*(cols+1)+i;
          indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
        }
      }
    }
    for(const j of [0,rows]){
      const base=j*(cols+1);
      for(let i=1;i<cols-1;i++)indices.push(base,base+i+(j?1:0),base+i+(j?0:1));
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);
    mesh.name=['Head','Uniform','Right arm','Left arm','Right leg','Left leg'][part];
    group.add(mesh);
    // Sample the visible half directly. Bake unseen surfaces from narrow cloth or hair strips.
    for(let j=0;j<h;j++){
      const v=THREE.MathUtils.clamp((j-3)/(h-6),0,1);
      const s=section(rings,v);
      for(let i=0;i<w;i++){
        const t=(THREE.MathUtils.clamp((i-3)/(w-6),0,1)-.5)*2*Math.PI;
        const rear=Math.cos(t)<0, lateral=Math.sin(t);
        const back=part===0?section(rings,.12+.13*v):s;
        const pixel=(q:typeof s,axis:number)=>4*(Math.round(q.y)*1536+Math.round(q.center+axis*Math.max(1,q.radius-2)));
        const front=pixel(s,lateral),other=pixel(back,part===1?-.45+.16*lateral:.62*lateral);
        const mix=rear?THREE.MathUtils.smoothstep(-Math.cos(t),0,.32):0;
        const start=4*((y+j)*1024+x+i);
        for(let k=0;k<3;k++)atlas[start+k]=THREE.MathUtils.lerp(photo[front+k],photo[other+k],mix);
        atlas[start+3]=255;
      }
    }
  });
  group.scale.setScalar(.003);
  return {group,atlas,material};
}
