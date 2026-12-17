const {Duel,STEP,LEVELS}=require('../src/battle.js');
function test(n,plan,seed,log=false){
 const d=new Duel(n,false,seed);d.skip();
 const held=new Set();let taps=[],clashes=0;
 for(let i=0;i<24000&&d.state==='play';i++){
  const {p,b,cd,energy,link,clash:c,limit}=d;
  taps=[];held.clear();
  if(d.cutting&&plan>0)held.add('S');else if(d.canReply&&plan>0&&d.cine.t>.8)taps.push('R');else if(c){
   if(plan>0&&Math.abs(c.target-c.t)<.03)taps.push('Space')
  }else{
   if(d.distance>130)held.add(p.x<b.x?'D':'A');
   const a=d.m?.a;
   if(plan>1&&d.m?.alive&&d.playerReady&&!d.bossReady&&a&&a.t>.25)taps.push('R');
   else if(plan>1&&a&&!a.fired&&a.kind==='shadow'&&a.t/a.wind>.57&&a.t/a.wind<.66)taps.push('Shift');
   else if(plan>1&&a&&!a.fired&&a.wind-a.t<.16&&(a.kind==='tandem'||a.kind==='rend'))taps.push('Shift');
   else if(plan>1&&a?.kind==='tandem'&&a.fired&&!a.water&&a.t-a.wind>.20&&p.ground)taps.push('Space');
   else if(plan>1&&b.action&&!b.action.fired&&b.action.wind-b.action.t<.11){
    held.add('RMB')
   }else if(plan>0&&i%24===0&&link&&!cd.purple&&energy>=28)taps.push('V');
   else if(plan>0&&i%24===0&&!cd.blue&&energy>=18)taps.push('Q');
   else if(plan>0&&i%24===0&&!cd.red&&energy>=22)taps.push('W');
   else if(plan>0&&i%24===0&&!cd.heal&&p.hp<800&&d.heals&&energy>=36)taps.push('E');
   else if(d.distance<180)held.add('LMB')
  }
  d.update(STEP,held,taps);
  for(let e of d.events){
   if(e.type==='cinematic'&&e.name==='shrine')clashes++;
   if(log&&['number','cinematic','damage','finish'].includes(e.type))console.log(d.time.toFixed(2),e.type,e.text||e.name||'',d.phase,p.hp,b.hp,d.distance.toFixed(0))
  }d.events.length=0;
 }
 return [d.win,d.time,d.p.hp,d.b.hp,clashes,d.stats.purple,d.stats.counter]
}
if(require.main===module){
 if(process.argv[2])console.log(test(1,Number(process.argv[2]),1,true));
 for(let n=0;n<3;n++)for(let plan=0;plan<3;plan++){
  let row=Array.from({length:20},(_,i)=>test(n,plan,i*15323+354)); console.log(LEVELS[n].name,plan,row[0].map((_,i)=>(row.reduce((sum,r)=>sum+Number(r[i]),0)/row.length).toFixed(1)).join(' '))
 }
}
module.exports=test;
