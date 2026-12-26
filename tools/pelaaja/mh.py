"""MakeHuman (CC0) -perusmuoto: base.obj + targetit."""
import gzip, json, os, numpy as np
from polut import MPFB as D
def load_obj(p=D+'/3dobjs/base.obj'):
    V=[];VT=[];F=[];FT=[];G=[];g=None;gn=[]
    for l in open(p):
        t=l.split()
        if not t: continue
        if t[0]=='v': V.append([float(x) for x in t[1:4]])
        elif t[0]=='vt': VT.append([float(x) for x in t[1:3]])
        elif t[0]=='g': g=t[1]; gn.append(g)
        elif t[0]=='f':
            q=[x.split('/') for x in t[1:]]
            F.append([int(x[0])-1 for x in q]); FT.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q]); G.append(g)
    return np.array(V),np.array(VT),F,FT,np.array(G)
def apply(V,targets):
    V=V.copy()
    for n,w in targets.items():
        for l in gzip.open(f'{D}/targets/{n}.target.gz','rt'):
            if l[0] in '#\n': continue
            t=l.split()
            V[int(t[0])]+=w*np.array([float(x) for x in t[1:4]])
    return V
