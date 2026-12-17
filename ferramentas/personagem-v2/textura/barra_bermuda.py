import numpy as np,cv2
from PIL import Image
from scipy import ndimage
S=4096;P=np.load('jogador_pos.npy')
reg=np.array(Image.open('p1_reg_novo.png').convert('RGB').resize((S,S),Image.NEAREST))
B=reg[...,1]>128;Cm=reg[...,0]>128;ok=~np.isnan(P[...,0])
x,y,z=[np.nan_to_num(P[...,i],nan=-9) for i in range(3)]
ax=[]
for side in [1,-1]:
  m=ok&(abs(x-.09*side)<.1)&(z>.47)&(z<.57);cx,cy=np.median(x[m]),np.median(y[m])
  m=ok&(np.hypot(x-cx,y-cy)<.1)&(z>.47)&(z<.57);cx,cy=x[m].mean(),y[m].mean();ax.append((cx,cy))
print('eixos',ax)
r0=np.hypot(x-ax[0][0],y-ax[0][1]);r1=np.hypot(x-ax[1][0],y-ax[1][1])
NS=36;cut=np.full((S,S),9.0,np.float32);zona=np.zeros((S,S),bool)
for k,(cx,cy) in enumerate(ax):
  r=r0 if k==0 else r1;ro=r1 if k==0 else r0
  perna=ok&(r<.13)&(r<ro)&(z>.62)&(z<.80)
  th=np.arctan2(y-cy,x-cx);sec=((th+np.pi)/(2*np.pi)*NS).astype(int)%NS
  hc=[];pi=np.where(perna);zs=z[pi];bs=B[pi];ss=sec[pi]
  for s in range(NS):
    q=ss==s;zq=zs[q];bq=bs[q];hs=np.arange(.66,.78,.0025);fr=[]
    for h in hs:
      w=abs(zq-h)<.004;fr.append(bq[w].mean() if w.sum()>30 else np.nan)
    fr=np.array(fr);i=np.where(fr>.5)[0];hc.append(hs[i[0]] if len(i) else np.nan)
  hc=np.array(hc);print(k,np.round(hc,3))
  hc=np.where(np.isnan(hc),np.nanmedian(hc),hc)
  # suaviza em volta da perna (circular): fica uma barra reta e limpa
  hs=np.concatenate([hc,hc,hc]);hs=ndimage.gaussian_filter1d(hs,2.5)[NS:2*NS]
  print(k,'suave',np.round(hs,3))
  # interpolação contínua por ângulo
  f=(th+np.pi)/(2*np.pi)*NS-.5;i0=np.floor(f).astype(int)%NS;t=f-np.floor(f);hpix=hs[i0]*(1-t)+hs[(i0+1)%NS]*t
  band=perna&(z>hs.min()-.03)&(z<hs.max()+.03)
  zona|=band;cut=np.where(band,hpix,cut)
pano_novo=zona&(z>=cut);pele_nova=zona&(z<cut)
virou_pano=pano_novo&~B;virou_pele=pele_nova&(B|Cm)
print('virou pano',virou_pano.sum(),'virou pele',virou_pele.sum())
tex=np.array(Image.open('jogador_tex_novo.png').convert('RGB')).astype(np.float32);L=tex@[.299,.587,.114]
out=tex.copy()
pw=(B&~zona)|(B&pano_novo)
pw=pw.astype(np.float32);Lbl=ndimage.gaussian_filter(L*pw,16)/np.maximum(ndimage.gaussian_filter(pw,16),1e-3)
# barra: faixa de tecido perto do corte fica lisa (sem franja escura)
perto=pano_novo&(z<cut+.02)
Lp=np.where(perto,np.maximum(L,.97*Lbl)*.3+Lbl*.7,L);Lp=np.where(pano_novo&~perto,np.maximum(L,.9*Lbl),Lp)
out[pano_novo]=np.clip(Lp[pano_novo],0,255)[:,None]
# pele nova: cor da pele da perna logo abaixo da barra (referência suave, sem marcas de cópia)
fonte=ok&~B&~Cm&(((r0<.13)|(r1<.13)))&(z>.60)&(z<.685)&~zona
_,ix=ndimage.distance_transform_edt(~fonte,return_indices=True)
ref=cv2.GaussianBlur(tex[ix[0],ix[1]],(0,0),5)
Lr=ref@[.299,.587,.114];mx=tex.max(2);mn=tex.min(2);sat=(mx-mn)/(mx+1)
abaixo=zona&(z<cut)
ruim=abaixo&((B|Cm)|(abs(L-Lr)>22)|(sat<.22))
ruim=cv2.dilate(ruim.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&abaixo
pele_nova=ruim
out[ruim]=ref[ruim]
print('pele corrigida',ruim.sum())
Bn=(B&~pele_nova)|pano_novo;Cn=Cm&~pele_nova&~pano_novo
d,ixc=ndimage.distance_transform_edt(~ok,return_indices=True)
out=out[ixc[0],ixc[1]]
reg2=np.zeros((S,S,3),np.uint8);reg2[...,0]=Cn*255;reg2[...,1]=Bn*255;reg2=reg2[ixc[0],ixc[1]]
Image.fromarray(out.astype(np.uint8)).save('jogador_tex_hem.png')
Image.fromarray(reg2.reshape(2048,2,2048,2,3).max(axis=(1,3))).save('p1_reg_hem.png')
lin=(L/255)**2.2;print('refBer %.3f'%np.median(((out@[.299,.587,.114])/255)[Bn]**2.2))
