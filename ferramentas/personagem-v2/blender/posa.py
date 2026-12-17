import bpy,sys,numpy as np
glb,acao,fr,out=sys.argv[-4:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=glb)
A=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0];M=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
for t in A.animation_data.nla_tracks: t.mute=True
ac=bpy.data.actions[acao];A.animation_data.action=ac;f0,f1=ac.frame_range;fr=float(fr);fr=f0+(f1-f0)*fr if fr<=1 else fr;bpy.context.scene.frame_set(int(round(fr)))
dg=bpy.context.evaluated_depsgraph_get();me=M.evaluated_get(dg).to_mesh()
me.calc_loop_triangles()
P=np.array([M.matrix_world@v.co for v in me.vertices]);uvl=me.uv_layers.active.data
T=[];UV=np.zeros((len(me.vertices),2))
for t in me.loop_triangles:
    T.append(list(t.vertices))
    for l,v in zip(t.loops,t.vertices): UV[v]=uvl[l].uv
np.savez(out,P=P[:,[0,2,1]]*np.array([1,1,-1]),T=np.array(T),UV=UV)
print('ok',acao,[a.name for a in bpy.data.actions][:3])
