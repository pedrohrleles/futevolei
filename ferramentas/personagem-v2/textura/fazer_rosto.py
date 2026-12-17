# pipeline do rosto: padding -> olho espelhado -> emendas -> tom (sem vermelhidão) -> roupa/máscara
import numpy as np,sys,json,pickle
sys.path.insert(0,'/home/claude/tx')
from base import Vista,espalha
from espelha import espelha
from emendas import emendas
from tom import tom
from roupa import roupa
from remenda import manchas,neutraliza,suaviza
from posmap import posmap
from PIL import Image
cfg=json.load(open(sys.argv[1]));d=cfg['dir']
P=np.load(d+'/P.npy');UV=np.load(d+'/UV.npy');T=np.load(d+'/T.npy')
tex=np.asarray(Image.open(d+'/tex_pad.png'))
V=Vista(P,UV,T,**cfg.get('janela',{}));fr=V.imagem(tex)
for o in cfg.get('espelhos',[]):
    t2=espelha(tex,V,fr,o['ruim'],o['bom'],o['rx'],o['ry']);tex=espalha(tex,t2);fr=V.imagem(tex)
t2=emendas(tex,V);tex=espalha(tex,t2)
fora=[(tuple(f[0]),f[1],f[2]) for f in cfg['fora']];esc=[(tuple(f[0]),f[1],f[2]) for f in cfg.get('escuros',[])]
t2,_=tom(tex,V,cfg['rg'],cfg['bg'],fora,forca=cfg.get('forca',.75),escuros=esc,achata=cfg.get('achata',0.));tex=espalha(tex,t2)
rg=lambda k:[(tuple(f[0]),f[1],f[2]) for f in cfg.get(k,[])]
if cfg.get('manchas'):t2=manchas(tex,V,rg('manchas'));tex=espalha(tex,t2)
if cfg.get('narinas'):t2=neutraliza(tex,V,rg('narinas'));tex=espalha(tex,t2)
if cfg.get('suaves'):t2=suaviza(tex,V,rg('suaves'),cfg.get('sig_suave',6));tex=espalha(tex,t2)
for ve in cfg.get('vistas_extra',[]):  # manchas que só aparecem com a cabeça virada (têmporas, lados do nariz)
    ang=np.radians(ve['yaw']);c0=np.array([0,1.66,0]);R=np.array([[np.cos(ang),0,np.sin(ang)],[0,1,0],[-np.sin(ang),0,np.cos(ang)]])
    V2=Vista((P-c0)@R.T+c0,UV,T,**cfg.get('janela',{}))
    t2=manchas(tex,V2,[(tuple(f[0]),f[1],f[2]) for f in ve['manchas']]);tex=espalha(tex,t2)
Image.fromarray(tex).save(d+'/tex_tom.png')
pos=posmap(P,UV,T,2048);np.save(d+'/pos2048.npy',pos)
out,reg,rc,rb=roupa(tex,pos);print('refCam %.3f refBer %.3f'%(rc,rb))
Image.fromarray(out).save(d+'/tex_final.png');Image.fromarray(reg).save(d+'/'+cfg['parte']+'_reg.png')
Image.fromarray(V.imagem(out)).save(d+'/frente_final.png')
