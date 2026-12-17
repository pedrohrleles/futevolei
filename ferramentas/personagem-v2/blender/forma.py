"""Ajusta a forma da cabeça: centraliza no corpo, simetriza o rosto e afina bochechas/mandíbula/pescoço (UV intacto)."""
import bpy,sys,json,numpy as np
from mathutils import kdtree
cfg=json.loads(sys.argv[-3]);src,out=sys.argv[-2],sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
me=ob.data;P=np.array([v.co[:] for v in me.vertices])
ss=lambda a,b,z:np.clip((z-a)/(b-a),0,1)**2*(3-2*np.clip((z-a)/(b-a),0,1))
z=P[:,2]
# 1) centraliza cabeça+pescoço (x) sobre o corpo
dx=cfg['dx'];P[:,0]+=dx*ss(cfg['dx_z0'],cfg['dx_z1'],z)
# 2) simetria: média de cada ponto com o espelho do lado oposto (só cabeça; some no pescoço)
w=ss(cfg['sim_z0'],cfg['sim_z1'],z)*cfg['sim']*ss(0.0,0.03,-P[:,1])*(1-ss(0.055,0.07,np.abs(P[:,0])))*(1-ss(1.77,1.79,z))  # só a frente do rosto
kd=kdtree.KDTree(len(P))
for i,p in enumerate(P):kd.insert(p,i)
kd.balance();Q=P.copy()
for i in np.nonzero(w>0)[0]:
    m=(-P[i,0],P[i,1],P[i,2]);_,j,d=kd.find(m)
    if d<.006:Q[i]=P[i]*(1-w[i]*.5)+np.array([-P[j,0],P[j,1],P[j,2]])*(w[i]*.5)
P=Q
# 3) afina: escala x (e um pouco a profundidade nas bochechas) por faixa de altura
for z0,z1,z2,z3,fx in cfg['afina']:
    k=ss(z0,z1,z)*(1-ss(z2,z3,z));s=1-(1-fx)*k
    P[:,0]*=s
# 4) papada: sobe a parte de baixo do queixo e recua a frente do pescoço logo abaixo (menos volume entre queixo e pescoço)
if cfg.get('papada'):
    zq,sub,rec,fq=cfg['papada']            # altura do queixo (embaixo), quanto sobe, quanto recua, alcance à frente da ponta do queixo
    fr=-P[:,1]                             # à frente (m)
    nx=np.clip(1-np.abs(P[:,0])/0.075,0,1)  # mais no meio, some para os lados
    wz=np.exp(-((z-(zq-0.012))/0.018)**2)   # faixa entre o pescoço e o queixo
    wf=np.clip((fr-0.0)/0.02,0,1)*np.clip((fq-fr)/0.02,0,1)
    w=wz*wf*nx
    P[:,2]+=sub*w; P[:,1]+=rec*w*np.clip((fq-0.01-fr)/0.03,0,1)
for v,p in zip(me.vertices,P):v.co=p
me.update()
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True)
print('ok forma')
