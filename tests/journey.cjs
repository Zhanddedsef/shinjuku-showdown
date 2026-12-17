const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({p,shot,key,click,val})=>{
 await p.setOffline?.(true);
 await p.context().setOffline(true);
 await click('prev');assert.equal(await val('level'),0);await key('d');assert.equal(await val('level'),1);
 await click('full');await p.waitForFunction('document.fullscreenElement');
 await key('f');await p.waitForFunction('!document.fullscreenElement');
 await key('Enter');await key('Enter');
 await p.waitForTimeout(360);
 await key('Escape');
 const snapshot=await val('[duel.time,duel.p.x,duel.b.hp]');
 await p.setViewportSize({width:1366,height:768});
 await click('guide');await p.waitForTimeout(240);await shot('manual');
 await key('Escape');
 await click('settings');await click('effects');await click('effects');await click('pause');
 assert.deepEqual(snapshot,await val('[duel.time,duel.p.x,duel.b.hp]'));
 await key('Escape');await key('Escape');await click('menu');
 await key('m');assert.equal(await val('audio.on'),false);await key('m');
 await click('fight');await key('Enter');
 await p.waitForFunction('duel.elapsed>.12');
 // Deterministic fast forward between real keyboard commands. No changes to
 // HP, actions, damage, player buffs or enemy AI are made during this run.
 await val("window.requestAnimationFrame=cb=>0");await p.waitForTimeout(100);
 const down=new Set();
 await p.mouse.move(600,380);
 const release=k=>['left','right'].includes(k)?p.mouse.up({button:k}):p.keyboard.up(k);
 const press=k=>['left','right'].includes(k)?p.mouse.down({button:k}):p.keyboard.down(k);
 let sampled=new Set(), clashes=0;
 for(let i=0;i<880;i++){
  let s=await val(`(()=>{
   let d=duel,b=d.b,a=b.action,p=d.p;
   return {hp:p.hp,b:b.hp,state:d.state,level:d.phase,limit:d.limit,t:d.elapsed,link:d.link,x:p.x,bx:b.x,dist:d.distance,reply:d.canReply,clash:d.clash?d.clash.target-d.clash.t:null,cd:d.cd,energy:d.energy,heals:d.heals,atk:a?.kind,eta:a?a.wind-a.t:98,c:d.cine?.name,frozen:d.freeze};
  })()`);
  if(s.state==='end')break;
  const now=new Set();let tap=null;
  if(s.reply)tap='r';else if(s.clash!=null){if(Math.abs(s.clash)<.075)tap='Space'}
  else if(s.atk==='world'&&s.eta>0)now.add('s');
  else if(!s.c){
   if(s.dist>144)now.add(s.x<s.bx?'d':'a');
   if(s.eta<=.15&&s.eta>=-.06){
    if(s.atk==='sweep')tap='Space';else now.add('right')
   }
   else if(s.link&&!s.cd.purple&&s.energy>=28)tap='v';
   else if(!s.cd.blue&&s.energy>=18)tap='q';
   else if(!s.cd.red&&s.energy>=22)tap='w';
   else if(s.hp<870&&s.heals&&!s.cd.heal&&s.energy>=36)tap='e';
   else if(s.dist<174)now.add('left')
  }
  for(const k of [...down])if(!now.has(k)){await release(k);down.delete(k)}
  for(const k of now)if(!down.has(k)){await press(k);down.add(k)}
  if(tap)await key(tap);
  await val('loop(last+1000/12)');
  if(s.level===3&&!s.c&&!s.frozen&&s.clash==null&&!sampled.has('ruin')){
   sampled.add('ruin');await shot('ruin')
  }
  if(s.c==='shrine'&&!sampled.has(s.level)){sampled.add(s.level);clashes++}
 }
 for(let k of down)await release(k);
 await val('for(let i=0;i<29;i++)loop(last+1000/12)');
 await p.waitForTimeout(240);
 const result=await val('({mode,won:duel.win,stats:duel.stats,sec:duel.elapsed,life:duel.p.hp,phase:duel.phase})');
 console.log('Standard offline run',result,clashes);
 assert.ok(result.won&&result.mode==='result'&&result.phase===3&&clashes>=1&&clashes<=2&&result.stats.answers>=1&&result.stats.answers+result.stats.trials===clashes&&result.stats.summons===1&&result.stats.ducked===1&&result.stats.worldCuts===1);
 await shot('actual-win');
 await key('Enter');assert.equal(await val('duel.state'),'intro');
 await key('Escape');await key('Escape');
 await p.reload();await p.waitForFunction("mode==='home'");assert.ok(await val("options.best1>0"));
 console.log('PASS: offline keyboard victory, difficulty, sound, fullscreen, guide, resize, pause, rematch, local record persistence')
});
