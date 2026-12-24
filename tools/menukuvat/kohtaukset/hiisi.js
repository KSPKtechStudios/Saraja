// Hiisi aarnimetsässä: soihdunkantaja torjuu iskua
S.tyhja(); S.siemen(21); S.saa({fog:1.0,mist:.35,cloud:.05}); g.sky.t=0.9; g.sky.day=4; const px=1113.7,pz=295.6; S.pelaaja(px,pz,0); S.lataa(px,pz);
S.tavara('puumiekka','soihtu'); const T=g.world.terrain, H=(x,z)=>T.height(x,z);
const f=Math.PI/2+.15; S.asento(px,pz,f,{ennen:74,suojaa:1,n:12}); S.pelaaja(px,pz,f);
while(g.hiisi.list.length){const h=g.hiisi.list.pop();g.scene.remove(h.group);}
const hx=px+2.9,hz=pz-.55; S.hiisi(hx,hz,-Math.PI/2+.12,'Attack_Slam',.30,{koko:1.42,silmat:3}); while(g.hiisi.list.length>1){const h=g.hiisi.list.shift();g.scene.remove(h.group);}
const P=[px-2.9,H(px-2.9,pz-1.0)+.55,pz-1.0], K=[px+1.2,H(px,pz)+1.95,pz-1.55];
S.raivaa(i=>S.TYPES[i.type]?.tree&&i.x>hx+2&&i.x<hx+22&&Math.abs(i.z-hz-3)<4.5); S.kaista(P,[px+30,0,pz+2],2.6,10); S.raivaa(i=>S.TYPES[i.type]?.tree&&Math.hypot(i.x-P[0],i.z-P[2])<7&&i.z<P[2]+1); S.niita(P[0]+1,P[2]+.6,2.0); S.niita(px+.3,pz,1.5);
S.valo('piste',0xff7a28,30,[px+1.2,H(px,pz)+2.1,pz-.9],{d:14});
S.valo('kohde',0x86aaff,900,[hx+10,H(px,pz)+12,hz+4],{K:[hx,H(hx,hz)+2.2,hz],kulma:.34,d:44});
S.hahmot=[[g.hiisi.list[0].group],[g.player.model.root]]; S.taivas(s=>{ s.hemi.intensity*=2.6; }); g.exposure=1.35; S.kamera(P,K,50);
return {torch:g.player.torchL,n:g.hiisi.list.length,bl:g.player.blocking};
