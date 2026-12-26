const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const { startTestContext } = require('./helpers')
const Booking = require('../src/models/Booking')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('only the publisher accepts requests and transaction rollback restores seats', async () => {
  const driver = await context.createUser('PermissionDriver')
  const passenger = await context.createUser('PermissionPassenger')
  const outsider = await context.createUser('PermissionOutsider')
  const ride = await context.createRide(driver)

  const selfRequest = await context.request('/api/bookings', {
    method: 'POST',
    cookie: driver.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(selfRequest.status, 400)

  const request = await context.request('/api/bookings', {
    method: 'POST',
    cookie: passenger.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(request.status, 201)

  const duplicate = await context.request('/api/bookings', {
    method: 'POST',
    cookie: passenger.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(duplicate.status, 409)

  const passengerAccept = await context.request(
    `/api/bookings/${request.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: passenger.cookie,
      body: { status: 'accepted' },
    },
  )
  assert.equal(passengerAccept.status, 403)

  const outsiderAccept = await context.request(
    `/api/bookings/${request.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: outsider.cookie,
      body: { status: 'accepted' },
    },
  )
  assert.equal(outsiderAccept.status, 403)

  const publisherCancel = await context.request(
    `/api/bookings/${request.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: driver.cookie,
      body: { status: 'cancelled' },
    },
  )
  assert.equal(publisherCancel.status, 403)

  const originalSave = Booking.prototype.save
  Booking.prototype.save = function saveWithInjectedFailure(...args) {
    if (this.status === 'accepted') throw new Error('Injected booking write failure.')
    return originalSave.apply(this, args)
  }

  let rollbackResponse
  try {
    rollbackResponse = await context.request(
      `/api/bookings/${request.data.booking._id}`,
      {
        method: 'PATCH',
        cookie: driver.cookie,
        body: { status: 'accepted' },
      },
    )
  } finally {
    Booking.prototype.save = originalSave
  }
  assert.equal(rollbackResponse.status, 500)

  const rideAfterRollback = await context.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  assert.equal(rideAfterRollback.data.ride.availableSeats, 1)
  const passengerBookings = await context.request('/api/bookings/mine', {
    cookie: passenger.cookie,
  })
  assert.equal(passengerBookings.data.bookings[0].status, 'pending')
})
