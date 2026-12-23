"""Adds what Baku's export leaves out of the .glb: the colors of the materials and the moves. python glb.py DIR"""
import json,struct,sys
import numpy as np
d=sys.argv[1]; p=d+'/wftl-mech.glb'
b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); BIN=bytearray(b[28+n:28+n+struct.unpack('<I',b[20+n:24+n])[0]])
mv=json.load(open(d+'/moves.json')); names=[x.get('name') for x in g['nodes']]
lin=lambda h:[(lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in (1,3,5)]
MAT={'paint':('#a81f2b',.1,.45),'paintedge':('#a4a8b0',.2,.4),'hull':('#454a55',.35,.5),'dark':('#24272e',.35,.55),'edge':('#8a8f9a',.6,.36),'bone':('#d8d0c2',.05,.5),'gun':('#4a4d55',.75,.36),'pit':('#101116',.2,.7)}
GLOW={'visor':'#bfe9ff','drive':'#5fb0ff','lamp':'#ffd9a0'}
for m in g['materials']:
    if m['name'] in MAT: h,me,ro=MAT[m['name']]; m['pbrMetallicRoughness']={'baseColorFactor':lin(h)+[1],'metallicFactor':me,'roughnessFactor':ro}
    elif m['name'] in GLOW: m['pbrMetallicRoughness']={'baseColorFactor':[0,0,0,1],'metallicFactor':0}; m['emissiveFactor']=lin(GLOW[m['name']])
def read(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); dt=np.dtype(t); st=v.get('byteStride',dt.itemsize*c)
    return np.array([np.frombuffer(bytes(BIN[o+k*st:o+k*st+dt.itemsize*c]),dt) for k in range(a['count'])])
def put(a,kind):
    a=np.asarray(a,'<f4'); BIN.extend(b'\0'*(-len(BIN)%4)); g['bufferViews'].append({'buffer':0,'byteOffset':len(BIN),'byteLength':a.nbytes}); BIN.extend(a.tobytes())
    x={'bufferView':len(g['bufferViews'])-1,'componentType':5126,'count':len(a),'type':kind}
    if kind=='SCALAR': x['min'],x['max']=[float(a.min())],[float(a.max())]
    g['accessors'].append(x); return len(g['accessors'])-1
def Q(m):
    w=np.sqrt(max(1e-9,1+m[0,0]+m[1,1]+m[2,2]))/2
    if w>.05: return np.array([(m[2,1]-m[1,2])/(4*w),(m[0,2]-m[2,0])/(4*w),(m[1,0]-m[0,1])/(4*w),w])
    k=int(np.argmax(np.diag(m))); i,j=(k+1)%3,(k+2)%3; r=np.sqrt(1+m[k,k]-m[i,i]-m[j,j]); q=np.zeros(4); q[k]=r/2; q[i]=(m[i,k]+m[k,i])/(2*r); q[j]=(m[j,k]+m[k,j])/(2*r); q[3]=(m[j,i]-m[i,j])/(2*r); return q
def R(q):
    x,y,z,w=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
sk=g['skins'][0]; J=sk['joints']; ibm=read(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); rest={j:np.linalg.inv(m) for j,m in zip(J,ibm)}
up={c:i for i,x in enumerate(g['nodes']) for c in x.get('children',[])}
loc={j:np.linalg.inv(rest.get(up.get(j),np.eye(4)))@rest[j] for j in J}
Y=np.array([[1,0,0],[0,0,1],[0,-1,0]])
err=max(np.abs(rest[j][:3,:3]-Y@np.array(mv['own'][names[j]])).max() for j in J); print('bone axes differ by',round(float(err),5))
def local(j,f):
    m=loc[j].copy(); w,x,y,z=f['made'][names[j]]; t=np.eye(4); t[:3,:3]=R(np.array([x,y,z,w]))
    if names[j]=='hips': t[:3,3]=f['at']
    return m@t
g['animations']=[]
for name,frames in mv['tracks'].items():
    t=put([i/mv['fps'] for i in range(len(frames))],'SCALAR'); a={'name':name,'channels':[],'samplers':[]}
    def ch(j,path,vals,kind): a['samplers'].append({'input':t,'output':put(vals,kind),'interpolation':'LINEAR'}); a['channels'].append({'sampler':len(a['samplers'])-1,'target':{'node':j,'path':path}})
    for j in J:
        q=[Q(local(j,f)[:3,:3]) for f in frames]
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]=-q[i]
        ch(j,'rotation',q,'VEC4')
        if names[j]=='hips': ch(j,'translation',[local(j,f)[:3,3] for f in frames],'VEC3')
    g['animations'].append(a)
for j in J: x=g['nodes'][j]; x.pop('matrix',None); x['translation']=loc[j][:3,3].tolist(); x['rotation']=Q(loc[j][:3,:3]).tolist(); x.pop('scale',None)
# check: skin the mesh with the moves as written, against what Blender shows
c=mv['check']; f=mv['tracks'][c['move']][c['frame']]; W={}
def world(j): 
    if j not in W: W[j]=(world(up[j]) if up.get(j) in rest else np.eye(4))@local(j,f)
    return W[j]
S=np.array([world(j)@m for j,m in zip(J,ibm)])
for x in g['nodes']:
    if 'mesh' not in x: continue
    lo,hi=np.full(3,9.),np.full(3,-9.)
    for pr in g['meshes'][x['mesh']]['primitives']:
        A=pr['attributes']; P=read(A['POSITION']); H=np.c_[P,np.ones(len(P))]; w=read(A['WEIGHTS_0']).astype(float); w/=w.sum(1,keepdims=True); o=np.einsum('nk,nkab,nb->na',w,S[read(A['JOINTS_0'])],H)[:,:3]; o=np.c_[o[:,0],-o[:,2],o[:,1]]; lo=np.minimum(lo,o.min(0)); hi=np.maximum(hi,o.max(0))
    print(x['name'],'off by',np.abs(np.array(c[x['name']])-[lo,hi]).max().round(4),'m')
g['asset']['copyright']='Made for WFTL'
BIN.extend(b'\0'*(-len(BIN)%4)); g['buffers'][0]['byteLength']=len(BIN); js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(p,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(BIN))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(BIN),0x4E4942)+BIN)
print([(a['name'],len(a['channels'])) for a in g['animations']])
