const {chromium}=require('playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const file=pathToFileURL(path.resolve('新宿决战.html')).href;
const edge=process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
async function run(test,opts={}){
 require('node:fs').mkdirSync('preview',{recursive:true});
 let browser=await chromium.launch({executablePath:edge,headless:true,args:['--disable-background-timer-throttling','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},...opts});
 let errors=[];
 p.on('pageerror',e=>{console.error('browser:',e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(7000);
 await p.goto(file);
 await p.waitForFunction("mode==='home'");
 let shot=async name=>p.screenshot({path:'preview/'+name+'.png'});
 let click=a=>p.locator('button[data-act="'+a+'"]:visible').last().click();
 let key=async k=>p.keyboard.press(k);
 let val=s=>p.evaluate(s);
 await test({p,shot,key,click,val,errors});
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
module.exports=run;
if(require.main===module)run(async({p,shot,key,click,val})=>{
 await p.waitForTimeout(700);await shot('title');
 await click('guide');await p.waitForTimeout(300);await shot('guide');
 await click('practice');await p.waitForTimeout(520);await shot('training');
 await key('q');await p.waitForTimeout(290);await shot('blue');
 await key('w');await p.waitForTimeout(570);await shot('fusion');
 await key('v');await p.waitForTimeout(370);await shot('technique');
 await p.waitForTimeout(1000);await shot('blast');
 await key('Escape');await p.waitForTimeout(200);await shot('pause');
 console.log(await val("({mode,hp:duel.b.hp,stats:duel.stats,cd:duel.cd,context:audio.ctx?.state,time:duel.time})"));
 await click('resume');await key('r');await p.waitForTimeout(3300);await shot('unlimited');
 await key('Escape');await click('menu');await click('fight');await key('Enter');
 await p.waitForTimeout(1190);await shot('warning');
 await key('Escape');await click('retry');await p.waitForTimeout(720);await shot('intro')
});
