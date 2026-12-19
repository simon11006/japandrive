import test from "node:test";
import assert from "node:assert/strict";
import {
  DrivingInput,
  bindDriveAction,
  readDrivingControls,
} from "../drive-input.mjs";
import { VEHICLES, integrateVehicle, selectGear } from "../vehicles.mjs";

test("arrow steering works together with acceleration and braking on all four cars",()=>{
 for(const car of VEHICLES)for(const direction of ["ArrowLeft","ArrowRight"]){
  const input=new DrivingInput();
  let state={x:0,y:0,heading:0,steer:0,speed:0,gear:1};
  const hold=frames=>{for(let i=0;i<frames;i++)state=integrateVehicle(state,readDrivingControls(input),car,1/60);};
  input.add("ArrowUp");hold(120);assert.ok(state.speed>0);
  input.add(direction);hold(45);
  assert.equal(Math.sign(state.x),direction==="ArrowLeft"?-1:1);
  input.clear();input.add("ArrowDown");hold(180);assert.equal(state.speed,0);
 }
});
test("each finger and keyboard key retains its own brake/steer input", () => {
  const input = new DrivingInput();
  input.press(11, "KeyS");
  input.press(12, "KeyA");
  input.press(13, "KeyS");
  input.release(12);
  assert.ok(input.has("KeyS"));
  assert.equal(input.has("KeyA"), false);
  input.release(11);
  assert.ok(input.has("KeyS"));
  input.add("KeyS");
  input.release(13);
  assert.ok(input.has("KeyS"));
  input.delete("KeyS");
  assert.equal(input.has("KeyS"), false);
  input.press(14, "KeyW");
  input.clear();
  assert.equal(input.has("KeyW"), false);
});
test("up accelerates and down brakes in both gears without changing direction or steering", () => {
  for (const gear of [1, -1]) {
    const input = new DrivingInput();
    input.add("ArrowUp");
    let state = { x: 0, y: 0, heading: 0, steer: 0, speed: 0, gear };
    for (let i = 0; i < 120; i++)
      state = integrateVehicle(
        state,
        readDrivingControls(input),
        VEHICLES[0],
        1 / 60,
      );
    assert.ok(state.speed > 0);
    assert.equal(Math.sign(state.y), -gear);
    assert.equal(state.steer, 0);
    input.delete("ArrowUp");
    input.add("ArrowDown");
    for (let i = 0; i < 180; i++)
      state = integrateVehicle(
        state,
        readDrivingControls(input),
        VEHICLES[0],
        1 / 60,
      );
    assert.equal(state.speed, 0);
    assert.equal(state.gear, gear);
    assert.equal(state.steer, 0);
  }
  const input = new DrivingInput();
  input.add("KeyD");
  assert.equal(readDrivingControls(input).steer, 1);
  assert.equal(readDrivingControls(input).gas, false);
  input.add("ArrowDown");
  input.add("KeyS");
  input.delete("ArrowDown");
  assert.ok(readDrivingControls(input).brake);
});
test("a second touch changes gear immediately without requiring a compatibility click", () => {
  const button = new EventTarget(),
    input = new DrivingInput();
  input.press(41, "KeyS");
  let changes = 0;
  let state = {
    x: 0,
    y: 0,
    heading: 0,
    steer: 0,
    speed: 0,
    gear: 1,
    parkingBrake: false,
  };
  bindDriveAction(button, () => {
    const change = selectGear(state, -state.gear, input.has("KeyS"));
    assert.ok(change.ok);
    state = change.state;
    changes++;
  });
  const down = new Event("pointerdown", { cancelable: true });
  Object.assign(down, {
    pointerId: 42,
    pointerType: "touch",
    isPrimary: false,
    button: 0,
  });
  button.dispatchEvent(down);
  assert.equal(state.gear, -1);
  assert.ok(input.has("KeyS"));
  assert.equal(changes, 1);
  assert.ok(down.defaultPrevented);
  const click = new Event("click");
  Object.assign(click, { detail: 1 });
  button.dispatchEvent(click);
  assert.equal(changes, 1, "no duplicate shift from compatibility click");
  for (let i = 0; i < 120; i++)
    state = integrateVehicle(
      state,
      { creep: true, brake: input.has("KeyS") },
      VEHICLES[0],
      1 / 60,
    );
  assert.equal(state.speed, 0);
  assert.equal(state.y, 0);
  input.release(41);
  for (let i = 0; i < 120; i++)
    state = integrateVehicle(state, { creep: true }, VEHICLES[0], 1 / 60);
  assert.ok(state.y > 0, "releases into reverse, never forward");
  const accessible = new Event("click");
  Object.assign(accessible, { detail: 0 });
  input.add("KeyS");
  state.speed = 0;
  button.dispatchEvent(accessible);
  assert.equal(state.gear, 1);
});
test("shifting requires a stopped vehicle and held brake or parking brake", () => {
  assert.equal(selectGear({ speed: 3, gear: 1 }, -1, true).reason, "moving");
  assert.equal(selectGear({ speed: 0, gear: 1 }, -1, false).reason, "brake");
  assert.ok(
    selectGear({ speed: 0, gear: 1, parkingBrake: true }, -1, false).ok,
  );
  for (const car of VEHICLES) {
    let s = { x: 0, y: 0, heading: 0, steer: 0, speed: 1.7, gear: 1 };
    for (let i = 0; i < 120; i++)
      s = integrateVehicle(s, { creep: true, brake: 1 }, car, 1 / 60);
    const shift = selectGear(s, -1, true);
    assert.ok(shift.ok);
    s = shift.state;
    const before = s.y;
    for (let i = 0; i < 60; i++)
      s = integrateVehicle(s, { creep: true, brake: 1 }, car, 1 / 60);
    assert.equal(s.speed, 0);
    assert.equal(s.y, before);
  }
});

test('holding a direction builds steering beyond a tap in both modes at road and racing speeds',()=>{
 for(const car of VEHICLES)for(const racing of [false,true])for(const sign of [-1,1])for(const speed of [10,22,36]){
   let state={x:0,y:0,heading:0,gear:1,speed,steer:0};
   const hold=(steer,n)=>{
     for(let i=0;i<n;i++)state=integrateVehicle({...state,speed},{steer,racing},car,1/60);
     return state.steer*sign;
   };
   const tap=hold(sign,6),mid=hold(sign,12),long=hold(sign,15);
   assert.ok(tap>0&&mid>tap&&long>mid);
   assert.equal(Math.abs(hold(0,42)),0);
 }
});
