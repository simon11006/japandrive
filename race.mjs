import {distance,headingBetween,vehicleCorners} from './simulation.mjs';
import {routeProgress} from './map-data.mjs';

export const tracks=[
 {id:'neon',name:['네온 시티','Neon City'],label:['도심 야경 · 고속 직선','Night skyline · Fast straights'],accent:'#c1a7ff',metres:3200,seconds:150,waves:[[48,1050],[23,815]],width:14},
 {id:'blue',name:['블루 코스트','Blue Coast'],label:['해안 고속도로 · 연속 S자','Seaside highway · Sweeping bends'],accent:'#4de3fa',metres:3100,seconds:180,waves:[[74,940],[23,540]],width:13},
 {id:'pine',name:['파인 리지','Pine Ridge'],label:['산악 숲길 · 급커브','Forest hills · Tight corners'],accent:'#d5fc77',metres:2700,seconds:210,waves:[[43,530],[18,350]],width:12}
];
export function clock(seconds){
  if(!Number.isFinite(seconds))return '—';
  return formatTime(Math.round(seconds*100));
}
export function formatTime(n){
  return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
export function trackPath(def){
  const points=[{x:0,y:0}],step=10;
  for(let s=step;s<=def.metres;s+=step){
    const fade=Math.max(0,Math.min(1,(s-90)/150,(def.metres-s-100)/170));
    const h=fade*def.waves.reduce((sum,[a,w])=>sum+a*2*Math.PI/w*Math.sin(s*2*Math.PI/w),0);
    const p=points.at(-1);
    points.push({x:p.x+Math.sin(h)*step,y:p.y-Math.cos(h)*step});
  }
  return points;
}
export function trackPose(points,d,lateral=0){
  const i=Math.max(0,Math.min(Math.floor(d/10),points.length-2)),a=points[i],b=points[i+1];
  const t=(d-i*10)/10,h=headingBetween(a,b);
  return {x:a.x+(b.x-a.x)*t+lateral*Math.cos(h),y:a.y+(b.y-a.y)*t+lateral*Math.sin(h),heading:h};
}
export function makeRace(def){
  const route=trackPath(def),end=route.at(-1),center={x:end.x+3,y:end.y};
  const rect=(width,length)=>vehicleCorners({...center,heading:0},{width,length});
  const bay={type:'bay',target:true,name:'P',center,entry:{...center,y:center.y+3.5},heading:0,width:3.6,length:7,points:rect(3.6,7),lotPoints:rect(24,32)};
  const roads=[{id:'circuit',points:[{x:0,y:80},...route,{...end,y:end.y-18}],tags:{highway:'motorway',oneway:'yes',lanes:'2',width:def.width}}];
  const elevation=def.id==='pine'?p=>9*Math.sin(Math.min(def.metres-75,Math.max(0,-p.y))/210):()=>0;
  return {def,route,roads,bay,elevation};
}
const colors=['#ff7847','#18aac8','#9e9bee','#e3b947','#2975ab','#eeeae1','#cc3650','#a2d150','#8194be'];
export class RaceClock{
  constructor(world,best=null){
    this.world=world;this.elapsed=0;this.metres=0;this.checkpoint=0;
    const pace=world.def.seconds/300;
    this.rivals=colors.map((color,i)=>({id:i,color,model:i%3?'sedan':'suv',width:1.82,length:4.65,
      arrival:(236+i*11)*pace,finish:(236+i*11)*pace+[17,9,18,8,13,10,20,11,16][i],progress:0}));
    this.trace=[0];this.best=best;
  }
  update(dt,pos){
    this.elapsed+=dt;
    const {route,def}=this.world;
    const progress=routeProgress(route,pos,def.metres);
    this.offRoad=progress.distance>def.width/2-.8;
    this.along=progress.travelled;
    if(progress.distance<=def.width/2+3&&progress.travelled<=this.metres+15)
      this.metres=Math.max(this.metres,progress.travelled);
    this.checkpoint=Math.floor(this.metres/250);
    if(this.elapsed<1200)while(this.trace.length<=Math.floor(this.elapsed*5))this.trace.push(Math.round(this.metres*10)/10);
    for(const bot of this.rivals){
      const t=Math.min(1,this.elapsed/bot.arrival);
      const ramp=Math.min(1,this.elapsed/7);
      const wave=Math.sin(t*8*Math.PI+bot.id)*Math.sin(t*Math.PI)*14;
      const travel=Math.max(0,(this.elapsed-3.5*(2*ramp-ramp*ramp))/(bot.arrival-3.5));
      bot.progress=Math.min(def.metres,Math.max(bot.progress,def.metres*travel+wave));
    }
  }
  get parking(){return this.metres>=this.world.def.metres-15}
  get rank(){
    return 1+this.rivals.filter(b=>b.finish<=this.elapsed||!this.parking&&b.progress>this.metres).length;
  }
  cars(position){
    const {route,def}=this.world;
    const all=[];
    for(const bot of this.rivals){
      if(this.elapsed>=bot.finish)continue;
      const d=bot.progress;
      const lane=(bot.id%2?1:-1)*(2.6+.35*Math.sin(this.elapsed*.3+bot.id));
      const pose=trackPose(route,d,lane);
      if(distance(pose,position)>5&&distance(pose,position)<350&&d<def.metres-10&&!all.some(c=>distance(c,pose)<5))all.push({...bot,...pose,ghost:true});
    }
    const bestD=this.best?.trace?.[Math.floor(this.elapsed*5)];
    if(Number.isFinite(bestD)){
      const next=this.best.trace[Math.floor(this.elapsed*5)+1]??bestD;
      const pose=trackPose(route,bestD+(next-bestD)*(this.elapsed*5%1),0);
      if(distance(pose,position)>5&&distance(pose,position)<350)all.push({...pose,id:'best',ghost:true,model:'sedan',length:4.6,width:1.8,color:'#39fff6'});
    }
    return all;
  }
}

export function drawTrackCard(canvas,def){
  const ctx=canvas.getContext('2d'),night=def.id==='neon',sea=def.id==='blue';
  canvas.width=640;canvas.height=380;
  let seed=72;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sky=ctx.createLinearGradient(0,0,0,260);
  sky.addColorStop(0,night?'#14163e':sea?'#118edd':'#376067');
  sky.addColorStop(1,night?'#ec6eac':sea?'#fff4d3':'#ffde9e');
  ctx.fillStyle=sky;ctx.fillRect(0,0,640,380);
  ctx.fillStyle=night?'#ffcaff':'#fffada';
  ctx.beginPath();ctx.arc(night?348:240,134,62,0,7);ctx.fill();
  ctx.fillStyle=sea?'#087ca4':'#294c46';ctx.fillRect(0,224,640,156);
  const poly=(color,...xy)=>{ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);ctx.closePath();ctx.fill()};
  for(let i=0;i<28;i++){
    const x=i*28-55,y=30+rand()*140;
    if(night){
      const top=y+190-Math.min(180,Math.abs(x-320)*.8);
      ctx.fillStyle=i%2?'#171931':'#21264c';ctx.fillRect(x,top,43,340);
      ctx.fillStyle=i%3?'#b9a6ff':'#ff948f';
      for(let j=top+10;j<300;j+=12)if(rand()>.4)ctx.fillRect(x+6,j,25,3);
    }else if(!sea||x>345){
      poly(i%2?'#456962':'#2a5250',x-170,225,x,y,x+200,225);
    }
  }
  if(sea){
    for(let i=0;i<65;i++){ctx.fillStyle='#8ae4e9';ctx.fillRect(rand()*320,226+rand()*155,rand()*65,2)}
    poly('#fff5dd',95,277,146,277,136,285,106,285);poly('#fff5dd',96,272,127,229,127,272);
  }
  if(!night)for(let i=0;i<52;i++){
    const x=rand()*640;
    if((sea&&x<410)||Math.abs(x-320)<70)continue;
    const h=rand()*180+60;
    poly(i%2?'#123d38':'#22514a',x-34,314,x,314-h,x+34,314);
  }
  for(let i=0;i<156;i++){
    const u=i/155,x=320+Math.sin(u*4)*(sea?70:night?14:-86),w=18+u*u*280;
    ctx.fillStyle=i%28<14?'#fff':def.accent;ctx.fillRect(x-w-12*u,224+i,2*w+24*u,1.6);
    ctx.fillStyle='#162133';ctx.fillRect(x-w,224+i,w*2,1.6);
    if(i%40<21){ctx.fillStyle='white';ctx.fillRect(x-4*u,224+i,9*u,1.6)}
  }
  ctx.font='italic 1000 48px Arial';ctx.fillStyle='white';ctx.fillText('0'+(tracks.indexOf(def)+1),25,61);
}
