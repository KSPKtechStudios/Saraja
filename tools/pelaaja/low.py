import bpy,bmesh
from shape import *; from decim import decimate
B=build(); W,P,F,G,FT,VT=B['W'],B['P'],B['F'],B['G'],B['FT'],B['VT']; SC=float(sys.argv[1]) if len(sys.argv)>1 else .58
body=[f for f,g in zip(F,G) if g=='body']; bft=[f for f,g in zip(FT,G) if g=='body']
uc=np.array([VT[f].mean(0) for f in bft]); mouth=(uc[:,0]>.745)&(uc[:,0]<.935)&(uc[:,1]<.145)
body=[f for f,m in zip(body,mouth) if not m]
keep=[f for f in body if all(W[i,0]>=-1e-6 for i in f)]
idx=np.unique(np.concatenate(keep)); re={i:k for k,i in enumerate(idx)}; V=W[idx]
bm=bmesh.new(); vs=[bm.verts.new(p) for p in V]; [bm.faces.new([vs[re[i]] for i in f]) for f in keep]; bm.verts.index_update()
# suun aukko umpeen
be=[e for e in bm.edges if e.is_boundary and not(abs(e.verts[0].co.x)<1e-5 and abs(e.verts[1].co.x)<1e-5)]
ends=[v for v in {v for e in be for v in e.verts} if abs(v.co.x)<1e-5]; print('suun reuna',len(be),'päät',len(ends),[tuple(round(c,3) for c in v.co) for v in ends])
SUU=np.mean([v.co.y for v in ends])
# huulet yhteen: ylä- ja alareuna samalle viivalle, ettei suu jää raolleen
bv=[v for v in {v for e in be for v in e.verts}]; xm=max(v.co.x for v in bv); yk=[v for v in bv if v.co.x>xm-1e-6][0].co.y; oa=sorted((v.co.x,v.co.y,v.co.z) for v in bv if v.co.y>=yk+(SUU-yk)*(1-v.co.x/xm)); ob_=sorted((v.co.x,v.co.y,v.co.z) for v in bv if v.co.y<yk+(SUU-yk)*(1-v.co.x/xm)); oa,ob_=np.array(oa),np.array(ob_)
uus={v:[np.interp(v.co.x,oa[:,0],oa[:,k])*.5+np.interp(v.co.x,ob_[:,0],ob_[:,k])*.5 for k in(1,2)] for v in bv if v.co.x<xm-1e-6}
print('suun rako mm',1000*max(abs(v.co.y-q[0])*2 for v,q in uus.items()))
for v,(y_,z_) in uus.items(): v.co.y,v.co.z=y_+(2e-4 if v.co.y>y_ else -2e-4),z_
e=bm.edges.get(ends) or bm.edges.new(ends); r=bmesh.ops.triangle_fill(bm,edges=list(dict.fromkeys(be+[e])),use_beauty=True); [f_.normal_flip() for f_ in r['geom'] if isinstance(f_,bmesh.types.BMFace) and (f_.normal_update() or f_.normal.z)<0]; print('täyttö',sum(isinstance(g,bmesh.types.BMFace) for g in r['geom']))
bmesh.ops.triangulate(bm,faces=bm.faces); bm.faces.ensure_lookup_table()
T=np.array([[v.index for v in f.verts] for f in bm.faces])
keys=B['keys']; M=B['M'][idx]; ws=lambda *p: sum(M[:,i] for i,k in enumerate(keys) if k.startswith(p))
J=lambda n: W[B['C'][n]].mean(0)
eye,mo=J('joint-l-eye'),J('joint-mouth'); rel=V-eye; de=np.linalg.norm(rel,axis=1); hd=ws('head')
h=np.full(len(V),.075)
def along(a,b): d=b-a; return ((V-a)@d)/(d@d)
arm=ws('upperarm','lowerarm'); h=np.where(arm>.5,.045,h); h=np.where((np.linalg.norm(V-J('joint-l-shoulder'),axis=1)<.12),.045,h)
h=np.where(ws('lowerarm')>.5,.043-.013*ss(.4,1,along(J('joint-l-elbow'),J('joint-l-hand'))),h); h=np.where(np.linalg.norm(V-J('joint-l-elbow'),axis=1)<.06,.034,h)
h=np.where(ws('thigh')>.5,.062,h); h=np.where(ws('calf')>.5,.052-.022*ss(.4,1,along(J('joint-l-knee'),J('joint-l-ankle'))),h); h=np.where(np.linalg.norm(V-J('joint-l-knee'),axis=1)<.09,.04,h)
h=np.where(ws('neck')>.5,.036,h); h=np.where(ws('foot')>.5,.027,h); h=np.where(ws('ball')>.5,.0165,h)
h=np.where(ws('hand')>.5,.022,h); h=np.where(ws('thumb','index','middle','ring','pinky')>.5,.0135,h)
face=(hd>.5)&(rel[:,2]>-.045)&(rel[:,1]<.03); h=np.where(hd>.5,.033,h); h=np.where(face,.0185,h)
nose=(hd>.5)&(V[:,0]<.024)&(rel[:,1]<.0)&(rel[:,1]>-.062)&(rel[:,2]>.005); h=np.where(nose,.0115,h)
lips=(hd>.5)&(np.abs(V[:,1]-mo[1])<.017)&(V[:,0]<.036)&(rel[:,2]>-.02); h=np.where(lips,.0095,h)
h=np.where((de<.031)&(hd>.5),.0085,h); h=np.where((np.abs(rel[:,0])<.018)&(np.abs(rel[:,1])<.0085)&(rel[:,2]>.0),.0058,h)
h=np.where((de<.0175)&(rel[:,2]<.004),.03,h)                    # silmäkuopan pohja: piilossa
earc=np.array([J('joint-l-eye')[0]+.052,eye[1]-.012,eye[2]-.095]); 
ear=(hd>.5)&(V[:,0]>.0715)&(np.abs(rel[:,1]+.012)<.045)&(rel[:,2]<-.06)&(rel[:,2]>-.13); h=np.where(ear,.0125,h)
# suun sisäpuoli
h=np.where(lips&(V[:,2]<mo[2]-.004)&(np.abs(V[:,1]-mo[1])<.006),.02,h)
toes=ws('ball')>.45; fingers=ws('thumb','index','middle','ring','pinky')>.5
hh=h*1.75; hh=np.where(face,h*1.75,hh); hh=np.where((de<.031)&(hd>.5),h*1.5,hh); hh=np.where(ws('hand')>.5,.045,hh); hh=np.where(fingers,.028,hh); hh=np.where(ws('foot')>.5,.05,hh); hh=np.where(toes,.03,hh); hh=np.where(ear,.024,hh); hh=np.where(lips,.02,hh); hh=np.where(nose,.021,hh)
# raajojen ja vartalon pikkukuopat tasoiksi (kasvot, kädet ja jalkaterät ennallaan)
E_=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0); sw=ss(.2,.1,np.linalg.norm((V-J('joint-l-knee'))*np.array([1,.75,1]),axis=1)); cx=np.abs(V[:,0])<1e-5
for _ in range(8):
    acc_=np.zeros_like(V); n_=np.zeros(len(V))
    for a,b in((0,1),(1,0)): np.add.at(acc_,E_[:,a],V[E_[:,b]]); np.add.at(n_,E_[:,a],1)
    V2=V+(acc_/n_[:,None]-V)*(.45*sw)[:,None]; V2[cx,0]=0; V=V2
