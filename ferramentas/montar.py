"""Monta o jogador: esqueleto do X Bot (Mixamo) ajustado ao corpo do modelo gerado,
malha ligada aos ossos, regiões de cor (pele, camisa, bermuda, cabelo) e animações do pacote."""
import bpy, math, sys
from mathutils import Vector, Matrix

D = '/home/claude/modelos/'
ANIMS = {  # nome no jogo: arquivo do pacote
    'idle': 'offensive idle', 'run': 'jog forward', 'back': 'jog backward',
    'left': 'jog strafe left', 'right': 'jog strafe right',
    'header': 'header soccerball',
    'serve': 'soccer penalty kick',
}
OUT = sys.argv[-1]
import os, json
CFG = json.load(open(os.environ['CFG'])) if os.environ.get('CFG') else {}  # base nova: medidas do corpo (ver novo/medidas)

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def only(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

# ---------- esqueleto do X Bot ----------
bpy.ops.import_scene.fbx(filepath=D + 'xbot.fbx')
A = [o for o in scn.objects if o.type == 'ARMATURE'][0]
for o in [o for o in scn.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
A.name = 'Jogador'
M = A.matrix_world.copy(); Mi = M.inverted()

# ---------- malha do jogador ----------
if CFG.get('body'):
    bpy.ops.import_scene.gltf(filepath=CFG['body'])
    for o in list(scn.objects):
        if o.type == 'EMPTY': bpy.data.objects.remove(o)
else: bpy.ops.import_scene.fbx(filepath=D + 'jogador_mixamo.fbx')
body = [o for o in scn.objects if o.type == 'MESH'][0]; body.parent = None
only([body]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
body.name = 'Corpo'

# ---------- ajusta as articulações ao corpo (coordenadas do mundo, metros) ----------
SH_Z, HIP_Z, KNEE_Z, ANK_Z = CFG.get('sh_z', 1.425), CFG.get('hip_z', 0.88), CFG.get('knee_z', 0.44), CFG.get('ank_z', 0.08)
targets = CFG.get('targets', {'Hips': 0.92, 'Spine': 0.99, 'Spine1': 1.11, 'Spine2': 1.25, 'Neck': 1.52, 'Head': 1.60, 'HeadTop_End': 1.85})
ARM = [tuple(a) for a in CFG.get('arm', [('Shoulder', 0.05), ('Arm', 0.17), ('ForeArm', 0.426), ('Hand', 0.686)])]
LEG_X = CFG.get('leg_x', 0.09)
LEG = [('UpLeg', HIP_Z), ('Leg', KNEE_Z), ('Foot', ANK_Z)]
FS = 0.92  # mão um pouco menor

bpy.context.view_layer.objects.active = A
only([A]); bpy.ops.object.mode_set(mode='EDIT')
E = A.data.edit_bones
oldH = {b.name: M @ b.head for b in E}; oldT = {b.name: M @ b.tail for b in E}
newH = {}
for n, z in targets.items():
    p = oldH['mixamorig:' + n]; newH['mixamorig:' + n] = Vector((0, p.y, z))
for side, s in (('Left', 1), ('Right', -1)):
    for part, x in ARM:
        p = oldH[f'mixamorig:{side}{part}']; newH[f'mixamorig:{side}{part}'] = Vector((s * x, p.y, SH_Z + (0.005 if part == 'Shoulder' else 0)))
    for part, z in LEG:
        p = oldH[f'mixamorig:{side}{part}']; newH[f'mixamorig:{side}{part}'] = Vector((s * LEG_X, p.y, z))
    newH[f'mixamorig:{side}ToeBase'] = Vector((s * LEG_X, -0.06, 0.012))
    newH[f'mixamorig:{side}Toe_End'] = Vector((s * LEG_X, -0.15, 0.012))
    hand = f'mixamorig:{side}Hand'
    for n in oldH:  # dedos acompanham a mão
        if n.startswith(f'mixamorig:{side}Hand') and n != hand:
            newH[n] = newH[hand] + (oldH[n] - oldH[hand]) * FS
for b in E: b.use_connect = False
for b in E:
    h = newH.get(b.name, oldH[b.name])
    kids = [c for c in b.children if c.name in newH]
    pref = [c for c in kids if 'Spine' in c.name or 'Neck' in c.name or 'Head' in c.name or not ('Hand' in b.name and b.name.endswith('Hand'))]
    if b.name.endswith('Hips'): pref = [c for c in kids if 'Spine' in c.name]
    t = newH[pref[0].name] if pref and not b.name.endswith('Hand') else h + (oldT[b.name] - oldH[b.name]) * (FS if 'Hand' in b.name else 1)
    roll = b.roll
    b.head = Mi @ h; b.tail = Mi @ t; b.roll = roll
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- cópia temporária com os braços em pose de A, para ligar a malha ----------
ANG = math.radians(CFG.get('arm_ang', 28.7)); LANG = math.radians(CFG.get('leg_ang', 0))
B = A.copy(); B.data = A.data.copy(); scn.collection.objects.link(B)
def arm_rot(obj, side, ang, bone='Arm'):
    Mo = obj.matrix_world; P = Mo @ obj.data.bones[f'mixamorig:{side}{bone}'].head_local
    R = Matrix.Translation(P) @ Matrix.Rotation(ang, 4, 'Y') @ Matrix.Translation(-P)
    return Mo.inverted() @ R @ Mo
only([B]); bpy.ops.object.mode_set(mode='EDIT')
for side, s in (('Left', 1), ('Right', -1)):
    T = arm_rot(B, side, s * ANG)
    root = B.data.edit_bones[f'mixamorig:{side}Arm']
    for b in [root] + list(root.children_recursive): b.transform(T)
    if LANG:  # pernas abertas na base: a cópia abre as pernas igual, para ligar a malha
        T = arm_rot(B, side, -s * LANG, 'UpLeg'); root = B.data.edit_bones[f'mixamorig:{side}UpLeg']
        for b in [root] + list(root.children_recursive): b.transform(T)
bpy.ops.object.mode_set(mode='OBJECT')
if CFG.get('body'):
    # malha gerada (com textura) costuma ter pedaços soltos: os pesos saem de uma cópia "fechada" (remesh) e passam para a original
    if CFG.get('proxy'):  # pesos tirados de outra malha (a versão completa do mesmo corpo)
        _b = set(scn.objects); bpy.ops.import_scene.gltf(filepath=CFG['proxy'])
        for o in set(scn.objects) - _b:
            if o.type != 'MESH': bpy.data.objects.remove(o)
        prox = [o for o in set(scn.objects) - _b if o.name in scn.objects][0]; prox.parent = None
        only([prox]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    else:
        prox = body.copy(); prox.data = body.data.copy(); scn.collection.objects.link(prox)
    only([prox]); rm = prox.modifiers.new('rm', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.01
    bpy.ops.object.modifier_apply(modifier='rm')
    only([prox, B]); bpy.context.view_layer.objects.active = B
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for g in prox.vertex_groups: body.vertex_groups.new(name=g.name)
    only([body]); dt = body.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = prox
    dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
    dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
    bpy.ops.object.modifier_apply(modifier='dt')
    bpy.data.objects.remove(prox)
    mw0 = body.matrix_world.copy(); body.parent = B; body.matrix_parent_inverse = B.matrix_world.inverted()
    am = body.modifiers.new('Armature', 'ARMATURE'); am.object = B
    sem = sum(1 for v in body.data.vertices if not v.groups); print('vertices sem peso', sem)
else:
    only([body, B]); bpy.context.view_layer.objects.active = B
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('grupos', len(body.vertex_groups))
# levanta os braços de volta para a pose de T e grava a malha assim
only([B]); bpy.ops.object.mode_set(mode='POSE')
for side, s in (('Left', 1), ('Right', -1)):
    T = arm_rot(B, side, -s * ANG); pb = B.pose.bones[f'mixamorig:{side}Arm']
    pb.matrix = T @ pb.matrix
    if LANG:
        T = arm_rot(B, side, s * LANG, 'UpLeg'); pb = B.pose.bones[f'mixamorig:{side}UpLeg']; pb.matrix = T @ pb.matrix
bpy.context.view_layer.update(); bpy.ops.object.mode_set(mode='OBJECT')
only([body])
mod = [m for m in body.modifiers if m.type == 'ARMATURE'][0]
bpy.ops.object.modifier_apply(modifier=mod.name)
mw = body.matrix_world.copy(); body.parent = None; body.matrix_world = mw
bpy.data.objects.remove(B)
body.parent = A; body.matrix_parent_inverse = A.matrix_world.inverted()
m = body.modifiers.new('Armature', 'ARMATURE'); m.object = A

# ---------- regiões de cor ----------
TEX = bool(CFG.get('body'))  # base com textura: as regiões saem da cor da textura, no jogo
mats = {}
for n, c in ([] if TEX else [('Pele', (0.78, 0.52, 0.36)), ('Camisa', (1, 0.82, 0.25)), ('Bermuda', (0.1, 0.3, 0.85)), ('Cabelo', (0.08, 0.05, 0.03))]):
    mt = bpy.data.materials.new(n); mt.diffuse_color = (*c, 1)
    mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1)
    mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
    body.data.materials.append(mt); mats[n] = len(body.data.materials) - 1
for p in ([] if TEX else body.data.polygons):
    c = body.matrix_world @ p.center
    if c.z > 1.77 or (c.z > 1.64 and c.y > 0.02): k = 'Cabelo'
    elif 0.99 < c.z < 1.52 and abs(c.x) < 0.23 and not (c.z > 1.47 and abs(c.x) < 0.07 and c.y < 0): k = 'Camisa'
    elif 0.6 < c.z <= 0.99 and abs(c.x) < 0.3: k = 'Bermuda'
    else: k = 'Pele'
    p.material_index = mats[k]

# ---------- cabeça careca (forma alternativa): o volume do cabelo vai para o formato do crânio ----------
import numpy as np
C=Vector((0,-0.01,1.70));RX,RY,RZ=0.104,0.118,0.13
for _p in body.data.polygons: _p.use_smooth = True  # sombreamento suave (sem facetas)
only([body])
try: bpy.ops.mesh.customdata_custom_splitnormals_clear()  # o FBX traz normais 'quebradas' da redução: refaz suaves
except Exception as ex: print('normais', ex)
for _n in ('sharp_edge', 'sharp_face', 'custom_normal'):  # arestas marcadas como 'quebradas' no FBX separavam todos os vértices
    if _n in body.data.attributes: body.data.attributes.remove(body.data.attributes[_n])
body.shape_key_add(name='Basis');kc=body.shape_key_add(name='Careca',from_mix=False)
moved=0
for i,v in enumerate([] if TEX else body.data.vertices):
    p=v.co
    if not (p.z>1.665 or (p.z>1.62 and p.y>0.0)):continue
    d=p-C;e=(d.x/RX)**2+(d.y/RY)**2+(d.z/RZ)**2
    if e>1:kc.data[i].co=C+d/(e**0.5);moved+=1
print('careca: vertices ajustados',moved)

# ---------- animações ----------
A.animation_data_create()
for name, f in ANIMS.items():
    before = set(scn.objects); acts0 = set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=D + f'pack/{f}.fbx')
    act = [a for a in bpy.data.actions if a not in acts0][0]
    for o in set(scn.objects) - before: bpy.data.objects.remove(o, do_unlink=True)
    act.name = name
    fcs = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves if hasattr(act, 'layers') and act.layers else act.fcurves
    for fc in list(fcs):
        dp = fc.data_path
        if any(k in dp for k in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')): fcs.remove(fc); continue
        if 'location' in dp and 'Hips' not in dp: fcs.remove(fc); continue
        if 'Hips' in dp and 'location' in dp and fc.array_index in (0, 2):  # tira o deslocamento horizontal
            v0 = fc.keyframe_points[0].co[1]
            for kp in fc.keyframe_points: kp.co[1] = v0; kp.handle_left[1] = v0; kp.handle_right[1] = v0
    tr = A.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(act.frame_range[0]), act); st.name = name
    try: st.action_slot = act.slots[0]
    except Exception as e: print('slot', e)
    print('anim', name, act.frame_range[:])
A.animation_data.action = None

# ---------- jogadas próprias (pose a pose) ----------
sys.path.insert(0, D); import jogadas
for tr in A.animation_data.nla_tracks: tr.mute = True
for act in jogadas.build(A):
    tr = A.animation_data.nla_tracks.new(); tr.name = act.name; tr.mute = True
    st = tr.strips.new(act.name, int(act.frame_range[0]), act); st.name = act.name
    try: st.action_slot = act.slots[0]
    except Exception as e: print('slot', e)
    print('jogada', act.name, act.frame_range[:])

# ---------- confere: render de algumas poses ----------
scn.render.engine = 'BLENDER_WORKBENCH'
scn.display.shading.light = 'STUDIO'; scn.display.shading.color_type = 'MATERIAL'
scn.render.resolution_x, scn.render.resolution_y = 600, 600
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scn.collection.objects.link(cam)
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.4; scn.camera = cam
cam.location = (1.6, -4.5, 1.0); cam.rotation_euler = (math.radians(88), 0, math.radians(20))
for tr in A.animation_data.nla_tracks: tr.mute = True
def shot(label, act=None, frac=0.5):
    for tr in A.animation_data.nla_tracks: tr.mute = tr.name != act
    if act:
        a = bpy.data.actions[act]; scn.frame_set(int(a.frame_range[0] + (a.frame_range[1] - a.frame_range[0]) * frac))
    else: scn.frame_set(0)
    scn.render.filepath = f'/tmp/t/pose_{label}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image, ImageDraw
scn.render.resolution_x, scn.render.resolution_y = 300, 300
cam.data.ortho_scale = 2.7; cam.location = (3.6, -3.4, 1.0); cam.rotation_euler = (math.radians(90), 0, math.radians(47))
rows = []
for nm, keys in jogadas.ANIMS.items():
    row = []
    for fr, _ in keys:
        for tr in A.animation_data.nla_tracks: tr.mute = tr.name != nm
        scn.frame_set(fr); scn.render.filepath = '/tmp/t/k.png'; bpy.ops.render.render(write_still=True)
        im = Image.open('/tmp/t/k.png').convert('RGB'); ImageDraw.Draw(im).text((6, 6), f'{nm} f{fr}', fill='white'); row.append(im)
    rows.append(row)
WI = Image.new("RGB", (300 * max(len(r) for r in rows), 300 * len(rows)))
for r, row in enumerate(rows):
    for c, im in enumerate(row): WI.paste(im, (c * 300, r * 300))
WI.save('/tmp/t/jogadas.png')
for tr in A.animation_data.nla_tracks: tr.mute = False

# ---------- exporta ----------
bpy.data.objects.remove(cam)
only([A, body])
if CFG.get('body'):  # texturas menores (1024) e em JPEG: o arquivo do jogo fica leve
    TX = CFG.get('tex', 2048)
    for im in bpy.data.images:
        if im.size[0] > TX: im.scale(TX, TX)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
    **({'export_image_format': 'JPEG', 'export_jpeg_quality': 93} if CFG.get('body') else {}),
    export_animation_mode='NLA_TRACKS', export_anim_single_armature=True,
    export_optimize_animation_size=True, export_force_sampling=True, export_frame_step=2)
print('OK', OUT)
