"""Pikselimaalaus: jokaisen tekselin 3D-paikka -> rajattu paletti. Vartalo 256x256, alushousut 128x128."""
import bpy; from shape import *; import uvs,pants; from mathutils.bvhtree import BVHTree; from mathutils import Vector; from PIL import Image
B=build(); D=np.load(TYO+'/uv.npz',allow_pickle=True); P,T,N,uv,lab,LE,RE,ER=[D[k] for k in('P','T','N','uv','lab','LE','RE','ER')]; ER=float(ER); full=D['full']; names=B['names']; S=256
HP=B['P'][:13380]; HT=tri([f for f,g in zip(B['F'],B['G']) if g=='body']); HN=vnormals(HP,HT); bvh=BVHTree.FromPolygons([tuple(p) for p in HP],HT.tolist())
rng=np.random.default_rng(7)
# --- tiheän mallin AO ja kaarevuus ---
import os
if os.path.exists(TYO+'/ao.npz') and np.allclose(np.load(TYO+'/ao.npz')['P'],HP): ao=np.load(TYO+'/ao.npz')['ao']
else:
    dirs=rng.normal(size=(40,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); ao=np.ones(len(HP)); us=np.unique(HT)
    for i in us:
        n=HN[i]; o=Vector(HP[i]+n*.0015); h=0;c=0
        for d in dirs:
            k=d@n
            if k<0: d=-d;k=-k
            c+=k; q=bvh.ray_cast(o,Vector(d),.16)
            if q[0] is not None: h+=k*(1-q[3]/.16)**.7
        ao[i]=1-h/c
    np.savez(TYO+'/ao.npz',ao=ao,P=HP)
E=np.unique(np.sort(np.concatenate([HT[:,[0,1]],HT[:,[1,2]],HT[:,[2,0]]]),1),axis=0)
def lap(x,it):
    x=x.astype(float).copy()
    for _ in range(it):
        a=np.zeros_like(x); c=np.zeros(len(x))
        for u,v in((0,1),(1,0)): np.add.at(a,E[:,u],x[E[:,v]]); np.add.at(c,E[:,u],1)
        x=.5*x+.5*a/np.maximum(c,1).reshape((-1,)+(1,)*(x.ndim-1))
    return x
cur1=((HP-lap(HP,6))*HN).sum(1); cur2=((HP-lap(HP,40))*HN).sum(1); cur=np.clip(cur1/.0012,-1.5,1.5)*.45+np.clip(cur2/.005,-1.5,1.5)*.75*(1-.85*ss(LE[1]+.0155,LE[1]+.0325,HP[:,1])*(HP[:,2]>.0))
# --- tekselit ---
def texels(uv,T,P,W,H,extra=()):
    fid=-np.ones((H,W),int); best=np.full((H,W),-1e9); bc=np.zeros((H,W,3))
    for i,t in enumerate(uv):
        x0,y0=np.floor(t.min(0)).astype(int)-1;x1,y1=np.ceil(t.max(0)).astype(int)+1; x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,H-1)
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b,c=t; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-6: continue
        w0=((b[1]-c[1])*(gx-c[0])+(c[0]-b[0])*(gy-c[1]))/d; w1=((c[1]-a[1])*(gx-c[0])+(a[0]-c[0])*(gy-c[1]))/d; w=np.stack([w0,w1,1-w0-w1],-1)
        l=np.array([np.linalg.norm(b-c),np.linalg.norm(c-a),np.linalg.norm(a-b)])/abs(d); dist=(w/l).min(-1)            # etäisyys reunasta tekseleinä (sisällä +)
        s=fid[y0:y1+1,x0:x1+1]; bb=best[y0:y1+1,x0:x1+1]; m=(dist>-.9)&(np.minimum(dist,0)>bb); s[m]=i; bb[m]=np.minimum(dist,0)[m]; ww=np.clip(w,0,1); ww/=ww.sum(-1,keepdims=True); bc[y0:y1+1,x0:x1+1][m]=ww[m]
    ys,xs=np.where(fid>=0); f=fid[ys,xs]; b=bc[ys,xs]; p=(P[T[f]]*b[...,None]).sum(1); return ys,xs,f,b,p
