const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,'src',n),'utf8');
let assets={};
const voices={};
for(const n of fs.readdirSync(path.join(root,'voices')).sort()){
 if(!n.endsWith('.wav'))continue;
 const pcm=fs.readFileSync(path.join(root,'voices',n));
 if(pcm.toString('ascii',36,40)!=='data'||pcm.readUInt16LE(20)!==1||pcm.readUInt16LE(22)!==1||
    pcm.readUInt32LE(24)!==24000||pcm.readUInt16LE(34)!==16)throw Error('Expected PCM mono 24 kHz / 16 bit: '+n);
 voices[n.slice(0,-4)]=pcm.subarray(44).toString('base64')
}
for(let n of fs.readdirSync(path.join(root,'assets')).sort()){
 if(n.endsWith('.webp'))assets[n.slice(0,-5)]='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets',n)).toString('base64')
}
const code=['frames.js','battle.js','audio.js','render.js','shadows.js','main.js'].map(read).join('\n;\n');
const html=read('index.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*SCRIPT*/',()=>"'use strict';\nconst VOICES="+JSON.stringify(voices)+";\nconst ASSETS="+JSON.stringify(assets)+";\n"+code);
fs.writeFileSync(path.join(root,'新宿决战.html'),html);
console.log('Built',(Buffer.byteLength(html)/1048576).toFixed(2),'MiB');
