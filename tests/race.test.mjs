import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tracks,makeRace,trackPose,sprintPreviewPose,RaceClock} from '../race.mjs';
import {integrateVehicle,VEHICLES} from '../vehicles.mjs';
import {nearestOnSegment} from '../simulation.mjs';
for(const def of tracks){
const world=makeRace(def),{route}=world;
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
   const turn=sprintPreviewPose(route,d+step).cameraHeading-sprintPreviewPose(route,d).cameraHeading;
   assert.ok(Math.abs(turn-lastTurn)<.0001,'camera jerk at '+d);
   lastTurn=turn;
   for(const lane of [-2.6,2.6]){
     const a=trackPose(route,d,lane),b=trackPose(route,d+step,lane);
     assert.ok(Math.abs(b.heading-a.heading)<.004,'heading snap at '+d);
     assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-step)<.012,'lane jump at '+d);
   }
 }
});
for(const car of VEHICLES)test(def.id+' '+car.id+' can cross the finish at speed',()=>{
 const race=new RaceClock(world);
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

   const remaining=def.metres-d;
   const aim=trackPose(route,d+Math.max(3,v.speed*.86),0);
   const da=Math.atan2(aim.x-v.x,v.y-aim.y)-v.heading;
   const steer=Math.abs(da)>.002?Math.sign(da):0;
   let target=def.metres/(def.seconds-17);
   for(const bend of world.bends)if(bend.end>d&&bend.start<d+45)target=Math.min(target,bend.limit);
   v=integrateVehicle(v,{gas:v.speed<target?1:0,brake:v.speed>target+.3?.56:0,steer,racing:true},car,step);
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
 race.update(.1,world.route.at(-1));assert.equal(race.finished,false);
 for(let d=0;d<=80;d+=5)race.update(.25,trackPose(world.route,d,2.8));
 assert.equal(race.padsHit,1);assert.ok(race.boost>0);
 const miss=new RaceClock(world);
 for(let d=0;d<=80;d+=5)miss.update(.25,trackPose(world.route,d,-2.8));
 assert.equal(miss.padsHit,0);
});

import {decorateRace} from '../race-scene.mjs';
import * as T from '../vendor/three.module.js';
for(const def of tracks.slice(1))test(def.id+' hills clear the whole road including the 57% bend',()=>{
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
  assert.ok(rear?hit.speed>5:hit.speed<24);
  assert.ok(Math.abs(-hit.y-bot.progress)>=(bot.length+VEHICLES[0].length)/2);
 }
});
test('barrier scrape rebounds, departure and severe sideways impact recover',()=>{
 for(const [offset,angle,reset] of [[-3.65,-.12,false],[12.6,.21,false],[-6,0,true],[-3.55,-1,true]]){
  const w=makeRace(tracks[0]),r=new RaceClock(w);
  r.metres=30;
  const state={...trackPose(w.route,30,offset),heading:angle,speed:36,gear:1,steer:0};
  r.update(.01,state,state.speed);
  const hit=r.resolveContact(state,VEHICLES[1]);
  assert.ok(hit.impact);
  if(reset){assert.equal(hit.speed,0);assert.equal(hit.x,0);assert.equal(r.penalty,3)}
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

test('default pack returns from overtakes and runs about five minutes',()=>{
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
   assert.ok(returned.size>0&&r.detours.size>0,def.id);
   const median=r.rivals.map(b=>b.finish).sort((a,b)=>a-b)[9];
   assert.ok(median>260&&median<340,def.id+' '+median);
 }
});
