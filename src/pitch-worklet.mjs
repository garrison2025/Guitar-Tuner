import {detectPitch} from './music.mjs';
class PitchWorklet extends AudioWorkletProcessor{
  constructor(){super();this.buffer=new Float32Array(8192);this.pos=0;this.total=0;this.interval=Math.round(sampleRate*.065);this.last=0}
  process(inputs){const ch=inputs[0]?.[0];if(!ch){if(this.total>0){this.total=0;this.last=0;this.pos=0;this.buffer.fill(0);this.port.postMessage(null)}return true;}
    for(const x of ch){this.buffer[this.pos]=x;this.pos=(this.pos+1)%this.buffer.length;this.total++}
    if(this.total>=this.buffer.length&&this.total-this.last>=this.interval){this.last=this.total;const x=new Float32Array(this.buffer.length);x.set(this.buffer.subarray(this.pos));x.set(this.buffer.subarray(0,this.pos),this.buffer.length-this.pos);this.port.postMessage(detectPitch(x,sampleRate))}
    return true;
  }
}registerProcessor('pitch-worklet',PitchWorklet);
