import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {practiceSurface,surfacePose} from '../road-surface.mjs';
import {TrafficSimulation} from '../simulation.mjs';
import {projection} from '../map-data.mjs';
import {courseRoadStore} from '../courses.mjs';

test('street deck removes hillside crossfall while keeping the climb at different bearings',()=>{
 for(const heading of [0,.3,1,1.5]){
   const a=Math.sin(heading),b=Math.cos(heading),pt=t=>({x:t*a,y:-t*b});
   const roads=[{points:[pt(-300),pt(300)],tags:{width:'7'}}];
   const deck=practiceSurface(({x,y})=>.04*(x*a-y*b)+.16*(x*b+y*a),roads);
   assert.ok(Math.abs(deck.height(pt(250))-deck.height(pt(-250))-20)<.8);
   for(let d=-245;d<=245;d+=2){
     const pose=surfacePose(deck.profile,pt(d),heading);
     assert.ok(Math.abs(pose.roll)<.002);
     assert.ok(pose.pitch>0);
   }
   for(const v of deck.drape([pt(-30),pt(30),{x:2,y:3}],.12))
     assert.ok(Math.abs(deck.height(v)+.12-v.height)<1e-6);
 }
});

test('E58 does not generate cars halfway up a ramp or route them into the goal bay',async()=>{
 const b=JSON.parse(await readFile(new URL('../data/courses/e58-express.json',import.meta.url)));
 const roads=courseRoadStore(b,projection(b.origin)).roads.filter(r=>r.id!=='practice-exit');
 const ramp=roads.find(r=>r.id==='practice-entry').points;
 const sim=new TrafficSimulation(roads,[],ramp[0],80);
 assert.ok(sim.cars.length>0);
 assert.ok(sim.cars.every(c=>c.edge.highway!=='motorway_link'));
 const goal=roads.find(r=>r.id==='town-1-c').points.at(-1);
 assert.ok(sim.graph.edges.every(e=>Math.hypot(e.to.x-goal.x,e.to.y-goal.y)>1));
 const car=sim.cars[0];
 car.edge=sim.graph.edges.find(e=>e.roadId==='practice-entry');car.along=20;sim.place(car);
 sim.recenter(roads,{x:car.x+230,y:car.y});
 assert.ok(sim.cars.includes(car));
});
