// Eight spokes are a separate layer. The orientation persists between adaptations.
const amber='#ffbe47',opal='#f1f3ff',ichor='#1b101e';
function wheel(x,y,rad,angle,pulse=0){
 g.save();g.translate(x,y);g.scale(rad/75,rad/75);
 glow(0,0,133,amber,.29+pulse*.4,90);
 g.scale(1,.58);g.rotate(angle);
 const shine=g.createLinearGradient(0,-70,15,71);
 ['#fff6c7','#ad6509','#fbcf53','#812f00','#fff09d'].forEach((c,i)=>shine.addColorStop(i/4,c));
 function sphere(u,v,r){
  const gr=g.createRadialGradient(u-r*.32,v-r*.47,0,u,v,r);
  for(const [q,c] of [[0,white],[.14,'#fff3b3'],[.48,'#ffbf27'],[.75,'#b25400'],[.96,'#6a2d02'],[1,'#ffdc7b']])gr.addColorStop(q,c);
  circle(u,v,r,gr,'#ffe3a4',1.5)
 }
 for(let j=0;j<8;j++){
  const a=j*TAU/8,xx=cos(a)*76,yy=sin(a)*76;
  line(0,0,xx,yy,'#411f00',9);line(0,0,xx,yy,shine,6);line(0,-2,xx,yy-2,'#ffe599',1.5);
  sphere(xx,yy,12)
 }
 circle(0,0,54,null,'#663900',15);circle(0,0,54,null,shine,11);circle(0,0,60,null,'#ffe894',2);
 sphere(0,0,15);
 if(pulse){circle(0,0,92+(1-pulse)*64,null,alpha(gold,pulse),3);star(52,-27,44*pulse,gold)}
 g.restore()
}
function phaseWheel(d,x,y,r){
 const q=sat(d.spinAge/.48),spin=d.spins*Math.PI*.25-(1-ease(q))*Math.PI*.75;
 wheel(x,y+Math.sin(d.world*3.5)*3,r,spin,1-q)
}
function darkPool(x,y,r,t,height=1){
 g.save();g.translate(x,y);
 glow(0,0,r*1.52,'#090112',.93,r*.34);
 circle(0,0,r,'#05030a', '#b17ae4',1.5,r*.145);
 for(let i=0;i<26;i++){
  const a=i*2.4+t*.7,b=r*(.91+hash(i)*.14),xx=cos(a)*b,yy=sin(a)*b*.13;
  let h=height*(9+71*hash(i+6))*sin(t*3+i*3)**2;
  path([xx-21,yy,xx+12,yy-h,xx+9,yy-3,xx+32,yy+4],'#05030a');
  circle(xx+4,yy-h-18,hash(i)*4,'#04020d')
 }
 for(let i=0;i<6;i++)circle(0,0,r*(.68+i*.085),null,i%2?'#bc86ea9a':'#241235',2,r*(.07+i*.023),0,i*68+t*1.8,i*68+t*1.8+1.35);
 g.restore()
}
function maCel(pose,x,y,d,lit=false){
 const k=pose>11?'makora2':'makora';
 const f=sheets[k][pose%12],z=1.095;
 g.save();g.translate(x,y);g.scale(z*d,z);
 g.drawImage(lit?f.mask:f.cel,-f.anchor,3-f.h);g.restore()
}
function showGeneral(d,t){
 const m=d.m;
 if(!m?.alive){
  if(!d.m&&d.phase===2&&d.spins&&!d.b.y&&!d.practice&&d.state==='play'){
   phaseWheel(d,d.b.x,FLOOR-329,56)
  }return
 }
 let {x,y,pose,a,dir}=m;
 const shadow=a?.kind==='shadow'&&!a.fired&&!d.freeze;
 const tr=shadow?a.t/a.wind:0;
 let appear=smooth(0,.53,m.age);
 if(shadow)appear=tr<.33?1-smooth(.02,.32,tr):smooth(.35,.73,tr);
 let feet=FLOOR-y+(1-appear)*403;
 g.save();
 if(appear>.96&&m.y<25){
  g.save();g.translate(0,FLOOR*1.52);g.scale(1,-.52);
  g.globalAlpha=.109;maCel(pose,x,feet,dir);g.restore()
 }
 if(appear>.93)glow(x,FLOOR,219,'#06030a',.91,36);
 if(m.age<.85||shadow)darkPool(x,FLOOR,204,t,1.44-appear);
 glow(x,feet-178,240,'#ffd465',.21,242);
 g.beginPath();g.rect(x-510,FLOOR-918,1020,922);g.clip();
 if(m.guard&&!shadow)pose=10;
 if(m.flash&&!m.guard&&!m.a)pose=11;
 if(m.immobilized)pose=8;
 if(m.age<.63&&m.age>.43)pose=17;
 if(a?.kind==='tandem'&&m.y>75){
  for(let j=0;j<17;j++){
   const px=x+(hash(j*2)-.5)*248,py=feet-184*hash(j);
   line(px,py,px-dir*117,py+87,alpha(gold,.43),1.8)
  }
 }
 maCel(pose,x,feet,dir);
 if(m.flash||m.breakIn>0){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=m.flash?.4:.22;
  maCel(pose,x,feet,dir,true);g.restore()
 }
 const lean=[38,24,42,74,43,32,48,48,7,39,39,-23,33,33,33,33,34,4,12,27,22,33,9,11][pose];
 const rise=[406,368,371,311,286,373,338,316,385,342,373,391,398,380,378,381,322,411,379,365,397,391,386,382][pose];
 phaseWheel(d,x+dir*lean,feet-rise,73);
 g.restore()
}
function assistTelegraph(d,t){
 const m=d.m,a=m?.a;
 if(!m?.alive||!a||d.freeze)return;
 const v=sat(a.t/a.wind),bright=v>.81?white:gold,k=a.kind;
 g.save();
 if(!a.fired&&(k==='shadow'||k==='tandem')){
  const w=k==='shadow'?164:166;
  if(k==='shadow')darkPool(a.x,FLOOR,w,t,.64+v*.43);
  const grad=g.createLinearGradient(0,FLOOR-300,0,FLOOR);
  grad.addColorStop(0,'#fbb42a00');grad.addColorStop(1,'#ff931754');
  area(a.x-w,FLOOR-300,2*w,301,grad);
  circle(a.x,FLOOR,w,null,bright,3,32);
  const radius=1.83-.83*sat(k==='shadow'?v/.71:v);
  circle(a.x,FLOOR,w*radius,null,white,2,32*radius);
  for(const s of [-1,1]){
   let xx=a.x+s*w;
   path([xx-12,FLOOR-59,xx,FLOOR-40,xx+12,FLOOR-59],bright);
   line(xx,FLOOR-58,xx,FLOOR-190,bright,1.2)
  }
 }else if(!a.fired&&k==='rend'){
  const y=a.y;
  area(0,y-10,2200,20,'#05000caa');line(0,y,2200,y,gold,3);
  for(let side of [-1,1]){
   let dy=side*(111*(1-v)+2);line(0,y+dy,2200,y+dy,alpha(gold,.3+.67*v),2.5);
   star(a.x+side*(595*(1-v)+18),y,14+11*v,gold)
  }
 }else if(!a.fired){
  line(m.x,FLOOR-35,m.x+322*m.dir,FLOOR-35,gold,4)
 }
 if(k==='tandem'&&!a.water&&v>.5){
  const b=d.b,side=a.waterDir||b.dir,Y=b.chest-39;
  line(b.x+105*side,Y,b.x+2205*side,Y+2100*a.waterSlope,'#87dfffaf',2);
  const r=20+21*sat((a.t-a.wind+.22)*1.6);
  glow(b.x+b.dir*95,b.chest-45,r*2,teal,.85);star(b.x+b.dir*95,b.chest-45,r,teal,t*5)
 }
 g.restore()
}
function shadowHands(d){
 const m=d.m;if(!m?.immobilized)return;
 const t=m.a.t-m.a.wind*.71;
 for(let side of [-1,1]){
  const reach=ease(t/.115),h=(side===-1?146:91)*(.2+.8*reach);
  const X=side===-1?105:81;
  g.save();g.translate(d.p.x,FLOOR);g.scale(side*d.p.dir,1);
  glow(X,0,91,ichor,.93,18);
  const rim='#b783e1',shade='#080410',edge='#6e4892';
  // Two asymmetrical ink arms meet the upper arm and the opposite leg.
  const x=46+(1-reach)*35;
  const ink=g.createLinearGradient(x-4,-h,X+39,-h);
  ink.addColorStop(0,'#170c29');ink.addColorStop(.65,shade);ink.addColorStop(1,'#301944');
  g.beginPath();g.moveTo(X+55,2);
  g.bezierCurveTo(X+7,-h*.16,X+21,-h*.76,x+25,-h+1);
  g.lineTo(x-3,-h+16);
  g.bezierCurveTo(X+2,-h*.55,X-21,-h*.13,X-56,3);
  g.fillStyle=ink;g.fill();g.strokeStyle=rim;g.lineWidth=1.7;g.stroke();
  for(let i=0;i<14;i++){
   const xx=X-46+hash(i+8)*101,h1=(22+38*hash(i+24))*sin(i+t*12)**2;
   path([xx-27,2,xx-4,-h1*.32,xx+5,-h1,xx+8,-13,xx+19,4],shade);
   circle(xx+10,-h1-14,1+hash(i*9)*3.5,shade)
  }
  g.translate(x,-h);g.rotate(side===-1?-.27:.13);
  path([22,24,8,18,-6,14,-14,-7,-12,-21,-7,-24,1,-10,12,-16,25,-5,35,14],ink,edge,1.3);
  for(let f=0;f<4;f++){
   let yy=-14+f*9,tip=[-25,-31,-27,-20][f]+8*(1-reach);
   path([24,yy-1,9,yy-7,tip+9,yy-4,tip,yy+6,tip+1,yy+12,tip+11,yy+4,8,yy+3,25,yy+10],shade,edge,1.3);
   line(tip+8,yy-3,tip+3,yy+2,rim,1.6);
   line(7,yy-6,12,yy-5,'#e1b6ff',1.2)
  }
  g.restore()
 }
}
function tenHUD(d){
 const m=d.m;
 if(d.wound){
  panel(45,134,295,43,'#3f0f18eb','#ff7777');
  text('右臂负伤　'+d.wound.toFixed(1)+'s',193,155,21,'#ffb9ad')
 }
 if(!m?.alive){
  if(!m&&d.phase===2&&!d.practice){
   panel(1035,141,287,40,'#24131be0','#db9e4b');
   text('无下限适应　'+d.spins+' / 4',1178,161,20,gold);
  }
  return
 }
 panel(1060,137,316,76,'#100e18ed','#d3a154');
 text('魔虚罗',1087,161,24,gold,'left',SERIF,900);
 text(Math.ceil(m.hp)+' / '+m.max,1348,161,17,white,'right','Arial',700);
 area(1082,181,261,7,'#604130');area(1082,181,261*sat(m.hp/m.max),7,gold);
 text('无下限、苍已适应　　赫 '+m.red+'/3',1211,201,16,'#f9e6bb');
 const w=m.warn;
 if(w&&!d.freeze){
  panel(546,151,467,72,'#171218f2',gold);
  text(w.name,779,172,25,gold,'center',SERIF,900);
  text(w.hint,779,203,18,white);
  line(546,223,546+451*sat(w.t),223,gold,5)
 }
}


