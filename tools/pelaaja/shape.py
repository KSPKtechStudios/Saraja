from fit import *; from glbout import *
def both(n,v): return {n.replace('*','l'):v,n.replace('*','r'):v}
TG={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-maxmuscle-averageweight':.9,'macrodetails/universal-male-young-averagemuscle-averageweight':.1,
 'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions':.5,
 # vartalo
 'torso/torso-muscle-pectoral-incr':.45,'torso/torso-muscle-dorsi-incr':.35,'torso/torso-vshape-incr':.15,'stomach/stomach-tone-incr':.5,
 **both('arms/*-upperarm-muscle-incr',.55),**both('arms/*-upperarm-shoulder-muscle-incr',.5),**both('arms/*-lowerarm-muscle-incr',.6),
 **both('legs/*-upperleg-muscle-incr',.3),**both('legs/*-lowerleg-muscle-incr',.45),
 'neck/neck-scale-horiz-incr':.45,'neck/neck-scale-depth-incr':.3,
 # kasvot
 'head/head-oval':.25,'head/head-rectangular':.12,'head/head-age-incr':.22,'head/head-fat-decr':.12,'head/head-scale-vert-incr':.12,'head/head-back-scale-depth-incr':.1,
 'chin/chin-width-incr':.28,'chin/chin-bones-incr':.4,'chin/chin-prominent-incr':.25,'chin/chin-height-incr':.1,'chin/chin-cleft-incr':.2,
 **both('cheek/*-cheek-bones-incr',.45),**both('cheek/*-cheek-volume-decr',.15),
 'eyebrows/eyebrows-trans-forward':.22,'eyebrows/eyebrows-trans-down':.18,
 **both('eyes/*-eye-height2-incr',.25),**both('eyes/*-eye-scale-incr',.2),
 'nose/nose-scale-horiz-incr':.18,'nose/nose-hump-incr':.25,'nose/nose-width2-incr':.2,'nose/nose-scale-depth-decr':.12,
 'mouth/mouth-scale-horiz-incr':.12,'mouth/mouth-laugh-lines-in':.2,'mouth/mouth-lowerlip-volume-incr':.1,
 **both('ears/*-ear-scale-incr',.1),**both('ears/*-ear-wing-decr',.25),
 **both('hands/*-hand-fingers-diameter-incr',.5),
}
TOR=([0,.85,.994,1.226,1.40,1.485,1.56,1.62,1.75],[-.05,.80,.944,1.19,1.40,1.500,1.567,1.620,1.75],[0,0,0,-.012,-.03,-.04,-.045,-.05,-.05],[1,1,1,1.0,1.03,1.05,1.0,1,1])
RAD={'upperarm':1.1,'lowerarm':1.18,'hand':1.2,'finger':1.45,'thigh':1.05,'calf':1.12,'foot':1.1}
def build(TG=TG):
    V,VT,F,FT,G=mh.load_obj(); C=cubes(F,G); r,w=mhrig(); names,N=nathan()
    W=mh.apply(V,TG); b=np.arange(13380); s=1.869/(W[b,1].max()-W[b,1].min()); W=W*s; W[:,1]-=W[b,1].min()+.013
    keys,M=fullweights(13380,w)
    # silmät mukaan: silmämunan pisteet pään painolla
    eye=sorted({i for f,g in zip(F,G) if g in('helper-l-eye','helper-r-eye') for i in f}); 
    M2=np.zeros((len(W),len(keys))); M2[:13380]=M; M2[eye,keys.index('head')]=1
    P=retarget(W,C,r,M2,keys,N,RAD,TOR,1.07)
    return dict(V=V,VT=VT,F=F,FT=FT,G=G,W=W,P=P,M=M2,keys=keys,names=names,N=N,eye=eye,C=C)
def tri(quads): quads=np.array(quads); return np.concatenate([quads[:,[0,1,2]],quads[:,[0,2,3]]])
