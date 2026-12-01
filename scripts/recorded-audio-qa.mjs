// One-time external evidence exercise, not a recurring runtime dependency.
// Source: collegefishiesd / Guitar Single-Note Recordings (CC BY-SA 4.0).
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {spawnSync} from 'node:child_process';import {detectPitch,midi,cents,hz} from '../src/music.mjs';
const dataset='collegefishiesd/guitar-fretboard-notes',source='https://huggingface.co/datasets/'+dataset,rate=44100;
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error('Dataset HTTP '+r.status+' '+new URL(url).hostname);return r}
const metadata=await (await get('https://huggingface.co/api/datasets/'+dataset)).json();assert.equal(metadata.cardData?.license,'cc-by-sa-4.0');const revision=metadata.sha;
const report={source,license:'CC BY-SA 4.0',revision,scope:'real recorded single-note samples; expected MIDI from filename labels, not calibrated ground-truth frequency; no physical device test',rows:[]};
try{
for(const split of ['test','validation']){
 const url='https://datasets-server.huggingface.co/rows?dataset='+encodeURIComponent(dataset)+'&config=default&split='+split+'&offset=0&length=78';
 const data=await (await get(url)).json();assert.equal(data.rows.length,78);
 const picked=data.rows.filter(x=>[0,12].includes(x.row.fret));assert.equal(picked.length,12);
 for(const {row:r,row_idx} of picked){
  const audio=r.audio?.[0]?.src;assert.ok(audio&&new URL(audio).protocol==='https:');
  const bytes=Buffer.from(await (await get(audio)).arrayBuffer());assert.ok(bytes.length>1000&&bytes.length<8e6);
  const decoded=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0','-ac','1','-ar',String(rate),'-f','f32le','pipe:1'],{input:bytes,maxBuffer:8e6});if(decoded.error)throw decoded.error;assert.equal(decoded.status,0,decoded.stderr?.toString()||'audio decoder failed');
  const b=decoded.stdout,pcm=new Float32Array(Math.floor(b.length/4));for(let i=0;i<pcm.length;i++)pcm[i]=b.readFloatLE(i*4);
  // Dataset clips can have leading silence; align by signal energy, never by pitch label.
  const block=882,energy=[];for(let i=0;i+block<=pcm.length;i+=block){let sum=0;for(let j=i;j<i+block;j++)sum+=pcm[j]*pcm[j];energy.push(Math.sqrt(sum/block))}
  const peak=Math.max(...energy),onsetBlock=energy.findIndex(x=>x>=Math.max(.003,peak*.1)),onset=Math.max(0,onsetBlock)*block;
  function sample(start,end){const freqs=[],detail=[];for(let offset=start;offset+8192<=Math.min(pcm.length,end);offset+=4096){const p=detectPitch(pcm.subarray(offset,offset+8192),rate);if(p){detail.push({ms:Math.round(offset/rate*1000),midi:Math.round(midi(p.frequency)),confidence:Math.round(p.confidence*1000)/1000});if(p.confidence>=.88)freqs.push(p.frequency)}}return {freqs,detail}}
  const original=sample(0,rate*2),aligned=sample(onset,onset+rate*2),full=sample(0,pcm.length),windows=full.freqs;
  const originalCorrect=original.freqs.filter(x=>Math.round(midi(x))===r.midi_number).length;
  const notes=windows.map(x=>Math.round(midi(x))),correct=notes.filter(x=>x===r.midi_number).length;
  const ratio=notes.length?correct/notes.length:0;const pass=notes.length>=3&&ratio>=.8;
  const result={split,row:row_idx,peakRms:peak,onsetMs:Math.round(onset/rate*1000),originalFrames:original.freqs.length,originalCorrect,alignedFrames:aligned.freqs.length,alignedCorrect:aligned.freqs.filter(f=>Math.round(midi(f))===r.midi_number).length,detectedFrames:full.detail,source:r.source,guitar:r.guitar_type,note:r.note_name,expectedMidi:r.midi_number,confidentFrames:notes.length,correctFrames:correct,ratio,pass,nominalCentsDeviation:windows.length?windows.map(f=>cents(f,hz(r.midi_number))).sort((a,b)=>a-b)[Math.floor(windows.length/2)]:null};
  if(!pass){
   // Independent FFT diagnostic: strongest spectral peaks across the full clip,
   // not an alternative acceptance test and not conditioned on expected MIDI.
   function peaks(start){const N=16384,L=Math.min(8192,pcm.length-start),re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<L;i++)re[i]=pcm[start+i]*(.5-.5*Math.cos(2*Math.PI*i/(L-1)));
    for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]]}
    for(let len=2;len<=N;len*=2){const ang=-2*Math.PI/len;for(let i=0;i<N;i+=len)for(let k=0;k<len/2;k++){const c=Math.cos(ang*k),sn=Math.sin(ang*k),a=i+k,b=a+len/2,rr=re[b]*c-im[b]*sn,ii=re[b]*sn+im[b]*c;re[b]=re[a]-rr;im[b]=im[a]-ii;re[a]+=rr;im[a]+=ii}}
    const mag=re.map((x,i)=>Math.hypot(x,im[i])),out=[];for(let i=Math.ceil(25*N/rate);i<Math.floor(1600*N/rate);i++)if(mag[i]>mag[i-1]&&mag[i]>mag[i+1]){const d=mag[i-1]-2*mag[i]+mag[i+1],f=(i+(d?.5*(mag[i-1]-mag[i+1])/d:0))*rate/N;out.push({hz:Math.round(f*10)/10,midi:Math.round(midi(f)),amplitude:Math.round(mag[i]*1000)/1000})}return out.sort((a,b)=>b.amplitude-a.amplitude).slice(0,4)}
   const spectrum=[];for(let i=0;i+8192<=pcm.length;i+=Math.floor(rate*.35)){const det=detectPitch(pcm.subarray(i,i+8192),rate);spectrum.push({ms:Math.round(i/rate*1000),rms:Math.sqrt(pcm.subarray(i,i+8192).reduce((a,b)=>a+b*b,0)/8192),peaks:peaks(i),detector:det?{hz:det.frequency,confidence:det.confidence}:null})}result.spectrum=spectrum;
  }
  report.rows.push(result);console.log('Recorded note '+JSON.stringify(result));
 }
}
}finally{await fs.mkdir('recording-reports',{recursive:true});await fs.writeFile('recording-reports/summary.json',JSON.stringify(report,null,2));console.log('Recorded clips '+report.rows.filter(x=>x.pass).length+'/'+report.rows.length+' passed')}
assert.equal(report.rows.length,24);assert.ok(report.rows.filter(x=>x.pass).length>=23,'Recorded-note classification below 23/24');
