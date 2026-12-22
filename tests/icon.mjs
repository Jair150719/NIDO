import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
const p = await b.newPage({ viewport: { width: 1024, height: 1024 } })
await p.setContent('<style>body{margin:0}</style>' + fs.readFileSync('assets/icon.svg', 'utf8'))
await p.screenshot({ path: 'assets/icon.png' })
await b.close()
