const run=require('./browser.cjs');
const assert=require('node:assert/strict');
run(async({p,shot,key,click,val})=>{
 await click('practice');
 await p.waitForTimeout(200);
 await val("window.requestAnimationFrame=cb=>0");
 await p.waitForTimeout(70);
 await val(`window.advance=(n)=>{
  for(let i=0;i<n;i++){duel.update(STEP,held,taps);taps.length=0;fx.advance(STEP);fx.emit(duel)}
  scene(duel,fx,0);updateTouch()
 }`);
 const frame=async(n,filename)=>{
  await val('advance('+n+')');if(filename)await shot(filename)
 };
 await key('q');await key('w');await p.keyboard.down('v');
 await frame(133,'purple200');assert.equal(await val("duel.cine.max"),true);
 await p.keyboard.up('v');await frame(167,'beam200');
 await frame(447);await key('r');await frame(67,'domain');
 await frame(330,'void');assert.ok(await val('duel.freeze>0'));
 await val("start(false);duel.skip();duel.p.domainCD=9;duel.b.hp=4150;advance(70)");await shot('shrine');
 await frame(358,'clash');await frame(121,'timing');
 for(let i=0;i<3;i++){
  await val('advance(Math.floor((duel.clash.target-duel.clash.t)*120))');
  await key('Space');await frame(20)
 }
 assert.equal(await val('duel.clash.ok'),3);await shot('qte-three');
 await val('for(let i=0;!duel.cine&&i<96;i++)advance(5)');await frame(57,'fire');
 await frame(150,'danger');
 await frame(80,'furnace');
 await val("start(false);duel.skip();duel.b.x=duel.p.x+136;duel.aiTimer=60");
 await p.mouse.click(520,430);await frame(36);await p.mouse.click(520,430);await frame(56,'blackReady');await p.mouse.click(520,430);await frame(29,'black');
 assert.equal(await val('duel.stats.black'),1);
 await val("duel.phase=3;duel.lastStand=true;duel.b.hp=1;advance(162)");await key('q');await frame(160,'ko');assert.equal(await val('duel.win'),true);
 await val("advance(120);result()");
 await p.waitForTimeout(250);await shot('result');
 await val("act('retry');advance(1)");assert.equal(await val('duel.state'),'intro');
 await val("duel.skip();duel.p.hp=1;advance(500);result()");
 await p.waitForTimeout(250);await shot('loss');
 assert.equal(await val('duel.win'),false);
 console.log('PASS: keyboard controls, charged special, both domain scenes, timed counters, furnace, Black Flash, win, loss and retry')
});
