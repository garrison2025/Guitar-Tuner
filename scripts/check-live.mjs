import assert from 'node:assert/strict';import {tunings} from '../src/tunings.mjs';import {hasContact} from './crawler-policy.mjs';
const raw=process.env.SITE_URL;if(!raw){console.log('No production origin configured; live check skipped');process.exit(0)}const base=new URL(raw);assert.equal(base.protocol,'https:');assert.equal(base.pathname,'/');assert.ok(!base.search&&!base.hash);
const url=r=>new URL(r,base).href;async function read(r){const res=await fetch(url(r),{signal:AbortSignal.timeout(20000),redirect:'follow',cache:'no-store'});assert.equal(res.status,200,r);assert.equal(new URL(res.url).origin,base.origin,r+' unexpected origin');if(process.env.PREVIEW_ONLY!=='1'&&process.env.BINDING_ONLY!=='1')assert.ok(!/noindex/i.test(res.headers.get('x-robots-tag')||''),r+' conflicting noindex header');return res.text()}
const v=JSON.parse(await read('/version.json'));assert.equal(v.routes,45);if(process.env.BINDING_ONLY==='1'){if(process.env.EXPECT_COMMIT)assert.equal(v.commit,process.env.EXPECT_COMMIT,'Domain points to unexpected deployment');assert.match(await read('/'),/id="tuner"/);console.log('HTTPS custom domain binding verified: '+v.commit);process.exit(0)}const preview=process.env.PREVIEW_ONLY==='1';assert.equal(v.release,!preview,preview?'Preview must remain noindex':'Production must have been explicitly released');if(process.env.EXPECT_COMMIT)assert.equal(v.commit,process.env.EXPECT_COMMIT,'Production commit differs from main');
const robots=await read('/robots.txt');if(preview)assert.match(robots,/Disallow: \//);else assert.match(robots,/Sitemap:/);const sitemap=preview?'':await read('/sitemap.xml');if(!preview){assert.ok(robots.includes('Sitemap: '+url('/sitemap.xml')));assert.equal((sitemap.match(/<loc>/g)||[]).length,49);for(const p of ['/about/','/privacy/','/terms/','/sources/']){const h=await read(p);assert.match(h,/name="robots" content="index,follow"/,p+' wrong meta robots');assert.ok(h.includes('rel="canonical" href="'+url(p)+'"'));assert.ok(sitemap.includes('<loc>'+url(p)+'</loc>'));if(process.env.EXPECT_CONTACT&&['/about/','/privacy/'].includes(p))assert.ok(hasContact(h,process.env.EXPECT_CONTACT))}}
for(const t of tunings){const r=t.route==='/'?'/':t.route+'/';const h=await read(r);assert.match(h,/<h1>/);if(r==='/'&&process.env.EXPECT_CONTACT)assert.ok(hasContact(h,process.env.EXPECT_CONTACT));if(!preview&&t.indexCandidate){assert.match(h,/name="robots" content="index,follow"/,r+' wrong meta robots');assert.ok(h.includes('rel="canonical" href="'+url(r)+'">'),r+' missing canonical');assert.ok(sitemap.includes('<loc>'+url(r)+'</loc>'),r+' missing sitemap URL')}else{assert.match(h,/noindex,follow/);assert.ok(!sitemap.includes('<loc>'+url(r)+'</loc>'))}}
if(!preview){
 for(const path of ['/tuning/cfcfaf','/tuning/cfcfaf/']){
  let target=new URL(path,base),chain=[];
  for(let i=0;i<6;i++){
   const response=await fetch(target,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(20000)});const location=response.headers.get('location');chain.push({path:target.pathname,hash:target.hash,status:response.status,location});
   await response.body?.cancel();
   if(response.status===200)break;
   assert.ok([301,308].includes(response.status)&&location,'Non-permanent CFCFAF redirect '+JSON.stringify(chain));
   const next=new URL(location,target);if(!location.includes('#'))next.hash=target.hash;
   assert.equal(next.origin,base.origin,'CFCFAF alias must remain canonical');target=next;
  }
  assert.equal(chain.at(-1).status,200,'CFCFAF alias never reached 200');assert.equal(target.pathname,'/tuning/open-f/');assert.equal(target.hash,'#variant=alternate','CFCFAF variant fragment lost');
  console.log('Production CFCFAF alias '+JSON.stringify(chain));
 }
}
console.log('45 live '+(preview?'preview':'production')+' routes, robots, version and indexing state verified');
