import {tuning,gridPaint,sprintBoost} from './vehicles.mjs';
import {trafficBody} from './traffic-fleet.mjs';
import {distance,headingBetween,rectanglesOverlap} from './simulation.mjs';
import {routeProgress} from './map-data.mjs';

// Each profile changes when to attack as well as how to take bends.
const styles=[
 {name:'attack',gap:-1.2,trigger:-1,pace:1,corner:1,swap:1.12},
 {name:'power',gap:0,trigger:.35,pace:1.09,corner:.92,swap:1.4},
 {name:'apex',gap:0,trigger:0,pace:.97,corner:1.10,swap:1.23},
 {name:'guard',gap:1,trigger:.7,pace:1,corner:1,swap:1.47},
 {name:'hunter',gap:-.5,trigger:.5,pace:1,corner:1,swap:1.26}
];
export const finishes={
  prius:[gridPaint.prius,['ION BLUE','#416aff'],['RUBY','#d72a4b'],['GLACIER','#d5faff']],
  alphard:[gridPaint.alphard,['PEARL','#fff6db'],['FOREST','#148069'],['ONYX','#34343d']],
  i30:[gridPaint.i30,['CHERRY','#e72442'],['PLASMA','#ce32ab'],['CITRUS','#ccff34']],
  trail:[gridPaint.trail,['MOSS','#71934b'],['COPPER','#cc6327'],['GOLD','#ffce47']]
};
const legendCaps=[154,160,166,168,170];
export const legendSpeed=(stars,model='wagon')=>legendCaps[stars-1]-(model==='van'?3:0);
// Lateral grip and susceptibility to impacts, in the same range as player tuning.
const chassis={
 coupe:[1.09,1.12],hatch:[1.065,1.24],sedan:[1.025,1.08],wagon:[1,1],
 suv:[.97,.9],kei:[.96,1.24],van:[.945,.83],pickup:[.935,.75],truck:[.89,.65]
};
const lossAt=(vehicle,time)=>vehicle.hitUntil>time?vehicle.hitLoss*(vehicle.hitUntil-time)/1.4:0;
function damageEngine(vehicle,time,strength,factor){
  vehicle.hitLoss=Math.max(lossAt(vehicle,time),Math.min(.5,strength*.024)*factor);
  vehicle.hitUntil=time+1.4;
}
export function rewards(points,race){
  const earned=40+Math.max(0,21-race.rank)*3+Math.min(40,race.passes*2)+(race.impacts?0:30);
  const total=points+earned;
  return {earned,total,tier:total>=360?3:total>=180?2:1};
}
// Positive opens a shorter inside line, negative narrows the shoulder.
export function shoulder(world,s){
  const {fork,pinch}=world;
  if(world.def?.lap)s%=world.def.lap;
  if(s>fork.start&&s<fork.end)return 7*Math.sin(Math.PI*(s-fork.start)/(fork.end-fork.start))**2;
  if(Math.abs(s-pinch)<60)return -.94*Math.cos(Math.PI*(s-pinch)/120)**2;
  return 0;
}
const stages=[
 {id:'neon',name:['네온 시티','Neon City'],label:['네온 터널 · 더블 시케인','Light tunnel · Double chicane'],accent:'#c1a7ff',metres:3200,line:[[0,0],[120,0],[260,46],[340,46],[540,-43],[650,-43],[790,0],[1020,0],[1120,-35],[1300,40],[1470,-28],[1550,0],[1770,0],[1890,47],[2000,47],[2230,-55],[2460,20],[2650,20],[2790,-40],[2950,0],[3200,0]],width:17.6},
 {id:'blue',name:['블루 코스트','Blue Coast'],label:['해상 교량 · 연속 S자','Sea bridge · Sweeping bends'],accent:'#4de3fa',metres:3100,line:[[0,0],[100,0],[280,-52],[350,-52],[630,58],[910,-45],[1080,0],[1410,0],[1570,55],[1630,55],[1890,-58],[1950,-58],[2200,48],[2320,48],[2580,-49],[2730,-49],[2900,0],[3100,0]],width:17.6},
 {id:'pine',name:['파인 리지','Pine Ridge'],label:['산악 능선 · 연속 급커브','Ridge climb · Switchbacks'],accent:'#d5fc77',metres:2700,line:[[0,0],[90,0],[230,58],[470,-62],[510,-62],[760,65],[940,-25],[1020,-25],[1190,58],[1390,-50],[1450,-50],[1680,63],[1710,63],[1960,-64],[2000,-64],[2240,59],[2420,-33],[2540,0],[2700,0]],width:17.6}
];
// Headings in degrees at measured distances from the end of the opening sector.
// Leave acceleration zones between technical bends, especially on the ridge.
const extensions={
  neon:[[160,48],[280,48],[500,-52],[700,30],[840,0],[1100,0]],
  blue:[[200,-55],[350,-55],[640,55],[840,-16],[990,0],[1300,0]],
  pine:[[160,61],[390,-60],[490,-60],[710,52],[890,-25],[990,0],[1210,0],[1390,-57],[1620,58],[1790,0],[1900,0]]
};
export const tracks=stages.map(stage=>{
  const middle=extensions[stage.id].map(([s,h])=>[stage.metres+s,h]);
  const metres=middle.at(-1)[0]+stage.metres;
  const second=stage.line.slice(0,-1).reverse().map(([s,h])=>[metres-s,-h]);
  // A tighter series of switchbacks on the return leg.
  const k=second.findIndex((p,i)=>i>0&&p[1]*second[i-1][1]<0&&p[0]-second[i-1][0]>=190);
  if(k>0&&stage.id!=='pine')for(const p of [second[k-1],second[k]])p[1]=Math.sign(p[1])*78;
  return {...stage,split:metres/2,metres,seconds:210,line:[...stage.line,...middle,...second]};
});
// Opposite halves have equal lengths and opposite tangents, closing the lap exactly.
const arc=[[0,0],[160,0],[440,86],[640,86],[850,23],[1020,94],[1330,94],[1600,180],[1800,180]];
tracks.push({id:'sky',name:['스카이 루프','Sky Loop'],label:['구름 위 점프 · 2바퀴','Sky jumps · 2 laps'],
  accent:'#ff98cb',metres:7200,seconds:210,split:3600,lap:3600,width:17.6,lanes:[-2.2,2.2,6.6,11],
  line:[[0,0],...[0,1,2,3].flatMap(i=>arc.slice(1).map(([s,h])=>[1800*i+s,h+180*i]))]});

