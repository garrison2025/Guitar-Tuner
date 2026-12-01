import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {INDEXNOW_HOST,INDEXNOW_KEY,INDEXNOW_FILE,submission} from '../src/indexnow.mjs';
const base='https://'+INDEXNOW_HOST;
async function read(path){const r=await fetch(base+path,{signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});assert.equal(r.status,200,path);return r.text()}
const v=JSON.parse(await read('/version.json'));assert.equal(v.release,true);assert.equal(v.commit,process.env.EXPECT_COMMIT);assert.equal((await read(INDEXNOW_FILE)).trim(),INDEXNOW_KEY);
const body=submission(await read('/sitemap.xml'));
const response=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
const report={checkedAt:new Date().toISOString(),commit:v.commit,endpoint:'https://api.indexnow.org/indexnow',status:response.status,submitted:body.urlList.length,result:response.status===200?'accepted':response.status===202?'received; key validation pending':'not accepted'};
await fs.mkdir('publication-reports',{recursive:true});await fs.writeFile('publication-reports/indexnow.json',JSON.stringify(report,null,2));console.log('IndexNow '+JSON.stringify(report));assert.ok([200,202].includes(response.status),'IndexNow returned '+response.status);
