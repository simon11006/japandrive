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
  m.geometry.computeBoundingBox();min=Math.min(min,m.position.y+m.geometry.boundingBox.min.y);
 }
 assert.ok(Math.abs(min)<.002);
 const brake=car.children.find(m=>car.userData.lamps.includes(m.material));
 // The tail wraps inwards at both corners. Check the actual skin behind
 // each lens rather than requiring a lamp to stick past the bumper centre.
 const paint=car.children.find(m=>m.material===car.userData.body);
 const p=brake.geometry.attributes.position;
 for(const s of [-1,1]){
   const i=Array.from({length:p.count},(_,j)=>j).find(j=>p.getX(j)*s>.42&&p.getZ(j)>fleet[kind][0]/2-.2);
   assert.notEqual(i,undefined,kind+' has a rear lamp on each side');
   const ray=new T.Raycaster(new T.Vector3().fromBufferAttribute(p,i),new T.Vector3(0,0,-1));
   const hit=ray.intersectObject(paint)[0];
   assert.ok(hit&&hit.distance>0&&hit.distance<.05,kind+' lens follows the bumper');
 }
 assert.equal(car.children.filter(m=>m.material===car.userData.indicator).length,1);
 const axles=car.children.filter(m=>m.userData.rollingRadius);
 assert.equal(axles.length,2);
 assert.equal(axles[0].geometry,axles[1].geometry);
 assert.ok(axles[0].position.z<0&&axles[1].position.z>0);
 assert.ok(car.children.length<=7);
});
test('street noses keep distinct front signals seated on both sides at both detail levels',()=>{
 const signatures=new Set();
 for(const kind of Object.keys(fleet)){
   const car=makeTrafficCar(kind);
   const body=car.children.find(m=>m.material===car.userData.body);
   const trim=car.children.find(m=>m.material.vertexColors&&!m.userData.rollingRadius&&m.material!==car.userData.glass);
   const positions=car.children.find(m=>m.material===car.userData.indicator).geometry.attributes.position;
   const lens=new T.Box3();
   for(let i=0;i<positions.count;i++){
     if(positions.getZ(i)<0)lens.expandByPoint(new T.Vector3().fromBufferAttribute(positions,i));
   }
   assert.ok(!lens.isEmpty(),kind+' has front flashers');
   const center=lens.getCenter(new T.Vector3());
   assert.ok(center.x>fleet[kind][1]*.25,kind+' lamp is outboard');
   signatures.add([center.y,lens.max.x-lens.min.x,lens.max.y-lens.min.y].map(n=>n.toFixed(2)).join('/'));
   for(const far of [false,true]){
     for(const {geometry:g} of [trim,body]){
       const n=g.userData.nearCount;
       g.setDrawRange(far?n:0,far?g.index.count-n:n);
     }
     for(const side of [-1,1]){
       const ray=new T.Raycaster(new T.Vector3(side*center.x,center.y,center.z-.1),new T.Vector3(0,0,1));
       const skin=ray.intersectObject(body)[0],cover=ray.intersectObject(trim)[0];
       assert.ok(skin&&cover&&cover.distance<skin.distance,kind+' visible indicator housing');
       assert.ok(Math.abs(cover.distance-.1)<.019,kind+' live flasher aligned with lens');
     }
   }
 }
 assert.equal(signatures.size,Object.keys(fleet).length);
});
test('rear lamps remain distinct, visible and seated on the tailgate at both levels of detail',()=>{
 const outlines=new Set();
 for(const [kind,[length,width]] of Object.entries(fleet)){
   const car=makeTrafficCar(kind);
   const body=car.children.find(m=>m.material===car.userData.body);
   const trim=car.children.find(m=>m.material.vertexColors&&!m.userData.rollingRadius&&m.material!==car.userData.glass);
   const brake=car.children.find(m=>car.userData.lamps.includes(m.material));
   const indicator=car.children.find(m=>m.material===car.userData.indicator);
   const bounds=mesh=>{
     const pos=mesh.geometry.attributes.position,box=new T.Box3();
     for(let i=0;i<pos.count;i++){
       if(pos.getZ(i)>length/2-.25&&pos.getX(i)>width*.15)box.expandByPoint(new T.Vector3().fromBufferAttribute(pos,i));
     }
     assert.ok(!box.isEmpty(),kind+' has rear light geometry');
     return box;
   };
   const lamp=bounds(brake),flash=bounds(indicator).getCenter(new T.Vector3());
   outlines.add([lamp.min.x,lamp.max.x,lamp.min.y,lamp.max.y].map(x=>x.toFixed(2)).join('/'));
   for(const far of [false,true]){
     for(const {geometry:g} of [trim,body,brake]){
       const n=g.userData.nearCount;
       g.setDrawRange(far?n:0,far?g.index.count-n:n);
     }
     for(const side of [-1,1]){
       const ray=new T.Raycaster(new T.Vector3(side*flash.x,flash.y,flash.z+.1),new T.Vector3(0,0,-1));
       const lens=ray.intersectObject(trim)[0],skin=ray.intersectObject(body)[0];
       assert.ok(lens&&skin&&lens.distance<skin.distance&&Math.abs(lens.distance-.1)<.018,kind+' visible signal lens');
       const pos=brake.geometry.attributes.position;
       const i=Array.from({length:pos.count},(_,j)=>j).find(j=>pos.getX(j)*side>width*.2&&pos.getZ(j)>length/2-.25);
       ray.ray.origin.fromBufferAttribute(pos,i).z+=.1;
       const cover=ray.intersectObject(trim)[0];
       assert.ok(cover&&cover.distance>.099&&cover.distance<.13,kind+' brake light clears the surrounding trim');
     }
   }
 }
 assert.equal(outlines.size,Object.keys(fleet).length);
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

import {DriveRenderer} from '../drive-renderer.mjs';
import {WheelTravel} from '../wheel-travel.mjs';
import {makeRaceBody} from '../vehicle-body.mjs';
import {makeCarModel} from '../car-model.mjs';
import * as T from '../vendor/three.module.js';

test('street traffic has stock trim, mirrored flashers and independent near/far batches',()=>{
 const renderer=Object.assign(Object.create(DriveRenderer.prototype),{
   travel:new WheelTravel(),trafficBatches:new Map(),trafficGroup:new T.Group(),quality:1,
   signalHeads:[],contact:null,base:{x:0,y:0},elevation:()=>0,course:{country:'JP'}
 });
 const [length,width]=fleet.hatch;
 const group=[-1,0,1].map((indicator,id)=>({
   id,model:'hatch',x:0,y:id*80,length,width,indicator,braking:id===0,parked:id===1,
   color:['#ee0000','#00bb00','#0000ff'][id],heading:0
 }));
 renderer.syncTraffic(group,0,{x:0,y:0});
 const parts=renderer.trafficBatches.get('hatch');
 assert.ok(!parts.some(p=>p.aero||p.mesh.geometry.hasAttribute('klNumber')));
 const signal=parts.find(p=>p.indicator).mesh;
 assert.equal(signal.count,2);
 assert.deepEqual(Array.from(signal.geometry.attributes.turnSide.array.slice(0,2)),[-1,1]);
 const {mesh,farMesh}=parts.find(p=>p.paint);
 assert.equal(mesh.count,1);
 assert.equal(farMesh.count,2);
 assert.equal(mesh.geometry.attributes.position,farMesh.geometry.attributes.position);
 assert.ok(farMesh.geometry.drawRange.count<mesh.geometry.drawRange.count*.5);
 for(const [target,i,car] of [[mesh,0,group[0]],[farMesh,0,group[1]],[farMesh,1,group[2]]]){
   const c=new T.Color(),m=new T.Matrix4();
   target.getColorAt(i,c);
   target.getMatrixAt(i,m);
   assert.equal(c.getHex(),new T.Color(car.color).getHex());
   assert.equal(m.elements[14],car.y);
 }
 const lamps=parts.find(p=>p.brake).mesh;
 const lit=new T.Color(),unlit=new T.Color();
 lamps.getColorAt(0,lit);
 lamps.getColorAt(1,unlit);
 assert.ok(lit.r>unlit.r);
 renderer.syncTraffic(group,.4,{x:0,y:160});
 assert.equal(signal.count,0);
 const c=new T.Color();
 mesh.getColorAt(0,c);
 assert.equal(c.getHex(),0x0000ff);
 renderer.syncTraffic([],1,{x:0,y:0});
 assert.ok(parts.every(p=>!p.mesh.count&&!p.farMesh?.count));
});

test('street and race side glass is divided into matching left and right panes and the sill survives distance changes',()=>{
 const panes={coupe:2,hatch:2,wagon:3,pickup:2,sedan:3,van:3,kei:3,suv:3,truck:1};
 for(const [kind,[length,width,height,belt]] of Object.entries(fleet)){
   for(const car of [makeTrafficCar(kind),makeRaceBody(kind)]){
     const glass=car.children.find(c=>c.material===car.userData.glass);
     const body=car.children.find(c=>c.material===car.userData.body);
     for(const far of [false,true]){
       for(const {geometry:g} of [glass,body]){
         const n=g.userData.nearCount;
         g.setDrawRange(far?n:0,far?g.index.count-n:n);
       }
       for(const s of [-1,1]){
         const ray=new T.Raycaster(new T.Vector3(s*width,(height+belt-.06)/2,0),new T.Vector3(-s,0,0));
         let count=0,previous=false;
         for(let z=-length/2;z<length/2;z+=.018){
           ray.ray.origin.z=z;
           const hit=ray.intersectObject(glass)[0];
           const side=!!hit&&Math.abs(hit.face.normal.x)>.65;
           if(side&&!previous)count++;
           previous=side;
         }
         assert.equal(count,panes[kind],kind+' side windows at '+(far?'distance':'close range'));
         ray.ray.origin.set(s*width,.215,0);
         assert.ok(ray.intersectObject(body).length,kind+' has no gap below the doors');
       }
     }
   }
 }
});

test('race rear brake cores are visible outside both sides of the number panel',()=>{
 for(const kind of Object.keys(fleet)){
   const car=makeRaceBody(kind);
   const lamps=car.children.find(c=>car.userData.lamps.includes(c.material));
   const p=lamps.geometry.attributes.position;
   for(const side of [-1,1]){
     let visible=false;
     for(let i=0;i<p.count && !visible;i++){
       if(side*p.getX(i)<.4)continue;
       const ray=new T.Raycaster(new T.Vector3(p.getX(i)-side*.001,p.getY(i)+.001,4),new T.Vector3(0,0,-1));
       visible=ray.intersectObject(car,true)[0]?.object===lamps;
     }
     assert.ok(visible,kind+' brake lights on side '+side);
   }
 }
});

test('street wheel spokes reach the outer rim, and kei plates follow the region',()=>{
 for(const kind of Object.keys(fleet)){
   const car=makeTrafficCar(kind);
   const axle=car.children.find(c=>c.userData.rollingRadius);
   const p=axle.geometry.attributes.position;
   const radius=axle.userData.rollingRadius;
   for(let i=0;i<p.count;i++){
     assert.ok(Math.abs(p.getX(i))>fleet[kind][1]/2-.23,kind+' has no misplaced central wheel parts');
     assert.ok(Math.hypot(p.getY(i),p.getZ(i))<radius+.001);
   }
 }
 const yellow=new T.Color('#f6c731');
 function yellowPlate(japan){
   const car=makeTrafficCar('kei','#ffffff',japan);
   const c=car.children.find(m=>m.material.vertexColors&&!m.userData.rollingRadius&&m.material!==car.userData.glass);
   const rgb=c.geometry.attributes.color;
   const ends=new Set();
   for(let i=0;i<rgb.count;i++){
     if(new T.Color().fromBufferAttribute(rgb,i).getHex()===yellow.getHex())
       ends.add(Math.sign(c.geometry.attributes.position.getZ(i)));
   }
   return ends.size;
 }
 assert.equal(yellowPlate(true),2);
 assert.equal(yellowPlate(false),0);
});

test('race bodies keep grounded wheels, valid close and distant indices, glass and brake lamps',()=>{
 for(const kind of Object.keys(fleet)){
   const car=makeRaceBody(kind),[length,width]=fleet[kind];
   const axles=car.children.filter(m=>m.userData.rollingRadius);
   assert.equal(axles.length,2);
   assert.equal(axles[0].geometry,axles[1].geometry);
   assert.ok(car.children.length<=7,'share panels by finish');
   assert.ok(car.children.some(m=>m.material===car.userData.glass));
   assert.ok(car.children.some(m=>car.userData.lamps.includes(m.material)));
   let full=0,far=0;
   for(const mesh of car.children){
     const geo=mesh.geometry,positions=geo.attributes.position.count;
     for(const attr of Object.values(geo.attributes)){
       assert.equal(attr.count,positions);
       assert.ok(attr.array.every(Number.isFinite),kind);
     }
     assert.ok(geo.index.array.every(i=>i<positions));
     assert.equal(geo.userData.nearCount%3,0);
     assert.equal(geo.index.count%3,0);
     full+=geo.userData.nearCount;
     far+=geo.index.count-geo.userData.nearCount;
     geo.computeBoundingBox();
     const bounds=geo.boundingBox.clone().translate(mesh.position);
     assert.ok(bounds.min.z>=-length/2-.07&&bounds.max.z<=length/2+.07,kind);
     assert.ok(bounds.min.x>=-width/2-.25&&bounds.max.x<=width/2+.25,kind);
     if(mesh.userData.rollingRadius)assert.ok(Math.abs(bounds.min.y)<.001,kind);
   }
   assert.ok(far>0&&far<full*.55);
 }
});

test('race detail follows the closest car of each kind and retains wheel spin and brake response',()=>{
 const renderer=Object.assign(Object.create(DriveRenderer.prototype),{
   travel:new WheelTravel(),trafficBatches:new Map(),trafficGroup:new T.Group(),quality:1,
   signalHeads:[],contact:null,base:{x:0,y:0},elevation:()=>0,course:{race:true}
 });
 const [length,width]=fleet.coupe;
 const car={model:'coupe',length,width,x:0,heading:0,color:'#ff4200',id:0,y:0};
 const step=(t,y,eye,braking)=>{
   renderer.travel.beginFrame();
   renderer.syncTraffic([{...car,y,braking},{...car,y:130,id:1}],t,{x:0,y:eye});
 };
 step(0,0,0,false);
 const parts=renderer.trafficBatches.get('coupe');
 const body=parts.find(p=>p.paint).mesh.geometry;
 const lamp=parts.find(p=>p.brake).mesh;
 const axle=parts.find(p=>p.radius);
 assert.equal(body.drawRange.start,0);
 step(.05,-.37,-90,true);
 assert.equal(body.drawRange.start,body.userData.nearCount);
 assert.equal(body.drawRange.count+body.drawRange.start,body.index.count);
 const pose=new T.Matrix4(),lit=new T.Color(),dim=new T.Color();
 lamp.getColorAt(0,lit);
 lamp.getColorAt(1,dim);
 assert.ok(lit.r>dim.r);
 axle.mesh.getMatrixAt(0,pose);
 assert.ok(Math.abs(pose.elements[5]-Math.cos(.37/axle.radius))<1e-5);
 step(.1,-.74,130,false);
 assert.equal(body.drawRange.start,0);
 assert.equal(body.drawRange.count,body.userData.nearCount);
});

test('race plates face outwards and keep the door number when grid order changes',()=>{
 const renderer=Object.assign(Object.create(DriveRenderer.prototype),{
   travel:new WheelTravel(),trafficBatches:new Map(),trafficGroup:new T.Group(),
   signalHeads:[],contact:null,base:{x:0,y:0},elevation:()=>0,course:{race:true}
 });
 const cars=Object.entries(fleet).flatMap(([model,[length,width]])=>
   [0,18,3].map(id=>({model,length,width,id,oncoming:id===3,color:'#fff',x:0,y:id*10,heading:0})));
 for(const t of [0,1]){
   renderer.syncTraffic(t?cars.reverse():cars,t);
   for(const parts of renderer.trafficBatches.values()){
     const numbered=parts.filter(p=>p.mesh.geometry.hasAttribute('klNumber'));
     assert.equal(numbered.length,2);
     const kit=parts.find(p=>p.aero).mesh;
     assert.equal(kit.count,2,'Oncoming cars keep their street trim');
     assert.ok(kit.geometry.attributes.position.array.every(Number.isFinite));
     for(const part of numbered)
       assert.deepEqual([...part.mesh.geometry.attributes.klNumber.array.slice(0,3)],t?[0,19,1]:[1,19,0]);
     const {position,uv}=numbered.find(p=>!p.paint).mesh.geometry.attributes;
     for(const i of [0,6]){
       const side=i?1:-1;
       assert.ok(position.getZ(i)*side>0);
       const height=position.getY(i+2)-position.getY(i);
       assert.ok(height<.25 && height>.2,'number stays within bumper band');
       if(i)assert.ok(position.getY(i+2)<.67,'clear of the coupe lamp bar');
       assert.ok((position.getX(i+1)-position.getX(i))*side>0);
       assert.ok(uv.getX(i)<uv.getX(i+1));
     }
   }
 }
});

test('only racing variants get a complete aero kit and low-profile number panels',()=>{
 for(const id of ['prius','alphard','i30','trail']){
   const road=makeCarModel(id),race=makeCarModel(id,undefined,true);
   for(const car of [road,race]){
     const calipers=car.children.filter(c=>c.name==='brake-caliper');
     assert.equal(calipers.length,4,'calipers remain fixed to the chassis');
     for(const wheel of car.userData.wheels){
       const spokes=wheel.getObjectByName('forged-spokes-'+id);
       assert.ok(spokes?.isInstancedMesh && spokes.count>=6);
       assert.ok(spokes.instanceMatrix.array.every(Number.isFinite));
     }
   }
   assert.equal(road.getObjectByName('race-aero'),undefined);
   const kit=race.getObjectByName('race-aero');
   kit.geometry.computeBoundingBox();
   assert.ok(kit.geometry.boundingBox.min.y>.1);
   assert.ok(Number.isFinite(kit.geometry.boundingBox.max.y));
   const ends=race.children.filter(c=>c.name==='display-plate');
   assert.equal(ends.length,2);
   for(const end of ends)assert.ok(end.geometry.parameters.width/end.geometry.parameters.height>3);
 }
});

test('all street wheel designs follow distance travelled on both axles, near and far',()=>{
 const renderer=Object.assign(Object.create(DriveRenderer.prototype),{
   travel:new WheelTravel(),trafficBatches:new Map(),trafficGroup:new T.Group(),quality:1,
   signalHeads:[],contact:null,base:{x:0,y:0},elevation:()=>0,course:{country:'JP'}
 });
 renderer.externalCar=new T.Group();
 const frame=(t,d)=>{
   const position={x:0,y:0};
   renderer.syncWheels({position,heading:0,time:t});
   renderer.syncTraffic(Object.entries(fleet).map(([model,[length,width]],id)=>({
     model,length,width,id,x:0,y:-d,heading:0,color:'#eff2ff'
   })),t,position);
 };
 frame(0,0);
 for(const [t,d] of [[.025,.28],[1,42],[1.1,42]]){
   frame(t,d);
   for(const kind of Object.keys(fleet)){
     const axles=renderer.trafficBatches.get(kind).filter(p=>p.radius);
     assert.equal(axles.length,2);
     for(const p of axles){
       const mesh=d>36?p.farMesh:p.mesh;
       assert.equal(mesh.count,1);
       const m=new T.Matrix4();
       mesh.getMatrixAt(0,m);
       assert.ok(Math.abs(m.elements[5]-Math.cos(d/p.radius))<1e-5,kind);
       assert.ok(Math.abs(m.elements[9]-Math.sin(d/p.radius))<1e-5,kind);
     }
   }
 }
});

test('wheel transforms roll with signed travel and stay fixed on parked cars and during pauses',()=>{
 const renderer=Object.assign(Object.create(DriveRenderer.prototype),{
   travel:new WheelTravel(),trafficBatches:new Map(),trafficGroup:new T.Group(),
   signalHeads:[],contact:null,base:{x:0,y:0},elevation:()=>0,externalCar:makeCarModel('trail')
 });
 const car={model:'truck',color:'#ffffff',length:4.9,width:1.85,x:0,heading:0};
 const frame=(time,d)=>{
   renderer.syncWheels({time,position:{x:0,y:-d},heading:0,steer:.07});
   renderer.syncTraffic([{...car,id:1,y:-d},{...car,id:2,y:d,heading:Math.PI},
     {...car,id:3,y:0,parked:true},{...car,id:4,y:-2*d}],time);
 };
 const check=distance=>{
   const parts=renderer.trafficBatches.get('truck').filter(p=>p.radius);
   assert.equal(parts.length,2);
   for(const p of parts)for(const [i,travel] of [distance,distance,0,2*distance].entries()){
     const matrix=new T.Matrix4();p.mesh.getMatrixAt(i,matrix);
     assert.ok(Math.abs(matrix.elements[5]-Math.cos(travel/p.radius))<1e-5);
     assert.ok(Math.abs(matrix.elements[9]-Math.sin(travel/p.radius))<1e-5);
   }
   for(const wheel of renderer.externalCar.userData.wheels){
     assert.ok(Math.abs(wheel.rotation.x+distance/wheel.position.y)<1e-6);
     assert.equal(wheel.rotation.y,wheel.position.z<0?-.07:0);
   }
 };
 frame(0,0);frame(.05,.31);check(.31);
 frame(.1,.31);check(.31);
 frame(.15,.14);check(.14);
 frame(.2,100);check(.14);
});