function projectLoop(route,p,near){
  let best=Infinity,travelled=0;
  const k=Math.floor(near/10);
  for(let i=Math.max(0,k-6);i<Math.min(route.length-1,k+7);i++){
    const a=route[i],b=route[i+1],x=b.x-a.x,y=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/100));
    const dist=(p.x-a.x-t*x)**2+(p.y-a.y-t*y)**2;
    if(dist<best){best=dist;travelled=(i+t)*10}
  }
  // Refine against the continuous centreline rather than snapping the
  // projection to successive 10 m chords when crossing a bend off-centre.
  for(let k=0;k<3;k++){
    const q=trackPose(route,travelled);
    const delta=(p.x-q.x)*Math.sin(q.heading)-(p.y-q.y)*Math.cos(q.heading);
    if(Math.abs(delta)<1e-6)break;
    travelled=Math.min((route.length-1)*10,Math.max(0,travelled+delta));
  }
  return travelled;
}

function skyWorld(def,route,bends,trafficSeed){
  const repeat=list=>[...list,...list.map(s=>s+def.lap)];
  const jumps=repeat([530,1780,2960]);
  const pads=repeat([75,735,1110,1700,2210,2875,3400]).map((s,i)=>({s,lane:def.lanes[[1,3,0,2,3,1,0][i%7]]}));
  function height(s){
    const d=(s%def.lap+def.lap)%def.lap;
    const base=6*Math.sin(d*Math.PI/450)+3*Math.sin(d*Math.PI/200);
    for(let i=0;i<3;i++){
      const x=d-jumps[i],h=i===2?10:6;
      if(x>=-80&&x<0)return base+h*((x+80)/80)**2;
      if(x>=0&&x<80)return base+h*Math.cos(x*Math.PI/160)**2;
    }
    return base;
  }
  // Vehicle progress is already known. Compute the local slope in the
  // steering direction once instead of searching the loop for every wheel.
  function deckPose(s,lane,heading){
    const q=trackPose(route,s),angle=heading-q.heading;
    const a=trackPose(route,s-1,lane),b=trackPose(route,s+1,lane);
    const grade=(height(s+1)-height(s-1))/Math.max(.5,Math.hypot(b.x-a.x,b.y-a.y));
    return {height:height(s),pitch:Math.atan(grade*Math.cos(angle)),roll:Math.atan(-grade*Math.sin(angle))};
  }
  function elevation(p){
    let nearest=Infinity,index=0;
    for(let i=0;i<=def.lap/10;i+=5){
      const q=route[i],r=(q.x-p.x)**2+(q.y-p.y)**2;
      if(r<nearest){nearest=r;index=i}
    }
    return height(projectLoop(route,p,index*10));
  }
  return {def,trafficSeed,route,bends,pads,jumps,height,deckPose,elevation,terrainHeight:elevation,
    roads:[],fork:bends.find(b=>b.side<0),pinch:1250};
}

