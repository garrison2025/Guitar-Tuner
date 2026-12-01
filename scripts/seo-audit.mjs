import fs from 'node:fs';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';import {tunings} from '../src/tunings.mjs';import {fixed,facts} from './seo-content.mjs';import {hz} from '../src/music.mjs';import {crawlers,allowed,hasContact} from './crawler-policy.mjs';
const env={...process.env};for(const k of ['SITE_URL','AUDIO_ORIGIN','AUDIO_ONLY','ENABLE_ADS','RELEASE_READY','SEO_VERIFIED','CONTACT_EMAIL'])delete env[k];
const site='https://tuner.example.invalid',route=r=>r==='/'?'/':r+'/',read=p=>fs.readFileSync('dist'+p,'utf8'),html=r=>read(route(r)+'index.html');
function build(extra={}){const r=spawnSync(process.execPath,['scripts/build.mjs'],{env:{...env,...extra},encoding:'utf8'});assert.equal(r.status,0,r.stderr||r.stdout)}
try{
 build({SITE_URL:site,RELEASE_READY:'1',SEO_VERIFIED:'1'});
 const routes=[...tunings.map(t=>t.route),'/about','/privacy','/terms','/sources'],titles=new Set(),descriptions=new Set(),links=new Map();let count=0;
 for(const r of routes){const h=html(r),title=h.match(/<title>([^<]+)<\/title>/)?.[1],description=h.match(/<meta name="description" content="([^"]+)"/)?.[1];assert.ok(title&&description,r);assert.ok(!titles.has(title),'Duplicate title '+r);assert.ok(!descriptions.has(description),'Duplicate description '+r);titles.add(title);descriptions.add(description);
 const t=tunings.find(t=>t.route===r),indexed=t?.indexCandidate??true,schemas=[...h.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(x=>JSON.parse(x[1]));assert.equal(schemas.length,indexed?1:0,r);
 if(indexed){const graph=schemas[0]['@graph'];assert.ok(graph.some(x=>x['@type']==='WebSite'));assert.ok(graph.some(x=>['WebPage','CollectionPage'].includes(x['@type'])&&x.url===site+route(r)));assert.equal(graph.some(x=>x['@type']==='WebApplication'),!!t&&t.instrument!=='directory');if(r!=='/')assert.ok(graph.some(x=>x['@type']==='BreadcrumbList'));assert.ok(h.includes('rel="canonical" href="'+site+route(r)+'"'));}else assert.match(h,/noindex,follow/);
 if(t&&fixed(t)){const f=facts(t);assert.ok(h.includes('class="tuning-answer"'));assert.ok(h.includes(f.lowHz+' Hz')&&h.includes(f.highHz+' Hz'));for(const m of t.midi)assert.ok(h.includes(hz(m).toFixed(2)+' Hz'),r);assert.ok(h.includes(t.source),r);count++;}
 links.set(r,[...h.matchAll(/<a\b[^>]*href="(\/[^"#?]*)"/g)].map(m=>m[1].replace(/\/$/,'')||'/'));
 }
 const seen=new Set(['/']),queue=['/'];while(queue.length){const next=queue.shift();for(const r of links.get(next)||[])if(routes.includes(r)&&!seen.has(r)){seen.add(r);queue.push(r)}}assert.equal(seen.size,routes.length,'Unreachable page: '+routes.filter(r=>!seen.has(r)));
 const sitemap=[...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.equal(sitemap.length,49);assert.equal(new Set(sitemap).size,49);assert.match(read('/robots.txt'),/User-agent: OAI-SearchBot\nAllow: \//);assert.ok(!read('/_headers').includes('X-Robots-Tag: noindex'));
 for(const bot of crawlers){for(const u of sitemap)assert.ok(allowed(read('/robots.txt'),bot,new URL(u).pathname),bot+' '+u);assert.ok(read('/robots.txt').includes('User-agent: '+bot+'\nAllow: /'))}
 assert.equal(allowed('User-agent: *\nDisallow: /\nUser-agent: Googlebot\nAllow: /','Googlebot','/'),true);
 assert.equal(allowed('User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: OAI-SearchBot\nAllow: /tuning/','OAI-SearchBot','/'),false);
 assert.equal(allowed('User-agent: OAI-SearchBot\nDisallow: /\nUser-agent: OAI-SearchBot\nAllow: /tuning/','OAI-SearchBot','/tuning/drop-c/'),true);
 assert.equal(allowed('User-agent: *\nDisallow: /*.json$','Googlebot','/version.json'),false);
 const testEmail='contact@guitartuningtools.com',encoded='37'+[...testEmail].map(c=>(c.charCodeAt(0)^0x37).toString(16).padStart(2,'0')).join('');
 assert.ok(hasContact('<a href="mailto:'+testEmail+'">Contact</a>',testEmail));
 assert.ok(hasContact('<span data-cfemail="'+encoded+'"></span>',testEmail));assert.ok(!hasContact('<span data-cfemail="'+encoded+'"></span>','wrong@example.com'));
 assert.match(read('/icon.svg'),/fill="#1b302c"/);assert.match(read('/icon.svg'),/stroke="#f0c58b"/);assert.equal(count,42);assert.match(html('/tuning/open-f'),/CFCFAF uses C2/);assert.match(html('/tuning/standard'),/Standard guitar tuning: EADGBE/);assert.match(html('/'),/Quick start: tune a guitar online/);
 console.log('SEO/GEO: '+routes.length+' unique titles/descriptions; '+seen.size+' statically reachable pages; '+count+' fixed-preset answer sections; 49 canonical sitemap entries; validated structured data and search crawler policy.');
 build();assert.match(read('/robots.txt'),/Disallow: \//);assert.match(html('/'),/noindex,follow/);assert.ok(!fs.existsSync('dist/sitemap.xml'));assert.ok(!html('/').includes('application/ld+json'));
 console.log('Preview gate preserved. No ranking or AI citation claims.');
}finally{build()}
