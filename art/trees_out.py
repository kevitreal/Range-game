# near trees for the game, from trees.glb
import sys;sys.path.insert(0,'/home/user/art')
from bl import *
import json
from trees import build,SPEC
buf=bytearray();H={}
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
for kd,sd in SPEC:
    V,F,UV,C,N,MI,size=build(kd,sd);F=np.array(F);UV=np.array(UV,float);n=len(V);N=N/np.linalg.norm(N,axis=1,keepdims=True);T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]) if F.shape[1]==4 else F;lf=np.zeros(n);lf[F[np.array(MI)==1].ravel()]=1;sc=float(np.abs(V).max())*1.001;um=float(np.abs(UV).max());C=np.array(C)
    H[kd+str(sd)]=dict(n=n,i=int(T.size),s=round(sc,4),u=round(um,4),b=0,pos=put(np.c_[np.round(np.stack([V[:,0],V[:,2],-V[:,1]],1)/sc*32767),np.zeros(n)].astype(np.int16)),nrm=put(np.c_[np.round(np.stack([N[:,0],N[:,2],-N[:,1]],1)*127),np.zeros(n)].astype(np.int8)),uv=put(np.round(UV/um*32767).astype(np.int16)),col=put(np.c_[np.round(np.clip(C[:,:3],0,1)*255),lf*255].astype(np.uint8)),lay=0,ix=put(T.ravel().astype(np.uint16)));print(kd,sd,n,T.shape,lf.mean(),UV[lf>0].min(0),UV[lf>0].max(0),C.min(0),C.max(0))
D='/home/user/game/assets/';import base64;json.dump({'h':H,'b':base64.b64encode(buf).decode()},open(D+'trees'+'.json','w'),separators=(',',':'));print(len(buf))
