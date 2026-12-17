# ferramentas de textura do rosto: vista de frente <-> pontos da textura
import numpy as np
from PIL import Image
class Vista:
    def __init__(s,P,UV,T,X0=-.13,X1=.13,Y0=1.55,Y1=1.87,N=1300,zmin=0.0):
        s.P,s.UV,s.T=P,UV,T;s.X0,s.X1,s.Y0,s.Y1=X0,X1,Y0,Y1;s.esc=N/(X1-X0);s.W=N;s.H=int((Y1-Y0)*s.esc);s.zmin=zmin
        W,H=s.W,s.H;zb=np.full((H,W),-9.);uv=np.full((H,W,2),np.nan)
        for t in T:
            a,b,c=P[t]
            if P[t,1].max()<Y0 or P[t,2].mean()<=zmin:continue
            pts=np.array([[(v[0]-X0)*s.esc,(Y1-v[1])*s.esc] for v in (a,b,c)])
            xmn,ymn=np.floor(pts.min(0)).astype(int);xmx,ymx=np.ceil(pts.max(0)).astype(int)
            xmn=max(xmn,0);ymn=max(ymn,0);xmx=min(xmx,W-1);ymx=min(ymx,H-1)
            if xmx<xmn or ymx<ymn:continue
            xs,ys=np.meshgrid(np.arange(xmn,xmx+1)+.5,np.arange(ymn,ymx+1)+.5)
            v0=pts[1]-pts[0];v1=pts[2]-pts[0];d=v0[0]*v1[1]-v1[0]*v0[1]
            if abs(d)<1e-12:continue
            px=xs-pts[0,0];py=ys-pts[0,1];l1=(px*v1[1]-v1[0]*py)/d;l2=(v0[0]*py-px*v0[1])/d;l0=1-l1-l2
            m=(l0>=0)&(l1>=0)&(l2>=0)
            if not m.any():continue
            z=(l0*a[2]+l1*b[2]+l2*c[2])[m];yy=(ys[m]-.5).astype(int);xx=(xs[m]-.5).astype(int)
            ok=z>zb[yy,xx];yy,xx,z=yy[ok],xx[ok],z[ok];zb[yy,xx]=z
            for k in range(2):uv[yy,xx,k]=(l0*UV[t[0],k]+l1*UV[t[1],k]+l2*UV[t[2],k])[m][ok]
        s.zb,s.uv=zb,uv;s.ok=~np.isnan(uv[...,0])
    def imagem(s,tex):
        TH,TW=tex.shape[:2];img=np.zeros((s.H,s.W,3),tex.dtype);o=s.ok
        img[o]=tex[np.clip((s.uv[...,1][o]*TH).astype(int),0,TH-1),np.clip((s.uv[...,0][o]*TW).astype(int),0,TW-1)];return img
    def texels(s,TW,TH,filtro=None):
        """para cada ponto da textura visível de frente: (ty,tx,gx,gy) com gx,gy na imagem da vista"""
        out=[]
        for t in s.T:
            pt=s.P[t]
            if pt[:,2].mean()<=s.zmin or pt[:,1].max()<s.Y0:continue
            if np.cross(pt[1]-pt[0],pt[2]-pt[0])[2]<=0:continue
            sx=(pt[:,0]-s.X0)*s.esc;sy=(s.Y1-pt[:,1])*s.esc
            if sx.max()<0 or sx.min()>=s.W or sy.max()<0 or sy.min()>=s.H:continue
            if filtro is not None and not filtro(sx,sy):continue
            uv=s.UV[t]*[TW,TH];xmn,ymn=np.floor(uv.min(0)).astype(int);xmx,ymx=np.ceil(uv.max(0)).astype(int)
            xs,ys=np.meshgrid(np.arange(xmn-1,xmx+2)+.5,np.arange(ymn-1,ymx+2)+.5)
            v0=uv[1]-uv[0];v1=uv[2]-uv[0];d=v0[0]*v1[1]-v1[0]*v0[1]
            if abs(d)<1e-9:continue
            px=xs-uv[0,0];py=ys-uv[0,1];l1=(px*v1[1]-v1[0]*py)/d;l2=(v0[0]*py-px*v0[1])/d;l0=1-l1-l2
            m=(l0>=-.05)&(l1>=-.05)&(l2>=-.05)
            if not m.any():continue
            gx=(l0*sx[0]+l1*sx[1]+l2*sx[2])[m];gy=(l0*sy[0]+l1*sy[1]+l2*sy[2])[m];gz=(l0*pt[0,2]+l1*pt[1,2]+l2*pt[2,2])[m]
            ix=np.clip(gx.astype(int),0,s.W-1);iy=np.clip(gy.astype(int),0,s.H-1)
            vis=np.abs(s.zb[iy,ix]-gz)<.006
            tx=(xs[m]-.5).astype(int);ty=(ys[m]-.5).astype(int);k=vis&(tx>=0)&(tx<TW)&(ty>=0)&(ty<TH)
            out.append((ty[k],tx[k],gx[k],gy[k]))
        if not out:return [np.zeros(0,int)]*2+[np.zeros(0)]*2
        return [np.concatenate(c) for c in zip(*out)]
