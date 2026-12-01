export const MIN_PITCH_HZ=25, MAX_PITCH_HZ=1600;
export const supportedPitch=f=>Number.isFinite(f)&&f>=MIN_PITCH_HZ&&f<=MAX_PITCH_HZ;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const hz=(m,a=440)=>a*2**((m-69)/12);
export const midi=(f,a=440)=>69+12*Math.log2(f/a);
export const cents=(f,target)=>1200*Math.log2(f/target);
export const tension=d=>2**(d/6);
export function note(m,flat=false){const names=flat?["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"]:["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];m=Math.round(m);return names[((m%12)+12)%12]+(Math.floor(m/12)-1)}
export function validNotes(a){return Array.isArray(a)&&a.length>=4&&a.length<=12&&a.every(x=>Number.isInteger(x)&&x>=21&&x<=76)}
function yinPitch(input,rate){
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

/* Independent harmonic evidence is consulted only on ambiguous YIN frames.
   This distinguishes a weak true fundamental from an unrelated low-frequency rumble. */
function harmonicSpectrum(input,rate){
 const ds=Math.max(1,Math.floor(rate/12000)),sr=rate/ds,n=Math.floor(input.length/ds);
 let N=1;while(N<n*4)N*=2;
 const re=new Float64Array(N),im=new Float64Array(N);let energy=0,weight=0,mean=0;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<ds;j++)v+=input[i*ds+j];re[i]=v/ds;mean+=re[i]}mean/=n;
 for(let i=0;i<n;i++){const v=re[i]-mean,w=.5-.5*Math.cos(2*Math.PI*i/(n-1));energy+=v*v;weight+=w;re[i]=v*w}
 for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]]}
 for(let len=2;len<=N;len*=2){const angle=-2*Math.PI/len,cr=Math.cos(angle),ci=Math.sin(angle);
  for(let i=0;i<N;i+=len){let wr=1,wi=0;for(let k=0;k<len/2;k++){const a=i+k,b=a+len/2,r=re[b]*wr-im[b]*wi,t=re[b]*wi+im[b]*wr;re[b]=re[a]-r;im[b]=im[a]-t;re[a]+=r;im[a]+=t;const nr=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=nr}}}
 const mag=new Float64Array(N/2);for(let i=0;i<mag.length;i++)mag[i]=2*Math.hypot(re[i],im[i])/weight;
 const peaks=[];for(let i=Math.max(2,Math.floor(20*N/sr));i<Math.min(mag.length-1,Math.ceil(4800*N/sr));i++){if(mag[i]<=mag[i-1]||mag[i]<=mag[i+1])continue;const a=mag[i-1],b=mag[i],c=mag[i+1],d=a-2*b+c,z=d?clamp(.5*(a-c)/d,-.5,.5):0;peaks.push({f:(i+z)*sr/N,a:b-.25*(a-c)*z})}
 const near=(f)=>{const tol=Math.max(1.25,f*.009);let q=null;for(const x of peaks)if(Math.abs(x.f-f)<=tol&&(!q||x.a>q.a))q=x;return q||{f,a:0}};
 return {near,peaks,rms:Math.sqrt(energy/n)};
}
function highpass(input,rate,cutoff){
 // Two cascaded Butterworth sections, applied to a temporary QA-sized frame;
 // no change to the original captured samples or to the public low-bass range.
 const w=2*Math.PI*cutoff/rate,cs=Math.cos(w),sn=Math.sin(w),alpha=sn/Math.SQRT2,a0=1+alpha;
 const b0=(1+cs)/(2*a0),b1=-(1+cs)/a0,b2=b0,a1=-2*cs/a0,a2=(1-alpha)/a0;
 let x=input;for(let stage=0;stage<2;stage++){const y=new Float32Array(input.length);let z1=0,z2=0;
 for(let i=0;i<x.length;i++){const v=x[i],out=b0*v+z1;z1=b1*v-a1*out+z2;z2=b2*v-a2*out;y[i]=out}x=y}
 return x;
}
export function detectPitch(input,rate){
 const p=yinPitch(input,rate);
 if(p&&p.confidence>=.985)return p;
 if(!Number.isFinite(rate)||rate<=0||input.length<1024)return p;
 const s=harmonicSpectrum(input,rate);if(s.rms<.003)return null;
 if(p){
  const f=p.frequency,base=s.near(f),half=s.near(f/2),odd=s.near(f*1.5),fifth=s.near(f*2.5);
  // A decaying string may have a stronger second harmonic than its fundamental.
  // Require both a real lower spectral peak and an odd harmonic before lowering.
  if(supportedPitch(f/2)&&base.a>0&&half.a>=base.a*.09&&half.a>=s.rms*.10&&Math.max(odd.a,fifth.a)>=base.a*.045){
   return {...p,frequency:f/2};
  }
  const up=s.near(f*2),four=s.near(f*4),three=s.near(f*3),five=s.near(f*5),six=s.near(f*6),even=Math.max(up.a,four.a,six.a);
  // When the even harmonic series dominates and odd evidence is absent,
  // refuse an ambiguous low-octave reading rather than falsely showing in tune.
  if(supportedPitch(f*2)&&up.a>=s.rms*.25&&Math.max(four.a,six.a)>=up.a*.30&&base.a<even*.58&&Math.max(three.a,five.a)<even*.17){
   const q=yinPitch(highpass(input,rate,Math.max(24,f*1.40)),rate);
   if(q&&q.confidence>=.88&&Math.abs(cents(q.frequency,up.f))<35)return {...q,rms:p.rms};
   return null;
  }
  if(p.confidence>=.88)return p;
 }
 // Recover a weak higher string only when independently visible harmonics
 // and a filtered time-domain period agree. Noise alone is not sufficient.
 const candidates=s.peaks.filter(x=>x.f>=65&&x.f<=MAX_PITCH_HZ&&x.a>=s.rms*.36).sort((a,b)=>b.a-a.a).slice(0,5);
 for(const x of candidates){
  if(Math.max(s.near(x.f*2).a,s.near(x.f*3).a)<x.a*.12)continue;
  const q=yinPitch(highpass(input,rate,x.f*.58),rate);
  if(q&&q.confidence>=.88&&Math.abs(cents(q.frequency,x.f))<35)return {...q,rms:s.rms};
 }
 return p;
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
