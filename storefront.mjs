import * as T from './vendor/three.module.js';
// Reuse window displays across shops. Draw original interiors, shelving and reflections.
const displays=new Map();
export function storefront(seed){
 const id=seed%6;
 if(displays.has(id))return displays.get(id);
 const c=document.createElement('canvas');c.width=768;c.height=256;
 const ctx=c.getContext('2d');
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const light=ctx.createLinearGradient(0,0,0,256);
 light.addColorStop(0,'#1c292e');light.addColorStop(.38,id%2?'#af9068':'#60757c');light.addColorStop(1,'#202932');
 rect(light,0,0,768,256);
 for(let x=0;x<768;x+=96){
  rect('#ffe6b7',x+14,29,71,5);rect('#fff9e4',x+21,45,57,3);
  if(id===2||id===5){
   rect('#202e33',x+46,60,5,161);rect('#b8b9a6',x+12,111,70,41);rect('#273843',x+16,114,62,34);
  }else for(let row=0;row<4;row++){
   const y=114+row*31;
   rect('#353c3e',x,y,96,7);
   for(let j=0;j<8;j++){
    const k=(j*3+row*7+id+x/96)%7;
    rect(['#b8c8b1','#af4432','#d9a953','#396378','#e3d3ae','#718264','#643d30'][k],x+j*12,y-14-k,10,14+k);
    rect('#efd8b8aa',x+j*12,y-10,10,4);
   }
  }
 }
 for(let x=0;x<768;x+=128){
  rect('#263337',x,0,7,256);rect('#b7bdba',x+7,0,2,256);
  ctx.fillStyle='#afdaeb33';ctx.beginPath();ctx.moveTo(x+9,0);ctx.lineTo(x+128,0);ctx.lineTo(x+9,202);ctx.fill();
 }
 rect('#15272e',0,0,768,13);rect('#24333a',0,234,768,22);
 rect('#172731',303,32,162,224);rect('#78969e',311,38,146,204);
 rect('#d8d5be',382,38,4,204);rect('#e7dbbe',311,122,146,10);
 for(const x of [364,400])rect('#e9eee7',x,128,4,34);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
 displays.set(id,mat);return mat;
}
export function bladeSign(name,color){
 const c=document.createElement('canvas');c.width=128;c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,128,512);
 ctx.strokeStyle='#fff5d9';ctx.lineWidth=4;ctx.strokeRect(6,6,116,500);
 const letters=Array.from(name).slice(0,6);
 ctx.font='bold 79px sans-serif';ctx.fillStyle='#fff8ed';ctx.textAlign='center';
 letters.forEach((ch,i)=>ctx.fillText(ch,64,285+(i-(letters.length-1)/2)*76,108));
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map});
}
