const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { startTestContext } = require('./helpers')
const User = require('../src/models/User')
const {
  createSessionCookieOptions,
  getSessionTtlSeconds,
  getTrustProxyHops,
} = require('../src/config/session')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('password change revokes old sessions and keeps the current user signed in', async () => {
  const user = await context.createUser('PasswordChange')
  const originalSession = await context.request('/api/auth/me', {
    cookie: user.cookie,
  })
  assert.equal(originalSession.status, 200)
  assert.equal(Object.prototype.hasOwnProperty.call(originalSession.data.user, 'password'), false)

  const secondLogin = await context.request('/api/auth/login', {
    method: 'POST',
    body: {
      identifier: user.email,
      password: 'RideMate-test-password-2026',
    },
  })
  assert.equal(secondLogin.status, 200)
  const secondSessionCookie = secondLogin.response.headers.get('set-cookie')?.split(';')[0]
  assert.ok(secondSessionCookie)

  const passwordChange = await context.request('/api/auth/password', {
    method: 'PATCH',
    cookie: user.cookie,
    body: {
      currentPassword: 'RideMate-test-password-2026',
      newPassword: 'RideMate-new-password-2026',
    },
  })
  assert.equal(passwordChange.status, 200)
  const refreshedCookie = passwordChange.response.headers.get('set-cookie')?.split(';')[0]
  assert.ok(refreshedCookie)
  assert.notEqual(refreshedCookie, user.cookie)

  const revokedSession = await context.request('/api/auth/me', { cookie: user.cookie })
  assert.equal(revokedSession.status, 401)

  const revokedSecondSession = await context.request('/api/auth/me', {
    cookie: secondSessionCookie,
  })
  assert.equal(revokedSecondSession.status, 401)

  const refreshedSession = await context.request('/api/auth/me', { cookie: refreshedCookie })
  assert.equal(refreshedSession.status, 200)

  const oldPasswordLogin = await context.request('/api/auth/login', {
    method: 'POST',
    body: {
      identifier: user.email,
      password: 'RideMate-test-password-2026',
    },
  })
  assert.equal(oldPasswordLogin.status, 401)

  const newPasswordLogin = await context.request('/api/auth/login', {
    method: 'POST',
    body: {
      identifier: user.email,
      password: 'RideMate-new-password-2026',
    },
  })
  assert.equal(newPasswordLogin.status, 200)
  assert.equal(Object.prototype.hasOwnProperty.call(newPasswordLogin.data.user, 'password'), false)

  const storedUser = await User.findById(user.id).select('+sessionVersion')
  assert.equal(storedUser.sessionVersion, 1)
})

test('Mongo-backed sessions persist across restarts and are shared between instances', async () => {
  const user = await context.createUser('PersistentSession')
  assert.equal((await context.request('/api/auth/me', { cookie: user.cookie })).status, 200)

  await context.restartServer()
  assert.equal((await context.request('/api/auth/me', { cookie: user.cookie })).status, 200)

  const secondInstance = await context.startAdditionalInstance()
  try {
    assert.equal((await secondInstance.request('/api/auth/me', { cookie: user.cookie })).status, 200)

    const logout = await secondInstance.request('/api/auth/logout', {
      method: 'POST',
      cookie: user.cookie,
    })
    assert.equal(logout.status, 200)
    assert.equal((await context.request('/api/auth/me', { cookie: user.cookie })).status, 401)
  } finally {
    await secondInstance.close()
  }

  const indexes = await User.db.db.collection('sessions').indexes()
  const ttlIndex = indexes.find((index) => index.key.expires === 1)
  assert.ok(ttlIndex)
  assert.equal(ttlIndex.expireAfterSeconds, 0)
})

test('production session cookies use Secure and development cookies retain local HTTP support', () => {
  assert.equal(createSessionCookieOptions('production').secure, true)
  assert.equal(createSessionCookieOptions('development').secure, false)
  assert.equal(createSessionCookieOptions('production').httpOnly, true)
  assert.equal(createSessionCookieOptions('production').sameSite, 'lax')
  assert.equal(createSessionCookieOptions('production').maxAge, 24 * 60 * 60 * 1000)
  assert.equal(getSessionTtlSeconds('3600'), 3600)
  assert.equal(getTrustProxyHops('2'), 2)
  assert.throws(() => getSessionTtlSeconds('0'), /positive whole number/)
  assert.throws(() => getTrustProxyHops('-1'), /non-negative whole number/)
})

test('production Express sessions emit a Secure cookie behind the trusted proxy', () => {
  const backendPath = path.join(__dirname, '..')
  const source = `
    require('dotenv').config()
    const session = require('express-session')
    const createApp = require('./src/app')
    const app = createApp({ store: new session.MemoryStore() })
    app.get('/_test/session-cookie', (req, res) => {
      req.session.securityProbe = true
      res.json({ ok: true })
    })
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/_test/session-cookie', {
          headers: { 'x-forwarded-proto': 'https' },
        })
        const cookie = response.headers.get('set-cookie') || ''
        console.log('SECURE_COOKIE=' + cookie.toLowerCase().includes('; secure'))
      } catch (error) {
        console.error(error.message)
        process.exitCode = 1
      } finally {
        server.closeAllConnections()
        server.close()
      }
    })
  `
  const result = spawnSync(process.execPath, ['-e', source], {
    cwd: backendPath,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', TRUST_PROXY_HOPS: '1' },
    timeout: 15000,
  })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /SECURE_COOKIE=true/)
})

test('production app startup refuses to fall back to the in-memory session store', () => {
  const result = spawnSync(
    process.execPath,
    ['-e', "require('dotenv').config(); require('./src/app')()"],
    {
      cwd: path.join(__dirname, '..'),
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'production' },
      timeout: 15000,
    },
  )

  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /A persistent session store is required in production/)
})
