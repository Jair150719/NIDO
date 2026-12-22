// Local only. No HTTP request escapes the test harness, including Realtime sockets.
// The compiled Android assets, Supabase client and Postgres functions are real.
// Authentication, the network, Storage and Android's key wrapper are substitutes.
import { chromium } from 'playwright'
import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
const apk = 'Nido.apk',
  origin = 'https://appassets.androidplatform.net'
const assets = new Map(),
  issued = new Map(),
  errors = [],
  requests = [],
  pages = []
const sql = readFileSync('Nido-para-dos.sql', 'utf8')
const web = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'],
})
const ids = [randomUUID(), randomUUID()]
function asset(name) {
  if (!assets.has(name))
    assets.set(
      name,
      execFileSync('unzip', ['-p', apk, 'assets/www/' + name], {
        maxBuffer: 16e6,
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    )
  return assets.get(name)
}
const html = asset('index.html').toString(),
  endpoint = html.match(/https:\/\/[a-z0-9]{20}\.supabase\.co/)[0]
const jwt = (id) => {
  const encode = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const access =
    encode({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    encode({ sub: id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }) +
    '.dGVzdA'
  issued.set('Bearer ' + access, id)
  return access
}
async function device() {
  const context = await web.newContext({
    viewport: { width: 375, height: 755 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  await context.routeWebSocket('**/*', (ws) => {
    ws.onMessage(() => {})
  })
  await context.route('**/*', async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname
    if (url.origin === origin) {
      try {
        return await route.fulfill({
          body: asset(path === '/' ? 'index.html' : path.slice(1)),
          contentType: path.endsWith('.js')
            ? 'application/javascript'
            : path.endsWith('.png')
              ? 'image/png'
              : path.endsWith('.ttf')
                ? 'font/ttf'
                : 'text/html',
        })
      } catch {
        return route.fulfill({ status: 404 })
      }
    }
    if (url.origin !== endpoint) {
      errors.push(path)
      return route.abort()
    }
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(data),
        headers: {
          'access-control-allow-origin': origin,
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET, POST, OPTIONS',
        },
      })
    if (request.method() === 'OPTIONS') return reply({})
    const input = request.postDataJSON() || {}
    if (path === '/auth/v1/token') {
      const id = ids[['a@example.invalid', 'b@example.invalid'].indexOf(input.email)]
      if (!id || input.password !== 'test-pass-only')
        return reply({ message: 'Invalid login credentials', error_code: 'invalid_credentials' }, 400)
      return reply({
        access_token: jwt(id),
        refresh_token: randomUUID(),
        token_type: 'bearer',
        expires_in: 3600,
        user: {
          id,
          email: input.email,
          role: 'authenticated',
          app_metadata: { provider: 'email' },
          user_metadata: {},
        },
      })
    }
    const id = issued.get(request.headers().authorization)
    if (!id) return reply({ message: 'No session' }, 401)
    if (path === '/auth/v1/logout') return reply({})
    requests.push([id, path, input])
    try {
      const result = await db.transaction(async (tx) => {
        await tx.exec('set local role authenticated')
        await tx.query("select set_config('nido.identity',$1,true)", [id])
        if (path === '/rest/v1/closing_statements')
          return (await tx.query('select * from public.closing_statements')).rows
        if (path === '/rest/v1/rpc/snapshot')
          return (await tx.query('select public.snapshot() v')).rows[0].v
        if (path === '/rest/v1/rpc/nido_action')
          return (
            await tx.query('select public.nido_action($1,$2::jsonb) v', [
              input.action,
              JSON.stringify(input.payload),
            ])
          ).rows[0].v
        if (path === '/rest/v1/rpc/nido_share_expense')
          return (
            await tx.query('select public.nido_share_expense($1::jsonb) v', [
              JSON.stringify(input.payload),
            ])
          ).rows[0].v
        throw Error(path)
      })
      return reply(result)
    } catch (e) {
      console.error('RPC', path, e.message)
      return reply({ code: 'P0001', message: e.message }, 400)
    }
  })
  await context.addInitScript(() => {
    window.actions = []
    window.NidoInvite = {
      setup(step) {
        window.actions.push(step)
      },
      copyInstallation() {
        window.actions.push('copy')
        return true
      },
      share(code) {
        window.invite = code
      },
    }
    const saved = () => JSON.parse(localStorage.getItem('testVault') || '{}')
    window.NidoVault = {
      profile: () => saved().id || '',
      remember(id, key) {
        localStorage.setItem('testVault', JSON.stringify({ id, key }))
        return true
      },
      restore: () => saved().key || '',
    }
  })
  const page = await context.newPage()
  pages.push(page)
  page.setDefaultTimeout(10500)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('console', m.text().slice(0, 215))
  })
  await page.goto(origin)
  const el = (t) => page.getByText(t, { exact: true }).last()
  const see = (t) => el(t).waitFor()
  const tap = async (t) => {
    await el(t).tap()
    await page.waitForTimeout(175)
  }
  const press = async (name) => {
    await page.getByRole('button', { name, exact: true }).last().tap()
    await page.waitForTimeout(175)
  }
  const fill = (t, v) => page.getByLabel(t, { exact: true }).last().fill(v)
  const login = async (who) => {
    await fill('Correo', who + '@example.invalid')
    await fill('Contraseña', 'test-pass-only')
    await tap('Entrar')
    await see('Finanzas')
  }
  const reload = async () => {
    await page.reload()
    await see('Finanzas')
  }
  const toggle = () => page.getByRole('switch', { name: 'En pareja' }).tap()
  return { page, tap, press, see, el, login, reload, fill, toggle }
}
try {
  await db.exec(`create schema auth; create role anon;create role service_role; create role authenticated;
create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql as $$select current_setting('nido.identity')::uuid$$;
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text,owner_id text);
alter table storage.objects enable row level security;
grant usage on schema storage,auth to authenticated; grant select,insert on storage.objects to authenticated;`)
  for (const id of ids) await db.query('insert into auth.users(id) values ($1)', [id])
  await db.exec(sql)
  const a = await device(),
    b = await device()
  await a.see('Iniciar sesión')
  await a.see('Nido')
  assert.doesNotMatch(await a.page.locator('body').innerText(), /Nido Internet/i)
  await a.page.waitForTimeout(650)
  await a.page.screenshot({ path: 'build/v4-login.png' })
  assert.equal(execFileSync('unzip', ['-p', apk, 'assets/setup.sql'], { encoding: 'utf8' }), sql)
  await a.tap('Configurar por primera vez')
  await a.tap('Abrir ajustes de Supabase')
  await a.tap('Siguiente')
  await a.tap('Abrir usuarios')
  await a.page.screenshot({ path: 'build/v4-users.png' })
  await a.tap('Ya veo las dos cuentas')
  await a.tap('Copiar SQL')
  await a.tap('Abrir editor SQL')
  await a.page.screenshot({ path: 'build/v4-sql.png' })
  assert.deepEqual(await a.page.evaluate(() => window.actions), [0, 1, 'copy', 2])
  await a.tap('Continuar')
  await a.tap('Ir al inicio de sesión')
  console.log('Guía de alta y SQL incluido verificados')
  await a.login('a')
  await b.login('b')
  await a.tap('Finanzas')
  await a.tap('Ingreso')
  await a.fill('Importe · PEN', '1723.12')
  await a.fill('Concepto', 'Sueldo privado')
  await a.tap('Guardar')
  await a.see('S/ 1,723.12')
  await a.reload()
  await a.tap('Finanzas')
  await a.see('S/ 1,723.12')
  await a.press('Volver')
  console.log('Reinicio con sesión y saldo conservados')
  await a.tap('Vincular pareja')
  await a.tap('Crear código de invitación')
  await a.tap('Compartir código')
  const code = await a.page.evaluate(() => window.invite)
  assert.match(code, /^[0-9a-f]{32}$/)
  await b.tap('Vincular pareja')
  await b.fill('¿Recibiste un código?', code.toUpperCase())
  await b.tap('Aceptar y vincular')
  await a.see('Pareja vinculada')
  await a.tap('Ir a Inicio')
  await b.reload()
  console.log('Vínculo remoto confirmado')
  await b.page.goto('about:blank')
  await a.tap('Chat')
  await a.fill('Mensaje', 'Te espero en la plaza')
  await a.press('Enviar')
  await a.see('Te espero en la plaza')
  await b.page.goto(origin)
  await b.tap('Chat')
  await b.see('Te espero en la plaza')
  console.log('Mensaje recibido tras volver a abrir el otro teléfono')
  await a.press('Abrir Finanzas')
  await a.toggle()
  await a.tap('Aceptar y enviar propuesta')
  await b.reload()
  await b.tap('Finanzas')
  await b.see('S/ 0.00')
  await b.toggle()
  await b.tap('Aceptar propuesta')
  await a.reload()
  await a.tap('Finanzas')
  await a.toggle()
  await a.see('Fondo común')
  await a.tap('Ingreso')
  await a.fill('Importe · PEN', '520')
  await a.tap('Guardar')
  await a.see('S/ 520.00')
  await b.reload()
  await b.tap('Finanzas')
  await b.see('S/ 0.00')
  await b.toggle()
  await b.see('S/ 520.00')
  assert.doesNotMatch(JSON.stringify(requests), /172312|Sueldo privado/)
  await a.toggle()
  await a.see('S/ 1,723.12')
  console.log('Acuerdo y saldo común sin enviar el sueldo al servidor')
  await a.press('Volver')
  await a.press('Mi perfil')
  await a.tap('Cerrar sesión')
  await a.see('Iniciar sesión')
  await a.see('Nido')
  assert.doesNotMatch(await a.page.locator('body').innerText(), /Nido Internet/i)
  await a.login('b')
  await a.tap('Finanzas')
  await a.see('S/ 0.00')
  assert.deepEqual(errors, [])
  console.log('Cambio de identidad en el mismo teléfono sin mezclar perfiles')
} catch (e) {
  for (const p of pages) console.error((await p.locator('body').innerText()).slice(0, 430))
  throw e
} finally {
  await web.close()
  await db.close()
}
