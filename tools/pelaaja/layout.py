"""UV-asettelu: housujen ja silmien taakse jäävät pinnat pois, saarekkeet 256 x 256 -kuvaan, low poly -silmät."""
import bpy; from shape import *; import uvs,pants; from collections import Counter
B=build(); names=B['names']; d=np.load(TYO+'/low.npz'); P,T,N,full,W=d['P'].copy(),d['T'],d['N'],d['full'],d['W']; C=B['C']
eye=B['W'][C['joint-l-eye']].mean(0); pt=pants.make(B)
for s_ in(1,-1):                                            # reiden iho irti lahkeesta, ettei se puske kankaan läpi
    m_=(P[:,0]*s_>-1e-6)&(P[:,1]>.60)&(P[:,1]<.90)&(np.abs(P[:,0])<.25); k_=.13*ss(.62,.705,P[m_,1])+.27*ss(.712,.745,P[m_,1]); P[m_,0]+=(.106*s_-P[m_,0])*k_; P[m_,2]+=(-.005-P[m_,2])*k_
    x_=.020*ss(.60,.70,P[m_,1])+.012*ss(.712,.745,P[m_,1]); P[m_,0]=s_*np.maximum(P[m_,0]*s_,x_)
# alaselän keskivako tasaiseksi vyön yläpuolelta
m_=(P[:,2]<0)&(P[:,1]>.95)&(P[:,1]<1.09)&(np.abs(P[:,0])<.032); r_=(P[:,2]<0)&(P[:,1]>.93)&(P[:,1]<1.12)&(np.abs(P[:,0])>.028)&(np.abs(P[:,0])<.065); o_=np.argsort(P[r_,1])
P[m_,2]=np.minimum(P[m_,2],np.interp(P[m_,1],P[r_,1][o_],P[r_,2][o_]))
c=P[T].mean(1); legs=full[:,[names.index(x) for x in names if 'upperleg' in x or x in('hip','spine_01')]].sum(1)
hide=(P[T][:,:,1].max(1)<pt['top']-.004)&(P[T][:,:,1].min(1)>.715)&(legs[T].min(1)>.5)
# silmäkuopan ja suun sisäpinnat, joita ei koskaan näy? (jätetään)
T=T[~hide]
LE,RE=[P_.mean(0) for P_ in (B['P'][[i for i in B['eye'] if B['P'][i,0]>0]],B['P'][[i for i in B['eye'] if B['P'][i,0]<0]])]
ER=np.linalg.norm(B['P'][[i for i in B['eye'] if B['P'][i,0]>0]]-LE,axis=1).max(); print('silmä',LE,RE,ER,B['N']['eye_l'],B['N']['eye_r'])
rel=np.stack([np.abs(W[:,0])-eye[0],W[:,1]-eye[1],W[:,2]-eye[2]],1); hw=full[:,names.index('head')]
earv=(hw>.5)&(np.abs(W[:,0])>.0725)&(np.abs(rel[:,1]+.012)<.047)&(rel[:,2]<-.06)&(rel[:,2]>-.135)
ear=earv[T].all(1)
sock=np.zeros(len(T),bool)
from mathutils.bvhtree import BVHTree; from mathutils import Vector
_b=BVHTree.FromPolygons([tuple(p) for p in P],T.tolist()); _r=np.random.default_rng(1).normal(size=(260,3)); _r[:,2]=np.abs(_r[:,2]); _r/=np.linalg.norm(_r,axis=1,keepdims=True); _r=_r[_r[:,2]>.18]
for ce in(LE,RE):                                          # vain pinnat, joita ei näe mistään etusuunnasta silmämunan takaa
    for i in np.where(np.linalg.norm(P[T]-ce,axis=2).min(1)<ER*2)[0]:
        vis=False; A=P[T[i]]; fnn=np.cross(A[1]-A[0],A[2]-A[0]); fnn/=max(np.linalg.norm(fnn),1e-12)
        for bb in((1/3,1/3,1/3),(.8,.1,.1),(.1,.8,.1),(.1,.1,.8)):
            o=np.array(bb)@A+fnn*3e-4
            for d_ in _r[_r@fnn>.02]:
                oc=o-ce; bq=oc@d_; cq=oc@oc-(ER*.985)**2; h=bq*bq-cq
                if h>0 and -bq+np.sqrt(h)>0: continue
                if _b.ray_cast(Vector(o),Vector(d_),.5)[0] is None: vis=True;break
            if vis: break
        sock[i]|=~np.bool_(vis)
