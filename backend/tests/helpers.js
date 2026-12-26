const path = require('node:path')
const { randomInt, randomUUID } = require('node:crypto')
const dns = require('node:dns')
const dotenv = require('dotenv')

dns.setServers(['1.1.1.1'])
dotenv.config({ path: path.join(__dirname, '..', '.env') })

const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const createApp = require('../src/app')
const createSessionStore = require('../src/config/sessionStore')
const User = require('../src/models/User')
const Ride = require('../src/models/Ride')
const Booking = require('../src/models/Booking')
const Notification = require('../src/models/Notification')

const TEST_PASSWORD = 'RideMate-test-password-2026'

async function startTestContext(options = {}) {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to run the booking integration tests.')
  }

  const databaseName = `rmtest_${randomUUID().replace(/-/g, '').slice(0, 20)}`
  const createdUsers = []
  const createdRides = []
  const servers = []
  const peerConnections = []
  let server
  let baseUrl
  let browserBaseUrl

  async function listen(app, port = 0) {
    const newServer = app.listen(port)
    await new Promise((resolve, reject) => {
      newServer.once('listening', resolve)
      newServer.once('error', reject)
    })
    servers.push(newServer)
    return newServer
  }

  async function closeServer(targetServer) {
    if (!targetServer || !targetServer.listening) return
    targetServer.closeAllConnections()
    await new Promise((resolve, reject) => {
      targetServer.close((error) => (error ? reject(error) : resolve()))
    })
    const index = servers.indexOf(targetServer)
    if (index >= 0) servers.splice(index, 1)
  }

  async function startAppServer(connection, port = 0) {
    const app = createApp({ store: createSessionStore(connection) })
    return listen(app, port)
  }

  function getBaseUrl(targetServer) {
    const address = targetServer.address()
    return `http://127.0.0.1:${address.port}`
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: databaseName,
      serverSelectionTimeoutMS: 15000,
    })
    await Promise.all([User.init(), Ride.init(), Booking.init(), Notification.init()])

    server = await startAppServer(mongoose.connection, options.port || 0)
    baseUrl = getBaseUrl(server)
    browserBaseUrl = `http://localhost:${server.address().port}`

    async function requestAt(targetBaseUrl, url, requestOptions = {}) {
      const headers = { ...(requestOptions.headers || {}) }
      if (requestOptions.cookie) headers.Cookie = requestOptions.cookie

      let body
      if (requestOptions.body !== undefined) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(requestOptions.body)
      }

      const response = await fetch(`${targetBaseUrl}${url}`, {
        method: requestOptions.method || 'GET',
        headers,
        body,
      })
      const text = await response.text()
      return {
        status: response.status,
        data: text ? JSON.parse(text) : {},
        response,
      }
    }

    async function request(url, requestOptions = {}) {
      return requestAt(baseUrl, url, requestOptions)
    }

    async function createUser(name) {
      const suffix = randomUUID().replace(/-/g, '').slice(0, 10)
      const email = `${name.toLowerCase()}-${suffix}@example.test`
      const user = await User.create({
        name,
        email,
        mobile: `9${randomInt(100000000, 1000000000)}`,
        password: await bcrypt.hash(TEST_PASSWORD, 4),
      })
      createdUsers.push(user._id)
      const login = await request('/api/auth/login', {
        method: 'POST',
        body: { identifier: email, password: TEST_PASSWORD },
      })

      if (login.status !== 200) {
        throw new Error(`Test login failed with HTTP ${login.status}.`)
      }
      const cookieHeader = login.response.headers.get('set-cookie')
      if (!cookieHeader) throw new Error('Login did not return a session cookie.')

      return {
        id: user._id.toString(),
        name,
        email,
        cookie: cookieHeader.split(';')[0],
      }
    }

    async function restartServer() {
      await closeServer(server)
      await mongoose.disconnect()
      await mongoose.connect(process.env.MONGODB_URI, {
        dbName: databaseName,
        serverSelectionTimeoutMS: 15000,
      })
      server = await startAppServer(mongoose.connection, options.port || 0)
      baseUrl = getBaseUrl(server)
      browserBaseUrl = `http://localhost:${server.address().port}`
    }

    async function startAdditionalInstance() {
      const connection = await mongoose
        .createConnection(process.env.MONGODB_URI, {
          dbName: databaseName,
          serverSelectionTimeoutMS: 15000,
        })
        .asPromise()
      peerConnections.push(connection)

      const peerServer = await startAppServer(connection)
      const peerBaseUrl = getBaseUrl(peerServer)

      return {
        request: (url, requestOptions = {}) =>
          requestAt(peerBaseUrl, url, requestOptions),
        close: async () => {
          await closeServer(peerServer)
          await connection.close()
          const index = peerConnections.indexOf(connection)
          if (index >= 0) peerConnections.splice(index, 1)
        },
      }
    }

    async function createRide(driver, rideOptions = {}) {
      const departureAt =
        rideOptions.departureAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      const response = await request('/api/rides', {
        method: 'POST',
        cookie: driver.cookie,
        body: {
          from: 'Miyapur',
          to: 'Gachibowli',
          departureAt,
          vehicle: 'Test motorcycle',
          price: 25,
          ...rideOptions,
        },
      })
      if (response.status !== 201) {
        throw new Error(`Test ride creation failed with HTTP ${response.status}.`)
      }
      createdRides.push(response.data.ride._id)
      return response.data.ride
    }

    return {
      request,
      browserBaseUrl,
      createUser,
      createRide,
      trackUserId: (userId) => createdUsers.push(userId),
      trackRideId: (rideId) => createdRides.push(rideId),
      restartServer,
      startAdditionalInstance,
      close: async () => {
        for (const activeServer of [...servers]) {
          await closeServer(activeServer)
        }
        try {
          if (createdRides.length > 0) {
            await Booking.deleteMany({ ride: { $in: createdRides } })
            await Ride.deleteMany({ _id: { $in: createdRides } })
          }
          if (createdUsers.length > 0) {
            await Notification.deleteMany({ user: { $in: createdUsers } })
            await User.deleteMany({ _id: { $in: createdUsers } })
          }
          await mongoose.connection.db.collection('sessions').deleteMany({})
        } finally {
          await Promise.all(peerConnections.map((connection) => connection.close()))
          await mongoose.disconnect()
        }
      },
    }
  } catch (error) {
    for (const activeServer of [...servers]) await closeServer(activeServer)
    try {
      if (mongoose.connection.readyState === 1) {
        if (createdRides.length > 0) {
          await Booking.deleteMany({ ride: { $in: createdRides } })
          await Ride.deleteMany({ _id: { $in: createdRides } })
        }
        if (createdUsers.length > 0) {
          await Notification.deleteMany({ user: { $in: createdUsers } })
          await User.deleteMany({ _id: { $in: createdUsers } })
        }
        await mongoose.connection.db.collection('sessions').deleteMany({})
      }
    } finally {
      await Promise.all(peerConnections.map((connection) => connection.close()))
      await mongoose.disconnect()
    }
    throw error
  }
}

module.exports = { startTestContext }
