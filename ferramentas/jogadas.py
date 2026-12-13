"""Animações próprias das jogadas de futevôlei, feitas pose a pose sobre o esqueleto do jogador.
Direções no espaço do mundo do Blender: o jogador olha para -Y, +X é o lado ESQUERDO dele, +Z é para cima.
Cada pose diz para onde cada osso aponta (da articulação para a ponta)."""
import bpy
from mathutils import Vector, Matrix

ORDER = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
         'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand',
         'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']
FOOT = (0, -0.66, -0.75)

def mirror(d): return (-d[0], d[1], d[2])
def both(arm=None, fore=None, up=None, leg=None, foot=None):
    """Mesma posição dos dois lados (os vetores são do lado esquerdo; o direito é espelhado)."""
    p = {}
    for part, v in (('Arm', arm), ('ForeArm', fore), ('UpLeg', up), ('Leg', leg), ('Foot', foot)):
        if v is None: continue
        p['Left' + part] = v; p['Right' + part] = mirror(v)
    if fore: p['LeftHand'] = fore; p['RightHand'] = mirror(fore)
    return p
def torso(d, neck=None, head=None):
    return {'Spine': d, 'Spine1': d, 'Spine2': d, 'Neck': neck or d, 'Head': head or neck or d}

NEUTRO = {'Hips': (0, 0, 1), **torso((0, -0.06, 1), (0, -0.04, 1), (0, 0, 1)),
          **both(arm=(0.28, 0.02, -0.96), fore=(0.12, -0.38, -0.92), up=(0.06, -0.08, -1), leg=(0, 0.08, -1), foot=FOOT)}
AGACHADO = {**NEUTRO, **torso((0, -0.28, 0.96), (0, -0.2, 0.98), (0, -0.05, 1)),
            **both(arm=(0.3, -0.3, -0.9), fore=(0.12, -0.85, -0.5), up=(0.1, -0.55, -0.83), leg=(0, 0.5, -0.87), foot=FOOT)}
def P(**kw):  # pose = neutro + mudanças
    out = dict(NEUTRO)
    for k, v in kw.items(): out.update(v) if isinstance(v, dict) else out.__setitem__(k, v)
    return out

# ATENTO: posição de expectativa no meio do ponto — pés afastados, joelhos dobrados, tronco um pouco à frente,
# braços soltos à frente do corpo, olhando para o jogo. Só "respira" (sobe e desce bem pouco), sem virar o corpo.
def ATENTO(k, lado=0, mao=0):
    """k: quanto agacha (0..1); lado: peso no pé esquerdo (+1) ou direito (-1); mao: balanço dos braços."""
    sx = .07 * lado
    return P(Hips=(sx * .6, 0, 1), t=torso((sx, -0.27 - .05 * k, 0.96), (sx * .5, -0.16, 0.99), (-sx * .8, 0.1, 1)),
             LeftArm=(0.33, -0.16 - .07 * mao, -0.93), LeftForeArm=(0.22, -0.58 - .05 * k - .08 * mao, -0.78), LeftHand=(0.22, -0.6 - .1 * mao, -0.76),
             RightArm=(-0.33, -0.16 + .07 * mao, -0.93), RightForeArm=(-0.22, -0.58 - .05 * k + .08 * mao, -0.78), RightHand=(-0.22, -0.6 + .1 * mao, -0.76),
             LeftUpLeg=(0.2 - .05 * lado, -0.4 - .07 * k, -0.89), LeftLeg=(0.03, 0.4 + .07 * k, -0.91), LeftFoot=(0.06, -0.66, -0.75),
             RightUpLeg=(-0.2 - .05 * lado, -0.4 - .07 * k, -0.89), RightLeg=(-0.03, 0.4 + .07 * k, -0.91), RightFoot=(-0.06, -0.66, -0.75))
