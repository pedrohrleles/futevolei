# para cada ponto da textura (resolução S), a posição 3D no corpo (pose de base)
import numpy as np
def posmap(P,UV,T,S):
    pos=np.full((S,S,3),np.nan,np.float32)
    for t in T:
        uv=UV[t]*S;xmn,ymn=np.floor(uv.min(0)).astype(int);xmx,ymx=np.ceil(uv.max(0)).astype(int)
        xmn=max(xmn,0);ymn=max(ymn,0);xmx=min(xmx,S-1);ymx=min(ymx,S-1)
        if xmx<xmn or ymx<ymn:continue
        xs,ys=np.meshgrid(np.arange(xmn,xmx+1)+.5,np.arange(ymn,ymx+1)+.5)
        v0=uv[1]-uv[0];v1=uv[2]-uv[0];d=v0[0]*v1[1]-v1[0]*v0[1]
        if abs(d)<1e-12:continue
        px=xs-uv[0,0];py=ys-uv[0,1];l1=(px*v1[1]-v1[0]*py)/d;l2=(v0[0]*py-px*v0[1])/d;l0=1-l1-l2
        m=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)
        if not m.any():continue
        p=l0[m,None]*P[t[0]]+l1[m,None]*P[t[1]]+l2[m,None]*P[t[2]]
        pos[(ys[m]-.5).astype(int),(xs[m]-.5).astype(int)]=p
    return pos
