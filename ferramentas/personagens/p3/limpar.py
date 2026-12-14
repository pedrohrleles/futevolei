import bpy, bmesh, sys, math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-2])
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
bm=bmesh.new();bm.from_mesh(ob.data)
n0=len(bm.verts)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
print('vértices soltos unidos',n0-len(bm.verts))
bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=1e-6)
# pedacinhos soltos (lascas dentro ou fora do corpo) saem: fica só a maior peça
bm.verts.ensure_lookup_table();comp={};cid=0
for v0 in bm.verts:
    if v0 in comp: continue
    st=[v0];comp[v0]=cid
    while st:
        v=st.pop()
        for e in v.link_edges:
            u=e.other_vert(v)
            if u not in comp: comp[u]=cid;st.append(u)
    cid+=1
import collections
cnt=collections.Counter(comp.values());big=cnt.most_common(1)[0][0]
small=[v for v in bm.verts if cnt[comp[v]]<500]
print('peças',cid,'vértices em peças pequenas',len(small))
bmesh.ops.delete(bm,geom=small,context='VERTS')
bnd=[e for e in bm.edges if e.is_boundary];print('arestas de borda (buracos)',len(bnd))
r=bmesh.ops.holes_fill(bm,edges=bnd,sides=40);print('buracos fechados',len(r['faces']))
bmesh.ops.triangulate(bm,faces=r['faces'])
# "furinhos" e espinhos do gerador: vértice muito fora da média dos vizinhos volta para a média (o rosto fica intocado)
from mathutils import Vector
tot=0
for it in range(4):
    mv=[]
    for v in bm.verts:
        if v.co.z>1.55 or not v.link_edges: continue
        avg=sum((e.other_vert(v).co for e in v.link_edges),Vector())/len(v.link_edges)
        if (v.co-avg).length>0.0025: mv.append((v,avg))
    for v,a in mv: v.co=v.co*0.2+a*0.8
    tot+=len(mv)
print('vértices corrigidos',tot)
# e uma suavização bem leve em tudo abaixo do pescoço (tecido e pele lisos)
bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.z<1.5],factor=0.35,use_axis_x=True,use_axis_y=True,use_axis_z=True)
import os
if os.environ.get('OLHOS'):  # olhos "saltados" do gerador: alisa a superfície em volta dos olhos (só a geometria; a textura pinta os olhos)
    zc,xc,r=[float(v) for v in os.environ['OLHOS'].split(',')]
    fy=min(v.co.y for v in bm.verts if abs(v.co.z-zc)<.02 and abs(v.co.x)<.02)
    for passe,(rr,it,fac,xyz) in enumerate(((r*.8,8,.5,True),(r*1.35,25,.5,False),(r,40,.6,False))):
        sel=[v for v in bm.verts if v.co.y<fy+.06 and min(math.hypot(v.co.x-xc,(v.co.z-zc)*1.3),math.hypot(v.co.x+xc,(v.co.z-zc)*1.3))<rr]
        for _ in range(it):bmesh.ops.smooth_vert(bm,verts=sel,factor=fac,use_axis_x=xyz,use_axis_y=True,use_axis_z=xyz)  # só a profundidade: a textura não escorrega
        print('olhos alisados',passe,len(sel))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
for f in bm.faces:f.smooth=True
bm.to_mesh(ob.data);bm.free()
# normais "de fábrica" do gerador vêm com ruído (pontinhos claros e escuros): apaga e deixa o Blender calcular normais lisas
for n in ('custom_normal','sharp_edge','sharp_face'):
    if n in ob.data.attributes: ob.data.attributes.remove(ob.data.attributes[n])
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
except Exception as ex: print('normais',ex)
print('atributos',[a.name for a in ob.data.attributes])
for m in ob.data.materials:
    if m:m.use_backface_culling=True
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',use_selection=True)