function tenEffects(e,t,z){
 const v=1-z;
 if(e.type==='wheel'){
  glow(0,0,166,gold,v*.5);star(15,4,v*54,gold,t*4)
 }
 if(e.type==='dissolve'){
  g.save();g.beginPath();g.rect(-325,-462,650,470*v);g.clip();
  g.globalAlpha*=v*.7;maCel(e.pose,0,0,e.dir);g.restore();
  for(let i=0;i<160;i++){
   let xx=(hash(i)-.5)*(260+460*z),yy=-hash(i+789)*318-z*(120+238*hash(i*43));
   g.save();g.translate(xx,yy);g.rotate(i+10*z);
   const r=(1+hash(i*12)*13)*v;
   path([-r,0,0,-r*.7,r*1.8,0,0,r*.5],i%4?'#0e0713':gold);
   g.restore()
  }
 }
 if(e.type==='pierce'){
  g.scale(e.dir,1);
  const l=2110;
  g.transform(1,e.slope,0,1,0,0);
  glow(l/2,0,l,teal,v,64);
  for(const side of [-1,1]){
   path([0,0,215,side*18*v,l,side*4,l,0],'#01b8eeef');
   for(let i=0;i<34;i++){
    const xx=l*hash(i)+z*414,yy=side*(11+z*73*hash(i*55));
    line(xx,yy,xx-70,yy*v,teal,hash(i*2)*4)
   }
  }
  line(0,0,l,0,white,8*v);star(0,0,87*v,teal)
 }
 if(e.type==='smoke'){
  for(let j=0;j<30;j++){
   const xx=(hash(j)-.5)*(330+380*z),yy=-z*105+(hash(j*6)-.5)*191;
   glow(xx,yy,90+83*z,'#e4e0de',.18*v)
  }
 }
 if(e.type==='exterminate'){
  g.scale(e.dir,1);
  const overhead=e.kind==='shadow'||e.kind==='tandem';
  const len=overhead?348:385;
  g.translate(5,-49);g.rotate(overhead?-.84+ease(z)*.91:-.19);
  if(e.kind==='fist'){star(228,40,95*v,gold);return}
  for(let i=0;i<6;i++){
   const k=i*7,hh=12+64*v;
   g.beginPath();g.moveTo(-18,-173+k);g.quadraticCurveTo(len+113,-112+k,len-48,242+k);
   g.quadraticCurveTo(len+99-hh,-126+k,-18,-173+k);
   g.fillStyle=i===0?'#120e19':i===3?white:alpha(gold,.59);g.fill()
  }
  star(277,115,63*v,gold)
 }
 if(e.type==='rend'){
  const R=1480;
  glow(0,0,1850,amber,v,99);
  path([-2200,0,-110,-19*v,R*1.5,0,-85,20*v],ichor,white,2);
  line(-2200,0,2200,0,white,6*v);
  for(let i=0;i<101;i++){
   let x=(hash(i)-.5)*2810,y=(hash(i+500)-.5)*460*ease(z);
   path([x,y,x+12,y+9,x+hash(i*25)*90,y-3],i%3?'#100913':white,gold,.5)
  }
 }
 if(e.type==='shatter'){
  for(let i=0;i<62;i++){
   g.rotate(2.41);let r=53+(140+hash(i)*810)*ease(z);
   path([r-91,0,r+33,61,r+29,-27],i%2?'#0a2356bc':'#57cefd5a',white,1.5);
   if(i%4===0)line(0,0,r,0,'#b3eaffb3',2)
  }
 }
 if(e.type==='nova'){
  const wave=sat((z-.18)*1.6);
  if(z<.39){
   for(let s of [-1,1])orb(s*157*(1-ease(z*3)),0,46,s<0?blue:red,t*4)
  }
  if(wave>0){
   g.save();g.globalCompositeOperation='lighter';
   glow(0,0,970,purple,v*.75);
   for(let j=0;j<34;j++){
    g.rotate(2.4);
    const scale=(.6+hash(j)*.66)*ease(wave);
    path([0,-23,1440*scale,0,0,33],j%4?'#6216d24d':'#b756ff73');
    if(j%3===0)riftRay(980*scale,12*v,Math.floor(z*18)+j)
   }
   g.restore();
   const r=1090*ease(wave);
   circle(0,0,r,null,purple,25*v);circle(0,0,r*.98,null,white,4);
   orb(0,0,190*sin(Math.PI*wave)**.7,purple,t)
  }
 }
}
function tenCinema(c,d){
 const summon=c.name==='summon',s=c.t/c.life,fade=smooth(0,.12,s)*(1-smooth(.9,1,s));
 const art=summon?img.summon:img.rend;
 const x=summon?1353:289;
 g.save();g.globalAlpha=fade;
 area(0,0,W,H,'#05020b');
 const k=1.085-.085*ease(s*2);
 g.drawImage(art,(1-k)*800,(1-k)*450,W*k,H*k);
 glow(x,450,445,'#040308',.76,384);
 g.globalAlpha*=smooth(.07,.21,s);
 const y=summon?447:396;
 for(let j=0;j<36;j++){
  let u=hash(j)*W,v=hash(j*31)*H-s*132;
  line(u,v,u+6,v-10,alpha(gold,hash(j*11)),2.7)
 }
 text(summon?'十  种  影  法  术':'无 下 限　再 适 应',x,y-89,29,gold,'center',SERIF,900,5);
 const len=165*ease(s*4);
 line(x-len,y-50,x+len,y-50,gold,2.4);
 text(summon?'魔虚罗':'空间飞斩',x,y+27,summon?110:89,white,'center',SERIF,900,7);
 text(summon?'八握剑异戒神将':'跳跃或瞬移躲避',x,y+122,25,gold,'center',SERIF,700,5);
 if(summon)star(904,120,47+sin(18*s)*20,amber,s*1.8);
 else glow(800,631,1220,white,.88,19);
 g.restore()
}


