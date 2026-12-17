"""Mede o corpo (pose A, 1,85 m, de frente para -Y no Blender) e escreve as medidas para montar o esqueleto."""
import bpy,sys,json,math
import numpy as np
src,out,base=sys.argv[-3],sys.argv[-2],sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
P=np.array([ob.matrix_world@v.co for v in ob.data.vertices])
x,y,z=P[:,0],P[:,1],P[:,2]
# braço esquerdo (x>0): pontos bem afastados do tronco
tip=P[np.argmax(x)]
arm=P[(x>.33)&(z>tip[2]+.05)]
c=arm.mean(0);u,s,vt=np.linalg.svd(arm-c);d=vt[0]
if d[0]<0:d=-d
# ombro: onde a linha do braço passa em x = 0,19 (junta do ombro)
SHX=.19;t=(SHX-c[0])/d[0];sh=c+d*t
ang=math.degrees(math.atan2(-d[2],d[0]))  # quanto o braço desce abaixo da horizontal
L=np.linalg.norm(tip[[0,2]]-sh[[0,2]])
wrist=L-.19;elbow=wrist*.53
arm_x=[["Shoulder",.05],["Arm",SHX],["ForeArm",round(float(SHX+elbow),3)],["Hand",round(float(SHX+wrist),3)]]
# pernas: centro de cada perna no joelho e no tornozelo
def cx(z0,lado):
    q=P[(np.abs(z-z0)<.01)&(x*lado>0.02)];return float(np.median(q[:,0]))*lado
kx=cx(.46,1);ax=cx(.09,1);hx=cx(.70,1)
leg_ang=math.degrees(math.atan2(ax-hx,.70-.09))
# pescoço: altura onde o corpo fica mais estreito acima dos ombros
zs=np.arange(1.45,1.70,.005);w=[np.ptp(x[(np.abs(z-zz)<.004)&(np.abs(x)<.2)]) if ((np.abs(z-zz)<.004)&(np.abs(x)<.2)).sum()>10 else 9 for zz in zs]
neck=float(zs[int(np.argmin(w))])
cfg=json.load(open(base));cfg['body']=src;cfg['sh_z']=round(float(sh[2]),3);cfg['arm']=arm_x;cfg["arm_ang"]=round(float(ang),1);cfg["leg_x"]=round(float(hx),3);cfg["leg_ang"]=round(float(leg_ang),1)
cfg['targets']['Neck']=round(neck-.03,3);cfg['targets']['Head']=round(neck+.05,3)
json.dump(cfg,open(out,'w'));print(json.dumps(cfg))
