import bpy
from pathlib import Path
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
groups=[]
for i,n in enumerate(['Junior-boy','Junior-girl','Senior-girl','Senior-boy']):
    bpy.ops.import_scene.gltf(filepath=str(Path('exports/student-meshes/'+n+'.glb').resolve()))
    group=bpy.data.objects.new('Rig',None)
    bpy.context.collection.objects.link(group)
    for o in bpy.context.selected_objects:
        if not o.parent:o.parent=group
    group.location.x=(i-1.5)*1.37
    groups.append(group)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.76,.8,.86,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.8
for p,e in [((-3,-4,5),460),((3,1,4),350)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object
    l.data.energy=e
    l.data.size=4
    l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.51))
scene.render.resolution_x=1440
scene.render.resolution_y=888
scene.render.resolution_percentage=100
bpy.ops.object.camera_add(location=(0,-8,0))
cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=5.5
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
for name,angle in [('front',0),('angle',.93)]:
    for group in groups:group.rotation_euler.z=angle
    scene.render.filepath=str(Path('.work/'+name+'.png').resolve())
    bpy.ops.render.render(write_still=True)
