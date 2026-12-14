import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fleet,makeTrafficCar} from '../traffic-model.mjs';
import {viewSettings} from '../driver-view.mjs';
import {projection} from '../map-data.mjs';
import {courseParking,courseRoadStore} from '../courses.mjs';
import {sceneFeatures} from '../scene-features.mjs';
import {parkingNeighbours} from '../parking-detail.mjs';
import {rectanglesOverlap} from '../simulation.mjs';

for(const kind of Object.keys(fleet))test(kind+' has finite geometry, grounded tyres and separate brake lenses',()=>{
 const car=makeTrafficCar(kind);
 let min=Infinity;
 for(const m of car.children){
  for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
  m.geometry.computeBoundingBox();min=Math.min(min,m.geometry.boundingBox.min.y);
 }
 assert.ok(Math.abs(min)<.002);
 const brake=car.children.find(m=>car.userData.lamps.includes(m.material));
 assert.ok(brake.geometry.boundingBox.max.z>=fleet[kind][0]/2);
 assert.ok(car.children.length<=5);
});
test('quality persists including zero, older saves default to standard',()=>{
 for(const quality of [0,1,2])assert.equal(viewSettings(JSON.parse(JSON.stringify(viewSettings({quality})))).quality,quality);
 assert.equal(viewSettings({fov:75}).quality,1);
});
const read=async file=>JSON.parse(await readFile(new URL('../'+file,import.meta.url),'utf8'));
test('parked cars leave the target, neighbouring cars and approach clear',async()=>{
 let count=0;
 for(const c of (await read('data/driving-courses.json')).courses){
  const b=await read(c.bundle),p=projection(b.origin),g=courseParking(b.parking,p);
  const spaces=parkingNeighbours(g,courseRoadStore(b,p).roads,sceneFeatures(b.scene,p),b.route.geometry.coordinates.map(p.toLocal));
  const cars=spaces.map(s=>s.car).filter(Boolean);
  for(const [i,car] of cars.entries()){
   count++;
   assert.ok(!rectanglesOverlap(car,car,{...g.center,heading:g.heading},g),c.id);
   for(const other of cars.slice(i+1))assert.ok(!rectanglesOverlap(car,car,other,other),c.id);
   assert.ok(!rectanglesOverlap(car,car,{...g.entry,heading:g.heading},{width:2.5,length:6}),c.id);
  }
 }
 assert.ok(count>20);
});
