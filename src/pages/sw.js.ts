import fs from 'node:fs';
import { sections } from '../data/manual';
import { asset, page } from '../scripts/url';

// Service worker generado en build: precachea todas las páginas e imágenes para uso offline.
export function GET() {
  const imgs = fs.readdirSync('public/img').map((f) => asset(`/img/${f}`));
  const pages = ['/', '/partes', '/servicios', '/accesorios', '/tramites', ...sections.map((s) => `/${s.slug}`)].map(page);
  const urls = [...pages, ...imgs, ...['/search.json', '/manifest.webmanifest', '/icon-192.png'].map(asset)];
  // El prefijo evita borrar cachés de otros proyectos: todos comparten el origen usuario.github.io.
  const prefix = 'hero-dash-';
  const version = `${prefix}${Date.now()}`;
  const code = `const CACHE='${version}';const URLS=${JSON.stringify(urls)};
const ASSETS=async c=>{const h=await (await fetch('${page('/')}')).text();return c.addAll([...new Set(h.match(/[^"'\\s(=]*\\/_astro\\/[^"'\\s)]+/g)||[])]);};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(URLS).then(()=>ASSETS(c))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('${prefix}')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));}return res;})));});`;
  return new Response(code, { headers: { 'Content-Type': 'text/javascript' } });
}
