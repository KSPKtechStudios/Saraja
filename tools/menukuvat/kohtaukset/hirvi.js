// Hirvi järvessä auringonnousua vasten, kurkiaura taivaalla
S.tyhja(); S.siemen(11);
const mx=112.5,mz=-552; S.pelaaja(80,-540,1); S.saa({fog:.42,mist:.14,cloud:.10}); g.sky.t=0.2595;
S.lataa(mx,mz,{suunta:1.3,R:17,keila:.75}); S.askel(8);
const sd=g.sky.sunDir, L=Math.hypot(sd.x,sd.z), ux=sd.x/L, uz=sd.z/L, d=8.2;
const P=[mx-ux*d,0,mz-uz*d]; P[1]=Math.max(S.maa(P[0],P[2])+0.75,0.75);
S.kaista([P[0]-1,0,P[2]],[mx+ux*60,0,mz+uz*60],6,26); S.raivaa(i=>Math.hypot(i.x-P[0],i.z-P[2])<4);
g.player.model.root.visible=false;
S.elain('hirvi',mx,mz,Math.atan2(uz,-ux)+0.42,{sarvet:1,tila:'alert',katse:[mx+uz*30-ux*14,mz-ux*30-uz*14],koko:1.42});
S.taivas(s=>{ s.uniforms.hor.value.setRGB(.80,.30,.10); s.uniforms.top.value.setRGB(.08,.09,.25); s.fogColor.setRGB(.42,.22,.19); s.fogSun.setRGB(1.2,.5,.16); });
g.exposure=0.74; S.valo('kohde',0xff8a3a,240,[mx+ux*9,5.0,mz+uz*9],{K:[mx,1.6,mz],kulma:.5,d:30});
const s=3.4; S.kamera(P,[mx+uz*s,2.15,mz-ux*s],46);
S.niita(P[0]+ux*1.5,P[2]+uz*1.5,5); const f=S.linnut('kurki','aura',[mx+ux*90+uz*17,31,mz+uz*90-ux*17],Math.atan2(uz,-ux)+.35,9); Object.assign(f,{age:20,life:200,fade:1,turn:0,turnT:99}); S.askel(20); f.age=20; return [S.kaukana,f&&f.kind,f&&f.birds.length,Object.keys(f||{}).join()];
