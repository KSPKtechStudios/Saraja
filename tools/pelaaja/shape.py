from fit import *; from glbout import *
def both(n,v): return {n.replace('*','l'):v,n.replace('*','r'):v}
TG={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-maxmuscle-averageweight':0.72,'macrodetails/universal-male-young-maxmuscle-maxweight':0.28,
 'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions':.6,
 # vartalo: roteva, leveä rinta ja selkä, tukeva keskivartalo
 'torso/torso-muscle-pectoral-incr':0.35,'torso/torso-muscle-dorsi-incr':0.45,'torso/torso-vshape-incr':.25,'stomach/stomach-tone-incr':.6,
 'torso/torso-scale-depth-incr':0.0,'torso/measure-shoulder-dist-incr':0.0,
 **both('arms/*-upperarm-muscle-incr',0.5),**both('arms/*-upperarm-shoulder-muscle-incr',0.45),**both('arms/*-lowerarm-muscle-incr',0.6),
 **both('legs/*-upperleg-muscle-incr',0.4),**both('legs/*-lowerleg-muscle-decr',0.1),
 'neck/neck-scale-horiz-incr':.6,'neck/neck-scale-depth-incr':.45,
 # kasvot: leveä leuka ja poskipäät, matala otsa
 'head/head-oval':.12,'head/head-age-incr':.1,'head/head-scale-horiz-decr':0.45,'head/head-scale-vert-incr':.12,'head/head-scale-depth-decr':.2,
 'forehead/forehead-scale-vert-decr':0.2,'forehead/forehead-trans-backward':.15,
 'chin/chin-width-decr':0.1,'chin/chin-bones-incr':.2,'chin/chin-prominent-incr':.35,'chin/chin-height-incr':0.2,'chin/chin-cleft-incr':.2,
 **both('cheek/*-cheek-bones-incr',.4),
 'eyebrows/eyebrows-trans-forward':.4,'eyebrows/eyebrows-trans-down':0.25,
 **both('eyes/*-eye-scale-incr',.15),
 'nose/nose-scale-horiz-incr':.3,'nose/nose-hump-incr':.25,'nose/nose-width2-incr':.3,'nose/nose-scale-depth-decr':.05,
 'mouth/mouth-scale-horiz-incr':.25,'mouth/mouth-laugh-lines-in':.2,
 **both('ears/*-ear-scale-incr',.05),**both('ears/*-ear-wing-decr',.3),
 **both('hands/*-hand-fingers-diameter-incr',.6),
}
# korkeus -> korkeus luurangossa, syvyyssiirto, leveys- ja syvyyskerroin
TOR=([0,.85,.994,1.226,1.40,1.485,1.56,1.62,1.75],[-.05,.80,.944,1.19,1.40,1.503,1.570,1.620,1.744],[0,0,0,-.006,-.014,-.022,-.035,-.04,-.04],[1,1,1,1.03,1.05,1.05,1.0,1,1],[1,1.02,1.03,1.0,.92,.86,.92,1,1])
PAA=1.06      # pään koko
RAD={'upperarm':1.13,'lowerarm':1.2,'hand':1.22,'finger':1.45,'thigh':1.09,'calf':1.0,'foot':1.12}
def build(TG=TG):
    V,VT,F,FT,G=mh.load_obj(); C=cubes(F,G); r,w=mhrig(); names,N=nathan()
    W=mh.apply(V,TG); b=np.arange(13380); s=1.869/(W[b,1].max()-W[b,1].min()); W=W*s; W[:,1]-=W[b,1].min()+.013
    keys,M=fullweights(13380,w)
    # silmät mukaan: silmämunan pisteet pään painolla
    eye=sorted({i for f,g in zip(F,G) if g in('helper-l-eye','helper-r-eye') for i in f}); 
    M2=np.zeros((len(W),len(keys))); M2[:13380]=M; M2[eye,keys.index('head')]=1
    P=retarget(W,C,r,M2,keys,N,RAD,TOR,PAA)
    return dict(V=V,VT=VT,F=F,FT=FT,G=G,W=W,P=P,M=M2,keys=keys,names=names,N=N,eye=eye,C=C)
def tri(quads): quads=np.array(quads); return np.concatenate([quads[:,[0,1,2]],quads[:,[0,2,3]]])
