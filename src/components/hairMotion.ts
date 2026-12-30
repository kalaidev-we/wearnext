import * as THREE from 'three';

// Damped angular spring driven by changes in turntable velocity.
export function hairMotion(model:THREE.Group){
  const locks=[ 'crown','ponytail' ].flatMap(name=>{
    const mesh=model.getObjectByName(name);
    if(!(mesh instanceof THREE.Mesh))return [];
    const g:THREE.BufferGeometry=mesh.geometry;
    const p=g.getAttribute('position'),uv=g.getAttribute('uv');
    const tail=name==='ponytail';
    const weights=Float32Array.from({length:p.count},(_,i)=>{
      const v=uv.getY(i);
      return tail?(1-v)**2:.042*Math.sin(Math.PI*v)**2;
    });
    return [{p,g,weights,rest:p.clone()}];
  });
  let angle=0,last=0,velocity=0,bend=0,speed=0;
  return (yaw:number,now:number)=>{
    if(!last){angle=yaw;last=now;return false}
    const dt=THREE.MathUtils.clamp((now-last)/1000,.001,.04);
    const turn=THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle))/dt,-5,5);
    angle=yaw;last=now;
    velocity-=.22*(turn-speed);speed=turn;
    if(Math.abs(velocity)+Math.abs(bend)<.0001&&bend===0)return false;
    for(let i=0;i<4;i++){
      velocity-=(72*Math.sin(bend)+8*velocity)*dt/4;
      bend=THREE.MathUtils.clamp(bend+velocity*dt/4,-.24,.24);
    }
    if(Math.abs(velocity)+Math.abs(bend)<.0001)velocity=bend=0;
    for(const {p,g,weights,rest} of locks){
      for(let i=0;i<p.count;i++){
        p.setX(i,rest.getX(i)+weights[i]*Math.sin(bend));
        p.setY(i,rest.getY(i)+weights[i]*(1-Math.cos(bend)));
      }
      p.needsUpdate=true;
      g.computeVertexNormals();
    }
    return true;
  };
}