print('silmäkuoppa',sock.sum()); T=T[~sock]; ear=ear[~sock]
used=np.unique(T); re=-np.ones(len(P),int); re[used]=np.arange(len(used)); T=re[T]; P,N,full,W=P[used],N[used],full[used],W[used]
lab,seams,fn=uvs.islands(P,T,N,full,names,ear); print(Counter(lab)); uv=uvs.unwrap(P,T,seams); comp=uvs.comps(T,seams)
HEADD=float(sys.argv[1]) if len(sys.argv)>1 else 1.9
dens=lambda l: HEADD if l=='pää' else 1.25 if l=='kaula' else 1.9 if l=='korva_l' or l=='korva_r' else .9 if l.startswith('korvatausta') else 1.35 if l.startswith(('kämmenselkä','jalkaterä')) else 1.0 if l.startswith('kämmen') else .7 if l.startswith('jalkapohja') else 1.0
a,info=uvs.align(uv,P,T,comp,lab,dens); print(info)
# silmämunat: kahdeksankulmainen kupu, yhteinen UV-saareke
def ball(ce,sg):
    V=[ce+np.array([0,0,ER])]; U=[(0,0)]; t=[]
    for k,(a,r2) in enumerate(((.42,.36),(.85,.72),(1.45,1.0))):
        for i in range(8): p=i*np.pi/4+np.pi/8; V.append(ce+ER*np.array([np.sin(a)*np.cos(p),np.sin(a)*np.sin(p),np.cos(a)])); U.append((r2*np.cos(p),-r2*np.sin(p)))
    for i in range(8):
        j=(i+1)%8; t.append([0,1+i,1+j])
        for k in(0,1): q=1+8*k; t+=[[q+i,q+8+i,q+8+j],[q+i,q+8+j,q+j]]
    return np.array(V),np.array(U),np.array(t)
EV=[ball(LE,1),ball(RE,-1)]
et=np.concatenate([a,(EV[0][1][EV[0][2]]*.0145*3.6)[None][0]]); ec=np.concatenate([comp,np.full(len(EV[0][2]),comp.max()+1)])
a_b,comp_b=a,comp; a,comp=et,ec
S=256; lo,hi=40,400; res=None
for _ in range(9):
    mid=(lo+hi)/2; r=uvs.pack(a,comp,S,mid)
    if r: lo,res=mid,r
    else: hi=mid
print('px/m',lo,'mm/px vartalo',1000/lo,'pää',1000/lo/HEADD,'täyttö',res[1])
uvf=res[0]; nT=len(T); eu=uvf[nT:]
for (V_,U_,t_),b in zip(EV,('eye_l','eye_r')):
    f=np.zeros((len(V_),88)); f[:,names.index(b)]=1; ce=V_[0]-np.array([0,0,ER]); n_=(V_-ce)/ER
    T=np.concatenate([T,t_+len(P)]); P=np.concatenate([P,V_]); N=np.concatenate([N,n_]); full=np.concatenate([full,f]); W=np.concatenate([W,np.zeros_like(V_)]); lab=np.concatenate([lab,np.array(['silmä']*len(t_))])
uvf=np.concatenate([uvf[:nT],eu,eu]); print('kolmioita yhteensä',len(T))
np.savez(TYO+'/uv.npz',P=P,T=T,N=N,full=full,W=W,uv=uvf,lab=lab,comp=comp,pxm=lo,LE=LE,RE=RE,ER=ER)
