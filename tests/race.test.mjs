import {test} from 'node:test';
import assert from 'node:assert/strict';
import {finishes,gridColors,legendSpeed,tracks,makeRace,trackPose,sprintPreviewPose,RaceClock} from '../race.mjs';
import {integrateVehicle,VEHICLES,tuning} from '../vehicles.mjs';
import {nearestOnSegment} from '../simulation.mjs';
test('each paint unlock is different across the four vehicles',()=>{
 for(const tier of [0,1,2,3])assert.equal(new Set(VEHICLES.map(car=>finishes[car.id][tier][1])).size,4);
});
test('each grid number has its own bright paint, independent of the course',()=>{
 assert.equal(new Set(gridColors).size,19);
 for(const def of tracks){
   const r=new RaceClock(makeRace(def));
   assert.deepEqual(r.rivals.map(car=>car.color),gridColors);
   for(const car of r.rivals){
     const rgb=car.color.slice(1).match(/../g).map(v=>parseInt(v,16));
     assert.ok(Math.max(...rgb)>=245);
   }
 }
});
test('legend speed follows chassis and star limits on an open straight',()=>{
 for(const model of ['van','wagon'])for(let stars=1;stars<=5;stars++){
  const w=makeRace({...tracks[0],line:[[0,0],[tracks[0].metres,0]]});
  w.fork={start:Infinity,end:Infinity};
  const r=new RaceClock(w,null,stars),legend=r.rivals.find(b=>b.tier===0&&b.model===model);
  r.rivals=[legend];legend.cooldown=999;
  r.metres=1800;
  for(let i=0;i<360;i++)r.update(.1,trackPose(w.route,1800+i*4),40);
  assert.equal(legendSpeed(stars,model),[154,160,166,168,170][stars-1]-(model==="van"?3:0));
  assert.ok(Math.abs(legend.speed*3.6-legendSpeed(stars,model))<.01);
 }
});
for(const def of tracks){
const world=makeRace(def),{route}=world;
test(def.id+' last place only locks when the last rival actually finishes',()=>{
 const race=new RaceClock(world);
 race.time=300;
 for(const bot of race.rivals.slice(0,-1))bot.finish=290;
 const last=race.rivals.at(-1);
 last.progress=def.metres-.1;
 last.speed=25;
 assert.equal(race.rank,20);
 assert.equal(race.lastPlaceLocked,false);
 race.update(.1,route[0],0);
 assert.equal(race.lastPlaceLocked,true);
 assert.equal(race.finished,false);
 const time=race.elapsed;
 race.update(2,route[0],0);
 assert.equal(race.elapsed,time);
 assert.equal(race.fire(),false);
});
test(def.id+' crossing on the same tick still counts as a finish',()=>{
 const race=new RaceClock(world);
 race.time=300;
 race.metres=def.metres-1;
 for(const bot of race.rivals.slice(0,-1))bot.finish=290;
 Object.assign(race.rivals.at(-1),{progress:def.metres-.1,speed:25});
 race.update(.1,route.at(-1),25);
 assert.equal(race.rank,20);
 assert.equal(race.finished,true);
 assert.equal(race.lastPlaceLocked,false);
});
test(def.id+' starts nine distinct rival bodies including both trucks',()=>{
 const cars=new RaceClock(world).cars(route[0]);
 const models=new Set(cars.filter(c=>!c.oncoming).map(c=>c.model));
 assert.equal(models.size,9);
 assert.equal(cars.filter(c=>!c.oncoming).length,19);
 assert.ok(models.has('truck')&&models.has('pickup'));
});
test(def.id+' preview camera and rivals turn smoothly through sample boundaries',()=>{
 const step=19/60;
 let lastTurn=0;
 for(let d=30;d<def.metres-30;d+=step){
   const delta=sprintPreviewPose(route,d+step).cameraHeading-sprintPreviewPose(route,d).cameraHeading;
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
   assert.ok(Math.abs(turn-lastTurn)<.0001,'camera jerk at '+d);
   lastTurn=turn;
   for(const lane of [-2.6,2.6]){
     const a=trackPose(route,d,lane),b=trackPose(route,d+step,lane);
     assert.ok(Math.abs(Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading)))<.004,'heading snap at '+d);
     assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-step)<.012,'lane jump at '+d);
   }
 }
});
for(const car of VEHICLES)test(def.id+' '+car.id+' can cross the finish at speed',()=>{
 const race=new RaceClock(world);
 race.rivals=[]; // Solo handling and pace, independent of traffic and drafting.
 let v={...trackPose(route,0),speed:0,steer:0,gear:1};
 let off=0,t=0,d=0;
 const step=.05;
 for(;t<460;t+=step){
   let best=Infinity,measured=d;
   for(let i=Math.max(0,Math.floor(d/10)-2);i<Math.min(route.length-1,Math.floor(d/10)+4);i++){
     const m=nearestOnSegment(v,route[i],route[i+1]);if(m.distance<best){best=m.distance;measured=(i+m.t)*10}
   }
   d=measured;
   off=Math.max(off,best);

   const aim=trackPose(route,d+Math.max(3,v.speed*.86),0);
   const angle=Math.atan2(aim.x-v.x,v.y-aim.y)-v.heading;
   const da=Math.atan2(Math.sin(angle),Math.cos(angle));
   const steer=Math.abs(da)>.002?Math.sign(da):0;
   // Drive at the car's own pace, independent of the menu's time estimate.
   const spec=tuning[car.id];
   let target=spec.kmh/3.6;
   for(const bend of world.bends)if(bend.end>d&&bend.start<d+150){
     // Leave some lateral grip for corrections from digital steering.
     const cornerSpeed=.97*bend.limit*Math.sqrt(spec.grip/6.2);
     target=Math.min(target,Math.sqrt(cornerSpeed**2+10*Math.max(0,bend.start-d-12)));
   }
   v=integrateVehicle(v,{gas:v.speed<target?1:0,brake:v.speed>target+.3?.76:0,steer,racing:true,pad:race.padBoost},car,step);
   race.update(step,v,v.speed);
   if(race.finished)break;
 }
 assert.ok(Math.abs(t-def.seconds)<32,'pace '+t+' error '+off);
 assert.ok(off<def.width/2-.8);
 assert.ok(race.finished&&v.speed>10);
});
}
test('rivals accelerate, overtake and finish independently',()=>{
 const world=makeRace(tracks[0]),race=new RaceClock(world);
 assert.equal(race.rivals.length,19);
 for(let i=0;i<40;i++)race.update(.1,world.route[0]);
 assert.ok(race.rivals.every(b=>b.speed>0));
 for(let d=0;d<=world.def.metres;d+=10)race.update(.35,trackPose(world.route,d),28);
 assert.equal(race.finished,true);
 assert.ok(race.passes>0);
 const finish=race.elapsed;
 race.update(5,world.route.at(-1));
 assert.equal(race.elapsed,finish);
});
test('jumping to finish cannot win and boosts require correct lane',()=>{
 const world=makeRace(tracks[0]),race=new RaceClock(world);
 race.rivals=[];race.charge=50;
 race.update(.1,world.route.at(-1));assert.equal(race.finished,false);
 for(let d=0;d<=80;d+=5)race.update(.25,trackPose(world.route,d,2.8));
 assert.equal(race.padsHit,1);assert.equal(race.boost,0);assert.equal(race.charge,85);assert.ok(!race.fire());race.earn(15);assert.ok(race.fire());assert.equal(race.charge,0);assert.ok(!race.fire());
 const miss=new RaceClock(world);
 for(let d=0;d<=80;d+=5)miss.update(.25,trackPose(world.route,d,-2.8));
 assert.equal(miss.padsHit,0);
});

