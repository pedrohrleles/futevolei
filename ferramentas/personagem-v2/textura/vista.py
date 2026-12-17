# monta uma "foto" ortográfica (de frente ou de lado) direto da textura do modelo
import json,struct,numpy as np,sys
from PIL import Image
def carrega(arq):
    b=open(arq,'rb').read();jl=struct.unpack('<I',b[12:16])[0];js=json.loads(b[20:20+jl]);b0=20+jl+8
    CT={5126:np.float32,5123:np.uint16,5125:np.uint32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=js['accessors'][i];bv=js['bufferViews'][a['bufferView']];o=b0+bv.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(b,dtype=CT[a['componentType']],count=a['count']*NC[a['type']],offset=o).reshape(a['count'],NC[a['type']]).astype(float)
    p=js['meshes'][0]['primitives'][0]
    return acc(p['attributes']['POSITION']),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1,3).astype(int)
def render(P,UV,T,tex,X0,X1,Y0,Y1,N,eixo=2,sinal=1,guarda=None):
    # eixo: coordenada de profundidade (2 = z, 0 = x); sinal: de que lado olha
    esc=N/(X1-X0);W=N;H=int((Y1-Y0)*esc);TH,TW=tex.shape[:2]
    hx=0 if eixo==2 else 2
    zb=np.full((H,W),-9.);uv=np.full((H,W,2),np.nan)
    sx_all=(sinal*P[:,hx]*(1 if eixo==2 else -1)-X0)*esc;sy_all=(Y1-P[:,1])*esc;z_all=sinal*P[:,eixo]
    for t in T:
        sx=sx_all[t];sy=sy_all[t]
        if sx.max()<0 or sx.min()>=W or sy.max()<0 or sy.min()>=H:continue
        xmn=max(int(sx.min()),0);xmx=min(int(sx.max())+1,W-1);ymn=max(int(sy.min()),0);ymx=min(int(sy.max())+1,H-1)
        xs,ys=np.meshgrid(np.arange(xmn,xmx+1)+.5,np.arange(ymn,ymx+1)+.5)
        d=(sx[1]-sx[0])*(sy[2]-sy[0])-(sx[2]-sx[0])*(sy[1]-sy[0])
        if abs(d)<1e-12:continue
        l1=((xs-sx[0])*(sy[2]-sy[0])-(sx[2]-sx[0])*(ys-sy[0]))/d;l2=((sx[1]-sx[0])*(ys-sy[0])-(xs-sx[0])*(sy[1]-sy[0]))/d;l0=1-l1-l2
        m=(l0>=0)&(l1>=0)&(l2>=0)
        if not m.any():continue
        z=(l0*z_all[t[0]]+l1*z_all[t[1]]+l2*z_all[t[2]])[m];yy=(ys[m]-.5).astype(int);xx=(xs[m]-.5).astype(int)
        ok=z>zb[yy,xx];yy,xx,z=yy[ok],xx[ok],z[ok];zb[yy,xx]=z
        for c in range(2):uv[yy,xx,c]=(l0*UV[t[0],c]+l1*UV[t[1],c]+l2*UV[t[2],c])[m][ok]
    okm=~np.isnan(uv[...,0]);img=np.zeros((H,W,3),np.uint8)
    img[okm]=tex[np.clip((uv[...,1][okm]*TH).astype(int),0,TH-1),np.clip((uv[...,0][okm]*TW).astype(int),0,TW-1)]
    if guarda:np.save(guarda+'_uv.npy',uv);np.save(guarda+'_zb.npy',zb)
    return img
if __name__=='__main__':
    P,UV,T=carrega(sys.argv[1]);tex=np.asarray(Image.open(sys.argv[2]).convert('RGB'))
    print('limites',P.min(0).round(3),P.max(0).round(3))
    Image.fromarray(render(P,UV,T,tex,-.4,.4,0,1.0,500)).save('corpo_frente.png')
    Image.fromarray(render(P,UV,T,tex,-.4,.4,0,1.0,500,sinal=-1)).save('corpo_costas.png')
