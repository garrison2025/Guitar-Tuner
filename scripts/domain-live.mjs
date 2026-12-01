import assert from 'node:assert/strict';import dns from 'node:dns/promises';import fs from 'node:fs/promises';
const base='https://guitartuningtools.com';
const aliases=['http://guitartuningtools.com','https://www.guitartuningtools.com','http://www.guitartuningtools.com','https://guitar-tuner-e5e.pages.dev'];
const paths=['/','/tuning/drop-c/?ref=canonical-check'];
const rows=[];
for(const alias of aliases){for(const p of paths){let url=alias+p,status=0,chain=[],error='',final='';try{for(let i=0;i<6;i++){const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000)});status=r.status;const location=r.headers.get('location');await r.body?.cancel();chain.push({url,status,location});if(![301,302,303,307,308].includes(status)||!location){final=url;break}url=new URL(location,url).href}}catch(e){error=String(e)}const pass=final===base+p&&status===200&&chain.slice(0,-1).every(x=>[301,308].includes(x.status));rows.push({alias,path:p,chain,final,status,pass,error});console.log('Canonical alias '+JSON.stringify(rows.at(-1)))}}
let mx=[];try{mx=await dns.resolveMx('guitartuningtools.com')}catch(e){console.log('MX lookup '+String(e))}console.log('MX records (not mailbox delivery proof): '+JSON.stringify(mx));
await fs.mkdir('publication-reports',{recursive:true});await fs.writeFile('publication-reports/domain.json',JSON.stringify({rows,mx},null,2));
const failed=rows.filter(x=>!x.pass);console.log('Alias checks: '+(rows.length-failed.length)+'/'+rows.length+' permanent canonical redirects; '+failed.length+' unresolved. Dashboard changes may be necessary.');
if(failed.length)console.log('::warning::Canonical host redirects incomplete; inspect publication-reports/domain.json. Do not claim redirects verified.');
if(process.env.STRICT_ALIAS==='1')assert.equal(failed.length,0,'Alias redirects incomplete');
