"""Monta o jogador: esqueleto do X Bot (Mixamo) ajustado ao corpo do modelo gerado,
malha ligada aos ossos, regiões de cor (pele, camisa, bermuda, cabelo) e animações do pacote."""
import bpy, math, sys, os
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
bpy.ops.import_scene.gltf(filepath=os.environ['ESQUELETO'])  # modelo antigo: esqueleto + animações prontas
A = [o for o in scn.objects if o.type == 'ARMATURE'][0]
for o in [o for o in scn.objects if o.type != 'ARMATURE']: bpy.data.objects.remove(o)
# o modelo importado vem com a animação 'idle' tocando: durante a montagem o esqueleto tem que ficar na pose de repouso
if A.animation_data:
    A.animation_data.action = None
    for tr in A.animation_data.nla_tracks: tr.mute = True
for pb in A.pose.bones: pb.matrix_basis.identity()
bpy.context.view_layer.update()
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
B.animation_data_clear()
for pb in B.pose.bones: pb.matrix_basis.identity()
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
    # na pose A as mãos encostam no quadril: tronco e bermuda não podem seguir os ossos do braço (senão esticam como fitas)
    BRACO = [g.index for g in body.vertex_groups if any(k in g.name for k in ('Arm', 'Hand'))]
    tronco = 0
    from mathutils.geometry import intersect_point_line
    SEG = []
    for side in ('Left', 'Right'):
        nomes = [f'mixamorig:{side}{n}' for n in ('Arm', 'ForeArm', 'Hand')]
        pts = [B.matrix_world @ B.data.bones[n].head_local for n in nomes]
        h = B.data.bones[nomes[-1]]; d = (B.matrix_world @ h.tail_local) - pts[-1]
        pts.append(pts[-1] + d.normalized() * 0.19)
        SEG += [(pts[i], pts[i + 1]) for i in range(3)]
    def dbraco(c):
        m = 9
        for a_, b_ in SEG:
            p, t = intersect_point_line(c, a_, b_); t = min(max(t, 0), 1)
            m = min(m, (c - (a_ + (b_ - a_) * t)).length)
        return m
    R1, R2 = 0.055, 0.09
    for v in body.data.vertices:
        c = body.matrix_world @ v.co
        if c.z > 1.44: continue
        gs = [g for g in v.groups if g.group in BRACO and g.weight > 0]
        if not gs: continue
        d = dbraco(c)
        f = 0.0 if (abs(c.x) < 0.30 and c.z < 1.10 and d > 0.06) else 1.0
        if f >= 1: continue
        outros = [(g.group, g.weight) for g in v.groups if g.group not in BRACO and g.weight > 0]
        if not outros: outros = [(body.vertex_groups['mixamorig:Spine2' if c.z > 1.15 else 'mixamorig:Hips'].index, 1.0)]
        so = sum(w for _, w in outros); sa = sum(g.weight for g in gs)
        for g in gs: body.vertex_groups[g.group].add([v.index], g.weight / (sa + so) * f, 'REPLACE')
        for gi, w in outros: body.vertex_groups[gi].add([v.index], w / so * (1 - f * sa / (sa + so)), 'REPLACE')
        tronco += 1
    print('pontos do tronco soltos do braço', tronco)
    if os.environ.get('DIAG'):
        import collections; H=collections.Counter()
        for v in body.data.vertices:
            c = body.matrix_world @ v.co; d = dbraco(c)
            if d < 0.08:
                wa = sum(g.weight for g in v.groups if g.group in BRACO)
                H[(round(d,2), round(c.z,1), round(abs(c.x),1), wa > 0.5)] += 1
        for k in sorted(H): 
            if not k[3]: print('DIAG', k, H[k])
    # só o rosto/crânio fica preso à cabeça; o pescoço mantém os pesos automáticos (dobra suave entre tronco, pescoço e cabeça)
    HZ0, HZ1 = float(os.environ.get('CAB0', '1.592')), float(os.environ.get('CAB1', '1.625'))
    gH = body.vertex_groups['mixamorig:Head'].index; ncab = 0
    for v in body.data.vertices:
        c = body.matrix_world @ v.co
        if abs(c.x) > 0.2: continue
        fr = min(max((-c.y + 0.02) / 0.06, 0), 1)  # 0 atrás (nuca) .. 1 na frente (queixo)
        z0 = HZ0 - 0.012 * fr + float(os.environ.get('CAB_NUCA', '0')) * (1 - fr)  # atrás a cabeça começa na linha do cabelo
        if c.z < z0: continue
        t = min(max((c.z - z0) / (HZ1 - HZ0), 0), 1); t = t * t * (3 - 2 * t)
        velhos = [(g.group, g.weight) for g in v.groups if g.weight > 0]
        for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
        tot = sum(w for _, w in velhos) or 1
        for gi, w in velhos: body.vertex_groups[gi].add([v.index], w / tot * (1 - t), 'REPLACE')
        body.vertex_groups[gH].add([v.index], t + (1 - t) * sum(w for gi, w in velhos if gi == gH) / tot, 'ADD' if any(gi == gH for gi, _ in velhos) else 'REPLACE')
        ncab += 1
    # embaixo do queixo (área quase horizontal entre o pescoço e a ponta do queixo): divide pela distância à frente,
    # não pela altura -- perto do pescoço segue o pescoço, perto da ponta do queixo segue a cabeça (sem "papada" ao erguer a cabeça)
    if os.environ.get('PAPADA'):
        zl, zh, f0, f1 = [float(x) for x in os.environ['PAPADA'].split(',')]; npap = 0
        for v in body.data.vertices:
            c = body.matrix_world @ v.co; f = -c.y
            if not (zl < c.z < zh and f > f0 and abs(c.x) < 0.09): continue
            nz = (body.matrix_world.to_3x3() @ v.normal).z
            if c.z > zl + 0.025 and nz > -0.25: continue   # só a superfície virada para baixo (embaixo do queixo), não a bochecha
            t = min(max((f - f0) / (f1 - f0), 0), 1); t = t * t * (3 - 2 * t)
            gs = [(g.group, g.weight) for g in v.groups if g.weight > 0 and g.group != gH]
            if not gs: gs = [(body.vertex_groups['mixamorig:Neck'].index, 1.0)]
            tot = sum(w for _, w in gs)
            for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
            for gi, w in gs: body.vertex_groups[gi].add([v.index], w / tot * (1 - t), 'REPLACE')
            if t > 0: body.vertex_groups[gH].add([v.index], t, 'REPLACE')
            npap += 1
        print('embaixo do queixo: pontos', npap)
    print('cabeça rígida: pontos', ncab)
    # pontos sem peso (ou com peso total ~0) copiam os pesos do vizinho com peso mais próximo
    from mathutils import kdtree
    ok = [v for v in body.data.vertices if sum(g.weight for g in v.groups) > 0.01]
    kd = kdtree.KDTree(len(ok))
    for i, v in enumerate(ok): kd.insert(v.co, i)
    kd.balance()
    nfix = 0
    for v in body.data.vertices:
        if sum(g.weight for g in v.groups) > 0.01: continue
        _, i, _ = kd.find(v.co); src = ok[i]
        for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
        for g in src.groups: body.vertex_groups[g.group].add([v.index], g.weight, 'REPLACE')
        nfix += 1
    print('pontos sem peso corrigidos', nfix)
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
import bmesh
L0 = {e.index: e.calc_length() for e in body.data.edges} if False else None
co0 = [v.co.copy() for v in body.data.vertices]
mod = [m for m in body.modifiers if m.type == 'ARMATURE'][0]
bpy.ops.object.modifier_apply(modifier=mod.name)
# pele que ligava o braço ao tronco na pose A (a malha do Tripo vem "colada"): vira fita esticada na pose T -> sai
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
fora = []
for f in bm.faces:
    for e in f.edges:
        a_, b_ = e.verts; l1 = (a_.co - b_.co).length; l0 = (co0[a_.index] - co0[b_.index]).length
        if l1 > 0.02 and l1 > 1.8 * l0: fora.append(f); break
