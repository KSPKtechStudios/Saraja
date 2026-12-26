"""Alkukantaiset alushousut: renkaista rakennettu low poly -kuori vartalon ympärille + köysivyö solmuineen."""
import bpy; from shape import *; from mathutils.bvhtree import BVHTree; from mathutils import Vector
def make(B):
    P,F,G,M=B['P'],B['F'],B['G'],B['M']; HT=tri([f for f,g in zip(F,G) if g=='body']); arm=[i for i,k in enumerate(B['keys']) if 'arm' in k or 'hand' in k]
    lo=(P[HT][:,:,1].max(1)<1.2)&(P[HT][:,:,1].min(1)>.45); HT=HT[lo]
    bvh=BVHTree.FromPolygons([tuple(p) for p in P[:13380]],HT.tolist())
    # reisien puolet erikseen (sisäsyrjät koskettavat toisiaan)
    side={s:BVHTree.FromPolygons([tuple(p) for p in P[:13380]],HT[(P[HT][:,:,0].mean(1)*s>0)].tolist()) for s in(1,-1)}
    V=[];UV=[];T=[];UT=[]; rng=np.random.default_rng(4)
    def v(p): V.append(np.array(p,float)); return len(V)-1
    def cast(t,c,d,off):
        o=np.array(c)+np.array(d)*.5; q,n,f,_=t.ray_cast(Vector(o),Vector([-x for x in d]))
        if q is None: return None
        return np.array(q)+np.array(d)*off
    NS=8  # puolikkaan segmentit: etukeskeltä sivun kautta taakse
    ang=np.linspace(0,np.pi,NS+1)
    cz=lambda y:-.012
    def hipring(y,off,yoff=lambda a:0.):
        r=[]
        for k in range(2*NS):
            a=k*np.pi/NS; d=(np.sin(a),0,np.cos(a)); q=cast(bvh,(0,y+yoff(a),cz(y)),d,off); r.append(q)
        r=np.array(r)
        rr=np.hypot(r[:,0],r[:,2]-cz(y)); sm=rr.copy()
        for _ in range(2): sm=np.maximum(rr,.5*sm+.25*(np.roll(sm,1)+np.roll(sm,-1)))    # pakaravako umpeen
        k_=sm/rr; r[:,0]*=k_; r[:,2]=cz(y)+(r[:,2]-cz(y))*k_; return r
    dip=lambda a:-.012*np.cos(a)*(np.cos(a)>0)       # etureuna hieman alempana
    top=1.012
    R=[(top-.004,.001,dip),(top+.004,.010,dip),(top-.030,.014,dip),(top-.036,.009,dip),(.945,.010,lambda a:0),(.895,.012,lambda a:-.004*np.sin(a)**2)]
    rings=[[v(p) for p in hipring(y,o,f)] for y,o,f in R]
    seam=[]
    def quad(a,b,c,d,uv): T.append([a,b,c]);T.append([a,c,d]); UT.append([uv[0],uv[1],uv[2]]);UT.append([uv[0],uv[2],uv[3]])
    n2=2*NS
    # UV: metreinä; muunnetaan tekseleiksi maalausvaiheessa. Saarekkeet: 'lantio', 'lahje_l', 'lahje_r', 'köysi'
    isl=[]
    circ=1.0
    def arc(r): p=np.array([V[i] for i in r]+[V[r[0]]]); return np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))])
    A=arc(rings[4]); 
    vy=[0.]
    for a,b in zip(rings,rings[1:]): vy.append(vy[-1]+np.mean([np.linalg.norm(V[i]-V[j]) for i,j in zip(a,b)]))
    for k in range(len(rings)-1):
        a,b=rings[k],rings[k+1]
        for i in range(n2):
            j=(i+1)%n2; quad(a[i],b[i],b[j],a[j],[(A[i],-vy[k]),(A[i],-vy[k+1]),(A[i+1],-vy[k+1]),(A[i+1],-vy[k])]); isl+=['lantio']*2
    last=rings[-1]; fc,bc=last[0],last[NS]
    # haarakiila: 3 pistettä etukeskeltä taakse
    zf,zb=V[fc][2],V[bc][2]; cr=[]
    for t,y in((.22,.862),(.5,.846),(.78,.858)): cr.append(v((0,y,zf+(zb-zf)*t)))
    legy=[(.838,.012,0),(.775,.014,0),(.708,.018,.004)]; legr={1:[],-1:[]}
    for s,name in((1,'lahje_l'),(-1,'lahje_r')):
        up=[last[(k if s>0 else (n2-k)%n2)] for k in range(NS+1)]+cr[::-1]        # etukeskeltä sivun kautta taakse, haaran kautta eteen
        cx=.106*s; prev=up; vv=0
        prs=[up]
        for y,off,jag in legy:
            r=[]
            for q in up:
                p=V[q]; d=np.array([p[0]-cx,0,p[2]+.005]); d/=np.linalg.norm(d); yy=y+(rng.uniform(-1,1)*jag+.010*np.clip(1-abs(p[0])/.05,0,1) if jag else 0)
                h=cast(side[s],(cx,yy,-.005),d,off)
                if h is None: h=np.array([p[0],yy,p[2]])
                h[0]=max(h[0]*s,.004)*s; r.append(v(h))
            prs.append(r); legr[s].append(r)
        r=[]                                                                                 # helman taite sisään
        for q in prs[-1]: p=V[q].copy(); d=np.array([p[0]-cx,0,p[2]+.005]); L=np.linalg.norm(d); p-=d/L*.014; p[1]+=.006; r.append(v(p))
        prs.append(r); legr[s].append(r)
        AL=arc(prs[2]); m=len(up); ys=[0.]
        for a,b in zip(prs,prs[1:]): ys.append(ys[-1]+np.mean([np.linalg.norm(V[i]-V[j]) for i,j in zip(a,b)]))
        # ylärengas (haarojen kaari) saa v-arvon oman korkeutensa mukaan
        for k in range(len(prs)-1):
            a,b=prs[k],prs[k+1]
            f=lambda ring,i,kk: -ys[kk] if kk else -(ys[1]-(V[ring[i]][1]-.838))
            for i in range(m):
                j=(i+1)%m; uv=[(AL[i],f(a,i,k)),(AL[i],f(b,i,k+1)),(AL[i+1],f(b,j,k+1)),(AL[i+1],f(a,j,k))]
                q=[a[i],b[i],b[j],a[j]]
                if s<0: q=q[::-1]; uv=uv[::-1]
                quad(*q,uv); isl+=[name]*2
    nb=len(V)
    # köysivyö: nelikulmainen poikkileikkaus vyötärön ympäri
    band=np.array([(V[a]+V[b])/2 for a,b in zip(rings[1],rings[2])]); cen=np.array([0,0,-.012]); prev=None; ro=[]
    for p in band:
        d=p-cen; d[1]=0; d/=np.linalg.norm(d); u=np.array([0,1.,0]); c=p+d*.006; ro.append([v(c+d*.0095),v(c+u*.0095),v(c-d*.004),v(c-u*.0095)])
    AR=arc(rings[2])
    for i in range(n2):
        a,b=ro[i],ro[(i+1)%n2]
        for k in range(4):
            j=(k+1)%4; quad(a[k],b[k],b[j],a[j],[(AR[i],k*.0135),(AR[i+1],k*.0135),(AR[i+1],(k+1)*.0135),(AR[i],(k+1)*.0135)]); isl+=['köysi']*2
    # solmu ja roikkuvat päät edessä
    f0=band[0]+np.array([.0,0,.012])
    def box(c,h,ax=0,seg=1,tilt=0,name='köysi',taper=1.):
        pts=[]
        for k in range(seg+1):
            t=k/seg; y=c[1]+h[1]-2*h[1]*t; w=1+(taper-1)*t; ox=np.sin(tilt)*(-(y-c[1]-h[1])); oz=.006*np.sin(t*3.1)
            pts.append([v((c[0]+ox+sx*h[0]*w,y,c[2]+oz+sz*h[2]*w)) for sx,sz in((-1,1),(1,1),(1,-1),(-1,-1))])
        for k in range(seg):
            a,b=pts[k],pts[k+1]
            for i in range(4): j=(i+1)%4; y0,y1=2*h[1]*k/seg,2*h[1]*(k+1)/seg; quad(a[i],b[i],b[j],a[j],[(y0,i*.0135),(y1,i*.0135),(y1,(i+1)*.0135),(y0,(i+1)*.0135)]); isl.extend([name]*2)
        quad(*pts[0][::1],[(0,0),(.012,0),(.012,.012),(0,.012)]); quad(*pts[-1][::-1],[(0,0),(.012,0),(.012,.012),(0,.012)]); isl.extend([name]*4)
    box(f0+np.array([0,.0,.004]),(.017,.0145,.011))
    box(f0+np.array([-.007,-.062,.004]),(.0068,.052,.0058),seg=3,tilt=-.16,taper=1.25); box(f0+np.array([.009,-.05,.007]),(.0068,.04,.0058),seg=2,tilt=.22,taper=1.3)
    V=np.array(V); T=np.array(T); UT=np.array(UT); isl=np.array(isl)
    # painot: lähin vartalon pinta; köysi ja solmu lantiolle/selkään kuten vyötärö
    W=np.zeros((len(V),M.shape[1]))
    def bc_(q,a):
        A_=np.array([P[a[0]],P[a[1]],P[a[2]]]).T; w=np.linalg.lstsq(np.vstack([A_,[1,1,1]]),np.append(q,1),rcond=None)[0]; w=np.clip(w,0,1); return w/w.sum()
    for i,p in enumerate(V):
        src=p if i<nb else None
        if src is None: src=np.array([p[0]*.8 if abs(p[0])>.03 else 0,top-.02,p[2]])
        t=side[1] if src[0]>.001 else side[-1] if src[0]<-.001 else bvh
        q,_,f,_=t.find_nearest(Vector(src)); a=(HT[(P[HT][:,:,0].mean(1)*(1 if src[0]>0 else -1)>0)] if abs(src[0])>.001 else HT)[f]; W[i]=(M[a]*bc_(np.array(q),a)[:,None]).sum(0)
    # keskilinja symmetriseksi: vasen ja oikea reisi yhtä paljon
    kl,kr=B['keys'].index('thigh_l'),B['keys'].index('thigh_r')
    m=np.abs(V[:,0])<.002; s_=(W[m][:,kl]+W[m][:,kr])/2; W[np.where(m)[0],kl]=s_; W[np.where(m)[0],kr]=s_
    # lahje seuraa vain omaa reittään, ja helma liikkuu yhtenä renkaana (muuten sisäreuna taittuu ja reisi tulee läpi)
    for s,oma,muu in((1,kl,kr),(-1,kr,kl)):
        for r,t in zip(legr[s],(.45,.85,1.,1.)):
            W[r,oma]+=W[r,muu]*t; W[r,muu]*=1-t; k=.75*t; W[r]=W[r]*(1-k)+W[r].mean(0)*k
    return dict(P=V,T=T,UT=UT,isl=isl,W=W,nb=nb,top=top)
