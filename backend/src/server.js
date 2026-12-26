const dns = require('node:dns')

dns.setServers(['1.1.1.1'])
require('dotenv').config()
const connectDB = require('./config/db')
const createSessionStore = require('./config/sessionStore')
const createApp = require('./app')

const PORT = process.env.PORT || 5000

async function startServer() {
  await connectDB()
  const store = process.env.NODE_ENV === 'production' ? createSessionStore() : undefined
  const app = createApp({ store })

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

startServer()