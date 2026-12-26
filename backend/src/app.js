const express = require('express')
const cors = require('cors')
const session = require('express-session')
const { trustProxyHops } = require('./config/session')
const authRoutes = require('./routes/authRoutes')
const rideRoutes = require('./routes/rideRoutes')
const bookingRoutes = require('./routes/bookingRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const adminRoutes = require('./routes/adminRoutes')
const { sessionCookieOptions } = require('./config/session')

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is required in backend/.env')
}

const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173'

function createApp({ store } = {}) {
  if (sessionCookieOptions.secure && !store) {
    throw new Error('A persistent session store is required in production.')
  }

  const app = express()

  if (trustProxyHops > 0) {
    app.set('trust proxy', trustProxyHops)
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || origin === clientOrigin) return callback(null, clientOrigin)
        return callback(null, false)
      },
      credentials: true,
    }),
  )

  app.use(express.json())

  app.use(
    session({
      secret: process.env.SESSION_SECRET,
      store,
      resave: false,
      saveUninitialized: false,
      cookie: sessionCookieOptions,
    }),
  )

  app.use('/api/bookings', bookingRoutes)
  app.use('/api/notifications', notificationRoutes)
  app.use('/api/admin', adminRoutes)

  app.get('/api/health', (req, res) => {
    res.json({
      message: 'RideMate API is running',
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/rides', rideRoutes)

  return app
}

module.exports = createApp