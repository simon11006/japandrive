import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TrafficSimulation,rectanglesOverlap} from '../simulation.mjs';
import {DriveEvents,eventSites} from '../drive-events.mjs';

const road=(id,points,tags)=>({id,points,tags:{highway:'residential',...tags}});
const point=(x,y)=>({x,y});
const route=[point(0,0),point(0,-90),point(0,-480)];
function setup(kind,seed=17){
  const roads=[road('main',route,kind==='merge'?{lanes:'2',oneway:'yes'}:{lanes:'2'})];
  if(kind==='side')roads.push(road('alley',[point(-60,-90),route[1]],{width:'5'}));
  const sim=new TrafficSimulation(roads,[],route[0],1);
  const player={x:-1.5,y:0,speed:8,length:4.6,width:1.78,heading:0};
  sim.cars=[];
  sim.events=new DriveEvents(sim,route,seed);
  const site=eventSites(sim,route).find(s=>s.kind===kind&&(kind==='side'||s.at===130));
  assert.ok(site,kind);
  sim.events.events=[{...site,trigger:27,hold:1.3,model:'sedan'}];
  sim.events.stage(sim,player,0);
  return {sim,player,car:sim.cars[0],s:sim.events.events[0]};
}
test('lead car brakes hard, stops with lamps on, then drives away',()=>{
  const {sim,player,car,s}=setup('brake');
  let hard=false,stopped=false;
  for(let i=0;i<500;i++){
    const previous=car.speed;
    if(s.state==='braking')player.speed=Math.max(0,player.speed-.28);
    player.y-=player.speed*.05;
    sim.tick(.05,i*.05,player);
    if(previous-car.speed>.3&&car.braking)hard=true;
    if(hard&&car.speed===0&&car.braking)stopped=true;
    assert.ok(!rectanglesOverlap(player,player,car,car));
  }
  assert.ok(hard&&stopped&&car.speed>1);
});
test('indicator precedes a continuous lane change into the player lane',()=>{
  const {sim,player,car,s}=setup('merge');
  let signal=false,moved=false;
  assert.equal(car.x,1.5);
  for(let i=0;i<460;i++){
    const x=car.x;
    if(car.indicator)signal=true;
    if(signal)player.speed=Math.max(3,player.speed-.15);
    player.y-=player.speed*.05;
    sim.tick(.05,i*.05,player);
    if(car.x<x){assert.ok(signal);moved=true;}
    assert.ok(Math.abs(x-car.x)<.18);
    assert.ok(!rectanglesOverlap(player,player,car,car));
  }
  assert.ok(moved);assert.equal(s.state,'done');assert.equal(car.x,-1.5);
});
test('a side-street car yields before joining the main road',()=>{
  const {sim,car,player,s}=setup('side');
  let approaching=false,slowed=false;
  for(let i=0;i<440;i++){
    player.y-=player.speed*.05;
    const last={...car};
    sim.tick(.05,i*.05,player);
    assert.ok(Math.hypot(last.x-car.x,last.y-car.y)<.65);
    if(car.edge.roadId==='alley'&&car.speed>2)approaching=true;
    if(approaching&&car.speed<1)slowed=true;
    assert.ok(!rectanglesOverlap(player,player,car,car));
  }
  assert.ok(approaching&&slowed);
  assert.equal(car.edge.roadId,'main');assert.equal(s.state,'done');
});
test('new runs vary the plan and never merge across a centreline',()=>{
  const sim=new TrafficSimulation([road('main',route,{lanes:'2'})],[],route[0],8);
  const plan=seed=>new DriveEvents(sim,route,seed).events.map(s=>s.at);
  assert.deepEqual(plan(9),plan(9));assert.notDeepEqual(plan(9),plan(11));
  assert.ok(!eventSites(sim,route).some(s=>s.kind==='merge'));
});

test('a close vehicle in the target lane prevents a cut-in',()=>{
  const {sim,player,car}=setup('merge');
  const blocker={...car,event:null,id:'other',lane:-1.5,x:-1.5};
  sim.cars.push(blocker);
  player.y=-106;
  for(let i=0;i<20;i++){
    player.y-=.15;
    sim.tick(.05,i*.05,player);
    assert.equal(car.x,1.5);
  }
});
test('a no-change restriction removes merging opportunities',()=>{
  const sim=new TrafficSimulation([road('main',route,{lanes:'2',oneway:'yes',change:'no'})],[],route[0],8);
  assert.ok(!eventSites(sim,route).some(s=>s.kind==='merge'));
});

test('lead and adjacent drivers do not sit parked until the player approaches',()=>{
 for(const kind of ['brake','merge']){
   const {sim,player,car}=setup(kind);const y=car.y;
   for(let i=0;i<100;i++)sim.tick(.05,i*.05,player);
   assert.ok(car.y<y-5);
 }
});
test('side street can be assembled from short mapped segments',()=>{
 const roads=[road('main',route,{lanes:'2'}),road('side',[-48,-22,-12,-6,0].map(x=>point(x,-90)),{width:'5'})];
 const sites=eventSites(new TrafficSimulation(roads,[],route[0],8),route);
 assert.ok(sites.some(s=>s.kind==='side'&&s.approach.length>1));
});
