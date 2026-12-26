"""UV:t: kehonosittaiset saarekkeet (SLIM), suoristus, pikselitiheys ja pakkaus rasteroimalla."""
import bpy; from shape import *; import bmesh
def islands(P,T,N,full,names,hd_ear):
    """Saareke jokaiselle kolmiolle + leikkaussaumat."""
    w=lambda *p: full[:,[names.index(x) for x in names if x.startswith(p)]].sum(1)
    c=P[T].mean(1); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12)
    fw=lambda a: a[T].mean(1); side=np.where(c[:,0]>0,'l','r')
    lab=np.array(['x'*16]*len(T)); head=fw(w('head','neck','eye'))>.5; arm=fw(w('upperarm','lowerarm'))>.5
    hand=fw(w('hand','thumb','index','middle','ring','pinky'))>.5; leg=fw(w('upperleg','lowerleg'))>.5; foot=fw(w('foot','ball'))>.5
    tor=~(head|arm|hand|leg|foot)
    # vartalo etu/taka: naapurien enemmistö tasoittaa rajaa
    fr=c[:,2]>-.028-.0*c[:,1]
    lab[tor]=np.where(fr[tor],'rinta','selkä'); lab[head]='pää'; nk=fw(w('neck'))>.42; lab[head&(nk|((fn[:,1]<-.55)&(c[:,1]<1.625)&(c[:,2]<.085)))]='kaula'; 
    for m,n in((arm,'käsivarsi'),(leg,'jalka')): lab[m]=[f'{n}_{s}' for s in side[m]]
    up=fn[:,1]>0; lab[hand]=[f"{'kämmenselkä' if u else 'kämmen'}_{s}" for u,s in zip(up[hand],side[hand])]
    sole=(fn[:,1]<-.55)&(c[:,1]<.02); lab[foot]=[f"{'jalkapohja' if u else 'jalkaterä'}_{s}" for u,s in zip(sole[foot],side[foot])]
    lab[hd_ear&(fn[:,2]*-.5+np.sign(c[:,0])*fn[:,0]>-.05)]=[f'korva_{s}' for s in side[hd_ear&(fn[:,2]*-.5+np.sign(c[:,0])*fn[:,0]>-.05)]]
    lab[hd_ear&~np.char.startswith(lab,'korva')]=[f'korvatausta_{s}' for s in side[hd_ear&~np.char.startswith(lab,'korva')]]
    # yhtenäiset osat: pienet irtopalat naapuriin
    em={}
    for i,t in enumerate(T):
        for k in range(3): em.setdefault(tuple(sorted((t[k],t[(k+1)%3]))),[]).append(i)
    nb=[[] for _ in T]
    for e,f in em.items():
        if len(f)==2: nb[f[0]].append(f[1]); nb[f[1]].append(f[0])
    for _ in range(6):
        seen=np.zeros(len(T),bool); comps={}
        for i in range(len(T)):
            if seen[i]: continue
            st=[i];seen[i]=True;cc=[]
            while st:
                q=st.pop();cc.append(q)
                for r in nb[q]:
                    if not seen[r] and lab[r]==lab[q]: seen[r]=True;st.append(r)
            comps.setdefault(lab[i],[]).append(cc)
        ch=False
        for l,cs in comps.items():
            cs.sort(key=len)
            for cc in cs[:-1]:
                o=[lab[r] for q in cc for r in nb[q] if lab[r]!=l]
                if o: u,k=np.unique(o,return_counts=True); lab[cc]=u[k.argmax()]; ch=True
        if not ch: break
    # leikkaukset: kulma osan akselin ympäri, sauma vastakkaisella puolella
    ph=np.full(len(T),np.nan)
    m=np.char.startswith(lab,'käsivarsi'); ph[m]=np.arctan2(c[m,2]*1+.018,c[m,1]-1.52)              # sauma alla
    m=np.char.startswith(lab,'jalka_'); s=np.sign(c[:,0]); ph[m]=np.arctan2(c[m,2]+.012+.0,(c[m,0]*s[m]-.106)); ph[m]=np.angle(np.exp(1j*(ph[m]-np.deg2rad(48))))  # sisätakana
    m=np.char.startswith(lab,'jalkaterä'); ph[m]=np.arctan2(c[m,0]-np.sign(c[m,0])*.106,c[m,2]+.02)
    m=(lab=='pää')&(c[:,1]<1.805); ph[m]=np.arctan2(c[m,0],c[m,2]-.0)
    m=(lab=='kaula'); ph[m]=np.arctan2(c[m,0],c[m,2]+.035)
    seams=set()
    for e,f in em.items():
        if len(f)!=2: continue
        a,b=f
        if lab[a]!=lab[b] or (not np.isnan(ph[a]) and not np.isnan(ph[b]) and abs(ph[a]-ph[b])>np.pi): seams.add(e)
    return lab,seams,fn
