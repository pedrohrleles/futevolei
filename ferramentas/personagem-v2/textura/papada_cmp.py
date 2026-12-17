import numpy as np,sys
sys.path.insert(0,'/home/claude/p1')
from PIL import Image
from vista import render
pref,tex,out=sys.argv[1],sys.argv[2],sys.argv[3]
tex=np.asarray(Image.open(tex));ims=[]
for a in['atento0.3','header0.45']:
  for tag in['antes','depois']:
    d=np.load(f'/tmp/{pref}_{a}_{tag}.npz');U=d['UV'].copy();U[:,1]=1-U[:,1];Q=d['P']
    mx=np.median(Q[:,0]);c=np.abs(Q[:,0]-mx)<.12;top=Q[c,1].max()
    m=c&(Q[:,1]>top-.28)&(Q[:,1]<top-.05);hz=np.median(Q[m,2]);hy=top-.17
    zc=np.median(Q[:,2]);ims.append(render(Q,U,d['T'],tex,zc-.45,zc+.45,top-.55,top+.03,420,eixo=0,sinal=1))
cr=[]
for i in ims:
    m=i.sum(2)>0;ys,xs=np.nonzero(m[:int(i.shape[0]*.45)]);y0=ys.min()
    # cabeça: pontos não pretos nas linhas de cima; x pelo topo
    sub=m[y0:y0+180];xx=np.nonzero(sub.any(0))[0];x0=max(xx.min()-20,0);x1=min(xx.min()+200,i.shape[1])
    if sub[:, :i.shape[1]//2].sum()<sub[:, i.shape[1]//2:].sum(): x1=min(xx.max()+20,i.shape[1]);x0=max(x1-220,0)
    cr.append(Image.fromarray(i[max(y0-5,0):y0+185,x0:x1]).resize((330,285)))
o=Image.new('RGB',(4*338,285),'white')
for k,c in enumerate(cr):o.paste(c,(k*338,0))
o.save(out)
