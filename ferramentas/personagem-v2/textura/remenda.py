# manchas: preenche com a pele em volta (inpaint na vista de frente); narinas: tira o vermelho mantendo o escuro
import numpy as np,cv2
from base import bil
from tom import elip
def _escreve(tex,V,novo,regs,feather=.4):
    TH,TW=tex.shape[:2];out=tex.astype(np.float32).copy()
    for c,rx,ry in regs:
        perto=lambda sx,sy:((((sx-c[0])/rx)**2+((sy-c[1])/ry)**2).min()<2.2**2)
        ty,tx,gx,gy=V.texels(TW,TH,perto)
        e=np.sqrt(((gx-c[0])/rx)**2+((gy-c[1])/ry)**2);w=np.clip((1+feather-e)/feather,0,1);k=w>0
        src=bil(novo,gx[k],gy[k]);ww=w[k][:,None]
        out[ty[k],tx[k]]=out[ty[k],tx[k]]*(1-ww)+src*ww
    return np.clip(out,0,255).astype(np.uint8)
def manchas(tex,V,regs):
    f=V.imagem(tex);m=np.zeros(f.shape[:2],np.uint8)
    for c,rx,ry in regs:m[elip(*m.shape,c,rx,ry)<=1.15]=255
    novo=cv2.inpaint(f,m,9,cv2.INPAINT_TELEA).astype(np.float32)
    return _escreve(tex,V,novo,regs)
def neutraliza(tex,V,regs,forca=.75):
    f=V.imagem(tex).astype(np.float32);H,W=f.shape[:2];novo=f.copy()
    for c,rx,ry in regs:
        anel=(elip(H,W,c,rx*2.2,ry*2.2)<1)&(elip(H,W,c,rx*1.3,ry*1.3)>1)&V.ok
        pele=f[anel].mean(0);lp=pele.mean()
        r=elip(H,W,c,rx*1.3,ry*1.3)<1;l=f[r].mean(1,keepdims=True)
        alvo=pele[None]*(l/lp);novo[r]=f[r]*(1-forca)+alvo*forca
    return _escreve(tex,V,novo,regs)
def suaviza(tex,V,regs,sig=6):
    f=V.imagem(tex).astype(np.float32);novo=cv2.GaussianBlur(f,(0,0),sig)
    ok=cv2.GaussianBlur(V.ok.astype(np.float32),(0,0),sig)[...,None];novo=np.where(ok>.5,novo/np.maximum(ok,1e-3),f)
    return _escreve(tex,V,novo,regs,feather=.6)