def unwrap(P,T,seams):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me=bpy.data.meshes.new('u'); me.from_pydata([tuple(p) for p in P],[],T.tolist()); ob=bpy.data.objects.new('u',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    me.uv_layers.new(name='UV')
    for e in me.edges:
        if tuple(sorted(e.vertices)) in seams: e.use_seam=True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    try: bpy.ops.uv.unwrap(method='MINIMUM_STRETCH',fill_holes=True,iterations=60,margin=0)
    except Exception as ex: print('SLIM ei käy',ex); bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=0)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv=np.array([me.uv_layers[0].data[i].uv[:] for i in range(len(me.loops))]).reshape(-1,3,2); assert [tuple(p.vertices) for p in me.polygons]==[tuple(t) for t in T.tolist()]
    return uv
def comps(T,seams):
    em={}
    for i,t in enumerate(T):
        for k in range(3): em.setdefault(tuple(sorted((t[k],t[(k+1)%3]))),[]).append(i)
    par=list(range(len(T)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    for e,fs in em.items():
        if len(fs)==2 and e not in seams: par[f(fs[0])]=f(fs[1])
    r=np.array([f(i) for i in range(len(T))]); return np.unique(r,return_inverse=True)[1]
def align(uv,P,T,comp,lab,dens):
    """Kierto (pystysuunta ylös) ja skaalaus metreiksi."""
    out=uv.copy(); info=[]
    for k in range(comp.max()+1):
        m=comp==k; l=lab[m][0]; q=uv[m]; p=P[T[m]]
        a3=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1).sum()/2; e1,e2=q[:,1]-q[:,0],q[:,2]-q[:,0]; a2=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2
        s=p[...,0]*np.sign(p[...,0].mean()) if l.startswith(('käsi','kämmen')) else p[...,2] if l.startswith('jalkapohja') else p[...,1]
        X=q.reshape(-1,2)-q.reshape(-1,2).mean(0); g=np.linalg.lstsq(X,s.reshape(-1)-s.mean(),rcond=None)[0]; g/=np.linalg.norm(g)
        up=g if not l.startswith(('käsi','kämmen')) else g; R=np.array([[up[1],-up[0]],[up[0],up[1]]])      # v = up, u = oikealle
        d=dens(l); o=(X@R.T)*np.array([1,-1])*np.sqrt(a3/a2)*d; out[m]=o.reshape(-1,3,2); info.append((k,l,m.sum(),a3))
    return out,info
def raster(tris,W,H,pad=0):
    m=np.zeros((H,W),bool)
    for t in tris:
        x0,y0=np.floor(t.min(0)).astype(int);x1,y1=np.ceil(t.max(0)).astype(int); x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W-1),min(y1,H-1)
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b,c=t; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        w0=((b[1]-c[1])*(gx-c[0])+(c[0]-b[0])*(gy-c[1]))/d; w1=((c[1]-a[1])*(gx-c[0])+(a[0]-c[0])*(gy-c[1]))/d; w2=1-w0-w1
        # konservatiivinen: tekselin puolikas mukaan
        l=np.array([np.linalg.norm(b-c),np.linalg.norm(c-a),np.linalg.norm(a-b)])/abs(d)*.71
        m[y0:y1+1,x0:x1+1]|=(w0>=-l[0])&(w1>=-l[1])&(w2>=-l[2])
    return m
def grow(m,n=1):
    for _ in range(n): q=np.pad(m,1); m=q[1:-1,1:-1]|q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:]
    return m
def pack(uv,comp,S,scale):
    """uv metreinä*tiheys -> tekselit (scale px/m). Palauttaa sijoitetut uv:t tai None."""
    occ=np.zeros((S,S),bool); out=np.zeros_like(uv); ks=[]
    for k in range(comp.max()+1):
        q=uv[comp==k]*scale; q=q-q.reshape(-1,2).min(0); sz=q.reshape(-1,2).max(0); ks.append((sz.max(),k))
    for _,k in sorted(ks,reverse=True):
        best=None
        for rot in(0,1):
            q=uv[comp==k]*scale
            if rot: q=np.stack([-q[...,1],q[...,0]],-1)
            q=q-q.reshape(-1,2).min(0)+1.0; w,h=np.ceil(q.reshape(-1,2).max(0)+1).astype(int)
            if w>S or h>S: continue
            m=grow(raster(q,w,h),1)
            F=np.fft.rfft2(occ.astype(float)); Mk=np.zeros((S,S)); Mk[:h,:w]=m; C=np.fft.irfft2(F*np.conj(np.fft.rfft2(Mk)),s=(S,S))[:S-h+1,:S-w+1]
            ys,xs=np.where(C<.5)
            if len(ys): 
                c=(ys+h)*1.0+xs*.3+(0 if rot==0 else 6); i=c.argmin()
                if best is None or c[i]<best[0]: best=(c[i],q,m,xs[i],ys[i],w,h)
        if best is None: return None
        _,q,m,x,y,w,h=best; occ[y:y+h,x:x+w]|=m; out[comp==k]=q+np.array([x,y])
    return out,occ.mean()
