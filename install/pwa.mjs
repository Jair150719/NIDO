// Publish only the local package as an installable application. Demo assets are not cached.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const dir = 'build/local'
for (const folder of ['assets', '_expo'])
  fs.cpSync(dir + '/' + folder, 'dist/' + folder, { recursive: true })
fs.copyFileSync('assets/icon.png', 'dist/nido-1024.png')
fs.copyFileSync('install/android/res/drawable-nodpi/icon.png', 'dist/nido-192.png')
fs.writeFileSync(
  'dist/nido.webmanifest',
  JSON.stringify({
    name: 'Nido',
    short_name: 'Nido',
    lang: 'es',
    start_url: '/?local=1',
    scope: '/',
    display: 'standalone',
    theme_color: '#FFFBF8',
    background_color: '#FFFBF8',
    icons: [192, 1024].map((size) => ({
      src: '/nido-' + size + '.png',
      sizes: size + 'x' + size,
      type: 'image/png',
    })),
  }),
)
const script = /<script src="[^"]+" defer><\/script>/g
const local = fs.readFileSync(dir + '/index.html', 'utf8')
const demo = fs.readFileSync('dist/index.html', 'utf8')
const modules = (source) =>
  Array.from(source.matchAll(/<script src="([^"]+)" defer/g), (match) => match[1])
if (!modules(demo).length) throw Error('Regenera la demo antes de instalar la versión local.')
const html = demo
  .replace('lang="en"', 'lang="es"')
  .replace(script, '')
  .replace(
    '</head>',
    `
<link rel="icon" href="/nido-192.png"/>
<script>
const local=location.search==='?local=1'||location.pathname==='/instalar';
if(local){
 history.replaceState(null,'','/?local=1');
 document.write('<meta name="apple-mobile-web-app-capable" content="yes"/><meta name="apple-mobile-web-app-title" content="Nido"/><link rel="apple-touch-icon" href="/nido-192.png"/><link rel="manifest" href="/nido.webmanifest"/>');
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/nido-worker.js');
}
const scripts=local?${JSON.stringify(modules(local))}:${JSON.stringify(modules(demo))};
for(const src of scripts)document.write('<script src="'+src+'" defer><\\/script>');
</script></head>`,
  )
fs.writeFileSync('dist/index.html', html)
fs.writeFileSync('dist/instalar.html', html)
const paths = [
  '/?local=1',
  '/nido-192.png',
  '/nido-1024.png',
  '/nido.webmanifest',
  ...fs
    .readdirSync(dir, { recursive: true })
    .filter((x) => !['index.html', 'metadata.json'].includes(x) && fs.statSync(dir + '/' + x).isFile())
    .map((x) => '/' + x),
]
const digest = createHash('sha256').update(html).digest('hex').slice(0, 16)
fs.writeFileSync(
  'dist/nido-worker.js',
  `const key="nido-${digest}",paths=${JSON.stringify(paths)};
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(cache=>cache.addAll(paths)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nido-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==location.origin||event.request.method!=='GET')return
 const name=(url.pathname==='/'&&url.search==='?local=1')||url.pathname==='/instalar'?'/?local=1':url.pathname
 if(paths.includes(name))event.respondWith(caches.open(key).then(async c=>(await c.match(name))||fetch(event.request)))
})`,
)
