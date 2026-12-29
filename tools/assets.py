"""Post-processes raw generated art into web-ready files. python3 tools/assets.py <raw dir>"""
from PIL import Image, ImageFilter
import numpy as np, sys, os, glob
S=sys.argv[1]+'/';os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def tile(im,n=512):
    a=np.asarray(im.convert('RGB').resize((n,n),Image.LANCZOS)).astype(np.float32)
    lo=np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(70))).astype(np.float32)
    a=a-(lo-lo.mean((0,1)))*.7
    b=np.roll(a,(n//2,n//2),(0,1));t=np.abs(np.linspace(-1,1,n));w=np.clip((t-.72)/.26,0,1);w=np.maximum(w[:,None],w[None,:]);w=w*w*(3-2*w)
    return a*(1-w[...,None])+b*w[...,None]
# name: (target mean luminance, saturation)
L=[('grass',78,.95),('forest',62,.9),('rock',92,.7),('sand',98,.7),('ash',54,.6),('mud',62,.85),('dirt',96,.62),('cobble',88,.55),('plaster',158,.6),('planks',72,1.0),('stonewall',98,.6),('slate',66,.45),('bark',66,.8),('flag',70,.7),('snow',165,.4),('cloth',128,0)]
for i,(k,m,s) in enumerate(L):
    p=S+'tex_'+k+'.png'
    a=tile(Image.open(p if os.path.exists(p) else S+'test_grass.jpg'));g=a.mean(-1,keepdims=True);a=g+(a-g)*s;a=a*(m/a.mean())
    if k=='grass': a=a.mean((0,1))+(a-a.mean((0,1)))*.62
    if k in('plaster','snow'):a=np.minimum(a,215)
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'assets/tex/{i:02d}_{k}.webp',quality=74)
C=384;at=np.zeros((C*2,C*3,4),np.float32)
for i,k in enumerate(['pine','leaf','grass','fern','reed']):
    a=np.asarray(Image.open(S+f'fol_{k}.png').convert('RGB')).astype(np.float32);l=a.max(-1);m=l>26
    ys,xs=np.where(m);r=lambda v,q:int(np.percentile(v,q));x0,x1,y0,y1=r(xs,.1),r(xs,99.9),r(ys,.1),r(ys,99.9)
    a=a[y0:y1+1,x0:x1+1];al=np.clip((a.max(-1)-12)/26,0,1)
    im=Image.fromarray(np.dstack([np.clip(a*1.35,0,255),al*255]).astype('uint8'),'RGBA').resize((C-12,C-12),Image.LANCZOS);v=np.asarray(im).astype(np.float32)
    al=v[...,3:]/255;rgb=v[...,:3];mean=(rgb*al).sum((0,1))/al.sum();rgb=np.where(al>.6,rgb,mean)
    y,x=(i//3)*C+6,(i%3)*C+6;cell=at[(i//3)*C:(i//3+1)*C,(i%3)*C:(i%3+1)*C];cell[...,:3]=mean;at[y:y+C-12,x:x+C-12]=np.dstack([rgb,v[...,3]])
Image.fromarray(np.clip(at,0,255).astype('uint8'),'RGBA').save('assets/tex/foliage.png',optimize=True)
def crop(im,f):w,h=im.size;return im.crop((int(w*f),int(h*f),int(w*(1-f)),int(h*(1-f))))
for f in glob.glob(S+'por_*.png'):
    n=os.path.basename(f)[:-4];im=Image.open(f).convert('RGB');im=crop(im,.09) if 'tam' in n else im;im.resize((384,384),Image.LANCZOS).save(f'assets/img/{n}.webp',quality=80)
for f in glob.glob(S+'mem_*.png'):
    n=os.path.basename(f)[:-4];im=Image.open(f).convert('RGB');im=crop(im,.055) if n=='mem_m1' else im;im.resize((1280,720),Image.LANCZOS).save(f'assets/img/{n}.webp',quality=78)
im=Image.open(S+'por_keeper.png').convert('RGB')
for z in(180,512):im.resize((z,z),Image.LANCZOS).save(f'assets/img/icon{z}.png')
