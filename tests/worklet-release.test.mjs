import test from 'node:test';import assert from 'node:assert/strict';import {hz,cents} from '../src/music.mjs';
test('worklet frame lock budget and stale capture reset',async()=>{
 let klass;globalThis.AudioWorkletProcessor=class{constructor(){this.messages=[];this.port={postMessage:m=>this.messages.push(m),onmessage:null}}};globalThis.registerProcessor=(_,k)=>klass=k;
 try{for(const rate of [44100,48000,96000]){
 globalThis.sampleRate=rate;await import('../src/pitch-worklet.mjs?rate='+rate);
 for(const midi of [21,23,28,40,64,76]){
 const w=new klass(),freq=hz(midi);let count=0,lock=0;
 for(let start=0;start<rate*.75;start+=128){const input=Float32Array.from({length:128},(_,i)=>.18*Math.sin(2*Math.PI*freq*(start+i)/rate));w.process([[input]]);while(count<w.messages.length){const p=w.messages[count++].pitch;assert.ok(p&&p.confidence>=.88&&Math.abs(cents(p.frequency,freq))<=3);if(count===3)lock=(start+128)/rate*1000}if(lock)break}
 assert.ok(lock>0&&lock<=(midi>=40?300:750),'frame lock budget '+midi+' '+rate+' '+lock);
 w.port.onmessage({data:{type:'gate',epoch:7,muted:true}});const before=w.messages.length;w.process([[new Float32Array(128)]]);assert.equal(w.messages.length,before);w.port.onmessage({data:{type:'gate',epoch:8,muted:false}});assert.equal(w.total,0);
 console.log('worklet sample-clock lock',rate,midi,lock.toFixed(1)+' ms');
 }
 }}finally{delete globalThis.AudioWorkletProcessor;delete globalThis.registerProcessor;delete globalThis.sampleRate}
});
