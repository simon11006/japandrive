import {FootSpace,sidewalkDetours} from "./pedestrian-space.mjs";
import {distance,forward,headingBetween,nearestOnSegment,roadWidth,signalPhase,insidePolygon} from './simulation.mjs';
import {roadsideSpace,roadJunctions} from './junctions.mjs';
import {sampleRoute} from './road-markings.mjs';

const pointAt=(c,side)=>({x:c.x+Math.cos(c.heading)*side,y:c.y+Math.sin(c.heading)*side});
const wardrobe=['#cd643e','#41758e','#d5a653','#668976','#984c65','#393e53','#dcd2bd','#68759c','#383e42','#8e624a'];
function look(seed){
  return {color:wardrobe[seed%wardrobe.length],outfit:seed,scale:.91+(seed%11)*.015};
}
function crossingPoint(p,progress=p.progress){
  const c=p.crossing,f=forward(c.heading),offset=p.offset||0;
  const q=pointAt(c,p.side*(c.width/2+.8)*(1-progress*2));
  return {x:q.x+f.x*offset,y:q.y+f.y*offset};
}
function pavement(points){
  let length=0;
  const segments=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=distance(a,b);
    if(len<.01)continue;
    segments.push({a,b,len,start:length,heading:headingBetween(a,b)});
    length+=len;
  }
  return {segments,length};
}
function locate(p){
  const {segments}=p.path;
  const s=segments.find(s=>s.start+s.len>=p.along)||segments.at(-1);
  const t=Math.min(1,Math.max(0,(p.along-s.start)/s.len));
  const lateral=(p.lane||0)*Math.min(1,p.along,p.path.length-p.along);
  p.x=s.a.x+(s.b.x-s.a.x)*t+Math.cos(s.heading)*lateral;
  p.y=s.a.y+(s.b.y-s.a.y)*t+Math.sin(s.heading)*lateral;
  p.heading=s.heading+(p.direction<0?Math.PI:0);
}
// Join a zebra crossing to the longer accessible branch of a nearby sidewalk.
// Reject shortcuts diagonally across the street or through a building.
function branch(origin,paths,clear){
  let best=null,score=-Infinity;
  for(const path of paths)for(const s of path.segments){
    if(Math.abs(s.a.x-origin.x)>7||Math.abs(s.a.y-origin.y)>7)continue;
    const hit=nearestOnSegment(origin,s.a,s.b);
    if(hit.distance>4.6)continue;
    const along=s.start+hit.t*s.len,reverse=along>path.length/2;
    const length=reverse?along:path.length-along;
    const value=Math.min(22,length)-hit.distance*5;
    if(length<4||value<=score)continue;
    const points=[origin,hit.point];
    if(reverse){
      for(let i=path.segments.indexOf(s);i>=0;i--)points.push(path.segments[i].a);
    }else for(let i=path.segments.indexOf(s);i<path.segments.length;i++)points.push(path.segments[i].b);
    if(![0,.25,.5,.75,1].every(t=>clear({x:origin.x+(hit.point.x-origin.x)*t,y:origin.y+(hit.point.y-origin.y)*t})))continue;
    best=pavement(points);score=value;
  }
  return best;
}
const nearest=(p,roads)=>{
  let best={distance:Infinity};
  for(const road of roads)for(let i=1;i<road.points.length;i++){
    const hit=nearestOnSegment(p,road.points[i-1],road.points[i]);
    if(hit.distance<best.distance)best={...hit,road,heading:headingBetween(road.points[i-1],road.points[i])};
  }
  return best;
};
export function pedestrianGreen(c,time) {
  return !c.signal||signalPhase(c.signal,c.heading+Math.PI/2,time)==='green';
}
export function canStartCrossing(c,time,speed=1.35) {
  if(!c.signal)return true;
  // Only start with enough green time to reach the opposite pavement.
  const duration=(c.width+1.6)/speed+.5;
  for(let t=0;t<=duration+.5;t+=.5)if(!pedestrianGreen(c,time+t))return false;
  return true;
}
export function encounterCrossings({roads,signals=[],nodes=[],route=[],features=[],theme}) {
  if(route.length<2||theme==='expressway')return [];
  const clear=roadsideSpace(roads),buildings=features.filter(f=>f.tags?.building);
  const near=p=>Math.min(...route.slice(1).map((b,i)=>nearestOnSegment(p,route[i],b).distance));
  const usable=c=>c.width>=4&&c.width<=16&&near(c)<(c.signal?24:10)&&[-1,1].every(side=>{
    const p=pointAt(c,side*(c.width/2+.8));
    return clear(p,.25)&&!buildings.some(b=>insidePolygon(p,b.points));
  });
  const result=[];
  const add=c=>{if(usable(c)&&!result.some(o=>distance(c,o)<9))result.push(c);};
  for(const s of signals)for(const [i,a]of (s.approaches||[]).entries()){
    const f=forward(a.heading);
    add({id:`walk-${s.id}-${i}`,x:a.stop.x+f.x*3.05,y:a.stop.y+f.y*3.05,heading:a.heading,width:a.width,signal:s.profile==='flash'?null:s,practice:!!s.practice});
  }
  const junctions=roadJunctions(roads);
  for(const n of nodes.filter(n=>n.tags?.highway==='crossing')){
    const hit=nearest(n,roads);if(hit.distance>4||!hit.road||/motorway|trunk|service/.test(hit.road.tags.highway||''))continue;
    if(signals.some(s=>distance(s,hit.point)<28))continue;
    add({id:'walk-'+n.id,...hit.point,heading:hit.heading,width:roadWidth(hit.road.tags),practice:false});
  }
  // A labelled practice crosswalk on a suitable mapped street guarantees a
  // yielding decision even when OSM has no nearby pedestrian crossing node.
  if(!result.some(c=>!c.signal)&&['city','urban','village'].includes(theme)){
    const total=route.slice(1).reduce((n,p,i)=>n+distance(route[i],p),0);
    for(let d=75;d<total-50;d+=12){
      const hit=nearest(sampleRoute(route,d),roads);if(!hit.road||/motorway|trunk|service/.test(hit.road.tags.highway||''))continue;
      const c={id:'practice-walk',...hit.point,heading:hit.heading,width:roadWidth(hit.road.tags),practice:true};
      if(junctions.some(j=>distance(j,c)<22)||signals.some(s=>distance(s,c)<35))continue;
      add(c);if(result.some(c=>!c.signal))break;
    }
  }
  return [...result.filter(c=>!c.signal).slice(0,2),...result.filter(c=>c.signal)];
}
export class StreetEncounters {
  constructor(options){
    this.theme=options.theme;
    this.strollers=[];
    this.crossings=encounterCrossings(options);
    this.people=this.crossings.flatMap((crossing,i)=>[0,1].map(n=>({id:`${crossing.id}-${n}`,crossing,side:n?1:-1,progress:0,walked:0,state:'waiting',active:false,delay:n?1.1:0,speed:1.35+n*.15,heading:crossing.heading+(n?-1:1)*Math.PI/2,kind:'pedestrian',...look(i*2+n)})));
    // An observer on the pavement, not a traffic controller giving a second
    // set of commands that could contradict the traffic lights.
    this.officers=[];
    const clear=roadsideSpace(options.roads),buildings=(options.features||[]).filter(f=>f.tags?.building);
    this.free=p=>clear(p,.35)&&!buildings.some(b=>insidePolygon(p,b.points));
    for(const c of this.crossings){
      const f=forward(c.heading);
      const p=pointAt(c,-(c.width/2+1));p.x-=f.x*4;p.y-=f.y*4;
      if(clear(p,.5)&&!buildings.some(b=>insidePolygon(p,b.points))){this.officers.push({id:'officer',...p,heading:c.heading+Math.PI/2,state:'standing',kind:'police'});break;}
    }
    this.place();
  }
  connectSidewalks(lines,obstacles=[]){
    if(this.theme==='expressway')return;
    const city=this.theme==='city',urban=city||this.theme==='urban';
    this.objects=new FootSpace();
    for(const o of obstacles)this.objects.insert(o,o.radius);
    const clear=this.free;
    this.free=p=>this.objects.clear(p)&&clear(p);
    const paths=(obstacles.length?sidewalkDetours(lines,this.objects,clear):lines)
      .map(pavement).filter(p=>p.length>=4);
    const landing=new FootSpace();
    this.landing=landing;
    const stripe=p=>{
      const a=crossingPoint(p,0),b=crossingPoint(p,1);
      return this.free(a)&&this.free(b)&&this.objects.clear(a,b)&&landing.clear(a)&&landing.clear(b);
    };
    const reserve=p=>{
      landing.insert(crossingPoint(p,0),.31);
      landing.insert(crossingPoint(p,1),.31);
    };
    const extras=[];
    for(const [i,p] of this.people.entries()){
      const c=p.crossing;
      for(let j=0;j<(city&&c.signal?2:1);j++){
        const person={...p,...look(i*3+2+j)};
        const offsets=j?[1.02,1.15]:[.34,.5,.68,.86,1.05];
        if(!offsets.some(d=>{person.offset=p.side*d;return stripe(person);}))continue;
        const entry=branch(crossingPoint(person,0),paths,this.free);
        const exit=branch(crossingPoint(person,1),paths,this.free);
        if(!entry||!exit)continue;
        const speed=Math.max(1.18+(i*7+j*3)%9*.065,(c.width+1.6)/10.5);
        const along=Math.min(entry.length-.25,2+(i*11)%7+j*8);
        if(j&&(!p.entry||along<p.along+3))continue;
        Object.assign(person,{state:'approach',speed,entry,exit,path:entry,direction:-1,along,
          delay:.15+(i%4)*.14+j*.42,active:!!c.signal});
        locate(person);
        reserve(person);
        if(j)extras.push({...person,id:p.id+'-second'});
        else Object.assign(p,person);
      }
    }
    this.people.push(...extras);
    // Each stream uses a distinct stripe, even when the two directions meet.
    this.people=this.people.filter(p=>{
      if(p.entry)return true;
      for(const d of [.36,.54,.72,.93,1.1,0]){
        p.offset=d*p.side;
        if(stripe(p)){reserve(p);return true;}
      }
      return false;
    });
    this.place();
    const occupied=new FootSpace();
    const spawn=p=>{
      if(!this.objects.clear(p)||!occupied.clear(p))return false;
      occupied.insert(p,.31);
      return true;
    };
    this.people=this.people.filter(spawn);
    this.officers=this.officers.filter(spawn);
    // Fill longer blocks independently of the signal cycle. A walker turns
    // around at a break in the pavement instead of entering a traffic lane.
    const spacing=city?9:this.theme==='urban'?14:this.theme==='village'?26:36;
    for(const path of paths){
      if(path.length<(urban?7:14))continue;
      const count=Math.max(1,Math.round(path.length/spacing));
      for(let n=0;n<count;n++){
        const seed=this.strollers.length*37+11;
        const direction=seed%2?1:-1;
        const p={...look(seed),kind:'pedestrian',state:'strolling',walked:0,
          path,direction,along:path.length*(n+.25+seed%6*.08)/count,
          lane:direction*.33,speed:1.02+(seed%13)*.045};
        locate(p);
        if(landing.clear(p,p,1.65)&&this.free(p)&&spawn(p))this.strollers.push(p);
      }
    }
  }
  place(){
    for(const p of this.people)if(p.state!=='approach'&&p.state!=='leaving'&&p.state!=='strolling')
      Object.assign(p,crossingPoint(p));
  }
  walkSide(p,dt){
    const step=dt*p.speed;
    const last=p.along;
    p.along=Math.max(0,Math.min(p.path.length,p.along+p.direction*step));
    p.walked+=Math.abs(p.along-last);
    locate(p);
    if(p.state==='approach'&&p.along===0){
      p.state='waiting';
      p.heading=p.crossing.heading-p.side*Math.PI/2;
    }else if(p.state==='leaving'&&p.along>=p.limit){
      if(!p.crossing.signal){
        p.state='strolling';
        p.lane=0;
        p.direction=-1;
        return;
      }
      p.side*=-1;
      p.progress=0;
      p.state='approach';
      p.direction=-1;
      p.delay=.35;
      [p.entry,p.exit]=[p.exit,p.entry];
    }else if(p.state==='strolling'&&(p.along===0||p.along===p.path.length)){
      p.direction*=-1;
      p.lane*=-1;
    }
  }
  tick(dt,time,player,traffic=[]){
    this.time=time;
    const occupied=new FootSpace();
    const walkers=this.strollers.filter(p=>distance(p,player)<138);
    for(const p of [...walkers,...this.officers,...this.people])occupied.insert(p,.31);
    const advance=p=>{
      const next={...p};
      this.walkSide(next,dt);
      const step=dt*p.speed;
      const target=next.state==='waiting'?crossingPoint(next,0):next;
      const gap=distance(p,target);
      const dir=headingBetween(p,target);
      const usable=q=>this.objects.clear(p,q,.31)&&occupied.clear(p,q,.31,p)&&
        (p.state!=='strolling'||this.landing.clear(p,q,1.35));
      if(p.state==='strolling'&&!this.landing.clear(target,target,1.35)){
        p.direction*=-1;
        p.lane*=-1;
        return;
      }
      const shifted=gap>step*1.15;
      if(!shifted&&usable(target)){
        Object.assign(p,next);
        return;
      }
      // Move along an open tangent, with a consistent passing side. Progress
      // on the underlying path freezes when the body gets too far from it.
      for(const angle of [0,.55,-.55,1.12,-1.12,1.60,-1.60,2.1,-2.1]){
        const q={x:p.x+step*Math.sin(dir+angle),y:p.y-step*Math.cos(dir+angle)};
        if(distance(q,target)>.96||!usable(q)||!this.free(q))continue;
        if(p.state!=='strolling'&&p.along<2){
          const f=forward(p.crossing.heading),side=(q.x-p.crossing.x)*f.y-(q.y-p.crossing.y)*f.x;
          if(Math.abs(side)<p.crossing.width/2+.73)continue;
        }
        if(next.state===p.state&&gap<.72)p.along=next.along;
        p.walked+=step;
        p.heading=dir+angle;
        Object.assign(p,q);
        return;
      }
      if(p.state==='strolling'){
        p.direction*=-1;
        p.lane*=-1;
      }
    };
    const vehicles=[player,...traffic];
    for(const p of this.people){
      if(p.state==='done')continue;
      const c=p.crossing;
      const range=distance(c,player);
      if(range>140&&p.state!=='walking')continue;
      if(p.state==='approach'||p.state==='leaving'||p.state==='strolling'){
        advance(p);
        continue;
      }
      if(range<65)p.active=true;
      if(p.state==='waiting'&&p.active&&canStartCrossing(c,time,p.speed)){
        const danger=vehicles.some(v=>{
          if(!Number.isFinite(v.heading))return false;
          const f=forward(v.heading),ahead=(c.x-v.x)*f.x+(c.y-v.y)*f.y;
          const lateral=Math.abs((c.x-v.x)*f.y-(c.y-v.y)*f.x);
          return lateral<c.width/2+1&&(Math.abs(ahead)<(v.length||4.6)/2+2||ahead>0&&ahead<Math.max(5,Math.abs(v.speed||0)*2.3)&&Math.abs(v.speed||0)>.4);
        });
        const first=crossingPoint(p,Math.min(1,dt*p.speed/(c.width+1.6)));
        if(!danger&&(!this.objects||occupied.clear(p,first,.31,p))){
          p.delay-=dt;if(p.delay<=0)p.state='walking';
        }
      }
      if(p.state==='walking'){
        const progress=Math.min(1,p.progress+dt*p.speed/(c.width+1.6));
        const next=crossingPoint(p,progress);
        const blocked=vehicles.some(v=>{
          const f=forward(v.heading);
          return Math.abs((next.x-v.x)*f.x+(next.y-v.y)*f.y)<(v.length||4.6)/2+.4&&Math.abs((next.x-v.x)*f.y-(next.y-v.y)*f.x)<(v.width||1.8)/2+.4;
        });
        if(!blocked&&(!this.objects||occupied.clear(p,next,.31,p))){
          p.progress=progress;p.walked+=dt*p.speed;
          Object.assign(p,next);
        }
        if(p.progress===1){
          if(p.exit){
            p.state='leaving';p.path=p.exit;p.along=0;p.direction=1;
            p.limit=Math.min(p.path.length,18+p.outfit%14);
            locate(p);
          }else p.state='done';
        }
      }
    }
    for(const p of walkers)if(distance(p,player)<135)advance(p);
    this.place();
    this.prioritySet=new Set(this.people.filter(p=>p.state==='walking'||
      (p.active&&p.state==='waiting'&&distance(player,p.crossing)<140&&canStartCrossing(p.crossing,time,p.speed))).map(p=>p.crossing));
  }
  priority(c){
    if(this.prioritySet)return this.prioritySet.has(c);
    return this.people.some(p=>p.crossing===c&&(p.state==='walking'||
    (p.active&&p.state==='waiting'&&canStartCrossing(c,this.time??0,p.speed))));}
  approaching(vehicle,max=45){
    const f=forward(vehicle.heading);
    return this.crossings.map(c=>({crossing:c,ahead:(c.x-vehicle.x)*f.x+(c.y-vehicle.y)*f.y,lateral:Math.abs((c.x-vehicle.x)*f.y-(c.y-vehicle.y)*f.x)}))
      .filter(x=>this.priority(x.crossing)&&Math.abs(Math.cos(vehicle.heading-x.crossing.heading))>.6&&x.ahead>-(vehicle.length||4.6)/2&&x.ahead<max&&x.lateral<x.crossing.width/2+.5).sort((a,b)=>a.ahead-b.ahead)[0];
  }
  stopDistance(vehicle,path){
    if(!path){const f=forward(vehicle.heading);path=[vehicle,{x:vehicle.x+f.x*45,y:vehicle.y+f.y*45}];}
    let best=Infinity,travelled=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=distance(a,b);if(length<.001)continue;
      for(const c of this.crossings){
        if(Math.abs(a.x-c.x)>length+c.width||Math.abs(a.y-c.y)>length+c.width||!this.priority(c))continue;
        const f=forward(c.heading),r={x:Math.cos(c.heading),y:Math.sin(c.heading)},
          from=(a.x-c.x)*f.x+(a.y-c.y)*f.y,to=(b.x-c.x)*f.x+(b.y-c.y)*f.y;
        if(Math.abs(to-from)<length*.55)continue;
        const t=from/(from-to);if(t<0||t>1)continue;
        const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
        if(Math.abs((x-c.x)*r.x+(y-c.y)*r.y)>c.width/2+.4)continue;
        // On the exit arc, reserve clearance perpendicular to the crossing as well.
        const normalGap=Math.abs((path[0].x-c.x)*f.x+(path[0].y-c.y)*f.y);
        const ahead=travelled+length*t;
        const sideGap=Math.abs((path[0].x-c.x)*r.x+(path[0].y-c.y)*r.y)-c.width/2;
        const gap=Math.hypot(normalGap,Math.max(0,sideGap));
        const front=Math.min(ahead,gap)-(vehicle.length||4.6)/2;
        // A vehicle already occupying the crossing must be allowed to clear;
        // waiting people will not step into it. New approaches stop upstream.
        if(front<1.45&&!this.people.some(p=>p.crossing===c&&p.state==='walking'))continue;
        best=Math.min(best,Math.max(0,front-2.7));
      }
      travelled+=length;
    }
    return best;
  }
  blocksMovement(before,after){
    if(this.blocks(after)&&!this.blocks({...after,...before}))return true;
    const move=distance(before,after);if(move<.001)return false;
    const f=forward(after.heading),extent=after.length/2+3;
    const path=[before,after,{x:after.x+f.x*extent,y:after.y+f.y*extent}];
    const available=this.stopDistance({...after,...before},path);
    return Number.isFinite(available)&&move>available+.02;
  }
  blocks(vehicle){
    const f=forward(vehicle.heading);
    return this.people.find(p=>p.state==='walking'&&Math.abs((p.x-vehicle.x)*f.x+(p.y-vehicle.y)*f.y)<vehicle.length/2+.35&&Math.abs((p.x-vehicle.x)*f.y-(p.y-vehicle.y)*f.x)<vehicle.width/2+.35);
  }
}
