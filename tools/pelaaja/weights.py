import numpy as np
from fit import ss
def twist(P,full,names,N):
    """Kiertoluut (twist). Olkavarressa olkapään iho on itse olkavarren luussa ja kyynärpään puoli kiertoluussa: peli (fight.js
    twistSplit) siirtää kierron olkavarresta kiertoluulle, jolloin olkapää ei kierry ohueksi. Vanhassa mallissa nämä olivat päinvastoin."""
    full=full.copy()
    for s in 'lr':
        for a,t,c,f in((f'upperarm_{s}',f'upperarm_twist_{s}',f'lowerarm_{s}',lambda x:ss(.12,.6,x)),(f'lowerarm_{s}',f'lowerarm_twist_{s}',f'hand_{s}',lambda x:ss(.15,.85,x)),
                        (f'upperleg_{s}',f'upperleg_twist_{s}',f'lowerleg_{s}',lambda x:1-ss(.3,.75,x)),(f'lowerleg_{s}',f'lowerleg_twist_{s}',f'foot_{s}',lambda x:ss(.25,.7,x))):
            ia,it=names.index(a),names.index(t); A,C=N[a],N[c]; d=C-A; x=((P-A)@d)/(d@d); k=f(x); w=full[:,ia].copy(); full[:,ia]=w*(1-k); full[:,it]+=w*k
    return full
def shoulders(P,full,names,T,r=.2,k=.7):
    """Olkanivelen ympärillä yksi kevyt painojen tasoituskierros: iho venyy laajemmalta alueelta, kun käsi nousee ylös."""
    full=full.copy(); E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0); a=np.zeros_like(full); c=np.zeros(len(P)); infl=np.zeros(len(P))
    for u,v in((0,1),(1,0)): np.add.at(a,E[:,u],full[E[:,v]]); np.add.at(c,E[:,u],1)
    for s in 'lr':
        body=full[:,[names.index(x) for x in(f'shoulder_{s}','spine_03','spine_02')]].sum(1); m=(full[:,names.index(f'upperarm_{s}')]>.01)&(body>.01)
        infl=np.maximum(infl,np.clip(1-np.linalg.norm(P-P[m].mean(0),axis=1)/r,0,1))
    q=(k*np.minimum(1,infl*1.4))[:,None]*(c>0)[:,None]; return full*(1-q)+a/np.maximum(c,1)[:,None]*q
def half(P,full,names):
    """Olkapään apuluu (90 saraketta): vartalon ja olkavarren välinen siirtymä kulkee puolikulmaisen luun kautta, ettei se litisty."""
    F=np.concatenate([full,np.zeros((len(P),2))],1)
    for i,s in enumerate('lr'):
        A=[names.index(f'upperarm_{s}'),names.index(f'upperarm_twist_{s}')]; Bb=[names.index(x) for x in(f'shoulder_{s}','spine_03','spine_02','spine_01','neck')]
        a,b=F[:,A].sum(1),F[:,Bb].sum(1); m=(a>1e-4)&(b>1e-4); h=2*np.minimum(a,b)*m
        ka=np.where(m,np.maximum(a-b,0)/np.maximum(a,1e-9),1); kb=np.where(m,np.maximum(b-a,0)/np.maximum(b,1e-9),1)
        F[:,A]*=ka[:,None]; F[:,Bb]*=kb[:,None]; F[:,88+i]+=h
    return F
def finish(P,full,names,N,LE,RE,ER,lab,T):
    full=shoulders(P,twist(P,full,names,N),names,T); hd=names.index('head'); used=np.unique(T[lab=='pää'])
    # yläluomi seuraa luomiluuta (räpäytys pelissä)
    for ce,b in((LE,'eyelid_l'),(RE,'eyelid_r')):
        q=P[used]-ce; d=np.linalg.norm(q*np.array([.8,1,1]),axis=1); w=ss(ER*1.55,ER*1.12,d)*ss(-.0005,.0025,q[:,1])*(q[:,2]>0); w*=full[used][:,hd]
        full[used,names.index(b)]+=w; full[used,hd]-=w; print(b,'luomen pisteitä',(w>.3).sum())
    return half(P,full,names)
