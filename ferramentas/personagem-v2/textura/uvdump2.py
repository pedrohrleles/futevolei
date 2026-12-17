import bpy,sys,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=sys.argv[-2])
T=[]
for ob in [o for o in bpy.context.scene.objects if o.type=='MESH']:
  me=ob.data;me.calc_loop_triangles();uv=me.uv_layers.active.data;M=ob.matrix_world
  for t in me.loop_triangles:
    T.append([c for l in t.loops for c in uv[l].uv]+[c for v in t.vertices for c in (M@me.vertices[v].co)[:]])
np.save(sys.argv[-1],np.array(T,np.float32));print('tris',len(T))
