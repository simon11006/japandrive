import * as T from './vendor/three.module.js';
function texture(draw){
 const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));
 return new T.CanvasTexture(c);
}
export function contactMap(){
 return texture(ctx=>{
  const g=ctx.createRadialGradient(128,128,30,128,128,128);
  g.addColorStop(0,'#080c13');g.addColorStop(.63,'#080c13aa');g.addColorStop(1,'#080c1300');
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
 });
}
export function rippleMap(){
 const map=texture(ctx=>{
  ctx.fillStyle='#808080';ctx.fillRect(0,0,256,256);
  for(let i=0;i<850;i++){
   ctx.fillStyle=i%2?'#eeeeee65':'#22222265';
   ctx.beginPath();ctx.ellipse((i*71.29)%256,(i*13.58)%256,2+i%13,.45+i%3*.22,.11*Math.sin(i),0,Math.PI*2);ctx.fill();
  }
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1800,2600);return map;
}
