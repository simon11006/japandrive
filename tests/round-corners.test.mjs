import test from 'node:test';
import assert from 'node:assert/strict';
import {curbCorners,roadJunctions,roadsideSpace} from '../junctions.mjs';
import {TrafficSimulation,distance,wrapAngle} from '../simulation.mjs';
const roads=[{id:'ns',tags:{width:'7'},points:[{x:0,y:150},{x:0,y:0},{x:0,y:-150}]},
  {id:'ew',tags:{width:'7'},points:[{x:-150,y:0},{x:0,y:0},{x:150,y:0}]}];

test('all four curb returns meet both road edges tangentially',()=>{
 const arcs=curbCorners(roadJunctions(roads),roadsideSpace(roads));
 assert.equal(arcs.length,4);
 for(const {at,v,tangent} of arcs){
   for(const i of [0,12]){
     const p=at(i),q=at(i===0?.001:11.999);
     assert.ok(Math.abs(distance(p,v)-tangent)<1e-6);
     assert.ok(Math.abs(Math.min(Math.abs(p.x),Math.abs(p.y))-3.5)<1e-6);
     assert.ok(Math.abs((q.x-p.x)*(v.y-p.y)-(q.y-p.y)*(v.x-p.x))<1e-6);
   }
   assert.ok(distance(at(6),v)>1);
 }
});
test('left turn changes heading gradually through the graph node',()=>{
 const sim=new TrafficSimulation(roads,[],{x:0,y:70},2),car=sim.cars[0];
 const a=sim.graph.edges.find(e=>e.from.y===150&&e.to.y===0),b=a.to.out.find(e=>e.to.x===-150);
 let before;
 for(let i=-100;i<=100;i++){
   Object.assign(car,i<0?{edge:a,next:b,along:a.length+i/10}:{edge:b,previous:a,along:i/10});
   sim.place(car);
   if(before){
     assert.ok(distance(before,car)<.13);
     assert.ok(Math.abs(wrapAngle(car.heading-before.heading))<.025);
   }
   if(!i)assert.ok(Math.abs(car.heading+Math.PI/4)<.01);
   before={...car};
 }
});
import {leftLanePaint} from '../road-markings.mjs';
import {courseRoadStore,TollSession} from '../courses.mjs';
import {projection} from '../map-data.mjs';
import {readFile} from 'node:fs/promises';
test('only dedicated lanes get exclusive paint in the correct direction',()=>{
 const road={points:[{x:0,y:60},{x:0,y:0}],tags:{lanes:'4','turn:lanes:forward':'left;through|through'}};
 assert.equal(leftLanePaint([road]).arrows.length,0);
 road.tags['turn:lanes:forward']='left|through';
 road.tags['turn:lanes:backward']='left|right';
 const {arrows,lines}=leftLanePaint([road]);
 assert.equal(arrows.length,4);assert.ok(lines.length);
 assert.deepEqual(arrows.map(p=>Math.round(p.position.x*2)),[-9,-9,9,9]);
});
test('E58 town traffic crosses its own toll and merges without a U-turn or unlocking player passage',async()=>{
 const b=JSON.parse(await readFile(new URL('../data/courses/e58-express.json',import.meta.url)));
 const proj=projection(b.origin),roads=courseRoadStore(b,proj).roads.filter(r=>r.id!=='practice-exit');
 const start=proj.toLocal(b.route.geometry.coordinates[0]);
 const sim=new TrafficSimulation(roads,[],start,8),car=sim.cars[0];
 const edge=sim.graph.edges.find(e=>e.roadId==='town-0-c'&&e.to.out.some(r=>r.roadId==='practice-entry'));
 Object.assign(car,{edge,along:edge.length-35,next:sim.chooseNext(car,edge),speed:8});
 assert.equal(car.next.roadId,'practice-entry');
 sim.cars=[car];sim.place(car);
 const toll=new TollSession(b.tolls.map(g=>({...g,...proj.toLocal(g.geo)})));
 const gate=toll.gates[0],player={...start,heading:0,length:4,width:2,speed:0};
 let opened=false,blink=false;
 for(let k=0;k<650&&car.edge.roadId!=='e58-main';k++){
   toll.update(.1,player,false,sim.cars);
   if(gate.npcOpening>.86)opened=true;
   if(car.indicator===1)blink=true;
   sim.barriers=gate.npcOpening<.86?[{...gate,barrier:true,length:1,width:6,speed:0}]:[];
   sim.tick(.1,k/10,player);
   if(distance(car,gate)<3)assert.ok(car.speed<=5.56&&gate.npcOpening>=.86);
 }
 assert.ok(opened&&blink);
 assert.equal(car.edge.roadId,'e58-main');
 assert.equal(car.lane,-1.5);
 assert.equal(gate.state,'closed');
 assert.equal(toll.ticket,false);
});
