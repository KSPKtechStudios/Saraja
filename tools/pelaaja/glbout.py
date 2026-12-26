"""Kirjoittaa GLB:n: alkuperäisen luuranko ja animaatiot säilyvät tavuntarkasti, meshit ja kuvat vaihtuvat."""
import json,struct,numpy as np
from glbio import load, acc as acc_
APU=('_olka_l','_olka_r')
def write(src,out,meshes):
    j,b=load(src); j=json.loads(json.dumps(j)); old=set()
    for m in j['meshes']:
        for prim in m['primitives']: old|=set(prim['attributes'].values())|{prim['indices']}
    # aiemmin lisätyt solmut (listan lopussa: toinen mesh ja apuluut) pois; alkuperäiset jäävät paikoilleen
    lisa=lambda n: n['name'].endswith(APU) or ('mesh' in n and sum('mesh' in m for m in j['nodes'])>1)
    while lisa(j['nodes'][-1]):
        k=len(j['nodes'])-1; j['nodes'].pop()
        for n in j['nodes']:
            if k in n.get('children',[]): n['children'].remove(k)
        for s in j['skins']: s['joints']=[x for x in s['joints'] if x!=k]
    ibi=j['skins'][0]['inverseBindMatrices']; IB=acc_(j,b,ibi)[:len(j['skins'][0]['joints'])]; old.add(ibi)
    # olkapään apuluut: sama paikka ja sama vanhempi kuin olkavarrella; peli kääntää niitä puolet olkavarren kierrosta
    for s in 'lr':
        J=j['skins'][0]['joints']; k=next(i for i,x in enumerate(J) if j['nodes'][x]['name'].endswith('_upperarm_'+s)); u=j['nodes'][J[k]]
        par=next(n for n in j['nodes'] if J[k] in n.get('children',[])); j['nodes'].append({**{q:v for q,v in u.items() if q!='children'},'name':u['name'].replace('_upperarm_','_olka_')})
        par['children'].append(len(j['nodes'])-1); J.append(len(j['nodes'])-1); IB=np.concatenate([IB,IB[k:k+1]])
    buf=bytearray(); bvs=[]; bvmap={}
    def add(data,target=None):
        while len(buf)%4: buf.append(0)
        d={'buffer':0,'byteOffset':len(buf),'byteLength':len(data)}
        if target: d['target']=target
        buf.extend(data); bvs.append(d); return len(bvs)-1
    accs=[]; accmap={}
    # säilytettävät: luuranko + animaatiot
    for i,a in enumerate(j['accessors']):
        if i in old: continue
        bv=j['bufferViews'][a['bufferView']]
        if a['bufferView'] not in bvmap:
            o=bv.get('byteOffset',0); bvmap[a['bufferView']]=add(b[o:o+bv['byteLength']])
        a=dict(a); a['bufferView']=bvmap[a['bufferView']]; accmap[i]=len(accs); accs.append(a)
    for an in j['animations']:
        for s in an['samplers']: s['input']=accmap[s['input']]; s['output']=accmap[s['output']]
    TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}
    def acc(arr,ct,target,mm=False):
        arr=np.ascontiguousarray(arr); nc=1 if arr.ndim==1 else arr.shape[1]
        a={'bufferView':add(arr.tobytes(),target),'componentType':ct,'count':len(arr),'type':TY[nc]}
        if mm: a['min']=[float(x) for x in arr.min(0)]; a['max']=[float(x) for x in arr.max(0)]
        accs.append(a); return len(accs)-1
    accs.append({'bufferView':add(IB.astype('<f4').tobytes()),'componentType':5126,'count':len(IB),'type':'MAT4'}); j['skins'][0]['inverseBindMatrices']=len(accs)-1
    mi=next(i for i,n in enumerate(j['nodes']) if 'mesh' in n); base=j['nodes'][mi]
    par=next(n for n in j['nodes'] if mi in n.get('children',[]))
    j['images']=[];j['textures']=[];j['materials']=[];j['meshes']=[]
    for k,m in enumerate(meshes):
        img=add(open(m['png'],'rb').read())
        j['images'].append({'bufferView':img,'mimeType':'image/png','name':m['name']})
        j['textures'].append({'sampler':0,'source':k})
        j['materials'].append({'name':m['name'],'doubleSided':False,'pbrMetallicRoughness':{'baseColorTexture':{'index':k},'metallicFactor':0,'roughnessFactor':1}})
        at={'POSITION':acc(m['P'].astype('<f4'),5126,34962,True),'NORMAL':acc(m['N'].astype('<f4'),5126,34962),'TEXCOORD_0':acc(m['UV'].astype('<f4'),5126,34962),
            'JOINTS_0':acc(m['J'].astype('u1'),5121,34962),'WEIGHTS_0':acc(m['W'].astype('<f4'),5126,34962)}
        j['meshes'].append({'name':m['name'],'primitives':[{'attributes':at,'indices':acc(m['T'].reshape(-1).astype('<u2' if len(m['P'])<65535 else '<u4'),5123 if len(m['P'])<65535 else 5125,34963),'material':k}]})
        if k==0: base['mesh']=0; base['name']=m['name']
        else: j['nodes'].append({**base,'name':m['name'],'mesh':k}); par['children'].append(len(j['nodes'])-1)
    j['accessors']=accs; j['bufferViews']=bvs; j['buffers']=[{'byteLength':len(buf)}]; j['asset']['generator']='Saraja tools/pelaaja/tee.py'
    js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4); buf+=b'\0'*(-len(buf)%4)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
def top4(full):
    o=np.argsort(-full,1)[:,:4]; w=np.take_along_axis(full,o,1); w[w<.004]=0; w/=w.sum(1,keepdims=True); o=np.where(w>0,o,0); return o,w
def vnormals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
