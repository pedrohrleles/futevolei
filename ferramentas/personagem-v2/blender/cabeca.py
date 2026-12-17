import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
A=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
for t in A.animation_data.nla_tracks: t.mute=True
H=A.pose.bones['mixamorig:Head'];HR=A.data.bones['mixamorig:Head']
for ac in [bpy.data.actions['idle']]:
    A.animation_data.action=ac;f0,f1=ac.frame_range;lin=[]
    fps=bpy.context.scene.render.fps
    for i in range(0,26):
        bpy.context.scene.frame_set(int(round(f0+i*0.1*fps)))
        M=A.matrix_world@H.matrix;R=A.matrix_world@HR.matrix_local
        # frente da cabeça = eixo que na pose de repouso aponta para a frente (-Y no Blender)
        fr0=R.to_3x3().inverted()@Vector((0,-1,0));fr=(M.to_3x3()@fr0).normalized()
        up=(M.to_3x3()@(R.to_3x3().inverted()@Vector((0,0,1)))).normalized()
        pitch=math.degrees(math.asin(max(-1,min(1,fr.z))));yaw=math.degrees(math.atan2(fr.x,-fr.y));roll=math.degrees(math.atan2(up.x,up.z))
        lin.append('%.1fs:%+.0f/%+.0f/%+.0f'%(i/10,pitch,yaw,roll))
    print(ac.name.ljust(8),' '.join(lin))
