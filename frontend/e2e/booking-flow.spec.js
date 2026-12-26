import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const require = createRequire(import.meta.url)
const { startTestContext } = require('../../backend/tests/helpers.js')
const testPassword = 'RideMate-test-password-2026'

let testContext
let driver
let passenger

test.beforeAll(async () => {
  testContext = await startTestContext()
  driver = await testContext.createUser('BrowserDriver')
  passenger = await testContext.createUser('BrowserPassenger')
})

test.afterAll(async () => {
  if (testContext) await testContext.close()
})

async function login(page, email) {
  await page.goto('/login')
  await page.getByLabel('Mobile Number or Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(testPassword)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

async function createAppContext(browser) {
  const context = await browser.newContext()
  await context.route('http://localhost:5000/api/**', (route) =>
    route.continue({
      url: route.request().url().replace('http://localhost:5000', testContext.browserBaseUrl),
    }),
  )
  return context
}

function localDateTimeAfterOneDay() {
  const departure = new Date(Date.now() + 26 * 60 * 60 * 1000)
  const pad = (value) => String(value).padStart(2, '0')
  return {
    date: `${departure.getFullYear()}-${pad(departure.getMonth() + 1)}-${pad(departure.getDate())}`,
    time: `${pad(departure.getHours())}:${pad(departure.getMinutes())}`,
  }
}

test('capacity form and passenger booking lifecycle preserve seats end to end', async ({ browser }) => {
  const driverContext = await createAppContext(browser)
  const page = await driverContext.newPage()
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, driver.email)
  await page.getByRole('link', { name: 'Offer a Ride' }).click()

  const travel = localDateTimeAfterOneDay()
  await page.getByLabel('From').fill('Miyapur')
  await page.getByRole('textbox', { name: 'To' }).fill('Gachibowli')
  await page.getByLabel('Travel Date').fill(travel.date)
  await page.getByLabel('Departure Time').fill(travel.time)
  await page.getByLabel('Vehicle').fill('Test motorcycle')
  await page.getByLabel('Contribution per seat').fill('25')

  const locationMap = page.getByTestId('location-picker-map').locator('.leaflet-container')
  await expect(locationMap).toBeVisible()
  const mapBounds = await locationMap.boundingBox()
  await page.getByRole('button', { name: 'Select pickup' }).click()
  await locationMap.click({
    position: { x: mapBounds.width * 0.4, y: mapBounds.height * 0.55 },
  })
  await page.getByRole('button', { name: 'Select destination' }).click()
  await locationMap.click({
    position: { x: mapBounds.width * 0.6, y: mapBounds.height * 0.45 },
  })
  await expect(page.getByText('Both map locations selected.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  const capacityInput = page.getByLabel('Passenger capacity')
  await capacityInput.fill('2')
  expect(
    await capacityInput.evaluate((input) => input.validity.rangeOverflow),
  ).toBe(true)
  await capacityInput.fill('1')
  await page.getByRole('button', { name: 'Publish Ride' }).click()
  await expect(page.getByText('Ride published successfully!', { exact: true })).toBeVisible()

  const publishedRides = await testContext.request('/api/rides/mine', {
    cookie: driver.cookie,
  })
  expect(publishedRides.status).toBe(200)
  expect(publishedRides.data.rides).toHaveLength(1)
  const ride = publishedRides.data.rides[0]
  expect(ride.seatCapacity).toBe(1)
  expect(ride.availableSeats).toBe(1)
  expect(ride.pickupLocation.lat).toBeGreaterThanOrEqual(-90)
  expect(ride.pickupLocation.lat).toBeLessThanOrEqual(90)
  expect(ride.destinationLocation.lng).toBeGreaterThanOrEqual(-180)
  expect(ride.destinationLocation.lng).toBeLessThanOrEqual(180)

  const passengerContext = await createAppContext(browser)
  const passengerPage = await passengerContext.newPage()
  await passengerPage.setViewportSize({ width: 390, height: 844 })
  await login(passengerPage, passenger.email)
  await passengerPage.goto(`/rides/${ride._id}`)
  await expect(passengerPage.getByTestId('ride-route-map')).toBeVisible()
  expect(await passengerPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await passengerPage.getByRole('button', { name: /Request Seat/ }).click()
  await expect(
    passengerPage.getByText('Seat request sent! Waiting for the driver’s response.'),
  ).toBeVisible()

  await page.goto('/notifications')
  await expect(page.getByRole('heading', { name: 'New seat request' })).toBeVisible()
  await page.getByRole('button', { name: 'Mark as read' }).click()
  await expect(page.getByText('0 unread')).toBeVisible()

  await page.goto('/bookings')
  await expect(page.getByRole('heading', { name: passenger.name, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Accept' }).click()
  await expect(page.getByText('accepted', { exact: true })).toBeVisible()

  let rideState = await testContext.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  expect(rideState.data.ride.availableSeats).toBe(0)

  await passengerPage.goto('/notifications')
  await expect(
    passengerPage.getByRole('heading', { name: 'Booking accepted' }),
  ).toBeVisible()

  await passengerPage.goto('/bookings')
  await expect(passengerPage.getByText('accepted', { exact: true })).toBeVisible()
  await passengerPage.getByRole('button', { name: 'Cancel booking' }).click()
  await expect(passengerPage.getByText('cancelled', { exact: true })).toBeVisible()

  rideState = await testContext.request(`/api/rides/${ride._id}`, {
    cookie: driver.cookie,
  })
  expect(rideState.data.ride.availableSeats).toBe(1)
  await Promise.all([driverContext.close(), passengerContext.close()])
})