import {decorateRace} from '../race-scene.mjs';
import * as T from '../vendor/three.module.js';
for(const def of tracks.filter(d=>["blue","pine"].includes(d.id)))test(def.id+' hills clear the whole road including the 57% bend',()=>{
 const world=makeRace(def),group=new T.Group();
 decorateRace({environmentGroup:group,scene:{fog:{color:new T.Color()}},base:world.route[0],
   local:(p,y)=>new T.Vector3(p.x,y,p.y),elevation:world.elevation},world);
 const hills=group.getObjectByName('hill');
 assert.ok(hills);
 for(const name of def.id==='pine'?['fir','spruce','brush','bark']:['frond','brush','bark']){
   assert.ok(group.getObjectByName(name)?.isInstancedMesh,name);
 }
 for(const mesh of group.children.filter(m=>m.name==='bark')){
   const transform=new T.Matrix4(),base=new T.Vector3();
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,transform);
     base.setFromMatrixPosition(transform);
     for(const q of world.roads[0].points)assert.ok(Math.hypot(q.x-base.x,q.y-base.z)>def.width/2+3.5);
   }
 }
 const matrix=new T.Matrix4(),p=new T.Vector3(),a=new T.Vector3();
 for(let i=0;i<hills.count;i++){
   hills.getMatrixAt(i,matrix);
   p.setFromMatrixPosition(matrix);a.setFromMatrixScale(matrix);
   for(const q of world.roads[0].points)assert.ok(Math.abs(q.x-p.x)>Math.max(a.x,a.z)+def.width/2+40);
 }
});