def fill(img,ok,it=6):
    img=img.astype(float); ok=ok.copy()
    for _ in range(it):
        a=np.zeros_like(img); c=np.zeros(ok.shape)
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
            k=np.roll(ok,(dy,dx),(0,1)); a+=np.roll(img,(dy,dx),(0,1))*k[...,None]; c+=k
        m=~ok&(c>0); 
        # lähin naapuri (ei uusia sekasävyjä)
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
            k=np.roll(ok,(dy,dx),(0,1))&m; img[k]=np.roll(img,(dy,dx),(0,1))[k]; m&=~k; ok|=k
    return img,ok
rgb=lambda *a: np.array(a,float)
SK=rgb((96,56,42),(132,83,61),(162,108,80),(187,132,98),(205,151,114),(218,168,130),(229,186,149))
HAIR=rgb((44,31,24),(60,43,32),(78,57,41),(99,74,52),(122,93,66))
ys,xs,f,b,p=texels(uv,T,P,S,S); L=lab[f]; n=len(ys); print('tekseleitä',n)
hi=np.zeros((n,5)); 
for i,q in enumerate(p):
    if L[i]=='silmä': continue
    r,_,k,_=bvh.find_nearest(Vector(q)); a=HT[k]; A=HP[a]; w=np.linalg.lstsq(np.vstack([A.T,[1,1,1]]),np.append(np.array(r),1),rcond=None)[0]; w=np.clip(w,0,1); w/=w.sum()
    hi[i,0]=ao[a]@w; hi[i,1]=cur[a]@w; hi[i,2:]=HN[a].T@w
AO,CU,NX,NY,NZ=hi.T; X,Y,Z=p.T; AX=np.abs(X); SG=np.where(X>0,1,-1)
noise=rng.uniform(-1,1,(S,S))[ys,xs]; blk=rng.uniform(-1,1,(S//2+1,S//2+1))[ys//2,xs//2]; big=np.asarray(Image.fromarray(rng.uniform(0,255,(S//12+1,S//12+1)).astype('u1')).resize((S,S),Image.BICUBIC)).astype(float)[ys,xs]/127.5-1
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])[ys%4,xs%4]/16-.47
head=np.isin(L,['pää','kaula','korva_l','korva_r','korvatausta_l','korvatausta_r'])
fr_=(L=='rinta'); t=4.25-.03*fr_+np.where(head,1.3,np.where(fr_,.75,.85))*(np.clip(AO,.35,1)-.82)+CU*np.where(head,.58,np.where(fr_,.27,.40))+.22*NY+np.where(fr_,.05,.12)*big+.07*blk+.04*noise
g=lambda *a: np.exp(-sum((q/w)**2 for q,w in a))
ey=(LE[1]+RE[1])/2; ex=(LE[0]-RE[0])/2; fr=NZ>.05
# punakkuus: posket, nenä, korvat, kyynärpäät, rystyset, polvet, varpaat, kantapäät
red=np.zeros(n)
red+=head*fr*(.55*g((AX-.047,.018),(Y-(ey-.036),.016))+.75*g((AX,.013),(Y-(ey-.042),.016))*(Z>LE[2]+.02)); red+=np.char.startswith(L,'korva')*.6
Nn=B['N']
for s,e in(('l',1),('r',-1)):
    side=SG==e; el=Nn['lowerarm_'+s]; red+=side*.5*g((X-el[0],.04),(Z+.075,.045)); kn=Nn['lowerleg_'+s]; red+=side*.5*g((Y-kn[1]-.005,.05),(Z-.06,.05))
    for fi in('index','middle','ring','pinky'):
        for k in('01','02'): q=Nn[f'{fi}_{k}_{s}']; red+=side*(np.char.startswith(L,'kämmenselkä'))*.6*g((X-q[0],.011),(Z-q[2],.011))
    red+=side*np.char.startswith(L,'jalkaterä')*.55*ss(.12,.17,Z); red+=side*(np.char.startswith(L,'jalkaterä'))*.4*g((Y-.01,.03),(Z+.075,.03))
red+=np.char.startswith(L,'kämmen_')*.25+np.char.startswith(L,'jalkapohja')*.3
t-=.25*np.clip(red,0,1)
# vatsan ja rinnan piirto: karkeat, matalat sävyportaat
tor=np.isin(L,['rinta','selkä'])
idx=np.clip(np.floor(t+.14*bay+.5),1,6).astype(int)
# yksinäiset pikselit pois -> selkeät rykelmät
G=-np.ones((S,S),int); G[ys,xs]=idx
def clean(G):
    q=np.stack([np.roll(G,d,(0,1)) for d in((1,0),(-1,0),(0,1),(0,-1))]); same=(q==G).sum(0); srt=np.sort(np.where(q<0,G,q),0); return np.where((same==0)&(G>=0),srt[1],G)
