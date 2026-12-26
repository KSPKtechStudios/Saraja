"""Oma reunankutistus: kvadriikkavirhe + alueittainen tavoitesärmä h. Säilyttää keskilinjan (x=0)."""
import numpy as np, heapq
def decimate(V,T,h,ctr,tol=.06,limit=1.0,minq=.12):
    V=[tuple(p) for p in V]; h=list(h); ctr=list(ctr); n=len(V); T=[list(t) for t in T]
    vt=[set() for _ in range(n)]
    for i,t in enumerate(T):
        for a in t: vt[a].add(i)
    alive=[True]*len(T); va=[True]*n; ver=[0]*n
    def cr(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
    def sb(a,b): return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
    def dt(a,b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    Q=np.zeros((n,4,4)); A=np.zeros(n)
    for t in T:
        p=[V[i] for i in t]; c=cr(sb(p[1],p[0]),sb(p[2],p[0])); L=dt(c,c)**.5
        if L<1e-14: continue
        nn=(c[0]/L,c[1]/L,c[2]/L); q=np.array([*nn,-dt(nn,p[0])]); K=np.outer(q,q)*L*.5
        for i in t: Q[i]+=K; A[i]+=L*.5
    ec={}
    for t in T:
        for k in range(3): e=tuple(sorted((t[k],t[(k+1)%3]))); ec[e]=ec.get(e,0)+1
    bnd=[False]*n
    for e,c in ec.items():
        if c==1: bnd[e[0]]=bnd[e[1]]=True
    def nbrs(a): s=set(); [s.update(T[t]) for t in vt[a]]; s.discard(a); return s
    def err(q,ar,p): x=np.array([*p,1.]); return max(0.,float(x@q@x))/max(ar,1e-12)
    def qual(p0,p1,p2):
        a,b,c=sb(p1,p0),sb(p2,p0),sb(p2,p1); x=cr(a,b); s=dt(x,x)**.5; l=max(dt(a,a),dt(b,b),dt(c,c)); return s/max(l,1e-18)*1.1547
    def cand(a,b):
        if bnd[a] and bnd[b] and len(vt[a]&vt[b])==2: return None
        d=sb(V[a],V[b]); l2=dt(d,d); hh=min(h[a],h[b]); q=Q[a]+Q[b]; ar=A[a]+A[b]
        if ctr[a]!=ctr[b]: opts=[V[a] if ctr[a] else V[b]]
        elif bnd[a]!=bnd[b]: opts=[V[a] if bnd[a] else V[b]]
        else: opts=[V[a],V[b],tuple((x+y)/2 for x,y in zip(V[a],V[b]))]
        es=[err(q,ar,p) for p in opts]; k=int(np.argmin(es)); return l2/hh/hh*.55+es[k]/(tol*hh)**2,opts[k]
    H=[]
    def push(a,b):
        c=cand(a,b)
        if c: heapq.heappush(H,(c[0],a,b,ver[a],ver[b],c[1]))
    for a,b in ec: push(a,b)
    while H:
        c,a,b,x,y,p=heapq.heappop(H)
        if c>limit: break
        if not(va[a] and va[b]) or ver[a]!=x or ver[b]!=y: continue
        sh=vt[a]&vt[b]; na,nb=nbrs(a),nbrs(b)
        if len(na&nb)!=len(sh): continue
        ok=True
        for v,o in ((a,b),(b,a)):
            for t in vt[v]-sh:
                q=[V[i] for i in T[t]]; r=[p if i==v else V[i] for i in T[t]]
                n0=cr(sb(q[1],q[0]),sb(q[2],q[0])); n1=cr(sb(r[1],r[0]),sb(r[2],r[0]))
                L=(dt(n0,n0)*dt(n1,n1))**.5
                if L<1e-18 or dt(n0,n1)<.35*L: ok=False;break
                q1=qual(*r)
                if q1<minq and q1<qual(*q): ok=False;break
            if not ok: break
        if not ok: continue
        V[a]=p; Q[a]+=Q[b]; A[a]+=A[b]; h[a]=min(h[a],h[b]); ctr[a]=ctr[a] or ctr[b]; bnd[a]=bnd[a] or bnd[b]; va[b]=False
        for t in sh:
            alive[t]=False
            for i in T[t]: vt[i].discard(t)
        for t in list(vt[b]): T[t]=[a if i==b else i for i in T[t]]; vt[a].add(t)
        vt[b]=set(); ver[a]+=1
        for m in nbrs(a): push(a,m)
    # kulmien vaihto (särmien kierto) paremmiksi kolmioiksi, jos pinta ei muutu
    for _ in range(3):
        em={}
        for i,t in enumerate(T):
            if alive[i]:
                for k in range(3): em.setdefault(tuple(sorted((t[k],t[(k+1)%3]))),[]).append(i)
        ch=0; dirty=set()
        for (a,b),ts in em.items():
            if len(ts)!=2 or ts[0] in dirty or ts[1] in dirty: continue
            t0,t1=T[ts[0]],T[ts[1]]; c=[i for i in t0 if i not in(a,b)][0]; d=[i for i in t1 if i not in(a,b)][0]
            if tuple(sorted((c,d))) in em: continue
            k=t0.index(c); u,v=t0[(k+1)%3],t0[(k+2)%3]    # t0 = c,u,v ; t1 = d,v,u
            N0=cr(sb(V[u],V[c]),sb(V[v],V[c])); N1=cr(sb(V[v],V[d]),sb(V[u],V[d])); 
            if dt(N0,N1)<.94*(dt(N0,N0)*dt(N1,N1))**.5: continue
            M0=cr(sb(V[u],V[c]),sb(V[d],V[c])); M1=cr(sb(V[d],V[c]),sb(V[v],V[c]))
            if dt(M0,N0)<=0 or dt(M1,N0)<=0: continue
            if min(qual(V[c],V[u],V[d]),qual(V[c],V[d],V[v]))>1.15*min(qual(V[c],V[u],V[v]),qual(V[d],V[v],V[u])):
                T[ts[0]]=[c,u,d]; T[ts[1]]=[c,d,v]; dirty|=set(ts); ch+=1
        if not ch: break
    keep=[i for i in range(n) if va[i] and vt[i]]; TT=np.array([t for t,x in zip(T,alive) if x]); keep=np.unique(TT); re=-np.ones(n,int); re[keep]=np.arange(len(keep))
    return np.array([V[i] for i in keep]),re[TT],np.array([ctr[i] for i in keep])
