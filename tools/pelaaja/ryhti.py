"""Ryhti ja mittasuhteet: alkuperäisen luurangon kaula lyhenee, hartiat levenevät ja kävelyanimaation kyyry oikaistaan.
Tulos merkitään tiedostoon (asset.extras.ryhti), joten jo oikaistua luurankoa ei oikaista toiseen kertaan."""
import sys,json,struct,numpy as np
from glbio import *
PRE='rp_nathan_animated_003_walking_'
KAULA,HARTIA=-.9,.8                     # cm: pää alemmas (miinus = ylemmäs), olkanivelet ulommas
# selän ja kaulan oikaisu asteina hahmon omassa suunnassa (miinus = taaksepäin); muut luut säilyttävät suuntansa
SELKA={'spine_01':-1.,'spine_02':-5.,'spine_03':-8.,'neck':-5.,'head':-1.}
NOSTO,TAAKSE=1.5,9.                      # solisluut ylös ja taakse
def qm(a,b): ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0); return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
qi=lambda q: q*np.array([-1,-1,-1,1.])
def ax(v,deg): v=np.array(v,float); a=np.radians(deg)/2; return np.array([*(v/np.linalg.norm(v)*np.sin(a)),np.cos(a)])
def oikaise(src,out):
    j,b=load(src)
    if j['asset'].get('extras',{}).get('ryhti'): open(out,'wb').write(open(src,'rb').read()); return print('ryhti on jo kunnossa')
    b=bytearray(b); nd=j['nodes']; nn=lambda n: n['name'].replace(PRE,''); ix={nn(n):i for i,n in enumerate(nd)}; par={c:i for i,n in enumerate(nd) for c in n.get('children',[])}
    an=j['animations'][0]; ch={(c['target']['node'],c['target']['path']):an['samplers'][c['sampler']] for c in an['channels']}
    def view(arr,typ,**k):
        while len(b)%4: b.append(0)
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=arr.nbytes)); b.extend(arr.tobytes()); j['accessors'].append(dict(bufferView=len(j['bufferViews'])-1,componentType=5126,count=len(arr),type=typ,**k)); return len(j['accessors'])-1
    # 1) nivelten siirto: paikallinen x on luun suunta
    sk=j['skins'][0]; IB=acc(j,b,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float); BW=np.linalg.inv(IB)
    ji={n:k for k,n in enumerate(sk['joints'])}
    def alla(i): return [i]+[x for c in nd[i].get('children',[]) for x in alla(c)]
    for name,cm in(('head',-KAULA),('upperarm_l',HARTIA),('upperarm_r',HARTIA)):
        i=ix[name]; t=np.array(nd[i]['translation'],float); d=t/np.linalg.norm(t)*cm; s=ch[i,'translation']; v=acc(j,b,s['output']).astype(float); nd[i]['translation']=(t+d).tolist()
        k=np.linalg.norm(v,axis=1,keepdims=True); s['output']=view((v+v/k*cm).astype('<f4'),'VEC3')
        dw=BW[ji[par[i]]][:3,:3]@d
        for x in alla(i):
            if x in ji: BW[ji[x]][:3,3]+=dw
    sk['inverseBindMatrices']=view(np.linalg.inv(BW).transpose(0,2,1).reshape(-1,16).astype('<f4'),'MAT4')
    # 2) asento: luun suunta maailmassa W -> D·W
    n=max(j['accessors'][s['input']]['count'] for s in an['samplers']); tin=next(s['input'] for s in an['samplers'] if j['accessors'][s['input']]['count']==n)
    def loc(i):
        if (i,'rotation') in ch: v=acc(j,b,ch[i,'rotation']['output']).astype(float); return v if len(v)==n else np.repeat(v[:1],n,0)
        return np.repeat(np.array([nd[i].get('rotation',[0,0,0,1])],float),n,0)
    W={}
    def w(i):
        if i not in W: W[i]=qm(w(par[i]),loc(i)) if i in par else loc(i)
        return W[i]
    D={ix[k]:ax([1,0,0],v) for k,v in SELKA.items()}
    for s,sg in(('l',1),('r',-1)): D[ix['shoulder_'+s]]=qm(ax([0,1,0],sg*TAAKSE),qm(ax([0,0,1],sg*NOSTO),ax([1,0,0],SELKA['spine_03'])))
    muut=[c for i in D for c in nd[i].get('children',[]) if c not in D]; E=np.array([0,0,0,1.])
    # pään lapset (silmät, luomet) seuraavat päätä, käsivarret säilyttävät suuntansa
    paa=set(alla(ix['head']))
    for i in list(D)+muut:
        if i in paa and i!=ix['head']: continue
        p=par[i]; q=qm(qi(qm(D.get(p,E),w(p))),qm(D.get(i,E),w(i))); q/=np.linalg.norm(q,axis=1,keepdims=True)
        for f in range(1,n):
            if q[f]@q[f-1]<0: q[f]*=-1
        if (i,'rotation') not in ch: print('ei kanavaa',nn(nd[i])); continue
        s=ch[i,'rotation']; s['input']=tin; s['output']=view(q.astype('<f4'),'VEC4')
    j['asset'].setdefault('extras',{})['ryhti']=1; j['buffers'][0]['byteLength']=len(b)
    js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4); b+=b'\0'*(-len(b)%4)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b)); print('ryhti oikaistu')
if __name__=='__main__': oikaise(sys.argv[1],sys.argv[2])
