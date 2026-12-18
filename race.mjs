import {trafficBody} from './traffic-fleet.mjs';
import {distance,headingBetween} from './simulation.mjs';
import {routeProgress} from './map-data.mjs';

export const tracks=[
 {id:'neon',name:['네온 시티','Neon City'],label:['네온 터널 · 더블 시케인','Light tunnel · Double chicane'],accent:'#c1a7ff',metres:3200,seconds:150,line:[[0,0],[120,0],[260,46],[340,46],[540,-43],[650,-43],[790,0],[1020,0],[1120,-35],[1300,40],[1470,-28],[1550,0],[1770,0],[1890,47],[2000,47],[2230,-55],[2460,20],[2650,20],[2790,-40],[2950,0],[3200,0]],width:17.6},
 {id:'blue',name:['블루 코스트','Blue Coast'],label:['해상 교량 · 연속 S자','Sea bridge · Sweeping bends'],accent:'#4de3fa',metres:3100,seconds:180,line:[[0,0],[100,0],[280,-52],[350,-52],[630,58],[910,-45],[1080,0],[1410,0],[1570,55],[1630,55],[1890,-58],[1950,-58],[2200,48],[2320,48],[2580,-49],[2730,-49],[2900,0],[3100,0]],width:17.6},
 {id:'pine',name:['파인 리지','Pine Ridge'],label:['산악 능선 · 연속 급커브','Ridge climb · Switchbacks'],accent:'#d5fc77',metres:2700,seconds:210,line:[[0,0],[90,0],[230,58],[470,-62],[510,-62],[760,65],[940,-25],[1020,-25],[1190,58],[1390,-50],[1450,-50],[1680,63],[1710,63],[1960,-64],[2000,-64],[2240,59],[2420,-33],[2540,0],[2700,0]],width:17.6}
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
  const t=(d-i*10)/10;
  // Uniform cubic B-spline over 10 m samples. Its tangent turns continuously
  // at joins, including for cars offset to either side of the centreline.
  if(i===0||i===points.length-2){
    // All circuits start and finish with long straights. Allow extrapolation.
    const h=headingBetween(a,b);
    return {x:a.x+(b.x-a.x)*t+lateral*Math.cos(h),y:a.y+(b.y-a.y)*t+lateral*Math.sin(h),heading:h};
  }
  const prev=points[i-1],next=points[i+2],u=1-t;
  const ax=prev.x-2*a.x+b.x,ay=prev.y-2*a.y+b.y;
  const bx=a.x-2*b.x+next.x,by=a.y-2*b.y+next.y;
  const dx=b.x-a.x,dy=b.y-a.y;
  const h=Math.atan2(dx+(bx*t*t-ax*u*u)/2,-dy-(by*t*t-ay*u*u)/2);
  return {
    x:a.x+dx*t+(ax*u**3+bx*t**3)/6+lateral*Math.cos(h),
    y:a.y+dy*t+(ay*u**3+by*t**3)/6+lateral*Math.sin(h),
    heading:h
  };
}
export function sprintPreviewPose(route,s){
  const pose=trackPose(route,s);
  // Look into the bend over a wider baseline without rotating the car early.
  return {...pose,cameraHeading:headingBetween(trackPose(route,s-8),trackPose(route,s+20))};
}
// Distances and records follow the midpoint of the two left lanes.
export function opposingTraffic(world,along,time){
  const {route,def}=world,lane=def.width/4,cars=[];
  for(let row=0;row<2;row++){
    const spacing=106+row*27,velocity=16+row*5;
    const phase=70+row*52-time*velocity;
    const first=Math.ceil((Math.max(0,along-130)-phase)/spacing);
    for(let i=first;;i++){
      const d=phase+i*spacing;
      if(d>Math.min(def.metres,along+340))break;
      const pose=trackPose(route,d,lane*(1.5+row));
      cars.push({...trafficBody((i*7+row*3)%15),...pose,heading:pose.heading+Math.PI,
        id:'opposite-'+row+'-'+i,oncoming:true,lane:lane*(1.5+row),speed:velocity,color:colors[(i+row*4)%colors.length]});
    }
  }
  return cars;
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
    .map((s,i)=>({s,lane:i%2?-2.2:2.2}));
  const centre=route.map((_,i)=>trackPose(route,i*10,def.width/4));
  const roads=[{id:'circuit',points:[{x:def.width/4,y:80},...centre,{x:end.x+def.width/4,y:end.y-18}],
    tags:{highway:'motorway',oneway:'no',lanes:'4',width:def.width,overtaking:'no'}}];
  const elevation=def.id==='pine'?p=>9*Math.sin(Math.min(def.metres-75,Math.max(0,-p.y))/210):()=>0;
  return {def,route,roads,bends,pads,elevation};
}
const colors=['#ff7847','#18aac8','#9e9bee','#e3b947','#2975ab','#eeeae1','#cc3650','#a2d150','#8194be'];
export class RaceClock{
  constructor(world,best=null,stars=3){
    this.stars=stars;
    this.paceFactor=[.95,1.19,1.51,1.83,2.13][stars-1];
    this.cornerFactor=[.77,.88,1,1.075,1.15][stars-1];
    this.world=world;this.time=0;this.penalty=0;this.metres=0;this.checkpoint=0;
    // Two staggered files, with faster challengers starting further back.
    this.rivals=Array.from({length:19},(_,i)=>({id:i,color:colors[i%colors.length],...trafficBody(i,true),
      pace:world.def.metres/world.def.seconds*this.paceFactor*(.87+i*.024),finish:Infinity,progress:7+Math.floor((18-i)/2)*7,
      lane:(i%2?1:-1)*2.2,speed:0}));
    this.padIndex=0;this.boost=0;this.draft=0;this.passes=0;this.padsHit=0;this.finished=false;
    this.trace=[0];this.best=best;
  }
  get elapsed(){return this.time+this.penalty;}
  update(dt,pos,speed=0){
    if(this.finished)return;
    this.time+=dt;
    const {route,def}=this.world;
    const progress=routeProgress(route,pos,def.metres);

    this.previousAlong=this.along??progress.travelled;
    this.previousOffset=this.offset;
    this.along=progress.travelled;
    const center=trackPose(route,this.along);
    this.offset=(pos.x-center.x)*Math.cos(center.heading)+(pos.y-center.y)*Math.sin(center.heading);
    this.previousOffset??=this.offset;
    this.offRoad=Math.abs(this.offset-def.width/4)>def.width/2+1 || pos.y>route[0].y+4;
    const previous=this.metres;
    if(!this.offRoad && progress.travelled<=previous+15)
      this.metres=Math.max(previous,progress.travelled);
    // Finish plane is perpendicular to the final straight, across the entire road.
    this.finished=this.metres>=def.metres-.001 && pos.y<=route.at(-1).y && !this.offRoad;
    this.checkpoint=Math.floor(this.metres/250);
    if(this.elapsed<3600)while(this.trace.length<=Math.floor(this.elapsed*5))this.trace.push(Math.round(this.metres*10)/10);
    this.bend=this.world.bends.find(b=>b.end>this.along && b.start<this.along+Math.max(70,speed*3));
    const pad=this.world.pads[this.padIndex];
    this.boost=Math.max(0,this.boost-dt);
    if(pad && this.metres>=pad.s){
      this.padIndex++;
      if(Math.abs(this.offset-pad.lane)<2.34){
        this.boost=2.6;this.padsHit++;
      }
    }
    let drafting=false;
    // Integrate rivals through off-track penalties as well as the player's driving time.
    for(const bot of this.rivals)bot.lastProgress=bot.progress;
    const lag=this.elapsed-(this.botClock||0);
    for(let left=lag;left>1e-7;left-=.1){
      const dt=Math.min(.1,left);
      this.botClock=(this.botClock||0)+dt;
      for(const bot of this.rivals){
      if(Number.isFinite(bot.finish))continue;
      const gap=bot.progress-previous;
      const curve=this.world.bends.find(b=>b.end>bot.progress&&b.start<bot.progress+55);
      const cruise=bot.pace*(1.16+.14*Math.sin(this.elapsed*.42+bot.id*2));
      let target=curve?Math.min(cruise,curve.limit*this.cornerFactor*(.87+.012*bot.id)):cruise;
      // Chase a slower car, then move into the vacant lane to pass.
      const blocked=lane=>this.rivals.some(b=>b!==bot && Math.abs(b.progress-bot.progress)<12 && (Math.abs(b.lane-lane)<2.2||b.swap===lane))
        || Math.abs(gap)<9 && Math.abs(lane-this.offset)<2;
      const lead=this.rivals.find(b=>b!==bot&&b.progress>bot.progress&&b.progress-bot.progress<12&&Math.abs(bot.lane-b.lane)<2);
      const behind=gap<0&&gap>-12&&Math.abs(bot.lane-this.offset)<2;
      if(!bot.swap && (lead||behind) && !blocked(-bot.lane))bot.swap=-bot.lane;
      if(bot.swap){
        const next=bot.lane+Math.sign(bot.swap-bot.lane)*Math.min(dt*3.4,Math.abs(bot.swap-bot.lane));
        if(!this.rivals.some(b=>b!==bot&&Math.abs(b.progress-bot.progress)<6&&Math.abs(b.lane-next)<2.12))bot.lane=next;
        if(Math.abs(bot.lane-bot.swap)<.01)bot.swap=0;
      }
      if(lead)target=Math.min(target,lead.speed+Math.max(-3,lead.progress-bot.progress-7));
      if(behind)target=Math.min(target,speed+Math.max(-3,-gap-7));
      bot.braking=bot.speed>target+1;
      bot.speed=Math.max(0,bot.speed+Math.max(-dt*7,Math.min(dt*(1.26+.48*this.stars+.039*bot.id),target-bot.speed)));
      let nextD=bot.progress+bot.speed*dt;
      for(const other of this.rivals){
        if(other===bot||other.progress<=bot.progress||Math.abs(bot.lane-other.lane)>2.1||Number.isFinite(other.finish))continue;
        const cap=other.progress-(other.length+bot.length)/2-.42;
        if(nextD>cap){nextD=Math.max(bot.progress,cap);bot.speed=Math.min(bot.speed,other.speed);bot.braking=true;}
      }
      bot.progress=nextD;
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
  resolveContact(state,car){
    const {route,def}=this.world,axis=trackPose(route,this.along);
    const lane=def.width/4,relative=this.offset-lane;
    const yaw=state.heading-axis.heading;
    const radius=(car.width*Math.abs(Math.cos(yaw))+car.length*Math.abs(Math.sin(yaw)))/2;
    const side=Math.sign(relative);
    const penetration=Math.abs(relative)+radius-2*lane;
    const normalSpeed=Math.abs(state.speed*Math.sin(yaw));
    const reset=(roll=false)=>{
      const back=trackPose(route,this.metres);
      this.penalty+=3;this.recovery=this.elapsed+1.4;
      this.boost=this.draft=0;
      if(roll)this.rollStart=this.time;
      return {...back,speed:0,steer:0,impact:true,barrier:true,force:1,reset:true};
    };
    if(this.offRoad)return reset();
    if(penetration>0){
      if(normalSpeed>25 && state.speed>32)return reset(true);
      const impact=normalSpeed>1 && !(this.nextHit>this.time);
      if(impact){
        this.shake=Math.min(.11,.025+normalSpeed*.005)*side;
        this.nextHit=this.time+.32;
        this.boost=0;
      }
      const push=side*(penetration+.09);
      const direction=Math.cos(yaw)<0?Math.PI:0;
      const rebound=Math.min(.29,.018+normalSpeed*.014);
      return {x:state.x-push*Math.cos(axis.heading),y:state.y-push*Math.sin(axis.heading),
        heading:axis.heading+direction-side*rebound*(direction?-1:1)*state.gear,
        speed:Math.max(0,state.speed-(impact?1.2+normalSpeed*.86:normalSpeed*.35)),steer:0,barrier:true,force:normalSpeed/14,impact};
    }
    const halfLength=(car.length*Math.abs(Math.cos(yaw))+car.width*Math.abs(Math.sin(yaw)))/2;
    const contact=(side,strength)=>{
      const impact=!(this.nextHit>this.time)&&strength>.45;
      if(impact){
        this.shake=side*Math.min(.14,.035+strength*.006);
        this.nextHit=this.time+.36;
        this.boost=this.draft=0;
      }
      return impact;
    };
    if(relative> -1){
      for(const other of opposingTraffic(this.world,this.along,this.time)){
        const dx=state.x-other.x,dy=state.y-other.y;
        if(Math.abs(dx*Math.cos(axis.heading)+dy*Math.sin(axis.heading))>radius+other.width/2 ||
          Math.abs(dx*Math.sin(axis.heading)-dy*Math.cos(axis.heading))>halfLength+other.length/2)continue;
        const escape=other.lane-radius-other.width/2-.25;
        return {...trackPose(route,this.along,escape),speed:state.speed*.21,steer:0,force:1,impact:contact(1,state.speed+other.speed)};
      }
    }
    let d=this.along,x=this.offset,v=state.speed,impact=false,hit=false;
    for(const bot of this.rivals){
      if(Number.isFinite(bot.finish))continue;
      const dx=x-bot.lane,dz=bot.progress-d;
      const width=radius+bot.width/2+.05,length=halfLength+bot.length/2+.18;
      const previousGap=(bot.lastProgress??bot.progress)-this.previousAlong;
      if(Math.abs(dx)>=width||Math.abs(dz)>=length&&previousGap*dz>=0)continue;
      hit=true;
      if(Math.abs(previousGap)<length-.08 && Math.abs(this.previousOffset-bot.lane)>=width-.25){
        const side=Math.sign(this.previousOffset-bot.lane)||1;
        x=bot.lane+side*(width+.05);
        bot.swap=0;
        impact=contact(side,Math.abs(state.speed*Math.sin(yaw))+2)||impact;
        v*=.94;
      }else if(previousGap>=0){
        const closing=Math.max(0,v-bot.speed);
        d=bot.progress-length-.03;
        v=Math.max(0,Math.min(v,bot.speed-closing*.12));
        bot.speed+=closing*.22;
        impact=contact(1,closing)||impact;
      }else{
        const closing=Math.max(0,bot.speed-v);
        bot.progress=d-length-.03;
        bot.speed=Math.max(0,Math.min(bot.speed,v-closing*.15));
        bot.braking=true;
        v=Math.min(44,v+closing*.48);
        impact=contact(-1,closing)||impact;
      }
    }
    if(hit){
      const pose=trackPose(route,d,x);
      this.metres=Math.max(this.previousAlong,Math.min(this.metres,d));
      this.along=d;this.offset=x;
      return {...pose,heading:state.heading,speed:v,steer:state.steer*.7,force:Math.abs(this.shake||0)/.13,impact};
    }
    return state;
  }
  get rank(){
    return 1+this.rivals.filter(b=>Number.isFinite(b.finish)||b.progress>(this.along??this.metres)).length;
  }
  cars(position){
    const {route,def}=this.world;
    const all=[];
    for(const bot of this.rivals){
      if(this.elapsed>=bot.finish)continue;
      const d=bot.progress;
      const lane=bot.lane;
      const pose=trackPose(route,d,lane);
      if(distance(pose,position)<350&&d<def.metres)all.push({...bot,...pose});
    }
    return all.concat(opposingTraffic(this.world,this.along??0,this.time));
  }
}