test('four lanes with approaching traffic on the right, outside race standings',()=>{
 for(const def of tracks){
  const world=makeRace(def),race=new RaceClock(world);
  if(def.lap){assert.ok(!race.cars(world.route[0]).some(c=>c.oncoming));continue}
  assert.equal(world.roads[0].tags.lanes,'4');
  const cars=race.cars(world.route[0]).filter(c=>c.oncoming);
  assert.equal(new Set(cars.map(c=>c.lane)).size,2);
  assert.ok(cars.every(c=>c.lane>def.width/4&&c.lane<def.width*.75));
  race.update(.1,world.route[0]);
  const next=race.cars(world.route[0]).find(c=>c.id===cars[0].id);
  assert.ok(next.y>cars[0].y);
  assert.equal(race.rank,20);
 }
});
test('difficulty starts at three stars and scales rival performance',()=>{
 const world=makeRace(tracks[0]);
 assert.equal(new RaceClock(world).stars,3);
 let prev=0;
 for(let stars=1;stars<=5;stars++){
   const r=new RaceClock(world,null,stars);
   for(let i=0;i<90;i++)r.update(.1,world.route[0]);
   assert.ok(r.rivals[0].progress>prev);prev=r.rivals[0].progress;
 }
});
test('front impact stops penetration, rear impact pushes player forward',()=>{
 for(const rear of [false,true]){
  const w=makeRace(tracks[0]),r=new RaceClock(w);
  const bot=r.rivals[0];
  r.rivals=[bot];
  Object.assign(bot,{progress:rear?36:44,speed:rear?22:6,lane:-2.2});
  const state={...trackPose(w.route,40,-2.2),gear:1,speed:rear?5:24,steer:0};
  r.metres=40;
  r.update(.01,state,state.speed);
  const hit=r.resolveContact(state,VEHICLES[0]);
  assert.ok(hit.impact&&r.shake);
  assert.ok(bot.hitLoss>0&&r.powerLoss>0&&bot.hitUntil===r.hitUntil);
  assert.equal(bot.burstUntil,0);
  assert.ok(rear?hit.speed>5:hit.speed<24);
  assert.ok(Math.abs(-hit.y-bot.progress)>=(bot.length+VEHICLES[0].length)/2);
 }
});
test('equal-resistance sideswipe slows both cars and cancels both boosts',()=>{
 const w=makeRace(tracks[0]),r=new RaceClock(w);
 const bot=r.rivals[0],state={...trackPose(w.route,40,-2.2),speed:20,gear:1,steer:0};
 r.rivals=[bot];
 Object.assign(r,{previousAlong:40,along:40,metres:40,offset:-2.2,previousOffset:-2.2,boost:2});
 Object.assign(bot,{progress:40,lane:-.52,lateralSpeed:-3,speed:20,burstUntil:2});
 const hit=r.resolveContact(state,VEHICLES[0]);
 assert.ok(hit.impact&&hit.speed<20);
 assert.equal(bot.speed,hit.speed);
 assert.equal(bot.hitLoss,r.hitLoss);
 assert.equal(r.boost,0);
 assert.equal(bot.burstUntil,0);
});
test('sustained side contact separates both cars without repeated impact penalties',()=>{
 const w=makeRace(tracks[0]),r=new RaceClock(w);
 const bot=r.rivals[0];
 r.rivals=[bot];
 Object.assign(bot,{progress:40,lane:-.52,lateralSpeed:0,speed:20});
 const state={...trackPose(w.route,40,-2.2),heading:.15,speed:20,gear:1,steer:0};
 function scrape(t){
   Object.assign(r,{time:t,previousAlong:40,along:40,metres:40,offset:-2.2,previousOffset:-2.2});
   return r.resolveContact(state,VEHICLES[0]);
 }
 const hit=scrape(0);
 assert.ok(hit.impact&&hit.heading<0);
 const firstSpeed=bot.speed;
 for(const t of [.1,.2,.3,.4,.5,.6]){
   const next=scrape(t);
   assert.ok(next.x<state.x&&!next.impact);
   assert.equal(next.speed,20);
   assert.equal(bot.speed,firstSpeed);
 }
 assert.equal(r.impacts,1);
 assert.ok(scrape(1.3).impact);
});

