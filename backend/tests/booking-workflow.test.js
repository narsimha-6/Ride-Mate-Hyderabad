const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const { startTestContext } = require('./helpers')
const Ride = require('../src/models/Ride')

let context

before(async () => {
  context = await startTestContext()
})

after(async () => {
  if (context) await context.close()
})

test('rejecting preserves seats; accepting and cancelling releases the seat', async () => {
  const driver = await context.createUser('Driver')
  const rejectedPassenger = await context.createUser('Rejected')
  const acceptedPassenger = await context.createUser('Accepted')
  const ride = await context.createRide(driver, { seatCapacity: 1 })

  const rejectedRequest = await context.request('/api/bookings', {
    method: 'POST',
    cookie: rejectedPassenger.cookie,
    body: { rideId: ride._id },
  })
  const acceptedRequest = await context.request('/api/bookings', {
    method: 'POST',
    cookie: acceptedPassenger.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(rejectedRequest.status, 201)
  assert.equal(acceptedRequest.status, 201)

  const rejection = await context.request(
    `/api/bookings/${rejectedRequest.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: driver.cookie,
      body: { status: 'rejected' },
    },
  )
  assert.equal(rejection.status, 200)

  let rideState = await context.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  assert.equal(rideState.data.ride.availableSeats, 1)

  const acceptance = await context.request(
    `/api/bookings/${acceptedRequest.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: driver.cookie,
      body: { status: 'accepted' },
    },
  )
  assert.equal(acceptance.status, 200)

  rideState = await context.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  assert.equal(rideState.data.ride.seatCapacity, 1)
  assert.equal(rideState.data.ride.availableSeats, 0)

  const cancellation = await context.request(
    `/api/bookings/${acceptedRequest.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: acceptedPassenger.cookie,
      body: { status: 'cancelled' },
    },
  )
  assert.equal(cancellation.status, 200)
  assert.equal(cancellation.data.booking.status, 'cancelled')

  rideState = await context.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  assert.equal(rideState.data.ride.availableSeats, 1)
})

test('capacity defaults for legacy rides and API rejects a capacity above the configured limit', async () => {
  const driver = await context.createUser('Capacity')
  const invalidCapacity = await context.request('/api/rides', {
    method: 'POST',
    cookie: driver.cookie,
    body: {
      from: 'Miyapur',
      to: 'Gachibowli',
      departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      vehicle: 'Test motorcycle',
      price: 25,
      seatCapacity: 2,
    },
  })
  assert.equal(invalidCapacity.status, 400)

  const legacyId = new mongoose.Types.ObjectId()
  context.trackRideId(legacyId)
  await Ride.collection.insertOne({
    _id: legacyId,
    driver: new mongoose.Types.ObjectId(driver.id),
    from: 'Miyapur',
    to: 'Gachibowli',
    departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    vehicle: 'Legacy motorcycle',
    price: 25,
    availableSeats: 1,
    status: 'available',
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const legacyRideDoc = await Ride.findById(legacyId)
  assert.equal(legacyRideDoc.seatCapacity, 1)
  assert.equal(legacyRideDoc.availableSeats, 1)
  const legacyRawDocument = await Ride.collection.findOne({ _id: legacyId })
  assert.equal(legacyRawDocument.seatCapacity, undefined)
})

test('optional map locations are persisted and invalid coordinate pairs are rejected', async () => {
  const driver = await context.createUser('MappedRide')
  const pickupLocation = { lat: 17.385, lng: 78.4867 }
  const destinationLocation = { lat: 17.4435, lng: 78.3772 }
  const ride = await context.createRide(driver, {
    pickupLocation,
    destinationLocation,
  })

  assert.deepEqual(ride.pickupLocation, pickupLocation)
  assert.deepEqual(ride.destinationLocation, destinationLocation)

  const partialLocation = await context.request('/api/rides', {
    method: 'POST',
    cookie: driver.cookie,
    body: {
      from: 'Miyapur',
      to: 'Gachibowli',
      departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      vehicle: 'Test motorcycle',
      price: 25,
      pickupLocation,
    },
  })
  assert.equal(partialLocation.status, 400)

  const invalidLocation = await context.request('/api/rides', {
    method: 'POST',
    cookie: driver.cookie,
    body: {
      from: 'Miyapur',
      to: 'Gachibowli',
      departureAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      vehicle: 'Test motorcycle',
      price: 25,
      pickupLocation: { lat: 91, lng: 78.4867 },
      destinationLocation,
    },
  })
  assert.equal(invalidLocation.status, 400)
})
