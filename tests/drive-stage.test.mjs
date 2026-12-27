import test from 'node:test';
import assert from 'node:assert/strict';
import {FootSpace,sidewalkDetours} from '../pedestrian-space.mjs';
import {laneLayout,dashSpans} from '../road-markings.mjs';
import {LEFT_HAND} from '../drive-input.mjs';
import {stridePose} from '../people-model.mjs';
import {renderRatio,mirrorDue,DriveRenderer} from '../drive-renderer.mjs';
import {Group,Mesh,BufferGeometry} from '../vendor/three.module.js';
test('rear views refresh at their original cadence without a triple render spike',()=>{
 for(const interval of [3,4,6]){
   const mirrors=[0,1,2],seen=[];
   assert.ok(mirrors.every(i=>mirrorDue(0,interval,i,3)));
   for(let f=1;f<=interval;f++){
     const due=mirrors.filter(i=>mirrorDue(f,interval,i,3));
     assert.ok(due.length<=1);
     seen.push(...due);
   }
   assert.deepEqual(seen.sort(),mirrors);
 }
});
test('a 400 m terrain shift keeps the old view covered and reuses 56 of 64 tiles',()=>{
 const r=Object.create(DriveRenderer.prototype);
 let built=0,disposed=0;
 r.terrainTiles=new Map();
 r.terrainGroup=new Group();
 r.terrainTile=()=>{
   const geometry=new BufferGeometry();
   geometry.addEventListener('dispose',()=>disposed++);
   built++;
   return new Mesh(geometry);
 };
 r.setTerrain({x:0,y:0});
 const next=r.buildTiles({x:0,y:-400});
 assert.equal(built,64);
 while(!next.next().done){
   assert.equal(r.terrainGroup.children.length,64);
   assert.equal(disposed,0);
 }
 assert.equal(r.terrainGroup.children.length,64);
 assert.equal(built,72);
 assert.equal(disposed,8);
});
test('left hand controls share a row without steering conflicts',()=>{
  assert.deepEqual(['Z','X','C','V'].map(k=>LEFT_HAND['Key'+k]),['left','right','shift','park']);
  assert.equal(LEFT_HAND.KeyD,undefined);
});
test('lane divider follows asymmetric lanes and respects one-way streets',()=>{
  const tags={width:9,lanes:3,'lanes:forward':2};
  const layout=laneLayout(tags);
  assert.ok(Math.abs(layout.center.offset+1.5)<1e-6);
  assert.equal(layout.separators.length,1);
  assert.equal(laneLayout({...tags,oneway:'yes'}).center,null);
  assert.equal(laneLayout({...tags,overtaking:'no'},'NZ').center.yellow,true);
  assert.equal(laneLayout(tags,'AU').center.double,true);
  assert.deepEqual(dashSpans(2,7,6,3),[[0,1],[4,7]]);
});
test('a walking route remains connected and clears the entire pole',()=>{
  const space=new FootSpace();
  space.insert({x:0,y:10},.22);
  const paths=sidewalkDetours([[{x:0,y:0},{x:0,y:20,low:-1,high:1}]],space,()=>true);
  assert.equal(paths.length,1);
  assert.equal(paths[0].at(-1).y,20);
  paths[0].slice(1).forEach((p,i)=>assert.ok(space.clear(paths[0][i],p)));
});
test('a foot remains planted at every stride phase',()=>{
  for(let i=0;i<140;i++)assert.equal(Math.min(...stridePose(i/100).feet.map(f=>f.y)),.079);
});
test('resolution on large displays remains bounded',()=>{
  for(let i=0;i<3;i++) assert.ok(renderRatio(i,7680,4320,3)*7680<=4096);
});