function fly(world,car,from,to,speed,dt){
  if(!world.jumps)return;
  if(!car.flight&&speed>12){
    const s=world.jumps.find(j=>from<j&&to>=j);
    if(s){
      const y=world.height(s),v=(y-world.height(s-1))*speed;
      car.flight={y,v,t:0};
      car.jumps=(car.jumps||0)+1;
      dt*=(to-s)/(to-from);
    }
  }
  const f=car.flight;
  if(!f)return;
  f.t+=dt;
  const dy=f.y+f.v*f.t-7*f.t*f.t-world.height(to);
  car.lift=Math.max(0,dy);
  car.airPitch=Math.atan2(f.v-14*f.t,Math.max(20,speed))*.62;
  if(dy<=0&&f.t>.05){car.flight=null;car.airPitch=null}
}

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
// A group has one inside car and up to two staggered outside cars. Both the AI and renderer use this clock.
const opposingSpeed=16;
export function trafficSpacing(stars=3){
  return (440/1.2)/(1-.05*(5-stars));
}
function stream(time){return 250-time*opposingSpeed}
// Shuffle 1, 2, 3 within each block, preserving mean density at every level.
function groupSize(seed,i){
  let h=Math.imul((seed^Math.floor(i/3))>>>0,0x45d9f3b);
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  const order=(h^(h>>>16))>>>0;
  return 1+((order%3+(i%3)*(order&8?1:2))%3);
}
function clearance(along,time,spacing){
  const distance=stream(time)-along;
  return ((distance%spacing)+spacing)%spacing;
}
export function opposingTraffic(world,along,time,detours,stars=3){
  if(world.def.lap)return [];
  const spacing=trafficSpacing(stars);
  const {route,def}=world,lane=def.width/4,cars=[];
  const phase=stream(time),velocity=opposingSpeed;
  const first=Math.max(0,Math.ceil((Math.max(0,along-130)-phase-48)/spacing));
  for(let i=first;phase+i*spacing<=Math.min(def.metres,along+340);i++){
    const count=groupSize(world.trafficSeed??1,i);
    for(let member=0;member<count;member++){
      const d=phase+i*spacing+member*22;
      if(d<Math.max(0,along-130)||d>Math.min(def.metres,along+340))continue;
      const move=member===0?detours?.get(i):null;
      const t=move==null?0:Math.min(1,Math.max(0,(time-move)/1.5));
      const offset=lane*(1.5+(member?1:t*t*(3-2*t)));
      const pose=trackPose(route,d,offset);
      cars.push({...trafficBody((i*7+member*3)%15),...pose,heading:pose.heading+Math.PI-Math.atan2(lane*4*t*(1-t),velocity),
        id:'opposite-'+member+'-'+i,oncoming:true,progress:d,lane:offset,speed:velocity,color:trafficColors[(i+member*4)%trafficColors.length]});
    }
  }
  return cars;
}
export function makeRace(def,trafficSeed=1){
  const route=trackPath(def),end=route.at(-1);
  const bends=def.line.slice(1).flatMap(([end,to],i)=>{
    const [start,from]=def.line[i],angle=to-from;
    if(!angle)return [];
    const radius=(end-start)*180/Math.PI/Math.abs(angle);
    return [{start,end,side:Math.sign(angle),limit:Math.sqrt(radius*6.2)}];
  });
  if(def.lap)return skyWorld(def,route,bends,trafficSeed);
  const pads=({neon:[75,865,1610,2480,3020],blue:[60,960,1210,1980,2930],pine:[50,890,1440,1980,2570]})[def.id]
    .map((s,i)=>({s,lane:i%2?-2.2:2.2}));
  const returning=pads.slice().reverse().map(p=>({s:def.metres-p.s,lane:-p.lane}));
  const extra={neon:[3340,4080],blue:[3290,4080],pine:[2870,3680,4460]}[def.id];
  pads.push(...extra.map((s,i)=>({s,lane:i%2?2.2:-2.2})),...returning);
  const centre=route.map((_,i)=>trackPose(route,i*10,def.width/4));
  const roads=[{id:'circuit',points:[{x:def.width/4,y:80},...centre,...Array.from({length:18},(_,i)=>trackPose(route,def.metres+(i+1)*10,def.width/4))],
    tags:{highway:'motorway',oneway:'no',lanes:'4',width:def.width,overtaking:'no'}}];
  const elevation=p=>{
    const d=Math.max(0,-p.y);
    if(def.id==='pine')return 9*Math.sin(d/210);
    return (def.id==='blue'?3.6:1.7)*(1-Math.cos(d/165));
  };
  const fork=bends.find(b=>b.side<0&&b.start>300&&b.end-b.start>=190);
  const pinch={neon:690,blue:1200,pine:970}[def.id];
  // Track samples always move north. Keep water level independent of
  // the elevated deck, including the approach to the sea bridge.
  function terrainHeight(p,height){
    if(def.id!=='blue')return height;
    let lo=0,hi=route.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(route[mid].y>p.y)lo=mid;else hi=mid;
    }
    const a=route[lo],b=route[hi];
    const t=Math.max(0,Math.min(1,(p.y-a.y)/(b.y-a.y)));
    const shoreX=a.x+(b.x-a.x)*t;
    // The ground mesh samples at 25 m intervals. Sink a full cell
    // beyond the deck so interpolated triangles cannot hide the sea.
    return p.x<shoreX+26?-.4:height;
  }
  return {def,trafficSeed,route,roads,bends,pads,elevation,fork,pinch,terrainHeight};
}
// One colour per race number. Stagger the hues so cars sharing a row
// or chassis have different paint even before the first pass.
export const gridColors=[
 '#ff343b','#00edff','#ffdb00','#b260ff','#00ff85',
 '#ff468f','#009aff','#ff8430','#d6ff16','#f439ff',
 '#17ffd1','#ffb100','#635aff','#f5fcff','#ff5020',
 '#7dff14','#ff2575','#1dcaff','#fff129'
];
const trafficColors=['#ff7847','#18aac8','#9e9bee','#e3b947','#2975ab','#eeeae1','#cc3650','#a2d150','#8194be'];
// The closed loop has four racing lanes. Other courses reserve two for oncoming traffic. Score the
// swept path and exit, not just the endpoint of a nominal lane change.
function racingLine(bot,world,curve,rivals,player,lead,wantsPass,now){
  const s=bot.progress,x=bot.lane;
  const margin=bot.width/2+.24;
  const lo=-world.def.width/4+margin+Math.max(0,1-Math.abs((world.def.lap?s%world.def.lap:s)-world.pinch)/105);
  const circuit=!!world.def.lap;
  const hi=world.def.width*(circuit?.75:.25)-margin;
  const clamp=v=>Math.max(lo,Math.min(hi,v));
  const bias=((bot.id*7)%19-9)/9;
  let preferred=bias*2.95;
  if(curve){
    const apex=(s-curve.start)/(curve.end-curve.start);
    const weight=Math.min(1,Math.max(0,(s-curve.start+82)/70));
    const arc=-Math.cos(Math.PI*2*Math.max(0,apex));
    preferred=preferred*(1-weight)+weight*(curve.side*arc*(bot.style.name==='apex'?3:2.15)+bias*.91);
  }
  if(circuit){
    // Spread across the deck on straights. Move toward the apex before
    // unwinding the wheel, with room for a second line alongside.
    const centre=world.def.width/4;
    let line=centre+bias*(centre*1.48);
    if(curve){
      const t=Math.max(0,Math.min(1,(s-curve.start)/(curve.end-curve.start)));
      const arc=-Math.cos(2*Math.PI*t);
      const entry=Math.max(0,Math.min(1,(s-curve.start+90)/90));
      line+=entry*(centre+curve.side*arc*3.6+bias*2.9-line);
    }
    preferred=line;
  }
  if(bot.defendUntil>now&&player.gap< -9&&!wantsPass)preferred=bot.cover;
  const obstacles=[];
  for(const b of rivals){
    if(b===bot||Number.isFinite(b.finish))continue;
    const gap=b.progress-s;
    if(gap>85||gap< -36)continue;
    obstacles.push({gap,x:b.lane,to:b.swap||b.line||b.lane,dv:b.speed-bot.speed,
      width:(bot.width+b.width)/2+.32});
  }
  if(Math.abs(player.gap)<60)obstacles.push(player);
  // A driver tucked in behind a slower car looks along either edge of
  // that car. Offset the target by the combined half-widths plus clearance.
  const candidates=[clamp(preferred),clamp(x),lo,hi,.01];
  if(circuit)candidates.push(...world.def.lanes);
  for(const o of obstacles)if(o.gap>0&&o.gap<42){
    candidates.push(clamp(o.x-o.width-.18),clamp(o.x+o.width+.18));
  }
  let best=x,score=-Infinity;
  for(const y of candidates){
    const move=Math.abs(y-x);
    const duration=Math.min(2.35,.62+move*.24);
    let open=66,blocked=false;
    for(const o of obstacles){
      const future=o.gap+o.dv*duration;
      if(Math.abs(y-o.x)<o.width||Math.abs(y-o.to)<o.width){
        if(o.gap>0)open=Math.min(open,Math.max(0,Math.min(o.gap,future)));
      }
      if(Math.min(o.gap,future)>7.4||Math.max(o.gap,future)<-7.4)continue;
      for(const f of [.25,.5,.75,1]){
        if(Math.abs(o.gap+f*o.dv)>7.4)continue;
        const separation=Math.abs(x+(y-x)*f-o.x-(o.to-o.x)*f);
        if(separation<o.width&&separation<Math.abs(x-o.x)+.02){blocked=true;break}
      }
      if(blocked)break;
    }
    if(blocked)continue;
    const benefit=Math.min(open,wantsPass?50:28)*(wantsPass?1:.26);
    const cost=Math.abs(preferred-y)*.82+move*.31;
    if(benefit-cost>score){score=benefit-cost;best=y}
  }
  return {x:best,passing:wantsPass&&lead&&Math.abs(best-x)>1.25};
}

