// Salama iskee Ukon seitaan
S.tyhja(); S.siemen(61); S.saa({fog:.8,mist:.15,cloud:.9,rain:.8,wind:.35,gust:2}); g.sky.t=0.9; g.sky.day=3; const T=g.world.terrain,H=(x,z)=>T.height(x,z), s=g.world.seitas[0];
S.pelaaja(s.x,s.z,Math.PI/2); S.lataa(s.x,s.z,{suunta:Math.PI/2,R:15,keila:.8});
S.raivaa(i=>S.TYPES[i.type]?.tree&&Math.hypot(i.x-s.x,i.z-s.z)<20||S.TYPES[i.type]?.tree&&i.x>s.x&&i.x<s.x+75&&Math.abs(i.z-s.z)<(i.x-s.x)*.42+6);
const P=[s.x-8.5,H(s.x-8.5,s.z-2.6)+.6,s.z-2.6]; S.kaista(P,[s.x+60,0,s.z-2],2.5,16); S.niita(P[0]+1.4,P[2],2.4);
const x=s.x-2.4,z=s.z-3.0,f=Math.PI/2+.75; S.tavara('kivikirves'); S.siemen(3); S.asento(x,z,f,{ennen:40,lyo:1,n:9}); S.pelaaja(x,z,f); S.niita(x,z,1.6);
S.siemen(6); S.salama([s.x+14,s.y+60,s.z-3],[s.x,s.y+2.5,s.z],{haarat:.1,pituus:.8,r:.05,kirkkaus:7}).userData.salama=1;
S.siemen(4); S.salama([s.x+260,s.y+190,s.z-30],[s.x+250,s.y-5,s.z-75],{r:.5,kirkkaus:2.2,tasot:6,haarat:.22,pituus:5}).userData.salama=1;
for(const c of s.group.children) if(c.material===s.runeMat) c.visible=false;   // riimut uppoavat osin kiveen
s.group.position.y-=.5;   // kivi syvemmälle rinteeseen, ettei se näytä leijuvan
S.valo('piste',0xa8c0ff,85,[s.x+.6,s.y+3.4,s.z-.9],{d:60}).userData.salama=1; S.eiPylvasta=1;
S.valo('kohde',0x9db8ff,90,[P[0]-1,P[1]+4,P[2]+5],{K:[s.x,s.y+1,s.z],kulma:.5,d:40});
S.taivas(q=>{ q.uniforms.hor.value.setRGB(.13,.15,.27); q.uniforms.top.value.setRGB(.022,.024,.06); q.fogColor.setRGB(.085,.10,.17); q.hemi.color.setRGB(.6,.7,1); q.hemi.intensity*=2.4; });
S.hahmot=[[g.player.model.root,s.group]]; g.exposure=1.2; S.kamera(P,[s.x,s.y+2.9,s.z-4.4],52);
return {sw:g.player.swingT,n:g.world.chunks.size,beam:!!s.beam};