test('barrier scrape rebounds, departure and severe sideways impact recover',()=>{
 for(const [offset,angle,reset] of [[-3.85,-.12,false],[12.6,.21,false],[-6,0,true],[-3.55,-1,true]]){
  const w=makeRace(tracks[0]),r=new RaceClock(w);
  r.metres=30;
  const state={...trackPose(w.route,30,offset),heading:angle,speed:36,gear:1,steer:0};
  r.update(.01,state,state.speed);
  const hit=r.resolveContact(state,VEHICLES[1]);
  assert.equal(hit.impact,offset!==-6);
  if(reset){
    assert.equal(hit.speed,0);assert.equal(r.penalty,3);
    if(offset===-6)assert.equal(hit.x,0);
    else assert.ok(r.rolling&&hit.x< -2.2&&hit.x-VEHICLES[1].width/2> -4.4);
  }
  else {assert.ok(hit.speed>0&&hit.speed<36);assert.equal(r.penalty,0);assert.ok(hit.heading*angle<0)}
 }
});

test('each race field changes lanes and passes at different speeds without overlap',()=>{
 for(const def of tracks){
  const w=makeRace(def),race=new RaceClock(w),order=new Map(),changed=new Set();
  let passes=0,spread=0;
  for(let i=0;i<1200;i++){
   race.update(.05,w.route[0]);
   const cars=race.rivals;
   const mean=cars.reduce((n,b)=>n+b.speed,0)/cars.length;
   spread+=Math.sqrt(cars.reduce((n,b)=>n+(b.speed-mean)**2,0)/cars.length);
   for(const b of cars){
    if(b.lane*(b.id%2?1:-1)<-1.8)changed.add(b.id);
    for(const c of cars){
     if(b.id>=c.id)continue;
     const gap=c.progress-b.progress,key=b.id*20+c.id;
     assert.ok(Math.abs(gap)>=(c.length+b.length)/2||Math.abs(b.lane-c.lane)>=(c.width+b.width)/2);
     if(Math.abs(gap)<5)continue;
     if(order.get(key)*gap<0)passes++;
     order.set(key,gap);
    }
   }
  }
  assert.ok(changed.size>=4&&passes>=12&&spread/1200>1.25,def.id);
 }
});

test('default pack returns from overtakes and finishes in three to four minutes',()=>{
 for(const def of tracks){
   const world=makeRace(def),r=new RaceClock(world);
   const outside=new Set(),returned=new Set();
   for(let i=0;i<3600;i++){
     r.update(.1,world.route[0],0);
     for(const bot of r.rivals){
       if(bot.lane>6.4)outside.add(bot.id);
       if(bot.lane<2.4&&outside.has(bot.id))returned.add(bot.id);
     }
   }
   assert.ok(returned.size>0&&(def.lap||r.detours.size>0),def.id);
   const median=r.rivals.map(b=>b.finish).sort((a,b)=>a-b)[9];
   assert.ok(median>180&&median<240,def.id+' '+median);
 }
});

test('all courses have new timed sectors and ordered boost pads through the finish',()=>{
 for(const def of tracks){
   assert.ok(def.metres>=7000&&def.metres<=8000&&def.seconds===210);
   assert.equal(def.split,def.metres/2);
   const [end,heading]=def.line.at(-1);
   assert.ok(end===def.metres&&heading%360===0);
   assert.ok(def.line.every(([s],i)=>i===0||s>def.line[i-1][0]));
   const {pads}=makeRace(def);
   let last=0;
   for(const pad of pads){
     assert.ok(pad.s>last&&pad.s-last<1200&&pad.s<def.metres);
     last=pad.s;
   }
   assert.ok(def.metres-last<300);
 }
});

