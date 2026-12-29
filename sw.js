// Lets the app open without internet. Once a phone is unlocked, the start address shows the trip.
const SHELL='trip-shell',FILES='trip-files',BASE=['./','icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const scope=()=>self.registration.scope;
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!='GET'||u.origin!=location.origin)return;
 if(u.pathname.startsWith('/_blob/')){e.respondWith(caches.open('trip-photos').then(c=>c.match(scope()+u.pathname.slice(1))).then(r=>r||new Response('',{status:404})));return}   // photos added in the app
 if(!u.href.startsWith(scope()))return;
 const p=u.href.slice(scope().length).split(/[?#]/)[0];
 if(p=='trip.json'||p.endsWith('.bin')||p=='sw.js')return;
 e.respondWith((async()=>{
  const files=await caches.open(FILES),shell=await caches.open(SHELL);
  if(q.mode=='navigate'){const r=await files.match(scope()+'page');if(r)return r}
  if(p.startsWith('img/'))return await files.match(scope()+p)||new Response('',{status:404});
  const name=q.mode=='navigate'?'./':p,old=await shell.match(scope()+(name=='./'?'':name));
  const net=fetch(name=='./'?scope():q,{cache:'no-cache'}).then(async r=>{if(r.ok)await shell.put(scope()+(name=='./'?'':name),r.clone());return r});
  if(old){e.waitUntil(net.catch(()=>{}));return old}
  return net})())});
