import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tracks,makeRace,trackPose,RaceClock} from '../race.mjs';
import {integrateVehicle,VEHICLES} from '../vehicles.mjs';
import {parkingStatus,nearestOnSegment} from '../simulation.mjs';
for(const def of tracks){
const {route,bay}=makeRace(def);
for(const car of VEHICLES)test(def.id+' '+car.id+' can complete a target-paced run and stop in the bay',()=>{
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
   const aim=trackPose(route,d+Math.max(3,v.speed*.86),Math.min(3,Math.max(0,100-remaining)*.05));
   const da=Math.atan2(aim.x-v.x,v.y-aim.y)-v.heading;
   const steer=Math.abs(da)>.002?Math.sign(da):0;
   let target=def.metres/(def.seconds-12);
   target=Math.min(target,Math.sqrt(Math.max(0,remaining)*3.4));
   if(remaining<.25)target=0;
   v=integrateVehicle(v,{gas:v.speed<target?1:0,brake:v.speed>target+.3?.56:0,steer},car,step);
   if(remaining<.35&&v.speed<.1)break;
 }
 assert.ok(Math.abs(t+1-def.seconds)<10);
 assert.ok(off<def.width/2-.8);
 assert.ok(parkingStatus(v,car,bay,1).complete);
});
}
test('time trial includes nine rivals and finishing order depends on parking time',()=>{
 const world=makeRace(tracks[0]),race=new RaceClock(world);
 assert.equal(race.rivals.length,9);
 for(let d=0;d<=world.def.metres;d+=10)race.update(.35,trackPose(world.route,d));
 assert.ok(race.parking);assert.equal(race.rank,1);
 race.update(25,world.bay.center);
 assert.ok(race.rank>1&&race.rank<10);
 race.update(100,world.bay.center);assert.equal(race.rank,10);
});
test('jumping to the bay without travelling the course cannot win',()=>{
 const world=makeRace(tracks[1]),race=new RaceClock(world);
 race.update(1,world.bay.center);assert.equal(race.parking,false);
});