test('Pine Ridge sees clear rival passes and counterattacks in the last third',()=>{
 const world=makeRace(tracks.find(def=>def.id==='pine'),12345);
 const race=new RaceClock(world,null,3);
 const order=new Map(),pairs=new Set(),drivers=new Set();
 let passes=0,replies=0,late=0;
 for(let i=0;i<2100;i++){
   const d=i*world.def.metres/2100;
   race.update(.1,trackPose(world.route,d,-2.2),world.def.metres/210);
   for(const a of race.rivals)for(const b of race.rivals){
     if(a.id>=b.id||Number.isFinite(a.finish)||Number.isFinite(b.finish))continue;
     const gap=a.progress-b.progress;
     if(Math.abs(gap)<(a.length+b.length)/2+.2)continue;
     const key=a.id*20+b.id;
     if(order.get(key)*gap<0&&Math.min(a.progress,b.progress)>world.def.metres*2/3){
       passes++;
       if(pairs.has(key))replies++;
       if(a.progress>world.def.metres*.9)late++;
       pairs.add(key);drivers.add(a.id);drivers.add(b.id);
     }
     order.set(key,gap);
   }
 }
 assert.ok(passes>=12&&drivers.size>=6&&replies>=2&&late>=1,
   JSON.stringify({passes,drivers:drivers.size,replies,late}));
});

import {rewards,shoulder} from '../race.mjs';
test('boost consumes a full meter and blocks all charge through the six second cooldown',()=>{
 const r=new RaceClock(makeRace(tracks[0]));
 assert.ok(r.boostReady&&r.fire());
 r.earn(100);assert.equal(r.charge,0);
 assert.equal(r.boost,3.5);
 r.time=3.5;r.boost=0;
 assert.equal(r.cooldown,6);
 r.time=9.49;r.earn(100);assert.equal(r.charge,0);
 r.time=9.5;r.earn(99);assert.ok(!r.fire());
 r.earn(1);assert.ok(r.boostReady&&r.fire());
 r.reportImpact();r.earn(100);assert.ok(!r.fire());
});
test('manual bursts, corner credit and cosmetic progression are isolated per run',()=>{
 const w=makeRace(tracks[0]),r=new RaceClock(w);
 assert.equal(new Set(r.rivals.map(b=>b.style.name)).size,5);
 r.countdown=2;assert.equal(r.fire(),false);
 r.countdown=0;assert.ok(r.fire());assert.equal(r.charge,0);
 r.rivals=[];
 for(let d=0;d<=270;d+=5)r.update(.25,trackPose(w.route,d,-2.2),20);
 assert.equal(r.cleanBends,1);assert.equal(r.charge,14);assert.ok(!r.fire());
 r.earn(90);assert.ok(r.fire());r.reportImpact();assert.equal(r.boost,0);
 assert.equal(r.impacts,1);assert.equal(r.longest,270);
 const win={rank:1,passes:19,impacts:0};
 const prize=rewards(0,win);assert.equal(prize.tier,1);
 assert.equal(rewards(prize.total,win).tier,2);
 assert.equal(rewards(350,win).tier,3);
 assert.ok(prize.earned>rewards(0,{...win,impacts:1}).earned);
});
test('inside line is shorter, drivable and rejoins the track on each course',()=>{
 for(const def of tracks){
  const w=makeRace(def),r=new RaceClock(w),{start,end}=w.fork;
  r.rivals=[];r.metres=start;let last,length=0;
  for(let d=start;d<=end;d++){
    const current=trackPose(w.route,d,-2.2-shoulder(w,d));
    r.update(.05,current,20);
    assert.ok(!r.offRoad);
    assert.ok(!r.resolveContact({...current,speed:20,gear:1},VEHICLES[3]).barrier);
    if(last)length+=Math.hypot(current.x-last.x,current.y-last.y);
    last=current;
  }
  assert.ok(length<end-start-3);
  assert.ok(shoulder(w,w.pinch)<0);
 }
});
test('braking into a loaded corner adds slip only in sprint',()=>{
 const state={x:0,y:0,speed:23,gear:1,heading:0,steer:.05};
 const run=racing=>integrateVehicle(state,{racing,steer:1,brake:1},VEHICLES[0],.05);
 assert.ok(run(true).slip>0);assert.equal(run(false).slip,undefined);
});

test('Blue Coast terrain clears sea level along the entire elevated track',()=>{
 const world=makeRace(tracks.find(t=>t.id==='blue'));
 for(const p of world.route){
  assert.ok(world.terrainHeight({x:p.x-12,y:p.y},world.elevation(p))<0);
  assert.ok(world.elevation(p)>=0);
 }
});

