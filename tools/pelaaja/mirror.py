"""Puolikas -> täysi vartalo, sovitus luurankoon ja painot tiheän verkon kautta."""
import bpy; from shape import *; from mathutils.bvhtree import BVHTree; from mathutils import Vector
B=build(); W,P=B['W'],B['P']; F,G=B['F'],B['G']
HT=tri([f for f,g in zip(F,G) if g=='body']); HN=vnormals(P,HT)
d=np.load(TYO+'/half.npz'); LV,LT,ctr=d['LV'],d['LT'],d['ctr']; n=len(LV)
mir=np.arange(n); k=n
for i in range(n):
    if not ctr[i]: mir[i]=k; k+=1
V2=np.zeros((k,3)); V2[:n]=LV; V2[mir]=LV*np.array([-1,1,1]); V2[:n]=LV
T2=np.concatenate([LT,mir[LT][:,::-1]]); 
bvh=BVHTree.FromPolygons([tuple(x) for x in W[:13380]],HT.tolist())
def bary(p,a,b,c):
    v0,v1,v2=b-a,c-a,p-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; de=d00*d11-d01*d01
    if abs(de)<1e-18: return np.array([1/3]*3)
    v=(d11*d20-d01*d21)/de; w=(d00*d21-d01*d20)/de; r=np.clip([1-v-w,v,w],0,1); return r/r.sum()
fi=np.zeros(k,int); bc=np.zeros((k,3))
for i,p in enumerate(V2):
    q,nn,f,dist=bvh.find_nearest(Vector(p)); fi[i]=f; a=HT[f]; bc[i]=bary(np.array(q),*W[a])
at=lambda A: (A[HT[fi]]*bc[...,None]).sum(1)
off=V2-at(W); LP=at(P)+off*0; LN=at(HN); LN/=np.linalg.norm(LN,axis=1,keepdims=True); LM=at(B['M'])
print('kolmioita',len(T2),'pisteitä',k,'max poikkeama mm',np.linalg.norm(off,axis=1).max()*1000)
full=np.zeros((k,88))
for i,kk in enumerate(B['keys']): full[:,B['names'].index(MAP[kk])]+=LM[:,i]
np.savez(TYO+'/low.npz',P=LP,N=LN,T=T2,full=full,W=V2,mir=mir,n=n,fi=fi,bc=bc)
