import test from "node:test";
import assert from "node:assert/strict";
import {windshieldPath,turnHint,hudPlacement,turnRibbon} from "../ar-guidance.mjs";
const route=[{x:0,y:25},{x:0,y:25},{x:0,y:0},{x:35,y:0}];
const state={position:{x:-1.45,y:10},heading:0,gear:1,navInfo:{routeIndex:0,toTurn:10,maneuver:{type:"turn",modifier:"right"}}};
test("HUD stays in the left lane on both legs and advances from the vehicle",()=>{
  const points=windshieldPath(route,state);
  assert.equal(points.length,5);
  assert.deepEqual([points[0].x,points[0].y],[-1.45,3]);
  assert.deepEqual([points[2].x,points[2].y],[6,-1.45]);
  assert.equal(turnHint(state.navInfo),"↱  10 m");
  assert.equal(turnHint({...state.navInfo,toTurn:110}),"");
  assert.equal(turnHint({...state.navInfo,maneuver:{modifier:"left"}}),"↰  10 m");
});
test("HUD suppresses misleading or obstructive guidance",()=>{
  for(const change of [{rear:true},{gear:-1},{look:1},{navZoom:true},{intro:true},{navInfo:{...state.navInfo,parking:true}},{position:{x:30,y:10}},{heading:Math.PI}])
    assert.deepEqual(windshieldPath(route,{...state,...change}),[]);
});

test("turn projection tracks the junction and fits between portrait mirrors",()=>{
  for(const aspect of [.44,.79,1,1.78,2.2]){
    const left=hudPlacement({x:-.55,y:0,z:.94},aspect,14);
    const right=hudPlacement({x:.55,y:0,z:.94},aspect,14);
    assert.ok(left.x<0&&right.x>0);
    if(aspect<1.05)assert.ok(right.x+right.size/(2*aspect)<=.161);
  }
  assert.equal(hudPlacement({x:0,y:0,z:2},1,12),null);
});
test("AR ribbon follows grade, and ends in a point on the exit lane",()=>{
  const path=Array.from({length:25},(_,i)=>({x:i*i/48,y:-i}));
  const data=turnRibbon(path,(p,h)=>({toArray:()=>[p.x,h+p.x,p.y]}));
  assert.equal(data.length,24*18);
  assert.ok(data.every(Number.isFinite));
  assert.equal(data.at(-1),-24);
  assert.equal(data.at(-3),12);
  assert.ok(data.at(-2)>12);
});

test("the floating arrow yields to a traffic signal over the intersection",()=>{
  const anchor={x:0,y:0,z:.98},lights=[{x:0,y:.28}];
  assert.ok(Math.abs(hudPlacement(anchor,1.8,18,lights).x)>.05);
  assert.equal(hudPlacement(anchor,.48,18,lights),null);
});

import {laneOffsetFor} from '../ar-guidance.mjs';
test('ETC chevrons follow the centre of a one-lane ramp and move left after the merge',()=>{
 const path=[{x:0,y:0},{x:0,y:-20},{x:0,y:-60}];
 const resolve=laneOffsetFor([1,2].map((lanes,i)=>({points:path.slice(i,i+2),tags:{oneway:'yes',lanes:String(lanes)}})));
 const samples=windshieldPath(path,{...state,position:path[0]},resolve);
 assert.deepEqual(samples.map(p=>p.x),[0,0,0,-1.5,-1.5]);
});
