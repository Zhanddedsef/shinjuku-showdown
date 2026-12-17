'use strict';
const assert=require('node:assert/strict');
const {Duel,STEP}=require('../src/battle.js');
const fresh=(level,phase,pct)=>{
 const d=new Duel(level,false,712);d.skip();d.phase=phase;d.aiTimer=60;
 d.b.hp=d.b.trail=Math.round(pct*d.b.max);return d
};
const step=(d,held=[],taps=[])=>d.update(STEP,new Set(held),taps);
const until=(d,test,held=[],max=1400)=>{
 for(let t=0;t<max&&!test();t++)step(d,held);
 assert.ok(test(),'timed out: '+test)
};
for(let n=0;n<3;n++){
 for(let phase of [1,2]){
  const gate=phase===1?.69:.32;
  let d=fresh(n,phase,gate+.1);
  // R supersedes other inputs even at zero Purple amplification.
  d.limit=0;d.energy=27;d.cd.blue=3;d.p.stun=.8;d.p.dash=.1;
  step(d,['RMB','S'],['Q','R','Shift']);
  assert.equal(d.cine.name,'collision');assert.equal(d.cine.opener,'gojo');assert.equal(d.cine.t,0);
  assert.equal(d.p.domainCD,18);assert.equal(d.b.domainCD,10);
  until(d,()=>!d.cine);
  assert.equal(d.stats.cancels,1);assert.equal(d.stats.trials,0);
  assert.ok(!d.freeze&&d.energy<30&&d.cd.blue>2.9&&!d.clash);
  // No immediate recast while the two cooldowns are running.
  step(d,[],['R']);assert.ok(!d.cine);d.b.hp=d.b.max*gate;
  until(d,()=>d.phase===phase+1);assert.ok(!d.clash&&d.cine?.name!=='shrine');
  if(phase===2)assert.equal(d.stats.summons,1);
  // No counter from Sukuna while his domain is on cooldown.
  d=fresh(n,phase,gate+.1);d.b.domainCD=.25;
  step(d,[],['R']);assert.equal(d.cine.name,'domain');
  until(d,()=>!d.cine);assert.ok(d.freeze>4&&d.stats.cancels===0);
  // Test the initial R input, late R input and automatic reply at the end of the cut-in.
  for(let delay of [0,2.79,null]){
   d=fresh(n,phase,gate);d.limit=0;
   until(d,()=>d.canReply);
   if(delay!==null){
    until(d,()=>d.cine.t>=delay);step(d,[],['R'])
   }else until(d,()=>d.cine?.name==='collision');
   assert.equal(d.cine.opener,'sukuna');assert.equal(d.stats.answers,Number(delay!==null));
   assert.equal(d.stats.cancels,1);assert.ok(!d.freeze&&!d.clash);
   until(d,()=>d.cine?.name!=='collision');
   assert.equal(d.p.hp,1200);assert.equal(d.b.hp,Math.round(d.b.max*gate));
   assert.equal(d.stats.summons,phase-1);assert.equal(d.stats.trials,0)
  }
  for(let count=0;count<4;count++)for(let hp of [1200,753,98]){
   d=fresh(n,phase,gate);d.p.domainCD=.035;d.limit=100;d.p.hp=hp;
   d.p.inv=30;d.p.guard=.1;
   step(d);assert.equal(d.cine.name,'shrine');step(d,[],['R']);
   until(d,()=>!!d.clash);step(d,[],['R']);
   assert.equal(d.stats.cancels,0);assert.ok(d.clash&&d.stats.trials===1);
   for(let i=0;i<count;i++){
    until(d,()=>d.clash.t>=d.clash.target-.04);step(d,[],['Space'])
   }
   until(d,()=>!d.clash);
   const damage=[hp,600,300,120][count];
   assert.equal(d.p.hp,Math.max(0,hp-damage));
   assert.equal(d.lastTrial.ok,count);assert.equal(d.lastTrial.damage,damage);
   assert.equal(d.state==='end',hp<=damage);assert.equal(d.b.hp,Math.round(d.b.max*gate));
   if(phase===2)assert.equal(d.stats.summons,Number(hp>damage))
  }
 }
 // A fresh independent cooldown expires over combat time, not during the cinematics.
 const timer=fresh(n,1,.98);timer.p.domainCD=18;timer.b.domainCD=10;
 until(timer,()=>timer.bossReady,[],1250);assert.ok(Math.abs(timer.p.domainCD-8)<.001);
 until(timer,()=>timer.playerReady,[],1000);assert.equal(timer.p.domainCD,0);
 for(let attempt of ['none','Shift','Space','RMB','R','V','E','LMB','invuln','early-release','S']){
  const d=fresh(n,3,.12);d.b.hp++;d.limit=100;d.link=3;d.freeze=2;
  step(d);assert.ok(!d.cutting);
  d.b.hp--;step(d);assert.ok(d.cutting&&!d.freeze);
  const a=d.b.action;
  until(d,()=>a.wind-a.t<.115,attempt==='early-release'?['S']:[]);
  if(attempt==='invuln')d.p.inv=1;
  const holding=attempt==='early-release'?[]:[attempt];
  step(d,holding,holding);until(d,()=>a.fired,holding);
  const safe=attempt==='S';
  assert.equal(d.stats.worldCuts,1);
  assert.equal(d.stats.ducked,Number(safe));
  assert.equal(d.p.hp,safe?1200:120,attempt+' / '+n);
  assert.equal(d.stats.dodged,0);
  if(safe){
   until(d,()=>!d.p.crouch);
   d.hitBoss(1,'j',0,0);step(d);assert.equal(d.stats.worldCuts,1);
   d.hitBoss(d.b.max,'j',0,0);assert.equal(d.win,true)
  }
 }
 const d=fresh(n,3,.15);
 d.hitBoss(99999,'purple',500,320);assert.equal(d.b.hp,1);
 until(d,()=>d.cutting);assert.ok(!d.win);d.p.hp=1080;
 until(d,()=>d.state==='end');assert.equal(d.win,false);
}
console.log('PASS: instant dual cast, manual and automatic reply, 72 QTE outcomes, cooldown expiry, 33 last-stand inputs, damage floor, lethal hit and release across three difficulties.');
