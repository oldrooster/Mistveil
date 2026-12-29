"""Bakes the island heightmap + splat maps from the hand-drawn map (assets/img/map.jpg).
World metres = (pixel - centre) * 3.2.   python3 tools/bake.py [preview.png]"""
from PIL import Image, ImageDraw
import numpy as np, sys, gzip, os
from scipy import ndimage as N
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W,H=1344,756; rng=np.random.RandomState(7)
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def noise(cell,seed):
    r=np.random.RandomState(seed); gw,gh=int(W/cell)+4,int(H/cell)+4
    return N.map_coordinates(r.rand(gh,gw)*2-1,[Y/cell+1,X/cell+1],order=3,mode='nearest')
def fbm(cell,seed,o=4):
    s=0;a=1;t=0
    for i in range(o): s=s+a*noise(cell/2**i,seed+i);t+=a;a*=.5
    return s/t
def ridged(cell,seed,o=5):
    s=0;a=1;t=0
    for i in range(o): s=s+a*(1-np.abs(noise(cell/2**i,seed+i))*1.6);t+=a;a*=.5
    return s/t
def ell(cx,cy,rx,ry,rot=0):
    c,s=np.cos(rot),np.sin(rot);dx,dy=X-cx,Y-cy
    return np.sqrt(((dx*c+dy*s)/rx)**2+((-dx*s+dy*c)/ry)**2)
def ss(a,b,v): t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def line(pts,w):
    im=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(im);P=[(x*2,y*2) for x,y in smooth(pts)]
    d.line(P,fill=255,width=max(1,int(w*2)),joint='curve');return np.asarray(im.resize((W,H),Image.BOX)).astype(np.float32)/255
def smooth(p,n=6):
    if len(p)<3:return p
    o=[];q=[p[0]]+list(p)+[p[-1]]
    for i in range(1,len(q)-2):
        a,b,c,e=map(np.array,(q[i-1],q[i],q[i+1],q[i+2]))
        for k in range(n):
            t=k/n;o.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3)))
    return o+[tuple(p[-1])]
def dist_line(pts):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).line(smooth(pts),fill=255);return N.distance_transform_edt(np.asarray(im)==0)
# ---- land mask
a=np.asarray(Image.open('assets/img/map.jpg').convert('RGB')).astype(float)
land=(a[...,0]-a[...,2])>-4
land[:30]=0;land[-30:]=0;land[:,:30]=0;land[:,-30:]=0
land=N.binary_closing(N.binary_opening(land,iterations=2),iterations=5)
lab,n=N.label(land);sz=N.sum(land,lab,range(1,n+1));land=N.binary_fill_holes(lab==np.argmax(sz)+1)
im=Image.fromarray((land*255).astype('uint8'));d=ImageDraw.Draw(im)
def rect(x0,y0,x1,y1,v):d.rectangle((x0,y0,x1,y1),fill=v)
rect(1090,350,1210,412,0);d.ellipse((1125,392,1172,440),fill=255)          # lighthouse beams
rect(950,110,1060,150,0);d.ellipse((960,138,1052,215),fill=255);rect(1052,180,1080,215,0)
rect(60,280,230,303,0);rect(355,430,410,447,0)
rect(330,612,425,650,0);d.polygon([(300,600),(330,625),(360,612),(385,603),(420,610),(430,625),(430,590),(330,590)],fill=255)
rect(222,505,256,545,0);rect(290,640,312,655,0);d.ellipse((930,400,975,430),fill=0)
rect(680,130,722,175,0);rect(1108,255,1140,300,0)
land=N.binary_opening(np.asarray(im)>0,iterations=3)
isles=[(225,188,24,17,34),(190,222,22,15,14),(268,212,9,8,16),(245,662,13,12,26),(1163,592,11,10,16),(1062,672,10,9,10),(1125,300,10,12,18),(170,410,12,14,24),(108,372,13,16,22),(345,180,15,13,10)]
for x,y,rx,ry,h in isles: land|=ell(x,y,rx,ry)+fbm(14,int(x),2)*.25<1
din=N.distance_transform_edt(land);dout=N.distance_transform_edt(~land)
main=ell(672,400,560,300)<1
# ---- relief
beach=np.zeros((H,W),np.float32)
for x,y,r in [(385,608,45),(385,440,48),(1040,420,95),(1035,300,50),(560,535,45),(945,420,45),(640,590,30),(455,300,30)]: beach=np.maximum(beach,1-ss(.6,1.1,ell(x,y,r,r)))
bluff=9+5*fbm(60,3,2)
rise=bluff*ss(0,3.2,din)*(1-beach)+beach*(0.35*np.minimum(din,14)+.2)
rise+=np.minimum(din,60)*.09+(fbm(70,11)*7+fbm(22,17,3)*2.6)*ss(4,30,din)
h=rise.copy()
def raise_(cx,cy,rx,ry,amt,e0=.45,e1=1.15,rot=0):
    global h; h=h+amt*(1-ss(e0,e1,ell(cx,cy,rx,ry,rot)+fbm(24,int(cx),3)*.18))