function airborne(d,t){
 const {x,dir,t:a}=d.convergence;
 const y=FLOOR-534,u=sat(a/1.4);
 g.save();
 const r=43+5*sin(t*9),redX=x-dir*312*(1-u),redY=y+130*(1-u)-151*sin(u*Math.PI);
 if(a>.86&&a<1.19){
  const start=d.b.x-dir*120,sy=d.b.chest-35;
  const f=sat((a-.86)/.15);
  const end=mix(start,x,f),ey=mix(sy,y,f);
  line(start,sy,end,ey,teal,9);line(start,sy,end,ey,white,3);
  for(let j=0;j<17;j++){
   let v=hash(j)*f;circle(mix(start,x,v),mix(sy,y,v)+sin(j)*11,2.7,white)
  }
 }
 if(a>.33&&a<.82){
  g.globalCompositeOperation='lighter';
  for(let j=0;j<21;j++){
   const yy=d.p.chest+sin(j*88)*93,X=d.p.x-dir*hash(j+321)*234;
   line(X,yy, X-144*dir, yy+64,alpha(teal,hash(j)),2.6)
  }
  g.globalCompositeOperation='source-over'
 }
 orb(x,y,r,blue,t,true);orb(redX,redY,36,red,t);
 if(u>.82)glow(x,y,330*smooth(.82,1,u),purple,.94);
 g.restore()
}
function skyCaption(d){
 const t=d.convergence.t;
 shade(0,189,'#00030adc','#01020e00');shade(722,900,'#03041100','#02020ce6');
 text(t<.65?'魔虚罗  ·  截击「苍」':t<1.06?'五条悟  ·  借力抢攻':'虚式  ·  无限制的「茈」',800,792,42,white,'center',SERIF,900,5);
 line(586,839,1014,839,t<.65?gold:t<1.06?teal:purple,3)
}
function splitScene(fx){
 if(!effects)return;
 const cut=fx.list.find(e=>e.type==='rend'||e.type==='slice'&&e.big);
 if(!cut)return;
 const phase=cut.t/cut.life,offset=sin(Math.PI*phase)*34;
 g.save();g.beginPath();g.rect(-500,-600,3400,600+cut.y);g.clip();
 const tr=g.getTransform();
 const x=-tr.e/tr.a,y=-tr.f/tr.d;
 g.drawImage(canvas,x+cut.dir*offset,y,canvas.width/tr.a,canvas.height/tr.d);
 g.restore()
}
