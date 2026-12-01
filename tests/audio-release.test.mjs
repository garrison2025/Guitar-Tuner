import test from 'node:test';import assert from 'node:assert/strict';
import {detectPitch,hz,cents} from '../src/music.mjs';
const signal=(rate,notes)=>Float32Array.from({length:Math.max(8192,Math.ceil(rate*.17))},(_,i)=>notes.reduce((v,[f,a])=>v+a*Math.sin(2*Math.PI*f*i/rate),0));
test('calibration, low bass, octave discrimination and computation latency',()=>{
 const times=[],errors=[];let count=0,falseTune=0;
 for(const rate of [44100,48000,96000])for(const a4 of [415,440,466])for(const m of [21,23,28,40,64,76]){
  const f=hz(m,a4),x=signal(rate,[[f,.18],[f*2,.08],[f*3,.04]]),start=performance.now(),p=detectPitch(x,rate);times.push(performance.now()-start);assert.ok(p,'missing '+rate+' '+a4+' '+m);
  const err=Math.abs(cents(p.frequency,f));errors.push(err);assert.ok(err<5,'pitch error '+err);count++;
  for(const target of [f/2,f*2,f*2**(1/12),f*2**(-1/12)]){if(Math.abs(cents(p.frequency,target))<=5)falseTune++}
 }
 assert.equal(falseTune,0);const p95=a=>a.sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];console.log(JSON.stringify({count,falseTune,wrongTargetTrials:count*4,p95Cents:p95(errors),p95AlgorithmMs:p95(times),scope:'synthetic input; computation time not end-to-end microphone latency'}));
});
test('silence and unrelated polyphonic low-note false lock',()=>{for(const rate of [44100,48000,96000]){assert.equal(detectPitch(signal(rate,[]),rate),null);for(const [a,b,target] of [[82.5,110,27.5],[110,165,55]]){const p=detectPitch(signal(rate,[[a,.17],[b,.17]]),rate);assert.ok(!p||Math.abs(cents(p.frequency,target))>5,'false subharmonic '+target)}}});
