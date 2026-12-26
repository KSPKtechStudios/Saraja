from skel import *
def unit(v): return v/np.linalg.norm(v)
def rot(a,b):
    a,b=unit(a),unit(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def frame(x,y):
    x=unit(x); z=unit(np.cross(x,y)); return np.stack([x,np.cross(z,x),z],1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fullweights(n,w):
    keys=list(MAP); M=np.zeros((n,len(keys)))
    for i,k in enumerate(keys):
        a=np.array(w[k]); m=a[:,0]<n; M[a[m,0].astype(int),i]=a[m,1]
    return keys,M/np.maximum(M.sum(1,keepdims=True),1e-9)
def retarget(W,C,r,M,keys,N,radial,TOR,head_k=1.03):
    """W: MH-pisteet metreinä; M: painot. Palauttaa pisteet Nathanin luurangon lepoasennossa."""
    H={k:W[C[r[k]['head']['cube_name']]].mean(0) for k in keys}; Tl={k:W[C[r[k]['tail']['cube_name']]].mean(0) for k in keys}
    P=W[:M.shape[0]]; out=np.zeros_like(P)
    eyeM=(W[C['joint-l-eye']].mean(0)+W[C['joint-r-eye']].mean(0))/2; eyeN=np.array([0,(N['eye_l'][1]+N['eye_r'][1])/2-.0001,(N['eye_l'][2]+N['eye_r'][2])/2-.0004])
    # vartalo: pystykartta + syvyyssiirto
    ky,kn,kz,kx,kd=TOR
    from numpy import interp
    def torso(p):
        q=p.copy(); y=p[:,1]
        q[:,1]=interp(y,ky,kn); zc=-.01; q[:,2]=zc+(p[:,2]-zc)*interp(y,ky,kd)+interp(y,ky,kz); q[:,0]=p[:,0]*interp(y,ky,kx); return q
    def head(p): return eyeN+(p-eyeM)*np.array([head_k*1.0,head_k,head_k])
    TT=torso(P); HH=head(P)
    nb={}  # Nathanin luun häntä
    tailN={}
    for s in 'lr':
        tailN.update({f'upperarm_{s}':N[f'lowerarm_{s}'],f'lowerarm_{s}':N[f'hand_{s}'],f'thigh_{s}':N[f'lowerleg_{s}'],f'calf_{s}':N[f'foot_{s}']})
        for f in ['thumb','index','middle','ring','pinky']:
            for a,b in ((1,2),(2,3)): tailN[f'{f}_0{a}_{s}']=N[f'{f}_0{b}_{s}']
            tailN[f'{f}_03_{s}']=N[f'{f}_end_{s}']
    for i,k in enumerate(keys):
        w=M[:,i]; m=w>0
        if not m.any(): continue
        n=MAP[k]; p=P[m]
        if k in('pelvis','spine_01','spine_02','spine_03') or k.startswith('clavicle'): q=TT[m]
        elif k in('neck_01',):
            t=ss(H['neck_01'][1]+.02,H['head'][1]+.02,p[:,1])[:,None]; q=TT[m]*(1-t)+HH[m]*t
        elif k=='head': q=HH[m]
        elif k[:4] in('foot','ball'):
            s=k[-1]; a=H[f'foot_{s}']; an=N[f'foot_{s}']; g=-.0133
            q=p.copy(); q[:,0]=(p[:,0]-a[0])*radial['foot']+an[0]; q[:,2]=p[:,2]-a[2]+an[2]
            kk=(an[1]-g)/(a[1]-g); yy=p[:,1]-g; q[:,1]=g+yy*(1+(kk-1)*ss(0,.03,yy))
        else:
            s=k[-1]; sg=1 if s=='l' else -1; A,B,An,Bn=H[k],Tl[k],N[n],tailN.get(k)
            if k.startswith('hand') or k.startswith(('thumb','index','middle','ring','pinky','lowerarm')):
                fm=frame(H[f'middle_01_{s}']-H[f'hand_{s}'],H[f'index_01_{s}']-H[f'pinky_01_{s}']); fn=frame(N[f'middle_01_{s}']-N[f'hand_{s}'],N[f'index_01_{s}']-N[f'pinky_01_{s}'])
                RH=fn@fm.T
            if k.startswith('hand'):
                sc=np.linalg.norm(N[f'middle_01_{s}']-An)/np.linalg.norm(H[f'middle_01_{s}']-A)
                loc=(p-A)@fm; q=An+(loc*np.array([sc,radial['hand'],radial['hand']]))@fn.T
            else:
                d=unit(B-A); L=np.linalg.norm(B-A); Ln=np.linalg.norm(Bn-An); 
                if k.startswith('lowerarm'):
                    R0=rot(d,Bn-An); # ranteen kierto asteittain kyynärvarteen
                    d2=unit(Bn-An); X=RH@R0.T; ax=np.array([X[2,1]-X[1,2],X[0,2]-X[2,0],X[1,0]-X[0,1]])@d2/2; ang=np.arctan2(ax,(np.trace(X)-1)/2)
                    rel=p-A; al=rel@d; rad=rel-np.outer(al,d); al2=al*Ln/L; rr=rad@R0.T; th=ang*ss(.1,.95,al/L)
                    cr=np.cross(d2,rr); q=An+np.outer(al2,d2)+(rr*np.cos(th)[:,None]+cr*np.sin(th)[:,None])*radial['lowerarm']
                else:
                    if k.startswith(('thumb','index','middle','ring','pinky')): R=rot(RH@d,Bn-An)@RH; ra=radial['finger']; 
                    else: R=rot(d,Bn-An); ra=radial.get(k[:-2],1)
                    rel=p-A; al=rel@d; rad=rel-np.outer(al,d); a_s=Ln/L if not (k.endswith('03_'+s)) else 1.0
                    q=An+(np.outer(al*a_s,d)+rad*ra)@R.T
        out[m]+=q*w[m][:,None]
    return out