LV,LT,c=decimate(V,T,hh*SC,cx,minq=.13); LV[c,0]=0
# huulten välinen poimu lähes huulten tasoon: syvä poimu näyttää avoimelta suulta
b_=(np.abs(LV[:,1]-SUU)<.012)&(LV[:,0]<.036)&(LV[:,2]>mo[2]-.03)&(LV[:,2]>.11); q_=LV[b_][:,[0,2]]; q_=q_[np.argsort(q_[:,0])]; hu=[]
for p_ in q_:
    while len(hu) and hu[-1][0]>=p_[0]-1e-6 and hu[-1][1]<=p_[1]: hu.pop()
    while len(hu)>1 and (hu[-1][0]-hu[-2][0])*(p_[1]-hu[-2][1])-(hu[-1][1]-hu[-2][1])*(p_[0]-hu[-2][0])>=0: hu.pop()
    if not len(hu) or p_[0]>hu[-1][0]+1e-6: hu.append(p_)
hu=np.array(hu); print('huulikaari',(hu*1000).round(1).tolist()); m_=b_&(np.abs(LV[:,1]-SUU)<.0045)&(LV[:,0]<.0275); LV[m_,2]=np.maximum(LV[m_,2],np.interp(LV[m_,0],hu[:,0],hu[:,1])-.0032); LV[m_,1]=SUU+(LV[m_,1]-SUU)*.5
print('puolikas',len(LV),len(LT),'keski',c.sum()); np.savez(TYO+'/half.npz',LV=LV,LT=LT,ctr=c,suu=SUU)
