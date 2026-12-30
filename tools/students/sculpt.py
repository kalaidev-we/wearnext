from base import *
import bpy,bmesh,struct
from math import *
work=Path(".work")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
def mesh(name,p,f,sub=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata(p,[],f)
    ob=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    if sub:
        mod=ob.modifiers.new("Surface","SUBSURF")
        mod.levels=sub
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.calc_loop_triangles()
    a=np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",a)
    b=np.empty(len(ob.data.loop_triangles)*3,dtype=np.int32)
    ob.data.loop_triangles.foreach_get("vertices",b)
    return a.reshape(-1,3),b.reshape(-1,3)
def grid(name,n,m,fn):
    p=[];f=[]
    for j in range(m+1):
        for i in range(n):
            p.append(fn(2*pi*i/n,j/m))
            if j:
                a=j*n+i;b=j*n+(i+1)%n
                f.append((a-n,b-n,b,a))
    return mesh(name,p,f)
def extracted(name,a,mask,sub):
    keep=[f for f in faces["body"] if all(mask[i] for i in f)]
    ids=np.unique(keep)
    return mesh(name,a[ids].tolist(),np.searchsorted(ids,keep).tolist(),sub)
def normal(x):return x/np.linalg.norm(x)
def export(i):
    female=i in [1,2]
    junior=i<2
    a=make(female,junior)
    def joint(k):return a[np.unique(faces['joint-'+k])].mean(0)
    eye=joint('r-eye')
    neck=joint('neck')
    eyeY=2.125 if junior else 2.075
    unit=(.586 if junior else .542)/(a[np.unique(faces['body']),1].max()-eye[1])
    sc=unit if junior else unit*.974
    head,face=extracted('Face',a,a[:,1]>neck[1]+.085,2)
    head[:,0]*=sc
    head[:,1]=(head[:,1]-eye[1])*unit+eyeY
    head[:,2]=(head[:,2]-joint('head')[2])*unit+.022
    # Blend the base of the mesh into the collar stand.
    blend=np.clip((1.76-head[:,1])/.22,0,1)*np.clip((.36-head[:,2])/.17,0,1)
    head[:,0]*=1-.46*blend
    head[:,2]*=1-.55*blend
    parts=[(0,head,face)]
    from mathutils.bvhtree import BVHTree
    scalp=BVHTree.FromPolygons(head.tolist(),face.tolist(),all_triangles=True)
    for s in [-1,1]:
        mid=(s*abs(eye[0])*sc,eyeY,(eye[2]-joint('head')[2])*unit+.022)
        radius=.169*unit
        parts.append((1,*grid("Cornea",48,24,lambda u,v:(mid[0]+radius*cos(u)*sin(v*pi),mid[1]+radius*cos(v*pi),mid[2]+radius*sin(u)*sin(v*pi)))))
    top=eyeY+.586 if junior else eyeY+.542
    def hair(u,v):
        front=max(0,cos(u))
        hairline=eyeY+.318*front**1.55-.255*max(0,-cos(u))+.008+.016*sin(4*u)+.009*sin(17*u)
        if not female:hairline-=.071*front*sin(2*u+.8)+.028*front
        # Wrap locks around the crown using the actual head surface as the inner limit.
        h=hairline+(top-hairline)*sin(v*pi/2)
        phi=u+(.22 if female else -.97)*v
        w=(.446 if junior else .4)
        z=(.54 if junior else .49)
        r=sqrt(max(.001,1-((h-eyeY-.049)/(top-eyeY-.049))**2))
        tuft=.035+.009*sin(39*u+v*6)+.005*sin(103*u+v*5)
        if not female:tuft+=.05*front*(.7+.3*sin(10*u+v*2))
        R=r*(1+tuft*2)*min(1,(1-v)*32)
        # Ray project the cap from inside the skull, then add combed lock ridges.
        d=normal(np.array([w*R*sin(phi),h-eyeY-.045,z*R*cos(phi)]))
        orig=np.array([0,eyeY+.045,0])
        hit=scalp.ray_cast(orig,d)[0]
        if hit is None:hit=orig+d*.48
        offset=(.007+tuft*(1-v**4)+.026*v+.018*front*sin(11*u+2*v)*sin(pi*v))*min(1,v*32)
        return tuple(np.array(hit)+offset*d)
    parts.append((2,*grid("Hair",192,80,hair)))
    # Raised, swept sections follow the scalp. Taper each lock at both ends.
    for j in range(54):
        seed=j*2*pi/54
        def lock(a,t):
            v=.012+.81*t
            u=seed+.04*sin(5*t+seed*21)
            p=np.array(hair(u,v))
            r=(.009 if female else .014)*sin(pi*t)**.65
            p+=r*np.array([cos(a),sin(a),cos(a+seed)])
            return tuple(p)
        parts.append((2,*grid("Combed strands",6,24,lock)))
    if female:
        def tail(u,v):
            r=.134*sin(pi*v)**.5*(1+.085*sin(23*u+v*6))
            return ((-.36 if junior else .35)*sin(v*2.25)+.052*sin(6*v)+r*sin(u),eyeY+(.48 if junior else .34)-v*(1.13 if junior else 1.45),-.25-.42*sin(pi*v*.68)+r*cos(u))
        parts.append((2,*grid("Ponytail",96,72,tail)))
    # Straighten the relaxed arm about the elbow and wrist. Preserve individual fingers.
    el=joint('r-elbow');wr=joint('r-hand');sh=joint('r-shoulder')
    sel=(a[:,0]<el[0]*.79)&(a[:,1]>wr[1]-2)&(a[:,1]<el[1]+.8)
    arm,af=extracted('Arm',a,sel,3)
    axis=normal(wr-el)
    side=normal(np.cross(axis,[0,0,1]))
    second=normal(np.cross(side,axis))
    d=arm-el
    length=np.linalg.norm(wr-el)
    t=(d@axis)/length
    X=(d@side)*(.93/length)
    Z=(d@second)*(.93/length)
    # Extend the upper arm under the sleeve without distorting the fingers.
    Y=-.36-t*.97+np.maximum(-t,0)*1.16
    upper=np.clip(-t*2,0,1)
    X*=1-.25*upper
    X*=1-.32*np.clip((t-1.12)/.44,0,1)
    Z*=1-.25*upper
    # Reorient the palm toward the thigh.
    angle=np.clip((t-.36)/.7,0,1)*.54
    arm=np.column_stack([X*np.cos(angle)+Z*np.sin(angle),Y,-X*np.sin(angle)+Z*np.cos(angle)+.14*np.clip(t,0,1)])
    # Bridge the elbow to a round sleeve opening at the same shoulder height.
    q=arm[:,1];ramp=np.clip((q+.54)/.24,0,1)
    arm[:,2]-=ramp*(.105+.18*(q+.3))
    arm[:,0]*=1.12
    arm[:,1]=np.where(q>-.47,-.47+np.minimum(1.05,(q+.47)*2.6),q)
    parts.append((3,arm,af))
    knee=joint('r-knee');ankle=joint('r-ankle')
    leg,lf=extracted("Leg",a,(a[:,0]<0)&(a[:,1]<knee[1]+1.94)&(a[:,1]>ankle[1]-.11),2)
    t=(leg[:,1]-ankle[1])/(knee[1]-ankle[1])
    leg[:,0]=(leg[:,0]-ankle[0]-(knee[0]-ankle[0])*t)*.425
    leg[:,1]=-4.65+1.63*t
    leg[:,2]=(leg[:,2]-ankle[2]-(knee[2]-ankle[2])*t)*.425
    parts.append((4,leg,lf))
    with open(work/f'{i}.raw','wb') as out:
        for kind,p,f in parts:
            out.write(struct.pack('<III',kind,len(p),f.size))
            out.write(np.asarray(p,'<f4').tobytes());out.write(np.asarray(f,'<i4').tobytes())
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
for i in range(4):export(i)