ANIMS = {
    # vai e volta o peso de um pé para o outro, dá uma "quicadinha" em cada lado e balança os braços de leve
    'atento': [(0, ATENTO(0, 0, 0)), (8, ATENTO(1, .8, .6)), (16, ATENTO(.3, 1, 1)), (24, ATENTO(0, 0, 0)),
               (32, ATENTO(1, -.8, -.6)), (40, ATENTO(.3, -1, -1)), (48, ATENTO(0, 0, 0))],
    # PINGO: agacha, pula encolhendo as pernas e deixa a bola só bater na cabeça (contato no quadro 10)
    'pingo': [(0, NEUTRO), (5, AGACHADO),
              (10, P(t=torso((0, 0.02, 1), (0, 0.08, 1), (0, 0.3, 0.95)),
                     b=both(arm=(0.92, 0.2, -0.1), fore=(0.35, -0.25, 0.9), up=(0.14, -0.72, -0.68), leg=(0, 0.8, -0.6), foot=(0, 0.2, -1)))),
              (16, P(t=torso((0, 0.0, 1), (0, 0.05, 1), (0, 0.2, 0.98)),
                     b=both(arm=(0.9, 0.15, -0.2), fore=(0.4, -0.3, 0.85), up=(0.12, -0.6, -0.79), leg=(0, 0.65, -0.76), foot=(0, 0.1, -1)))),
              (24, AGACHADO), (32, NEUTRO)],
    # SHARK ATTACK: agacha, joga o corpo para trás até quase virar de cabeça para baixo, perna lá no alto (contato no 12)
    'shark': [(0, NEUTRO),
              # 1) agacha rápido e joga os braços para trás (impulso)
              (3, P(t=torso((0, -0.3, 0.95), (0, -0.2, 0.98), (0, -0.05, 1)),
                    b=both(arm=(0.3, 0.6, -0.74), fore=(0.25, 0.5, -0.83), up=(0.1, -0.6, -0.8), leg=(0, 0.55, -0.84), foot=FOOT))),
              # 2) decola: a perna de apoio (esquerda) sobe primeiro, como uma tesoura, tronco começa a cair para trás
              (7, P(Hips=(0, 0.35, 0.94), t=torso((0, 0.4, 0.92), (0, 0.35, 0.94), (0, 0.25, 0.97)),
                    b=both(arm=(0.65, 0.1, -0.75), fore=(0.5, 0.0, -0.87)),
                    LeftUpLeg=(0.15, -0.85, 0.5), LeftLeg=(0.1, -0.6, 0.79), LeftFoot=(0, -0.9, 0.4),
                    RightUpLeg=(-0.08, -0.2, -0.98), RightLeg=(0, 0.35, -0.94), RightFoot=FOOT)),
              # 3) virando: corpo deitando no ar, a perna esquerda desce e a direita (a do chute) sobe chicoteando
              (10, P(Hips=(0, 0.75, 0.66), t=torso((0, 0.8, 0.6), (0, 0.75, 0.66), (0, 0.65, 0.76)),
                     b=both(arm=(0.8, 0.25, -0.55), fore=(0.6, 0.2, -0.77)),
                     LeftUpLeg=(0.45, -0.6, -0.66), LeftLeg=(0.4, -0.5, -0.77), LeftFoot=(0.2, -0.95, 0.2),
                     RightUpLeg=(-0.1, -0.75, 0.66), RightLeg=(-0.05, -0.5, 0.86), RightFoot=(0, -0.95, 0.3))),
              # 4) CONTATO: de cabeça para baixo, quase deitado no ar, perna direita esticada lá no alto, a outra aberta, braços abertos para o chão
              (12, P(Hips=(0, 0.7, -0.71), t=torso((0, 0.78, -0.62), (0, 0.7, -0.71), (0, 0.55, -0.83)),
                     LeftArm=(0.8, 0.3, -0.52), LeftForeArm=(0.55, 0.35, -0.76), LeftHand=(0.55, 0.35, -0.76),
                     RightArm=(-0.8, 0.3, -0.52), RightForeArm=(-0.55, 0.35, -0.76), RightHand=(-0.55, 0.35, -0.76),
                     RightUpLeg=(-0.08, -0.18, 0.98), RightLeg=(-0.05, -0.22, 0.97), RightFoot=(0, -0.92, 0.38),
                     LeftUpLeg=(0.78, -0.35, -0.52), LeftLeg=(0.82, -0.2, -0.54), LeftFoot=(0.5, -0.8, -0.3))),
              # 5) segue o chute: a perna passa por cima e o corpo gira para a esquerda, braço esquerdo já esticado procurando a areia
              (16, P(Hips=(0.35, 0.8, -0.48), t=torso((0.4, 0.82, -0.4), (0.4, 0.78, -0.48), (0.35, 0.7, -0.62)),
                     LeftArm=(0.55, 0.15, -0.82), LeftForeArm=(0.45, 0.1, -0.89), LeftHand=(0.45, 0.1, -0.89),
                     RightArm=(-0.75, 0.45, 0.48), RightForeArm=(-0.6, 0.2, 0.77), RightHand=(-0.6, 0.2, 0.77),
                     RightUpLeg=(-0.1, -0.75, 0.65), RightLeg=(-0.05, -0.8, 0.6), RightFoot=(0, -0.7, 0.71),
                     LeftUpLeg=(0.35, -0.85, 0.4), LeftLeg=(0.3, -0.85, 0.43), LeftFoot=(0.1, -0.5, 0.86))),
              # 6) cai sentado na areia, já se apoiando na mão esquerda: quadril no chão, pernas esticadas à frente
              (20, P(Hips=(0.4, 0.6, 0.69), t=torso((0.45, 0.6, 0.66), (0.4, 0.55, 0.73), (0.3, 0.35, 0.89)),
                     LeftArm=(0.45, 0.35, -0.82), LeftForeArm=(0.4, 0.3, -0.87), LeftHand=(0.5, 0.1, -0.86),
                     RightArm=(-0.8, 0.2, 0.3), RightForeArm=(-0.6, -0.2, 0.6), RightHand=(-0.6, -0.2, 0.6),
                     LeftUpLeg=(0.2, -0.97, 0.12), LeftLeg=(0.1, -0.9, -0.42), LeftFoot=(0, -0.3, 0.95),
                     RightUpLeg=(-0.1, -0.9, 0.42), RightLeg=(-0.05, -0.5, -0.86), RightFoot=FOOT)),
              # 7) deita de lado, amortecendo no antebraço esquerdo
              (25, P(Hips=(0.55, 0.55, 0.62), t=torso((0.65, 0.55, 0.52), (0.6, 0.5, 0.62), (0.45, 0.35, 0.82)),
                     LeftArm=(0.7, 0.3, -0.65), LeftForeArm=(0.2, -0.75, -0.63), LeftHand=(0.1, -0.95, -0.3),
                     RightArm=(-0.5, -0.3, 0.81), RightForeArm=(-0.3, -0.7, 0.65), RightHand=(-0.3, -0.7, 0.65),
                     LeftUpLeg=(0.3, -0.94, 0.15), LeftLeg=(-0.4, -0.5, -0.77), LeftFoot=(0, -0.5, 0.86),
                     RightUpLeg=(-0.05, -0.8, 0.6), RightLeg=(0.0, -0.1, -0.99), RightFoot=FOOT)),
              # 8) fica um instante no chão
              (31, P(Hips=(0.5, 0.55, 0.67), t=torso((0.55, 0.5, 0.67), (0.5, 0.45, 0.74), (0.35, 0.3, 0.89)),
                     LeftArm=(0.65, 0.3, -0.7), LeftForeArm=(0.2, -0.75, -0.63), LeftHand=(0.1, -0.95, -0.3),
                     RightArm=(-0.4, -0.5, -0.77), RightForeArm=(-0.1, -0.9, -0.42), RightHand=(-0.1, -0.9, -0.42),
                     LeftUpLeg=(0.3, -0.94, 0.15), LeftLeg=(-0.4, -0.5, -0.77), LeftFoot=(0, -0.5, 0.86),
                     RightUpLeg=(-0.05, -0.8, 0.6), RightLeg=(0.0, -0.1, -0.99), RightFoot=FOOT)),
              # 9) empurra a areia com a mão e sobe para agachado
              (38, P(t=torso((0.2, -0.35, 0.92), (0.1, -0.25, 0.96), (0, -0.05, 1)),
                     LeftArm=(0.5, -0.15, -0.85), LeftForeArm=(0.35, -0.4, -0.85), LeftHand=(0.35, -0.4, -0.85),
                     RightArm=(-0.4, -0.3, -0.87), RightForeArm=(-0.15, -0.8, -0.58), RightHand=(-0.15, -0.8, -0.58),
                     **both(up=(0.12, -0.8, -0.59), leg=(0, 0.65, -0.76), foot=FOOT))),
              (45, AGACHADO), (53, NEUTRO)],
    # ATAQUE DE FUNDO: agacha fundo, pula arqueando para trás e cabeceia forte para frente (contato no 13)
    'fundo': [(0, NEUTRO),
              (5, P(t=torso((0, -0.4, 0.92), (0, -0.3, 0.95), (0, -0.1, 1)),
                    b=both(arm=(0.3, 0.55, -0.78), fore=(0.2, 0.5, -0.84), up=(0.1, -0.65, -0.75), leg=(0, 0.62, -0.78), foot=FOOT))),
              (9, P(t=torso((0, 0.3, 0.95), (0, 0.4, 0.92), (0, 0.45, 0.89)),
                    b=both(arm=(0.35, -0.45, 0.82), fore=(0.25, -0.3, 0.92), up=(0.1, -0.25, -0.96), leg=(0, 0.7, -0.7), foot=(0, 0.3, -0.95)))),
              (13, P(t=torso((0, -0.4, 0.92), (0, -0.5, 0.86), (0, -0.62, 0.78)),
                     b=both(arm=(0.35, 0.35, -0.87), fore=(0.25, 0.3, -0.92), up=(0.1, -0.45, -0.89), leg=(0, 0.6, -0.8), foot=(0, 0.3, -0.95)))),
              (19, P(t=torso((0, -0.3, 0.95), (0, -0.3, 0.95)), b=both(arm=(0.3, 0.25, -0.92), up=(0.1, -0.3, -0.95), leg=(0, 0.4, -0.92)))),
              (26, AGACHADO), (34, NEUTRO)],
    # PEITADA: flexiona os joelhos abrindo os braços, joga o tronco para trás no contato (8) e empurra para cima
    'peito': [(0, NEUTRO),
              (5, P(t=torso((0, 0.15, 0.99), (0, 0.1, 1), (0, -0.1, 1)),
                    b=both(arm=(0.8, 0.2, -0.55), fore=(0.75, 0.1, -0.4), up=(0.14, -0.55, -0.83), leg=(0, 0.6, -0.8), foot=FOOT))),
              (8, P(t=torso((0, 0.5, 0.87), (0, 0.25, 0.97), (0, -0.15, 0.99)),
                    b=both(arm=(0.95, 0.3, 0.05), fore=(0.9, 0.35, 0.25), up=(0.14, -0.6, -0.79), leg=(0, 0.65, -0.76), foot=FOOT))),
              (14, P(t=torso((0, 0.3, 0.95), (0, 0.15, 0.99), (0, -0.1, 1)),
                     b=both(arm=(0.9, 0.2, -0.1), fore=(0.85, 0.25, 0.1), up=(0.06, -0.15, -0.99), leg=(0, 0.12, -0.99)))),
              (22, NEUTRO)],
    # CHAPA: tira o peso, levanta a perna com o joelho para fora e toca com a parte de dentro do pé (contato no 7)
    'chapa': [(0, NEUTRO),
              (4, P(t=torso((0.04, 0.05, 1)), LeftArm=(0.8, 0.05, -0.6), RightArm=(-0.7, -0.2, -0.7),
                    LeftUpLeg=(0.08, -0.25, -0.96), LeftLeg=(0, 0.3, -0.95),
                    RightUpLeg=(-0.35, -0.5, -0.8), RightLeg=(0.3, 0.1, -0.95), RightFoot=(0.6, -0.5, -0.5))),
              (7, P(t=torso((0.06, 0.1, 0.99), (0.04, 0.0, 1), (0.02, -0.15, 0.99)),
                    LeftArm=(0.95, 0.05, -0.25), LeftForeArm=(0.9, -0.2, 0.2), LeftHand=(0.9, -0.2, 0.2),
                    RightArm=(-0.88, -0.25, -0.35), RightForeArm=(-0.7, -0.6, -0.2), RightHand=(-0.7, -0.6, -0.2),
                    LeftUpLeg=(0.08, -0.15, -0.99), LeftLeg=(0, 0.2, -0.98),
                    RightUpLeg=(-0.6, -0.6, -0.25), RightLeg=(0.72, -0.15, -0.68), RightFoot=(0.9, -0.3, 0.15))),
              (12, P(t=torso((0.06, 0.08, 0.99)),
                     LeftArm=(0.95, 0.05, -0.3), RightArm=(-0.9, -0.2, -0.4),
                     LeftUpLeg=(0.08, -0.15, -0.99), LeftLeg=(0, 0.2, -0.98),
                     RightUpLeg=(-0.45, -0.5, -0.74), RightLeg=(0.45, -0.05, -0.89), RightFoot=(0.7, -0.4, -0.3))),
              (20, NEUTRO)],
    # LEVANTADA DE CABEÇA: flexiona, sobe e empurra a bola para cima com a testa (contato no 7)
    'cabset': [(0, NEUTRO),
               (4, P(t=torso((0, -0.1, 0.99), (0, 0.0, 1), (0, 0.1, 1)),
                     b=both(arm=(0.55, 0.1, -0.83), fore=(0.4, -0.3, -0.86), up=(0.1, -0.5, -0.86), leg=(0, 0.5, -0.87)))),
               (7, P(t=torso((0, 0.12, 0.99), (0, 0.25, 0.97), (0, 0.42, 0.91)),
                     b=both(arm=(0.6, 0.1, -0.78), fore=(0.4, -0.2, -0.9), up=(0.06, -0.15, -0.99), leg=(0, 0.15, -0.99)))),
               (12, P(t=torso((0, 0.05, 1), (0, 0.1, 1), (0, 0.2, 0.98)), b=both(arm=(0.5, 0.05, -0.86)))),
               (20, NEUTRO)],
}