G=clean(G)
def blobs(G,H,mn):
    """Pienet irtolaikut (alle mn pikseliä) sulautetaan ympäristöönsä, ettei iho näytä tahraiselta."""
    seen=np.zeros(G.shape,bool)
    for y0_,x0_ in zip(*np.where(G>=0)):
        if seen[y0_,x0_]: continue
        v=G[y0_,x0_]; st=[(y0_,x0_)]; seen[y0_,x0_]=True; cc=[]; nbv=[]
        while st:
            y,x=st.pop(); cc.append((y,x))
            for dy_,dx_ in((1,0),(-1,0),(0,1),(0,-1)):
                a_,b_=y+dy_,x+dx_
                if 0<=a_<S and 0<=b_<S and G[a_,b_]>=0:
                    if G[a_,b_]==v:
                        if not seen[a_,b_]: seen[a_,b_]=True; st.append((a_,b_))
                    else: nbv.append(G[a_,b_])
        if len(cc)<(mn if not H[y0_,x0_] else 7) and nbv:
            r=np.bincount(nbv).argmax()
            for y,x in cc: G[y,x]=r
    return G
Hm=np.zeros((S,S),bool); Hm[ys,xs]=(head&(L!='kaula'))|np.char.startswith(L,'kämmen')|np.char.startswith(L,'jalkaterä'); G=blobs(blobs(G,Hm,45),Hm,45); idx=G[ys,xs]
col=SK[idx].copy(); k=np.floor(np.clip(red,0,1)*3.99+.35*bay)/3*.55; k=np.clip(k,0,.6)[:,None]; col=col*(1-k)+(col*rgb(1.0,.80,.76))*k
def put(m,c,a=1.): col[m]=col[m]*(1-a)+np.array(c,float)*a
# nännit ja napa
VTi={}
for a_,b_ in zip(B['F'],B['FT']):
    for i,j in zip(a_,b_): VTi.setdefault(j,i)
near=lambda u: HP[VTi[int(np.argmin(np.linalg.norm(B['VT']-np.array(u),axis=1)+1e3*np.array([i not in VTi or VTi[i]>=13380 for i in range(len(B['VT']))])))]]
nv=near((.380,1-.437)); 
for u in((.326,1-.303),(.436,1-.303)):
    q=near(u); d=np.hypot(X-q[0],Y-q[1]); put((L=='rinta')&(d<.0125),(172,98,80)); put((L=='rinta')&(d<.0055),(140,74,62))
print('nänni',near((.326,1-.303)),'napa',nv); put((L=='rinta')&(np.hypot(X-nv[0],(Y-nv[1])*.8)<.0075),(120,68,52))
# kynnet
for s,e in(('l',1),('r',-1)):
    for fi in('index','middle','ring','pinky','thumb'):
        q=Nn[f'{fi}_end_{s}']; put((SG==e)&np.char.startswith(L,'kämmenselkä')&(NY>.3)&(np.abs(Z-q[2])<.009)&(np.abs(X-q[0]+e*.006)<.008),(238,190,164))
