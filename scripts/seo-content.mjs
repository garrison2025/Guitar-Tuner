import {hz,tuningFamily} from '../src/music.mjs';
export const fixed=t=>(t.midi?.length||0)>0&&t.instrument!=='custom';
export const sequence=t=>t.notes.map(n=>n.replace(/\d+$/,'')).join('');
export function description(t){
 if(t.route==='/')return 'Free online guitar tuner: use your microphone, select a string or play reference tones. Standard and alternate tunings, no account or download.';
 if(t.route==='/tuning/standard')return 'Standard guitar tuning EADGBE: E2 A2 D3 G3 B3 E4, from thickest to thinnest. Hear open strings and check their frequencies at A4 = 440 Hz.';
 if(t.instrument==='directory')return 'Browse guitar, bass, ukulele and mandolin tunings by note sequence, instrument or tuning family. Open a tuner with string-specific reference pitches.';
 if(t.instrument==='chromatic')return 'Identify the nearest musical note, frequency and cents deviation with a microphone. Pluck one note at a time.';
 if(t.instrument==='custom')return 'Create a custom 4–12 string tuning, choose note and octave, play reference tones, calibrate A4 and save or share the setup.';
 return t.title+': '+t.notes.join(' ')+'. Hear individual reference tones and check the open-string frequencies for this '+t.instrument+' tuning.';
}
export function title(t,p){
 if(t.route==='/')return 'Free Online Guitar Tuner – Microphone & Reference Tones';
 if(t.route==='/tuning/standard')return 'Standard Guitar Tuning (EADGBE) – Notes & Frequencies';
 if(p[t.route])return p[t.route][0];
 const seq=sequence(t);
 return t.title+(fixed(t)&&t.notes.length<=8&&!t.title.includes(seq)?' ('+seq+')':'')+' – Online Tuner';
}
export function related(t,all,preferred=[]){
 const same=all.filter(x=>x.route!==t.route&&x.route!=='/'&&fixed(x)&&x.instrument===t.instrument);
 const distance=x=>x.midi.length===t.midi.length?t.midi.reduce((s,n,i)=>s+Math.abs(n-x.midi[i]),0):100+10*Math.abs(x.midi.length-t.midi.length);
 return same.sort((a,b)=>{const pa=preferred.indexOf(a.route),pb=preferred.indexOf(b.route);if(pa>=0||pb>=0)return (pa<0?999:pa)-(pb<0?999:pb);return (distance(a)+(tuningFamily(a)===tuningFamily(t)?0:2))-(distance(b)+(tuningFamily(b)===tuningFamily(t)?0:2))||a.route.localeCompare(b.route)}).slice(0,6)
}
export function facts(t){
 if(!fixed(t))return null;
 const min=Math.min(...t.midi),max=Math.max(...t.midi);
 return {notes:t.notes.join(' '),sequence:sequence(t),low:t.notes[t.midi.indexOf(min)],high:t.notes[t.midi.indexOf(max)],lowHz:hz(min).toFixed(2),highHz:hz(max).toFixed(2),paired:t.courses<t.midi.length,reentrant:t.midi.some((n,i)=>i>0&&n<t.midi[i-1])};
}
