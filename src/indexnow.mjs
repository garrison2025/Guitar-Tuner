// IndexNow verification keys are deliberately public, not account credentials.
export const INDEXNOW_HOST='guitartuningtools.com';
export const INDEXNOW_KEY='4fb85c2d29173cfffe0eac404d9f4721c';
export const INDEXNOW_FILE='/'+INDEXNOW_KEY+'.txt';
export function submission(sitemap){
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 if(urls.length!==49||new Set(urls).size!==49||urls.some(s=>{const u=new URL(s);return u.origin!=='https://'+INDEXNOW_HOST||u.search||u.hash}))throw Error('Unexpected canonical sitemap');
 return {host:INDEXNOW_HOST,key:INDEXNOW_KEY,keyLocation:'https://'+INDEXNOW_HOST+INDEXNOW_FILE,urlList:urls};
}
