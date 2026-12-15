import test from "node:test";
import assert from "node:assert/strict";
import {sidewalkIndex,sidewalkWidth} from "../sidewalks.mjs";
import {sceneFeatures} from "../scene-features.mjs";
test("two-node sidewalk is recognized only on its matching street side",()=>{
  const scene=sceneFeatures({elements:[{tags:{footway:"sidewalk"},geometry:[{lon:-4,lat:0},{lon:-4,lat:20}]}]},
    {toLocal:([x,y])=>({x,y})});
  const lookup=sidewalkIndex(scene);
  assert.ok(lookup({x:-3,y:5},-1,0)>1);
  assert.equal(lookup({x:-3,y:5},1,0),0);
  assert.equal(lookup({x:-3,y:5},0,1),0);
});
test("side-specific map data overrides inferred pavement, motorways stay clear",()=>{
  const tags={highway:"residential",sidewalk:"left",width:4};
  assert.equal(sidewalkWidth(tags,-1,2,true,true),0);
  assert.ok(sidewalkWidth(tags,1,0,false,false)>0);
  assert.equal(sidewalkWidth({highway:"motorway"},1,2,true,true),0);
  assert.equal(sidewalkWidth({highway:"primary",sidewalk:"no"},1,0,true,false),0);
  assert.ok(sidewalkWidth({highway:"primary",width:5.5},1,0,true,false)>0);
});
