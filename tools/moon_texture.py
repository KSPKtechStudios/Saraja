# Kuu 128 x 128: pehmeät meret (kehrääjäneito rukin ääressä), kraatterit ja säteet, hienojakoinen pinta
import math, base64, numpy as np
from PIL import Image
N=128; S=N/32.0
yy,xx=np.mgrid[0:N,0:N].astype(float)+0.5
px,py=xx/S,yy/S                         # 32-ruudukon koordinaatit (vanha piirros)
rng=np.random.default_rng(7)
def vnoise(x,y,seed):
    g=np.random.default_rng(seed).random((80,80))
    xi=np.floor(x).astype(int)%79; yi=np.floor(y).astype(int)%79; fx=x-np.floor(x); fy=y-np.floor(y)
    fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy)
    a=g[yi,xi]; b=g[yi,xi+1]; c=g[yi+1,xi]; d=g[yi+1,xi+1]
    return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy
def fbm(x,y,seed,o=5):
    v=0; a=0.5
    for i in range(o): v=v+a*vnoise(x,y,seed+i); x=x*2.03+1.7; y=y*2.03+3.1; a*=0.5
    return v
def seg(ax,ay,bx,by):
    vx,vy=bx-ax,by-ay; t=np.clip(((px-ax)*vx+(py-ay)*vy)/(vx*vx+vy*vy),0,1); return np.hypot(px-ax-vx*t,py-ay-vy*t)
n=(fbm(px*0.45,py*0.45,3)-0.5)*2.2
L=np.zeros((N,N))
def put(mask,v):
    global L; L=np.where(mask,np.maximum(L,v),L)
for (cx,cy,r) in [(25.5,7.5,3.4),(27.5,12,2.2),(7.5,26,2.6),(23.5,26.5,2.6),(5.2,13,1.8),(16,26.5,1.8)]:
    put(np.hypot(px-cx,py-cy)<r+n,0.8)
put(np.hypot(px-11.8,py-8.2)<2.6+n*0.4,1.0)                       # pää
for t in [i/24 for i in range(25)]:                                  # hiukset
    hx=10.6-4.2*t-1.2*math.sin(t*3.0); hy=9.0+13.0*t
    put(np.hypot(px-hx,py-hy)<1.5+0.5*t+n*0.4,0.92)
put(seg(12.2,11.0,12.9,18.0)<2.0+n*0.4,0.75)                         # vartalo
put(((px-13.4)/6.0)**2+((py-21.0)/3.1)**2<1+n*0.2,0.75)              # helma
put(seg(13.2,13.2,18.3,15.2)<0.75,0.75)                              # käsi
d=np.hypot(px-22.0,py-16.5)
put(np.abs(d-4.5)<0.6,0.9); put(d<1.0,0.9)                           # rukin pyörä
for a in (0.35,1.4,2.45):
    put((d<4.3)&(seg(22-math.cos(a)*4.3,16.5-math.sin(a)*4.3,22+math.cos(a)*4.3,16.5+math.sin(a)*4.3)<0.32),0.65)
put((seg(22,16.5,19.6,25.0)<0.45)|(seg(22,16.5,24.8,24.6)<0.45),0.65)
put(seg(17.6,15.8,16.4,6.0)<0.4,0.6)                                 # kuontalo
put(np.hypot(px-16.4,py-6.2)<1.5+n*0.3,0.45)
# pehmeät reunat: gaussinen sumennus
def blur(a,s):
    k=np.exp(-0.5*(np.arange(-3*int(s+1),3*int(s+1)+1)/s)**2); k/=k.sum()
    a=np.apply_along_axis(lambda r: np.convolve(r,k,'same'),1,a)
    return np.apply_along_axis(lambda r: np.convolve(r,k,'same'),0,a)
M=blur(L,1.6)
r=np.hypot(xx-N/2,yy-N/2)/(N/2)
base=0.9-0.33*M*(0.85+0.3*fbm(xx*0.08,yy*0.08,11))
base+= (fbm(xx*0.12,yy*0.12,21)-0.5)*0.12 + (fbm(xx*0.5,yy*0.5,31)-0.5)*0.05
# kraatterit: kuoppa varjoon ylävasemmalta valaistuna, kirkas reunus; muutamalla säteet
cr=[(26,20.5,1.7,1),(8,4.8,1.3,0),(19,27.5,1.3,0),(4.5,18.5,1.1,0),(28.3,15.5,1.0,0),(13.5,28.5,1.0,0),(24.5,3.8,1.0,0),(6.5,9.5,0.9,0),(29,9,0.8,0),(10.5,24.5,0.8,0)]
for i in range(18):
    a=rng.random()*6.283; rr=rng.random()**0.6*14.5
    cr.append((16+math.cos(a)*rr,16+math.sin(a)*rr,0.2+rng.random()*0.35,0))
cr.append((20.5,24.0,0.9,1))
sh=np.zeros((N,N))
for (cx,cy,R,ray) in cr:
    dx,dy=px-cx,py-cy; dd=np.hypot(dx,dy)/R
    t=(dx+dy)/(R*1.414)                                  # -1 ylävasen ... 1 alaoikea (valo ylävasemmalta)
    bowl=np.clip(1-dd,0,1)**0.35*(dd<1)
    sh+= bowl*(-0.10*np.clip(-t,0,1)+0.06*np.clip(t,0,1)-0.03)
    sh+= 0.05*np.exp(-((dd-1.05)/0.2)**2)                 # matala reunavalli
    if ray:
        ang=np.arctan2(dy,dx); rays=np.clip(np.sin(ang*5+cx)*0.5+np.sin(ang*11+cy)*0.5,0,1)**6
        sh+=0.045*rays*np.exp(-np.maximum(dd-1,0)/2.5)*(dd>1.1)
v=np.clip(base+sh,0,1.1)
v*=1-0.22*np.clip(r,0,1)**3                                          # reunan tummuminen
rim=np.clip((r-0.9)/0.1,0,1)                                         # kultainen reunus
R_=v*1.0+0.02+rim*0.07; G_=v*0.975+0.01+rim*0.04; B_=v*0.89-rim*0.02
img=np.stack([R_,G_,B_],-1); img=np.clip(img*255,0,255).astype(np.uint8)
a=np.full((N,N,1),255,np.uint8)
rgba=np.concatenate([img,a],-1)
Image.fromarray(rgba).save('moon128.png')
m=Image.fromarray(rgba); mm=np.array(m).copy(); mm[r>1]=0; Image.fromarray(mm).resize((512,512),Image.LANCZOS).save('moon128_big.png')
open('b64.txt','w').write(base64.b64encode(rgba.tobytes()).decode())