raise_(425,185,70,55,34);raise_(1005,180,48,40,34);raise_(180,325,32,30,17);raise_(300,490,32,28,12)
raise_(1105,545,34,30,9);raise_(900,612,48,30,12);raise_(1148,420,24,22,12);raise_(340,265,30,28,14)
flat=lambda cx,cy,rx,ry,t,rot=0:None
def flatten(m,target):
    global h; h=h*(1-m)+target*m
# town basin
tm=(1-ss(.75,1.05,ell(400,560,120,95)))*ss(2,12,din);flatten(tm*.8,5+np.minimum(din,40)*.06+fbm(40,5,2)*1.2)
# wetlands: hover around sea level so the water plane makes pools
mire=1-ss(.65,1.05,ell(362,338,78,34)+fbm(20,9,3)*.2);fen=1-ss(.65,1.05,ell(800,250,98,82)+fbm(24,12,3)*.22)
fen*=ss(3,12,din);wet=np.maximum(mire,fen);flatten(wet,.35+fbm(13,31,3)*5)
# spine of bones
ridge=[[(515,300),(570,310),(640,335),(690,365),(735,400),(780,430),(840,480)],[(520,455),(560,440),(610,415),(650,395)],[(740,440),(790,470)]]
rd=ridged(34,41);mt=np.zeros((H,W))
for r,w,top in zip(ridge,(46,27,30),(150,78,90)):
    q=1-ss(0,1,dist_line(r)/w+fbm(26,77,3)*.2);mt=np.maximum(mt,q**1.35*top*(.45+.75*rd))
