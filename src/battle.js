'use strict';
// All combat is integrated at 120 Hz in world coordinates, independent of rendering.
const W=1600,H=900,FLOOR=696,CENTER=1100,LEFT=196,RIGHT=2004,STEP=1/120;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), sat=x=>clamp(x,0,1);
const mix=(a,b,t)=>a+(b-a)*t,sign=x=>x<0?-1:1;
const ease=t=>1-(1-sat(t))**3;
const clockText=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
const DOMAIN_CD={gojo:18,sukuna:10},SHRINE_DAMAGE=[1,.50,.25,.10];
const teal='#53efff',blue='#248aff',red='#ff3445',purple='#bd77ff',gold='#ffda84',mint='#79ffc6',white='#fffaf2';
const LEVELS=[
 {name:'入门',life:3300,strength:.65,delay:1.25,pace:1.32,reflex:.29},
 {name:'标准',life:6200,strength:1,delay:1,pace:1,reflex:.215},
 {name:'特级',life:8800,strength:1.32,delay:.81,pace:.76,reflex:.165}
];
const spells={
 blue:{key:'Q',name:'苍',cost:18,cd:4.2,time:.4,hit:.18,col:'#64bcff'},
 red:{key:'W',name:'赫',cost:22,cd:3.6,time:.4,hit:.16,col:'#ff6662'},
 purple:{key:'V',name:'茈',cost:28,cd:10,time:.85,hit:.38,col:'#dc92ff'},
 heal:{key:'E',name:'反转',cost:36,cd:16,time:.56,hit:.32,col:mint},
 domain:{key:'R',name:'无量空处',cost:0,cd:DOMAIN_CD.gojo,time:.6,hit:.18,col:gold}
};
const threats={
 slash:{name:'解',hint:'看准白线闪避',wind:.78,rest:.57,dmg:92},
 cleave:{name:'捌',hint:'瞬防或拉开距离',wind:.5,rest:.75,dmg:112},
 rush:{name:'突袭',hint:'迎击瞬防',wind:.6,rest:.49,dmg:84},
 sweep:{name:'地裂斩',hint:'跳起避开地面',wind:.94,rest:.66,dmg:115},
 furnace:{name:'灶 · 开',hint:'离开火圈',wind:1.28,rest:.98,dmg:182},
 web:{name:'蛛网',hint:'闪出红区',wind:1.06,rest:.76,dmg:138},
 world:{name:'空间斩',hint:'按住 S 下蹲',wind:1.85,rest:1.32,fraction:.9},
 flurry:{name:'连解',hint:'三连斩 · 持续防御',wind:.81,rest:.82,dmg:57}
};
class Fighter{
 constructor(player,hp){
  this.player=player;this.max=hp;this.hp=hp;this.trail=hp;this.domainCD=0;
  this.x=CENTER+(player?-385:385);this.y=this.vy=this.vx=0;
  this.dir=player?1:-1;this.pose=0;this.run=0;this.action=null;this.crouch=false;
  for(const key of ['hurt','stun','inv','flash','land','armor','guard','parried','dash','dcd','deflect','slow','burn','walk','phaseGuard','stagger','staggerTime'])this[key]=0;
 }
 get ground(){return this.y<=0}
 get chest(){return FLOOR-this.y-(this.crouch?94:133)}
 tick(dt){
  for(const k of ['hurt','stun','inv','flash','land','armor','parried','dash','dcd','deflect','slow','burn','phaseGuard','staggerTime'])this[k]=Math.max(0,this[k]-dt);
  this.trail=Math.max(this.hp,this.trail-(this.flash?0:dt*this.max*.45));
  this.x=clamp(this.x+this.vx*dt,LEFT,RIGHT);
  this.vx*=Math.exp(-dt*7);
  if(this.y>0||this.vy>0){
   this.vy-=2790*dt;this.y+=this.vy*dt;
   if(this.y<=0){this.y=this.vy=0;this.land=.105}
  }
  this.walk=0;
 }
}
class Duel{
 constructor(level=1,practice=false,seed=Date.now()){
  this.seed=seed>>>0;this.diff=LEVELS[level];this.level=level;this.practice=practice;
  this.p=new Fighter(true,1200);this.b=new Fighter(false,this.diff.life);
  this.state='intro';this.time=0;this.elapsed=0;this.world=0;this.phase=1;
  this.energy=100;this.limit=practice?100:10;this.timer=0;this.hitstop=0;this.slowmo=0;
  this.cd={blue:0,red:0,purple:0,heal:0};this.mark='';this.markTime=0;this.link=0;
  this.msg='';this.msgLife=0;this.msgCol=white;
  this.freeze=0;this.combo=0;this.comboTime=0;this.comboDamage=0;this.chain=0;this.chainTime=0;
  this.m=null;this.convergence=null;this.spins=0;this.spinAge=0;this.wound=0;this.learned=false;this.summoning=false;
  this.pendingShrine=false;this.lastStand=false;this.cutOutcome='';this.lastTrial=null;
  this.stats={trials:0,answers:0,cancels:0,worldCuts:0,ducked:0,summons:0,exorcised:0,maHits:0,cuts:0,water:0,shatters:0,best:0,counter:0,black:0,purple:0,domain:0,damage:0,taken:0,dodged:0};
  this.intents=[];this.events=[];this.shots=[];this.pulls=[];this.aiTimer=.68;this.last='';this.aiCount=0;
  this.clash=null;this.cine=null;this.script=0;this.trainingAI=false;this.furnaceShown=false;this.sparks=0;this.deferred=0;this.heals=2;this.yielding=false;
  this.dashDir=0;this.jumpCount=0;this.recovery=0;this.endAge=0;this.win=null;this.holdJ=0;this.kLock=0;
 }
 rnd(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 get distance(){return Math.abs(this.p.x-this.b.x)}
 get bossReady(){return (!this.practice||this.trainingAI)&&this.b.domainCD<=0}
 get playerReady(){return this.p.domainCD<=0&&!this.cutting&&!this.freeze}
 get canReply(){return this.cine?.name==='shrine'&&this.p.domainCD<=0}
 voice(name){this.event('voice',{name})}
 get cutting(){return this.b.action?.kind==='world'&&!this.b.action.fired}
 get atLastStand(){
  return !this.practice&&!this.lastStand&&this.phase===3&&this.b.hp<=this.b.max*.12
 }
 event(type,o={}){this.events.push({type,...o})}
 sound(name){this.event('sound',{name})}
 burst(x,y,col,n=14,heavy=false){this.event('burst',{x,y,col,n,heavy})}
 ring(x,y,col,size=140){this.event('ring',{x,y,col,size})}
 impact(power,stop=.04){this.hitstop=Math.max(this.hitstop,stop);this.event('shake',{power})}
 cue(text,col=white,life=1.35){this.msg=text;this.msgCol=col;this.msgLife=life}
 intent(k){let i=this.intents.findIndex(e=>e.key===k);if(i===-1)return false;this.intents.splice(i,1);return true}
 skip(){if(this.state==='intro'){this.state='play';this.timer=0;this.p.pose=this.b.pose=1;this.sound('start')}}
 castScene(name,life){this.cine={name,life,t:0};this.event('cinematic',{name});this.sound(name)}
 gain(n){this.limit=clamp(this.limit+n,0,100)}
 charge(n){this.energy=clamp(this.energy+n,0,100)}
 interceptBlue(){
  const {p,m,b}=this,dir=sign(b.x-p.x);
  const x=clamp((p.x+b.x)/2,LEFT+285,RIGHT-285);
  this.convergence={t:0,x,dir,px:p.x,py:p.y,mx:m.x,my:m.y,bx:b.x,fired:false,repelled:false};
  p.action.skyX=x;m.a=null;m.immobilized=false;m.waterPose=0;m.solid=true;m.guard=m.flash=0;
  p.dir=dir;m.dir=b.dir=-dir;b.action=null;this.pulls=[];this.shots=[];this.intents=[];
  for(let f of [b,p])f.vx=f.vy=f.hurt=f.stun=f.flash=0;
  this.sound('gather')
 }
 playInterception(dt){
  const {p,b,m,convergence:q}=this;
  q.t+=dt;
  const {t,x,dir}=q;
  const f=(a,b)=>sat((t-a)/(b-a));
  // Two moving bodies travel different arcs. Blue accelerates Gojo alone.
  b.x=mix(q.bx,x+dir*284,ease(f(0,.46)));b.y=0;b.pose=t<.86?10:23;
  m.x=mix(q.mx,x+dir*118,ease(f(0,.95)))+dir*138*ease(f(.78,1.23));
  m.y=mix(q.my,172,1-(1-f(.13,.83))**2)*(1-f(.82,1.35)**2);
  m.pose=t<.13?4:t<.38?20:t<.79?5:11;
  p.x=mix(q.px,x-dir*32,ease(f(.32,.8)))-dir*139*ease(f(.81,1.37));
  p.y=mix(q.py,182,ease(f(.34,.78)))*(1-f(.83,1.37)**2);
  p.pose=t<.25?32:t<.35?4:t<.6?16:t<.755?26:t<1?31:33;
  if(t>.765&&!q.repelled){
   q.repelled=true;this.sound('heavy');this.burst(x+dir*75,FLOOR-327,gold,25,true);
   this.event('shake',{power:13});this.event('arc',{x:p.x,y:p.chest,dir,col:teal,step:0})
  }
  if(t>.98&&!q.fired){
   q.fired=true;this.sound('water');this.burst(x,FLOOR-534,teal,20)
  }
  if(t>=1.41){
   this.convergence=null;p.y=m.y=0;p.action.fired=true;p.action.t=p.action.hit;
   p.pose=23;this.release('purple')
  }
 }
 nearest(){
  const m=this.m;
  return m?.alive&&m.solid&&Math.abs(m.x-this.p.x)<Math.min(289,this.distance-8)?m:this.b
 }
 turnWheel(){
  this.spins++;this.spinAge=0;this.sound('wheel');
  const actor=this.m?.alive?this.m:this.b;
  this.event('wheel',{x:actor.x,y:FLOOR-actor.y-(actor===this.b?322:417)})
 }
 trackWheel(){
  if(this.practice||this.m)return;
  if(this.phase===1&&this.b.hp>this.b.max*.32)return;
  const v=this.b.hp/this.b.max,target=v<=.32?4:v<=.44?3:v<=.56?2:1;
  if(target>this.spins&&(this.spinAge>.34||this.spins===0))this.turnWheel();
  if(v<=.32&&this.phase<=2&&this.freeze>0){
   this.freeze=0;this.event('shatter',{x:CENTER,y:350});this.sound('shatter')
  }
 }
 callGeneral(){
  if(this.summoning||this.m||this.state!=='play')return;
  this.summoning=true;this.spins=4;this.stats.summons++;this.intents=[];
  this.b.action=null;this.b.pose=10;this.p.action=null;this.p.guard=0;
  this.shots=[];this.pulls=[];this.script=0;this.msgLife=0;
  this.castScene('summon',1.78);this.voice('summon')
 }
 arrive(){
  this.summoning=false;const p=this.p,b=this.b;
  for(const f of [p,b]){
   f.vx=f.vy=f.stun=f.y=f.hurt=f.flash=f.dash=f.guard=0
  }
  const side=sign(b.x-p.x);
  if(this.distance<565){
   const mid=clamp((p.x+b.x)/2,LEFT+320,RIGHT-320);
   p.x=mid-side*315;b.x=mid+side*315
  }
  p.dir=side;b.dir=-side;b.pose=35;p.pose=1;
  this.m=new DivineGeneral(this);
  if(this.freeze)this.m.breakIn=1.55;
  this.sound('wheel');this.spinAge=0;
  this.event('shake',{power:9})
 }
 resetBoss(){
  this.b=new Fighter(false,this.diff.life);this.b.x=clamp(this.p.x+(this.p.x<CENTER?420:-420),LEFT,RIGHT);
  this.b.dir=sign(this.p.x-this.b.x);this.phase=1;this.aiTimer=.9;this.freeze=0;this.shots=[];this.pulls=[];
  this.combo=this.comboTime=0;this.m=null;this.spins=0;this.wound=0;this.summoning=false;this.learned=false;
  this.lastStand=false;this.cutOutcome='';this.pendingShrine=false;this.p.domainCD=0;this.lastTrial=null;
 }
 update(dt,held=new Set(),taps=[]){
  this.time+=dt;
  const p=this.p,b=this.b;
  if(this.state==='intro'){
   this.timer+=dt;
   if(this.timer>1.28){p.pose=b.pose=1}
   if(this.timer>=2.25||taps.length)this.skip();
   return
  }
  if(this.state==='end'){
   this.endAge+=dt;
   const loser=this.win?b:p,winner=this.win?p:b;
   loser.tick(dt*.65);loser.pose=this.endAge<.34?9:this.endAge<.86?20:21;
   winner.pose=this.endAge<.28?winner.pose:0;
   return
  }
  this.elapsed+=dt;
  if(this.convergence){this.playInterception(dt);return}
  if(this.cine){
   if(this.canReply&&taps.includes('R')){
    this.stats.answers++;this.cancelDomains('sukuna');return
   }
   if(this.cine.name==='purple'&&this.limit>=100&&held.has('V')&&!this.freeze){
    this.cine.charge=(this.cine.charge||0)+dt;
    if(this.cine.charge>=.43){
     this.cine.max=true;this.cine.life=1.32;this.p.action.max=true;this.limit=0;this.sound('black')
    }
   }
   this.cine.t+=dt;
   if(this.cine.t>=this.cine.life){
    const which=this.cine.name;this.cine=null;
    if(which==='purple'&&this.m?.alive)this.interceptBlue();
    if(which==='inferno'){this.sound('large')}
    if(which==='domain')this.unlimited();
    if(which==='collision'){
     this.sound('shatter');this.impact(14,.055);
     this.cue('领域相抵  ·  双方领域消散',gold,1.18);
     if(this.phase===3&&!this.practice)this.callGeneral()
    }
    if(which==='shrine'){
     if(this.p.domainCD<=0)this.cancelDomains('sukuna');
     else this.openClash()
    }
    if(which==='summon')this.arrive();
   }return
  }
  if(this.clash){this.tickClash(dt,taps);return}
  if(this.atLastStand)this.beginLastStand();
  for(const key of taps){
   this.intents=this.intents.filter(a=>a.key!==key);
   const buffer={R:.65,Q:.41,W:.45,V:.78,E:.36,LMB:.22,RMB:.195,Shift:.22};
   this.intents.push({key,t:buffer[key]||.18});
  }
  if(this.hitstop>0){this.hitstop-=dt;return}
  if(this.slowmo>0){this.slowmo-=dt;dt*=.4}
  this.world+=dt;this.spinAge+=dt;this.wound=Math.max(0,this.wound-dt);
  for(const f of [p,b])f.domainCD=f.domainCD<=dt+1e-8?0:f.domainCD-dt;
  for(const i of this.intents)i.t-=dt;
  this.intents=this.intents.filter(i=>i.t>0);
  for(const k of ['comboTime','chainTime','markTime','link','freeze','sparks','msgLife','kLock','recovery'])this[k]=Math.max(0,this[k]-dt);
  if(!this.comboTime)this.combo=0;
  if(!this.chainTime)this.chain=0;
  if(!this.markTime)this.mark='';
  for(const k in this.cd)this.cd[k]=Math.max(0,this.cd[k]-dt*(this.practice?2:1));
  if(this.practice){this.energy=100;this.gain(dt*28);this.heals=2}
  else if(!p.guard)this.charge(dt*(this.freeze?19:8));
  p.tick(dt);b.tick(dt);
  if(p.ground)this.jumpCount=0;
  if(!p.action&&!p.dash)p.dir=sign(this.nearest().x-p.x);
  if(!b.action&&!this.freeze)b.dir=sign(p.x-b.x);
  this.control(dt,held);
  if(this.cine||this.state!=='play')return;
  if(this.atLastStand)this.beginLastStand();
  this.magic(dt);
  if(this.state!=='play')return;
  if(this.atLastStand)this.beginLastStand();
  this.trackWheel();
  if(this.m?.alive&&!this.cutting)this.m.update(this,dt);
  if(this.cine||this.state!=='play')return;
  if(!this.freeze&&(this.cutting||!this.m?.alive||this.m.freeBoss))this.brain(dt);
  if(this.cine||this.state!=='play')return;
  if(this.distance<104&&!p.dash&&p.y<145&&b.y<145&&!b.action?.moving){
   let d=sign(b.x-p.x),mid=clamp((b.x+p.x)*.5,LEFT+52,RIGHT-52);
   p.x=mid-d*52;b.x=mid+d*52;
  }
  for(const f of [p,b])f.x=clamp(f.x,LEFT,RIGHT);
  this.animate(p,dt);this.animate(b,dt);
 }


 control(dt,held){
  const p=this.p,b=this.b;
  const move=Number(held.has('D'))-Number(held.has('A'));
  p.crouch=false;
  // A valid domain input beats queued attacks, guards, dashes and hit recovery.
  if(!this.cutting&&this.intent('R')){
   if(this.playerReady){this.castVoid();return}
   this.cue('无量空处冷却  '+p.domainCD.toFixed(1)+' 秒',gold,.8)
  }
  if(p.stun>0){p.guard=0;return}
  if(held.has('S')){
   if(!p.ground)p.vy=Math.min(-1100,p.vy);
   else if(!p.action||p.action.fired||this.cutting){
    p.action=null;p.dash=p.vy=p.guard=p.deflect=0;p.crouch=true;
    this.intents.length=0;return
   }
  }
  if(p.dash>0){
   p.x+=this.dashDir*1710*dt;
   if(p.dash<=dt){p.dir=sign(b.x-p.x);this.burst(p.x,p.chest,teal,8)}
   return
  }
  let a=p.action;
  if(a){
   a.t+=dt;
   if(a.t<a.hit&&a.kind==='j'&&Math.abs(this.nearest().x-p.x)>109){
    p.x+=p.dir*Math.min(dt*(a.air?910:700),Math.abs(this.nearest().x-p.x)-109)
   }
   if(!a.fired&&a.t>=a.hit){
    a.fired=true;
    if(a.kind==='j')this.strike(a);
    else this.release(a.kind)
   }
   if(this.state!=='play'||this.atLastStand)return;
   if(a.t>=a.time){p.action=null;a=null}
  }
  const cancel=!a||(a.kind==='j'&&a.fired&&a.t>a.hit+.045)||(a.fired&&a.t>a.time-.13);
  if(!cancel)return;
  if(!p.dcd&&this.intent('Shift')){
   this.dashDir=move||p.dir;p.dash=.168;p.inv=.275;p.dcd=.75;
   p.action=null;p.guard=0;p.deflect=0;
   this.event('dash',{x:p.x,y:p.chest,dir:this.dashDir,col:teal});this.sound('dash');
   return
  }
  if(!a&&this.intent('Space')&&this.jumpCount<2){
   this.jumpCount++;p.vy=this.jumpCount===2?850:1160;p.guard=0;
   this.ring(p.x,FLOOR-p.y,teal,95);this.sound('jump')
  }
  if(p.y>287&&p.vy>0)p.vy=0;
  const defend=this.intent('RMB');
  if((held.has('RMB')||defend||(p.guard&&p.deflect>0))&&this.energy>0&&!this.kLock){
   if(!p.guard){p.deflect=.185;this.sound('shield')}
   p.action=null;p.guard+=dt;this.charge(-dt*9);
   if(this.energy<=0){p.guard=0;this.kLock=1.1;this.cue('咒力耗尽',red)}
   return
  }
  if(p.guard)this.kLock=.125;
  p.guard=0;p.deflect=0;
  if(this.cutting){
   this.intents.length=0;
   if(move){p.walk=move;p.x+=move*dt*(p.ground?480:415)}
   return
  }
  for(const k of ['purple','heal','blue','red']){
   const sp=spells[k];
   if(k==='purple'&&!this.link&&(this.intents.some(i=>i.key==='Q'||i.key==='W')||a&&!a.fired))continue;
   if(!this.intent(sp.key))continue;
   if(this.cd[k]>0){this.cue(sp.name+'  冷却中',white,.6);continue}
   if(k==='purple'&&!this.link){this.cue('先衔接「苍」与「赫」',purple,1.3);continue}
   if(k==='heal'&&(!this.heals||p.hp>=p.max)){this.cue(this.heals?'生命已满':'反转次数耗尽',mint,.8);continue}
   if(this.energy<sp.cost){this.cue('咒力不足  /  体术命中可回复',teal,1);continue}
   this.charge(-sp.cost);this.cd[k]=sp.cd;
   p.action={kind:k,t:0,hit:sp.hit,time:sp.time};p.dir=sign(b.x-p.x);
   this.voice(k);
   if(k==='purple'){
    this.link=0;p.inv=sp.time+.16;p.pose=10;this.castScene('purple',.88)
   }else this.sound('gather');
   return
  }
  if(a)return;
  let tapped=this.intent('LMB');
  if(held.has('LMB')||tapped){
   const air=!p.ground;
   const step=air?0:this.chain%3;
   const black=!air&&step===2&&this.chainTime>.22&&this.chainTime<.59&&tapped;
   let hit=air?.135:[.085,.115,.17][step],time=air?.32:[.235,.28,.45][step];
   p.action={kind:'j',step,t:0,hit,time,air,black};
   if(air)p.vy=Math.min(-550,p.vy);
   this.sound('swing');return
  }
  if(move){p.walk=move;p.x+=move*dt*(p.ground?480:415)}
 }
 strike(a){
  const p=this.p,b=this.b,d=p.dir;
  const y=p.chest+(a.air?78:0);
  this.event('arc',{x:p.x,y,dir:d,step:a.step,col:a.black?red:teal});
  const range=a.air?245:[203,246,223][a.step];
  const onBoss=this.distance<=range&&Math.abs(p.y-b.y)<=(a.air?238:155)&&d*(b.x-p.x)>=-30;
  const m=this.m,onM=m?.alive&&m.solid&&Math.abs(m.x-p.x)<range+48&&d*(m.x-p.x)>-70&&Math.abs(m.y-p.y)<224;
  if(!onBoss&&!onM){this.chain=0;return}
  const dmg=Math.round((a.black?190:a.air?68:[40,56,87][a.step])*(this.wound?.5:1));
  this.chain=a.air?0:(a.step+1)%3;this.chainTime=.77;
  this.charge(a.black?28:10);
  if(a.black){
   this.stats.black++;this.sparks=8;this.gain(18);this.event('black',{x:onBoss?b.x:m.x,y:onBoss?b.chest:m.chest});this.sound('black');this.voice('black');
   this.cue('黑 闪  ·  咒力输出提升',gold,1.45);this.slowmo=.28
  }
  if(onM)m.damage(this,dmg,a.black?'black':'melee',!onBoss);
  if(onBoss)this.hitBoss(dmg,a.black?'black':'j',a.black?1540:a.step===2?1070:180,a.black?760:a.step===2?470:0);
 }
 release(k){
  const p=this.p,b=this.b,d=sign(b.x-p.x);p.dir=d;
  const x=p.x+d*136,y=p.chest-33;
  this.sound(k);
  if(k==='blue'||k==='red'){
   if(this.mark&&this.mark!==k){
    this.link=5;this.markTime=0;this.mark='';
    this.cue('术式融合   ·   按 V 释放「茈」','#e4b4ff',2.1);this.sound('ready')
   }else{this.mark=k;this.markTime=4}
  }
  if(k==='blue'){
   if(this.m?.alive)this.m.resistBlue(this);
   const tx=clamp(p.x+d*157,LEFT,RIGHT);
   this.pulls=[{x:tx,y:FLOOR-122,age:0,life:.64,from:b.x}];
   this.ring(tx,FLOOR-122,teal,255);this.burst(tx,FLOOR-122,teal,22);
   this.hitBoss(86,k,0,0);
  }
  if(k==='red'){
   this.pulls=[];
   this.shots.push({x:p.x+d*65,y,dir:d,v:1580,life:1.5});
   this.ring(x,y,red,171);
  }
  if(k==='purple'){
   this.pulls=[];this.stats.purple++;
   const max=p.action.max;
   this.msgLife=0;
   if(this.m?.alive){
    const X=p.action.skyX??clamp((p.x+b.x+this.m.x)/3,LEFT,RIGHT);
    this.event('nova',{x:X,y:FLOOR-534,max});this.m.damage(this,this.m.hp,'purple',false)
   }else this.event('beam',{x:p.x+90*d,y,dir:d,end:b.x,by:b.chest,max});
   this.slowmo=max?.52:.38;
   if(max){this.cue('虚式 · 茈   200%',purple,1.3);this.impact(30,.127)}
   this.hitBoss(max?940:470,k,2230,585)
  }
  if(k==='heal'){
   const n=Math.min(p.max-p.hp,260);p.hp+=n;this.wound=0;this.heals--;this.ring(p.x,p.chest,mint,200);
   this.event('number',{x:p.x,y:p.chest-100,text:'+'+n,col:mint,big:true});
   this.event('heal',{x:p.x,y:p.chest});p.inv=.3
  }
 }
 magic(dt){
  const b=this.b;
  for(const s of this.pulls){
   s.age+=dt;
   if(s.age<.39){
    b.x=mix(s.from,s.x,ease(s.age/.39));b.vx=0;
    if(!b.action)b.stun=Math.max(b.stun,.05)
   }
  }
  this.pulls=this.pulls.filter(o=>o.age<o.life);
  for(const s of this.shots){
   s.life-=dt;
   s.x+=s.dir*dt*s.v;
   s.y=mix(s.y,b.chest,sat(13*dt));
   if(this.m?.intercept(this,s)){s.life=0;continue}
   if((b.x-s.x)*s.dir<67&&Math.abs(b.x-s.x)<144){
    s.life=0;this.burst(b.x,b.chest,red,32,true);this.ring(b.x,b.chest,'#ff493f',271);
    this.hitBoss(138,'red',1730,450);this.sound('blast')
   }
  }
  this.shots=this.shots.filter(o=>o.life>0)
 }


 hitBoss(amount,kind,push,lift){
  if(this.state!=='play'||this.cutting)return;
  const p=this.p,b=this.b,d=sign(b.x-p.x);
  let heavy=['purple','black','counter'].includes(kind);
  if(this.sparks&&kind!=='black')amount=Math.round(amount*1.2);
  if(this.freeze)amount=Math.round(amount*1.15);
  if(!this.practice&&this.phase<3)amount=Math.min(amount,Math.max(0,b.hp-Math.ceil(b.max*.14)));
  if(!this.practice&&!this.lastStand)amount=Math.min(amount,Math.max(0,b.hp-1));
  amount=Math.min(amount,b.hp);
  if(!amount)return;
  if(!this.combo)this.comboDamage=0;
  this.combo++;this.comboDamage+=amount;this.comboTime=1.65;
  this.stats.best=Math.max(this.stats.best,this.combo);this.stats.damage+=amount;
  if(!this.freeze)this.gain(1+amount*.032);
  b.hp=Math.max(0,b.hp-amount);b.flash=.09;
  b.stagger+=amount;b.staggerTime=1.3;
  const breakGuard=b.stagger>=310+this.phase*65;
  if((breakGuard&&!b.armor)||heavy){
   if(breakGuard&&!heavy&&b.action)this.cue('破势',gold,.65);
   b.stagger=0;b.armor=3.4;b.action=null;b.stun=heavy?.69:.5;this.aiTimer=.23;
  }
  if(!b.action||b.action.fired||this.freeze){
   b.hurt=heavy?.38:.16;
   if(!this.freeze){b.vx=push*d;b.vy=lift}
   else{b.vx=b.vy=0;b.y=0}
  }
  const col=kind==='purple'?purple:kind==='red'||kind==='black'?red:kind==='counter'?gold:teal;
  this.burst(b.x,b.chest,col,heavy?45:13,heavy);
  this.event('number',{x:b.x+24*d,y:b.chest-133,text:String(amount),col:heavy?gold:white,big:heavy});
  if(heavy&&kind==='counter')this.ring(b.x,b.chest,col,320);
  this.impact(heavy?21:7,heavy?.088:.041);this.sound(heavy?'heavy':'hit');
  if(b.hp<=0){
   if(this.practice){this.resetBoss();this.cue('训练目标已重置',teal)}
   else this.finish(true)
  }
 }
 hurtPlayer(raw,kind,from){
  const p=this.p,b=this.b;
  if(this.state!=='play')return;
  const d=sign(p.x-from),unblock=kind==='world'||kind==='shrine'||kind.startsWith('ma:');
  if(kind==='world'&&p.ground&&p.crouch){
   this.stats.ducked++;this.cutOutcome='safe';
   this.cue('下蹲成功  ·  反击机会',teal,1.25);this.sound('ready');this.slowmo=.21;return
  }
  if(p.inv&&kind!=='shrine'&&kind!=='world'){
   if(p.dash||p.dcd>.46){
    this.gain(10);this.stats.dodged++;this.cue('瞬 移  ·  回 避',teal,.9);this.slowmo=.165;
    this.sound('ready')
   }return
  }
  if(p.guard&&!unblock&&p.deflect>0){
   this.stats.counter++;this.gain(14);this.charge(20);p.inv=.48;
   this.cue('无下限  ·  瞬防反击',gold,1);this.slowmo=.27;
   this.ring(p.x,p.chest,gold,228);this.sound('parry');
   this.event('counter',{x:p.x,y:p.chest,tx:b.x,ty:b.chest});
   this.hitBoss(135,'counter',980,320);return
  }
  if(p.guard&&!unblock&&this.energy>=14){
   this.charge(-14);p.inv=.12;p.vx=d*205;
   this.ring(p.x,p.chest,teal,152);this.burst(p.x,p.chest,teal,12);
   this.sound('block');this.impact(3,.027);this.gain(4);return
  }
  let n=kind==='world'||kind==='shrine'?raw:Math.round(raw*this.diff.strength);
  if(kind==='world'){this.cutOutcome='hit';p.dash=0;this.cue('空间斩命中  ·  仅能下蹲躲避',red,1.5)}
  p.crouch=false;
  this.stats.taken+=n;this.gain(n*.095);this.comboTime=0;this.chainTime=0;
  p.hp=Math.max(0,p.hp-n);p.inv=.23;p.flash=.14;p.hurt=.23;p.stun=.21;
  if(kind==='ma:rend'){
   this.wound=4;this.cue('右臂负伤 · 体术减半，可用反转术式恢复',gold,2)
  }
  p.guard=0;p.action=null;p.vx=(raw>110?1220:591)*d;p.vy=raw>110?475:170;
  this.burst(p.x,p.chest,red,23,true);
  this.event('number',{x:p.x,y:p.chest-140,text:'−'+n,col:'#ff938b',big:true});
  this.event('damage');this.impact(raw>130?18:10,.06);this.sound('hurt');
  if(!p.hp){
   if(this.practice)p.hp=p.max;
   else this.finish(false)
  }
 }
 finish(win){
  this.state='end';this.win=win;this.timer=0;this.hitstop=0;this.clash=null;this.cine=null;
  this.p.crouch=false;
  if(this.m?.alive)this.m.vanish(this,false);
  this.shots=[];this.pulls=[];this.p.action=this.b.action=null;this.p.guard=this.p.dash=0;
  this.event('finish',{win});this.sound(win?'win':'loss')
 }
 castVoid(){
  if(!this.playerReady)return;
  if(this.bossReady){this.cancelDomains('gojo');return}
  const p=this.p;
  p.domainCD=DOMAIN_CD.gojo;
  p.action=null;p.guard=p.dash=p.stun=p.hurt=0;p.pose=32;p.crouch=false;
  this.intents=[];this.castScene('domain',2.95);this.voice('domain')
 }
 castShrine(){
  if(!this.bossReady||this.cutting||this.lastStand)return;
  this.pendingShrine=false;this.b.domainCD=DOMAIN_CD.sukuna;
  this.p.action=this.b.action=null;this.b.pose=10;this.p.pose=8;
  this.p.guard=this.p.dash=0;this.p.crouch=false;
  this.shots=[];this.pulls=[];this.intents=[];
  this.script=1;
  this.castScene('shrine',2.95);this.voice('shrine')
 }
 cancelDomains(opener){
  if(opener==='sukuna')this.script=1;
  this.p.domainCD=DOMAIN_CD.gojo;this.b.domainCD=DOMAIN_CD.sukuna;
  this.pendingShrine=false;this.freeze=this.hitstop=this.slowmo=this.msgLife=0;
  this.clash=null;this.intents=[];this.shots=[];this.pulls=[];
  this.stats.cancels++;this.stats.domain++;this.aiTimer=1;
  for(const f of [this.p,this.b]){
   f.action=null;f.pose=10;f.crouch=false;
   f.y=f.vx=f.vy=f.dash=f.guard=f.deflect=f.stun=f.flash=f.hurt=0
  }
  const m=this.m;
  if(m?.alive){
   if(m.a&&!m.a.fired&&m.turn>0)m.turn--;
   m.immobilized=false;m.a=null;m.y=m.waterPose=m.breakIn=0;m.solid=true;
   m.freeBoss=false;m.pose=1;m.wait=.6
  }
  this.castScene('collision',opener==='gojo'?3.54:2.84);this.cine.opener=opener;
  this.voice(opener==='gojo'?'both':'reply')
 }
 beginLastStand(){
  const p=this.p,b=this.b;
  this.lastStand=true;this.pendingShrine=false;this.stats.worldCuts++;this.script=0;
  if(this.freeze){this.event('shatter',{x:CENTER,y:356});this.sound('shatter')}
  this.freeze=this.slowmo=this.msgLife=0;
  this.shots=[];this.pulls=[];this.intents=[];p.action=null;
  p.stun=p.hurt=0;
  b.stun=b.vy=b.vx=b.y=b.hurt=b.flash=0;
  b.dir=sign(p.x-b.x);b.pose=22;
  if(this.m?.alive){
   const m=this.m;
   m.a=null;m.y=m.breakIn=m.waterPose=m.hold=0;
   m.immobilized=false;m.solid=true;m.freeBoss=m.sawBoss=true;m.step=0;m.pose=1
  }
  this.beginAttack('world')
 }
 brain(dt){
  const p=this.p,b=this.b;
  if(this.practice&&!this.trainingAI)return;
  if(!b.staggerTime)b.stagger=0;
  const pct=b.hp/b.max;
  const mustAdvance=pct<=.32;
  if(this.phase<3&&pct<=(this.phase===1?.69:.32)&&(mustAdvance||(!p.action||p.action.kind==='j'||p.action.fired)&&!p.dash&&(!this.link||this.cd.purple)&&!b.stun)&&!this.practice){
   this.phase++;
   this.pendingShrine=true;
   if(this.bossReady)this.castShrine();
   else if(this.phase===3)this.callGeneral();
   else{this.script=1;this.aiTimer=.64}
   return
  }
  if(this.pendingShrine&&this.bossReady&&!this.lastStand&&!b.action&&(!p.action||p.action.fired)){
   this.castShrine();return
  }
  if(b.stun>0)return;
  if(!b.action){
   this.aiTimer-=dt;
   if(this.aiTimer>0){
    if(this.distance>300&&this.aiTimer<.57&&b.ground&&!b.hurt){
     b.walk=b.dir;b.x+=dt*b.dir*(260+this.phase*65)
    }
    return
   }
   const dist=this.distance;
   let pool=dist<249?['cleave','cleave','slash','sweep']:['slash','rush','rush','sweep'];
   if(this.phase>1)pool.push('flurry','web','furnace');
   if(this.learned)pool.push('flurry');
   pool=pool.filter(s=>s!==this.last);
   let kind=pool[Math.floor(this.rnd()*pool.length)];
   if(!this.aiCount)kind='slash';
   if(this.script){kind=this.phase===2?'furnace':'flurry';this.script=0}
   this.beginAttack(kind);return
  }
  const a=b.action;
  a.t+=dt;
  const k=a.kind,r=a.t/a.wind;
  if(k==='world'&&!a.fired){
   b.dir=sign(p.x-b.x);
   if(r>=.72&&!a.ping){this.sound('ping');this.voice('world');a.ping=true}
  }else if(r<.64){
   a.x=clamp(p.x+(this.phase>1&&k!=='rush'?p.walk*67:0),LEFT,RIGHT);
   a.y=p.chest;a.dir=sign(p.x-b.x);b.dir=a.dir;
  }
  if(k==='rush'&&r>.68&&!a.fired){
   if(!a.moving){a.moving=true;a.start=b.x;this.sound('dash');this.event('dash',{x:b.x,y:b.chest,dir:b.dir,col:red})}
   b.x=mix(a.start,a.x-a.dir*110,ease((r-.68)/.32));
  }
  if(k==='cleave'&&r<.75&&this.distance>135)b.x+=dt*465*b.dir;
  if(a.t>=a.wind+a.count*.34&&a.count<(k==='flurry'?3:1)){
   a.count++;a.fired=true;a.moving=false;this.execute(a);
   if(b.action!==a||this.state==='end')return
  }
  if(a.t>a.wind+threats[k].rest*this.diff.pace+(k==='flurry'?.68:0)){
   b.action=null;this.aiTimer=(.4+this.rnd()*.26)*this.diff.pace*(1.12-this.phase*.14)
  }
 }
 beginAttack(k){
  const b=this.b,p=this.p;
  const wind=threats[k].wind*this.diff.delay*(k==='world'?1:1.06-.06*this.phase);
  b.action={kind:k,t:0,wind,x:p.x,y:p.chest,dir:b.dir,fired:false,count:0};
  if(k==='world'){b.action.y=FLOOR-223;this.sound('sever')}
  if(k==='furnace')this.voice('furnace');
  if(k==='rush')this.voice('challenge');
  this.last=k;this.aiCount++;this.sound(k==='furnace'||k==='world'?'large':'warn');
  if(k==='furnace'&&!this.furnaceShown){this.furnaceShown=true;this.castScene('inferno',1.05)}
 }
 execute(a){
  const p=this.p,b=this.b,k=a.kind;
  if((k==='slash'||k==='flurry'||k==='cleave')&&a.count===1)this.voice('slash');
  let x=a.x,y=a.y,d=a.dir,hit=false;
  const dx=Math.abs(p.x-x);
  if(k==='world'){
   this.intents.length=0;
   this.event('slice',{x:CENTER,y,angle:0,size:2150,big:true,dir:b.dir});
   this.impact(22,.078);this.sound('rend');
   this.hurtPlayer(Math.round(p.max*threats.world.fraction),k,b.x);return
  }else if(k==='rush'||k==='cleave'){
   x=b.x+d*130;y=b.chest;
   hit=this.distance<234&&p.y<161;
   this.event('arc',{x:b.x,y,dir:d,col:red,step:k==='rush'?0:1});
   this.event('slice',{x,y,angle:k==='rush'?.12:-d*.8,size:220})
  }else if(k==='sweep'){
   hit=p.y<92;
   this.event('slice',{x:CENTER,y:FLOOR-42,angle:0,size:1280});
   for(let i=0;i<9;i++)this.burst(230+i*215,FLOOR-6,red,6)
  }else if(k==='web'||k==='furnace'){
   hit=dx<(k==='web'?185:225);
   this.event(k,{x,y:FLOOR-20});this.impact(14,.025);
   if(k==='furnace')this.event('firetrail',{x:b.x,y:b.chest,tx:x,ty:FLOOR-88});
   this.burst(x,FLOOR-52,k==='web'?red:'#ff9a39',36,true)
  }else{
   if(k==='flurry'&&a.count>1){x=p.x;y=p.chest}
   let angle=d*(a.count%2?-.46:.44);
   hit=Math.abs((p.chest-y)-(p.x-x)*Math.tan(angle))<126&&Math.abs(p.x-x)<475;
   this.event('slice',{x,y,angle,size:540})
  }
  this.sound(k==='furnace'?'blast':'cut');
  if(hit)this.hurtPlayer(threats[k].dmg,k,b.x)
 }


 unlimited(){
  const b=this.b,p=this.p;
  this.freeze=4.5;this.stats.domain++;this.energy=100;this.cd.blue=this.cd.red=0;
  b.action=null;b.stun=b.hurt=b.vy=b.vx=b.y=0;b.pose=9;p.pose=10;p.inv=.35;
  this.aiTimer=.55;this.ring(p.x,p.chest,teal,1800);this.impact(15,.08);
  this.cue('必中  ·  伤害提升 15%',teal,1.15);this.sound('void');
  if(this.phase===3&&!this.m&&!this.practice)this.callGeneral();
  if(this.m?.alive)this.m.breakIn=1.55;
 }
 openClash(){
  if(this.p.domainCD<=0){this.cancelDomains('sukuna');return}
  this.stats.trials++;
  this.clash={t:0,idx:0,target:1.8,ok:0,marks:[],result:'',until:0,lock:false};
  this.p.action=this.b.action=null;this.p.guard=0;this.intents=[];
  for(const f of [this.p,this.b]){f.y=f.vy=f.vx=f.hurt=f.flash=f.stun=0;f.pose=10}
  this.script=1;this.sound('large')
 }
 tickClash(dt,taps){
  const c=this.clash;c.t+=dt;
  const offset=c.t-c.target,range=this.diff.reflex;
  if(c.done){
   if(c.t>c.until){
    this.clash=null;this.aiTimer=1.15;
    const damage=c.ok?Math.round(this.p.max*SHRINE_DAMAGE[c.ok]):this.p.hp;
    this.lastTrial={ok:c.ok,damage};
    this.cue(c.ok?'成功 '+c.ok+'/3  ·  生命 −'+damage:'伏魔御厨子  ·  斩杀',red,1.5);
    this.event('web',{x:this.p.x,y:FLOOR-45});this.hurtPlayer(damage,'shrine',this.b.x);
    if(this.phase===3&&this.state==='play')this.callGeneral();
   }return
  }
  if(!c.ping&&offset>=-range){this.sound('ping');c.ping=true}
  if(((taps.includes('Space')||taps.includes('LMB'))&&offset>-.8)||offset>range){
   const ok=Math.abs(offset)<=range;
   c.marks.push(ok);if(ok)c.ok++;
   c.result=ok?'成 功':offset<-range?'过 早':'错 过';c.until=c.t+.48;
   this.sound(ok?'parry':'cut');this.event('shake',{power:ok?5:13});
   c.idx++;c.target+=1.13;c.ping=false;
   if(c.idx===3){c.done=true;c.until=c.t+.6}
  }
 }
 animate(f,dt){
  const a=f.action;
  if(f===this.b&&this.m?.alive&&this.m.waterPose&&!this.freeze){f.pose=this.m.waterPose;return}
  if(f===this.b&&this.freeze){f.pose=f.flash?9:0;return}
  if(f.dash){f.pose=3;return}
  if(f.hurt){f.pose=f.y>26?19:9;return}
  if(f.stun>.18){f.pose=f.stun>.4?20:35;return}
  if(f.crouch){f.pose=4;return}
  if(f.guard){f.pose=8;return}
  if(a){
   const k=a.kind;
   if(f.player){
    if(k==='j'){
     const u=a.t/a.time;
     if(a.air)f.pose=a.fired?18:17;
     else if(a.step===0)f.pose=u<.23?26:u<.67?5:u<.86?27:25;
     else if(a.step===1)f.pose=u<.25?28:u<.44?29:u<.76?6:28;
     else if(a.black)f.pose=u<.24?30:u<.34?26:u<.72?31:u<.88?27:25;
     else f.pose=u<.16?26:u<.36?4:u<.78?7:25;
    }else if(k==='heal')f.pose=32;
    else if(k==='purple')f.pose=a.fired?23:22;
    else f.pose=a.fired?11:k==='red'?32:10
   }else{
    const t=a.t/a.wind;
    f.pose=a.fired?(a.t-a.wind-(a.count-1)*.34>.32?1:({rush:27,sweep:6,cleave:6,slash:32,furnace:23,web:6,world:32,flurry:a.count%2?11:6})[k]):
      k==='rush'?(t>.68?3:26):k==='cleave'||k==='sweep'?(t<.5?30:4):k==='furnace'?33:k==='world'&&t<.54?22:10
   }
   return
  }
  if(f.y>0){f.pose=f.walk===-f.dir?34:f.vy>480?16:17;return}
  if(f.land){f.pose=4;return}
  if(f.walk){
   f.run+=dt*12;f.pose=12+Math.floor(f.run)%4;return
  }
  f.pose=this.distance>540?(f.hp/f.max<.16?35:24):(Math.sin(this.world*3+(f.player?0:2))>.3?25:1)
 }
}
if(typeof module!=='undefined')module.exports={Duel,STEP,LEVELS,threats,spells,DOMAIN_CD,SHRINE_DAMAGE};


// The general has its own position, attack states and adaptation history.
// The two attackers share a wind-up schedule so both hazards can be read.
const MA_PATTERN={
 shadow:{name:'影袭 · 退魔之剑',hint:'白圈合拢前跳起或瞬移',wind:1.32,rest:.62},
 tandem:{name:'跃斩 · 满象穿血',hint:'避开落点，再跳过水线',wind:1.24,rest:.98},
 rend:{name:'空间飞斩',hint:'无视无下限 · 跳跃或瞬移',wind:1.32,rest:.89},
 sword:{name:'退魔之剑',hint:'瞬移穿过斩击',wind:.92,rest:.63},
 fist:{name:'突进重拳',hint:'跃起或拉开距离',wind:.79,rest:.54}
};
class DivineGeneral{
 constructor(d){
  this.alive=true;this.solid=false;this.max=[525,735,965][d.level];this.hp=this.max;
  this.x=d.b.x+d.b.dir*202;this.y=0;this.dir=d.b.dir;this.pose=16;
  this.age=0;this.ageSinceHit=0;this.red=0;this.guard=0;this.flash=0;this.breakIn=0;this.step=0;
  this.turn=0;this.wait=.12;this.a=null;this.freeBoss=false;this.waterPose=0;
  this.vanishAge=0;this.hold=0;this.immobilized=false;this.line=null;
 }
 get chest(){return FLOOR-this.y-195}
 get warn(){
  const a=this.a;
  if(!a)return null;
  if(!a.fired&&a.kind==='shadow'){
   if(a.attempted)return {name:'退魔之剑',hint:this.immobilized?'影缚 · 无下限失效':'远离落点',t:sat((a.t/a.wind-.71)/.29)};
   return {name:MA_PATTERN.shadow.name,hint:MA_PATTERN.shadow.hint,t:a.t/(a.wind*.71)}
  }
  if(!a.fired)return {name:MA_PATTERN[a.kind].name,hint:MA_PATTERN[a.kind].hint,t:a.t/a.wind};
  if(a.kind==='tandem'&&!a.water)return {name:'宿傩 · 满象穿血',hint:'跳过水线',t:(a.t-a.wind)/a.follow};
  return null
 }
 resistBlue(d){
  if(!this.solid)return;
  this.guard=.23;
  d.event('number',{x:this.x,y:this.chest-92,text:'苍 · 已适应',col:gold});
  d.ring(this.x,this.chest,gold,154)
 }
 intercept(d,s){
  // Intercept a shot only if the shikigami actually stands in its path.
  if(!this.alive||!this.solid||this.y>142||Math.abs(s.y-this.chest)>178)return false;
  if((this.x-d.p.x)*s.dir<=0||(this.x-d.b.x)*s.dir>52||Math.abs(this.x-s.x)>101)return false;
  const n=[192,112,52,0][this.red];
  this.guard=.28;this.red=Math.min(3,this.red+1);d.turnWheel();
  this.damage(d,n,'red',true);d.ring(this.x,this.chest,red,196);
  if(this.alive)d.cue(this.red>=3?'魔虚罗已适应「赫」':'法轮转动 · 赫的伤害降低',gold,1.25);
  return true
 }
 damage(d,n,kind,single){
  if(!this.alive)return;
  if(kind!=='purple'&&d.sparks&&kind!=='black')n=Math.round(n*1.2);
  this.hp=Math.max(0,this.hp-n);this.flash=.105;this.ageSinceHit=0;
  if(n>0){
   d.stats.maHits++;d.burst(this.x,this.chest,kind==='purple'?purple:gold,19);
   if(single){
    if(!d.combo)d.comboDamage=0;
    d.comboTime=1.65;d.combo++;d.comboDamage+=n;d.stats.best=Math.max(d.stats.best,d.combo);
    d.gain(2+n*.023);d.impact(8,.042);d.sound('hit')
   }
  }
  d.event('number',{x:this.x-48*this.dir,y:this.chest-121,text:n?String(n):'已适应',col:gold,big:kind==='purple'});
  if(kind==='black'&&this.a&&!this.a.fired&&this.a.kind!=='rend'){
   this.a=null;this.waterPose=0;this.hold=.62;this.y=0;this.immobilized=false;this.wait=.28
  }
  if(!this.hp)this.vanish(d,true)
 }
 vanish(d,kill){
  this.alive=this.solid=this.immobilized=false;this.waterPose=0;this.a=null;
  if(kill){
   d.stats.exorcised++;d.cue('魔虚罗 · 已祓除',gold,1.75);
   d.impact(18,.079);d.sound('shatter');
   d.event('dissolve',{x:this.x,y:FLOOR-this.y,dir:this.dir,pose:this.pose});
   d.burst(this.x,this.chest,gold,51,true);d.aiTimer=.66;d.script=d.learned?1:0;
  }
 }
 begin(d,kind){
  const p=d.p;
  this.a={kind,t:0,wind:MA_PATTERN[kind].wind*d.diff.delay,rest:MA_PATTERN[kind].rest*d.diff.pace,
   x:p.x,y:p.chest,dir:sign(p.x-this.x),start:this.x,fired:false,water:false,follow:.54*d.diff.delay};
  if(kind==='rend'){
   d.turnWheel();
   if(!d.learned){d.castScene('rend',1.14);this.pose=8}
  }
  if(kind==='shadow')d.sound('shadow');
  else d.sound(kind==='rend'?'large':'warn')
 }
 // Each opening sequence is shadow capture, a double attack and a ranged slash.
 next(d){
  const order=['shadow','tandem','rend','sword','fist','tandem','rend'];
  this.begin(d,order[this.turn]);
  this.turn++;if(this.turn===order.length)this.turn=3
 }
 update(d,dt){
  const p=d.p,b=d.b;
  this.age+=dt;this.ageSinceHit+=dt;
  this.guard=Math.max(0,this.guard-dt);this.flash=Math.max(0,this.flash-dt);
  this.hold=Math.max(0,this.hold-dt);this.step+=dt;
  if(this.ageSinceHit>3&&this.hp<this.max)this.hp=Math.min(this.max,this.hp+dt*33);
  if(this.age<.6){
   this.pose=this.age<.31?16:17;
   this.solid=this.age>.32;return
  }
  this.solid=this.a?.kind!=='shadow'||this.a.t/this.a.wind<.19||this.a.t/this.a.wind>.59;
  if(d.freeze){
   this.solid=true;
   if(this.breakIn<=0)this.breakIn=1.55;
   this.breakIn-=dt;this.y=0;this.pose=this.breakIn>.5?8:22;
   this.waterPose=0;this.immobilized=false;
   if(this.breakIn<=0){
    this.pose=6;d.freeze=0;d.stats.shatters++;d.turnWheel();
    d.event('shatter',{x:this.x,y:this.chest});d.sound('shatter');d.impact(18,.1);
    d.cue('魔虚罗已适应 · 领域破碎',gold,1.1);d.aiTimer=.76;
    if(this.a&&!this.a.fired&&this.turn>0)this.turn--;
    this.a=null;this.freeBoss=false;this.wait=.57
   }
   return
  }
  if(this.hold>0){this.pose=11;return}
  if(this.freeBoss){
   // One Sukuna action between subsequent assist strings.
   if(b.action)this.sawBoss=true;
   if(this.sawBoss&&!b.action||this.step>3.8&&!b.action){
    this.freeBoss=false;this.wait=.2;this.sawBoss=false
   }else{this.pose=this.guard?10:1;this.dir=sign(p.x-this.x);return}
  }
  if(!this.a){
   this.wait-=dt;this.dir=sign(p.x-this.x);
   if(this.wait>0){
    const run=Math.abs(p.x-this.x)>352;
    if(run)this.x=clamp(this.x+this.dir*dt*440,LEFT,RIGHT);
    this.pose=this.guard?10:run?12+Math.floor(this.step*13)%4:0;
    return
   }
   this.next(d);return
  }
  const a=this.a,k=a.kind;
  a.t+=dt;
  const t=a.t/a.wind,after=a.t-a.wind;
  if(t<(k==='shadow'?.24:.57)){a.x=p.x;a.y=p.chest;a.dir=sign(p.x-this.x)}
  if(k!=='shadow'&&t<.57)this.dir=a.dir;
  // While the general has the lead, Sukuna moves for a clear line to Gojo.
  // He remains an ordinary target, so an airborne knockback can foil their follow-up.
  if((k==='shadow'||k==='tandem'&&t<.50||k==='rend'&&t<.65)&&b.ground&&!b.stun&&!b.hurt&&!b.action&&!d.pulls.length){
   const delta=d.distance-535;
   const dir=sign(p.x-b.x)*sign(delta);
   const step=clamp(b.x+dir*dt*(k==='tandem'?465:294),LEFT,RIGHT);
   if(Math.abs(delta)>68&&Math.abs(b.x-step)>.1){b.x=step;b.walk=dir}
  }
  if(k==='shadow'){
   if(t<.64){
    this.pose=4;
    if(t>.32){
     if(a.x-a.dir*174<LEFT||a.x-a.dir*174>RIGHT)a.dir=-a.dir;
     this.x=clamp(a.x-a.dir*174,LEFT,RIGHT);this.dir=a.dir;
    }
   }else if(!a.fired)this.pose=t<.82?21:8;
   if(t>.71&&!a.attempted){
    a.attempted=true;
    if(Math.abs(p.x-a.x)<164&&p.y<74&&!p.inv){
     this.immobilized=true;
     p.vx=0;p.vy=0;p.y=0;p.stun=Math.max(p.stun,a.wind*.31);
     if(!p.action?.fired)p.action=null;
     d.sound('block')
    }
   }
   if(a.fired)this.pose=after<.25?6:7
  }else if(k==='tandem'){
   if(t<.18){this.pose=4}
   else if(t<1){
    const f=sat((t-.18)/.82);
    this.pose=f<.34?20:f<.82?5:8;
    this.x=clamp(mix(a.start,a.x-a.dir*148,ease(f)),LEFT,RIGHT);
    this.y=154*4*f*(1-f)
   }else{this.y=0;this.pose=after<.19?6:after<.4?7:1}
   if(t>.42&&!a.smoke){
    a.smoke=true;d.event('smoke',{x:a.x,y:FLOOR-120})
   }
   if(t>.5&&!a.water&&(b.y>16||b.vy>260||b.stun>.12&&!d.pulls.length)){
    a.water=a.cancelled=true;d.cue('宿傩失衡 · 水击中断',teal,.96)
   }
   if(t<.88||a.waterSlope===undefined){
    a.waterDir=sign(p.x-b.x);
    const height=clamp(p.chest,FLOOR-222,FLOOR-105)-(b.chest-39);
    a.waterSlope=height/Math.max(333,d.distance-105)
   }
   if(t>.52&&!a.cancelled&&after<a.follow+.17)b.dir=a.waterDir;
   this.waterPose=a.cancelled||t<.55?0:after<.12?10:after<a.follow+.15?23:0;
   if(after>=a.follow&&!a.water){
    a.water=true;d.stats.water++;d.sound('water');d.impact(8,.037);
    const x=b.x+105*a.waterDir,y=b.chest-39,along=(p.x-x)*a.waterDir;
    d.event('pierce',{x,y,slope:a.waterSlope,dir:a.waterDir});
    if(along>=-165&&Math.abs(p.chest-(y+a.waterSlope*along))<103)d.hurtPlayer(81,'ma:water',b.x)
   }
  }else if(k==='rend'){
   this.pose=a.fired?(after<.09?9:after<.32?23:1):t<.5?21:t<.85?8:22;
   if(t<.62)a.y=clamp(p.chest-35,FLOOR-292,FLOOR-134)
  }else{
   if(t<.73&&Math.abs(p.x-this.x)>206){
    this.x=clamp(this.x+dt*this.dir*810,LEFT,RIGHT);this.pose=12+Math.floor(t*12)%4
   }else this.pose=a.fired?(k==='fist'?19:9):(k==='fist'?18:8)
  }
  if(!a.fired&&t>=1){
   this.strike(d,a);if(!this.alive||d.state==='end')return
  }
  if(after>a.rest+(k==='tandem'&&!a.cancelled?a.follow:0)){
   this.a=null;this.waterPose=0;this.y=0;this.immobilized=false;this.wait=.32*d.diff.pace;
   if(k==='rend'||k==='fist'){
    this.freeBoss=true;this.sawBoss=false;this.step=0;d.aiTimer=.14;
    if(k==='rend')d.script=1
   }
  }
 }
 strike(d,a){
  const p=d.p,k=a.kind,dx=Math.abs(p.x-this.x);
  a.fired=true;
  let hit=false,amount=0;
  if(k==='rend'){
   hit=Math.abs(p.chest-a.y)<125;amount=182;
   d.learned=true;d.stats.cuts++;d.sound('rend');d.impact(18,.08);
   d.event('rend',{x:this.x,y:a.y,dir:this.dir});d.slowmo=.23
  }else{
   if(k==='shadow'){hit=this.immobilized||Math.abs(p.x-a.x)<151&&p.y<112;amount=118;this.immobilized=false}
   if(k==='tandem'){hit=Math.abs(p.x-a.x)<166&&p.y<228;amount=99}
   if(k==='sword'||k==='fist'){hit=dx<319&&this.dir*(p.x-this.x)>-50&&p.y<157;amount=k==='fist'?83:127}
   this.pose=k==='shadow'||k==='tandem'?6:k==='sword'?9:19;
   d.event('exterminate',{x:this.x,y:this.chest,dir:this.dir,kind:k});
   if(k==='shadow'||k==='tandem')d.burst(a.x,FLOOR-22,gold,26,true);
   d.impact(11,.039);d.sound(k==='fist'?'heavy':'maCut')
  }
  if(hit)d.hurtPlayer(amount,'ma:'+k,this.x)
 }
}
