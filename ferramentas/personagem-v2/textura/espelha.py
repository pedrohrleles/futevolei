# copia uma região boa do rosto (espelhada) por cima da região ruim do outro lado
import numpy as np
from base import bil
def espelha(tex,V,frente,cRuim,cBom,rx,ry,borda=(.8,1.25),dy=0.0):
    TH,TW=tex.shape[:2]
    def perto(sx,sy): return ((((sx-cRuim[0])/rx)**2+((sy-cRuim[1])/ry)**2).min()<2.5**2)
    ty,tx,gx,gy=V.texels(TW,TH,perto)
    e=np.sqrt(((gx-cRuim[0])/rx)**2+((gy-cRuim[1])/ry)**2)
    a,b=borda;w=np.clip((b-e)/(b-a),0,1);k=w>0
    qx=cBom[0]-(gx[k]-cRuim[0]);qy=gy[k]+(cBom[1]-cRuim[1])+dy
    src=bil(frente.astype(float),qx,qy)
    out=tex.astype(float).copy();ww=w[k][:,None]
    out[ty[k],tx[k]]=out[ty[k],tx[k]]*(1-ww)+src*ww
    return np.clip(out,0,255).astype(np.uint8)