h+=mt
# caldera
c=ell(545,383,60,37)+fbm(20,55,3)*.06
h=h+34*np.exp(-((c-1.02)/.2)**2);fl=1-ss(.62,.95,c);flatten(fl,3.5+fbm(16,61,2)*1.2);h=np.where(c<.95,np.minimum(h,40),h)
# cinder crag
v=ell(712,632,44,38);cone=118*np.clip(1-v,0,1)**1.25*(.82+.3*rd);cr=1-ss(.1,.2,v);h=np.where(v<1.05,np.maximum(h,6+cone),h);h=h*(1-cr)+(52)*cr
ashy=(1-ss(.75,1.1,np.minimum(ell(850,585,130,58),ell(712,620,75,48))+fbm(26,71,3)*.2));h+=ashy*(ridged(18,88,3)-.5)*7*ss(4,20,din)
for x,y,rx,ry,t in isles: h+=np.clip(1-ell(x,y,rx,ry),0,1)**1.2*t*(1.0+.4*rd)*(din>0)
# ---- rivers
rivers=[([(845,366),(855,370),(862,380),(866,398),(888,425),(915,430),(955,432)],3.2),([(506,476),(501,492),(498,508),(492,528),(490,548),(497,572)],3),([(378,274),(385,286),(382,300),(385,314),(392,328)],2.6)]
rv=np.full((H,W),1e9)
for p,w in rivers: rv=np.minimum(rv,dist_line(p)/w)
print("wet",wet.max(),(h[wet>.8]).min(),(h[wet>.8]<0).mean(),h[180,1005],h[383,545])
bank=1-ss(1,4.2,rv);h=h*(1-bank)+np.minimum(h,1.4)*bank;h=np.where(rv<1.6,np.minimum(h,-1.7*(1-ss(.5,1.6,rv))+.5*ss(.5,1.6,rv)),h)
# ---- roads
R=dict(
 north=[(402,480),(409,460),(412,440),(425,400),(430,380),(445,360),(460,340),(455,325),(435,312),(403,298)],
 pass_=[(402,480),(410,487),(445,493),(480,500),(540,510),(590,507),(605,522),(650,550),(665,570),(703,578)],
 smug=[(402,480),(385,490),(355,492),(320,490),(306,487)],townw=[(355,492),(358,510),(375,530),(385,548),(398,556)],
 townb=[(480,502),(478,512),(455,522),(420,535),(398,556)],townk=[(398,556),(375,560),(358,575)],
 towns=[(398,556),(412,566),(432,580),(455,592),(470,612)],dock=[(398,556),(396,575),(392,592),(388,602)],
 mid=[(455,325),(500,316),(540,320),(565,326)],west=[(403,298),(350,296),(300,298),(285,310),(265,330),(250,345),(242,365)],
 gall=[(186,335),(200,350),(210,370),(242,368)],round_=[(403,298),(422,285),(432,270),(410,250),(395,266),(403,290)],
 howl=[(410,250),(425,230),(445,205),(445,185),(428,168)],bluffw=[(410,252),(375,250),(352,240)],
 ring=[(432,268),(470,270),(482,285),(482,305),(500,316)],bleak=[(470,270),(520,252),(580,238),(640,238),(688,242)],
 fenw=[(688,242),(680,260),(663,285),(672,300),(705,315),(718,330),(755,340),(775,358),(790,365),(815,355),(850,345),(865,352),(880,375),(890,400),(888,425),(895,445),(885,480),(850,503)],
 ashr=[(850,503),(820,515),(790,535),(750,562),(703,578)],hollow=[(590,507),(590,480),(602,465),(640,448),(668,436)],
 weep=[(650,550),(680,522),(695,495),(684,460),(668,436)],fenm=[(688,242),(740,232),(790,225),(840,214),(880,220),(922,232)],
 cit=[(850,345),(870,320),(870,300),(895,285),(930,265),(932,245),(935,225),(958,212),(985,198)],
 whis=[(890,400),(925,385),(937,366),(960,340),(1000,335),(1050,322)],cove=[(930,265),(975,268),(990,290)],
 mon=[(850,503),(870,525),(920,535),(950,550),(990,562),(1040,566),(1070,555),(1095,552)],
 light=[(1095,552),(1118,520),(1132,480),(1145,440),(1147,425)],keep=[(790,535),(830,580),(878,604),(900,612)],
 widow=[(900,612),(945,616),(976,610)],cald=[(450,352),(468,372),(490,382),(515,385),(540,385)],gloom=[(885,480),(950,480),(1010,500),(1050,530),(1090,548)],
 crag=[(703,578),(706,590)],slight=[(650,550),(632,565),(626,572)])
road=np.zeros((H,W));wide=np.zeros((H,W))
for k,p in R.items(): road=np.maximum(road,line(p,2.0));wide=np.maximum(wide,1-ss(2,6.5,dist_line(p)))
hs=N.gaussian_filter(h,5);wade=ss(1.2,3.5,rv)
target=np.maximum(hs,1.6);m=wide*wade;h=h*(1-m)+target*m
# ---- pads for landmarks  x,y,radius px, height(None=auto)
pads=[(343,565,17,None),(388,524,8,None),(300,481,15,None),(455,462,13,None),(180,318,17,None),(245,378,15,None),(272,288,11,None),(840,212,11,3),(1005,178,24,None),(900,612,18,None),(978,612,8,None),(1103,546,15,None),(1148,420,8,None),(625,573,8,None),(690,490,14,None),(580,232,15,None),(430,160,12,None),(545,383,26,3),(755,349,8,None),(828,370,8,None),(795,250,14,1.4),(362,338,8,1.2),(955,330,10,None),(1000,480,10,None),(712,632,5,52),(668,434,10,None),(442,420,9,None),(225,190,7,None),(190,222,6,None),(245,662,5,None),(1052,318,6,None),(1163,592,4,None),(345,180,5,None),(398,556,11,None),(410,262,9,None),(345,500,9,None)]
hs=N.gaussian_filter(h,3)
for x,y,r,t in pads:
    q=1-ss(.8,1.5,ell(x,y,r,r));t=max(2.2,float(hs[y,x])) if t is None else t;h=h*(1-q)+t*q
