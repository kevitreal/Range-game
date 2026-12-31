# web textures
import numpy as np,json
from PIL import Image
O='/home/user/art/out/';D='/home/user/game/assets/'
z=np.load(O+'tiles.npz');n=len([k for k in z.files if k[0]=='c'])
bc=np.asarray(Image.open(O+'balls_col.png').convert('RGB'))/255.;bn=np.asarray(Image.open(O+'balls_nrm.png').convert('RGB'))/255.*2-1;N=512;one=np.ones((N,N))
L=[(z[f'c{i}'],z[f'n{i}'],z[f'r{i}'],z[f'a{i}']) for i in range(n-1)]+[(bc,bn,one*.35,one)]+[(z[f'c{n-1}'],z[f'n{n-1}'],z[f'r{n-1}'],z[f'a{n-1}'])]
# keep the plain grey tiles in sRGB so detail survives compression
c=np.concatenate([l[0] for l in L]);r=np.concatenate([np.dstack([l[1][...,0]*.5+.5,l[1][...,1]*.5+.5,l[2]]) for l in L])
Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(D+'tiles_col.webp',quality=80,method=6);Image.fromarray((np.clip(r,0,1)*255).astype(np.uint8)).save(D+'tiles_nr.webp',quality=84,method=6);print('layers',len(L))
Image.open(O+'balls_col.png').convert('RGB').save(D+'balls.webp',quality=84,method=6)
def sv(im,name,q,**k):im.save(D+name,quality=q,method=6,**k)
c=np.load(O+'clouds5.npy');print('clouds',c.shape,[ (float(c[...,i].min()),float(c[...,i].max())) for i in range(4)])
im=np.clip(np.dstack([c[...,0]/max(1e-6,np.percentile(c[...,0],99.95)),c[...,1]/max(1e-6,np.percentile(c[...,1],99.95)),c[...,3]]),0,1)**.5;sv(Image.fromarray((im*255).astype(np.uint8)),'clouds.webp',74);ci=np.clip(c[...,2]/max(1e-6,np.percentile(c[...,2],99.9)),0,1)**.5;sv(Image.fromarray((ci*255).astype(np.uint8)).resize((2048,512),3),'cirrus.webp',70)
a=Image.open(O+'pano_sun_6144.png').convert('RGBA');sv(a,'pano_sun.webp',80,alpha_quality=80);b=Image.open(O+'pano_sky_6144.png').convert('RGB').resize((3072,205),3);sv(b,'pano_sky.webp',80);d=np.asarray(Image.open(O+'pano_dist_6144.png').convert('RGB').resize((3072,205),0))[...,0];Image.fromarray(d).save(D+'pano_dist.webp',lossless=True)
json.dump(json.load(open(O+'shore.json')),open(D+'shore.json','w'))
for k in('col','nrm'):sv(Image.open(O+f'turf_{k}.png').convert('RGB'),f'turf_{k}.webp',84)
for k in('col','nrm'):sv(Image.open(O+f'leaf_{k}.png'),f'leaf_{k}.webp',82)
sv(Image.open(O+'imp_col.png'),'imp_col.webp',82,alpha_quality=70)
import bpy
im=bpy.data.images.load(O+'imp_nrm.exr');w,h=im.size;px=np.empty(w*h*4,np.float32);im.pixels.foreach_get(px);px=px.reshape(h,w,4)[::-1];print('imp nrm',w,h,px[...,:3].min(),px[...,:3].max());q=Image.fromarray((np.clip(px[...,:3]*.5+.5 if px[...,:3].min()<-.05 else px[...,:3],0,1)*255).astype(np.uint8)).resize((1024,1024*h//w),3);sv(q,'imp_nrm.webp',84)
import os;print({f:os.path.getsize(D+f)//1024 for f in sorted(os.listdir(D))},sum(os.path.getsize(D+f) for f in os.listdir(D))//1024)