// Grid positions mix the five skill groups so quick drivers must pass too.
const grid=[2,1,3,2,0,4,2,1,3,1,4,0,3,2,1,3,4,2,3];
const classes=[
  {name:'legend',top:166,pace:1.26,turn:1.14,launch:1.35},
  {name:'pro',top:161,pace:1.17,turn:1.07,launch:1.18},
  {name:'skilled',top:148,pace:.96,turn:1,launch:1},
  {name:'regular',top:139,pace:.89,turn:.96,launch:.94},
  {name:'rookie',top:131,pace:.72,turn:.9,launch:.88}
];
// Each entrant owns its own cursor. Interpolate the lane at the pad centre
// so a fast lane change cannot trigger a pad on the other side of the road.
function crossPad(car,pads,from,to,fromLane,toLane){
  if(to<=from)return false;
  while(car.padIndex<pads.length && pads[car.padIndex].s<=to){
    const pad=pads[car.padIndex++];
    if(pad.s<=from)continue; // includes rivals starting beyond the first pad
    const lane=fromLane+(toLane-fromLane)*(pad.s-from)/(to-from);
    if(Math.abs(lane-pad.lane)>=2.34)continue;
    car.padBoost=sprintBoost.padSeconds;
    car.padsHit++;
    return true;
  }
  return false;
}
export class RaceClock{
  constructor(world,best=null,stars=3){
    this.detours=new Map();
    this.stars=stars;this.spacing=trafficSpacing(stars);
    this.skill=(stars-1)/4;
    this.paceFactor=[.68,.78,.875,.99,1.075][stars-1];
    this.cornerFactor=[.77,.88,1,1.07,1.13][stars-1];
    this.world=world;this.time=0;this.penalty=0;this.metres=0;this.checkpoint=0;
    // Independent straight-line, braking and corner profiles. Stagger the
    // rows so an opening can develop without waiting for the first turn.
    // Closed circuit grid: five rows of four. The player lines up in
    // lane two of the last row, just behind the other three noses.
    const circuit=!!world.def.lap;
    this.startOffset=circuit?world.def.lanes[1]:0;
    this.rivals=Array.from({length:19},(_,i)=>({
      style:styles[i%styles.length],id:i,color:gridColors[i],...trafficBody(i,true),
      tier:grid[i],profile:classes[grid[i]],ace:grid[i]<2,
      pace:world.def.metres/world.def.seconds*this.paceFactor*(.97+.36*((i*7)%19)/18),
      corner:.88+.23*((i*11+4)%19)/18,
      launch:.67+.54*((i*5+2)%19)/18,
      reaction:.08+(.85-.52*this.skill)*((i*7+5)%19)/18,
      phase:i*2.4,finish:Infinity,progress:circuit?(4-Math.floor(i/4))*12+.35:7+(18-i)*5.3,
      lane:circuit?world.def.lanes[(i>=17?i+1:i)%4]:(i%2?1:-1)*2.2,speed:0,lateralSpeed:0,nextPass:0,
      padIndex:0,padBoost:0,padsHit:0
    }));
    for(const bot of this.rivals){
      [bot.grip,bot.damage]=chassis[bot.model];
      // Longer technical sectors otherwise split the midfield from the
      // front pack early. Preserve each class's top speed and boost cap.
      if(bot.tier>=2){
        const ridge=world.def.id==='pine';
        bot.corner*=ridge?1.14:1.08;
        bot.pace*=ridge?1.13:1.08;
      }
      bot.topKmh=bot.tier===0?legendSpeed(stars,bot.model):bot.tier===1?Math.min(bot.profile.top,legendSpeed(stars)-5):bot.profile.top;
    }
    this.charge=100;this.rechargeAt=0;this.bursts=0;this.impacts=0;this.topSpeed=0;
    this.cleanBends=0;this.combo=0;this.longest=0;this.cleanSince=0;
    this.padBoost=0;this.padIndex=0;this.boost=0;this.draft=0;this.passes=0;this.padsHit=0;this.finished=false;
    this.trace=[0];this.best=best;
  }
  get cooldown(){return Math.max(0,this.rechargeAt-this.time-this.boost)}
  get boostReady(){
    return !this.finished&&!this.lastPlaceLocked&&!this.rolling&&!(this.countdown>0)&&!this.offRoad&&
      this.boost<=0&&this.time>=this.rechargeAt&&this.charge>=100;
  }
  earn(amount){
    if(this.time>=this.rechargeAt)this.charge=Math.min(100,this.charge+amount);
  }
  get rolling(){return this.rollStart!=null&&this.time<this.rollStart+1.55}
  // Leave a passing lane open instead of parking a rolled car between lanes.
  // Prefer the near edge, unless a rival already occupies its landing zone.
  landingLane(car){
    const edge=this.world.def.width/4-car.width/2-.34;
    const left=-edge+Math.max(0,-shoulder(this.world,this.metres));
    const options=this.offset<0?[left,edge,0]:[edge,left,0];
    const free=lane=>this.rivals.every(b=>Number.isFinite(b.finish)||
      Math.abs(b.progress-this.metres)>(b.length+car.length)/2+.8||
      Math.abs(lane-b.lane)>(b.width+car.width)/2+.38);
    return options.find(free)??options[0];
  }
  get flip(){
    if(!this.rolling)return null;
    const t=(this.time-this.rollStart)/1.55;
    return {t,angle:this.rollSide*Math.PI*2*(1-(1-t)**1.45),lift:1.55*4*t*(1-t),
      offset:this.rollOffset*(1-t)**2};
  }
  fire(){
    if(!this.boostReady)return false;
    this.charge=0;this.boost=sprintBoost.manualSeconds;this.bursts++;
    this.rechargeAt=this.time+this.boost+6;
    return true;
  }
  reportImpact(){
    this.impacts++;this.cleanSince=this.metres;this.combo=0;
    this.slipUntil=0;this.boost=this.padBoost=0;
  }
  gaps(){
    let ahead=Infinity,behind=Infinity;
    for(const b of this.rivals){
      const delta=b.progress-this.along;
      if(delta>0)ahead=Math.min(ahead,delta);
      else behind=Math.min(behind,-delta);
    }
    return [ahead,behind];
  }
  get powerLoss(){return lossAt(this,this.time)}
  get elapsed(){return this.time+this.penalty;}
  get lastPlaceLocked(){
    return !this.finished && this.rivals.length>0 && this.rivals.every(bot=>Number.isFinite(bot.finish));
  }
  update(dt,pos,speed=0){
    if(this.finished||this.lastPlaceLocked)return;
    this.time+=dt;
    const {route,def}=this.world;
    const progress=def.lap?{travelled:projectLoop(route,pos,this.along??this.metres)}:routeProgress(route,pos,def.metres);

    this.previousAlong=this.along??progress.travelled;
    this.previousOffset=this.offset;
    this.along=progress.travelled;
    const center=trackPose(route,this.along);
    this.offset=(pos.x-center.x)*Math.cos(center.heading)+(pos.y-center.y)*Math.sin(center.heading);
    this.previousOffset??=this.offset;
    this.topSpeed=Math.max(this.topSpeed,speed);
    this.offRoad=this.offset< -def.width/4-1-shoulder(this.world,this.along)||this.offset>def.width*.75+1 || !def.lap&&pos.y>route[0].y+4;
    const previous=this.metres;
    if(!this.offRoad && progress.travelled<=previous+15)
      this.metres=Math.max(previous,progress.travelled);
    // Finish plane is perpendicular to the final straight, across the entire road.
    this.finished=this.metres>=def.metres-.001 && pos.y<=route.at(-1).y && !this.offRoad;
    if(this.metres>=def.split&&this.splitTime==null)this.splitTime=this.elapsed;
    if(this.metres>previous){
      this.longest=Math.max(this.longest,this.metres-this.cleanSince);
      const exit=this.world.bends.find(b=>b.end>previous&&b.end<=this.metres);
      if(exit&&this.cleanSince<=exit.start&&speed>7){
        this.cleanBends++;this.earn(14);this.cleanUntil=this.time+1.1;
      }
    }
    this.checkpoint=Math.floor(this.metres/250);
    if(this.elapsed<3600)while(this.trace.length<=Math.floor(this.elapsed*5))this.trace.push(Math.round(this.metres*10)/10);
    this.bend=this.world.bends.find(b=>b.end>this.along && b.start<this.along+Math.max(70,speed*3));
    this.boost=Math.max(0,this.boost-dt);
    this.padBoost=Math.max(0,this.padBoost-dt);
    fly(this.world,this,previous,this.metres,speed,dt);
    if(crossPad(this,this.world.pads,previous,this.metres,this.previousOffset,this.offset)){
      this.earn(35);this.padUntil=this.time+this.padBoost;
    }
    let drafting=false;
    // Keep all traffic on the driving clock. Time penalties must not teleport cars.
    for(const bot of this.rivals)bot.lastProgress=bot.progress;
    const lag=this.time-(this.botClock||0);
    for(let left=lag;left>1e-7;left-=.1){
      const dt=Math.min(.1,left);
      this.botClock=(this.botClock||0)+dt;
      for(const bot of this.rivals){
      if(Number.isFinite(bot.finish))continue;
      const gap=bot.progress-this.along;
      const now=this.botClock;
      if(now<bot.reaction)continue;
      const attack=Math.sin(now*(.38+.012*(bot.id%5))+bot.phase);
      const style=bot.style;
      // Gentle gap correction, no teleport or braking the leader at the finish.
      const assist=Math.max(0,Math.min(1,(now-8)/10,(def.metres-bot.progress)/450))*(5-this.stars)*.023;
      const adjust=speed>6?assist*Math.max(-1,Math.min(1,-gap/110)):0;
      const duel=gap>0&&gap<27&&style.name==='guard'?1.09:
        gap<0&&gap>-42&&style.name==='hunter'?1.12:1;
      const skill=this.skill,profile=bot.profile;
      const curve=this.world.bends.find(b=>b.end>bot.progress&&b.start<bot.progress+95);
      const final=bot.progress>=def.metres*.8;
      let gapAhead=Infinity;
      for(const b of this.rivals){
        const d=b.progress-bot.progress;
        if(d>0&&!Number.isFinite(b.finish))gapAhead=Math.min(gapAhead,d);
      }
      const ahead=gapAhead>9&&gapAhead<90;
      // On the ridge, chase the next car out of a hairpin. Vary attack
      // windows by driver and keep the normal tyre and engine limits.
      const ridge=def.id==='pine'?Math.max(0,Math.min(1,(bot.progress-def.split*.7)/1200)):0;
      const catchUp=ridge*Math.min(1,gapAhead/45)*(Number.isFinite(gapAhead)?1:0);
      const chase=bot.progress>def.metres*.35&&(ahead||(gap<0&&gap>-90));
      // Keep pursuing even when the player is beyond visual range. No position warps.
      const pursuit=bot.ace&&gap<0&&speed>9;
      // A player's boost should not trigger a synchronized field-wide sprint.
      const fullThrottle=gap<0&&bot.speed>27+bot.id%7;
      const clearRun=!curve||curve.start-bot.progress>70;
      const top=bot.topKmh/3.6;
      const cruise=bot.pace*profile.pace*style.pace*(1+(.175-.06*skill)*attack)*(1+adjust)*duel*
        (chase?1.065:1)*(final?1.085:1)*(1+.12*catchUp);
      const mistake=bot.tier>=3&&Math.sin(now*.29+bot.phase)>(bot.tier===4?.94:.986);
      if(pursuit)bot.pressUntil=now+4;
      const intensity=Math.min(1,Math.max(0,((bot.pressUntil||0)-now)/2.5));
      const push=top*intensity*(bot.tier===0?1:.96);
      // A free straight is a chance to use the full engine, including for
      // non-elite drivers. Difficulty governs timing, not the rev limiter.
      const openThrottle=clearRun&&(fullThrottle||bot.draft>.3||final||bot.passUntil>now);
      const hardChase=bot.ace&&fullThrottle;
      // Carry the speed earned on the straight into the turn. Match the
      // sustained steering envelope instead of lifting whenever a bend is visible.
      const gripFloor=hardChase?(bot.tier===0?1.32:1.20)+.34*skill:0;
      const cornerSpeed=curve?curve.limit*bot.grip*Math.max(gripFloor,(chase?1.032:1)*(this.cornerFactor+intensity*(1-skill)*.11)*profile.turn*
        style.corner*bot.corner*(1+.085*attack)*(mistake?.81:1)*(final?1.04:1)*(hardChase?1.11:1)*
        (1+catchUp*.085+ridge*.085*attack)):Infinity;
      const approach=curve?Math.max(0,curve.start-bot.progress-3-(1-bot.grip)*40):0;
      const lapGrip=def.lap&&bot.tier<=2?1+Math.max(0,skill-.25)*(bot.progress>=def.lap?.11:.055):1;
      const safeSpeed=Math.sqrt((cornerSpeed*lapGrip)**2+2*(3.8+skill*2.5+bot.launch)*approach);
      let target=Math.min(top,Math.max(push,cruise,openThrottle?top:0)*(mistake?.9:1),safeSpeed);
      const outside=!def.lap&&bot.lane>4.4;
      const lane=outside?6.6:bot.lane>0?2.2:-2.2;
      const otherLane=outside?2.2:-lane;
      const oncoming=def.lap?Infinity:clearance(bot.progress,now,this.spacing);
      const secondsClear=oncoming/(bot.speed+opposingSpeed);
      let passingRoom=true;
      let lead=null,room=Infinity,clear=true;
      const inspect=(delta,x,v,swap)=>{
        if((x>4.4||swap===6.6)&&Math.abs(delta)<24)passingRoom=false;
        if(delta>0&&Math.abs(bot.lane-x)<2.12&&(!lead||delta<lead.delta))lead={delta,v};
        if(Math.abs(otherLane-x)>2.15&&swap!==otherLane)return;
        // Require space both now and when the lane change finishes.
        const future=delta+(v-bot.speed)*1.25;
        if(Math.min(delta,future)<7.3&&Math.max(delta,future)>-6.8)clear=false;
        if(delta>0)room=Math.min(room,delta);
      };
      for(const b of this.rivals)if(b!==bot&&!Number.isFinite(b.finish))
        inspect(b.progress-bot.progress,b.lane,b.speed,b.swap);
      inspect(this.along-bot.progress,this.offset,speed);
      const tucked=lead&&lead.delta>6&&lead.delta<32&&bot.speed>10;
      bot.draft=Math.min(1,Math.max(0,(bot.draft||0)+dt*(tucked?1.2:-.65)));
      const straight=!curve||approach>bot.speed*1.55;
      const ridgePass=ridge>.5&&gapAhead<65&&attack>.05;
      const attackNow=fullThrottle||pursuit||bot.draft>.45||final||bot.passUntil>now||ridgePass;
      if(straight&&attackNow&&!bot.padBoost&&now>=(bot.cooldown||0)&&bot.speed>13&&
          (!lead||lead.delta>13)&&!mistake){
        bot.burstUntil=now+1.4+skill+(bot.ace?.5:0);
        bot.cooldown=Math.max(bot.burstUntil+6,now+(final||ridgePass?9:hardChase?11:16)+bot.tier*2-5*skill);
      }
      const burst=bot.burstUntil>now;
      const padTime=Math.min(dt,bot.padBoost);
      bot.padBoost=Math.max(0,bot.padBoost-dt);
      const cap=top*(burst?1.1:padTime?sprintBoost.padFactor:1);
      const kick=padTime?sprintBoost.padKmh/3.6:0;
      target=Math.min(cap,safeSpeed,target+bot.draft*4+(burst?6:0)+kick);
      const closing=lead?target-lead.v:0;
      const desiredGap=6+style.gap+bot.speed*(.19+.052*(bot.id%4))-(pursuit?1:0);
      const wantsPass=lead&&lead.delta<desiredGap+Math.max(pursuit?22:9,closing*3.1)&&closing>.58-.64*skill+style.trigger-(pursuit?1:0);
      const startChange=to=>{
        bot.swap=to;bot.laneFrom=bot.lane;bot.change=0;
        if(!outside)bot.passUntil=now+3.2;
      };
      // An occupied return gap can trap an overtaker. The staggered
      // oncoming car moves into its empty outer lane before they meet.
      if((outside||bot.swap===6.6)&&secondsClear<3.4){
        const slot=Math.ceil((bot.progress-stream(now))/this.spacing);
        if(!this.detours.has(slot))this.detours.set(slot,now);
      }
      if(!bot.swap&&outside){
        // Return as soon as the overtaken car is safely behind. If the
        // opening closes, fall back and let the right-hand file go first.
        const passed=bot.progress>bot.passTarget?.progress+7;
        if(clear&&(!bot.passTarget||passed||secondsClear<3.5||now>bot.returnBy))startChange(2.2);
        else if(secondsClear<3.5||now>bot.returnBy)target=Math.max(0,(bot.passTarget?.speed??bot.speed)-6);
        else target=Math.max(target,Math.min(34,(bot.passTarget?.speed??bot.speed)+6));
      }else if(!bot.swap&&bot.speed>4&&now>bot.nextPass){
        if(!def.lap&&!(clear&&wantsPass&&room>lead.delta+.8)&&lane===2.2&&wantsPass&&bot.id%3!==0&&passingRoom&&secondsClear>6&&
          bot.progress<def.metres-175&&lead.delta<17&&Math.abs(this.along-bot.progress)>9){
          const ahead=this.rivals.find(b=>b!==bot&&b.progress>bot.progress&&
            b.progress-bot.progress<18&&Math.abs(b.lane-2.2)<1);
          if(ahead){bot.passTarget=ahead;bot.returnBy=now+4.7;startChange(6.6);}
        }
        if(!bot.swap&&(!def.lap||now>3)&&now>=(bot.planAt||0)){
          // Cover the inside once, before the pursuing car draws alongside.
          const threatened=gap>11&&gap<40&&speed>bot.speed&&(def.lap||Math.abs(this.offset)<4.4);
          if(threatened&&bot.tier<=2&&!wantsPass&&now>(bot.defendAgain||0)){
            bot.cover=def.lap?this.offset:curve?curve.side*1.9:Math.max(-2.3,Math.min(2.3,this.offset));
            bot.defendUntil=now+1.35;bot.defendAgain=now+7;
          }
          const choice=racingLine(bot,this.world,curve,this.rivals,{
            gap:-gap,x:this.offset,to:this.offset,dv:speed-bot.speed,width:bot.width/2+1.29
          },lead,wantsPass,now);
          bot.line=choice.x;
          bot.planAt=now+.46-.34*skill+.045*(bot.id%5);
          if(choice.passing&&!(bot.passUntil>now))bot.passUntil=now+2.2;
        }
      }
      // Commit to the free side even when the normal passing planner is
      // cooling down. A stopped queue must also be able to pull out.
      const avoiding=this.rollStart!=null&&now<this.rollStart+5&&speed<12&&
        gap<7&&gap> -95&&!outside&&Math.abs(bot.lane-this.offset)<2.65;
      if(avoiding){
        bot.swap=0;
        bot.line=this.offset>0?-2.65:2.65;
        bot.planAt=now+.35;
      }
      const oldLane=bot.lane;
      bot.indicator=0;
      if(bot.swap){
        const t=Math.min(1,bot.change+dt/style.swap);
        const next=bot.laneFrom+(bot.swap-bot.laneFrom)*t*t*(3-2*t);
        const cutsIn=Math.abs(gap)<10&&Math.abs(next-this.offset)<2.45&&Math.abs(next-this.offset)<Math.abs(oldLane-this.offset);
        if(!cutsIn&&!this.rivals.some(b=>b!==bot&&Math.abs(b.progress-bot.progress)<5.95&&
          Math.abs(b.lane-next)<2.12&&Math.abs(b.lane-next)<Math.abs(b.lane-oldLane))){
          bot.lane=next;
          bot.change=t;
        }
        bot.indicator=Math.sign(bot.swap-bot.laneFrom);
        if(bot.change===1){bot.lane=bot.swap;bot.swap=0;bot.line=bot.lane;bot.nextPass=now+.65;}
      }else if(!outside&&Number.isFinite(bot.line)){
        const diff=bot.line-oldLane;
        const maxRate=avoiding?Math.min(5.4,1.8+bot.speed*.22):Math.min(bot.speed*.21,3.6*bot.grip/style.swap);
        const rate=Math.max(-maxRate,Math.min(maxRate,diff*2.3));
        const step=Math.sign(diff)*Math.min(Math.abs(diff),Math.abs(rate)*dt);
        const safe=(d,other,width)=>Math.abs(d)>6.5||Math.abs(oldLane+step-other)>=width||
          Math.abs(oldLane+step-other)>=Math.abs(oldLane-other);
        if(safe(gap*.6,this.offset,bot.width/2+1.42)&&this.rivals.every(b=>b===bot||
          Number.isFinite(b.finish)||safe(b.progress-bot.progress,b.lane,(b.width+bot.width)/2+.21))){
          bot.lane+=step;
        }
      }
      bot.lateralSpeed+=( (bot.lane-oldLane)/dt-bot.lateralSpeed )*(1-Math.exp(-dt*9));
      target=Math.min(cap,safeSpeed,target*(bot.passUntil>now?1.13:1));
      if(lead&&lead.delta<desiredGap+15)
        target=Math.min(target,Math.max(0,lead.v+(lead.delta-desiredGap)*(bot.speed<12?1.3:.85)));
      // Brake earlier for a player who lifts on corner entry.
      const following=gap<0&&Math.abs(this.offset-bot.lane)<2.24;
      if(following)target=Math.min(target,Math.sqrt(speed*speed+14*Math.max(0,-gap-7)));
      bot.braking=bot.speed>target+1;
      const engine=(1.27+.45*this.stars+Math.max(0,this.stars-3)*.78)*bot.launch*profile.launch;
      const accel=Math.max(engine,hardChase?4.5+skill:openThrottle?3.4+skill:0)+bot.draft*1.8+(burst?3.2:0);
      const padGain=kick*padTime/sprintBoost.padSeconds;
      bot.speed=Math.max(0,bot.speed+Math.max(-dt*7,Math.min(dt*accel*(1-lossAt(bot,this.time))+padGain,target-bot.speed)));
      let nextD=bot.progress+bot.speed*dt;
      for(const other of this.rivals){
        if(other===bot||other.progress<=bot.progress||Math.abs(bot.lane-other.lane)>2.1||Number.isFinite(other.finish))continue;
        const cap=other.progress-(other.length+bot.length)/2-.42;
        if(nextD>cap){nextD=Math.max(bot.progress,cap);bot.speed=Math.min(bot.speed,other.speed);bot.braking=true;}
      }
      if(following&&(avoiding||-gap>6)&&nextD>this.along-6){
        nextD=Math.max(bot.progress,this.along-6);
        bot.speed=Math.min(bot.speed,speed);
      }
      fly(this.world,bot,bot.progress,nextD,bot.speed,dt);
      crossPad(bot,this.world.pads,bot.progress,nextD,oldLane,bot.lane);
      bot.progress=nextD;
      if(bot.progress>=def.metres)bot.finish=this.elapsed;
      if(gap>4&&gap<32&&Math.abs(this.offset-bot.lane)<1.9&&speed>6)drafting=true;
      // A nose-to-tail hit is not a pass. Award once the rear clears.
      if(this.metres<bot.progress-4)bot.ahead=true;
      if(left<=.100001&&bot.ahead&&this.metres>bot.progress+5&&this.metres>previous){
        bot.ahead=false;
        this.passes++;
        this.combo=this.comboUntil>this.time?this.combo+1:1;this.comboUntil=this.time+4;
        this.earn(Math.min(24,10+this.combo*2));this.passUntil=this.elapsed+1.25;
      }
    }
    }
    if(drafting&&!this.offRoad&&this.boost<=0)this.earn(6*dt);
    if(this.draft>.55&&!drafting&&this.wasDrafting)this.slipUntil=this.time+1.8;
    this.wasDrafting=drafting;
    this.draft=drafting?Math.min(1,this.draft+dt*1.6):Math.max(0,this.draft-dt*1.65);
    if(this.offRoad){this.padBoost=this.boost=0;this.draft=0;}
  }
  resolveContact(state,car){
    const {route,def}=this.world,axis=trackPose(route,this.along);
    if(this.rolling)return {...trackPose(route,this.metres,this.rollLane),speed:0,steer:0};
    const lane=def.width/4,relative=this.offset-lane;
    const yaw=state.heading-axis.heading;
    const radius=(car.width*Math.abs(Math.cos(yaw))+car.length*Math.abs(Math.sin(yaw)))/2;
    const side=Math.sign(relative);
    const penetration=Math.abs(relative)+radius-2*lane-.42-(side<0?shoulder(this.world,this.along):0);
    const normalSpeed=Math.abs(state.speed*Math.sin(yaw));
    // Arcade roll threshold: closing speed plus lateral leverage. High
    // vehicles are easier to tip. Glancing scrapes shed speed normally.
    const damage=tuning[car.id]?.damage??1;
    const threshold=(car.height>1.7?22:25)/Math.sqrt(damage);
    const reset=(roll=false,direction=side,barrier=true)=>{
      this.finished=false;
      const landing=roll?this.landingLane(car):0;
      const back=trackPose(route,this.metres,landing);
      this.reportImpact();this.penalty+=3;this.recovery=this.elapsed+1.4;
      this.boost=this.draft=0;
      if(roll){
        this.rollStart=this.time;this.rollSide=direction||1;
        this.rollLane=landing;this.rollOffset=this.offset-landing;
        this.flips=(this.flips||0)+1;
      }
      return {...back,speed:0,steer:0,impact:roll,barrier,force:1,reset:true};
    };
    if(penetration>0&&normalSpeed>threshold)return reset(true);
    if(this.offRoad)return reset();
    if(penetration>0){
      const impact=normalSpeed>1.55 && !(this.nextHit>this.time);
      if(impact){
        this.reportImpact();this.shake=Math.min(.11,.025+normalSpeed*.005)*side;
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
      const impact=!(this.nextHit>this.time)&&strength>1.65;
      if(impact){
        this.reportImpact();this.shake=side*Math.min(.14,.035+strength*.006);
        damageEngine(this,this.time,strength,damage);
        this.nextHit=this.time+.36;
        this.boost=this.draft=0;
      }
      return impact;
    };
    if(relative> -1){
      for(const other of opposingTraffic(this.world,this.along,this.time,this.detours,this.stars)){
        const dx=state.x-other.x,dy=state.y-other.y;
        if(Math.abs(dx*Math.cos(axis.heading)+dy*Math.sin(axis.heading))>radius+other.width/2 ||
          Math.abs(dx*Math.sin(axis.heading)-dy*Math.cos(axis.heading))>halfLength+other.length/2)continue;
        if(!rectanglesOverlap(state,car,other,other))continue;
        const closing=Math.max(0,state.speed*Math.cos(yaw)*state.gear+other.speed);
        const arm=(dx*Math.cos(axis.heading)+dy*Math.sin(axis.heading))/(radius+other.width/2);
        if(closing*(.53+.38*Math.abs(arm))+normalSpeed*.35>threshold)
          return reset(true,Math.sign(arm),false);
        const escape=other.lane-radius-other.width/2-.25;
        return {...trackPose(route,this.along,escape),speed:state.speed*Math.max(.08,1-.79*damage),steer:0,force:1,impact:contact(1,state.speed+other.speed)};
      }
    }
    let d=this.along,x=this.offset,v=state.speed,heading=state.heading,impact=false,hit=false;
    for(const bot of this.rivals){
      if(Number.isFinite(bot.finish))continue;
      if(Math.abs((bot.lift||0)-(this.lift||0))>1.65)continue;
      const dx=x-bot.lane,dz=bot.progress-d;
      const width=radius+bot.width/2+.05,length=halfLength+bot.length/2+.18;
      const previousGap=(bot.lastProgress??bot.progress)-this.previousAlong;
      if(Math.abs(dx)>=width||Math.abs(dz)>=length&&previousGap*dz>=0)continue;
      const body=trackPose(route,bot.progress,bot.lane);
      body.heading+=Math.atan2(bot.lateralSpeed,Math.max(9,bot.speed))*.62;
      if(!rectanglesOverlap(state,car,body,bot))continue;
      const lateral=Math.abs(state.speed*Math.sin(yaw)*state.gear-bot.lateralSpeed);
      const longitudinal=Math.max(0,(state.speed*Math.cos(yaw)*state.gear-bot.speed)*Math.sign(previousGap));
      const leverage=Math.min(1,Math.abs(dx)/width);
      // At a yaw angle the projected bonnet widens the box. A door-to-door
      // scrape must not snap the driver a whole car length backwards.
      const sideHit=Math.abs(previousGap)<length-.08 &&
        (Math.abs(this.previousOffset-bot.lane)>=width-.25 || Math.abs(dx)/width>Math.abs(dz)/length);
      // The separation nudge can be consumed on the very next frame.
      // Treat sustained rubbing as one impact, not a new impulse each tick.
      const side=Math.sign(this.previousOffset-bot.lane)||1;
      const rubbing=sideHit&&bot.scrapeSide===side&&bot.scrapeUntil>this.time;
      const strength=sideHit?(rubbing?0:lateral):longitudinal;
      if(strength>1.65&&!(bot.nextHit>this.time)){
        damageEngine(bot,this.time,strength,bot.damage);
        bot.nextHit=this.time+.36;
        bot.burstUntil=bot.draft=bot.padBoost=0;
        bot.cooldown=Math.max(bot.cooldown||0,(this.botClock||0)+1.4);
      }
      if(Math.hypot(lateral,longitudinal*(.67+.45*leverage))>threshold){
        bot.speed*=1-.6*bot.damage;
        return reset(true,Math.sign(dx)||Math.sign(previousGap),false);
      }
      hit=true;
      if(sideHit){
        bot.scrapeSide=side;bot.scrapeUntil=this.time+.35;
        x=bot.lane+side*(width+.05);
        // Deflect only the inward component so the driver can steer away.
        if(side*Math.sin(yaw)<0&&Math.cos(yaw)>0)heading=axis.heading+side*.016;
        bot.swap=0;bot.line=bot.lane;bot.planAt=this.time+.46;
        if(!rubbing)impact=contact(side,lateral)||impact;
        const drag=Math.min(.14,strength*.018);
        v*=1-drag*damage;
        bot.speed*=1-drag*bot.damage;
      }else if(previousGap>=0){
        const closing=Math.max(0,v-bot.speed);
        d=bot.progress-length-.03;
        v=Math.max(0,Math.min(v,bot.speed-closing*.12*damage));
        bot.speed+=closing*.22*bot.damage;
        impact=contact(1,closing)||impact;
      }else{
        const closing=Math.max(0,bot.speed-v);
        bot.progress=d-length-.03;
        bot.speed=Math.max(0,Math.min(bot.speed,v-closing*.12*bot.damage));
        bot.braking=true;
        v=Math.min(58,v+closing*.22*damage);
        impact=contact(-1,closing)||impact;
      }
    }
    if(hit){
      const pose=trackPose(route,d,x);
      this.metres=Math.max(this.previousAlong,Math.min(this.metres,d));
      this.along=d;this.offset=x;
      return {...pose,heading,speed:v,steer:state.steer*.7,force:Math.abs(this.shake||0)/.13,impact};
    }
    return state;
  }
  finishView(seconds,speed){
    const {route,def}=this.world;
    const t=Math.min(seconds,4.2);
    // A brief slow-motion replay, followed by a smooth coast past the line.
    const travel=t<.65?(t-.65)*.66:(t-.65)*(1-.115*(t-.65));
    const d=def.metres+Math.max(8,speed)*travel;
    const pose=trackPose(route,d,this.offset);
    const traffic=[];
    for(const bot of this.rivals){
      const ahead=Number.isFinite(bot.finish)?(this.elapsed-bot.finish)*bot.speed:bot.progress-def.metres;
      const s=def.metres+ahead+travel*bot.speed;
      if(s<d-55||s>d+90)continue;
      traffic.push({...bot,progress:s,...trackPose(route,s,bot.lane),speed:bot.speed*Math.max(.1,1-.23*(t-.65))});
    }
    return {position:pose,heading:pose.heading,speed:speed*Math.max(.1,1-.23*(t-.65)),traffic,finishCamera:t,finishOffset:this.offset};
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
      pose.heading+=Math.atan2(bot.lateralSpeed,Math.max(9,bot.speed))*.62;
      if((!def.lap||Math.abs(d-this.metres)<500)&&distance(pose,position)<350&&d<def.metres)all.push({...bot,...pose});
    }
    return all.concat(opposingTraffic(this.world,this.along??0,this.time,this.detours,this.stars));
  }
}