test('straight-only race: the pack uses free gaps across the road after 47 seconds',()=>{
 const def=tracks[1],world=makeRace({...def,line:[[0,0],[def.metres,0]]});
 world.fork={start:Infinity,end:Infinity};
 const race=new RaceClock(world),lanes=new Map();
 let changes=0;
 for(let i=0;i<=470;i++){
   race.update(.1,trackPose(world.route,Math.max(0,i*2-55)),20);
   for(const bot of race.rivals){
     if(Math.abs(bot.lane)<1.45)continue;
     if(lanes.get(bot.id)*bot.lane<0)changes++;
     lanes.set(bot.id,bot.lane);
   }
 }
 assert.ok(changes>=8);
 const offsets=race.rivals.map(b=>b.lane).filter(x=>x<4.4);
 assert.ok(new Set(offsets.map(Math.round)).size>=5);
 assert.ok(offsets.filter(x=>Math.abs(x)<1.35).length>=3);
});

import {layoutTrack} from '../sprint-map.mjs';
test('full sprint map fits every track, start, moving marker and finish',()=>{
 for(const def of tracks){
  const w=makeRace(def),{sample,points}=layoutTrack(w,768,448);
  assert.ok(points.every(p=>p.x>=40&&p.x<=728&&p.y>100&&p.y<348));
  assert.ok(Math.abs(sample(0).x-points[0].x)<.01);
  assert.ok(Math.abs(sample(def.metres).x-points.at(-1).x)<.01);
  if(def.lap){assert.ok(Math.abs(sample(def.split).x-sample(0).x)<.01);continue}
  assert.ok(sample(def.split).x>sample(0).x&&sample(def.split).x<sample(def.metres).x);
 }
});
test('burst accelerates beyond top speed, tapers off, and stays out of practice',()=>{
 const v={x:0,y:0,heading:0,speed:44,gear:1,steer:0};
 const step=(s,racing,boost)=>integrateVehicle(s,{gas:1,racing,boost},VEHICLES[0],.05);
 assert.equal(step(v,false,2).speed,44);
 const low={...v,speed:14};
 assert.ok(Math.abs((step(low,true,2).speed-14)/(step(low,true,0).speed-14)-1.12)<1e-8);
 const top=tuning.prius.kmh/3.6,b=step({...v,speed:top},true,2);
 assert.ok(b.speed>top&&b.speed<=top*1.12);
 assert.ok(step(b,true,0).speed<b.speed);
});
test('one manual burst reaches +12% on a clear straight, pads alone cap at +10%',()=>{
 for(const car of VEHICLES){
   const top=tuning[car.id].kmh/3.6;
   let state={x:0,y:0,heading:0,speed:top,gear:1,steer:0};
   const step=(v,boost,pad)=>integrateVehicle(v,{gas:1,racing:true,boost,pad},car,.05);
   for(let i=0;i<70;i++)state=step(state,3.5-i*.05,0);
   assert.ok(Math.abs(state.speed-top*1.12)<1e-6,car.english);
   assert.equal(step(state,1,1).speed,top*1.12);
   assert.equal(step({...state,speed:top*1.10},0,1).speed,top*1.10);
 }
});
test('strong vehicle collision rolls and recovers once, ordinary bump does not',()=>{
 for(const speed of [18,55]){
  const w=makeRace(tracks[0]),r=new RaceClock(w),bot=r.rivals[0];
  r.rivals=[bot];r.metres=40;
  Object.assign(bot,{progress:44,speed:10,lane:2.2});
  const car={...trackPose(w.route,40,2.2),speed,gear:1,steer:0};
  r.update(.01,car,speed);
  const hit=r.resolveContact(car,VEHICLES[0]);
  assert.equal(r.rolling,speed>50);
  if(r.rolling){
    assert.ok(hit.reset&&!hit.barrier);
    r.time+=.7;assert.ok(r.flip.lift>1);
    assert.ok(!r.fire());r.resolveContact(hit,VEHICLES[0]);
    assert.equal(r.penalty,3);r.time+=1;assert.equal(r.flip,null);
  }
 }
});

