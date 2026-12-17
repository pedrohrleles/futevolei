# Limpa a roupa dos Craques 1 e 2: refaz a máscara (camisa/bermuda) e deixa o tecido liso, sem barra escura/rasgada.
# Uso: python3 roupa_limpa.py p1 jogador   (precisa de <n>_tex.png, <n>_tri.npy e <n>_tri_bad.npy gerados do .glb)
import numpy as np,cv2,sys,json
from PIL import Image
from scipy import ndimage
k,n=sys.argv[1],sys.argv[2];S=4096
T=np.load(n+'_tri.npy');TB=np.load(n+'_tri_bad.npy') if __import__('os').path.exists(n+'_tri_bad.npy') else np.zeros((0,9),np.float32)
Z=np.full((S,S),-9,np.float32);cov=np.zeros((S,S),np.uint8)
for r in T:
  p=np.array([[r[0]*S,(1-r[1])*S],[r[2]*S,(1-r[3])*S],[r[4]*S,(1-r[5])*S]],np.int32)
  cv2.fillConvexPoly(Z,p,float(r[8]));cv2.fillConvexPoly(cov,p,1)
for r in TB: # triângulos que vieram fora do lugar na importação: entram na área coberta, com altura "neutra" (a cor decide)
  p=np.array([[r[0]*S,(1-r[1])*S],[r[2]*S,(1-r[3])*S],[r[4]*S,(1-r[5])*S]],np.int32);cv2.fillConvexPoly(Z,p,1.0);cv2.fillConvexPoly(cov,p,1)
cov=cov>0
tex=np.array(Image.open(n+'_tex.png').convert('RGB')).astype(np.float32)
old=np.array(Image.open(f'/home/claude/fv/jogo/assets/texturas/{k}_reg.png').resize((S,S),Image.NEAREST))
oR=old[...,0]>128;oG=old[...,1]>128
mx=tex.max(2);mn=tex.min(2);sat=(mx-mn)/(mx+1);L=tex@[.299,.587,.114]
zona=cov&(Z<1.62) # sem limite de baixo: alguns pedaços vêm com a altura errada da importação
# pano: o que já era roupa na máscara antiga OU parece tecido (cinza/branco), sempre tirando o que é claramente pele
pele=(sat>.34)
pano=zona&(((sat<.26)&(L>35))|((oR|oG)&~pele))
pano=cv2.morphologyEx(pano.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
pano=cv2.morphologyEx(pano,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)).astype(bool)&cov
# furinhos pequenos cercados de pano viram pano
lab,nl=ndimage.label(~pano);sz=np.bincount(lab.ravel())
pano|=(sz[lab]<8000)&(lab>0)&cov&zona&~(sat>.42)
# ilhas de pano muito pequenas e soltas saem
lab,nl=ndimage.label(pano);sz=np.bincount(lab.ravel());pano&=sz[lab]>400
# borda: avança 2 px para o lado do tecido (pega a franja da barra sem pegar pele)
pano|=cv2.dilate(pano.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)&cov&zona&(sat<.32)
# camisa x bermuda: o rótulo da máscara antiga mais próxima
idx=ndimage.distance_transform_edt(~(oR|oG),return_distances=False,return_indices=True)
camisa=pano&oR[idx[0],idx[1]];bermuda=pano&~camisa
print(k,'pano novo %.3f antigo %.3f'%(pano.mean(),(oR|oG).mean()))
# tecido: cinza neutro, sem sujeira escura (sombras largas ficam)
pw=pano.astype(np.float32)
Lbl=ndimage.gaussian_filter(L*pw,14)/np.maximum(ndimage.gaussian_filter(pw,14),1e-3)
Ln=np.maximum(L,.86*Lbl);Ln=Ln*.65+Lbl*.35
borda=pano&~cv2.erode(pano.astype(np.uint8),np.ones((13,13),np.uint8)).astype(bool) # perto da barra: sem sombra escura (era o "rasgado")
Ln=np.where(borda,np.maximum(Ln,.97*Lbl),Ln)
Ln=np.clip(Ln,0,255)
out=tex.copy();out[pano]=Ln[pano][:,None]*np.array([1,1,1.0])
# franja: pontinhos claros logo FORA da roupa (sobra do tecido branco) ganham a cor da pele vizinha, para não piscar branco na barra
anel=cv2.dilate(pano.astype(np.uint8),np.ones((15,15),np.uint8)).astype(bool)&~pano&cov
franja=anel&(sat<.3)&(L>100)
bom=cov&~pano&~franja
_,ixf=ndimage.distance_transform_edt(~bom,return_indices=True)
out[franja]=out[ixf[0][franja],ixf[1][franja]]
print(k,'franja',int(franja.sum()))
# borda das ilhas: preenche o fundo com a cor da ilha mais próxima (sem costura escura no mip)
d,ix=ndimage.distance_transform_edt(~cov,return_indices=True)
out=out[ix[0],ix[1]]
reg=np.zeros((S,S,3),np.uint8);reg[...,0]=camisa*255;reg[...,1]=bermuda*255
reg=reg[ix[0],ix[1]]
lin=(Ln/255)**2.2
print(k,'refCam %.3f refBer %.3f'%(np.median(lin[camisa]),np.median(lin[bermuda])))
Image.fromarray(out.astype(np.uint8)).save(n+'_tex_novo.png')
r2=reg.reshape(2048,2,2048,2,3).max(axis=(1,3)) # na dúvida da borda, é roupa
Image.fromarray(r2).save(k+'_reg_novo.png')
v=(tex*.6).astype(np.uint8);v[camisa]=[255,80,80];v[bermuda]=[80,255,80];Image.fromarray(v).resize((1024,1024)).save(k+'_novo_ov.png')