if os.environ.get('FITA'):  # só fitas bem compridas (mão grudada na coxa na pose A)
    lim = float(os.environ['FITA']); fora = []
    for f in bm.faces:
        for e in f.edges:
            a_, b_ = e.verts; l1 = (a_.co - b_.co).length; l0 = (co0[a_.index] - co0[b_.index]).length
            if l1 > lim and l1 > 3 * l0: fora.append(f); break
elif not os.environ.get('CORTA'): fora = []
print('faces esticadas removidas', len(fora))
vf = set(v for f in fora for v in f.verts)
bmesh.ops.delete(bm, geom=fora, context='FACES_ONLY')
# fecha os buracos que ficaram (lado do tronco que o braço cobria); a cor vem dos vizinhos
uvl = bm.loops.layers.uv.active
borda = [e for e in bm.edges if e.is_boundary and e.verts[0] in vf and e.verts[1] in vf] if fora else []
antes = set(bm.faces)
bmesh.ops.holes_fill(bm, edges=borda, sides=int(os.environ.get('LADOS_FURO', '80')))
novas = [f for f in bm.faces if f not in antes]
for f in novas:
    for lp in f.loops:
        viz = [l for l in lp.vert.link_loops if l.face not in novas]
        if viz and uvl: lp[uvl].uv = viz[0][uvl].uv.copy()
bmesh.ops.triangulate(bm, faces=novas)
print('buracos fechados', len(novas))
bm.to_mesh(body.data); bm.free()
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

# ---------- animações: as do modelo antigo, uma faixa (NLA) para cada ----------
if not A.animation_data: A.animation_data_create()
for tr in list(A.animation_data.nla_tracks): A.animation_data.nla_tracks.remove(tr)
for act in list(bpy.data.actions):
    tr = A.animation_data.nla_tracks.new(); tr.name = act.name
    st = tr.strips.new(act.name, int(act.frame_range[0]), act); st.name = act.name
    try: st.action_slot = act.slots[0]
    except Exception as e: print('slot', e)
A.animation_data.action = None
print('animações', [a.name for a in bpy.data.actions])
# ---------- exporta ----------
only([A, body])
for mt in body.data.materials:
    if mt and mt.use_nodes:
        for n in list(mt.node_tree.nodes):
            if n.type == 'NORMAL_MAP': mt.node_tree.nodes.remove(n)
if CFG.get('body'):  # texturas menores (1024) e em JPEG: o arquivo do jogo fica leve
    TX = CFG.get('tex', 2048)
    for im in bpy.data.images:
        if im.size[0] > TX: im.scale(TX, TX)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True,
    **({'export_image_format': 'JPEG', 'export_jpeg_quality': 93} if CFG.get('body') else {}),
    export_animation_mode='NLA_TRACKS', export_anim_single_armature=True,
    export_optimize_animation_size=True, export_force_sampling=True, export_frame_step=2)
print('OK', OUT)
