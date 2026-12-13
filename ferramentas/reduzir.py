"""Reduz os triângulos de um personagem já limpo (antes de montar o esqueleto), mantendo UV e textura."""
import bpy, sys
alvo=int(sys.argv[-3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-2])
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
import bmesh
bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(ob.data);bm.free()  # o .glb vem separado nas costuras da textura: une antes de reduzir (senão abre frestas)
n0=len(ob.data.polygons)
m=ob.modifiers.new('dec','DECIMATE');m.decimate_type='COLLAPSE';m.ratio=alvo/n0;m.use_collapse_triangulate=True
bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier='dec')
for p in ob.data.polygons:p.use_smooth=True
print('triângulos',n0,'->',len(ob.data.polygons))
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',use_selection=True)
