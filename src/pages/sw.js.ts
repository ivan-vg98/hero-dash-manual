import fs from 'node:fs';
import { sections } from '../data/manual';

// Service worker generado en build: precachea todas las páginas e imágenes para uso offline.
export function GET() {
  const imgs = fs.readdirSync('public/img').map((f) => `/img/${f}`);
  const urls = ['/', '/partes', '/servicios', '/accesorios', '/tramites', '/search.json', ...sections.map((s) => `/${s.slug}`), ...imgs, '/manifest.webmanifest', '/icon-192.png'];
  const version = `v-${Date.now()}`;
  const code = `const CACHE='${version}';const URLS=${JSON.stringify(urls)};
const ASSETS=async c=>{const h=await (await fetch('/')).text();return c.addAll([...new Set(h.match(/\\/_astro\\/[^"'\\s)]+/g)||[])]);};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS).then(()=>ASSETS(c))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;})));});`;
  return new Response(code, { headers: { 'Content-Type': 'text/javascript' } });
}
