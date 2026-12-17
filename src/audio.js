// Original procedural score and one-shots. All nodes are scheduled on the audio clock.
class Sound{
 constructor(){
  this.ctx=null;this.on=true;this.music=true;this.dialogue=true;this.beat=0;this.when=0;
  this.buffers={};this.lines=[];this.recent={};this.spoken=0
 }
 start(){
  if(!this.on)return;
  if(!this.ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   const c=this.ctx=new Audio();
   this.out=c.createGain();this.out.gain.value=.52;
   this.back=c.createGain();this.back.connect(this.out);
   // Synchronous PCM decoding allows the first keypress and offline capture
   // to use identical samples, with no external requests or playback race.
   for(const [name,b64] of Object.entries(VOICES)){
    const raw=atob(b64),b=c.createBuffer(1,raw.length/2,24000),dst=b.getChannelData(0);
    for(let i=0;i<dst.length;i++){
     const u=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
     dst[i]=(u>=32768?u-65536:u)/32768
    }
    this.buffers[name]=b
   }
   const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=7;
   const master=c.createGain();master.gain.value=.77;
   // Catch short transients when several impacts land on the same audio frame.
   const peak=c.createWaveShaper(),curve=new Float32Array(4097);
   for(let i=0;i<curve.length;i++){
    const x=i/2048-1,v=Math.abs(x);
    curve[i]=v<=.56?x:Math.sign(x)*(.56+.23*Math.tanh((v-.56)/.23))
   }
   peak.curve=curve;
   this.out.connect(limiter).connect(master).connect(peak).connect(c.destination);
   const l=c.sampleRate*2;this.buf=c.createBuffer(1,l,c.sampleRate);
   const data=this.buf.getChannelData(0);for(let i=0;i<l;i++)data[i]=Math.random()*2-1
  }
  if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
 }
 toggle(){
  this.on=!this.on;
  if(this.on)this.start();
  else this.stopLines();
  if(this.ctx)this.out.gain.setTargetAtTime(this.on?.52:0,this.ctx.currentTime,.015)
 }
 stopLines(side){
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  this.lines=this.lines.filter(line=>{
   if(line.end<=t)return false;
   if(side&&side!==line.side)return true;
   line.amp.gain.cancelScheduledValues(t);
   line.amp.gain.setTargetAtTime(0,t,.008);
   line.src.stop(t+.035);return false
  });
  if(!side){
   this.recent={};this.back.gain.cancelScheduledValues(t);
   this.back.gain.setTargetAtTime(1,t,.025)
  }
 }
 speak(cue){
  if(!this.ctx||!this.on||!this.dialogue)return;
  const c=this.ctx,t=c.currentTime;
  this.lines=this.lines.filter(line=>line.end>t);
  const wait={slash:4,challenge:15,black:9}[cue]||0;
  if(t-(this.recent[cue]??-100)<wait)return;
  const priority=['domain','shrine','both','reply'].includes(cue);
  if(wait&&this.lines.some(line=>line.end>t+.1))return;
  if(priority&&cue!=='reply')this.stopLines();
  else if(priority)this.stopLines('g');
  else if(this.lines.some(line=>line.priority))return;
  this.recent[cue]=t;
  const say=(side,id,delay=0,level=1.85)=>{
   const b=this.buffers[id];if(!b)return;
   let start=t+delay;
   const busy=this.lines.filter(l=>l.side===side).reduce((v,l)=>Math.max(v,l.end),t);
   if(busy>start+.32)this.stopLines(side);
   else start=Math.max(start,busy+.018);
   const src=c.createBufferSource(),amp=c.createGain(),pan=c.createStereoPanner();
   src.buffer=b;pan.pan.value=side==='g'?-.22:.22;
   amp.gain.value=level;src.connect(amp).connect(pan).connect(this.out);
   src.start(start);this.spoken++;
   this.lines.push({src,amp,side,end:start+b.duration,priority})
  };
  switch(cue){
   case 'shrine':say('s','sOpen');say('s','sName',1.54);break;
   case 'domain':case 'reply':say('g','gOpen');say('g','gName',1.47);break;
   case 'both':
    say('g','gOpen');say('s','sOpen',.31,1.55);
    say('g','gName',1.46);say('s','sName',2.10,1.72);break;
   case 'blue':case 'red':case 'heal':say('g',cue,0,1.63);break;
   case 'purple':say('g','imaginary');say('g','purple',.77);break;
   case 'black':say('g','answer',.08,1.28);break;
   case 'world':case 'slash':say('s','slash');break;
   case 'furnace':say('s','fire');break;
   case 'summon':say('s','laugh',.09,1.28);break;
   case 'challenge':say('s','taunt',0,1.34);break;
   default:return
  }
  const until=this.lines.reduce((v,l)=>Math.max(v,l.end),t);
  const bed=this.back.gain;bed.cancelScheduledValues(t);
  bed.setTargetAtTime(priority?.38:.56,t,.022);bed.setTargetAtTime(1,until,.09)
 }
 tone(from,to,dur,vol,type='sine',delay=0,attack=.004){
  if(!this.ctx||!this.on)return;
  const c=this.ctx,t=c.currentTime+Math.max(0,delay),v=c.createGain();
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let src;
  if(type==='noise'){
   src=c.createBufferSource();src.buffer=this.buf;src.loop=true;const filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=.85;
   filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur);src.connect(filter).connect(v)
  }else{
   src=c.createOscillator();src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+dur);src.connect(v)
  }
  v.connect(this.back);src.start(t);src.stop(t+dur+.01)
 }
 play(name){
  if(!this.ctx||!this.on)return;
  const a=(...v)=>this.tone(...v),n=(f,to,d,v,wait=0)=>a(f,to,d,v,'noise',wait);
  switch(name){
   case 'collision':
    a(67,222,.64,.51,'triangle');a(396,98,.6,.32,'triangle');
    n(124,5320,.54,.54);n(4820,195,.85,.9,.52);a(112,29,1.08,.95,'sine',.49);break;
   case 'sever':
    a(98,37,1.66,.57,'triangle');a(483,1621,1.61,.12);n(100,1720,1.38,.44);break;
   case 'wheel':
    for(let [i,h] of [415,623,997,1720,2742].entries())a(h,h*.992,1.08+i*.098,.19/(i+1),'sine',i*.006);
    n(4900,1002,.113,.37);a(81,48,.28,.23);break;
   case 'summon':this.play('wheel');n(185,2540,1.9,.47);a(51,24,1.79,.79);a(111,46,1.63,.4,'triangle');a(220,62,1.32,.19,'triangle',.35);break;
   case 'shadow':n(120,1720,.68,.46);a(182,39,1.1,.45,'triangle');break;
   case 'maCut':n(3100,260,.38,.7);a(740,126,.23,.22);a(185,35,.46,.52);break;
   case 'water':n(8650,580,.49,.75);a(1785,384,.23,.16,'triangle');break;
   case 'rend':n(6900,250,.78,.72);a(1800,1650,1.24,.082);a(100,33,1.07,.56);a(432,40,.35,.26,'triangle',.057);break;
   case 'shatter':for(let i=0;i<6;i++)a(1400+i*530,930+i*510,.62,.078,'sine',i*.025);n(4900,510,.68,.64);a(111,32,.74,.58);break;
   case 'click':a(600,980,.08,.11);a(172,82,.14,.22);break;
   case 'swing':n(560,2800,.13,.45);break;
   case 'jump':a(220,500,.13,.12);n(250,1300,.18,.22);break;
   case 'shield':a(341,650,.26,.14);a(1340,1560,.17,.08);break;
   case 'block':a(670,580,.28,.15,'triangle');n(2500,600,.26,.66);break;
   case 'hit':case 'hurt':
    a(185,42,.23,.82);n(2900,90,.19,.85);a(140,38,.25,.29,'triangle');if(name==='hurt')n(480,190,.57,.38);break;
   case 'black':n(1300,150,.21,1);a(65,27,.94,.88,'triangle',.09);n(4900,53,.77,1,.074);break;
   case 'dash':n(350,6200,.19,.73);a(650,74,.25,.19,'triangle');break;
   case 'cut':n(7800,450,.31,.73);a(1720,260,.16,.2,'triangle');a(140,60,.22,.3);break;
   case 'warn':a(345,304,.34,.19,'triangle');a(691,560,.24,.13);break;
   case 'large':a(88,46,1.41,.57,'triangle');n(300,1630,1.15,.67);break;
   case 'gather':n(500,4700,.39,.32);a(160,1300,.37,.19);break;
   case 'blue':a(978,62,.63,.37);n(2800,84,.66,.73);a(270,1510,.56,.14,'triangle');break;
   case 'red':a(110,780,.42,.33,'triangle');n(440,3700,.3,.67);break;
   case 'blast':case 'heavy':
    a(140,26,.78,.87);a(78,31,.39,.38,'triangle');n(1680,81,.78,.92);n(3200,250,.35,.65,.055);break;
   case 'ready':case 'heal':case 'parry':case 'ping':
    (name==='ping'?[940]:name==='ready'?[659,988]:[660,990,1320]).forEach((v,i)=>a(v,v,.45,.22,'sine',i*.055));
    if(name==='parry')n(5700,620,.27,.6);break;
   case 'purple':case 'shrine':case 'domain':
    n(130,2700,1.6,.63);a(125,29,1.4,.9);n(2300,65,1.28,.85);
    (name==='shrine'?[82,87,110,165]:[165,247,330,415]).forEach((v,i)=>a(v*.78,v,1.73,.17,'triangle',i*.045,.15));
    a(75,810,1.32,.25,'sine',.21,.54);break;
   case 'void':n(8400,220,1.73,.68);a(320,48,1.63,.55);break;
   case 'start':n(1720,87,.79,.95);a(120,38,.75,.76);break;
   case 'win':case 'loss':
    (name==='win'?[220,330,440,554,660,880]:[196,130,123,82]).forEach((v,i)=>a(v,v,1.53,.2,'triangle',i*.14));
    a(135,28,1,.71);n(1120,97,1.18,.7);break
  }
 }
 score(d){
  const c=this.ctx;if(!c||!this.on||!this.music||c.state!=='running'||!d||d.state!=='play'||d.cine||d.clash||d.freeze||mode!=='game')return;
  const pulse=60/(128+d.phase*9)/4;
  if(c.currentTime>this.when+.05)this.when=c.currentTime;
  while(this.when<c.currentTime+.105){
   const q=this.beat++%128,j=q%16,bar=Math.floor(q/16),r=[55,55,43.654,48.999,55,55,65.406,51.913][bar];
   const v=this.when-c.currentTime,beat=(f,to,len,gain,type='sine',delay=0)=>this.tone(f,to,len,gain,type,v+delay);
   if(j===0){
    for(let n of [2,3,4,6])beat(r*n,r*n*1.004,2.38,.053,'triangle');
    beat(r*1.5,r*1.48,1.71,.07)
   }
   if([0,3,6,8,11].includes(j)||d.phase===3&&j===14){beat(148,36,.32,.44);beat(430,75,.19,.28,'noise')}
   if([4,12].includes(j)){beat(1800,630,.23,.31,'noise');beat(226,108,.18,.21,'triangle')}
   if(j%2===0||d.phase>1)beat(8900,5500,.061,j%4?.075:.11,'noise');
   if([0,2,3,6,8,10,11,14].includes(j)){
    beat(r,r,.24,.17,'triangle');beat(r*2,r*2,.16,.055,'triangle')
   }
   if([0,3,7,10,14].includes(j)){
    const tones=[0,7,12,15,14,7,0,10,12,7,3,12,15,19,15,7,10,7,3,-2];
    const f=220*2**(tones[(bar%4)*5+[0,3,7,10,14].indexOf(j)]/12);
    beat(f*1.018,f,.39,.075,'triangle');beat(f*2,f*2,.16,.032);
    beat(f,f,.33,.029,'triangle',pulse*3)
   }
   this.when+=pulse
  }
 }
}
const audio=new Sound();
