import {distance,nearestOnSegment,wrapAngle} from './simulation.mjs';
import {sampleRoute} from './road-markings.mjs';
import {routeProgress} from './map-data.mjs';

// Each run draws a different subset of real, directed road segments.
// The normal traffic solver retains authority over lights, people and collisions.
const minor = new Set(['residential','living_street','unclassified','tertiary']);
const laneWidth=e=>e.width/e.lanes;
const mergeable=e=>e.lanes>=(e.oneway?2:4) && laneWidth(e)>=2.7 &&
  !e.noChange && !e.highway.endsWith('_link');
const straight=(a,b)=>Math.abs(wrapAngle(a.heading-b.heading))<.23;

export function eventSites(sim,route){
  const sites=[];
  let metres=0;
  const junctions=sim.junctions;
  const clear=(p,r)=>!junctions.some(j=>distance(p,j.center)<r+j.radius);
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],len=distance(a,b),base=metres;
    metres+=len;
    if(len<.3)continue;
    const heading=Math.atan2(b.x-a.x,a.y-b.y);
    const edges=sim.graph.edges.filter(e=>Math.abs(wrapAngle(e.heading-heading))<.18 &&
      nearestOnSegment(a,e.from,e.to).distance<.6 && nearestOnSegment(b,e.from,e.to).distance<.6);
    const e=edges[0];if(!e||e.highway==='motorway_link')continue;
    const start=nearestOnSegment(a,e.from,e.to).t*e.length;
    if(start<.5 && !sim.signals.some(s=>distance(s,a)<36) && !e.highway.startsWith('motorway')){
      for(const side of e.from.incoming){
        const turn=wrapAngle(e.heading-side.heading);
        if(!minor.has(side.highway)||side.width>8||side.length<4||Math.abs(turn)<.95||Math.abs(turn)>2.04)continue;
        if(i>1&&Math.abs(wrapAngle(Math.atan2(a.x-route[i-2].x,route[i-2].y-a.y)-side.heading))<.45)continue;
        if(e.length<5)continue;
        // A short map segment can be part of a much longer alley.
        const approach=[side];let available=side.length;
        while(available<27&&approach.length<6){
          const prev=approach[0].from.incoming.find(n=>straight(n,side)&&minor.has(n.highway)&&!approach.includes(n));
          if(!prev)break;
          approach.unshift(prev);available+=prev.length;
        }
        if(available<16)continue;
        const back=Math.min(26,available-1),edge=approach[0],along=available-back;
        const p=sim.lanePosition({id:1},edge,along);
        if(clear(p,2))sites.push({kind:'side',at:base,edge,approach,corner:side,along,exit:e,turn});
      }
    }
    for(let d=0;d<len;d+=10){
      const along=start+d,at=base+d;
      if(at<25||along>e.length-.1)continue;
      const p=sim.lanePosition({id:1},e,along);
      if(!clear(p,4)||e.width<5)continue;
      const before=sampleRoute(route,at-32),after=sampleRoute(route,at+28);
      if(!straight(before,e)||!straight(after,e))continue;
      const line=[e];let reach=e.length-along;
      while(reach<(e.highway==='motorway'?390:90) && line.length<40){
        const next=line.at(-1).to.out.find(n=>straight(n,e)&&!line.includes(n));
        if(!next)break;
        reach+=next.length;line.push(next);
      }
      if(reach<18)continue;
      if(e.highway!=='motorway')sites.push({kind:'brake',at,edge:e,along,line});
      let free=e.length-along;
      for(const n of line.slice(1)){
        if(!mergeable(n)||n.lanes!==e.lanes||Math.abs(n.width-e.width)>.5)break;
        free+=n.length;
      }
      if(mergeable(e)&&free>=42)sites.push({kind:'merge',at,edge:e,along,line});
    }
  }
  return sites.filter(s=>s.at>32&&s.at<metres-65);
}

