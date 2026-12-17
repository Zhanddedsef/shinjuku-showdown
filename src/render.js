'use strict';
const TAU=2*Math.PI, {sin,cos,abs,sqrt}=Math,rand=Math.random;
const SERIF='"Noto Serif SC","Songti SC",STSong,SimSun,serif',SANS='"Microsoft YaHei","PingFang SC",sans-serif';
const img={},sheets={};
const canvas=document.getElementById('stage'),g=canvas.getContext('2d',{alpha:false});
const smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const alpha=(col,a)=>col+Math.round(sat(a)*255).toString(16).padStart(2,'0');
function area(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function path(pts,fill,stroke,w=1,close=true){
 g.beginPath();g.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
 if(close)g.closePath();
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
function line(x,y,X,Y,col,w=1){path([x,y,X,Y],null,col,w,false)}
function circle(x,y,r,fill,stroke,w=1,ry=r,rot=0,start=0,end=TAU){
 if(r<=0||ry<=0)return;
 g.beginPath();g.ellipse(x,y,r,ry,rot,start,end);
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function text(str,x,y,size,col=white,align='center',face=SANS,weight=700,shadow=0){
 g.font=weight+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;
 if(shadow){g.lineWidth=shadow;g.lineJoin='round';g.strokeStyle='#030813d0';g.strokeText(str,x,y)}
 g.fillText(str,x,y)
}
function shade(y,Y,a,b){let grad=g.createLinearGradient(0,y,0,Y);grad.addColorStop(0,a);grad.addColorStop(1,b);area(0,y,W,Y-y,grad)}
const haloCache=new Map();
function glow(x,y,r,col,op=.8,h=r){
 if(!r||r<=0||h<=0||op<=0)return;
 let sprite=haloCache.get(col);
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=sprite.height=192;
  const c=sprite.getContext('2d'),gr=c.createRadialGradient(96,96,0,96,96,96);
  for(const [k,n] of [[0,1],[.16,.69],[.38,.35],[.68,.1],[1,0]])gr.addColorStop(k,alpha(col,n));
  c.fillStyle=gr;c.fillRect(0,0,192,192);haloCache.set(col,sprite)
 }
 const v=g.globalAlpha;g.globalAlpha=v*sat(op);g.drawImage(sprite,x-r,y-h,r*2,h*2);g.globalAlpha=v
}
function star(x,y,size,col,ang=0){
 g.save();g.translate(x,y);g.rotate(ang);
 glow(0,0,size*1.7,col,.68);
 path([-size,0,-2,-2,0,-size*.69,2,-2,size,0,2,2,0,size*.69,-2,2],white);g.restore()
}
function bolt(x,y,xx,yy,col,w=3,shake=15){
 let pts=[x,y];
 for(let j=1;j<11;j++){
  let s=j/11,k=sin(s*Math.PI)*shake;
  pts.push(mix(x,xx,s)+(rand()-.5)*k,mix(y,yy,s)+(rand()-.5)*k)
 }
 pts.push(xx,yy);
 path(pts,null,alpha(col,.26),w*4,false);path(pts,null,col,w*1.9,false);path(pts,null,white,w*.6,false)
}
function panel(x,y,w,h,fill,col){
 path([x+14,y,x+w,y,x+w-14,y+h,x,y+h],fill,col,1.5)
}
function keycap(x,y,label,w=40,col='#f3f6ff'){
 panel(x-w/2-4,y-15,w+8,31,'#111f30ed',alpha(col,.65));
 text(label,x,y+1,17,col,'center',SANS,800)
}
function loadAssets(){
 return Promise.all(Object.entries(ASSETS).map(([key,src])=>new Promise((resolve,reject)=>{
  const i=new Image();i.onload=()=>{img[key]=i;resolve()};i.onerror=()=>reject(Error(key));i.src=src
 })))
}
function initSprites(){
 for(const [k,list] of Object.entries(frames)){
  sheets[k]=list.map(([sx,sy,w,h,anchor])=>{
   const cel=document.createElement('canvas');cel.width=w;cel.height=h;
   let c=cel.getContext('2d');c.drawImage(img[k],sx,sy,w,h,0,0,w,h);
   let mask=document.createElement('canvas');mask.width=w;mask.height=h;
   c=mask.getContext('2d');c.drawImage(cel,0,0);c.globalCompositeOperation='source-in';c.fillStyle=k.startsWith('gojo')?'#9effff':'#ff9881';c.fillRect(0,0,w,h);
   return {cel,mask,w,h,anchor}
  })
 }
}
const motes=Array.from({length:146},()=>({x:rand()*W,y:rand()*H,z:rand(),s:rand()*7}));
function fly(t,home=false,cold=false,burning=false){
 g.save();g.globalCompositeOperation='lighter';
 for(const v of motes){
  const {z,s}=v;
  const x=v.x+sin(t*.6+s)*37,y=(v.y+900-(t*(18+z*73))%900)%900;
  if(home&&abs(x-800)<170)continue;
  let c=cold||x<788&&!burning?(z<.4?'#168dfc':'#66eaff'):(z<.6?'#ff3025':'#ff693e');
  let a=(.3+.55*z)*(.68+.32*sin(t*3+s))*sin(y/H*Math.PI);
  g.globalAlpha=a;
  if(z>.49)glow(x,y,5+z*10,c,.6);
  let dx=(x<800?-1:1)*z*3;
  line(x,y,x+dx,y+z*5,c,.75+z*2)
 }
 g.restore()
}
function poster(t){
 g.drawImage(img.versus,0,0,W,H);
 shade(0,112,'#01040dbb','#00000000');shade(530,900,'#01061500','#02040eed');
 glow(800,496,417,'#010713',.65,400);
 g.save();g.globalCompositeOperation='lighter';
 let a=.5+.32*sin(t*2);
 glow(413,300,71,'#39bfff',a);glow(1200,300,62,'#ff1616',1-a*.6);
 glow(413,301,110,'#4fd4ff',.24*a,4);glow(1201,300,108,'#ff362e',.19,4);
 g.restore();fly(t,true)
}
function drawCel(player,pose,x,y,d,mask=false,scale=1){
 let name=(player?'gojo':'sukuna')+(pose>23?'3':pose>11?'2':'');
 let {cel,w,h,anchor,mask:light}=sheets[name][pose%12];
 let sz=(player?.81:.797)*scale;
 if(pose===21)sz*=.93;
 const jump=[12,14].includes(pose)?22:0;
 g.save();g.translate(x,y-jump);g.scale(d*sz,sz);
 g.drawImage(mask?light:cel,-anchor,-h+3);g.restore()
}
function warrior(f,D,t,reflect=false){
 const {x,dir:d,player:pc,pose}=f,y=FLOOR-f.y,col=pc?teal:red;
 if(reflect){
  glow(x,FLOOR,176,'#020611',.95,32);
  circle(x,FLOOR,87,'#010716a6',null,0,10);
  if(f.y<75){
   g.save();g.translate(0,FLOOR*1.62);g.scale(1,-.62);g.globalAlpha=.16*(1-f.y/75);drawCel(pc,pose,x,y,d);g.restore()
  }return
 }
 let light=pc?D.limit/100:(D.phase-1)*.37;
 if(D.clash)light=1;
 glow(x,f.chest,160,col,.1+light*.21,204);
 glow(x,FLOOR,183,col,.23+light*.16,16);
 if(light>.68){
  g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<24;i++){
   const k=(i*.6495+t*.94)%1,r=67+sin(i*51)*47;
   let xx=x+sin(i*4.4+k*.78)*r,yy=y-k*305;
   line(xx,yy,xx+sin(k*7)*5,yy+16,alpha(col,(1-k)*.68),1.6);glow(xx,yy,15,col,(1-k)*.63)
  }
  g.restore()
 }
 if(f.dash||f.action?.moving){
  for(let i=4;i>0;i--){g.globalAlpha=(5-i)*.085;drawCel(pc,pose,x-(pc?D.dashDir:d)*48*i,y,d,true)}
  g.globalAlpha=1
 }
 drawCel(pc,pose,x,y,d);
 if(f.flash){g.save();g.globalAlpha=.68;g.globalCompositeOperation='lighter';drawCel(pc,pose,x,y,d,true);g.restore()}
 if(f.guard){
  const a=f.deflect?gold:teal;
  g.save();g.globalCompositeOperation='lighter';
  glow(x,f.chest,193,a,.17);
  circle(x,f.chest,138,alpha(a,.05),a,2.5,165);
  for(let j=0;j<4;j++)circle(x,f.chest,142+j*3,null,alpha(a,.6),3,164,j*.8+t*2,.4,2.5);
  star(x+d*124,f.chest-47,26,a,t);
  g.restore()
 }
 if(pc&&D.chain===2&&D.chainTime<.59&&D.chainTime>.22&&!f.action){
  star(x+d*40,f.chest-40,35,gold,t);text('左键  黑闪',x,y-310,21,gold,'center',SANS,800,5)
 }
 if(f.action&&!f.action.fired&&!D.convergence){
  const k=f.action.kind,r=sat(f.action.t/(f.action.wind||f.action.hit));
  if(pc&&k==='purple'){
   for(let i of [-1,1])orb(x+i*(124-r*100),f.chest-33,25+26*r,i===1?red:blue,t);
  }else if(pc&&k!=='j'||!pc&&['furnace','world','slash','web','flurry'].includes(k)){
   let size=12+r*(k==='furnace'?76:32);
   orb(x+d*53,f.chest-66,size,pc?spells[k].col:k==='furnace'?'#ff792d':red,t)
  }
 }
}
// Procedural distortion and tapered radial filaments for cursed energy.
function hash(k){let a=sin(k*65.783+14.137)*73189.37;return a-Math.floor(a)}
function riftRay(length,width,seed,ink=false){
 const pts=[0,0];let j=0,c=0;
 while(j<.99){
  const u=hash(seed+c*3.31);
  j=Math.min(1,j+.05+u*.1);const x=j*length,y=length*(hash(seed+c*1.72)-.5)*.185;
  if(c%3===1)pts.push(x+length*.045,y*.4);
  pts.push(x,y);c++;
 }
 const inside=[],outside=[];
 for(let i=0;i<pts.length;i+=2){
  const h=width*(1-i/pts.length)*(.44+.71*hash(seed+i));
  inside.push(pts[i],pts[i+1]+h);outside.unshift(pts[i],pts[i+1]-h)
 }
 let poly=inside.concat(outside);
 if(ink){
  path(poly,'#03010a','#ed163a',3);
  path(pts,null,'#03020a',1.8,false);
  const x=pts[8],y=pts[9];path([x,y,x+length*.1,y-length*.09,x+length*.23,y-length*.15,x+length*.08,y-length*.064],'#130310','#ff1838',1)
 }else path(poly,'#e6c6ff','#b051ff',1.4)
}
function orb(x,y,r,c,t,negative=false){
 if(r<.2)return;
 g.save();g.translate(x,y);g.globalCompositeOperation='lighter';
 glow(0,0,r*3.9,c,.64);glow(0,0,r*1.7,c,.8);
 g.globalCompositeOperation='source-over';
 let grad=g.createRadialGradient(0,0,0,0,0,1.16*r);
 for(const [u,col] of negative?
  [[0,'#010012'],[.49,'#030823'],[.68,'#083e85'],[.71,white],[.78,c],[1,alpha(c,0)]]:
  [[0,white],[.26,'#fff8ff'],[.47,alpha(c,.91)],[.78,alpha(c,.76)],[.88,white],[.89,c],[1,alpha(c,0)]])grad.addColorStop(u,col);
 circle(0,0,1.16*r,grad);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<23;i++){
  const a=t*(2+hash(i)*4)+i*2.4,v=hash(i+123),l=1.1+v*2.8;
  let points=[];
  for(let j=0;j<26;j++){
   const u=j/25,ang=a+u*l;
   const h=(.84+.22*hash(i+j)+sin(i)*.28+(.19+v*.39)*u)*r;
   points.push(cos(ang)*h,sin(ang)*h)
  }
  path(points,null,i%5?alpha(c,.6):'#fff1ffb3',1+r*.019,false);
  if(i%3===2){
   g.save();g.rotate(a);g.translate(.74*r,0);
   riftRay((.31+v)*r,1+r*.019,i+Math.floor(t*13));g.restore()
  }
 }
 if(!negative){
  glow(0,0,r*1.06,white,.92);
  glow(0,0,r*1.98,white,.71,r*.06)
 }
 g.restore()
}
function hollowWave(h,z,t,distance){
 const r=h*.88;
 if(r<1)return;
 const xx=ease(z*4)*Math.max(0,distance-74),q=(1-z)**.45;
 g.save();g.globalCompositeOperation='lighter';
 glow(xx,0,r*3.7,'#7a21fc',q);
 glow(738,0,1674,'#7425fc',q,h*1.9);
 for(let i=0;i<56;i++){
  const v=hash(i),w=(i%2?-1:1)*(.28+hash(89+i)*.86);
  const x=v*1150+z*670-160,y=h*w*(1.43+sin(z*17+i)*.32),len=119+hash(77*i)*640;
  path([x,y,x+len,y*w*.04+y,x+24,y+v*h*.09],i%3?'#be60fd84':'#e9d4ffad')
 }
 for(let side of [-1,1]){
  for(let i=0;i<7;i++){
   const points=[-5,0];
   for(let j=0;j<42;j++){
    const x=j*39,p=sin(j*.34+i+z*22),dist=sat(x/278);
    const y=h*side*(.35+i*.122+hash(j*i+Math.floor(t*18))*.13+p*.089)*dist;
    points.push(x,y)
   }
   path(points,null,i%3?'#a437fdab':'#dd89ff92',2+q*5,false)
  }
 }
 g.globalCompositeOperation='source-over';
 let gr=g.createLinearGradient(0,-h,0,h);
 for(const [s,c] of [[0,'#4308f700'],[.16,'#6714f4ad'],[.36,'#d098ffcf'],[.5,'#ffffffeb'],[.64,'#da8dffdc'],[.84,'#7512f5a3'],[1,'#4202df00']])gr.addColorStop(s,c);
 path([0,-h*.31,454,-h,1900,-h,1900,h,454,h,0,h*.31],gr);
 for(let i=0;i<7;i++){
  g.save();g.translate(-3,0);g.rotate((hash(i*47)-.5)*.184);
  riftRay(1581,5+6*hash(i*24),Math.floor(t*12)+i);g.restore()
 }
 orb(xx,0,r,purple,t*1.5);
 for(let j=0;j<42;j++){
  const a=j*2.405,d=(1+hash(j)*1.7)*r,L=6+hash(j+5)*20;
  g.save();g.translate(xx+cos(a+t*.6)*d,sin(a+t*.6)*d);g.rotate(a+t*4);
  path([0,-L*.4,L,0,-L*.3,L*.3,-L*1.8,0],j%3?'#1a0235':'#a442ff');g.restore()
 }
 g.restore()
}
function warning(D){
 const a=D.b.action;if(!a||a.fired||D.freeze)return;
 let {kind:k,x,y,dir:d}=a,t=a.t/a.wind,r=sat(t);
 const c=r>.82?'#fff1bf':'#ff454a';
 g.save();
 if(k==='world'){
  const gap=83*(1-r)**1.5+3;
  area(-400,-320,3000,y+320,'#8d021225');
  glow(CENTER,y,1900,red,.33+.36*r,gap+25);
  line(-400,y,2600,y,'#3d000f',10);
  line(-400,y,2600,y,c,3);
  for(let i of [-1,1]){
   line(-400,y+i*gap,2600,y+i*gap,alpha(red,.5+.47*r),2.2);
   const xx=D.p.x+i*(710*(1-r)+24);
   path([xx,y,xx+25*i,y-10,xx+19*i,y,xx+25*i,y+10],white);
   for(let j=0;j<13;j++){
    let u=((j+r*5)%13)/13,X=CENTER+i*(1-u)*1390;
    line(X,y+gap*i*hash(j),X+i*100,y+gap*i*hash(j),alpha(white,.28+.45*r),1.8)
   }
  }
  star(D.b.x+D.b.dir*92,y,19+17*r,c,r*5);
 }else if(k==='furnace'||k==='web'){
  let w=k==='web'?185:225;
  const v=g.createLinearGradient(0,FLOOR-440,0,FLOOR);
  v.addColorStop(0,'#ff000000');v.addColorStop(1,alpha('#ff180a',.16+t*.36));
  area(x-w,FLOOR-440,w*2,440,v);
  for(let s of [-1,1])line(x+w*s,FLOOR,x+w*s,FLOOR-214,c,2);
  circle(x,FLOOR,w,'#ff252735',c,2,35);
  circle(x,FLOOR,w*r,alpha(red,.32),white,1.5,35*r);
  for(let i=0;i<15;i++){
   let xx=x+w*sin(77*i);
   line(xx,FLOOR,xx,FLOOR-(sin(i*735+8*r)+1)*100*r,alpha(c,.48),1.5)
  }
 }else if(k==='rush'||k==='cleave'){
  const bx=D.b.x,X=k==='rush'?x+d*62:bx+d*234;
  path([bx,FLOOR-12,bx,FLOOR+9,X,FLOOR+9,X,FLOOR-12],'#ff29347a',c,1.4);
  line(X,FLOOR-140,X,FLOOR,c,2)
 }else{
  if(k==='sweep'){x=CENTER;y=FLOOR-42}
  g.translate(x,y);g.rotate(k==='sweep'?0:-d*.46);
  const l=k==='sweep'?1530:475;
  area(-l,-13,l*2,26,alpha(red,.12+t*.26));line(-l,0,l,0,c,1.6+r*2);
  line(-l,-8,l,-8,red,1);line(-l,8,l,8,red,1);
  for(let q of [-1,1]){
   let dx=q*(l*(1-r)+12);path([dx,0,dx+q*16,12,dx+q*16,-12],white)
  }
 }
 g.restore()
}
class FX{
 constructor(){
  this.parts=[];this.list=[];this.force=0;this.blood=0;this.flash=0;this.zoom=1;this.focus=CENTER;this.dramatic=0
 }
 emit(D){
  for(let e of D.events){
   if(e.type==='sound')audio.play(e.name);
   else if(e.type==='voice')audio.speak(e.name);
   else if(e.type==='shake'){this.force=Math.max(this.force,e.power);this.dramatic=Math.max(this.dramatic,e.power*.0025)}
   else if(e.type==='damage')this.blood=.5;
   else if(e.type==='burst'){
    for(let i=0;i<e.n;i++){
     const angle=rand()*TAU,speed=(.28+rand())*(e.heavy?1000:641);
     this.parts.push({x:e.x,y:e.y,vx:cos(angle)*speed,vy:sin(angle)*speed-165,col:i%4?e.col:white,life:rand()*.32+.15,r:rand()*3+1})
    }
   }else{
    const spans={wheel:.45,exterminate:.34,rend:.55,dissolve:1.07,nova:.94,smoke:1.32,pierce:.4,shatter:.64,firetrail:.31,slice:.305,arc:.19,dash:.28,number:.81,ring:.37,web:.49,furnace:.7,heal:.9,black:.44,counter:.23,beam:.78};
    if(spans[e.type])this.list.push({...e,t:0,life:spans[e.type]});
    if(e.type==='beam'||e.type==='finish')this.flash=.11
   }
  }
  D.events.length=0
 }
 advance(dt){
  this.force*=Math.exp(-dt*15);this.dramatic*=Math.exp(-dt*8);
  this.blood=Math.max(0,this.blood-dt);this.flash=Math.max(0,this.flash-dt);
  for(let s of this.parts){
   s.life-=dt;s.x+=dt*s.vx;s.y+=dt*s.vy;
   s.vx*=Math.exp(-dt*4.7);s.vy=s.vy*Math.exp(-dt*3)+1100*dt;
   if(s.y>FLOOR){s.y=FLOOR;s.vy=-abs(s.vy)*.45}
  }
  this.parts=this.parts.filter(s=>s.life>0).slice(-290);
  for(let e of this.list)e.t+=dt;
  this.list=this.list.filter(e=>e.t<e.life)
 }
 draw(t){
  g.save();g.globalCompositeOperation='lighter';
  for(const s of this.parts){
   g.globalAlpha=sat(s.life*5);
   if(s.r>2.5)glow(s.x,s.y,s.r*4.2,s.col,.64);
   line(s.x,s.y,s.x-s.vx*.027,s.y-s.vy*.027,s.col,s.r)
  }
  g.restore();
  for(let e of this.list){
   if(e.type==='number')continue;
   const {x,y,dir:d,col:c,size:r}=e,z=e.t/e.life,n=1-z;
   g.save();g.translate(x,y);g.globalAlpha=Math.min(1,n*2.3);
   tenEffects(e,t,z);
   if(e.type==='ring'){
    let R=ease(z)*r;
    circle(0,0,R,null,c,n*7);circle(0,0,R*.93,null,white,1.5);
   }
   if(e.type==='arc'){
    g.scale(d,1);g.rotate((e.step===1?-1:1)*(-.7+z*1.38));
    for(let i=0;i<3;i++){
     let a=159+i*12;
     g.beginPath();g.moveTo(30,124);g.quadraticCurveTo(a*2-35,-50,a*.25,-150);
     g.quadraticCurveTo(a*1.7,-58,30,124);g.fillStyle=i===1?white:c;g.fill()
    }
   }
   if(e.type==='slice'||e.type==='web'){
    const web=e.type==='web';
    if(web)g.translate(0,-115);
    for(let j=0;j<(web?8:1);j++){
     g.save();if(web)g.translate((j%4-1.5)*104,0);g.rotate(web?(j<4?-.72:.72):e.angle);
     let l=web?276:r,h=(e.big?44:12)*n;
     path([-l,0,0,-h,l,0,0,h],e.big?'#080417':red,'#ff666a',2);
     if(e.big){line(-l,0,l,0,'#04020a',h*1.76);bolt(-l,-h,l,-h,red,3,30)}
     else path([-l,0,0,-h*.65,l,0,0,h*.65],white);
     for(let i=0;i<12&&!web;i++){let k=sin(i*15)*l*.82;line(k,0,k+40,cos(i*34)*74*z,red,3*n)}
     g.restore()
    }
   }
   if(e.type==='firetrail'){
    g.rotate(Math.atan2(e.ty-e.y,e.tx-e.x));
    const len=Math.hypot(e.tx-e.x,e.ty-e.y);
    g.globalCompositeOperation='lighter';
    path([0,0,len*.7,-32,len,0,len*.7,32],'#ff9a22');
    for(let i=0;i<6;i++)bolt(0,0,len,0,'#ff5320',5,57)
   }
   if(e.type==='counter')bolt(0,0,e.tx-x,e.ty-y,gold,6,61);
   if(e.type==='dash'){
    for(let i=0;i<14;i++){let h=sin(i*8)*113;line(i*11*d,h,(220+cos(i*32)*93+z*85)*d,h,c,(i%4+1)*n)}
   }
   if(e.type==='black'){
    glow(0,0,450,'#ff0024',.45*n);
    for(let i=0;i<15;i++){
     g.save();g.rotate(i*2.4+hash(i)*.6);
     const len=(108+hash(i+13)*501)*(.6+z);
     riftRay(len,(4+hash(i)*15)*n,i+Math.floor(t*14)*.85,true);g.restore()
    }
    for(let i=0;i<42;i++){
     g.rotate(2.48);let d=(1+hash(i*7))*163*(z+.2);path([d,-4,d+126*hash(i),0,d,3],i%3?'#100110':'#fc2541')
    }
    star(0,0,54*n,red,t)
   }
   if(e.type==='heal'){
    for(let j=0;j<16;j++){let X=sin(j*69)*104,Y=135-(245+92*sin(j*4))*z;
     glow(X,Y,35,mint,.54);line(X-7,Y,X+7,Y,mint,3);line(X,Y-7,X,Y+7,mint,3)
    }
   }
   if(e.type==='furnace'){
    g.globalCompositeOperation='lighter';
    glow(0,-213,438,'#ff4519',n,548);
    for(let j=0;j<26;j++){
     const xx=sin(j*7)*218,h=(220+220*(1+sin(j*8)))*ease(z*3);
     path([xx-39,0,xx-53,-h*.6,xx+25,-h,xx+10,-h*.62,xx+64,0],j%3?'#ff431650':'#ffc22490')
    }
   }
   if(e.type==='beam'){
    const h=(e.max?137:96)*(1-z**3);
    g.rotate(Math.atan2(e.by-e.y,e.end-e.x));
    hollowWave(h,z,t,Math.hypot(e.end-e.x,e.by-e.y));
   }
   g.restore()
  }
  for(const e of this.list)if(e.type==='number'){
   let s=e.t/e.life;g.save();g.globalAlpha=sat((1-s)*3);
   text(e.text,e.x+24*s,e.y-68*ease(s),Math.round((e.big?54:36)*(1+Math.max(0,1-s*6)*.34)),e.col,'center','Arial',900,6);g.restore()
  }
 }
}


