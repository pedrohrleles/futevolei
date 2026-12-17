# nivela as emendas: campo de ajuste de cor suave (log) que iguala os dois lados de cada emenda
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sla
from scipy import ndimage
from base import aplica_fator
def emendas(tex,V,orelha=.088,s=3,peso_emenda=6.,eps=.02):
    TH,TW=tex.shape[:2];H,W=V.H,V.W;img=V.imagem(tex).astype(float)
    h,w=H//s,W//s;U2=V.uv[:h*s:s,:w*s:s];ok2=~np.isnan(U2[...,0]);L=np.log(np.clip(img[:h*s:s,:w*s:s],4,255))
    idx=-np.ones((h,w),int);idx[ok2]=np.arange(ok2.sum());n=int(ok2.sum())
    Ar=[];Ac=[];Av=[];B=[[],[],[]];r=0;lim=5/TW;Z2=V.zb[:h*s:s,:w*s:s]
    for dy,dx in((0,1),(1,0)):
        m=ok2[:h-dy,:w-dx]&ok2[dy:,dx:];ys,xs=np.nonzero(m);a=idx[ys,xs];b=idx[ys+dy,xs+dx]
        lo=np.abs(Z2[ys,xs]-Z2[ys+dy,xs+dx])>.008;ys,xs,a,b=ys[~lo],xs[~lo],a[~lo],b[~lo]
        seam=np.abs(U2[ys,xs]-U2[ys+dy,xs+dx]).max(-1)>lim;wg=np.where(seam,peso_emenda,1.);k=len(a)
        Ar+=[np.arange(r,r+k)]*2;Ac+=[a,b];Av+=[wg,-wg]
        for ch in range(3):B[ch].append(np.where(seam,-wg*(L[ys,xs,ch]-L[ys+dy,xs+dx,ch]),0))
        r+=k
    Ar.append(np.arange(r,r+n));Ac.append(np.arange(n));Av.append(np.full(n,eps))
    for ch in range(3):B[ch].append(np.zeros(n))
    r+=n;A=sp.csr_matrix((np.concatenate(Av),(np.concatenate(Ar),np.concatenate(Ac))),shape=(r,n))
    fac=sla.splu((A.T@A).tocsc());D=np.zeros((h,w,3))
    for ch in range(3):D[ok2,ch]=fac.solve(A.T@np.concatenate(B[ch]))
    Df=np.stack([ndimage.zoom(D[...,c],s,order=1)[:H,:W] for c in range(3)],-1);Df=np.pad(Df,((0,H-Df.shape[0]),(0,W-Df.shape[1]),(0,0)))
    pes=lambda gx,gy:np.clip((orelha-np.abs(gx/V.esc+V.X0))/.015,0,1)
    return aplica_fator(tex,V,Df,pes)
