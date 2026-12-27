import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tracks,makeRace,RaceClock,trackPose} from '../race.mjs';
import {roundBends} from '../courses.mjs';
import {practiceSurface,surfacePose} from '../road-surface.mjs';

test('sky follows the same physical lap twice, with independent airborne rivals',()=>{
 const def=tracks.find(t=>t.id==='sky'),w=makeRace(def),race=new RaceClock(w);
 for(let s=0;s<=def.lap;s+=5){
   const a=trackPose(w.route,s),b=trackPose(w.route,s+def.lap);
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6);
   assert.equal(w.height(s),w.height(s+def.lap));
 }
 let peak=0,airborne=new Set(),landings=0;
 for(let d=0;d<=def.metres;d+=2){
   const flying=race.lift>0;
   race.update(.05,trackPose(w.route,d),40);
   if(flying&&!race.lift)landings++;
   peak=Math.max(peak,race.lift||0);
   for(const b of race.rivals)if(b.lift>1)airborne.add(b.id);
   if(d===def.lap){assert.ok(race.splitTime);assert.equal(race.finished,false)}
 }
 assert.ok(peak>3&&airborne.size===19);
 assert.equal(race.jumps,6);assert.equal(landings,6);assert.ok(race.finished);
});

test('curved ways preserve shared junctions and spread the heading change',()=>{
 const pts=[{x:0,y:0},{x:30,y:0},{x:60,y:15}];
 assert.deepEqual(roundBends(pts,()=>true),pts);
 const p=roundBends(pts);
 const angles=p.slice(1).map((q,i)=>Math.atan2(q.y-p[i].y,q.x-p[i].x));
 assert.ok(angles.length>5);
 for(let i=1;i<angles.length;i++)assert.ok(Math.abs(angles[i]-angles[i-1])<.1);
});

test('a crest changes pitch continuously and does not tilt a level axle',()=>{
 const surface=practiceSurface(p=>-Math.abs(p.y)*.08);
 let prev;
 for(let y=-50;y<=50;y+=.5){
   const pose=surfacePose(surface.profile,{x:3,y},0);
   assert.ok(Math.abs(pose.roll)<1e-8);
   if(prev)assert.ok(Math.abs(prev.pitch-pose.pitch)<.004);
   prev=pose;
 }
});

import {skyAttitude} from '../drive-renderer.mjs';
test('Sky Loop cockpit eases pitch and roll through steering, takeoff and touchdown',()=>{
 const w=makeRace(tracks.find(t=>t.id==='sky'));
 for(const hz of [30,60,120])for(const sign of [-1,1]){
   const r=new RaceClock(w),dt=1/hz;
   r.rivals=[];r.metres=r.along=2850;
   let last,peak=0;
   for(let d=2850;d<3100;d+=40*dt){
     const lane=sign*3*Math.sin(d/17),q=trackPose(w.route,d,lane);
     r.update(dt,q,40);
     const p=w.deckPose(r.along,r.offset,q.heading+sign*.17*Math.cos(d/17));
     const a=skyAttitude(last,p,r,dt);
     if(last){
       assert.ok(Math.abs(a.pitch-last.pitch)<=.801*dt);
       assert.ok(Math.abs(a.roll-last.roll)<=.551*dt);
     }
     peak=Math.max(peak,r.lift||0);last=a;
   }
   assert.ok(peak>3&&!r.flight);
 }
});
