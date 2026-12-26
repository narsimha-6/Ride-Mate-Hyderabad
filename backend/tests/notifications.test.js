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

test('booking notifications persist, remain private, and support read state', async () => {
  const driver = await context.createUser('NotificationDriver')
  const passenger = await context.createUser('NotificationPassenger')
  const ride = await context.createRide(driver)

  const unauthenticated = await context.request('/api/notifications')
  assert.equal(unauthenticated.status, 401)

  const bookingRequest = await context.request('/api/bookings', {
    method: 'POST',
    cookie: passenger.cookie,
    body: { rideId: ride._id },
  })
  assert.equal(bookingRequest.status, 201)

  let driverNotifications = await context.request('/api/notifications', {
    cookie: driver.cookie,
  })
  assert.equal(driverNotifications.status, 200)
  assert.equal(driverNotifications.data.unreadCount, 1)
  assert.equal(driverNotifications.data.notifications[0].type, 'booking_request')

  let passengerNotifications = await context.request('/api/notifications', {
    cookie: passenger.cookie,
  })
  assert.equal(passengerNotifications.data.notifications.length, 0)

  const notificationId = driverNotifications.data.notifications[0]._id
  const forbiddenRead = await context.request(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
    cookie: passenger.cookie,
  })
  assert.equal(forbiddenRead.status, 404)

  const markRead = await context.request(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
    cookie: driver.cookie,
  })
  assert.equal(markRead.status, 200)
  assert.ok(markRead.data.notification.readAt)

  const acceptRequest = await context.request(
    `/api/bookings/${bookingRequest.data.booking._id}`,
    {
      method: 'PATCH',
      cookie: driver.cookie,
      body: { status: 'accepted' },
    },
  )
  assert.equal(acceptRequest.status, 200)

  passengerNotifications = await context.request('/api/notifications', {
    cookie: passenger.cookie,
  })
  assert.equal(passengerNotifications.data.unreadCount, 1)
  assert.equal(passengerNotifications.data.notifications[0].type, 'booking_accepted')

  const markAllRead = await context.request('/api/notifications/read-all', {
    method: 'PATCH',
    cookie: passenger.cookie,
  })
  assert.equal(markAllRead.status, 200)

  passengerNotifications = await context.request('/api/notifications', {
    cookie: passenger.cookie,
  })
  assert.equal(passengerNotifications.data.unreadCount, 0)
})
