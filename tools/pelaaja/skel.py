"""Luurangon nimet ja paikat sekä vastaavuus MakeHumanin game_engine-luurankoon."""
import json, sys, numpy as np, mh
from polut import *
from glbio import *
APU=('_olka_l','_olka_r')      # myöhemmin lisätyt apuluut (glbout.py) eivät kuulu alkuperäiseen luurankoon
PRE='rp_nathan_animated_003_walking_'
def nathan(p=LUURANKO):
    j,b=load(p); names=[j['nodes'][n]['name'].replace(PRE,'') for n in j['skins'][0]['joints'] if not j['nodes'][n]['name'].endswith(APU)]
    IB=acc(j,b,j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4)[:len(names)];M=np.linalg.inv(IB.transpose(0,2,1).astype(float))
    return names,{n:M[i,:3,3] for i,n in enumerate(names)}
MAP={'pelvis':'hip','spine_01':'spine_01','spine_02':'spine_02','spine_03':'spine_03','neck_01':'neck','head':'head'}
for s in 'lr':
    MAP.update({f'clavicle_{s}':f'shoulder_{s}',f'upperarm_{s}':f'upperarm_{s}',f'lowerarm_{s}':f'lowerarm_{s}',f'hand_{s}':f'hand_{s}',f'thigh_{s}':f'upperleg_{s}',f'calf_{s}':f'lowerleg_{s}',f'foot_{s}':f'foot_{s}',f'ball_{s}':f'ball_{s}'})
    for f in ['thumb','index','middle','ring','pinky']:
        for k in '123': MAP[f'{f}_0{k}_{s}']=f'{f}_0{k}_{s}'
def mhrig():
    r=json.load(open(mh.D+'/rigs/standard/rig.game_engine.json')); r=r.get('bones',r)
    w=json.load(open(mh.D+'/rigs/standard/weights.game_engine.json'))['weights']; return r,w
def cubes(F,G):
    d={}
    for f,g in zip(F,G):
        if g.startswith('joint'): d.setdefault(g,set()).update(f)
    return {k:sorted(v) for k,v in d.items()}
