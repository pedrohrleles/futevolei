"""Torcedor: o corpo do jogador em duas poses (sentado e comemorando), reduzido a poucos triângulos,
com as regiões (pele, camisa, bermuda, cabelo) marcadas nas cores dos vértices para o jogo colorir cada um."""
import bpy, sys
from mathutils import Vector, Matrix

ALVO = int(sys.argv[-2]); OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene; vl = bpy.context.view_layer
bpy.ops.import_scene.gltf(filepath='/home/claude/modelos/jogador.glb')
A = [o for o in scn.objects if o.type == 'ARMATURE'][0]
body = [o for o in scn.objects if o.type == 'MESH'][0]
if A.animation_data:
    for t in A.animation_data.nla_tracks: t.mute = True
    A.animation_data.action = None
W3i = A.matrix_world.to_3x3().inverted()
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); vl.objects.active = body
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.object.mode_set(mode='OBJECT')
tris0 = sum(len(p.vertices) - 2 for p in body.data.polygons)
dec = body.modifiers.new('d', 'DECIMATE'); dec.ratio = ALVO / tris0
while body.modifiers[0] != dec: bpy.ops.object.modifier_move_up(modifier='d')
for pb in A.pose.bones: pb.rotation_mode = 'QUATERNION'

def aim(pb, dw):
    d = (W3i @ Vector(dw)).normalized()
    pb.rotation_quaternion = (1, 0, 0, 0); vl.update()
    Mc = pb.matrix.copy(); y = Mc.col[1].xyz.normalized()
    R = y.rotation_difference(d).to_matrix().to_4x4(); h = Mc.translation
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ Mc; vl.update()

ORDER = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']
def mir(v): return (-v[0], v[1], v[2])
def both(**kw):
    out = {}
    for k, v in kw.items(): out['Left' + k] = v; out['Right' + k] = mir(v)
    return out
POSES = {
    # sentado, tronco levemente para frente, mãos sobre os joelhos (o jogador olha para -Y)
    'sentado': {'Hips': (0, 0, 1), 'Spine': (0, -0.12, 1), 'Spine1': (0, -0.1, 1), 'Spine2': (0, -0.08, 1), 'Neck': (0, -0.1, 1), 'Head': (0, -0.05, 1),
                **both(UpLeg=(0.12, -1, -0.08), Leg=(0.02, 0.1, -1), Foot=(0, -0.66, -0.75),
                       Arm=(0.25, -0.45, -0.86), ForeArm=(0.05, -0.95, -0.3), Hand=(0.05, -0.95, -0.3))},
    # em pé comemorando, braços para cima em V
    'torcendo': {'Hips': (0, 0, 1), 'Spine': (0, 0.05, 1), 'Spine1': (0, 0.05, 1), 'Spine2': (0, 0.05, 1), 'Neck': (0, 0.1, 1), 'Head': (0, 0.2, 0.98),
                 **both(UpLeg=(0.06, -0.05, -1), Leg=(0, 0.05, -1), Foot=(0, -0.66, -0.75),
                        Arm=(0.45, -0.1, 0.89), ForeArm=(0.3, -0.1, 0.95), Hand=(0.3, -0.1, 0.95))},
    # agachado, pronto para pular (ou no meio do levantar): joelhos dobrados, tronco à frente, braços para trás
    'agachado': {'Hips': (0, 0, 1), 'Spine': (0, -0.3, 0.95), 'Spine1': (0, -0.2, 1), 'Spine2': (0, -0.1, 1), 'Neck': (0, -0.05, 1), 'Head': (0, -0.1, 1),
                 **both(UpLeg=(0.1, -0.62, -0.78), Leg=(0.02, 0.5, -0.87), Foot=(0, -0.66, -0.75),
                        Arm=(0.22, 0.3, -0.93), ForeArm=(0.08, -0.35, -0.93), Hand=(0.08, -0.35, -0.93))},
}
REG = {'Pele': (1, 0, 0, 1), 'Camisa': (0, 1, 0, 1), 'Bermuda': (0, 0, 1, 1), 'Cabelo': (0, 0, 0, 1)}
made = []
for nome, pose in POSES.items():
    for pb in A.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    vl.update()
    for n in ORDER:
        if 'mixamorig:' + n in A.pose.bones and n in pose: aim(A.pose.bones['mixamorig:' + n], pose[n])
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(body.evaluated_get(dg), depsgraph=dg)
    ob = bpy.data.objects.new(nome, me); scn.collection.objects.link(ob); ob.matrix_world = body.matrix_world.copy()
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); vl.objects.active = ob
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for p in me.polygons: p.use_smooth = False   # faces planas: a ordem dos vértices sai igual nas duas poses
    # origem: quadril no centro, pés no chão
    hips = A.matrix_world @ A.pose.bones['mixamorig:Hips'].head
    zmin = min((ob.matrix_world @ v.co).z for v in me.vertices)
    for v in me.vertices: v.co -= Vector((hips.x, hips.y, zmin))
    # regiões nas cores dos vértices
    ca = me.color_attributes.new('Regiao', 'FLOAT_COLOR', 'CORNER')
    names = [m.name.split('.')[0] for m in me.materials]
    for p in me.polygons:
        c = REG.get(names[p.material_index] if p.material_index < len(names) else 'Pele', (1, 0, 0, 1))
        for li in p.loop_indices: ca.data[li].color = c
    me.color_attributes.active_color = ca
    for mm in list(me.materials): pass
    print(nome, 'triângulos', sum(len(p.vertices) - 2 for p in me.polygons), 'altura', round(max(v.co.z for v in me.vertices), 2))
    made.append(ob)
# a pose em pé vira um dado extra (_POSUP) de cada vértice do modelo sentado
sit, up, cr = made
assert len(sit.data.vertices) == len(cr.data.vertices)
at2 = sit.data.attributes.new('_POSCR', 'FLOAT_VECTOR', 'POINT')
for i, v in enumerate(cr.data.vertices): at2.data[i].vector = (v.co.x, v.co.z, -v.co.y)
assert len(sit.data.vertices) == len(up.data.vertices), 'poses com malhas diferentes'
assert [p.material_index for p in sit.data.polygons] == [p.material_index for p in up.data.polygons], 'faces fora de ordem'
at = sit.data.attributes.new('_POSUP', 'FLOAT_VECTOR', 'POINT')
for i, v in enumerate(up.data.vertices): at.data[i].vector = (v.co.x, v.co.z, -v.co.y)  # já no eixo do glTF (y para cima)
print('vértices', len(sit.data.vertices))
for o in list(scn.objects):
    if o is not sit: bpy.data.objects.remove(o, do_unlink=True)
sit.data.materials.clear(); sit.name = 'torcedor'
bpy.ops.object.select_all(action='DESELECT'); sit.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_attributes=True)
print('OK')
