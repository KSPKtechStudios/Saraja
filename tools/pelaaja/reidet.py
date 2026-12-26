"""Reidet kuntoon valmiissa mallissa (ohje 503): sisäreidet irti toisistaan, reisien yläpää ja vartalon alapää umpeen boksereiden sisälle.
layout.py poistaa boksereiden alta ihon, jolloin reiden reuna jäi repaleiseksi ja auki, ja sisäreidet menivät keskiviivan yli toistensa sisään.
Käyttö: python3 tools/pelaaja/reidet.py [malli.glb]   (tee.py ajaa tämän viimeisenä; merkitään malliin, joten toista kertaa ei tehdä)"""
import sys,os,json,struct,numpy as np
from collections import defaultdict
TY={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}; NK={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
VALI=.013          # sisäreiden vähimmäisetäisyys keskiviivasta (m) lahkeen suulla; pehmennys lisää noin 8 mm
def lue(f):
    d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; return json.loads(d[20:20+n]),d[28+n:]
def acc(j,b,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k=NK[a['type']]
    assert 'byteStride' not in v or v['byteStride']==np.dtype(TY[a['componentType']]).itemsize*k
    return np.frombuffer(b,TY[a['componentType']],a['count']*k,o).reshape(-1,k).copy()
def kirjoita(f,j,b,uudet):
    out=bytearray(); V=[]; vm={}     # vain käytössä olevat osat, jotta tiedosto ei kasva
    def lisaa(raw,**k):
        while len(out)%4: out.append(0)
        V.append(dict(buffer=0,byteOffset=len(out),byteLength=len(raw),**k)); out.extend(raw); return len(V)-1
    for i,a in enumerate(j['accessors']):
        if i in uudet:
            x=uudet[i]; a.pop('byteOffset',None); a['count']=len(x); a['bufferView']=lisaa(x.astype(TY[a['componentType']]).tobytes())
            if 'min' in a: a['min']=x.min(0).tolist(); a['max']=x.max(0).tolist()
        else:
            o=a['bufferView']
            if o not in vm: v=j['bufferViews'][o]; s=v.get('byteOffset',0); vm[o]=lisaa(b[s:s+v['byteLength']],**{k:v[k] for k in('byteStride','target') if k in v})
            a['bufferView']=vm[o]
    for im in j['images']: v=j['bufferViews'][im['bufferView']]; s=v.get('byteOffset',0); im['bufferView']=lisaa(b[s:s+v['byteLength']])
    j['bufferViews']=V; j['buffers']=[dict(byteLength=len(out))]; js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4); out+=b'\0'*(-len(out)%4)
    open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+bytes(out))
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def korjaa(f):
    j,b=lue(f); ex=j['asset'].setdefault('extras',{})
    if ex.get('reidet'): return print('reidet on jo korjattu')
    M={m['name']:m['primitives'][0] for m in j['meshes']}; p=M['vartalo']; A=p['attributes']; K=('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')
    P,N,U,J,W=[acc(j,b,A[k]) for k in K]; I=acc(j,b,p['indices']).reshape(-1,3).astype(int); h=M['alushousut']['attributes']; HP,HJ,HW=[acc(j,b,h[k]) for k in('POSITION','JOINTS_0','WEIGHTS_0')]
    d={}; g=np.array([d.setdefault(tuple(np.round(v,5)),len(d)) for v in P]); T=g[I]; Q=np.array(list(d),float); E=defaultdict(list)
    for t in T:
        for x,y in((0,1),(1,2),(2,0)): E[tuple(sorted((t[x],t[y])))].append((t[x],t[y]))
    seur={x:y for v in E.values() if len(v)==1 for x,y in v}; eka={}
    for i,x in enumerate(g): eka.setdefault(x,i)
    # yhtenäiset osat: kumpikin jalka on oma osansa
    par=list(range(len(Q)))
    def juuri(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for t in T: par[juuri(t[0])]=juuri(t[1]); par[juuri(t[1])]=juuri(t[2])
    osa=np.array([juuri(x) for x in range(len(Q))]); uus=[]; Q0=Q.copy()
    for s in(1,-1):
        a=next(x for x in seur if .7<Q[x,1]<.78 and s*Q[x,0]>.1); L=[a]
        while seur[L[-1]]!=a: L.append(seur[L[-1]])
        q=Q[osa==osa[a]]; print('jalka',s,'reuna',len(L),'sisin x ennen',{y:round(float((s*q[abs(q[:,1]-y)<.03,0]).min()),3) for y in(.5,.55,.6,.65,.7,.75,.8)})
        o=osa==osa[a]; x=s*Q[o,0]; raja=.004+(VALI-.004)*ss(.52,.72,Q[o,1]); t=.012; z=(x-raja)/t; Q[o,0]=s*(raja+t*np.logaddexp(0,z)); 
        # vain sisäsivu siirtyy; muualla ero häviää
        Q[o]=np.where((Q0[o,1]>.5)[:,None],Q[o],Q0[o])
        L=np.array(L); c=np.array([Q[L,0].mean(),0,Q[L,2].mean()]); R=[Q[L]]
        for y,k in((.845,.93),(.90,.80)): r=c+(Q[L]-c)*k; r[:,1]=np.maximum(y,Q[L,1]+.004*(y>.88)); R.append(r)
        nr=c.copy(); nr[1]=.915
        uw=[eka[x] for x in L]; m=len(L)
        def v(k,i): return (R[k][i],uw[i],k)
        for k in(0,1):
            for i in range(m): i2=(i+1)%m; uus+=[(v(k,i2),v(k,i),v(k+1,i)),(v(k,i2),v(k+1,i),v(k+1,i2))]
        for i in range(m): uus.append((v(2,(i+1)%m),v(2,i),(nr,uw[i],2)))
        Q0[L]=Q0[L]
    # vartalon alapää umpeen: muuten nostetun reiden yli näkee lahkeesta selän läpi
    a=next(x for x in seur if .9<Q[x,1]<1.02); L=[a]
    while seur[L[-1]]!=a: L.append(seur[L[-1]])
    m=len(L); c=np.array([0,.90,Q[L,2].mean()]); r=c+(Q[L]-c)*.8; r[:,1]=np.minimum(Q[L,1]-.012,.925)
    for i in range(m):
        i2=(i+1)%m; A0,B0=(Q[L[i]],eka[L[i]],0),(Q[L[i2]],eka[L[i2]],0); A1,B1=(r[i],A0[1],2),(r[i2],B0[1],2); uus+=[(B0,A0,A1),(B0,A1,B1),(B1,A1,(c,A0[1],2))]
    print('vartalon reuna',m)
    siirto=np.linalg.norm(Q-Q0,axis=1); P2=P.astype(float).copy(); mu=siirto[g]>1e-4; P2[mu]=Q[g][mu]; print('siirtyneitä pisteitä',int((siirto>1e-4).sum()),'suurin cm',round(siirto.max()*100,1))
    # normaalit siirtyneille ja uusille: 66 % sileää ja 34 % tahkon omaa, kuten muuallakin mallissa
    n0=len(P); NP,NU,NJ,NW=[],[],[],[]
    for t in uus:
        for r,i,k in t:
            NP.append(r); NU.append(U[i])
            if k: q=np.argmin(((HP-r)**2).sum(1)); NJ.append(HJ[q]); NW.append(HW[q])     # sisäosa liikkuu boksereiden mukana eikä tule kankaan läpi
            else: NJ.append(J[i]); NW.append(W[i])
    P3=np.vstack([P2,NP]); I3=np.vstack([I,np.arange(n0,n0+len(NP)).reshape(-1,3)]); fn=np.cross(P3[I3[:,1]]-P3[I3[:,0]],P3[I3[:,2]]-P3[I3[:,0]]); d={}; g3=np.array([d.setdefault(tuple(np.round(v,5)),len(d)) for v in P3]); S=np.zeros((len(d),3))
    for k in range(3): np.add.at(S,g3[I3[:,k]],fn)
    y1=lambda v: v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12); S=y1(S); fn=y1(fn); N3=np.vstack([N.astype(float),np.zeros((len(NP),3))]); reuna={x for x in seur}
    kosk=np.zeros(len(d),bool); kosk[g3[np.arange(n0)[mu]]]=1; kosk[g3[n0:]]=1
    for f3,t in zip(fn,I3):
        for i in t:
            if kosk[g3[i]]: N3[i]=.66*S[g3[i]]+.34*f3
    N3=y1(N3)
    kirjoita(f,j,b,{A['POSITION']:P3.astype('<f4'),A['NORMAL']:N3.astype('<f4'),A['TEXCOORD_0']:np.vstack([U,NU]),A['JOINTS_0']:np.vstack([J,NJ]),A['WEIGHTS_0']:np.vstack([W,NW]),p['indices']:I3.reshape(-1,1)} if not ex.update(reidet=1) else 0)
    print('kolmioita +',len(uus),'tiedosto',os.path.getsize(f))
if __name__=='__main__': korjaa(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/models/pelaaja_rp.glb'))
