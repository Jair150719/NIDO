// Standalone web export for a dedicated HTTPS origin. Never include the demo.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

const dir = fs.mkdtempSync('build/web-')
const local = fs.readFileSync('build/local/index.html', 'utf8')
for (const name of ['_expo', 'assets'])
  fs.cpSync('build/local/' + name, dir + '/' + name, { recursive: true })
for (const name of ['nido-192.png', 'nido-1024.png', 'nido.webmanifest'])
  fs.copyFileSync('dist/' + name, dir + '/' + name)
const html = local.replace('lang="en"', 'lang="es"').replace(
  '</head>',
  `
<meta name="apple-mobile-web-app-capable" content="yes"/>
<meta name="apple-mobile-web-app-title" content="Nido"/>
<link rel="icon" href="/nido-192.png"/>
<link rel="apple-touch-icon" href="/nido-192.png"/>
<link rel="manifest" href="/nido.webmanifest"/>
<script>if('serviceWorker' in navigator) navigator.serviceWorker.register('/nido-worker.js')</script>
</head>`,
)
fs.writeFileSync(dir + '/index.html', html)
const digest = createHash('sha256').update(html).digest('hex').slice(0, 16)
const worker = fs
  .readFileSync('dist/nido-worker.js', 'utf8')
  .replace(/const key="nido-[a-z0-9-]+"/, 'const key="nido-' + digest + '"')
  .replace("url.pathname==='/'&&url.search==='?local=1'", "url.pathname==='/'")
fs.writeFileSync(dir + '/nido-worker.js', worker)
const zip = resolve('Nido-Web-0.4.0.zip')
const tmp = resolve(dir + '.zip')
execFileSync('zip', ['-qr', tmp, '.'], { cwd: dir })
fs.renameSync(tmp, zip)
console.log(dir, zip)