put(np.char.startswith(L,'jalkaterä')&(NY>.35)&(Z>.178)&(Y<.03),(236,190,162),.8)
# --- pää ---
th=np.degrees(np.arctan2(AX,Z-.0))                       # 0 = edessä, 180 = takana
ear=np.array([p_ for p_,l_ in zip(p,L) if l_=='korva_l']); print('korva',ear.min(0),ear.max(0),'silmä y',ey,'päälaki',P[:,1].max())
ez0,ez1,ey0,ey1=ear[:,2].min(),ear[:,2].max(),ear[:,1].min(),ear[:,1].max()
hl=np.interp(Z,[-.12,ez0-.012,ez0-.002,ez0+.004,ez1-.004,ez1+.002,ez1+.006,ez1+.019,ez1+.024,ez1+.040,.085,.105,.2],[ey0-.018,ey0-.006,ey1-.012,ey1+.004,ey1+.005,ey1-.004,ey0+.036,ey0+.040,ey1+.002,ey1+.028,ey+.078,ey+.086,ey+.079])
hn=rng.random((S,S))[ys,xs]; sc=np.isin(L,['pää','kaula'])|np.char.startswith(L,'korvataus'); dy=Y-hl
hm=sc&(dy>(hn-.5)*.007); ht=2.05+1.0*NY+1.6*(np.clip(AO,.3,1)-.85)+.5*blk+.75*noise+.25*bay-.4*ss(.02,.0,dy)
hc=HAIR[np.clip(np.floor(ht+.5),0,4).astype(int)]; fade=np.where(ss(.026,.0,dy)*ss(35,55,th)*.75>hn,.38,0)[:,None]           # sivuilla häivytys ihoon
col[hm]=(hc*(1-fade)+col*fade)[hm]
put(sc&~hm&(dy>-.006)&(hn>.72)&(th<125),SK[2],.7)
# parran varjo (sileäksi ajettu)
jaw=np.isin(L,['pää','kaula'])*ss(ey-.052,ey-.066,Y)*ss(ey-.135,ey-.118,Y)*ss(82,66,th)*(1-g((AX,.030),(Y-(ey-.083),.010))); mo=ey-.0865
k=(np.floor(jaw*2.2+.5*bay+.25)/2*.09).clip(0,.10)[:,None]; col[:]=col*(1-k)+rgb(112,92,86)*k
# huulet: rako haetaan suun sisäreunasta
W_=B['W']; C=B['C']; eM=(W_[C['joint-l-eye']].mean(0)+W_[C['joint-r-eye']].mean(0))/2; mo=(LE[1]+RE[1])/2+(float(np.load(TYO+'/half.npz')['suu'])-eM[1])*1.09; print('suu y',mo)
f_=(L=='pää')&(NZ>.0)&(Z>LE[2]); wm=.0235; q=AX/wm; ml=mo+.0014*q**2
hl_=np.clip(1-q**2,0,1)**.6
put(f_&(q<.97)&(Y<ml)&(Y>ml-.0112*hl_),(190,122,101)); put(f_&(q<.45)&(Y<ml-.002)&(Y>ml-.0070),(203,139,115)); put(f_&(q<1)&(Y>ml)&(Y<ml+.0082*hl_),(166,104,85)); put(f_&(q<1.02)&(np.abs(Y-ml)<.0022),(140,86,70))
# sieraimet ja nenän reunat
nb=ey-.0545; put(f_&(np.abs(AX-.0085)<.0036)&(np.abs(Y-nb)<.0028),(104,56,46))
# kulmakarvat
tb=np.clip((AX-.011)/.046,0,1); arc=ey+.0128+.0098*np.minimum(tb/.75,1)-.0030*np.clip((tb-.75)/.25,0,1); tk=.0118-.0040*tb; br=f_&(AX>.0105)&(AX<.058)&(np.abs(Y-arc)<tk/2)
put(br,HAIR[2]); put(br&(hn>.6),HAIR[3])
# luomet: aukon reuna verkosta
em={}
for tt,l_ in zip(T,lab):
    if l_ in('pää','kaula'):
        for k in range(3): e=tuple(sorted((tt[k],tt[(k+1)%3]))); em[e]=em.get(e,0)+1
for ce in(LE,RE):
    bd=[e for e,c in em.items() if c==1 and max(np.linalg.norm(P[e[0]]-ce),np.linalg.norm(P[e[1]]-ce))<ER*2.2]; dU=np.full(n,9.); dL=np.full(n,9.)
    for a_,b_ in bd:
        A,Bb=P[a_],P[b_]; d=Bb-A; u=np.clip(((p-A)@d)/(d@d),0,1); q=np.linalg.norm(p-A-u[:,None]*d,axis=1); up=(A[1]+Bb[1])/2>ce[1]+.0005
        if up: dU=np.minimum(dU,q)
        else: dL=np.minimum(dL,q)
    lp=(L=='pää'); put(lp&(dL<.0030),(176,104,84)); put(lp&(dU<.0085)&(dU>=.0036),SK[3]); put(lp&(dU<.0036),(72,42,33))
    print('luomen reuna',len(bd))
