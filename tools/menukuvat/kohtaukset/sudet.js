// Susilauma saartaa nuotion täysikuulla
S.tyhja(); S.siemen(51); S.saa({fog:.8,mist:.18,cloud:.18}); g.sky.t=0.815; g.sky.day=4; const T=g.world.terrain,H=(x,z)=>T.height(x,z);
let b=null; for(let i=0;i<2500;i++){ const x=-480+(Math.random()-.5)*260,z=-470+(Math.random()-.5)*260,h=H(x,z); if(h<3)continue; const n=T.normal(x,z).y; if(n<.94)continue; let m=0; for(const r of [8,16,30,60])m+=h-H(x+r,z+r*.35); let e=0; for(let q=0;q<8;q++)for(const r of [3,6,9])e+=T.normal(x+Math.cos(q*.785)*r,z+Math.sin(q*.785)*r).y<.93?1:0; const v=m*.5+n*20-e*9; if(!b||v>b[0])b=[v,x,z,h]; }
const [v,x,z]=b; S.pelaaja(x,z,0); S.lataa(x,z,{suunta:1.35,R:15,keila:.75}); S.askel(2); window.wp=[x,z];
const sd=g.sky.sunDir; S.raivaa(i=>Math.hypot(i.x-x,i.z-z)<9);
const md=[-sd.x,-sd.y,-sd.z];
S.tavara('keihas');  const F=(()=>{const L=Math.hypot(sd.x,sd.z),a=-1.0,s=-1.25;return [x-sd.x/L*a+sd.z/L*s,z-sd.z/L*a-sd.x/L*s]})(); g.campfires.add(F[0],F[1]); const kf=Math.atan2(F[0]-x,F[1]-z)-.25; S.asento(x,z,kf,{ennen:96,suojaa:1,n:14}); S.pelaaja(x,z,kf);
const L=Math.hypot(md[0],md[2]),ux=md[0]/L,uz=md[2]/L; const P=[x-ux*7.5-uz*1.2,0,z-uz*7.5+ux*1.2]; P[1]=H(P[0],P[2])+.75;
const p=(a,s)=>[x+ux*a-uz*s,z+uz*a+ux*s];   // a = poispäin kamerasta, s = oikealle
const kohti=(q)=>Math.atan2(x-q[0],z-q[1]);
for(const [a,s,n,t] of [[-3.9,1.25,'Snarl',.4],[-1.0,-4.4,'Walk',.3],[3.0,-4.75,'Snarl',.5]]){ const q=p(a,s); S.susi(q[0],q[1],kohti(q),n,t,{silmat:2.2,koko:1.22}); }
S.valo('kohde',0x8fb0ff,1300,[x+ux*16-uz*3,H(x,z)+12,z+uz*16+ux*3],{K:[x,H(x,z)+.8,z],kulma:.55,d:60});
S.kaista(P,[x+ux*60,0,z+uz*60],2.5,22); S.niita(P[0]+ux,P[2]+uz,2.4); S.niita(x,z,2); S.raivaa(i=>S.TYPES[i.type]?.tree&&Math.hypot(i.x-x,i.z-z)<17);
S.hahmot=[g.wolves.list.map(w=>w.group),[g.player.model.root]]; S.linnunrata=0; S.eiPylvasta=1;
// kuu on taivaalla hieman valon suuntaa alempana ja oikeammalla, jotta kuvan selite ei jää sen päälle
S.taivas(s=>{ s.uniforms.sunDir.value.set(-0.9249,-0.2757,0.2620); s.hemi.intensity*=1.5; s.uniforms.mPhase.value=.5; s.uniforms.top.value.setRGB(.008,.014,.042); s.uniforms.hor.value.setRGB(.035,.062,.13); s.fogColor.setRGB(.05,.08,.15); }); g.exposure=1.3; const K=p(0,-3.2); S.kamera(P,[K[0],H(x,z)+1.9,K[1]],50);
return {b,md,w:g.wolves.list.length};
