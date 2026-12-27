import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {projection,routeProgress} from '../map-data.mjs';
import {TollSession,canVisitStep,courseRoadStore,courseParking} from '../courses.mjs';
import {signalPhase,signalRightArrow,parkingStatus,nearestOnSegment,distance} from '../simulation.mjs';
import {VEHICLES} from '../vehicles.mjs';
import {courseElevation} from '../course-surface.mjs';
import {groundSurface,surfacePose} from '../road-surface.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const catalog=await read('../data/driving-courses.json');
const p=projection([127.68,26.214]);
test('nineteen short courses retain Japan and add four real locations each in Australia and New Zealand',()=>{
 assert.equal(catalog.courses.length,19);assert.equal(new Set(catalog.courses.map(c=>c.id)).size,19);
 assert.deepEqual(new Set(catalog.courses.filter(c=>c.country==='JP').map(c=>c.region)),new Set(['도쿄','오사카','후쿠오카','교토','삿포로','오키나와']));
 for(const code of ['AU','NZ'])assert.equal(catalog.courses.filter(c=>c.country===code).length,4);
 for(const c of catalog.courses){assert.ok(c.region);assert.ok(c.minutes[1]<=10&&c.minutes[0]>0);assert.ok(c.stars>=1&&c.stars<=5);assert.ok(c.features.length>=3);assert.ok(c.distance<(c.id==="e58-express"?4500:3000));}
 assert.ok(catalog.courses.filter(c=>['city','urban'].includes(c.theme)).length>=2);
});
test('course route geometry has continuous road coverage and usable destination parking',async()=>{
 for(const c of catalog.courses){
  const bundle=await read('../'+c.bundle),p=projection(bundle.origin),store=courseRoadStore(bundle,p),route=bundle.route.geometry.coordinates.map(p.toLocal);
  assert.ok(route.every(q=>Math.hypot(q.x,q.y)<65000),`${c.id}: incorrect regional projection`);
  assert.ok(route.length>5);assert.ok(store.roads.length>0);assert.ok(routeProgress(route,route.at(-1),bundle.route.distance).remaining<.001);
  for(const q of route){let d=Infinity;for(const r of store.roads)for(let i=1;i<r.points.length;i++)d=Math.min(d,nearestOnSegment(q,r.points[i-1],r.points[i]).distance);assert.ok(d<3,`${c.id}: missing road ${d}m`);}
  const goal=courseParking(bundle.parking,p);assert.ok(distance(goal.center,route.at(-1))<200,`${c.id}: parking too far away`);
  for(const car of VEHICLES)assert.ok(parkingStatus({...goal.center,heading:goal.heading,speed:0,parkingBrake:true},car,goal,2).complete,`${c.id}: ${car.id} cannot fit`);
 }
});
test('preparation steps allow returning but prevent skipping uncompleted steps',()=>{
 assert.equal(canVisitStep(1,3),true);assert.equal(canVisitStep(3,3),true);assert.equal(canVisitStep(4,3),false);assert.equal(canVisitStep(5,4),false);assert.equal(canVisitStep(2.5,4),false);
});
test('urban practice courses repeatedly turn both ways instead of long uninterrupted straights',async()=>{
 for(const c of catalog.courses.filter(c=>['city','urban'].includes(c.theme))){
  assert.ok(c.practice.left>=2&&c.practice.right>=2,c.id);assert.ok(c.practice.longestStraight<=300&&c.practice.longestStraight<c.distance*.18,c.id);
  assert.ok(c.practice.serviceMetres<c.distance*.3,c.id+' should primarily use streets, not circle parking aisles');
  const b=await read('../'+c.bundle),steps=b.route.legs.flatMap(l=>l.steps);
  assert.ok(steps.filter(s=>s.maneuver.modifier==='left').length>=2,c.id);
  assert.ok(steps.filter(s=>s.maneuver.modifier==='right').length>=2,c.id);
  assert.ok(steps.filter(s=>s.maneuver.type==='turn').every(s=>s.maneuver.modifier!=='uturn'),c.id);
  assert.ok(b.route.distance>=1400&&b.route.distance<1920,c.id);
 }
});
test('ETC keeps a fast vehicle out, opens at low speed, and requires both gates',()=>{
 const s=new TollSession([{id:'in',kind:'entry',x:0,y:0,heading:0},{id:'out',kind:'exit',x:0,y:-100,heading:0}]);
 s.update(.1,{x:0,y:20,speed:10});assert.equal(s.gates[0].state,'closed');
 s.update(1,{x:0,y:20,speed:4});assert.equal(s.gates[0].state,'open');
 s.update(.1,{x:0,y:-4,speed:4});assert.equal(s.complete,false);
 s.update(1,{x:0,y:-80,speed:4});s.update(.1,{x:0,y:-104,speed:4});assert.equal(s.complete,true);
});
test('general toll lane only accepts action while stopped and needs an entry ticket at exit',()=>{
 const gates=[{id:'in',kind:'entry',x:0,y:0,heading:0},{id:'out',kind:'exit',x:0,y:-100,heading:0}],s=new TollSession(gates,'general');
 s.update(.1,{x:0,y:-94,speed:0},true);assert.equal(s.gates[1].state,'closed');
 s.update(.1,{x:0,y:6,speed:2},true);assert.equal(s.ticket,false);
 s.update(1,{x:0,y:6,speed:0},true);assert.equal(s.ticket,true);s.update(.1,{x:0,y:-5,speed:2});
 s.update(1,{x:0,y:-94,speed:0},true);s.update(.1,{x:0,y:-105,speed:2});assert.equal(s.complete,true);
 s.reset();assert.equal(s.complete,false);assert.equal(s.ticket,false);assert.ok(s.gates.every(g=>g.state==='closed'&&g.opening===0));
 s.update(.1,{x:0,y:-94,speed:0},true);assert.equal(s.gates[1].state,'closed');
});
test('protected turn phases never overlap the opposing axis green or arrow phase',()=>{
 const s={id:'arrow-case',profile:'arrow',axis:0};let arrows=0;
 for(let time=0;time<160;time+=.25){const main=signalPhase(s,0,time),cross=signalPhase(s,Math.PI/2,time),a=signalRightArrow(s,0,time),b=signalRightArrow(s,Math.PI/2,time);if(a)arrows++;assert.ok(!((main==='green'||a)&&(cross==='green'||b)));if(a)assert.equal(main,'red');}
 assert.ok(arrows>0);assert.equal(signalPhase({profile:'flash',axis:0},0,0),'flash-red');assert.equal(signalPhase({profile:'flash',axis:0},Math.PI/2,0),'flash-yellow');
});
test('a toll plaza stays level across a hillside and shares the vehicle support surface',()=>{
 const raw=p=>p.x*.35+p.y*.06,roads=[{points:[{x:0,y:-300},{x:0,y:300}],tags:{highway:'motorway_link'}}],gates=[{x:0,y:0}];
 const graded=courseElevation(raw,roads,gates),surface=groundSurface(graded);
 assert.equal(graded({x:5,y:2}),0);assert.equal(graded({x:-5,y:2}),0);
 const pose=surfacePose(surface.height,{x:0,y:15},0);assert.ok(Math.abs(pose.roll)<.01);assert.ok(Math.abs(pose.pitch)<.01);
 assert.equal(graded({x:400,y:200}),raw({x:400,y:200}));
});

