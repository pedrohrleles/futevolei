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
import os
if os.environ.get('CABECA'):  # rosto com mais detalhe: os pontos da cabeça custam mais para sumir
    z0=float(os.environ['CABECA']);B0=float(os.environ.get('B0','0.01'));g=ob.vertex_groups.new(name='cabeca')
    mw=ob.matrix_world
    for v in ob.data.vertices:
        z=(mw@v.co).z;g.add([v.index],min(max((z-z0)/0.06,0),1)*(1-B0)+B0,'REPLACE')
    m.vertex_group='cabeca';m.invert_vertex_group=True;m.vertex_group_factor=float(os.environ.get('FATOR','20'))
bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier='dec')
for p in ob.data.polygons:p.use_smooth=True
print('triângulos',n0,'->',len(ob.data.polygons))
mw=ob.matrix_world;print('na cabeça',sum(1 for p in ob.data.polygons if (mw@p.center).z>1.55))
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',use_selection=True)