function gauges(D){
 shade(0,181,'#010412ed','#03091900');
 for(const f of [D.p,D.b]){
  const pc=f.player,c=pc?teal:'#ff5756',v=f.hp/f.max;
  g.save();if(!pc){g.translate(W,0);g.scale(-1,1)}
  const rect=[33,25,173,25,139,131,0,131];
  path(rect,'#050914',c,3);
  g.save();path(rect);g.clip();
  if(!pc){g.translate(171,0);g.scale(-1,1)}
  g.drawImage(img.versus,pc?230:1112,122,345,302,-7,2,192,168);
  g.restore();
  panel(144,63,552,37,'#090919f0','#9fabc3');
  const fill=(q,y,h,col)=>{if(q>0)panel(148,y,11+531*q,h,col)};
  fill(f.trail/f.max,67,29,'#fff6db');
  const grad=g.createLinearGradient(150,0,690,0);
  grad.addColorStop(0,pc?'#188df2':'#a81636');grad.addColorStop(1,pc?'#95fcff':'#ff7849');
  fill(v,67,29,grad);fill(v,67,6,'#ffffff45');
  for(let i=1;i<10;i++)line(162+52.7*i,68,150+52.7*i,96,'#08132961',1.5);
  if(pc){
   panel(139,107,381,13,'#08172b','#42698d');
   panel(142,109,12+360*D.energy/100,9,'#6ff4ff')
  }else{
   for(let i=0;i<3;i++)panel(146+i*62,108,64,11,i<D.phase?'#f94646':'#351d30','#dc6d6a')
  }
  g.restore();
  text(pc?'五条悟':'两面宿傩',pc?185:1415,40,32,white,pc?'left':'right',SERIF,900,3);
  text(Math.ceil(f.hp)+' / '+f.max,pc?682:918,44,20,white,pc?'right':'left','Arial',700,3);
  if(pc){
   text('咒力  '+Math.floor(D.energy),527,114,17,teal,'left',SANS,600,4);
   text('增幅 '+Math.floor(D.limit)+'%',621,114,17,D.limit>=100?gold:'#ccbcfa','left',SANS,600,4)
  }
  else{
   text('阶段  '+['Ⅰ','Ⅱ','Ⅲ'][D.phase-1],1248,114,18,'#ffb7a0','right',SANS,600,4);
   if(!D.practice||D.trainingAI){
    const q=100*sat(1-D.b.domainCD/DOMAIN_CD.sukuna),ready=D.bossReady;
    const label=ready?'领域就绪':'领域 '+(Math.ceil(D.b.domainCD*10)/10).toFixed(1)+'s';
    text(label,927,116,17,ready?gold:'#ffd2cd','left',SANS,700,3);
    panel(1042,108,112,13,'#2a1020',ready?gold:'#ae5d68');
    if(q>0)panel(1044,110,12+.96*q,9,ready?gold:'#fc5460')
   }
  }
 }
 path([680,0,920,0,880,106,800,137,720,106],'#040914c9','#99acc566',1.3);
 text(D.practice?'自由训练':D.diff.name+'  /  决战',800,35,18,'#e2e4ea','center',SANS,600);
 text(clockText(D.elapsed),800,79,43,white,'center','Arial',800);
 path([793,119,800,112,807,119,800,126],D.freeze?teal:red)
}
function icon(k,x,y,c,active,t){
 g.save();g.translate(x,y);if(!active)g.globalAlpha=.44;
 glow(0,0,50,c,active?.58:.18);
 if(['blue','red','purple'].includes(k)){
  if(k==='purple'){
   circle(-7,0,13,null,'#68caff',3);circle(7,0,13,null,'#ff8789',3);
   circle(0,0,9,white);star(0,0,19,c)
  }else{
   g.rotate(active?t*.8:0);
   circle(0,0,8,k==='red'?white:'#010817',c,3);
   for(let j=0;j<4;j++){
    g.rotate(Math.PI*.5);
    if(k==='blue'){circle(5,6,15,null,white,2.4,11,-.2,-.5,1.5)}
    else path([0,7,4,16,0,26,-3,16],white)
   }
  }
 }else if(k==='heal'){
  path([-6,-19,6,-19,6,-5,19,-5,19,5,6,5,6,19,-6,19,-6,5,-19,5,-19,-5,-6,-5],null,c,3)
 }else if(k==='domain'){
  for(let i=0;i<3;i++)circle(0,0,24,null,c,1.8,9,t*.7+i*1.047);
  circle(0,0,10,'#01061c',white,2)
 }else if(k==='LMB'){
  for(let i=-1;i<=1;i++)path([i*8-11,16,i*8+5,-15,i*8+11,-16,i*8-6,13],c)
 }else if(k==='RMB'){
  path([0,-21,17,-14,15,7,0,21,-15,7,-17,-14],null,c,2.7);
  circle(0,0,8,null,c,2)
 }else{
  for(let i=-1;i<=1;i++)path([i*12-10,15,i*12+1,0,i*12-4,-15,i*12+9,0],c)
 }
 g.restore()
}
const hotKeys=['LMB','RMB','Shift','Q','W','V','E','R'];
const hotX=i=>204+i*164+(i>=3?35:0)+(i>=7?14:0);
const hotTips=['按住三连击，第二击后松开，金光亮起时再按触发黑闪','命中前瞬防反击，持续防御会消耗咒力','朝移动方向瞬移，无法避开空间斩','顺转 · 苍   /   18 咒力   /   牵引至身前','反转 · 赫   /   22 咒力   /   发射击退弹','虚式 · 茈   /   28 咒力   /   苍与赫衔接后可用','反转术式   /   36 咒力   /   恢复 260 生命','领域冷却 18 秒  ·  宿傩领域就绪时会立即对拼'];
function skillBar(D,t){
 shade(706,900,'#03071300','#01040efc');
 if(touchMode)return;
 const {p}=D;
 const specs=[['LMB','体术',white,0],['RMB','无下限',teal,D.kLock],['Shift','瞬移',white,p.dcd]];
 for(let k of Object.keys(spells)){
  const s=spells[k],extra=k==='domain'?!D.playerReady:k==='purple'?!D.link:k==='heal'?(!D.heals||p.hp>=p.max):false;
  specs.push([s.key,s.name,s.col,k==='domain'?p.domainCD:D.cd[k]||0,k,extra||D.energy<s.cost])
 }
 for(let i=0;i<specs.length;i++){
  let [key,name,c,cd,k,lock]=specs[i];
  const active=!cd&&!lock&&!D.cutting,ready=active&&['purple','domain'].includes(k);
  const x=hotX(i),y=809;
  const down=held.has(key);
  if(ready||hover===i)glow(x,y,131,c,hover===i?.65:.34+sin(t*5)*.12,92);
  const w=k==='domain'?174:144;
  panel(x-w/2-4,y-41,w+8,81,down?'#154265f5':'#060e1ad9',ready?c:active?'#8cabbba8':'#66728c8e');
  if(cd){
   g.save();let ratio=cd/(k?spells[k].cd:key==='RMB'?1.1:.75);
   panel(x-w/2-3,y-40,13+ratio*(w-7),79,'#3142559e');g.restore()
  }
  const col=active?c:'#8797ad';
  line(x-w/2-4,y+40,x+w/2-10,y+40,col,3);
  icon(k||key,x-32,y-1,c,active,t);
  let label=cd?(cd<10?cd.toFixed(1):Math.ceil(cd)+'s'):k==='domain'?(D.bossReady?'R · 对拼':'R · 展开'):key==='LMB'?'左键':key==='RMB'?'右键':key==='Shift'?'SHIFT':key;
  text(label,x+30,y-14,label.length>4?16:20,col,'center',SANS,800);
  text(name,x+26,y+15,name.length===4?17:20,active?white:'#9faabb','center',SANS,700);
  if(k==='domain')line(x-90,y+40,x-90+166*sat(1-p.domainCD/DOMAIN_CD.gojo),y+40,gold,5);
  if(k==='purple'&&D.link)line(x-75,y+40,x-75+D.link*27.8,y+40,purple,5);
  if(k==='heal')for(let i=0;i<D.heals;i++)circle(x-39+i*13,y+28,3,mint)
 }
 text(hover>=0?hotTips[hover]:'A / D  移动      空格  跳跃      按住 S  下蹲     ·     Q + W  融合后按 V     ·     右键  瞬防     ·     Esc  暂停',800,878,18,'#b1c6db','center',SANS,500)
}
function hud(D,t){
 gauges(D);skillBar(D,t);
 const a=D.b.action;
 if(D.sparks>0){panel(48,311,278,44,'#120716e5','#d59d55');text('黑闪  +20%    '+D.sparks.toFixed(1)+'s',184,333,21,gold)}
 if(D.combo>=2){
  const x=112;
  g.save();g.translate(x,215);g.transform(1,0,-.19,1,0,0);
  text(D.combo,0,0,78,white,'center','Arial',900,6);
  text('连 击',60,12,23,teal,'left',SERIF,900,5);
  text(D.comboDamage+'  伤害',-16,57,20,white,'left',SANS,800,5);
  g.restore()
 }
 let hint=null;
 if(D.practice)hint=touchMode?'暂停可切换陪练':'T  陪练'+(D.trainingAI?'进攻中':'待机中')+'   /   P  重置目标';
 if(D.freeze)hint=D.m?.alive?'魔虚罗即将破域   '+D.m.breakIn.toFixed(1)+' 秒':'无量空处   '+D.freeze.toFixed(1)+' 秒';
 if(D.cutting){
  const safe=D.p.ground&&D.p.crouch,r=sat(a.t/a.wind),col=safe?mint:'#ff5e61';
  const message=safe?'已下蹲  ·  保持至红线消失':touchMode?'按住「蹲」  ·  无法瞬移或防御':'按住 S 下蹲  ·  无法瞬移或防御';
  panel(542,147,482,105,'#0a0611f2',col);
  text('空 间 斩',780,176,31,white,'center',SERIF,900,3);
  text(message,775,219,23,col,'center',SANS,800);
  text('−90% HP',580,176,18,'#ffadb0','left','Arial',800);
  text(Math.max(0,a.wind-a.t).toFixed(1)+'s',977,176,21,white,'right','Arial');
  line(543,251,543+465*r,251,col,6);
  if(!safe){
   path([774,275,800,291,826,275,800,305],col);
   path([781,298,800,311,819,298,800,321],col)
  }
 }else if(a&&!a.fired&&!D.freeze){
  const s=threats[a.kind],r=sat(a.t/a.wind);
  panel(540,153,500,64,'#150812e8','#ff5257aa');
  text(s.name+'  ·  '+s.hint,790,184,24,r>.8?gold:white,'center',SANS,700);
  line(546,217,546+474*r,217,r>.8?gold:red,5)
 }else if(hint){
  panel(605,155,390,47,'#041127dd','#68baea70');
  text(hint,800,178,20,teal,'center',SANS,700);
  if(D.freeze)line(606,202,606+375*(D.m?.alive?sat(D.m.breakIn/1.55):D.freeze/4.5),202,teal,3)
 }
 tenHUD(D);
 if(D.cutting)return;
 if(D.msgLife>0){
  g.save();g.globalAlpha=sat(D.msgLife*4);
  text(D.msg,800,257,27,D.msgCol,'center',SANS,800,6);g.restore()
 }else if(D.bossReady&&D.playerReady&&D.pendingShrine){
  text('双方领域就绪  ·  按 R 对拼',800,250,22,gold,'center',SANS,700,5)
 }else if(!D.practice&&!D.m&&D.elapsed<5&&!a){
  text('按 Q 吸附宿傩，接 W 击退，再按 V 释放「茈」',800,246,23,white,'center',SANS,600,5)
 }
}