test('extended routes include varied turns and crossing opportunities',()=>{
 for(const c of catalog.courses){
  assert.ok(c.minutes[0]>=5 && c.minutes[1]<=10,c.id);
  if(!c.practice)continue;
  assert.ok(c.distance>=1400&&c.practice.left>=2&&c.practice.right>=2,c.id);
  assert.ok(c.situations.signalCrosswalks&&c.situations.unsignalCrosswalks,c.id);
 }
});

test('E58 has two town districts, both tolls, 220m parallel merge and 60m taper',async()=>{
 const b=await read('../data/courses/e58-express.json'),p=projection(b.origin),roads=courseRoadStore(b,p).roads;
 const ramp=roads.find(r=>r.id==='practice-acceleration').points;
 assert.ok(Math.abs(distance(ramp[0],ramp.at(-3))-220)<.01);
 assert.ok(Math.abs(distance(ramp.at(-3),ramp.at(-1))-60)<.1);
 assert.equal(b.tolls.length,2);
 assert.equal(b.signals.length,4);
 assert.ok(b.scene.elements.filter(e=>e.tags.building).length>30);
 assert.equal(b.route.legs[0].steps.filter(s=>s.maneuver.type==='turn').length,4);
});

test('E58 town stays level across both lanes on steep terrain and rejoins the original surface',async()=>{
 const b=await read('../data/courses/e58-express.json'),p=projection(b.origin),roads=courseRoadStore(b,p).roads;
 const raw=({x,y})=>20+13*Math.sin(x/27)+8*Math.cos(y/37);
 const gates=b.tolls.map(g=>p.toLocal(g.geo)),goal=courseParking(b.parking,p);
 const graded=groundSurface(courseElevation(raw,roads,gates,goal));
 const original=groundSurface(courseElevation(raw,roads.map(r=>({...r,id:'other'})),gates,goal));
 for(const {id,points} of roads){
   if(!id.startsWith('town-'))continue;
   for(let i=1;i<points.length;i++){
     const a=points[i-1],z=points[i],len=distance(a,z);
     const heading=Math.atan2(z.x-a.x,a.y-z.y);
     for(let d=0;d<=len;d+=2)for(const offset of [-3,0,3]){
       const q={x:a.x+(z.x-a.x)*d/len+offset*Math.cos(heading),
                y:a.y+(z.y-a.y)*d/len+offset*Math.sin(heading)};
       if(id.startsWith('town-1-')){
         assert.equal(graded.height(q),original.height(q));
       }else{
         const pose=surfacePose(graded.height,q,heading);
         assert.ok(Math.abs(pose.roll)<.01&&Math.abs(pose.pitch)<.04,id+' at '+d);
       }
     }
   }
 }
 const booth=surfacePose(graded.height,gates[0],b.tolls[0].heading);
 assert.ok(Math.abs(booth.pitch)<.001&&Math.abs(booth.roll)<.001);
});

