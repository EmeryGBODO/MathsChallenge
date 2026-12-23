import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const root=path.resolve('out');
function walk(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(p,x.name)):[path.join(p,x.name)])}
const entries=walk(root).filter(f=>!f.endsWith('/sw.js')&&!f.endsWith('.map')&&!f.endsWith('404.html')&&!f.includes('/404/')&&!f.includes('/.openai/'));
const urls=entries.map(f=>'/'+path.relative(root,f).split(path.sep).map(encodeURIComponent).join('/'));
const pages=['/',...(fs.existsSync(path.join(root,'admin/index.html'))?['/admin/']:[])];
const v=crypto.createHash('sha256').update(entries.map(f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')).join('')).digest('hex').slice(0,12);
const code=`const CACHE="maths-challenge-${v}",PAGES=${JSON.stringify(pages)},ASSETS=${JSON.stringify([...new Set([...pages,...urls])])};
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("maths-challenge-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==self.location.origin)return;
 if(e.request.mode==="navigate"){
  const key=u.pathname==="/admin"?"/admin/":u.pathname;
  if(!PAGES.includes(key))return;
  e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&r.headers.get("content-type")?.includes("text/html")){const c=await caches.open(CACHE);await c.put(key,r.clone())}return r}).catch(()=>caches.match(key)));return;
 }
 if(ASSETS.includes(u.pathname))e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});`;
fs.writeFileSync(path.join(root,'sw.js'),code);console.log('PWA:',urls.length,'assets, version',v);
