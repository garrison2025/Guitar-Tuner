import {detectPitch} from './music.mjs';
class PitchWorklet extends AudioWorkletProcessor{
 constructor(){super();this.buffer=new Float32Array(Math.max(8192,Math.ceil(sampleRate*.17)));this.pos=0;this.total=0;this.interval=Math.round(sampleRate*.045);this.last=0;this.epoch=0;this.muted=false;this.port.onmessage=e=>{if(e.data?.type==='gate'&&Number.isSafeInteger(e.data.epoch)){this.epoch=e.data.epoch;this.muted=!!e.data.muted;this.reset()}}}
 reset(){this.pos=0;this.total=0;this.last=0;this.buffer.fill(0)}
 process(inputs){if(this.muted)return true;const ch=inputs[0]?.[0];if(!ch){if(this.total>0){this.reset();this.port.postMessage({epoch:this.epoch,pitch:null})}return true}
 for(const x of ch){this.buffer[this.pos]=x;this.pos=(this.pos+1)%this.buffer.length;this.total++}
 if(this.total>=this.buffer.length&&this.total-this.last>=this.interval){this.last=this.total;const x=new Float32Array(this.buffer.length);x.set(this.buffer.subarray(this.pos));x.set(this.buffer.subarray(0,this.pos),this.buffer.length-this.pos);this.port.postMessage({epoch:this.epoch,pitch:detectPitch(x,sampleRate)})}
 return true;
 }
}registerProcessor('pitch-worklet',PitchWorklet);