import {planSigns} from '../road-signs.mjs';
import {TrafficSimulation} from '../simulation.mjs';
test('each course has speed and local-language route signs independent of menu locale',async()=>{
 for(const c of catalog.courses){
   const b=await read('../'+c.bundle),p=projection(b.origin),roads=courseRoadStore(b,p).roads;
   const route=b.route.geometry.coordinates.map(p.toLocal);
   const signs=planSigns({...c,route},roads);
   assert.ok(signs.some(x=>x.kind==='speed'),c.id);
   assert.ok(signs.some(x=>x.kind==='guide'),c.id);
   for(const sign of signs.filter(x=>x.text)){
     assert.ok(c.country==='JP'?/[ぁ-ヿ一-鿿]/.test(sign.text):/[A-Za-z]/.test(sign.text),c.id+' '+sign.text);
   }
 }
});
test('E58 traffic enters at motorway speeds and follows a moving lead car',async()=>{
 const b=await read('../data/courses/e58-express.json'),p=projection(b.origin);
 const roads=courseRoadStore(b,p).roads.filter(r=>r.tags.highway==='motorway');
 const player={...roads[0].points[10],speed:20,heading:0,width:1.8,length:4.6};
 const sim=new TrafficSimulation(roads,[],player,28);
 for(let i=0;i<180;i++)sim.tick(.05,i*.05,player);
 const speeds=sim.cars.map(c=>c.speed*3.6).sort((a,b)=>a-b);
 assert.ok(speeds.length>4);
 assert.ok(speeds[Math.floor(speeds.length/2)]>55,speeds.join(','));
 assert.ok(Math.max(...speeds)<=80);
});

test('E58 carriageways have no zero-length sections or reverse kinks',async()=>{
 const b=await read('../data/courses/e58-express.json'),p=projection(b.origin);
 for(const r of courseRoadStore(b,p).roads.filter(r=>r.tags.highway==='motorway')){
   const angles=r.points.slice(1).map((q,i)=>{
     const a=r.points[i];
     assert.ok(distance(a,q)>.01);
     return Math.atan2(q.y-a.y,q.x-a.x);
   });
   for(let i=1;i<angles.length;i++)assert.ok(Math.cos(angles[i]-angles[i-1])>Math.cos(Math.PI/36));
 }
});