def build(A):
    W3i = A.matrix_world.to_3x3().inverted()
    bones = {n: A.pose.bones['mixamorig:' + n] for n in ORDER}
    for pb in A.pose.bones: pb.rotation_mode = 'QUATERNION'
    vl = bpy.context.view_layer
    def aim(pb, dw):
        d = (W3i @ Vector(dw)).normalized()
        pb.rotation_quaternion = (1, 0, 0, 0); vl.update()
        Mc = pb.matrix.copy(); y = Mc.col[1].xyz.normalized()
        R = y.rotation_difference(d).to_matrix().to_4x4(); h = Mc.translation
        pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ Mc; vl.update()
    made = []
    for name, keys in ANIMS.items():
        act = bpy.data.actions.new(name); A.animation_data.action = act
        prev = {}
        for fr, pose in keys:
            for pb in A.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
            vl.update()
            for n in ORDER:
                if n in pose: aim(bones[n], pose[n])
            # o ponto mais baixo do corpo (pés, mãos ou cabeça) fica no chão: o pulo vem do jogo
            W = A.matrix_world
            low = min((W @ A.pose.bones['mixamorig:' + k].head).z for k in
                      ('LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftToe_End', 'RightToe_End',
                       'LeftHand', 'RightHand', 'HeadTop_End', 'Head'))
            # deitado: as costas e o quadril ficam por baixo (o osso fica dentro do corpo, ~12 cm da pele)
            low = min(low, min((W @ A.pose.bones['mixamorig:' + k].head).z - 0.12 for k in ('Hips', 'Spine1', 'Spine2')))
            hb = bones['Hips']; dz = W3i @ Vector((0, 0, -low + 0.01))
            hb.matrix = Matrix.Translation(dz) @ hb.matrix; vl.update()
            hb.keyframe_insert('location', frame=fr)
            if name == 'shark': print('QUADRIL', fr, round((W @ hb.head).z, 2))
            for n in ORDER:
                pb = bones[n]; q = pb.rotation_quaternion.copy()
                if n in prev and prev[n].dot(q) < 0: q.negate(); pb.rotation_quaternion = q
                prev[n] = q.copy()
                pb.keyframe_insert('rotation_quaternion', frame=fr)
        A.animation_data.action = None
        made.append(act)
    return made
