// Maailmanpylväs ja revontulet järven yli, soihtu kädessä kivellä
S.tyhja(); S.siemen(31); S.saa({fog:.3,mist:.03,cloud:.1}); g.sky.t=0.97; g.sky.day=3;
const x=208,z=-368; S.lataa(x,z,{suunta:Math.PI,R:18,keila:.8}); S.tavara('soihtu');
S.raivaa(i=>S.TYPES[i.type]?.tree&&i.z>z-6&&i.z<z+16&&i.x<x+16&&i.x>x-26);
const P=[x-1,1.15,z-1.5]; S.asento(x+2,z+6,Math.PI-.45,{ennen:60,n:0}); g.sky.startAurora(1,300); g.sky.aur.t=60; S.askel(3,1/30,()=>S.pelaaja(x+2,z+6,Math.PI-.45));
const kx=x+1.7,kz=z-7.2, k=S.malli('rantakivi',kx,-.75,kz,2.6,.6); const bb=new THREE.Box3().setFromObject(k), hy=bb.max.y;
const r=g.player.model.root.position; S.nosta(kx-r.x,hy-.05-r.y,kz-r.z);
S.niita(P[0],P[2],4);
S.hahmot=[[g.player.model.root],[k]]; S.linnunrata=0; S.taivas(s=>{ s.hemi.intensity*=2.8; }); g.exposure=1.75; S.kamera(P,[x-4.4,P[1]+4.6,z-20],56);
return {n:S.kaukana,bb,maa:S.maa(P[0],P[2]),kmaa:S.maa(kx,kz)};
