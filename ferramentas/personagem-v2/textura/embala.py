# troca a textura de um .glb, suaviza normais nas emendas e grava o .json do jogo (glb em base64)
import json,base64,struct,io,sys,numpy as np
from PIL import Image
def embala(glb_in,img,saida,q,lado=None):
    b=open(glb_in,'rb').read()
    jl=struct.unpack('<I',b[12:16])[0];js=json.loads(b[20:20+jl]);b0=20+jl+8;binlen=struct.unpack('<I',b[20+jl:24+jl])[0];old=bytearray(b[b0:b0+binlen])
    if lado:img=img.resize((lado,lado),Image.LANCZOS)
    buf=io.BytesIO();img.convert('RGB').save(buf,'JPEG',quality=q,subsampling=0);nova=buf.getvalue()
    CT={5126:np.float32,5123:np.uint16,5125:np.uint32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=js['accessors'][i];bv=js['bufferViews'][a['bufferView']];o=bv.get('byteOffset',0)+a.get('byteOffset',0)
        return o,np.frombuffer(bytes(old),dtype=CT[a['componentType']],count=a['count']*NC[a['type']],offset=o).reshape(a['count'],NC[a['type']])
    for me in js['meshes']:
        for pr in me['primitives']:
            if 'NORMAL' not in pr['attributes']:continue
            _,Pp=acc(pr['attributes']['POSITION']);on,Nn=acc(pr['attributes']['NORMAL']);_,Ti=acc(pr['indices']);Ti=Ti.reshape(-1,3).astype(np.int64)
            Pp=Pp.astype(np.float64);fn=np.cross(Pp[Ti[:,1]]-Pp[Ti[:,0]],Pp[Ti[:,2]]-Pp[Ti[:,0]])
            _,inv=np.unique(np.round(Pp,5),axis=0,return_inverse=True);inv=inv.ravel();G=np.zeros((inv.max()+1,3))
            for c in range(3):np.add.at(G,inv[Ti[:,c]],fn)
            G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-12;nN=G[inv].astype(np.float32)
            ruim=~np.isfinite(nN).all(1)|(np.linalg.norm(nN,axis=1)<.5);nN[ruim]=Nn[ruim]
            old[on:on+nN.nbytes]=nN.tobytes()
    alvo=js['images'][0]['bufferView'];js['images'][0]['mimeType']='image/jpeg';nb=bytearray()
    for i,bv in enumerate(js['bufferViews']):
        dado=nova if i==alvo else old[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
        while len(nb)%4:nb.append(0)
        bv['byteOffset']=len(nb);bv['byteLength']=len(dado);nb+=dado
    while len(nb)%4:nb.append(0)
    js['buffers'][0]['byteLength']=len(nb);jb=json.dumps(js,separators=(',',':')).encode()
    while len(jb)%4:jb+=b' '
    glb=struct.pack('<III',0x46546C67,2,12+8+len(jb)+8+len(nb))+struct.pack('<II',len(jb),0x4E4F534A)+jb+struct.pack('<II',len(nb),0x004E4942)+bytes(nb)
    json.dump({"formato":"glb-base64","glb":base64.b64encode(glb).decode()},open(saida,'w'),separators=(',',':'))
    print(saida,len(glb)//1024,'KB','imagens',len(js['images']))
if __name__=='__main__':
    t=Image.open(sys.argv[1]);d=sys.argv[2]
    embala(d+'/rig_hi.glb',t,sys.argv[3],90)
    embala(d+'/rig_lo.glb',t,sys.argv[4],88,2048)
