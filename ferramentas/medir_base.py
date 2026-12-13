"""Normaliza a base gerada (1,85 m, pés no chão, centrada, olhando para -Y) e mede as articulações pela forma do corpo."""
import bpy, sys, json, math
import numpy as np
from mathutils import Vector
src, out_glb, out_json = sys.argv[-3], sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
ob.parent = None
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P = np.array([v.co[:] for v in ob.data.vertices])
H = P[:, 2].max() - P[:, 2].min(); s = 1.85 / H
cx, cy = (P[:, 0].max() + P[:, 0].min()) / 2, (P[:, 1].max() + P[:, 1].min()) / 2
for v in ob.data.vertices:
    v.co = Vector(((v.co.x - cx) * s, (v.co.y - cy) * s, (v.co.z - P[:, 2].min()) * s))
P = np.array([v.co[:] for v in ob.data.vertices])
ob.name = 'Jogador'
def sl(z0, z1): return P[(P[:, 2] > z0) & (P[:, 2] < z1)]
# perfil: largura em x por altura
for z in np.arange(0.05, 1.86, 0.05):
    q = sl(z - .01, z + .01)
    if len(q): print(round(z, 2), 'x', round(q[:, 0].min(), 3), round(q[:, 0].max(), 3), 'y', round(q[:, 1].min(), 3), round(q[:, 1].max(), 3), len(q))
# mão: ponta mais lateral de cada lado
J = {}
for side, sg in (('L', 1), ('R', -1)):
    k = np.argmax(P[:, 0] * sg); J['tip' + side] = P[k].tolist()
print('pontas das mãos', J)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=True)
json.dump(J, open(out_json, 'w'))
