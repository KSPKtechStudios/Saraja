"""Perustukka: puukolla leikattu, epätasainen pörrötukka omana low poly -kappaleenaan (kaksi suortuvakerrosta) + 128 x 64 -tekstuuri."""
import numpy as np
from mathutils import Vector
TW,TH=128,64
def make(bvh,ey,ey0,ey1,zc,HAIR,seed=11):
    """bvh: pään pinta ilman korvia; ey silmien korkeus; ey0..ey1 korvan ala- ja yläreuna; zc pään keskikohta syvyydessä."""
    rng=np.random.default_rng(seed); c=np.array([0,ey+.028,zc]); tl=np.radians(24)                      # päälaen pyörre on hieman takana
    ax=np.array([0,np.cos(tl),-np.sin(tl)]); fr=np.array([0,np.sin(tl),np.cos(tl)]); sx=np.array([1.,0,0])
    def hit(th,ph):
        d=ax*np.cos(ph)+(fr*np.cos(th)+sx*np.sin(th))*np.sin(ph); q=bvh.ray_cast(Vector(c+d*.18),Vector(-d)); return np.array(q[0]) if q[0] else c+d*.09,d
    A=np.radians([0,28,50,60,70,82,100,112,128,155,180])                                       # helman korkeus: otsa, ohimo, korva, niska
    helma=np.array([ey+.047,ey+.046,ey+.036,ey+.002,ey-.004,ey1-.010,ey1-.012,ey0+.012,ey0-.010,ey0-.022,ey0-.026])
    paks=np.array([.013,.013,.012,.010,.012,.020,.021,.017,.014,.013,.013])
    L=18; lev=rng.uniform(.75,1.3,L); e=np.concatenate([[0],np.cumsum(lev)])/lev.sum()*2*np.pi+.12        # suortuvien rajat
    th=np.empty(2*L); th[0::2]=e[:-1]; th[1::2]=e[:-1]+np.diff(e)*rng.uniform(.4,.6,L); n=2*L; karki=np.arange(n)%2==1
    V=[];T=[];UV=[]
    def quad(a,b_,c_,d,uv): T.extend([[a,b_,c_],[a,c_,d]]); UV.extend([[uv[0],uv[1],uv[2]],[uv[0],uv[2],uv[3]]])
    us=np.linspace(0,TW,n+1)
    def kerros(raja,rivit,lisa,v0,v1,isku,pr):
        """raja(suunta) -> helman korkeus; lisa: paksuus alemman kerroksen päälle."""
        cols=[]
        for j in range(n):
            t0=th[j]; et=np.cos(t0/2)**4                                                    # etuosa pyyhkäistään sivulle
            sw=lambda f: t0+.42*et*f**1.6+pr[j]*.13*f
            lo,hi=.25,2.6
            for _ in range(22):
                m=(lo+hi)/2; p,_d=hit(sw(1.),m); a=abs(np.arctan2(p[0],p[2]-zc)); g=raja(a)+(isku[j] if not karki[j] else -isku[j]*.6)
                if p[1]>g: lo=m
                else: hi=m
            ph=(lo+hi)/2; col=[]
            for k in range(1,rivit+1):
                f=k/rivit; p,d=hit(sw(f),ph*f**.92); a=abs(np.arctan2(p[0],p[2]-zc)); w=np.interp(a,A,paks)
                h=.012*(1-f)+w*f if f<1 else w*.86
                h+=lisa*(1 if f<1 else .8)+(.0034 if karki[j] else -.0030)*min(1,f*1.6)+rng.uniform(-.0012,.0012)
                o=d*np.array([1,.55 if f>.6 else 1,1]); col.append(p+o/np.linalg.norm(o)*h)
            p,d=hit(sw(1.),ph*.90); col.append(p+d*(.001+lisa*.6)); cols.append(col)
        p,d=hit(0,.0001); V.append(p+d*(.013+lisa)); top=len(V)-1; ix=[]
        for col in cols: ix.append(list(range(len(V),len(V)+len(col)))); V.extend(col)
        vs=np.linspace(v0,v1-2,rivit+1)
        for j in range(n):
            a,b_=ix[j],ix[(j+1)%n]; u0,u1=us[j],us[j+1]; T.append([top,a[0],b_[0]]); UV.append([((u0+u1)/2,vs[0]),(u0,vs[1]),(u1,vs[1])])
            for k in range(rivit-1): quad(a[k],a[k+1],b_[k+1],b_[k],[(u0,vs[k+1]),(u0,vs[k+2]),(u1,vs[k+2]),(u1,vs[k+1])])
            quad(a[rivit-1],a[rivit],b_[rivit],b_[rivit-1],[(u0,v1-1.6),(u0,v1-.4),(u1,v1-.4),(u1,v1-1.6)])
    kerros(lambda a: np.interp(a,A,helma),5,.0,0,40,rng.uniform(.002,.019,n),rng.uniform(-1,1,n))
    y2=np.array([ey+.074,ey+.074,ey+.066,ey+.058,ey+.052,ey+.050,ey+.046,ey+.040,ey+.032,ey+.024,ey+.022]); ed=th.copy(); th=th+np.diff(e).mean()*.5
    kerros(lambda a: np.interp(a,A,y2),3,.0055,40,64,rng.uniform(.008,.017,n),rng.uniform(-1,1,n))
    V=np.array(V); T=np.array(T); UV=np.array(UV,float)
    # tekstuuri: pystysuuntaiset suortuvat, urat tummia, kärjet hieman vaaleampia
    y,x=np.mgrid[0:TH,0:TW]; yl=y>=40; v=np.where(yl,(y-40)/24,y/40); ph=(x+.5)/TW*n; vali=np.abs((ph%2)-1)                 # 0 = suortuvan harja, 1 = ura
    s1=rng.uniform(-1,1,(12,TW)); s2=rng.uniform(-1,1,(24,TW)); t=2.15-.95*vali**2+.55*s1[(y+3*(x%5))//7%12,x]+.45*s2[(y+x%3)//3%24,x]+.45*ss(.35,.95,v)+.25*yl-.5*ss(.25,.0,v)*~yl
    ix=np.clip(np.floor(t+.5),0,4).astype(int); ix[(y==39)|(y==63)|(y==38)|(y==62)]=0; img=HAIR[ix]
    return dict(P=V,T=T,UV=UV,img=img)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
