import {firefox,webkit} from 'playwright';
import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
import {tunings} from '../src/tunings.mjs';
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'inherit'}),base='http://127.0.0.1:4173';
try{
 for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 for(const engine of [firefox,webkit]){
  const browser=await engine.launch({headless:true});
  try{const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const t of tunings){const res=await page.goto(base+(t.route==='/'?'/':t.route+'/'));assert.equal(res.status(),200,t.route);if(t.midi.length){await page.locator('#strings .string').first().waitFor();assert.equal(await page.locator('#strings .string').count(),t.midi.length,t.route)}else if(t.instrument==='chromatic'){await page.waitForFunction(()=>document.querySelector('#mode')?.value==='chromatic')}else await page.locator('#tuning-search').waitFor();const dims=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);assert.ok(dims[0]<=dims[1]+2,t.route+' overflow '+dims);assert.deepEqual(errors,[],t.route)}
  await page.goto(base+'/tuning/cfcfaf');await page.waitForFunction(()=>document.querySelector('#variant')?.value==='alternate'&&document.querySelector('#strings .note-lock')?.textContent==='C2');assert.equal(await page.locator('#strings .note-lock').count(),6);
  await page.goto(base+'/tuning/drop-c/');await page.locator('#strings .tone-button').first().click();await page.waitForFunction(()=>document.querySelector('#reading-label')?.textContent==='REFERENCE NOTE');await page.locator('#stop-tone').click();assert.deepEqual(errors,[]);
  console.log(engine.name()+': 45 routes, mobile layout, alias and reference playback UI; no physical microphone claim');
  }finally{await browser.close()}
 }
}finally{server.kill()}