def bil(img,x,y):
    x=np.clip(x,0,img.shape[1]-1.001);y=np.clip(y,0,img.shape[0]-1.001);x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[:,None];fy=(y-y0)[:,None]
    return img[y0,x0]*(1-fx)*(1-fy)+img[y0,x0+1]*fx*(1-fy)+img[y0+1,x0]*(1-fx)*fy+img[y0+1,x0+1]*fx*fy
def aplica_fator(tex,V,LOGF,peso=None):
    """multiplica a textura por exp(LOGF) (campo na imagem da vista, HxWx3)"""
    TH,TW=tex.shape[:2];ty,tx,gx,gy=V.texels(TW,TH)
    f=bil(LOGF,gx,gy);w=np.ones(len(gx)) if peso is None else peso(gx,gy)
    acc=np.zeros((TH,TW,3));cnt=np.zeros((TH,TW))
    np.add.at(acc,(ty,tx),f*w[:,None]);np.add.at(cnt,(ty,tx),1)
    out=tex.astype(float).copy();m=cnt>0;out[m]=np.clip(out[m]*np.exp(acc[m]/cnt[m][:,None]),0,255);return out.astype(np.uint8)
def cobertura(UV,T,TW,TH,s=1):
    """máscara dos pontos da textura que algum triângulo usa"""
    import cv2
    m=np.zeros((TH//s,TW//s),np.uint8);p=(UV[T]*[TW/s,TH/s]*16).astype(np.int32)
    for q in p: cv2.fillConvexPoly(m,q,1,lineType=cv2.LINE_8,shift=4)
    return m

def espalha(old,new,raio=10):
    """leva a correção (new-old) também para os pontos vizinhos que ficaram de fora (cada modelo cobre a textura um pouco diferente)"""
    from scipy import ndimage
    d=new.astype(np.float32)-old.astype(np.float32);tocado=np.abs(d).max(2)>0
    if not tocado.any():return new
    y0,x0=np.nonzero(tocado);a,b=max(y0.min()-raio,0),min(y0.max()+raio+1,old.shape[0]);c,e=max(x0.min()-raio,0),min(x0.max()+raio+1,old.shape[1])
    T=tocado[a:b,c:e];dist,ind=ndimage.distance_transform_edt(~T,return_indices=True)
    perto=(~T)&(dist<=raio);w=np.clip(1-(dist-raio*.5)/(raio*.5),0,1)[perto]
    D=d[a:b,c:e];out=new.astype(np.float32).copy();sub=out[a:b,c:e]
    sub[perto]=old[a:b,c:e][perto]+D[ind[0][perto],ind[1][perto]]*w[:,None]
    return np.clip(out,0,255).astype(np.uint8)
