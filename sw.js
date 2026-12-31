// Lets the app open without internet. Once a phone is unlocked, the start address shows the trip.
const SHELL='trip-shell',FILES='trip-files',BASE=['./','lotus-180.png','lotus-192.png','lotus-512.png','manifest.webmanifest'];
let old=false;   // true when this replaces an earlier version
self.addEventListener('install',e=>e.waitUntil(caches.has(SHELL).then(h=>{old=h;return caches.open(SHELL)}).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
// A phone that still shows the earlier start page (install steps) loads it again, so the new name and icon are the ones that get installed. An opened trip is left alone.
self.addEventListener('activate',e=>e.waitUntil((async()=>{await self.clients.claim();if(!old||await(await caches.open(FILES)).match(scope()+'page'))return;
 for(const c of await self.clients.matchAll({type:'window'})){const u=new URL(c.url);u.searchParams.set('v','lotus');c.navigate(u.href).catch(()=>{})}})()));
const ONCE="(()=>{\n // The opening screen plays once per opening. When the app reloads itself (after installing, or for a newer version) the next page goes on where the last one was.\n const s=document.getElementById('splash'),K='trip-opening';if(!s)return;let r=null;try{r=JSON.parse(sessionStorage.getItem(K))}catch{}\n const n=performance.getEntriesByType('navigation')[0],put=()=>{try{sessionStorage.setItem(K,JSON.stringify(r))}catch{}};\n new MutationObserver(()=>{if(s.classList.contains('off')){r.done=1;put()}}).observe(s,{attributes:true,attributeFilter:['class']});\n if(!r||!n||n.type!='reload'){r={t:Date.now()};put();return}\n const gone=Date.now()-r.t;if(r.done)s.style.display='none';else for(const a of s.getAnimations({subtree:true}))a.currentTime=gone;\n addEventListener('DOMContentLoaded',()=>setTimeout(()=>s.click(),r.done?0:Math.max(0,2800-gone)));\n})();\n";   // once.js, put in by build.py
// The trip page saved on a phone gets the current name and icon, and the script that keeps the opening screen from playing twice
const named=async r=>{try{const t=await r.clone().text(),i=t.indexOf('</script>'),h=t.slice(0,i).replace(/(name="apple-mobile-web-app-title" content=")[^"]*/,'$1Travel Bee').replace(/(rel="apple-touch-icon" href=")[^"]*/,'$1lotus-180.png').replace(/<title>[^<]*/,'<title>Travel Bee');return new Response(h+t.slice(i).replace(/<div id="splash">[\s\S]*?<\/p><\/div>/,m=>m+'<script>'+ONCE+'</scr'+'ipt>'),{headers:{'content-type':'text/html; charset=utf-8'}})}catch{return r}};
const scope=()=>self.registration.scope;
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!='GET'||u.origin!=location.origin)return;
 if(u.pathname.startsWith('/_blob/')){e.respondWith(caches.open('trip-photos').then(c=>c.match(scope()+u.pathname.slice(1))).then(r=>r||new Response('',{status:404})));return}   // photos added in the app
 if(!u.href.startsWith(scope()))return;
 const p=u.href.slice(scope().length).split(/[?#]/)[0];
 if(p=='trip.json'||p.endsWith('.bin')||p=='sw.js')return;
 e.respondWith((async()=>{
  const files=await caches.open(FILES),shell=await caches.open(SHELL);
  if(q.mode=='navigate'){const r=await files.match(scope()+'page');if(r)return named(r)}
  if(p.startsWith('img/'))return await files.match(scope()+p)||new Response('',{status:404});
  const name=q.mode=='navigate'?'./':p,old=await shell.match(scope()+(name=='./'?'':name));
  const net=fetch(name=='./'?scope():q,{cache:'no-cache'}).then(async r=>{if(r.ok)await shell.put(scope()+(name=='./'?'':name),r.clone());return r});
  if(old){e.waitUntil(net.catch(()=>{}));return old}
  return net})())});