# silmät
m=L=='silmä'; bc_=uv[lab=='silmä'].reshape(-1,2); cu=(bc_.min(0)+bc_.max(0))/2; R=(bc_.max(0)-bc_.min(0)).max()/2; dx,dyy=(xs+.5-cu[0]),(ys+.5-cu[1]); rr=np.hypot(dx,dyy); print('silmän säde px',R)
put(m,(224,214,198)); put(m&(rr>R*.72),(186,160,144)); ir=R*.43
put(m&(rr<ir),(96,132,152)); put(m&(rr<ir)&(dyy<-ir*.25),(66,96,116)); put(m&(rr<ir)&(rr>ir*.78),(48,66,82)); put(m&(rr<ir*.42),(20,20,24)); hx=np.argmin(np.where(m,np.hypot(dx+ir*.35,dyy+ir*.45),99)); col[hx]=(238,240,240)
img=np.zeros((S,S,3)); ok=np.zeros((S,S),bool); img[ys,xs]=col; ok[ys,xs]=True; img,ok=fill(img,ok,8); img[~ok]=SK[3]
Image.fromarray(img.clip(0,255).astype('u1')).save(TYO+'/iho.png')
# ================= alushousut =================
pt=pants.make(B); H2=128; sc_=115.; PT,PP=pt['T'],pt['P']; pv=pt['UT'].copy(); isl=pt['isl']; off={}; y0=1.
puv=np.zeros_like(pv); print({l:(np.ptp(pv[isl==l].reshape(-1,2),axis=0)*sc_).round(1) for l in np.unique(isl)})
sc_=min(sc_,126/np.ptp(pv[isl=='lantio'][...,0]))
for l in('lantio','lahje_l','lahje_r','köysi'):
    m=isl==l; q=pv[m]*sc_; q[...,1]*=-1; q=q-q.reshape(-1,2).min(0)+[1,y0]; puv[m]=q; off[l]=y0; y0=np.ceil(q[...,1].max())+3
print('rivit',off,y0)
ys,xs,f,b,p=texels(puv,PT,PP,H2,H2); L=isl[f]; n=len(ys); X,Y,Z=p.T; AX=np.abs(X); PN=vnormals(PP,PT); nn=(PN[PT[f]]*b[...,None]).sum(1)
CL=rgb((66,50,37),(92,72,52),(118,95,69),(143,118,87),(166,141,106),(187,164,127)); RED=rgb((92,32,26),(126,44,34),(154,60,44)); LEA=rgb((52,32,22),(76,48,31),(102,67,43),(128,88,58)); ROPE=rgb((70,50,32),(104,78,48),(140,109,70),(172,140,94))
noise=rng.uniform(-1,1,n); big=np.asarray(Image.fromarray(rng.uniform(0,255,(12,12)).astype('u1')).resize((H2,H2),Image.BICUBIC)).astype(float)[ys,xs]/127.5-1
hem=np.full(n,9.); 
for l in('lahje_l','lahje_r'):
    m=L==l; bot=np.array([puv[isl==l].reshape(-1,2)[:,1].max()])[0]; hem[m]=(bot-1.8-ys[m])
