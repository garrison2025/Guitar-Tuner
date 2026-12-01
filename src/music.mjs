export const MIN_PITCH_HZ=25, MAX_PITCH_HZ=1600;
export const supportedPitch=f=>Number.isFinite(f)&&f>=MIN_PITCH_HZ&&f<=MAX_PITCH_HZ;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const hz=(m,a=440)=>a*2**((m-69)/12);
export const midi=(f,a=440)=>69+12*Math.log2(f/a);
export const cents=(f,target)=>1200*Math.log2(f/target);
export const tension=d=>2**(d/6);
export function note(m,flat=false){const names=flat?["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"]:["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];m=Math.round(m);return names[((m%12)+12)%12]+(Math.floor(m/12)-1)}
export function validNotes(a){return Array.isArray(a)&&a.length>=4&&a.length<=12&&a.every(x=>Number.isInteger(x)&&x>=21&&x<=76)}
export function detectPitch(input,rate){
  // Downsample by averaging before YIN; fixed comparison length avoids lag bias.
  const ds=Math.max(1,Math.floor(rate/12000)), sr=rate/ds, n=Math.floor(input.length/ds);
  if(n<700)return null;
  const x=new Float32Array(n);let mean=0;
  for(let i=0;i<n;i++){let s=0;for(let j=0;j<ds;j++)s+=input[i*ds+j];x[i]=s/ds;mean+=x[i]}
  mean/=n;let energy=0;for(let i=0;i<n;i++){x[i]-=mean;energy+=x[i]*x[i]}
  const rms=Math.sqrt(energy/n);if(rms<0.003)return null;
  const max=Math.min(Math.ceil(sr/MIN_PITCH_HZ),Math.floor(n/2)-1), min=Math.max(2,Math.floor(sr/MAX_PITCH_HZ)), len=n-max;
  const d=new Float64Array(max+1);let sum=0;d[0]=1;
  for(let lag=1;lag<=max;lag++){let v=0;for(let i=0;i<len;i++){const z=x[i]-x[i+lag];v+=z*z}sum+=v;d[lag]=sum?v*lag/sum:1}
  let best=-1;for(let i=min;i<max;i++){if(d[i]<0.13){while(i+1<max&&d[i+1]<d[i])i++;best=i;break}}
  if(best<0||d[best]>0.13)return null;
  const l=d[best-1],c=d[best],r=d[best+1],den=l-2*c+r;
  const lag=best+(den?clamp(0.5*(l-r)/den,-0.5,0.5):0);
  // Refine the period at the original sampling rate: coarse downsampling can
  // bias short (high-note) periods by more than two cents.
  const center=Math.round(lag*ds),start=Math.max(2,center-ds-2),end=center+ds+2,span=input.length-end-1;
  if(span<64)return null;
  const raw=[];for(let k=start;k<=end;k++){let v=0;for(let j=0;j<span;j++){const z=input[j]-input[j+k];v+=z*z}raw.push(v)}
  let ix=1;for(let i=2;i<raw.length-1;i++)if(raw[i]<raw[ix])ix=i;
  const a=raw[ix-1],b=raw[ix],cc=raw[ix+1],dd=a-2*b+cc;
  const refined=start+ix+(dd?clamp(.5*(a-cc)/dd,-.5,.5):0);
  const frequency=rate/refined;
  if(!supportedPitch(frequency))return null;
  // Reject apparent periodicity when no meaningful energy exists at the candidate fundamental.
  // This deliberately falls back to reference tones for missing-fundamental signals.
  let re=0,im=0,weight=0;for(let i=0;i<n;i++){const w=.5-.5*Math.cos(2*Math.PI*i/(n-1)),p=2*Math.PI*frequency*i/sr;re+=w*x[i]*Math.cos(p);im+=w*x[i]*Math.sin(p);weight+=w}const fundamental=2*Math.hypot(re,im)/weight;if(fundamental<rms*.12)return null;
  return {frequency,confidence:1-c,rms};
}

export function parseTunerConfig(raw,custom=false){
 if(!raw)return null;if(raw.length>512)return false;
 const q=new URLSearchParams(raw),keys=['notes','a4','capo','tone','variant','left','flat','mode','selected','speed','volume','loop'];
 if([...q.keys()].some(k=>!keys.includes(k)||q.getAll(k).length!==1))return false;
 const o={};if(q.has('notes')){const s=q.get('notes');if(!custom||!/^\d{1,2}(,\d{1,2}){3,11}$/.test(s))return false;o.notes=s.split(',').map(Number);if(!validNotes(o.notes))return false}
 for(const [k,min,max,integer] of [['a4',415,466,false],['capo',0,12,true],['selected',0,11,true],['volume',.05,1,false]])if(q.has(k)){const s=q.get(k),v=Number(s);if(!/^\d+(?:\.\d+)?$/.test(s)||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))return false;o[k]=v}
 for(const [k,values] of [['tone',['pure','guitar','piano']],['variant',['main','alternate']],['mode',['auto','manual','chromatic']],['left',['0','1']],['flat',['0','1']],['speed',['0.8','1.5','2.5']],['loop',['0','1']]])if(q.has(k)){const v=q.get(k);if(!values.includes(v))return false;o[k]=['left','flat','loop'].includes(k)?v==='1':v}
 return o;
}
export function encodeTunerConfig(o,custom=false){const q=new URLSearchParams();if(custom&&validNotes(o.notes))q.set('notes',o.notes.join(','));for(const k of ['a4','capo','tone','variant','mode','selected','speed','volume'])if(o[k]!==undefined)q.set(k,String(o[k]));for(const k of ['left','flat','loop'])if(typeof o[k]==='boolean')q.set(k,o[k]?'1':'0');return q.toString()}
export function tuningFamily(t){if(t.instrument==='custom'||t.instrument==='chromatic')return 'other';if(t.route.includes('drop-'))return 'drop';if(t.route.includes('open-'))return 'open';if(/dadgad|facgce/.test(t.route))return 'modal';return 'standard'}
export function tuningSearchText(t){const strip=s=>s.replace(/\d+$/,'');return [t.title,t.instrument,t.notes.join(' '),t.notes.map(strip).join(''),(t.alternateMidi||[]).map(m=>strip(note(m))).join(''),t.midi.map(m=>strip(note(m,true))).join(''),t.midi.map(m=>strip(note(m))).join(''),t.route.replaceAll('/',' ').replaceAll('-',' '),t.route.includes('half-step-down')?'Eb E flat half step down':t.route.includes('d-standard')?'whole step down full step down':t.route.includes('drop-c-sharp')?'drop db drop c sharp':t.route.includes('open-d-minor')?'open dm dadfad':''].join(' ')}
