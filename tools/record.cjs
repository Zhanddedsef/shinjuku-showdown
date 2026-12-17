// Render the same single-file game into a sound-synchronised preview.
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs');
const run=require('../tests/browser.cjs'),play=require('./choreography.cjs');
const bin=process.env.FFMPEG||'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe';
const {timeline,duration,seed,summonTime,collisionTime,cutTime,qteTime,win,exorcised,cuts,trials,answers,water,cancels,ducked}=play(1);
if(!win||!cancels||!ducked||!exorcised||!cuts||!trials||!answers||!qteTime||!water||!summonTime)throw Error('Incomplete demo');
const fps=30,frameCount=Math.ceil(duration*fps);
run(async({p,val})=>{
 await p.waitForTimeout(750);
 await val('window.requestAnimationFrame=()=>0');await p.waitForTimeout(60);
 const title=await p.screenshot({type:'jpeg',quality:97});
 const proc=spawn(bin,['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-an','-vcodec','libx264','-threads','5','-pix_fmt','yuv420p','-preset','veryfast','-crf','18','preview/footage.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const end=once(proc,'exit');
 async function write(data){if(!proc.stdin.write(data))await once(proc.stdin,'drain')}
 try{
 for(let i=0;i<45;i++)await write(title);
 await p.evaluate(({timeline,seed,duration})=>{
  window.track=timeline;window.tickNo=0;
  // Schedule the in-game sound nodes at their respective frame times.
  window.oc=new OfflineAudioContext(2,44100*Math.ceil(duration+5),44100);
  window.mockTime=1.5;
  Object.defineProperty(oc,'currentTime',{configurable:true,get(){return mockTime}});
  const ac=window.AudioContext;window.AudioContext=function(){return oc};
  audio.start();window.AudioContext=ac;
  Object.defineProperty(oc,'state',{configurable:true,get(){return 'running'}});
  start();duel.seed=seed;utils.style.display='none';
  window.nextFrame=()=>{
   for(let j=0;j<4;j++){
    if(tickNo%6===0&&track[tickNo/6]){
     let [holds,press]=track[tickNo/6];held.clear();holds.forEach(k=>held.add(k));taps.push(...press)
    }
    duel.update(STEP,held,taps);taps.length=0;tickNo++
   }
   window.mockTime=1.5+tickNo/120;
   scene(duel,fx,1/30);audio.score(duel);
   return canvas.toDataURL('image/jpeg',.947).split(',')[1]
  }
 },{timeline,seed,duration});
 for(let i=0;i<frameCount;i++){
  const data=await val('nextFrame()');await write(Buffer.from(data,'base64'));
  if(i%300===0)console.log('Frames',i,frameCount)
 }
 console.log('Fight stats:',await val('({win:duel.win,hp:duel.p.hp,boss:duel.b.hp,stats:duel.stats})'));
 await val('result()');await p.waitForTimeout(300);
 const result=await p.screenshot({type:'jpeg',quality:97});
 for(let i=0;i<66;i++)await write(result)
 }finally{proc.stdin.end()}
 if((await end)[0])throw Error('ffmpeg failed');
 const sound=await p.evaluate(async()=>{
  delete oc.currentTime;delete oc.state;
  const b=await oc.startRendering(),a=b.getChannelData(0),r=b.getChannelData(1),mix=new Float32Array(a.length*2);
  for(let i=0;i<a.length;i++){mix[i*2]=a[i];mix[i*2+1]=r[i]}
  const bytes=new Uint8Array(mix.buffer);
  let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(str)
 });
 fs.writeFileSync('preview/sound.f32',Buffer.from(sound,'base64'));
 execFileSync(bin,['-y','-hide_banner','-loglevel','error','-i','preview/footage.mp4','-f','f32le','-ar','44100','-ac','2','-i','preview/sound.f32','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest','新宿决战-实机演示.mp4'],{windowsHide:true});
 execFileSync(bin,['-y','-hide_banner','-loglevel','error','-ss',String(summonTime+1.5-.38),'-i','新宿决战-实机演示.mp4','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','魔虚罗-实机演示.mp4'],{windowsHide:true});
 for(const [output,pieces] of [['领域相抵与空间斩.mp4',[[collisionTime-2.65,6.35],[cutTime-4.14,7.5]]],['领域对拼与语音.mp4',[[collisionTime-2.4,7.85],[qteTime-.54,12.12],[cutTime-5.65,6.4]]]]){
 const graph=pieces.map(([when,len],n)=>{
  const span='start='+(when+1.5)+':duration='+len;
  return '[0:v]trim='+span+',setpts=PTS-STARTPTS[v'+n+'];[0:a]atrim='+span+',asetpts=PTS-STARTPTS,afade=t=in:d=0.09,afade=t=out:st='+(len-.18)+':d=0.17[a'+n+']'
 }).join(';')+';'+pieces.map((_,n)=>'[v'+n+'][a'+n+']').join('')+'concat=n='+pieces.length+':v=1:a=1[v][a]';
 execFileSync(bin,['-y','-hide_banner','-loglevel','error','-i','新宿决战-实机演示.mp4','-filter_complex',graph,'-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',output],{windowsHide:true});
 }
 console.log('Recorded',fs.statSync('新宿决战-实机演示.mp4').size,fs.statSync('魔虚罗-实机演示.mp4').size)
});
