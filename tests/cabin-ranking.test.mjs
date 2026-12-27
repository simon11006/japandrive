import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinState} from '../audio.mjs';
import {bestEntry,sortedEntries,raceBoardPath,currentEntries} from '../ranking.mjs';
import {clock} from '../race.mjs';

test('three-minute sprints exclude historic course times without hiding practice scores',()=>{
 const old={tag:'OLD',cs:15980,at:Date.parse('2026-12-27T04:55:00Z')};
 const recent={tag:'NEW',cs:20942,at:Date.parse('2026-12-27T07:00:00Z')};
 assert.deepEqual(currentEntries({old,recent},true).map(row=>row.tag),['NEW']);
 assert.equal(currentEntries({old:{...old,score:160}},false)[0].score,160);
 assert.deepEqual(currentEntries(null,true),[]);
});

test('hybrids stand silent and blend traction motor and combustion',()=>{
 for(const vehicle of ['prius','alphard']){
   const idle=cabinState(null,.05,{vehicle});
   assert.equal(idle.firing+idle.motor,0);
   const low=cabinState(idle,.1,{vehicle,speed:4});
   assert.ok(low.motor>0 && !low.firing);
   const high=cabinState(low,.2,{vehicle,speed:23,gas:1});
   assert.ok(!high.motor && high.firing && high.rpm>low.rpm);
 }
});
test('automatic shifts drop revs and reverse starts in low gear',()=>{
 for(const vehicle of ['trail','i30']){
   const drive=speed=>({vehicle,speed,gas:1});
   const first=cabinState(null,2,drive(11));
   const second=cabinState(first,.6,drive(13));
   assert.equal(second.index,1);
   assert.ok(second.rpm<first.rpm);
   assert.equal(cabinState(second,.1,drive(11)).index,1);
   assert.equal(cabinState(second,.1,{vehicle,gear:-1}).index,0);
   assert.ok(cabinState(second,.1,{vehicle,speed:10,brake:1,steer:.08}).scrub>0);
 }
});
test('race times use 20 independent boards and accept 1 to 6 letters or digits',()=>{
 const boards=new Set();
 for(const course of ['neon','blue','pine','sky'])for(let stars=1;stars<=5;stars++)
   boards.add(raceBoardPath(course,stars));
 assert.equal(boards.size,20);
 for(const stars of [0,6,1.5,undefined])assert.throws(()=>raceBoardPath('pine',stars));
 for(const timed of [true,false]){
   const rows=['K','RACER6','KL3','','AB!','TOOLONG'].map(tag=>({tag,cs:16000,score:40}));
   assert.deepEqual(sortedEntries(rows,timed).map(r=>r.tag),['K','RACER6','KL3']);
 }
});

test('rankings retain only improvements, validate tags and cap at ten',()=>{
 for(const timed of [true,false]){
   const old=bestEntry(null,'ABC',13200,1,timed), delta=timed?-1:1;
   assert.equal(bestEntry(old,'AAA',13200,2,timed),undefined);
   assert.equal(bestEntry(old,'AAA',13200-delta,2,timed),undefined);
   const next=bestEntry(old,'B01',13200+delta,2,timed);
   assert.deepEqual(sortedEntries({old,next,bad:{...next,tag:'ABCDEFG'}},timed).map(x=>x.tag),['B01','ABC']);
   assert.equal(sortedEntries(Array(15).fill(next),timed).length,10);
 }
 assert.equal(clock(119.999),'2:00.00');
});

test('KL engine speed drops on upshift and rises on boost, even when muted',()=>{
 for(const vehicle of ['prius','alphard','i30','trail']){
   const state={vehicle,speed:11,gas:1};
   const first=cabinState(null,2,state);
   const second=cabinState(first,.1,{...state,speed:13});
   assert.ok(second.shift>0&&second.rpm<first.rpm);
   const cruise=cabinState(second,1,{...state,speed:13});
   assert.ok(cabinState(cruise,.3,{...state,speed:13,boost:2}).rpm>cruise.rpm);
 }
});

test('idle contact is silent, practice impacts use reduced volume',async()=>{
 const {DriveAudio}=await import('../audio.mjs');
 const hits=[],sound={thud:(...args)=>hits.push(args)};
 for(const speed of [0,.4,4])DriveAudio.prototype.practiceContact.call(sound,speed);
 assert.equal(hits.length,1);
 assert.ok(hits[0][2]<.5);
});
