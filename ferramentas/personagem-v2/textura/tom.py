# tira a vermelhidão (bochechas/nariz): a cor de fundo da pele (baixa frequência) vai para um tom alvo; detalhes ficam
import numpy as np,cv2
from base import aplica_fator
def elip(H,W,c,rx,ry):
    y,x=np.mgrid[:H,:W];return ((x-c[0])/rx)**2+((y-c[1])/ry)**2
def tom(tex,V,alvo_rg,alvo_bg,fora=(),forca=.85,sig=28,orelha=.088,escuros=(),lum_min=105,achata=0.):
    f=V.imagem(tex).astype(np.float32);H,W=f.shape[:2];ok=V.ok.copy()
    lum=f.mean(2);pele=ok&(lum>lum_min)&(f[...,0]>f[...,1])&(f[...,1]>f[...,2])
    for c,rx,ry in fora: pele&=elip(H,W,c,rx,ry)>1
    L=np.log(np.clip(f,4,255));s=4;ps=cv2.resize(pele.astype(np.float32),(W//s,H//s),interpolation=cv2.INTER_AREA)
    M=np.zeros((H,W,3),np.float32)
    den=cv2.GaussianBlur(ps,(0,0),sig/s)+1e-6
    for ch in range(3):
        num=cv2.GaussianBlur(cv2.resize(L[...,ch]*pele,(W//s,H//s),interpolation=cv2.INTER_AREA),(0,0),sig/s)
        M[...,ch]=cv2.resize(num/den,(W,H),interpolation=cv2.INTER_LINEAR)
    # alvo: mesma luminância, cromia (r/g, b/g) do alvo
    g=M[...,1];alvo=np.stack([g+np.log(alvo_rg),g,g+np.log(alvo_bg)],-1)
    l0=M.mean(2,keepdims=True);alvo=alvo-alvo.mean(2,keepdims=True)+l0
    D=(alvo-M)*forca
    if achata>0:  # brilho "pintado" na pele (testa/nariz): abaixa só os claros acima da média ao redor
        l=M.mean(2);lw=cv2.resize(l*cv2.resize(ps,(W,H)),(W//s,H//s),interpolation=cv2.INTER_AREA)
        lb=cv2.GaussianBlur(lw,(0,0),150/s)/(cv2.GaussianBlur(ps,(0,0),150/s)+1e-6);lb=cv2.resize(lb,(W,H))
        D-=(achata*np.maximum(l-lb,0))[...,None]
    cobre=cv2.GaussianBlur(cv2.resize(ps,(W,H)),(0,0),6)>0.02;D[~cobre]=0
    # narinas / pontos escuros: clareia para perto do entorno
    for c,rx,ry in escuros:
        e=elip(H,W,c,rx,ry);w=np.clip((1.2-e)/.5,0,1)
        lb=cv2.GaussianBlur(lum,(0,0),14);lift=np.log(np.clip(.85*lb/np.maximum(lum,1),1,4))*.6
        D+=(lift*w)[...,None]
    pes=lambda gx,gy:np.clip((orelha-np.abs(gx/V.esc+V.X0))/.015,0,1)
    return aplica_fator(tex,V,D,pes),D