test('rivals bypass both sides of a rollover and take positions before restart',()=>{
 for(const def of tracks)for(const side of [-1,1]){
   const w=makeRace(def),r=new RaceClock(w),car=VEHICLES[0];
   r.rivals=r.rivals.slice(0,3);
   const d=900;
   r.along=r.metres=d;r.offset=side<0?-3.9:12.7;
   for(const [i,b] of r.rivals.entries())
     Object.assign(b,{progress:d-19-i*11,speed:38,lane:i===1?-side*2.2:side*2.2});
   const p=trackPose(w.route,d,r.offset);
   let state=r.resolveContact({...p,heading:p.heading+side,speed:42,gear:1},car);
   assert.ok(r.rolling&&state.reset&&r.rank===1);
   for(let i=0;i<30;i++){
     r.update(.05,state,0);
     state=r.resolveContact({...state,gear:1},car);
     for(const b of r.rivals)if(Math.abs(b.progress-d)<5)
       assert.ok(Math.abs(b.lane-r.rollLane)>(b.width+car.width)/2);
   }
   assert.ok(r.rolling&&r.rank>=3,def.id+' '+side+' '+r.rank);
   r.update(.1,state,0);
   assert.ok(!r.resolveContact({...state,gear:1},car).impact);
   assert.equal(r.penalty,3);
 }
});

import {trafficSpacing,opposingTraffic} from '../race.mjs';
test('oncoming density steps by 5% of expert and uses the same live stream as previews',()=>{
 const w=makeRace(tracks[1]);
 for(let stars=1;stars<=5;stars++){
   const r=new RaceClock(w,null,stars);
   assert.ok(Math.abs(trafficSpacing(5)/r.spacing-(.75+.05*stars))<1e-9);
   r.along=2000;r.time=60;
   assert.deepEqual(r.cars(w.route[200]).filter(c=>c.oncoming),opposingTraffic(w,2000,60,null,stars));
 }
});

test('finish camera passes the line and coasts down within the extended road without changing time',()=>{
 for(const def of tracks){
   const w=makeRace(def),r=new RaceClock(w);
   r.offset=-2;r.time=280;r.metres=r.along=def.metres;r.finished=true;
   const a=r.finishView(0,48.4),b=r.finishView(4.2,48.4);
   assert.ok(a.position.y>w.route.at(-1).y&&b.position.y<w.route.at(-1).y);
   assert.ok(b.position.y>(def.lap?w.route[16].y:w.roads[0].points.at(-1).y)&&b.speed<a.speed);
   assert.equal(r.elapsed,280);
 }
});
test('near miss with a visible gap must not trigger impact',()=>{
 const world=makeRace(tracks[0]),r=new RaceClock(world),bot=r.rivals[0],car=VEHICLES[0];
 r.rivals=[bot];r.along=r.previousAlong=r.metres=40;r.offset=r.previousOffset=0;
 Object.assign(bot,{lane:0,progress:40+(bot.length+car.length)/2+.12,speed:9});
 const state={...trackPose(world.route,40),speed:28,gear:1,steer:0};
 assert.equal(r.resolveContact(state,car).impact,undefined);assert.equal(r.impacts,0);
});

test('pad adds a bounded speed impulse for 1.2 s without spending manual charge',()=>{
 const w=makeRace(tracks[0]),r=new RaceClock(w),car=VEHICLES[0];
 r.rivals=[];
 r.charge=50;r.metres=w.pads[0].s-1;
 const pos=trackPose(w.route,w.pads[0].s+.1,w.pads[0].lane);
 r.update(.05,pos,25);
 assert.equal(r.padBoost,1.2);
 assert.equal(r.charge,85);
 let v={...pos,speed:25,gear:1,steer:0},added=0;
 for(let i=0;i<25;i++){
   const step=pad=>integrateVehicle(v,{gas:1,racing:true,pad},car,.05);
   const next=step(r.padBoost);
   added+=next.speed-step(0).speed;
   v=next;
   r.update(.05,pos,v.speed);
 }
 assert.ok(Math.abs(added*3.6-18)<1e-6);
 assert.equal(r.padBoost,0);
 assert.equal(integrateVehicle(v,{gas:1,pad:1.2},car,.05).speed,integrateVehicle(v,{gas:1},car,.05).speed);
});

