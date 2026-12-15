import test from "node:test";
import assert from "node:assert/strict";
import {windshieldPath,turnHint} from "../ar-guidance.mjs";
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
