'use strict';
const assert=require('node:assert/strict');
const {Duel,STEP,threats}=require('../src/battle.js');
const test=require('./sim.cjs');
function make(practice=false){const d=new Duel(1,practice,123);d.skip();d.aiTimer=99;return d}
function ticks(d,n,keys='',taps=[]){
 let k=new Set(keys.split(','));
 for(let i=0;i<n;i++)d.update(STEP,k,i?[]:taps);
 return d
}
function fromNow(d,cond,n=1800){
 for(let i=0;i<n;i++){if(cond())return;d.update(STEP)}
 throw Error('condition took too long')
}
for(let max of [false,true]){
 let d=make();if(max)d.limit=100;
 ticks(d,440,max?'V':'',['Q','W','V']);
 assert.equal(d.stats.purple,1);
 assert.equal(d.stats.damage,224+(max?940:470));
 assert.equal(d.stats.best,3);
 assert.ok(!d.cine)
}
{
 let d=make();ticks(d,70,'',['W']);ticks(d,70,'',['Q']);assert.ok(d.link);
 ticks(d,670,'');assert.ok(!d.link);ticks(d,130,'',['V']);assert.equal(d.stats.purple,0);
 assert.ok(d.b.x-d.p.x<180)
}
{
 let d=make();ticks(d,10,'D');assert.ok(d.p.x>715);
 ticks(d,24,'',['Space']);assert.ok(d.p.y>0);
 ticks(d,26,'',['Space']);assert.equal(d.jumpCount,2);assert.ok(d.p.y<310);
 ticks(d,144);assert.equal(d.p.y,0);
 ticks(d,20,'',['Shift']);assert.ok(d.p.x>993);assert.ok(d.p.inv)
}
{
 let d=make();d.b.x=d.p.x+150;
 ticks(d,1,'',['LMB']);ticks(d,34);
 ticks(d,1,'',['LMB']);fromNow(d,()=>!d.p.action&&d.chainTime<=.54);
 ticks(d,46,'',['LMB']);assert.equal(d.stats.black,1);assert.ok(d.sparks>7)
}
{
 let d=make();d.p.hp=420;
 ticks(d,120,'',['E']);assert.equal(d.p.hp,680);assert.equal(d.heals,1);ticks(d,120,'',['E']);assert.equal(d.p.hp,680);
 d.b.domainCD=1;ticks(d,366,'',['R']);assert.ok(d.freeze>4);assert.equal(d.energy,100);assert.equal(d.stats.domain,1)
}
{
 let d=make();d.beginAttack('slash');
 ticks(d,80);ticks(d,20,'',['RMB']);assert.equal(d.stats.counter,1);assert.equal(d.p.hp,1200);
 d=make();d.beginAttack('slash');ticks(d,120,'RMB');assert.equal(d.stats.counter,0);assert.equal(d.p.hp,1200);assert.ok(d.energy<85)
}
for(const key in threats){
 let d=make();d.b.x=d.p.x+171;d.beginAttack(key);ticks(d,460);
 assert.ok(d.p.hp<1200,key);
 if(key==='world'){
  d=make();d.beginAttack(key);ticks(d,240,'RMB');assert.equal(d.p.hp,120);
  d=make();d.beginAttack(key);ticks(d,212);ticks(d,23,'',['Shift']);assert.equal(d.p.hp,120);
  d=make();d.beginAttack(key);ticks(d,235,'S');assert.equal(d.p.hp,1200)
 }
}
for(const n of [0,1,2,3,4]){
 let d=make();
 if(n<4)d.p.domainCD=5;
 d.castShrine();
 if(n===4){
  ticks(d,1,'',['R']);assert.equal(d.cine.name,'collision');
  ticks(d,355);assert.equal(d.freeze,0);assert.equal(d.stats.cancels,1)
 }else{
  fromNow(d,()=>!!d.clash);
  for(let i=0;i<n;i++){fromNow(d,()=>d.clash.t>d.clash.target-.06);ticks(d,1,'',['Space'])}
  fromNow(d,()=>!d.clash);assert.equal(d.p.hp,[0,600,900,1080][n]);assert.equal(d.b.hp,d.b.max)
 }
}
for(let n=0;n<3;n++){
 for(let j=0;j<15;j++){
  const [win,seconds,hp,,shrines]=test(n,2,j*127+313);
  assert.ok(win&&hp>0&&seconds<130,'win condition');
  assert.ok(shrines===1||shrines===2,'Each stage may trigger at most one shrine before the last stand');
 }
 const d=new Duel(n,false,420);
 ticks(d,12000);assert.equal(d.win,false);assert.equal(d.p.hp,0)
}
console.log('PASS: spells, melee, double jump, dash, counters, heal, all 8 threat patterns, 5 domain outcomes, 45 winning simulations and 3 defeats.');
