import test from 'node:test';
import assert from 'node:assert/strict';
import {trafficCue,TrafficSimulation} from '../simulation.mjs';
test('approach coaching distinguishes a braking lead, crossing and receding traffic',()=>{
 const player={x:0,y:0,speed:8,heading:0,length:4};
 const approaching={...player,x:3,y:-28,heading:Math.PI};
 assert.equal(trafficCue(player,[approaching],true),'oncoming');
 assert.equal(trafficCue(player,[approaching],false),null);
 const lead={...player,y:-16,braking:true,speed:3};
 assert.equal(trafficCue(player,[lead]),'brake');
 assert.equal(trafficCue(player,[{...lead,x:3}]),null);
 for(const side of [-1,1]){
   const crossing={...player,x:side*16,y:-16,heading:-side*Math.PI/2};
   assert.equal(trafficCue(player,[crossing]),side>0?'right':'left');
   assert.equal(trafficCue(player,[{...crossing,heading:-crossing.heading}]),null);
 }
});
test('a sparse traffic setting still populates distant sections of longer courses',()=>{
 const roads=Array.from({length:30},(_,i)=>({id:String(i),tags:{highway:'residential'},points:[{x:i*25,y:0},{x:i*25,y:75}]}));
 const traffic=new TrafficSimulation(roads,[],{x:0,y:0},8);
 traffic.recenter(roads,{x:400,y:0});
 assert.equal(traffic.cars.length,8);
 assert.ok(traffic.cars.every(c=>Math.hypot(c.x-400,c.y)>100));
});
