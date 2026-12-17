const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({p,val,click,key,shot})=>{
 await p.context().setOffline(true);await p.waitForTimeout(610);await shot('ma-title');
 await click('guide');await click('maGuide');await p.waitForTimeout(250);await shot('ma-guide');
 await key('Escape');await key('Escape');assert.equal(await val('mode'),'home');
 assert.equal(await p.locator('[data-act="final"]').count(),0);
 await key('h');assert.equal(await val('mode'),'home');
 await val("window.setupAssist=()=>{start();duel.skip();duel.phase=3;duel.limit=48;duel.b.hp=duel.b.trail=Math.floor(.32*duel.b.max);duel.callGeneral()};setupAssist()");
 await val("window.requestAnimationFrame=()=>0");await p.waitForTimeout(110);
 await val(`window.step=(n)=>{
  for(let i=0;i<n;i++){duel.update(STEP,held,taps);taps.length=0;fx.advance(STEP);fx.emit(duel)}
  scene(duel,fx,1/60);updateTouch()
 }`);
 async function snap(cond,name){
  await val("for(let i=0;i<1750&&!("+cond+");i++)step(3)");
  assert.ok(await val(cond),name+' unreachable');
  await shot('ma-'+name)
 }
 await snap("duel.cine?.name==='summon'&&duel.cine.t>.85",'arrive');
 await snap('duel.m?.age>.62','reveal');
 await snap("duel.m?.a?.kind==='shadow'&&duel.m.a.t>.72",'pool');
 await snap('duel.m?.immobilized&&duel.m.a.t/duel.m.a.wind>.86','hold');
 await snap("duel.m.a?.fired&&duel.m.a.kind==='shadow'",'first');
 await snap("duel.m.a?.kind==='tandem'&&duel.m.a.t>.75",'leap');
 await snap("duel.m.a?.kind==='tandem'&&duel.m.a.water",'pierce');
 await snap("duel.cine?.name==='rend'&&duel.cine.t>.51",'rend');
 await snap("duel.m.a?.kind==='rend'&&!duel.cine&&duel.m.a.t>.84",'aim');
 await snap('duel.wound>0','wound');
 assert.equal(await val('duel.stats.cuts'),1);
 await snap("!!duel.b.action",'after-rend');assert.notEqual(await val('duel.b.action.kind'),'world');
 await key('Escape');assert.equal(await val('mode'),'pause');await val("setupAssist();step(320)");
 await key('q');await val("step(56)");await key('w');await val("step(44)");await key('v');await snap('duel.convergence?.t>.86','intercept');await val("step(91)");
 await shot('ma-nova');assert.equal(await val("duel.stats.exorcised"),1);
 assert.equal(await val('duel.m.alive'),false);
 await key('Escape');await click('retry');assert.equal(await val('duel.state'),'intro');
 console.log('PASS: summon, new guide, shadow trap, cooperative water shot, spatial cut and exorcism in campaign only')
})
