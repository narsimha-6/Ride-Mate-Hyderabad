const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const { randomInt } = require('node:crypto')
const { startTestContext } = require('./helpers')
const User = require('../src/models/User')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('unauthorized users cannot modify another account, ride, or booking', async () => {
  const publisher = await context.createUser('BoundaryPublisher')
  const passenger = await context.createUser('BoundaryPassenger')
  const outsider = await context.createUser('BoundaryOutsider')
  const ride = await context.createRide(publisher)

  const unauthorizedRideRead = await context.request('/api/rides/mine')
  assert.equal(unauthorizedRideRead.status, 401)

  const rideEdit = await context.request(`/api/rides/${ride._id}`, {
    method: 'PUT',
    cookie: outsider.cookie,
    body: { from: 'Changed by outsider' },
  })
  assert.equal(rideEdit.status, 404)

  const rideCancel = await context.request(`/api/rides/${ride._id}`, {
    method: 'DELETE',
    cookie: outsider.cookie,
  })
  assert.equal(rideCancel.status, 404)

  const bookingRequest = await context.request('/api/bookings', {
    method: 'POST',
    cookie: passenger.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(bookingRequest.status, 201)

  const outsiderBookingUpdate = await context.request(
    `/api/bookings/${bookingRequest.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: outsider.cookie,
      body: { status: 'cancelled' },
    },
  )
  assert.equal(outsiderBookingUpdate.status, 403)

  const ownProfileUpdateWithTargetId = await context.request('/api/auth/profile', {
    method: 'PATCH',
    cookie: outsider.cookie,
    body: {
      userId: publisher.id,
      id: publisher.id,
      name: 'Updated own account',
    },
  })
  assert.equal(ownProfileUpdateWithTargetId.status, 200)
  assert.equal(ownProfileUpdateWithTargetId.data.user.id, outsider.id)
  assert.equal(
    Object.prototype.hasOwnProperty.call(ownProfileUpdateWithTargetId.data.user, 'password'),
    false,
  )

  const publisherAfter = await User.findById(publisher.id)
  const outsiderAfter = await User.findById(outsider.id)
  assert.equal(publisherAfter.name, 'BoundaryPublisher')
  assert.equal(outsiderAfter.name, 'Updated own account')

  const forgedRegistration = await context.request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Role Escalation Attempt',
      email: `role-attempt-${Date.now()}@example.test`,
      mobile: `9${randomInt(100000000, 1000000000)}`,
      password: 'Strong-test-password-2026',
      role: 'admin',
      isActive: false,
    },
  })
  assert.equal(forgedRegistration.status, 201)
  assert.equal(forgedRegistration.data.user.role, 'user')
  context.trackUserId(forgedRegistration.data.user.id)
})

test('CORS reflects only the configured frontend origin', async () => {
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173'
  const allowedResponse = await context.request('/api/health', {
    headers: { Origin: allowedOrigin },
  })
  assert.equal(allowedResponse.response.headers.get('access-control-allow-origin'), allowedOrigin)
  assert.equal(allowedResponse.response.headers.get('access-control-allow-credentials'), 'true')

  const deniedResponse = await context.request('/api/health', {
    headers: { Origin: 'https://untrusted.example' },
  })
  assert.equal(deniedResponse.response.headers.get('access-control-allow-origin'), null)
})