h=np.where(land,np.maximum(h,np.where((rv<4)|(wet>.3)|(beach>.2),h,.8)),-np.minimum(dout,34)*.42-.4)
h=np.where(land,h,h);hh=N.gaussian_filter(h,.7);h=np.where((din>2)&(mt<6),hh,h)
# dead zone: never let non wet inland drop underwater
low=land&(wet<.2)&(rv>3)&(din>3);h=np.where(low,np.maximum(h,.7),h)
# ---- splats
forest=np.zeros((H,W));pine=np.zeros((H,W));dead=np.zeros((H,W));n1=fbm(14,91,3);n2=fbm(30,95,3)
def patch(cx,cy,rx,ry,rot=0):return 1-ss(.7,1.1,ell(cx,cy,rx,ry,rot)+n1*.25)
bleak=patch(585,235,95,50);weep=patch(692,500,72,44);whis=np.maximum(patch(955,335,75,48),patch(1050,345,45,28));gloom=np.maximum(patch(1000,500,112,50),patch(1110,470,40,40))
dead=np.maximum(bleak,weep);pine=np.maximum(whis,gloom);forest=np.maximum(dead,pine)
scat=np.clip(n2*1.6,0,1)*.16*(1-ashy)*(1-wet);pine=np.maximum(pine,scat);dead=np.maximum(dead,np.maximum(wet*.13,ashy*.05))
clear=1-np.clip(wide*1.2,0,1)
for x,y,r,t in pads: clear*=ss(.9,1.5,ell(x,y,r,r))
clear*=ss(3,8,din)*(mt<14)*ss(.7,1.1,ell(400,562,88,72))*(ell(545,383,60,37)>1.1)*(ell(712,632,44,38)>1)
pine*=clear;dead*=clear
town=(1-ss(.85,1.05,ell(400,560,100,82)))
cob=np.zeros((H,W))
for k in('townw','townb','townk','towns','dock'): cob=np.maximum(cob,line(R[k],2.4))
cob=np.maximum(cob,(1-ss(.8,1.1,ell(398,556,8,8))));cob=np.maximum(cob,(1-ss(.7,1.1,ell(343,565,17,17)))*.8)
for x,y,r in[(180,318,16),(1005,178,22),(900,612,17),(1103,546,14),(300,481,10),(840,212,8)]: cob=np.maximum(cob,(1-ss(.6,1.1,ell(x,y,r,r)+n1*.4))*.8)
road=np.where(rv<1.4,0,road)
mud=np.maximum(wet*.9,(1-ss(1.2,4,rv))*.8);lava=(1-ss(.1,.2,v))+np.clip(1-ell(735,612,26,16),0,1)*np.clip(ridged(9,99,3)-.62,0,1)*4*(v>.9)
u8=lambda q:(np.clip(q,0,1)*255).astype(np.uint8)
half8=lambda q:np.asarray(Image.fromarray(q).resize((W//2,H//2),Image.BOX)).tobytes()
town=ss(.75,1.1,ell(396,555,72,58));pine=pine*(.3+.7*town);forest=forest*(.3+.7*town)
s1=np.stack([u8(road*(1-cob)),u8(forest),u8(ashy),u8(mud)],-1);s2=np.stack([u8(cob),u8(pine),u8(dead),u8(lava)],-1)
q=np.clip((h+40)*200,0,65535).astype(np.uint16)
dq=q.astype(np.int32);dq[:,1:]-=q[:,:-1].astype(np.int32);dq=(dq&65535).astype(np.uint16)
raw=(dq&255).astype(np.uint8).tobytes()+(dq>>8).astype(np.uint8).tobytes()+b''.join(half8(s1[...,i]) for i in range(4))+b''.join(half8(s2[...,i]) for i in range(4))
open('assets/data/island.bin','wb').write(gzip.compress(raw,9));print('bin',os.path.getsize('assets/data/island.bin'),h.min(),h.max())
if len(sys.argv)>1:
    gy,gx=np.gradient(h,3.2);sh=np.clip(.6-(gx+gy)*.55,0.1,1.2)
    c=np.stack([80+60*s1[...,0]/255+50*cob+60*ashy,105-40*forest-50*ashy+30*road,60-20*forest+0*h],-1)
    sl=np.hypot(gx,gy);c=np.where((sl>.8)[...,None],[120,118,115],c)*sh[...,None];c=np.where((h<0)[...,None],[30,60,75],c)
    c+=np.stack([lava*200,lava*60,lava*0],-1);Image.fromarray(np.clip(c,0,255).astype('uint8')).save(sys.argv[1])
