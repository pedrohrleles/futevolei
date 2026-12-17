import json,struct,base64,sys,numpy as np
def le(f):
    b=open(f,'rb').read()
    if f.endswith('.json'):b=base64.b64decode(json.load(open(f))['glb'])
    jl=struct.unpack('<I',b[12:16])[0];js=json.loads(b[20:20+jl]);b0=20+jl+8
    def acc(i):
        a=js['accessors'][i];bv=js['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.frombuffer(b,np.float32,a['count']*n,b0+bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    return js,acc
for f in sys.argv[1:]:
    js,acc=le(f);print(f)
    for an in js['animations']:
        if an['name'] not in('run','back','left','right','idle','atento'):continue
        piores=[]
        for ch in an['channels']:
            if ch['target']['path']!='rotation':continue
            s=an['samplers'][ch['sampler']];t=acc(s['input'])[:,0];q=acc(s['output'])
            if len(q)<2:continue
            d=abs(float(np.dot(q[0],q[-1])));ang=np.degrees(2*np.arccos(min(1,d)))
            # passo típico entre quadros vizinhos
            st=np.degrees(2*np.arccos(np.clip(np.abs((q[1:]*q[:-1]).sum(1)),0,1))).mean()
            piores.append((ang,st,js['nodes'][ch['target']['node']]['name'][10:]))
        piores.sort(reverse=True);dur=acc(an['samplers'][0]['input'])[-1,0]
        print(' ',an['name'],'dur %.3f'%dur,'quadros',len(acc(an['samplers'][0]['input'])),' maiores saltos fim->início:',[(n,round(a,1),round(s,1)) for a,s,n in piores[:4]])
