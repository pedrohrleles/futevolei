"""Alisa relevos defeituosos do gerador (ex.: risco esculpido na sobrancelha). Só a profundidade (frente/trás) muda."""
import bpy,bmesh,sys,json,math
reg=json.loads(sys.argv[-3]);src,out=sys.argv[-2],sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
bm=bmesh.new();bm.from_mesh(ob.data)
for x,z,rx,rz in reg:
    for esc,it in((1.0,25),(1.4,10),(0.7,20)):
        sel=[v for v in bm.verts if v.co.y<0 and v.normal.y<-0.6 and ((v.co.x-x)/(rx*esc))**2+((v.co.z-z)/(rz*esc))**2<1]
        for _ in range(it):bmesh.ops.smooth_vert(bm,verts=sel,factor=.5,use_axis_x=False,use_axis_y=True,use_axis_z=False)
        print('alisados',len(sel))
bm.to_mesh(ob.data);bm.free()
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True)