function collisionScene(c){
 const s=c.t/c.life,enter=ease(s*5),burst=smooth(.38,.65,s),out=smooth(.84,1,s);
 g.save();
 g.globalAlpha=1-out;
 area(0,0,W,H,'#06030e');
 for(const top of [true,false]){
  const dir=top?-1:1,col=top?teal:'#ff5460';
  g.save();
  const offset=dir*(1-enter)*520,split=dir*(53+22*burst);
  const pts=top?[0,0,1600,0,1600,388+split,0,512+split]:[0,512+split,1600,388+split,1600,H,0,H];
  path(pts);g.clip();
  const scale=1+s*.065;
  g.drawImage(img.cutins,0,top?0:473,1672,466,offset-800*(scale-1),(top?-4:452)-225*(scale-1),1600*scale,451*scale);
  const x=top?1238:356,y=top?180:716;
  glow(x,y,470,'#030512',.91,273);
  text(top?'五 条 悟':'两 面 宿 傩',x,y-69,26,col,'center',SERIF,800,6);
  text(top?'无量空处':'伏魔御厨子',x,y+16,80,white,'center',SERIF,900,8);
  g.restore();
  line(0,512+split,1600,388+split,col,4);
  glow(800,450,1030,col,.4,76);
  for(let i=0;i<21;i++){
   const dx=dir*(hash(i)*1036+240)*(1-burst),dy=-dx*.077;
   line(800+dx,450+dy,800+dx+dir*(130+hash(i)*272),450+dy-dir*15,col,1+hash(i)*2)
  }
 }
 glow(800,450,285+435*burst,purple,.82,107);
 if(s>.35){
  for(let i=0;i<62;i++){
   const a=2.4*i,r=(.5+hash(i)*1.27)*477*burst;
   const x=800+cos(a)*r*1.75,y=450+sin(a)*r;
   path([x,y,x+28*cos(a+.4),y+27*sin(a+.4),x+48*cos(a),y+62*sin(a)],i%2?'#05213cc9':'#620821d2',i%2?teal:'#ff9896',1)
  }
 }
 g.save();g.translate(800,450);g.rotate(-.077);
 panel(-285,-53,570,106,'#070815f0',white);
 text(s<.32?'领 域 对 决':'领 域 相 抵',0,-2,63,white,'center',SERIF,900,6);
 g.restore();g.restore()
}
function cinematic(c,D){
 if(c.name==='collision'){collisionScene(c);return}
 if(c.name==='summon'||c.name==='rend'){tenCinema(c,D);return}
 const s=c.t/c.life,rev=c.name==='shrine',hollow=c.name==='purple';
 const col=rev?red:hollow?purple:teal;
 if(hollow||c.name==='inferno'){
  const phase=sat(c.t*5.75),exit=1-smooth(.87,1,s),a=hollow?purple:'#ff701a';
  const cut=img[hollow?'hollow':'inferno'];
  area(0,0,W,H,alpha('#02030c',phase*exit*.94));
  const w=1600*(1+.09*s),hh=w*9/16;
  g.save();g.globalAlpha=sat(phase*2)*exit;
  const left=450*(1-ease(phase));
  path([0,left+68,1600,left-64,1600,834-left,0,956-left],null,a,7);
  g.clip();g.drawImage(cut,800-w/2,450-hh/2,w,hh);
  const x=hollow?1382:222,y=hollow?459:314;
  g.globalCompositeOperation='lighter';
  if(hollow){
   if(c.max){glow(913,418,600,purple,.45);star(914,418,285,purple,s*2)}
   for(let i=0;i<15;i++){
    let ang=i*4.27+s*2,len=174+sin(i*50+s*9)*58;
    const dx=cos(ang),dy=sin(ang);
    bolt(913+dx*105,418+dy*105,913+dx*len,418+dy*len,a,2,31)
   }
   glow(913,418,331*s,a,.6)
  }else{
   for(let i=0;i<27;i++){let x=(i*307+1700-1170*s)%1700;line(x,435+sin(i)*162,x+61,437+sin(i)*162,a,2.6)}
  }
  g.globalCompositeOperation='source-over';
  glow(x,y,290,'#000007',.9,305);g.globalAlpha*=smooth(.04,.24,s);
  text(hollow?'虚　式':'御 厨 子',x,y-127,34,white,'center',SERIF,900,5);
  line(x-86,y-90,x+86,y-90,a,2);
  text(hollow?'茈':'灶 · 开',x,y+22,hollow?175:84,white,'center',SERIF,900,9);
  g.restore();
  if(hollow&&D.m?.alive)text('无 制 限',x,y-194,26,white,'center',SERIF,800,4);
  if(hollow&&c.max)text('出 力　2 0 0 %',x,y+184,31,gold,'center',SERIF,900,5);
  else if(hollow&&D.limit>=100&&!D.freeze){
   panel(511,754,578,65,'#100718cc',purple);
   text(touchMode?'按住「茈」蓄力至 200%':'按住 V  ·  消耗满槽增幅，出力 200%',800,785,24,white);
   line(511,818,511+556*sat((c.charge||0)/.43),818,gold,4)
  }
  return
 }
 const name=rev?'伏魔御厨子':'无量空处';
 area(0,0,W,H,alpha('#01040a',sat(s*5)*.86));
 let k=smooth(0,.2,s)*(1-smooth(.88,1,s)),h=219*k;
 g.save();
 const pts=[0,450-h+41,1600,450-h-41,1600,450+h-41,0,450+h+41];
 path(pts,null,col,6);g.clip();
 const scale=1+s*.06;
 g.translate(800+(rev?-1:1)*(1-k)*310,450);g.scale(scale,scale);
 g.drawImage(img.cutins,0,rev?473:0,1672,466,-920,-260,1840,520);
 if(hollow)area(-910,-270,1820,540,'#9906ef4a');
 g.restore();
 const x=rev?386:1214;
 g.save();g.globalAlpha=sat((s-.1)*6)*k;
 glow(x,462,430,'#000310',.94,307);
 text(hollow?'虚  式':'领  域  展  开',x,385,34,col,'center',SERIF,900,6);
 text(name,x,492,hollow?156:88,white,'center',SERIF,900,9);
 line(x-122,417,x+122,417,col,2);
 g.restore();
 if(rev){
  const available=D.canReply,col=available?teal:gold;
  panel(517,759,566,120,'#031223f5',col);
  if(available){
   text(touchMode?'点此展开  ·  领域对拼':'按 R 展开无量空处  ·  领域对拼',800,799,28,col);
   text('优先抵消  ·  '+Math.max(0,c.life-c.t).toFixed(1)+' 秒后自动对拼',800,843,20,white)
  }else{
   text('无量空处冷却中  ·  准备三次判定',800,799,26,gold);
   text(touchMode?'白圈进入金环时，点按屏幕':'白圈进入金环时，按空格',800,843,21,white)
  }
  line(518,877,518+550*(1-s),877,col,5)
 }
 if(s>.91)area(0,0,W,H,alpha(col,(s-.91)*4.8))
}
function challenge(D){
 const c=D.clash,off=c.target-c.t,w=D.diff.reflex,v=sat(off/1.12),good=abs(off)<=w;
 shade(0,300,'#0c0610f9','#0c061000');shade(608,900,'#10030b00','#07050afc');
 text('伏 魔 御 厨 子',800,83,54,white,'center',SERIF,900,7);
 text('无量空处冷却中  ·  成功 '+c.ok+' / 3',800,145,24,'#ffdad1','center',SANS,700,5);
 const x=800,y=443;
 glow(x,y,292,'#030311',.97);
 circle(x,y,91+w*125,'#fff8cc22',gold,2);
 circle(x,y,91-w*125,'#000412c7',gold,2);
 if(!c.done){
  const r=clamp(91+off*125,30,270);
  circle(x,y,r,null,good?teal:white,6);
  star(x+r,y,15,good?teal:red,c.t*3);
  text(good?'现在！':touchMode?'点按':'空格',x,y+1,good?33:29,good?teal:white,'center',SANS,800,4)
 }
 for(let i=0;i<3;i++){
  const m=c.marks[i],cx=735+i*65,cy=690;
  path([cx-16,cy,cx,cy-16,cx+16,cy,cx,cy+16],m===undefined?'#100914':m?teal:red,white,2)
 }
 if(c.until>c.t)text(c.result,800,605,34,c.marks.at(-1)?teal:'#ff877f','center',SERIF,900,6);
 const outcomes=['斩杀','−50%','−25%','−10%'];
 text(c.done?(c.ok?'失去 '+Math.round(D.p.max*SHRINE_DAMAGE[c.ok])+' 生命':'判定失败  ·  斩杀'):(touchMode?'白圈进入金环时，点按屏幕':'白圈进入金环时，按下空格'),800,750,29,c.done?gold:white,'center',SANS,700,5);
 for(let j=0;j<4;j++){
  const active=c.ok===j,x=470+220*j,col=j===0?'#ff6767':j===3?teal:gold;
  panel(x-107,790,214,80,active?'#281927fc':'#060717e8',active?col:'#5d5361');
  text(j+' 次成功',x,812,17,active?white:'#adabba');
  text(outcomes[j],x,847,28,active?col:'#ada8b1')
 }
}
function scene(D,fx,dt){
 const {p,b}=D,t=D.time,m=D.m?.alive?D.m:null;
 const lo=Math.min(p.x,b.x,m?.x??b.x),hi=Math.max(p.x,b.x,m?.x??b.x),middle=(lo+hi)/2;
 fx.advance(dt);fx.emit(D);
 const leaping=m?.a?.kind==='tandem'&&!m.a.fired&&!D.freeze;
 const target=Math.min(D.convergence?.91:leaping?.794:m?.97:1.155,1350/(hi-lo+184)),fromIntro=D.state==='intro'?1-sat(D.timer/2):0;
 fx.zoom=mix(fx.zoom,target,1-Math.exp(-dt*6));
 fx.focus=mix(fx.focus,middle,1-Math.exp(-dt*10));
 let zoom=clamp(fx.zoom+(effects?fx.dramatic:0)-fromIntro*.09,.66,1.24);
 zoom=Math.min(zoom,1340/(hi-lo+70));
 let focus=clamp(fx.focus,hi-675/zoom,lo+675/zoom);
 let sh=effects?fx.force:0,dx=(rand()-.5)*sh,dy=(rand()-.5)*sh;
 g.save();g.translate(dx,dy);
 if(D.freeze||D.clash){
  g.drawImage(D.clash?img.shrine:img.void,-15,-10,1630,920);
  area(-16,-16,1632,932,D.clash?'#18020938':'#07072844')
 }else{
  let bx=800-1180-(focus-CENTER)*.362;
  g.drawImage(D.phase===3&&D.cine?.name!=='shrine'?img.ruin:img.street,bx,-63,2360,983);
  if(D.phase===2)shade(0,480,'#84000e44','#64002000');
  area(-16,-16,1640,940,'#00091d35');
  for(let z of D.phase===3?[194,635,1640,2125]:[637,1636]){
   g.save();g.globalCompositeOperation='lighter';glow(bx+z,540,110,'#ff541b',.46+sin(t*13)*.08);g.restore()
  }
 }
 g.save();
 g.translate(800,FLOOR);g.scale(zoom,zoom);g.translate(-focus,-FLOOR);
 if(!D.clash){
  warrior(p,D,t,true);warrior(b,D,t,true);
  warning(D);assistTelegraph(D,t);showGeneral(D,t);
  for(let s of D.pulls){
   g.save();let r=sat(s.age/s.life);
   g.translate(s.x,s.y);g.globalAlpha=sat((1-r)*3);
   for(let i=0;i<35;i++){
    g.rotate(2.44);let a=(i*61+s.age*900)%450;
    line(523-a,13,400-a,7,alpha(teal,.57),1.5+sin(i))
   }
   orb(0,0,62*sin(Math.PI*r)**.4,blue,t,true);g.restore()
  }
  for(let f of [b,p])warrior(f,D,t);shadowHands(D);
  if(D.convergence)airborne(D,t);
  splitScene(fx);
  for(let s of D.shots){
   for(let i=1;i<=5;i++)glow(s.x-s.dir*i*33,s.y,78,red,.83-i*.14,54-i*4);
   orb(s.x,s.y,52,red,t)
  }
  fx.draw(t)
 }
 g.restore();g.restore();
 fly(t,false,!!D.freeze,D.phase===3||D.clash);
 if(fx.blood>0&&effects){
  shade(0,300,alpha(red,fx.blood),'#fc121200');shade(560,900,'#ff000000',alpha(red,fx.blood))
 }
 if(fx.flash&&effects)area(0,0,W,H,alpha(white,fx.flash*2.6));
 if(D.convergence)skyCaption(D);
 else if(D.clash)challenge(D);
 else if(D.state==='intro'){
  const f=D.timer;
  shade(0,200,'#000712ed','#00071200');shade(692,900,'#03061000','#030610ee');
  text('东 京  /  新 宿',800,172,23,white,'center',SERIF,900,5);
  const a=sat(f*6)*sat((2.25-f)*4);
  g.save();g.globalAlpha=a;
  panel(493,299,614,180,'#010413b9');
  line(519,298,1104,298,teal,2);line(493,480,1078,480,red,2);
  text(f<1.3?'五条悟   对   两面宿傩':'开  战',800,390,f<1.3?50:92,white,'center',SERIF,900,6);
  g.restore();text('按任意键跳过',800,840,19,white)
 }else if(D.state==='end'){
  if(D.endAge>.38){
   area(0,0,W,H,'#05061248');text(D.win?'祓  除':'败  北',800,371,108,D.win?white:'#ff6258','center',SERIF,900,10)
  }
 }else if(!D.cine)hud(D,t);
 if(D.cine)cinematic(D.cine,D)
}
