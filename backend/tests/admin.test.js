const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const { startTestContext } = require('./helpers')
const User = require('../src/models/User')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('admin endpoints restrict access and allow reversible user status management', async () => {
  const admin = await context.createUser('AdminUser')
  const regularUser = await context.createUser('ManagedUser')
  await User.findByIdAndUpdate(admin.id, { $set: { role: 'admin' } })

  const unauthenticated = await context.request('/api/admin/users')
  assert.equal(unauthenticated.status, 401)

  const forbidden = await context.request('/api/admin/users', {
    cookie: regularUser.cookie,
  })
  assert.equal(forbidden.status, 403)

  const userList = await context.request('/api/admin/users', {
    cookie: admin.cookie,
  })
  assert.equal(userList.status, 200)
  const listedUser = userList.data.users.find((user) => user._id === regularUser.id)
  assert.ok(listedUser)
  assert.equal(listedUser.isActive, true)
  assert.equal(Object.prototype.hasOwnProperty.call(listedUser, 'password'), false)

  const selfDeactivation = await context.request(
    `/api/admin/users/${admin.id}/status`,
    {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { isActive: false },
    },
  )
  assert.equal(selfDeactivation.status, 409)

  const deactivate = await context.request(
    `/api/admin/users/${regularUser.id}/status`,
    {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { isActive: false },
    },
  )
  assert.equal(deactivate.status, 200)
  assert.equal(deactivate.data.user.isActive, false)

  const inactiveLogin = await context.request('/api/auth/login', {
    method: 'POST',
    body: {
      identifier: regularUser.email,
      password: 'RideMate-test-password-2026',
    },
  })
  assert.equal(inactiveLogin.status, 403)

  const inactiveSession = await context.request('/api/auth/me', {
    cookie: regularUser.cookie,
  })
  assert.equal(inactiveSession.status, 401)

  const reactivate = await context.request(
    `/api/admin/users/${regularUser.id}/status`,
    {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { isActive: true },
    },
  )
  assert.equal(reactivate.status, 200)
  assert.equal(reactivate.data.user.isActive, true)

  const invalidStatus = await context.request(
    `/api/admin/users/${regularUser.id}/status`,
    {
      method: 'PATCH',
      cookie: admin.cookie,
      body: { isActive: 'false' },
    },
  )
  assert.equal(invalidStatus.status, 400)
})
