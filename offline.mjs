import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((i) => i.isFile() && !["_headers", "sw.js"].includes(i.name))
  .map((i) => i.parentPath.slice(4) + "/" + i.name)
  .sort();
const h = createHash("sha256");
files.forEach((f) => h.update(readFileSync("dist" + f)));
writeFileSync(
  "dist/sw.js",
  `
// Pages redirects /index.html to /. A cached redirect cannot serve navigation.
const cache='air-v2-${h.digest("hex").slice(0, 16)}',paths=${JSON.stringify(files.map((f) => (f === "/index.html" ? "/" : f)))};
self.addEventListener('install', e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())))
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('air-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch', e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET')return
 const path=e.request.mode==='navigate'?'/':url.pathname
 if(paths.includes(path))e.respondWith(caches.open(cache).then(c=>c.match(path)).then(r=>r||fetch(e.request)))
})
`,
);