test('each rival must cross the pad in its own lane and gets an independent 1.2 second impulse',()=>{
 const w=makeRace(tracks[0]);
 w.pads=[{s:35,lane:-2.2}];w.bends=[];
 const r=new RaceClock(w),[a,b,c]=r.rivals;
 r.rivals=[a,b,c];
 for(const [bot,lane,d] of [[a,-2.2,34.8],[b,2.2,34.8],[c,-2.2,55]]){
   Object.assign(bot,{lane,progress:d,speed:15,reaction:0,cooldown:99,launch:1,pace:60});
 }
 r.update(.05,w.route[0],0);
 assert.equal(a.padBoost,1.2);
 assert.deepEqual([r.padsHit,a.padsHit,b.padsHit,c.padsHit],[0,1,0,0]);
 const twin=structuredClone(a);
 twin.padBoost=0;
 const baseline=new RaceClock(w);
 baseline.time=baseline.botClock=.05;
 baseline.rivals=[twin];
 r.rivals=[a];
 for(let i=0;i<25;i++)for(const race of [r,baseline])race.update(.05,w.route[0],0);
 assert.ok(Math.abs((a.speed-twin.speed)*3.6-18)<.01);
 assert.equal(a.padBoost,0);
 assert.equal(a.padsHit,1);
});
test('a player-only pad never propagates a boost to the field',()=>{
 const w=makeRace(tracks[1]);
 const player=new RaceClock({...w,pads:[{s:3,lane:-2.2}]}),control=new RaceClock({...w,pads:[{s:3,lane:2.2}]});
 for(let i=1;i<=40;i++){
   for(const race of [player,control])race.update(.05,trackPose(w.route,i*1.5,-2.2),30);
   assert.deepEqual(player.rivals,control.rivals);
 }
 assert.equal(player.padsHit,1);
 assert.equal(control.padsHit,0);
});
test('four sprint builds have different caps, sustained cornering and recoverable contact damage',()=>{
 const w=makeRace(tracks[0]);
 const stats=VEHICLES.map(car=>{
   const race=new RaceClock(w),bot=race.rivals[0];
   race.rivals=[bot];
   Object.assign(bot,{progress:44,speed:12,lane:0});
   const v={...trackPose(w.route,40),gear:1,speed:28,steer:0};
   race.metres=40;
   race.update(.01,v,v.speed);
   assert.ok(race.resolveContact(v,car).impact);
   const loss=race.powerLoss;
   race.time+=1.5;
   assert.equal(race.powerLoss,0);
   let state=v;
   for(let i=0;i<18;i++)state=integrateVehicle(state,{racing:true,gas:1,steer:1},car,.05);
   assert.ok(state.heading>.22);
   const top=tuning[car.id].kmh/3.6;
   assert.equal(integrateVehicle({...v,speed:top},{racing:true,gas:1},car,.05).speed,top);
   return [top,state.heading,loss];
 });
 for(let i=0;i<3;i++)assert.equal(new Set(stats.map(row=>row[i])).size,4);
});

test('after a pass on the right and return at full speed, a trailing legend can retake the lead cleanly',()=>{
 const def=tracks[0],w=makeRace({...def,line:[[0,0],[def.metres,0]]});
 w.fork={start:Infinity,end:Infinity};
 const r=new RaceClock(w);
 assert.deepEqual([0,1,2,3,4].map(i=>r.rivals.filter(b=>b.tier===i).length),[2,4,5,5,3]);
 const b=r.rivals.find(b=>b.tier===0&&b.model==='wagon');
 r.rivals=[b];
 const v=tuning.prius.kmh/3.6;
 Object.assign(b,{progress:510,lane:-2.2,speed:32});
 r.metres=500;r.time=r.botClock=20;
 let returned=false,peak=0,passed=false;
 for(let i=0;i<900;i++){
   const d=500+i*.05*v;
   const x=6.6-4.4*Math.min(1,Math.max(0,(d-609)/100));
   r.update(.05,trackPose(w.route,d,x),v);
   if(x>2.21)continue;
   if(r.rank===1)returned=true;
   peak=Math.max(peak,b.speed);
   if(returned&&b.progress>d+6){passed=true;break}
 }
 assert.ok(returned&&passed&&peak>v);
});

test('seeded oncoming groups vary from one to three cars and remain stable between frames',()=>{
 for(const seed of [1,2,5,829]){
   const w=makeRace(tracks[0],seed);
   const counts=[];
   for(let i=0;i<3;i++){
     const along=250+i*trafficSpacing()-50;
     const cars=opposingTraffic(w,along,0);
     const later=opposingTraffic(w,along,.1);
     counts.push(cars.length);
     assert.deepEqual(cars.map(c=>c.id),later.map(c=>c.id));
     for(const [j,c] of cars.entries())assert.ok(Math.abs(c.progress-later[j].progress-1.6)<1e-7);
   }
   assert.deepEqual(counts.sort(),[1,2,3]);
 }
});
