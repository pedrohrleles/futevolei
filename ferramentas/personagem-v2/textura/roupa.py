# máscara de camisa (vermelho) / bermuda (verde) + limpeza de pintinhas na roupa + ref de luminância
import numpy as np,cv2
from scipy import ndimage
def roupa(tex,pos,corte=.94,yb=(.45,1.62),sat_max=.14,lum_min=150,xmax=.27):
    S=pos.shape[0];TH=tex.shape[0];k=TH//S
    t2=cv2.resize(tex,(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)
    ok0=~np.isnan(pos[...,0]);y=np.nan_to_num(pos[...,1]);ok=ok0&(np.abs(np.nan_to_num(pos[...,0],nan=9))<xmax)  # só o tronco (nada de braço/mão)
    mx=t2.max(2);mn=t2.min(2);sat=(mx-mn)/np.maximum(mx,1);lum=t2.mean(2)
    br=(ok&(sat<sat_max)&(lum>lum_min)).astype(np.uint8)
    br=cv2.morphologyEx(br,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))&ok
    br=cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    # contorno da peça (gola, cava, barra): tons claros pouco saturados colados na roupa também são roupa
    for _ in range(4):
        viz=cv2.dilate(br,np.ones((3,3),np.uint8))>0
        br=(br>0)|(viz&ok&(sat<.30)&(lum>135));br=br.astype(np.uint8)
    cam=(br>0)&(y>corte)&(y<yb[1]);ber=(br>0)&(y<=corte)&(y>yb[0])
    # pintinhas: dentro da roupa, pontos bem mais escuros que a vizinhança viram a vizinhança
    roupa_m=cv2.resize((cam|ber).astype(np.uint8),(TH,TH),interpolation=cv2.INTER_NEAREST)>0
    med=cv2.medianBlur(tex,9);lt=tex.mean(2);lm=med.mean(2)
    esc=roupa_m&(lt<lm*.88);out=tex.copy();out[esc]=med[esc]
    print('pintinhas limpas',int(esc.sum()))
    # luminância (mesma conta do shader: pow 2.2)
    t3=cv2.resize(out,(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    L=(t3**2.2)@np.array([.2126,.7152,.0722])
    ref=lambda m:float(np.median(L[m])) if m.any() else .8
    reg=np.zeros((S,S,3),np.uint8);reg[cam,0]=255;reg[ber,1]=255
    # estende a máscara para fora das ilhas (filtro bilinear nas bordas)
    vaz=~ok0;_,ind=ndimage.distance_transform_edt(vaz,return_indices=True);reg[vaz]=reg[ind[0][vaz],ind[1][vaz]]
    return out,reg,ref(cam),ref(ber)
