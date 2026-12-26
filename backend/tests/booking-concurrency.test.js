const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const { startTestContext } = require('./helpers')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('concurrent acceptances cannot reserve more seats than capacity', async () => {
  const driver = await context.createUser('ConcurrentDriver')
  const passengers = await Promise.all([
    context.createUser('ConcurrentOne'),
    context.createUser('ConcurrentTwo'),
    context.createUser('ConcurrentThree'),
  ])
  const ride = await context.createRide(driver, { seatCapacity: 1 })
  const requests = await Promise.all(
    passengers.map((passenger) =>
      context.request('/api/bookings', {
        method: 'POST',
        cookie: passenger.cookie,
        body: { rideId: ride._id },
      }),
    ),
  )
  assert.ok(requests.every((response) => response.status === 201))

  const results = await Promise.all(
    requests.map((response) =>
      context.request(`/api/bookings/${response.data.booking._id}`, {
        method: 'PATCH',
        cookie: driver.cookie,
        body: { status: 'accepted' },
      }),
    ),
  )
  assert.equal(results.filter((result) => result.status === 200).length, 1)
  assert.equal(results.filter((result) => result.status === 409).length, 2)

  const finalRide = await context.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  assert.equal(finalRide.data.ride.availableSeats, 0)
  const received = await context.request('/api/bookings/received', {
    cookie: driver.cookie,
  })
  assert.equal(
    received.data.bookings.filter((booking) => booking.status === 'accepted').length,
    1,
  )
})
