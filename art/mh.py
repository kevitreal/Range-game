# MakeHuman CC0 base mesh -> posed, shaped body data in Blender axes (metres, z up, facing -Y)
import numpy as np, json, os
D='/home/user/makehumancommunity/makehuman/makehuman/data/'
def load():
    V=[];F=[];UV=[];FU=[];G=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):UV.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):
            p=[q.split('/') for q in l.split()[1:]];F.append([int(q[0])-1 for q in p]);FU.append([int(q[1])-1 for q in p]);G.append(g)
    return np.array(V),F,np.array(UV),FU,np.array(G)
BV,BF,BUV,BFU,BG=load()
SK=json.load(open(D+'rigs/default.mhskel'));WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def target(name):
    p=D+'targets/'+name+'.target';ix=[];d=[]
    for l in open(p):
        if l[0]=='#' or not l.strip():continue
        q=l.split();ix.append(int(q[0]));d.append([float(x) for x in q[1:4]])
    return np.array(ix,int),np.array(d,float).reshape(-1,3)
def shape(sex='male',age='young',muscle='average',weight='average',race='caucasian',extra=(),height=None):
    V=BV.copy()
    def ap(n,w=1.):
        i,d=target(n);V[i]+=d*w
    ap(f'macrodetails/{race}-{sex}-{age}');ap(f'macrodetails/universal-{sex}-{age}-{muscle}muscle-{weight}weight')
    for n,w in extra:ap(n,w)
    return V
def joints(V):
    J={}
    for n,ix in SK['joints'].items():J[n]=V[ix].mean(0)
    return J
def conv(P):P=np.asarray(P);return np.stack([P[...,0],-P[...,2],P[...,1]],-1)*.1
if __name__=='__main__':
    V=shape();J=joints(V);P=conv(V);print(P[:13380].min(0),P[:13380].max(0));g=BG=='body';print(g.sum(),max(max(f) for f,k in zip(BF,g) if k))
    for n in ('root','spine05','spine01','neck01','head','upperarm01.L','lowerarm01.L','wrist.L','finger2-1.L','upperleg01.L','lowerleg01.L','foot.L'):print(n,conv(J[SK['bones'][n]['head']]).round(3))
