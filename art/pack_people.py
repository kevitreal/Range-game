# pack the five people into one binary for the game (game axes: x right, y up, facing +z)
import numpy as np,pickle,json,sys
from PIL import Image
O='/home/user/art/out/';D='/home/user/game/assets/';import os;os.makedirs(D,exist_ok=True)
Q=2.6;buf=bytearray();H={'q':Q,'v':[]}
g=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1)
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
for k in('m1','m2','m3','f1','f2'):
    d=pickle.load(open(O+f'p_{k}.pkl','rb'));e=dict(k=k,H=d['H'],J={a:[round(x,4) for x in g(np.array(b))] for a,b in d['J'].items()},grip={s:{q:[round(x,4) for x in g(np.array(v))] for q,v in r.items()} for s,r in d['grip'].items()},lod=[]);H['bones']=d['bones']
    for P,N,U,BI,BW,RG,IX in d['lod']:
        RG=RG.copy();P=P.copy()
        cl=BI[:,0]==d['bones'].index('club');bu=BI[:,0]==d['bones'].index('bucket');RG[bu]=8
        n=len(P);w=np.round(BW*255).astype(int);w[:,0]+=255-w.sum(1);b=np.clip(w,0,255).astype(np.uint8)
        e['lod'].append(dict(n=n,i=len(IX),pos=put(np.c_[np.round(np.clip(g(P)/Q,-1,1)*32767),np.zeros(n)].astype(np.int16)),nrm=put(np.c_[np.round(g(N)*127),np.zeros(n)].astype(np.int8)),uv=put(np.round(np.clip(np.c_[U[:,0],1-U[:,1]],0,1)*65535).astype(np.uint16)),bi=put(BI.astype(np.uint8)),bw=put(b),rg=put(np.c_[RG,np.zeros((n,3))].astype(np.uint8)),ix=put(IX.astype(np.uint16))))
    H['v'].append(e)
    for s in('col','nra'):Image.open(O+f'p_{k}_{s}.png').convert('RGB').save(D+f'p_{k}_{s}.webp',quality=82 if s=='col' else 86,method=6)
import base64;json.dump({'h':H,'b':base64.b64encode(buf).decode()},open(D+'people'+'.json','w'),separators=(',',':'));print(len(buf))
