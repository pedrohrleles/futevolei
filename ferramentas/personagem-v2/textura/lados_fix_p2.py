import numpy as np,sys,json
sys.path.insert(0,'/home/claude/tx');sys.path.insert(0,'/home/claude/p1')
from base import Vista,espalha
from emendas import emendas
from remenda import manchas
from vista import carrega
from PIL import Image,ImageDraw
P,UV,T=carrega('w/rig_hi.glb');np.save('P.npy',P);np.save('UV.npy',UV);np.save('T.npy',T)
tex=np.asarray(Image.open('tex_base_lados.png'))
mch=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
def vista(g):
    a=np.radians(g);c=np.array([0,1.66,0]);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    return Vista((P-c)@R.T+c,UV,T,X0=-.16,X1=.16,Y0=1.48,Y1=1.86,N=800)
ims=[]
for g in(65,-65):
    V=vista(g)
    if str(g) in mch:t2=manchas(tex,V,[(tuple(c),rx,ry) for c,rx,ry in mch[str(g)]]);tex=espalha(tex,t2)
    im=Image.fromarray(V.imagem(tex));d=ImageDraw.Draw(im)
    for x in range(0,800,50):d.line([(x,0),(x,im.height)],fill=(0,255,0) if x%250==0 else (0,80,0))
    for y in range(0,im.height,50):d.line([(0,y),(800,y)],fill=(0,255,0) if y%250==0 else (0,80,0))
    ims.append(im)
Image.fromarray(tex).save('tex_final2.png')
o=Image.new('RGB',(1608,ims[0].height),'white');o.paste(ims[0],(0,0));o.paste(ims[1],(808,0));o.save('laterais.png')
