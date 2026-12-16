import test from 'node:test';
import assert from 'node:assert/strict';
import {FootSpace,sidewalkDetours} from '../pedestrian-space.mjs';
import {laneLayout,dashSpans} from '../road-markings.mjs';
import {LEFT_HAND} from '../drive-input.mjs';
import {stridePose} from '../people-model.mjs';
import {renderRatio} from '../drive-renderer.mjs';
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