an=np.arctan2(X,Z+.012); fold=np.sin(an*9+Y*22)*.35+np.sin(an*17-Y*31)*.2
t=3.35+.5*fold+.45*big+.24*(((xs+ys)%2)*2-1)*.55+.28*noise+.5*nn[:,1]-1.5*ss(.93,.85,Y)*g((AX,.05))-1.1*ss(.955,.975,Y)-.5*ss(5,0,hem)
r2=rng.random((H2,H2)); slub=(r2[ys,xs//4]<.10); t=np.where(slub,t+.7,t); t=np.where((r2[ys//4,xs+0]>.95),t-.7,t)
idx=np.clip(np.floor(t+.5),0,5).astype(int); col=CL[idx].copy()
# taitettu vyötärökaitale nahkaa
wb=(L=='lantio')&(Y>.972); col[wb]=LEA[np.clip(np.floor(1.9+.7*noise[wb]+.5*nn[wb,1]),0,3).astype(int)]
st=(L=='lantio')&(Y<=.972)&(Y>.963)&(xs%3==0); put(st,ROPE[3])
# lahkeen suu: punamullalla kirjottu siksak-nauha + rispaantunut reuna
le=np.char.startswith(L,'lahje'); x=xs; h=np.floor(hem).astype(int); a=[(h==2),(h==3),(h==4),(h==5),(h==6)]
put(le&((h==2)|(h==8)),RED[0]); z=x%6; zz=np.array([3,4,5,6,5,4])[z]; put(le&(h==zz),RED[2]); put(le&(h==zz-1)&(h>2),RED[1]); put(le&(h==6)&(z==0),RED[1])
put(le&(h<=0)&(x%2==0),CL[5]); put(le&(h<=0)&(x%2==1),CL[1])
# sivusauman nahkanyöritys (vasen ja oikea kylki)
sd=np.abs(np.abs(an)-np.pi/2)*np.hypot(X,Z)*sc_; row=(ys+ (L=='lantio')*1)
cl=np.isin(L,['lantio','lahje_l','lahje_r'])&(Y<.962)&(hem>8.5); out=np.where(L=='lantio',True,X*np.where(L=='lahje_l',1,-1)>.106)
sd=np.abs(Z+.012)*sc_; put(cl&out&(sd<.6),CL[0]); v_=(ys%6); put(cl&out&(np.abs(sd-np.abs(v_-2.5)*.9)<.55),LEA[0]); put(cl&out&(sd>2.4)&(sd<3.4)&((v_==0)|(v_==5)),LEA[2])
# paikka takapuolella: nahkatilkku tikkeineen
pa=(L=='lantio')&(Z<-.05)&(X>.03)&(X<.112)&(Y<.945)&(Y>.888); pe=pa&((X<.0385)|(X>.1035)|(Y>.9365)|(Y<.8965)); put(pa,LEA[2]); m=pa&(noise>.45); put(m,LEA[3]); m=pa&(noise<-.55); put(m,LEA[1]); put(pe&((xs+ys)%2==0),ROPE[3])
# hannunvaakuna vasempaan lahkeeseen eteen-sivulle
HV=['.##...##.','#..#.#..#','#..#.#..#','.#######.','...#.#...','.#######.','#..#.#..#','#..#.#..#','.##...##.']
m=(L=='lahje_l'); q=np.where(m&(np.abs(X-.150)<.05)&(Z>.02))[0]; cx=int(np.median(xs[q])); bot=puv[isl=='lahje_l'].reshape(-1,2)[:,1].max(); cy=int(bot-1.8-9-9)
for i in range(9):
    for j in range(9):
        if HV[i][j]=='#': w=m&(xs==cx-4+j)&(ys==cy+i); put(w,RED[2] if (i+j)%4 else RED[1])
# köysi
m=L=='köysi'; kk=(xs+ys)%4; c_=ROPE[np.array([0,2,3,2])[kk]]; col[m]=c_[m]
img=np.zeros((H2,H2,3)); ok=np.zeros((H2,H2),bool); img[ys,xs]=col; ok[ys,xs]=True; img,ok=fill(img,ok,6); img[~ok]=CL[2]
Image.fromarray(img.clip(0,255).astype('u1')).save(TYO+'/alushousut.png')
# ================= GLB =================
def facet(P,T,N,uv,W,J,size,k=.34):
    """Särmikäs varjostus: jokaisella kolmiolla omat pisteet, normaali = sileän ja tahkon normaalin sekoitus."""
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12); kk=np.broadcast_to(np.asarray(k,float),(len(T),))[:,None,None]
    nn=N[T]*(1-kk)+fn[:,None]*kk; nn/=np.linalg.norm(nn,axis=2,keepdims=True); return dict(P=P[T].reshape(-1,3),N=nn.reshape(-1,3),UV=(uv/size).reshape(-1,2),T=np.arange(len(T)*3).reshape(-1,3),W=W[T].reshape(-1,4),J=J[T].reshape(-1,4))
import weights; full=weights.finish(P,full,names,Nn,LE,RE,ER,lab,T)
j1,w1=top4(full); PW=np.zeros((len(PP),88))
for i,k in enumerate(B['keys']): PW[:,names.index(MAP[k])]+=pt['W'][:,i]
PW=weights.twist(PP,PW,names,Nn); j2,w2=top4(PW)
kf=np.where(lab=='silmä',0.,.34)
write(LUURANKO,MALLI,[dict(name='vartalo',png=TYO+'/iho.png',**facet(P,T,N,uv,w1,j1,S,kf)),dict(name='alushousut',png=TYO+'/alushousut.png',**facet(PP,PT,PN,puv,w2,j2,H2))])
print('KOLMIOT',len(T),len(PT))