export class DriveEvents{
  constructor(sim,route,seed=Math.floor(Math.random()*4294967296)){
    this.route=route;
    this.seed=seed;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const sites=eventSites(sim,route).map(s=>({...s,priority:random()})).sort((a,b)=>a.priority-b.priority);
    this.events=[];
    // Prefer the rare manoeuvres before filling gaps with lead-car events.
    for(const kind of ['side','merge','brake','side','merge','brake','brake']){
      const site=sites.find(s=>s.kind===kind&&this.events.every(o=>Math.abs(o.at-s.at)>145));
      if(site)this.events.push({...site,trigger:21+random()*9,hold:1.1+random()*1.2,release:48+random()*15,model:random()<.5?'sedan':'suv'});
    }
    this.events.sort((a,b)=>a.at-b.at);
    this.nextCheck=0;
  }
  stage(sim,player,time){
    if(time<this.nextCheck)return;
    this.nextCheck=time+.25;
    const progress=routeProgress(this.route,player).travelled;
    for(const s of this.events){
      const ahead=s.at-progress;
      if(s.car||ahead<12)continue;
      const highway=s.edge.highway==='motorway';
      const aroundBend=Math.abs(wrapAngle(player.heading-s.edge.heading))>.7;
      if(ahead>(highway?150:s.kind==='side'?92:time<.5?135:aroundBend?110:120))continue;
      const edge=s.edge,plan=new Map();
      if(s.exit){
        const path=[...(s.approach||[edge]),s.exit];
        for(let i=1;i<path.length;i++)plan.set(path[i-1].id,path[i]);
      }
      else for(let i=1;i<s.line.length;i++)plan.set(s.line[i-1].id,s.line[i]);
      const car={id:'event-'+sim.serial++,edge,along:s.along,next:plan.get(edge.id),plan,
        length:4.6,width:1.83,desired:edge.highway==='motorway'?21:8,speed:0,kind:'sedan',model:s.model,
        color:s.kind==='side'?'#a43c33':'#99b4cc',braking:true,event:s};
      car.speed=highway?13:s.kind==='side'?1.6:2.4;
      car.braking=false;
      if(s.kind==='brake'&&edge.oneway&&edge.lanes>1){
        car.laneCount=edge.lanes;car.divided=true;
        car.lane=edge.lanes%2?0:-laneWidth(edge)/2;
      }
      if(s.kind==='merge'){
        car.laneCount=edge.lanes;car.divided=edge.oneway;
        const width=laneWidth(edge);
        car.lane=edge.oneway?(edge.lanes%2?width:width*.5):-1.5*width;
        car.destinationLane=car.lane+(edge.oneway?-width:width);
      }
      sim.place(car);
      const gap=distance(car,player);
      const inView=(car.x-player.x)*Math.sin(player.heading)-(car.y-player.y)*Math.cos(player.heading)>gap*.68;
      if(gap<(time<.5?18:inView?(s.kind==='side'?48:85):37))continue;
      if(!highway&&time>=.5&&s.kind!=='side'&&ahead>(inView?98:76))continue;
      if(sim.cars.some(o=>distance(o,car)<7&&Math.abs((o.x-car.x)*Math.cos(edge.heading)+(o.y-car.y)*Math.sin(edge.heading))<2.3))continue;
      if(sim.cars.length>=sim.targetCount){
        const far=sim.cars.filter(o=>!o.event&&distance(o,player)>(time<.5?0:105))
          .sort((a,b)=>distance(b,player)-distance(a,player))[0];
        // A small traffic preset may have no distant car to recycle.
        // Allow one temporary encounter car until the next district refresh.
        if(far)sim.cars.splice(sim.cars.indexOf(far),1);
        else if(sim.cars.length>sim.targetCount)continue;
      }
      s.car=car.id;s.state='ready';sim.cars.push(car);
    }
  }
}

function laneClear(car,bodies){
  const f=Math.sin(car.edge.heading),g=-Math.cos(car.edge.heading);
  const lateral=car.destinationLane-car.lane;
  return !bodies.some(o=>{
    if(o===car||!o.length)return false;
    const dx=o.x-car.x,dy=o.y-car.y,along=dx*f+dy*g;
    if(Math.abs(-dx*g+dy*f-lateral)>(car.width+o.width)/2+.4)return false;
    const closing=along<0?o.speed-car.speed:car.speed-o.speed;
    return Math.abs(along)<(car.length+o.length)/2+4+Math.max(0,closing)*1.4;
  });
}

