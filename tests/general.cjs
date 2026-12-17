'use strict';
const assert=require('node:assert/strict');
const {Duel,STEP}=require('../src/battle.js');
const play=require('../tools/choreography.cjs');
const advance=(d,cond,held=[],limit=3000)=>{
 const keys=new Set(held);
 for(let i=0;i<limit;i++){if(cond(d))return d;d.update(STEP,keys)}
 throw Error('unreached '+cond+' at '+d.time+', '+d.m?.a?.kind+' '+d.m?.a?.t)
};
const press=(d,key)=>d.update(STEP,new Set(),[key]);
function challenge(level=1){
 const d=new Duel(level,false,1);
 d.skip();d.phase=3;d.b.hp=Math.floor(.32*d.b.max);d.limit=48;d.callGeneral();return advance(d,d=>d.m?.age>.61)
}
for(let level=0;level<3;level++){
 // Both the normal QTE and the alternate domain counter must reach the assist.
 for(const counter of [false,true]){
  const d=new Duel(level,false,1);d.skip();d.phase=2;d.b.hp=d.b.max*.32+1;
  d.update(STEP);assert.equal(d.phase,2);assert.equal(d.stats.summons,0);
  if(!counter)d.p.domainCD=6;d.b.hp=d.b.max*.32;advance(d,d=>counter?d.canReply:d.clash);
  if(counter){d.limit=100;press(d,'R')}
  else for(let i=0;i<3;i++){advance(d,d=>d.clash.t>=d.clash.target-.03);press(d,'Space')}
  advance(d,d=>d.m?.alive);
  assert.equal(d.phase,3);assert.equal(d.spins,4);assert.equal(d.stats.summons,1);
  if(counter){
   assert.equal(d.stats.cancels,1);assert.equal(d.freeze,0);d.p.domainCD=0;press(d,'R');advance(d,d=>d.stats.shatters>0);assert.equal(d.freeze,0);
   assert.ok(d.m.age<2.2)
  }
  d.callGeneral();assert.equal(d.stats.summons,1)
 }
 // Standing in the pool with Limitless active does not prevent the shadow capture.
 let d=challenge(level);
 advance(d,d=>d.m.immobilized,['RMB']);advance(d,d=>d.m.a?.fired,['RMB']);
 assert.equal(d.stats.counter,0);assert.ok(d.p.hp<1200);assert.equal(d.learned,false);
 // Red slips under the leap and stops Sukuna from completing his hand sign.
 d=challenge(level);
 advance(d,d=>d.m.a?.smoke);
 press(d,'W');advance(d,d=>d.m.a?.cancelled);
 assert.equal(d.m.red,0);assert.equal(d.stats.water,0);
 advance(d,d=>d.m.a?.kind==='rend');assert.equal(d.stats.water,0);
 // Test both evasion routes with real input at all three speeds.
 for(const key of ['Space','Shift']){
  d=challenge(level);advance(d,d=>d.m.a?.kind==='shadow'&&d.m.a.t/d.m.a.wind>=.60);
  press(d,key);advance(d,d=>d.m.a.fired);
  assert.equal(d.p.hp,1200,'shadow '+key+' '+level);
  advance(d,d=>d.m.a?.kind==='tandem'&&d.m.a.wind-d.m.a.t<.14);
  press(d,'Shift');advance(d,d=>d.m.a.fired&&d.m.a.t-d.m.a.wind>.26);
  const locked=d.m.a.waterSlope;
  press(d,'Space');advance(d,d=>d.stats.water===1);
  assert.ok(Number.isFinite(locked));
  assert.equal(d.m.a.waterSlope,locked,'water aim changes after lock');
  assert.equal(d.events.find(e=>e.type==='pierce')?.slope,locked);
  assert.equal(d.p.hp,1200,'tandem '+level);
  advance(d,d=>d.m.a?.kind==='rend'&&!d.cine&&d.m.a.wind-d.m.a.t<(key==='Space'?.27:.13));
  assert.equal(d.learned,false);press(d,key);advance(d,d=>d.learned);
  assert.equal(d.wound,0);assert.equal(d.p.hp,1200,'rend '+key+' '+level);
  advance(d,d=>d.b.action);assert.notEqual(d.b.action.kind,'world');assert.equal(d.stats.cuts,1)
 }
}
{
 const d=challenge(),m=d.m;
 advance(d,d=>d.wound>0,['RMB']);assert.equal(d.stats.water,1);
 assert.equal(d.stats.counter,0);assert.equal(d.wound,4);
 advance(d,d=>!d.p.stun);press(d,'E');advance(d,d=>!d.wound);
 assert.equal(d.heals,1);assert.equal(m.alive,true);
 advance(d,d=>m.a?.kind==='sword'&&m.a.fired);advance(d,d=>m.a?.kind==='fist'&&m.a.fired);
 assert.equal(d.stats.summons,1)
}
{
 const d=challenge(),m=d.m,h=m.hp,x=m.x;
 d.release('blue');assert.equal(m.hp,h);assert.equal(m.x,x);assert.ok(m.guard);
 const intercept=()=>m.intercept(d,{x:m.x,y:m.chest,dir:1});
 m.x=d.b.x+147;assert.equal(intercept(),false);
 m.x=d.p.x-42;assert.equal(intercept(),false);
 m.x=x;m.y=160;assert.equal(intercept(),false);m.y=0;
 for(let n of [192,112,52,0]){
  const hp=m.hp;assert.ok(intercept());assert.equal(hp-m.hp,n)
 }
 assert.equal(m.red,3);
 m.damage(d,m.hp,'black',true);assert.ok(!m.alive);assert.equal(d.stats.exorcised,1);
 d.callGeneral();assert.equal(d.stats.summons,1);
 d.unlimited();advance(d,d=>!d.freeze);assert.equal(d.stats.shatters,0)
}
{
 const d=challenge(),m=d.m;
 m.x=d.p.x+185;press(d,'LMB');advance(d,d=>d.stats.maHits);
 assert.equal(m.max-m.hp,40);assert.equal(d.b.hp,Math.floor(.32*d.b.max));
 d.hitBoss(d.b.hp,'j',0,0);assert.equal(d.b.hp,1);advance(d,d=>d.stats.ducked===1,['S']);d.hitBoss(1,'j',0,0);assert.equal(d.win,true);
 assert.equal(m.alive,false);assert.equal(d.stats.exorcised,0)
}
{
 const d=new Duel(1,true,1);d.skip();d.b.hp=1;d.trainingAI=true;
 for(let i=0;i<960;i++)d.update(STEP);
 assert.equal(d.stats.summons,0);assert.equal(d.phase,1)
}
{
 let r=play(1);
 assert.ok(r.win&&r.cancels&&r.ducked&&r.summons===1&&r.exorcised===1&&r.cuts&&r.water&&r.world&&r.trials&&r.answers&&r.clash===2);
}
console.log('PASS: 32% threshold, domain counter, one summon, shadow catch, both evasions, tandem, space cut, RCT, world cut, attacks, adaptation, exorcism, training and full demo.');
