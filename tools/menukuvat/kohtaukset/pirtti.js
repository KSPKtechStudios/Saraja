// Hirsipirtti järven rannalla sinisen hetken aikaan
S.tyhja(); S.siemen(41); S.saa({fog:.55,mist:.22,cloud:.06}); g.sky.t=0.785; g.sky.day=3; const rx=444,rz=-505,T=g.world.terrain,H=(x,z)=>T.height(x,z);
const ox=rx+12, oz=rz-3, y0=1.55; S.pelaaja(ox-6,oz+6,-Math.PI/2); S.lataa(ox,oz,{suunta:-Math.PI/2,R:16,keila:.85});
const A=(id,x,y,z,r=0,o=false)=>g.builds.add(id,ox+x,y0+y,oz+z,r,o,false);
S.raivaa(i=>Math.hypot(i.x-ox,i.z-oz)<11);
for(const z of [-2,0,2])for(const x of [-1,1]){ for(const k of [-.2,-.4,-.6])A('kivilattia',x,k,z); A('lattia',x,0,z); }
const w=.2; for(const z of [-2,0,2]){ A('seina',-2,w,z,90); A(z?'ikkuna':'seina',2,w,z,90);}
A('seina',-1,w,-3); A('seina',1,w,-3); A('ovi',1,w,3,0,true); A('ikkuna',-1,w,3);

for(const z of [-2,0,2]){ A('katto',-1,w+2,z,90); A('katto',1,w+2,z,270); }
// päätykolmiot ja nurkkien hirrenpäät samoista hirsistä
const hirsi=(x,y,z,r,sx,sy=1)=>{ const o=g.builds.build('palkki'); o.position.set(ox+x,y0+w+y,oz+z); o.rotation.y=r; o.scale.set(sx,sy,1); o.traverse(m=>{m.castShadow=m.receiveShadow=true}); S.osa(o); };
for(const s of [-3,3])for(let i=0;i<4;i++)hirsi(0,2+i*.25,s,0,[1.72,1.27,.82,.36][i]);
for(const [x,z] of [[-2,-3],[2,-3],[-2,3],[2,3]])for(let i=0;i<4;i++){ hirsi(x+Math.sign(x)*.2,i*.5+.02,z,0,.2,.9); hirsi(x,i*.5+.26,z+Math.sign(z)*.2,Math.PI/2,.2,.9); }
for(const x of [-1.45,1.45])hirsi(x*.0,3.1,0,Math.PI/2,3.35,.6);
 

A('tyopenkki',2.9,H(ox+2.7,oz-.2)-y0+.1,-.0,90); A('arkku',-2.75,H(ox-2.75,oz+2.2)-y0+.1,2.2,90);
for(const [x,z] of [[4.2,7.6],[5.2,-4.6]]){}
for(let i=0;i<4;i++)A('aita',-6.4-i*2,H(ox-6.4-i*2,oz-1)-y0,-1.2,0);
const fx=ox+.7,fz=oz+5.6; g.campfires.add(fx,fz);
S.tavara('kivikirves'); S.asento(fx-1.5,fz-.5,Math.PI*.62,{ennen:150});
for(let i=0;i<130;i++){ if(i%3===0)g.campfires.puff(ox+(Math.random()-.5)*.3,y0+3.5,oz-1+(Math.random()-.5)*.5,'fire'); S.askel(1); }
S.pelaaja(fx-1.5,fz-.5,-Math.PI*.42); S.askel(12,1/30,()=>S.pelaaja(fx-1.5,fz-.5,-Math.PI*.42));
S.niita(ox,oz,2.6);S.niita(ox,oz+1.4,2);S.niita(ox,oz-1.4,2);S.niita(fx,fz,1.6);
for(const [x,z,v] of [[.4,1.6,14],[.4,-1.6,14]])S.valo('piste',0xffc890,v,[ox+x,y0+1.5,oz+z],{d:9});
S.valo('piste',0xffb060,4,[ox+1.2,y0+1.3,oz+4.1],{d:7});
const c=[ox+7.2,H(ox+7.2,oz+10.6)+.75,oz+10.6]; S.raivaa(i=>i.x<c[0]+2&&i.x>ox-40&&Math.abs(i.z-oz-6)<16&&S.TYPES[i.type]?.tree); S.niita(c[0]-1.5,c[2]-.6,3); S.kamera(c,[ox-3.4,3.95,oz+4.0],50); g.exposure=1.45;
S.hahmot=[[g.player.model.root]]; S.linnunrata=0; S.lisat={savut:[[ox,y0+3.45,oz-1]]};
S.taivas(s=>{ s.uniforms.hor.value.setRGB(.085,.075,.13); s.uniforms.top.value.setRGB(.010,.016,.05); s.fogColor.setRGB(.085,.065,.09); s.hemi.color.setRGB(.55,.68,1); s.hemi.intensity*=1.5; s.sun.intensity*=.3; });
return {H:H(c[0],c[2]),lintu:1};
