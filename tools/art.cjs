// Package generated artwork. Sprite bounds are based on connected alpha regions,
// so running strides and the KO frame can overlap the regular cell grid.
const fs=require('node:fs'),sharp=require('sharp');
const names=['street','versus','shrine','void','title','cutins','gojo','gojo2','sukuna','sukuna2','ruin','hollow','inferno','gojo3','sukuna3','makora','makora2','summon','rend'];
const anchors={
 makora:[84,255,419,589,81,249,415,593,87,235,414,590],
 makora2:[84,251,419,590,85,256,417,580,79,247,420,586],
 gojo3:[88,243,412,584,77,215,411,578,75,239,398,575],
 sukuna3:[81,243,402,574,85,227,418,575,71,249,423,585],
 gojo:[80,236,397,575,69,235,393,581,70,244,401,571],
 gojo2:[87,246,417,586,85,248,408,591,77,246,424,587],
 sukuna:[81,245,416,595,72,240,400,593,73,251,414,582],
 sukuna2:[87,246,415,584,79,249,403,591,75,246,418,586]
};
async function frames(img,name){
 let {data,info:{width:w,height:h}}=await img.clone().ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
 let pos=new Int32Array(data.length),arr=[];
 for(let i=0;i<data.length;i++){
  if(data[i]<75)continue;
  let l=w,r=0,t=h,b=0,a=0,z=1;pos[0]=i;data[i]=0;
  while(a<z){
   let j=pos[a++],x=j%w,y=(j-x)/w;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(let k of [j-1,j+1,j-w,j+w])if(data[k]>=75){pos[z++]=k;data[k]=0}
  }
  if(z>3500)arr.push({l,r,t,b,z})
 }
 arr.sort((a,b)=>Math.floor((a.t+a.b)/724)*w+a.l-Math.floor((b.t+b.b)/724)*w-b.l);
 if(arr.length!==12)throw Error(JSON.stringify(arr));
 return arr.map(({l,r,t,b},i)=>{
   let x=Math.max(l-3,0),y=Math.max(t-3,0);
   return [x,y,Math.min(r+4,w)-x,Math.min(b+4,h)-y,Math.round(anchors[name][i]*w/680)-x]
 })
}
(async()=>{
 const coords={};
 for(let n of names){
  let img=sharp('art/'+n+'.png');
  if(anchors[n])coords[n]=await frames(img,n);
  await img.webp({quality:n==='title'?96:91,alphaQuality:94,effort:5}).toFile('assets/'+n+'.webp');
 }
 fs.writeFileSync('src/frames.js','const frames='+JSON.stringify(coords)+';\n');
 console.log(coords);
})();
