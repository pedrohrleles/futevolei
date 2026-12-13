from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
U='/mnt/user-data/uploads/'
F='/usr/share/fonts/truetype/google-fonts/'
W,H=1024,256
def bbox_where(im,mask):
    ys,xs=np.where(mask);return xs.min(),ys.min(),xs.max()+1,ys.max()+1
def font(n,s): return ImageFont.truetype(F+n,s)

# ---------- VERSE: a logo original, recortada, sobre preto ----------
v=Image.open(U+'1dbee0f5-image.png').convert('RGB');a=np.asarray(v).astype(int)
m=(a[:,:,0]>90)&(a[:,:,1]>90)   # amarelo-limão
x0,y0,x1,y1=bbox_where(v,m);logo=v.crop((x0-6,y0-6,x1+6,y1+6))
bg=tuple(int(c) for c in a[5,5])
P=Image.new('RGB',(W,H),bg);k=min((W-140)/logo.width,(H-70)/logo.height);logo=logo.resize((int(logo.width*k),int(logo.height*k)),Image.LANCZOS)
P.paste(logo,((W-logo.width)//2,(H-logo.height)//2));d=ImageDraw.Draw(P)
for y in (10,H-14): d.rectangle((0,y,W,y+4),fill=(214,229,52))
P.save('placa_verse.png')

# ---------- IP CONTROL: ícone + "Control / tecnologias integradas" sobre o azul da marca ----------
ip=Image.open(U+'173095c4-image.png').convert('RGB');b=np.asarray(ip).astype(int)
blue=tuple(int(c) for c in np.median(b[:20,:20].reshape(-1,3),axis=0))
P=Image.new('RGB',(W,H),blue);d=ImageDraw.Draw(P)
# linhas de circuito discretas no fundo
lc=tuple(min(255,c+22) for c in blue)
for (xa,ya,xb,yb) in [(300,30,520,30),(520,30,560,70),(700,226,900,226),(900,226,940,190),(980,40,1010,40),(240,210,320,210)]:
    d.line((xa,ya,xb,yb),fill=lc,width=3)
for (cx,cy) in [(560,70),(940,190),(1010,40),(240,210)]: d.ellipse((cx-7,cy-7,cx+7,cy+7),outline=lc,width=3)
icon=ip.crop((20,40,345,400));k=(H-24)/icon.height;icon=icon.resize((int(icon.width*k),H-24),Image.LANCZOS)
msk=Image.new('L',icon.size,0);ImageDraw.Draw(msk).rounded_rectangle((18,18,icon.width-18,icon.height-18),radius=40,fill=255)
msk=msk.filter(ImageFilter.GaussianBlur(14));P.paste(icon,(30,12),msk)
tx=40+icon.width+18
d.text((tx,40),'Control',font=font('Poppins-Medium.ttf',118),fill='white')
d.text((tx+6,178),'tecnologias integradas',font=font('Poppins-Light.ttf',36),fill=(190,235,255))
P.save('placa_ipcontrol.png')

# ---------- POLARIS RH: ícone + "POLARIS RH" sobre o azul-escuro da marca ----------
pl=Image.open(U+'d517888d-image.jpg').convert('RGB');c=np.asarray(pl).astype(int)
navy=tuple(int(x) for x in np.median(c[:40,:40].reshape(-1,3),axis=0))
P=Image.new('RGB',(W,H),navy);d=ImageDraw.Draw(P)
icon=pl.crop((250,210,1020,1000));icon=icon.resize((int(icon.width*(H-20)/icon.height),H-20),Image.LANCZOS)
P.paste(icon,(40,10))
tx=60+icon.width+16
d.text((tx,52),'POLARIS',font=font('Poppins-Bold.ttf',124),fill='white')
w=d.textlength('POLARIS',font=font('Poppins-Bold.ttf',124))
d.text((tx+w+16,108),'RH',font=font('Poppins-Bold.ttf',62),fill=(79,141,255))
P.save('placa_polaris.png')

# folha de conferência
S=Image.new('RGB',(W,H*3+40),'white')
for i,n in enumerate(['placa_verse.png','placa_ipcontrol.png','placa_polaris.png']):S.paste(Image.open(n),(0,i*(H+20)))
S.save('/tmp/t/placas.png')
print(bg,blue,navy)
