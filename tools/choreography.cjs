// A controller used only to record a gameplay preview. The engine sees key
// presses, just as if they had been made from the keyboard.
const {Duel,STEP}=require('../src/battle.js');
function run(seed=1,print=false){
 const d=new Duel(1,false,seed);
 const held=new Set(),timeline=[],chronicle=[];
 let charged=false,domain=false,flame=0,clash=0,world=0;
 for(let i=0;i<8200;i++){
  let taps=[];
  if(i%6===0){
   const {p,b,cd,energy,link,clash:c,limit}=d,act=b.action,eta=act?act.wind-act.t:100;
   held.clear();
   if(d.cutting){if(eta<1.17)held.add('S')}else if(c){
    if(Math.abs(c.target-c.t)<.041)taps.push('Space')
   }else if(d.cine){
    if(d.canReply&&d.cine.t>1.56)taps.push('R');
    if(d.cine.name==='purple'&&limit>=100&&!charged)held.add('V');
    if(d.cine.max)charged=true;
   }else if(d.m?.alive&&!d.convergence&&d.state==='play'){
    const m=d.m,a=m.a;
    if(!d.stats.cuts){
     if(a?.kind==='tandem'&&!a.fired&&a.wind-a.t<.17&&a.wind-a.t>.115)taps.push('Shift');
     if(a?.kind==='tandem'&&a.fired&&!a.water&&a.t-a.wind>.28&&p.ground)taps.push('Space')
    }else if(!domain&&d.playerReady&&!d.bossReady&&!d.wound){taps.push('R');domain=true}
    else if(d.wound&&!cd.heal&&energy>=36&&!p.stun)taps.push('E')
    else if(!domain||d.stats.shatters&&d.freeze===0){
     if(link&&!cd.purple&&energy>=28)taps.push('V');
     else if(!cd.red&&energy>=22&&!d.mark)taps.push('W');
     else if(!cd.blue&&d.mark==='red'&&energy>=18)taps.push('Q')
    }
   }else if(d.state==='play'&&!d.convergence){
    if(d.distance>145)held.add(p.x<b.x?'D':'A');
    if(eta<.115&&eta>-.12){
     if(act.kind==='furnace')taps.push('Shift');
     else if(act.kind==='sweep'&&p.ground)taps.push('Space');
     else held.add('RMB')
    }else if(d.phase===3&&d.playerReady&&!d.bossReady&&!domain&&d.aiCount>=3){taps.push('R');domain=true}
    else if(d.aiCount>0&&d.stats.black>0&&link&&!cd.purple&&energy>=28){held.add('V');taps.push('V')}
    else if(!cd.blue&&energy>=18&&(d.stats.black||i>1100)&&(!cd.purple||d.freeze))taps.push('Q');
    else if(!cd.red&&energy>=22&&d.mark==='blue')taps.push('W');
    else if(p.hp<774&&!cd.heal&&d.heals&&energy>=36)taps.push('E');
    else if(d.distance<191&&(!p.action||p.action.t>p.action.time-.025)){
     if(d.chain===2&&d.stats.black<2){if(d.chainTime<.4)taps.push('LMB')}
     else held.add('LMB')
    }
   }
   timeline.push([[...held],taps])
  }
  d.update(STEP,held,taps);
  for(let e of d.events){
   if(['exterminate','nova','shatter','pierce','rend'].includes(e.type)||e.type==='cinematic'||e.type==='black'||e.type==='finish'||e.type==='damage'||e.type==='counter'||e.type==='firetrail'||e.big&&e.type==='slice'){
    chronicle.push([d.time.toFixed(2),e.name||e.type,d.phase,d.p.hp,d.b.hp,Math.round(d.limit)]);
    if(e.name==='shrine')clash++;if(e.type==='firetrail')flame++;if(e.big&&e.type==='slice')world++;
   }
  }
  d.events.length=0;
  if(d.endAge>1.75)break;
 }
 if(print)console.log(chronicle,d.stats,d.time);
 const moment=kind=>Number(chronicle.find(e=>e[1]===kind)?.[0]);
 return {seed,timeline,collisionTime:moment('collision'),cutTime:moment('slice'),qteTime:Number(chronicle.filter(e=>e[1]==='shrine')[1]?.[0]),summonTime:moment('summon'),duration:d.time,win:d.win,charged,flame,world,clash,...d.stats}
}
module.exports=run;
if(require.main===module){
 if(process.argv[2])run(Number(process.argv[2]),true);
 else{
  let results=[];
  for(let k=0;k<240;k++){
   let {timeline,...r}=run(k);
   if(r.win&&r.domain&&r.clash===2&&r.black&&r.charged&&r.flame)results.push(r)
  }
  console.log(results.length);
  console.table(results.sort((a,b)=>b.world-a.world||b.taken-a.taken).slice(0,6));
  run(results[0]?.seed||1,true)
 }
}
