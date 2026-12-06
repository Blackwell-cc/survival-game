import assert from 'node:assert/strict';
import {profiles,ActiveClock,sample,captureGroundDecal,sampleDecal,trimDecals} from './motion-reference.mjs';
assert.equal(Object.keys(profiles).length,18);
for(const id of Object.keys(profiles)){
 for(let i=0;i<600;i++){
  const v=sample(id,i/120);assert(v.alpha>=0&&v.alpha<=1);assert(v.scale>=.22&&v.scale<=1);
  assert(Number.isFinite(v.angleRadians));
 }
 assert.equal(sample(id,60).alive,false);assert.equal(sample(id,60).alpha,0);
}
const clock=new ActiveClock();clock.tick(.02);const snapshot=clock.seconds;
const fast=new ActiveClock(),slow=new ActiveClock();for(let i=0;i<60;i++)fast.tick(1/60);for(let i=0;i<20;i++)slow.tick(1/20);
assert(Math.abs(sample('frostRing',fast.seconds).angleRadians-sample('frostRing',slow.seconds).angleRadians)<1e-10);
for(let i=0;i<500;i++)clock.tick(.02,true);assert.equal(clock.seconds,snapshot);
assert(Math.abs(sample('frostRing',1.28).angleRadians-7*Math.PI)<1e-10);
const event={x:121,y:83};const d=captureGroundDecal('frostRing',event,clock.seconds);
event.x=999;assert.equal(d.x,121);assert.equal(d.y,83);assert.equal(sampleDecal(d,10),0);
assert.equal(captureGroundDecal('warCry',event,clock.seconds),null);
assert.equal(trimDecals(Array(50).fill(d),clock.seconds).length,12);
assert.equal(trimDecals([d],60).length,0);
console.log('PASS 18 profiles, temporal envelopes, pause, 3.5rps, immutable hit position, fade and bounded cleanup');