// Only lower the target speed. The signal/obstacle solver may always stop us.
export function eventTarget(car,player,bodies,time,target,junctions){
  const s=car.event;
  if(!s)return target;
  const dx=car.x-player.x,dy=car.y-player.y;
  const ahead=dx*Math.sin(player.heading)-dy*Math.cos(player.heading);
  const side=Math.abs(dx*Math.cos(player.heading)+dy*Math.sin(player.heading));
  const motorway=car.edge.highway==='motorway';
  const finish=()=>{s.state='done';car.indicator=0;delete car.event;return target};
  if(s.state==='ready'){
    if(!motorway&&distance(car,player)>(s.kind==='side'?(s.release??58):45)){
      // Keep rolling with the traffic instead of stopping to await a trigger.
      if(s.kind==='side'&&distance(car,s.exit.from)<13){s.state='approach';}
      else if(s.line&&!s.line.includes(car.edge))return finish();
      else return Math.min(target,s.kind==='side'?1.6:2.4);
    }
    s.state='approach';s.start=time;
    if(s.kind==='side')car.indicator=Math.sign(s.turn);
  }
  if(s.kind==='side'){
    if(car.edge===s.exit)return car.along<4?Math.min(target,3):finish();
    if(car.edge!==(s.corner||s.edge))return s.approach?.includes(car.edge)?Math.min(target,4):finish();
    const remaining=car.edge.length-car.along;
    const toCorner=distance(player,car.edge.to);
    if(remaining<9){
      s.wait??=time;
      if(time-s.wait<1.15||toCorner<Math.max(9,player.speed*2.2)&&ahead>0)return 0;
    }
    return Math.min(target,remaining>10?4.5:3);
  }
  if(s.state==='braking'){
    if(car.speed<.15)s.stopped??=time;
    if(time-s.stopped>=s.hold)return finish();
    return 0;
  }
  if(s.state==='merging')return target;
  if(ahead<0||time-s.start>(motorway?32:19)||(!motorway&&!s.line.includes(car.edge)))return finish();
  const near=ahead<s.trigger+(motorway?19:s.kind==='merge'?14:0)&&ahead>Math.max(12,player.speed*1.35)
    &&Math.abs(wrapAngle(player.heading-car.heading))<.34&&player.speed>2;
  if(s.kind==='brake'){
    if(near&&side<1.86&&car.speed>=3.1&&!junctions.some(j=>distance(car,j.center)<j.radius+9)){
      s.state='braking';s.brakeTime=time;return 0;
    }
    return Math.min(target,Math.max(3.5,Math.min(5.5,player.speed*.56)));
  }
  if(!mergeable(car.edge)||car.edge.width!==s.edge.width||car.edge.lanes!==car.laneCount)return finish();
  let free=car.edge.length-car.along;
  for(const n of s.line.slice(s.line.indexOf(car.edge)+1)){
    if(!mergeable(n)||n.lanes!==car.laneCount||n.oneway!==car.divided||n.width!==s.edge.width)break;
    free+=n.length;
  }
  const laneGap=car.destinationLane-car.lane;
  const aligned=Math.abs(dx*Math.cos(car.heading)+dy*Math.sin(car.heading)+laneGap)<1.8;
  if(motorway&&!s.line.includes(car.edge))free=car.edge.length-car.along;
  const forwardClear=!junctions.some(j=>{
    const dx=j.center.x-car.x,dy=j.center.y-car.y;
    const ahead=dx*Math.sin(car.heading)-dy*Math.cos(car.heading);
    return ahead> -j.radius-2&&ahead<j.radius+(motorway?40:20)&&
      Math.abs(dx*Math.cos(car.heading)+dy*Math.sin(car.heading))<j.radius+2;
  });
  if(near&&free>=(motorway?34:15)&&aligned&&laneClear(car,bodies)&&forwardClear){
    car.indicator=Math.sign(laneGap);
    s.signalAt??=time;
    if(time-s.signalAt>.75){
      s.state='merging';s.from=car.lane;s.travel=0;s.length=motorway?34:15;
    }
  }else{car.indicator=0;delete s.signalAt}
  return Math.min(target,motorway?13:Math.max(3.2,Math.min(4.6,player.speed*.56)));
}

// Lane change follows distance, not elapsed time. Stopped vehicles never slide.
export function advanceMerge(car,travel){
  const s=car.event;
  if(s?.state!=='merging')return;
  s.travel+=travel;
  const t=Math.min(1,s.travel/s.length);
  car.lane=s.from+(car.destinationLane-s.from)*t*t*(3-2*t);
  car.yaw=Math.atan((car.destinationLane-s.from)*6*t*(1-t)/s.length);
  if(t===1){s.state='done';car.indicator=0;delete car.event;}
}

// Blend the two lane centres through the last and first four metres of a
// corner. The simulation collision check runs on this pose, including yaw.
export function cornerPose(sim,car,edge,along){
  const s=car.event;
  const corner=s.corner||s.edge;
  const d=edge===corner?along-edge.length:edge===s.exit?along:Infinity;
  if(Math.abs(d)>=4)return null;
  const a=sim.straightPose(car,corner,corner.length-4);
  const b=sim.straightPose(car,s.exit,4);
  const t=(d+4)/8,u=1-t;
  const axis=(k,va,vb)=>u*u*u*a[k]+3*u*u*t*(a[k]+va*2.4)+3*u*t*t*(b[k]-vb*2.4)+t*t*t*b[k];
  return {x:axis('x',Math.sin(a.heading),Math.sin(b.heading)),
    y:axis('y',-Math.cos(a.heading),-Math.cos(b.heading)),heading:a.heading+s.turn*t*t*(3-2*t)};
}
