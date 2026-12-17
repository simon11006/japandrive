import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tracks,makeRace,trackPose,RaceClock} from '../race.mjs';
import {integrateVehicle,VEHICLES} from '../vehicles.mjs';
import {nearestOnSegment} from '../simulation.mjs';
for(const def of tracks){
const world=makeRace(def),{route}=world;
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
 assert.equal(race.rivals.length,9);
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
 const matrix=new T.Matrix4(),p=new T.Vector3(),a=new T.Vector3();
 for(let i=0;i<hills.count;i++){
   hills.getMatrixAt(i,matrix);
   p.setFromMatrixPosition(matrix);a.setFromMatrixScale(matrix);
   for(const q of world.route)assert.ok(Math.abs(q.x-p.x)>Math.max(a.x,a.z)+def.width/2+40);
 }
});
