const $=id=>document.getElementById(id);
const shell=$('shell'),home=$('home'),overlay=$('overlay'),utils=$('utilities'),touch=$('touch');
let mode='loading',prior='',level=1,duel=null,fx=null,last=0,acc=0,anim=0,effects=!matchMedia('(prefers-reduced-motion:reduce)').matches,touchMode=matchMedia('(pointer:coarse)').matches;
const held=new Set(),taps=[],fingers=new Map();
let hover=-1;
const options={};
try{Object.assign(options,JSON.parse(localStorage.getItem('shinjuku-showdown-v1')||'{}'))}catch{}
if([0,1,2].includes(options.level))level=options.level;
if(options.effects!==undefined)effects=!!options.effects;
audio.on=options.sound!==false;audio.music=options.music!==false;audio.dialogue=options.dialogue!==false;
function save(){
 Object.assign(options,{level,sound:audio.on,music:audio.music,dialogue:audio.dialogue,effects});
 try{localStorage.setItem('shinjuku-showdown-v1',JSON.stringify(options))}catch{}
}
function fit(){
 const scale=Math.min(innerWidth/W,innerHeight/H);
 shell.style.transform='scale('+scale+') translate(-50%,-50%)';
 const density=clamp(scale*devicePixelRatio,.65,1.35);
 const bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;
 if(mode!=='loading')bg.getContext('2d').drawImage(canvas,0,0);
 canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
 g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 if(mode!=='loading')g.drawImage(bg,0,0,W,H)
}
function refresh(){
 $('level').textContent=LEVELS[level].name;
 let record=options['best'+level];
 $('record').textContent=record?'最快通关   '+clockText(record):'';
 utils.querySelector('[data-act="sound"]').classList.toggle('silent',!audio.on);
 utils.querySelector('[data-act="pause"]').classList.toggle('hide',!duel);
 utils.classList.toggle('battle',!!duel);
 home.classList.toggle('hide',!!duel||mode==='loading');
 overlay.classList.toggle('hide',mode==='home'||mode==='game'||mode==='loading');
 home.inert=!overlay.classList.contains('hide');utils.inert=home.inert;
 updateTouch()
}
function clearInput(){
 held.clear();taps.length=0;fingers.clear();hover=-1;canvas.style.cursor='';
 for(let el of touch.children)el.classList.remove('held')
}
function menu(){
 clearInput();audio.stopLines();mode='home';duel=fx=null;overlay.innerHTML='';refresh();poster(anim)
}
function start(practice=false){
 clearInput();audio.start();audio.stopLines();duel=new Duel(level,practice);fx=new FX();
 mode='game';overlay.innerHTML='';audio.beat=0;acc=0;refresh();
 if(practice)duel.skip();
 else audio.play('large')
}
const btn=(a,t,cls='')=>'<button class="'+cls+'" data-act="'+a+'">'+t+'</button>';
function modal(header,title,body,cl=''){
 overlay.innerHTML='<article class="'+cl+'"><header>'+header+'</header><h2>'+title+'</h2>'+body+'</article>';
 clearInput();refresh()
}
function pause(){
 if(!duel||duel.state==='end')return;
 mode='pause';audio.stopLines();
 modal('P A U S E','暂停', '<div class="list">'+
  btn('resume','继续战斗','ink')+btn('guide','术式指南')+
  (duel.practice?btn('ai','陪练进攻　'+(duel.trainingAI?'开':'关')):'')+
  btn('settings','战斗设置')+btn('retry','重新开始')+btn('menu','返回标题')+'</div>')
}
function settings(){
 mode='settings';
 modal('O P T I O N S','战斗设置','<div class="list">'+btn('sound','全部声音　'+(audio.on?'开':'关'))+btn('voices','日语语音　'+(audio.dialogue?'开':'关'))+btn('music','战斗音乐　'+(audio.music?'开':'关'))+btn('effects','震屏与闪光　'+(effects?'开':'关'))+btn('touch','触屏操作　'+(touchMode?'开':'关'))+btn('pause','返回','ink')+'</div>')
}
function resume(){clearInput();mode='game';acc=0;audio.start();refresh()}
function guide(){
 prior=mode;mode='guide';
 const list=[
 ['A D','移动','体术会自动转向靠近你的敌人。'],
 ['Q','术式顺转 · 苍','消耗 18 咒力，将宿傩拉至身前。'],
 ['空格','跳跃','可二段跳，空中按左键俯冲踢击。'],
 ['W','术式反转 · 赫','消耗 22 咒力，发射击退弹。'],
 ['左键','体术 · 黑闪','按住连击，第二击后见金光再点左键。'],
 ['E','反转术式','消耗 36 咒力，回复 260 生命。每战两次。'],
 ['右键','无下限','按住防御，命中前按下可瞬防反击。'],
 ['V','虚式 · 茈','4 秒内接出苍与赫，再按 V 消耗 28 咒力。'],
 ['Shift','瞬移','方向键控制瞬移方向，无法避开空间斩。'],
 ['R','领域展开 · 无量空处','冷却 18 秒。对方可开域时双方相抵。'],
 ['S','下蹲','按住下蹲，松开起身。空中按住可速降。'],
 ['长按 V','200% 的茈','增幅满槽且融合后，长按强化输出。']
 ];
 const keys=list.map(([k,n,d])=>'<div><div>'+(k==='长按 V'?[k]:k.split(' ')).map(v=>'<kbd>'+v+'</kbd>').join('')+'</div><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('');
 modal('C O M B A T　/　0 1','术式指南','<div class="keys">'+keys+'</div>'+
 '<div class="note">优先按 <b>R</b> 对拼。冷却时，白圈入环按<b>空格</b>。全失误即斩杀，成功 1 至 3 次扣 50% / 25% / 10%。<br>宿傩只剩 12% 生命时会施放空间斩。按住 <b>S</b> 下蹲至红线消失，失误将损失 90% 最大生命。<br>'+
 (touchMode?'触控时使用屏幕按键，领域对抗时点按屏幕。':'<b>Esc</b> 暂停　　<b>M</b> 声音　　<b>F</b> 全屏　　训练时 <b>T</b> 切换陪练进攻，<b>P</b> 重置目标')+
 '</div><div class="row">'+btn('back','返回')+btn('maGuide','魔虚罗招式')+btn(duel?'resume':'practice',duel?'继续战斗':'自由训练','ink')+'</div>','guide')
}
function maGuide(){
 mode='maGuide';
 modal('T E N　S H A D O W S　/　0 2','魔虚罗 · 对战指南',
 '<img class="keyart" src="'+ASSETS.rend+'" alt="">'+
 '<h3>法轮四转 · 影中突袭</h3><p>宿傩生命降至 32% 时，魔虚罗会在领域结算后现身。黑影锁定后，赶在白圈合拢前跳起或瞬移。被影子抓住后，无法用无下限挡住退魔之剑。</p>'+
 '<h3>跃斩与穿血</h3><p>先闪出金圈，再跳过宿傩用满象之水模拟的穿血。也可在魔虚罗跃起、烟幕刚出现时用「赫」击退宿傩，打断水击。</p>'+
 '<h3>再适应 · 空间飞斩</h3><p>法轮再次转动后，魔虚罗能斩开空间。金线即将重合时跳跃或瞬移。右臂负伤会让体术伤害暂时减半，反转术式可以提前恢复。宿傩濒死时的红色空间斩只能下蹲躲避。</p>'+
 '<h3>祓除魔虚罗</h3><p>它已适应无下限与苍，能替宿傩挡赫并逐步适应，还能打破无量空处。用体术和黑闪追击，或依次按 Q、W、V 引爆「茈」。直接击败宿傩也能获胜。</p>'+
 '<div class="row">'+btn('toGuide','返回指南')+btn(duel?'resume':'practice',duel?'继续战斗':'自由训练','ink')+'</div>','bestiary')
}
function result(){
 const d=duel,s=d.stats,pass=d.win;
 mode='result';let rec=options['best'+level],best=pass&&(!rec||d.elapsed<rec);
 if(best){options['best'+level]=d.elapsed;save()}
 const stats=[[clockText(d.elapsed),'战斗用时'],[s.best,'最高连击'],[s.counter,'瞬防反击'],[s.black,'黑闪'],[s.purple,'虚式 · 茈'],[s.domain,'领域展开']];
 const tips=pass?(best?'刷新本难度最快纪录':(s.exorcised?'已祓除魔虚罗':'已击败宿傩')+'　·　剩余生命 '+d.p.hp):'宿傩剩余 '+Math.ceil(d.b.hp/d.b.max*100)+'% 生命　·　'+(d.lastTrial?.ok===0?'领域冷却时，白圈进入金环再按空格':d.cutOutcome==='hit'?'按住 S 下蹲躲避空间斩':s.summons&&!s.exorcised?'试试引爆「茈」祓除魔虚罗':!s.purple?'试试依次按 Q、W、V':s.counter?'适时按 E 恢复生命':'命中前按右键瞬防反击');
 modal((pass?'V I C T O R Y':'D E F E A T')+'　/　'+d.diff.name,pass?'决战胜利':'挑战失败',
 '<div class="stats">'+stats.map(([n,title])=>'<div><b>'+n+'</b><span>'+title+'</span></div>').join('')+'</div><div class="note">'+tips+'</div>'+
 '<div class="list">'+btn('retry','再战一次','ink')+(pass&&level<2?btn('harder','挑战'+LEVELS[level+1].name+'难度'):'')+btn('menu','返回标题')+'</div>')
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{if(duel)duel.cue('浏览器不支持全屏',white);else $('record').textContent='浏览器不支持全屏，可尝试 F11'}
}
function ai(){duel.trainingAI=!duel.trainingAI;duel.b.action=null;duel.aiTimer=.65;duel.cue(duel.trainingAI?'陪练开始进攻':'陪练待机',teal)}
function act(a){
 if(mode==='loading')return;
 audio.start();
 if(a!=='sound')audio.play('click');
 switch(a){
  case 'prev':case 'next':level=(level+(a==='prev'?2:1))%3;save();refresh();break;
  case 'fight':start();break;
  case 'maGuide':maGuide();break;
  case 'toGuide':mode=prior;guide();break;
  case 'retry':start(duel.practice);break;
  case 'harder':level=Math.min(2,level+1);save();start();break;
  case 'practice':start(true);break;
  case 'menu':menu();break;
  case 'pause':pause();break;
  case 'resume':resume();break;
  case 'guide':guide();break;
  case 'settings':settings();break;
  case 'ai':ai();pause();break;
  case 'back':if(prior==='pause')pause();else menu();break;
  case 'sound':audio.toggle();save();refresh();if(mode==='settings')settings();break;
  case 'voices':audio.dialogue=!audio.dialogue;audio.stopLines();save();settings();break;
  case 'music':audio.music=!audio.music;save();settings();break;
  case 'effects':effects=!effects;save();settings();break;
  case 'touch':touchMode=!touchMode;settings();break;
  case 'full':full();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(b){b.blur();act(b.dataset.act)}
});
const mapKey=code=>({ArrowLeft:'A',ArrowRight:'D',ArrowUp:'Space',ArrowDown:'S',ShiftLeft:'Shift',ShiftRight:'Shift',NumpadEnter:'Enter'})[code]||code.replace(/^Key/,'');
function down(k){
 if(!held.has(k)){held.add(k);taps.push(k)}
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
 let k=mapKey(e.code);
 if(['Space','Enter'].includes(k)&&document.activeElement?.dataset?.act&&!e.repeat)return;
 if(!['A','D','Space','S','Q','W','V','E','R','T','P','M','F','Shift','Escape','Enter'].includes(k))return;
 e.preventDefault();if(e.repeat||mode==='loading')return;
 if(k==='M')return act('sound');if(k==='F')return act('full');
 if(mode==='home'){
  if(k==='A'||k==='D')act(k==='A'?'prev':'next');
  else if(k==='Enter'||k==='Space')act('fight');
  else if(k==='T')act('practice');
  return
 }
 if(k==='Escape'){
  if(mode==='game')pause();else if(mode==='maGuide')act('toGuide');else if(mode==='guide')act('back');else if(mode==='result')menu();else if(mode==='settings')pause();else resume();
  return
 }
 if(k==='Enter'){
  if(mode==='result')act('retry');else if(mode==='pause')resume();else if(mode==='maGuide')act('toGuide');else if(mode==='guide')act('back');else if(duel?.state==='intro')duel.skip();
  return
 }
 if(mode!=='game')return;
 if(duel.practice&&k==='T')return ai();
 if(duel.practice&&k==='P')return duel.resetBoss();
 down(k)
});
document.addEventListener('keyup',e=>held.delete(mapKey(e.code)));
window.addEventListener('blur',()=>{clearInput();if(mode==='game')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game')pause()});
window.addEventListener('resize',fit);
document.addEventListener('contextmenu',e=>{if(mode==='game'||e.target===canvas)e.preventDefault()});


for(const [k,name,x,y] of [
 ['A','◀',35,765],['D','▶',280,765],['Space','跳',155,660],['Shift','瞬移',155,780],['S','蹲',415,770],
 ['LMB','体术',1440,740],['RMB','无下限',1300,752],['E','反转',1168,765],
 ['Q','苍',1035,770],['W','赫',910,770],['V','茈',785,770],['R','领域',615,770]
]){
 let b=document.createElement('button');b.style.left=x+'px';b.style.top=y+'px';b.textContent=name;
 b.dataset.key=k;b.dataset.label=name;touch.append(b);
 b.addEventListener('pointerdown',e=>{e.preventDefault();if(duel?.cine)return;b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,k);down(k);b.classList.add('held')});
 for(let ev of ['lostpointercapture','pointerup','pointercancel'])b.addEventListener(ev,e=>{
  fingers.delete(e.pointerId);if(!Array.from(fingers.values()).includes(k)){held.delete(k);b.classList.remove('held')}
 })
}
function updateTouch(){
 const show=touchMode&&mode==='game'&&duel&&!duel.clash&&!duel.convergence&&(!duel.cine||duel.cine.name==='purple')&&duel.state==='play';
 touch.classList.toggle('hide',!show);if(!show)return;
 touch.style.opacity=duel.cine?'0':'1';

 const d=duel;
 for(let b of touch.children){
  let k=b.dataset.key,spell=Object.keys(spells).find(n=>spells[n].key===k);
  const cd=k==='Shift'?d.p.dcd:k==='R'?d.p.domainCD:d.cd[spell]||0;
  b.classList.toggle('evade',d.cutting&&k==='S');
  const ready=(!d.cutting||!spell)&&!cd&&(!spell||d.energy>=spells[spell].cost)&&(k!=='R'||d.playerReady)&&(k!=='V'||d.link)&&(k!=='E'||d.heals&&d.p.hp<d.p.max);
  const title=k==='S'&&d.p.crouch?'蹲下':cd?cd.toFixed(1):b.dataset.label;
  if(b.textContent!==title)b.textContent=title;
  b.style.color=ready?(spell?spells[spell].col:white):'#97a4bb';b.style.borderColor=b.style.color
 }
}
function hotIndex(e){
 if(mode!=='game'||duel.state!=='play'||duel.cine||duel.convergence||duel.clash||touchMode)return -1;
 const rect=canvas.getBoundingClientRect(),y=(e.clientY-rect.top)*900/rect.height,x=(e.clientX-rect.left)*1600/rect.width;
 if(y<766||y>852)return -1;
 return hotKeys.findIndex((k,i)=>Math.abs(x-hotX(i))<(i===7?91:76))
}
canvas.addEventListener('pointermove',e=>{
 hover=hotIndex(e);canvas.style.cursor=duel?.canReply?'pointer':''
});
canvas.addEventListener('pointerleave',()=>{hover=-1});
// Mouse events report every button in a chord, including right while left is held.
// Touch and pen inputs use their own pointer IDs, never synthesising a second strike.
function arenaPress(e,mouse){
 if(mode!=='game'||duel.state==='end')return;
 if(duel.state==='intro'){duel.skip();return}
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*1600/rect.width,y=(e.clientY-rect.top)*900/rect.height;
 if(duel.clash||duel.cine?.name==='shrine'){
  if(e.button===0&&y>=759&&y<883&&x>=510&&x<=1090&&duel.canReply)taps.push('R');
  else if(duel.clash&&e.button===0)taps.push('Space');
  return
 }
 if(duel.cine||duel.convergence)return;
 if(mouse){
  if(e.button===0)down('LMB');
  if(e.button===2)down('RMB')
 }
}
canvas.addEventListener('mousedown',e=>{
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();arenaPress(e,true)
});
canvas.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse')return;
 e.preventDefault();arenaPress(e,false)
});
window.addEventListener('mouseup',e=>{
 if(e.button===0)held.delete('LMB');
 if(e.button===2)held.delete('RMB')
});
window.addEventListener('mousemove',e=>{
 if(!touchMode){
  if(!(e.buttons&1))held.delete('LMB');
  if(!(e.buttons&2))held.delete('RMB')
 }
});
function loop(now){
 let dt=clamp((now-last)/1000,0,.09);last=now;anim+=dt;
 if(mode==='home')poster(anim);
 if(mode==='game'){
  acc+=dt;
  while(acc>=STEP){
   duel.update(STEP,held,taps);taps.length=0;acc-=STEP
  }
  scene(duel,fx,dt);audio.score(duel);updateTouch();
  if(duel.state==='end'&&duel.endAge>1.73)result()
 }
 requestAnimationFrame(loop)
}
fit();
loadAssets().then(()=>{
 initSprites();$('logotype').src=ASSETS.title;
 $('loading').classList.add('hide');menu();requestAnimationFrame(loop)
}).catch(e=>{$('loading').textContent='载入失败，请重新打开游戏 · '+e.message;console.error(e)});
