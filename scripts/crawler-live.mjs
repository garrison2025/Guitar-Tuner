import assert from 'node:assert/strict';
import {crawlers,allowed} from './crawler-policy.mjs';
const base=new URL(process.env.SITE_URL||'https://guitartuningtools.com');
const agents=['Mozilla/5.0 (compatible; SEO-GEO audit)',...crawlers];
const paths=['/','/tuning/drop-c/','/tuning/'];
async function get(p,ua){try{const r=await fetch(new URL(p,base),{headers:{'User-Agent':ua},redirect:'follow',signal:AbortSignal.timeout(15000),cache:'no-store'});return {status:r.status,url:r.url,robots:r.headers.get('x-robots-tag')||'',mitigated:r.headers.get('cf-mitigated')||'',body:await r.text()}}catch(e){return {status:0,url:'',robots:'',mitigated:'',body:'',error:String(e)}}}
const rows=await Promise.all(agents.map(async ua=>{const robot=await get('/robots.txt',ua);const pages=await Promise.all(paths.map(p=>get(p,ua)));const results=pages.map((r,i)=>({path:paths[i],status:r.status,origin:r.url?new URL(r.url).origin:'',robots:r.robots,metaNoindex:/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(r.body),hasContent:/<h1(?:\s[^>]*)?>/i.test(r.body)&&/Guitar|Tuning/i.test(r.body),mitigated:r.mitigated,allowed:robot.status===200&&allowed(robot.body,ua,paths[i]),error:r.error}));return {ua,robotsStatus:robot.status,robotsBody:robot.body,results}}));
let failures=0;for(const row of rows){console.log('Crawler check '+JSON.stringify({ua:row.ua,robotsStatus:row.robotsStatus,results:row.results}));if(row.ua===agents[0])console.log('LIVE ROBOTS:\n'+row.robotsBody.slice(0,12000));for(const p of row.results)if(p.status!==200||p.origin!==base.origin||p.mitigated||/noindex|none/i.test(p.robots)||p.metaNoindex||!p.hasContent||!p.allowed)failures++}
console.log('UA access probe is not verified crawler identity or search index evidence. Requests from GitHub Actions only.');
if(process.env.REPORT_ONLY!=='1')assert.equal(failures,0,'Crawler access failures '+failures);else console.log('Current production failures: '+failures);
