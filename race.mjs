import {distance,headingBetween} from './simulation.mjs';
import {routeProgress} from './map-data.mjs';

export const tracks=[
 {id:'neon',name:['네온 시티','Neon City'],label:['네온 터널 · 더블 시케인','Light tunnel · Double chicane'],accent:'#c1a7ff',metres:3200,seconds:150,line:[[0,0],[120,0],[260,46],[340,46],[540,-43],[650,-43],[790,0],[1020,0],[1120,-35],[1300,40],[1470,-28],[1550,0],[1770,0],[1890,47],[2000,47],[2230,-55],[2460,20],[2650,20],[2790,-40],[2950,0],[3200,0]],width:14},
 {id:'blue',name:['블루 코스트','Blue Coast'],label:['해상 교량 · 연속 S자','Sea bridge · Sweeping bends'],accent:'#4de3fa',metres:3100,seconds:180,line:[[0,0],[100,0],[280,-52],[350,-52],[630,58],[910,-45],[1080,0],[1410,0],[1570,55],[1630,55],[1890,-58],[1950,-58],[2200,48],[2320,48],[2580,-49],[2730,-49],[2900,0],[3100,0]],width:13},
 {id:'pine',name:['파인 리지','Pine Ridge'],label:['산악 능선 · 연속 급커브','Ridge climb · Switchbacks'],accent:'#d5fc77',metres:2700,seconds:210,line:[[0,0],[90,0],[230,58],[470,-62],[510,-62],[760,65],[940,-25],[1020,-25],[1190,58],[1390,-50],[1450,-50],[1680,63],[1710,63],[1960,-64],[2000,-64],[2240,59],[2420,-33],[2540,0],[2700,0]],width:12}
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
    const i=def.line.findIndex(([end])=>s<=end);
    const [start,from]=def.line[i-1], [end,to]=def.line[i];
    const h=(from+(to-from)*(s-5-start)/(end-start))*Math.PI/180;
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
  const route=trackPath(def),end=route.at(-1);
  const bends=def.line.slice(1).flatMap(([end,to],i)=>{
    const [start,from]=def.line[i],angle=to-from;
    if(!angle)return [];
    const radius=(end-start)*180/Math.PI/Math.abs(angle);
    return [{start,end,side:Math.sign(angle),limit:Math.sqrt(radius*6.2)}];
  });
  const pads=({neon:[75,865,1610,2480,3020],blue:[60,960,1210,1980,2930],pine:[50,890,1440,1980,2570]})[def.id]
    .map((s,i)=>({s,lane:i%2?-2.8:2.8}));
  const roads=[{id:'circuit',points:[{x:0,y:80},...route,{...end,y:end.y-18}],tags:{highway:'motorway',oneway:'yes',lanes:'2',width:def.width}}];
  const elevation=def.id==='pine'?p=>9*Math.sin(Math.min(def.metres-75,Math.max(0,-p.y))/210):()=>0;
  return {def,route,roads,bends,pads,elevation};
}
const colors=['#ff7847','#18aac8','#9e9bee','#e3b947','#2975ab','#eeeae1','#cc3650','#a2d150','#8194be'];
export class RaceClock{
  constructor(world,best=null){
    this.world=world;this.time=0;this.penalty=0;this.metres=0;this.checkpoint=0;
    // Two staggered files, with faster challengers starting further back.
    this.rivals=colors.map((color,i)=>({id:i,color,model:i%3?'sedan':'suv',width:1.82,length:4.65,
      pace:world.def.metres/world.def.seconds*(.87+i*.055),finish:Infinity,progress:7+Math.floor((8-i)/2)*7,
      lane:(i%2?1:-1)*2.6,speed:0}));
    this.padIndex=0;this.boost=0;this.draft=0;this.passes=0;this.padsHit=0;this.finished=false;
    this.trace=[0];this.best=best;
  }
  get elapsed(){return this.time+this.penalty;}
  update(dt,pos,speed=0){
    if(this.finished)return;
    this.time+=dt;
    const {route,def}=this.world;
    const progress=routeProgress(route,pos,def.metres);
    this.offRoad=progress.distance>def.width/2-.8;
    this.along=progress.travelled;
    const previous=this.metres;
    if(!this.offRoad && progress.travelled<=previous+15)
      this.metres=Math.max(previous,progress.travelled);
    // Finish plane is perpendicular to the final straight, across the entire road.
    this.finished=this.metres>=def.metres-.001 && pos.y<=route.at(-1).y && !this.offRoad;
    this.checkpoint=Math.floor(this.metres/250);
    if(this.elapsed<3600)while(this.trace.length<=Math.floor(this.elapsed*5))this.trace.push(Math.round(this.metres*10)/10);
    const center=trackPose(route,this.along);
    this.offset=(pos.x-center.x)*Math.cos(center.heading)+(pos.y-center.y)*Math.sin(center.heading);
    this.bend=this.world.bends.find(b=>b.end>this.along && b.start<this.along+Math.max(70,speed*3));
    const pad=this.world.pads[this.padIndex];
    this.boost=Math.max(0,this.boost-dt);
    if(pad && this.metres>=pad.s){
      this.padIndex++;
      if(Math.abs(this.offset-pad.lane)<1.95){
        this.boost=2.6;this.padsHit++;
      }
    }
    let drafting=false;
    // Integrate rivals through off-track penalties as well as the player's driving time.
    const lag=this.elapsed-(this.botClock||0);
    for(let left=lag;left>1e-7;left-=.1){
      const dt=Math.min(.1,left);
      this.botClock=(this.botClock||0)+dt;
      for(const bot of this.rivals){
      if(Number.isFinite(bot.finish))continue;
      const gap=bot.progress-previous;
      const curve=this.world.bends.find(b=>b.end>bot.progress&&b.start<bot.progress+55);
      const cruise=bot.pace*(1.16+.14*Math.sin(this.elapsed*.42+bot.id*2));
      let target=curve?Math.min(cruise,curve.limit*(.87+.027*bot.id)):cruise;
      // Chase a slower car, then move into the vacant lane to pass.
      const blocked=lane=>this.rivals.some(b=>b!==bot && Math.abs(b.progress-bot.progress)<12 && Math.abs(b.lane-lane)<2.2)
        || Math.abs(gap)<9 && Math.abs(lane-this.offset)<2;
      const lead=this.rivals.find(b=>b!==bot&&b.progress>bot.progress&&b.progress-bot.progress<12&&Math.abs(bot.lane-b.lane)<2);
      const behind=gap<0&&gap>-12&&Math.abs(bot.lane-this.offset)<2;
      if(!bot.swap && (lead||behind) && !blocked(-bot.lane))bot.swap=-bot.lane;
      if(bot.swap){
        bot.lane+=Math.sign(bot.swap-bot.lane)*Math.min(dt*3.4,Math.abs(bot.swap-bot.lane));
        if(Math.abs(bot.lane-bot.swap)<.01)bot.swap=0;
      }
      if(lead)target=Math.min(target,lead.speed+Math.max(-3,lead.progress-bot.progress-7));
      if(behind)target=Math.min(target,speed+Math.max(-3,-gap-7));
      bot.braking=bot.speed>target+1;
      bot.speed=Math.max(0,bot.speed+Math.max(-dt*7,Math.min(dt*(2.6+.14*bot.id),target-bot.speed)));
      bot.progress+=bot.speed*dt;
      if(bot.progress>=def.metres)bot.finish=this.elapsed;
      if(gap>5&&gap<23&&Math.abs(this.offset-bot.lane)<1.6&&speed>10)drafting=true;
      if(left<=.100001&&gap>0&&this.metres>bot.progress){
        this.passes++;this.passUntil=this.elapsed+1.25;
      }
    }
    }
    this.draft=drafting?Math.min(1,this.draft+dt):Math.max(0,this.draft-dt*2);
    if(this.offRoad){this.boost=0;this.draft=0;}
  }
  get rank(){
    return 1+this.rivals.filter(b=>b.progress>this.metres).length;
  }
  cars(position){
    const {route,def}=this.world;
    const all=[];
    for(const bot of this.rivals){
      if(this.elapsed>=bot.finish)continue;
      const d=bot.progress;
      const lane=bot.lane;
      const pose=trackPose(route,d,lane);
      if(distance(pose,position)>2.4&&distance(pose,position)<350&&d<def.metres&&!all.some(c=>distance(c,pose)<5))all.push({...bot,...pose,ghost:true});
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
