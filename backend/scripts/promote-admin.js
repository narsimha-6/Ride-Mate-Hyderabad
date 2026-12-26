const path = require('node:path')
const dotenv = require('dotenv')
const mongoose = require('mongoose')

dotenv.config({ path: path.join(__dirname, '..', '.env') })

const User = require('../src/models/User')

async function promoteAdmin() {
  const email = process.argv[2]
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required in backend/.env.')
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new Error('Usage: npm run admin:promote -- user@example.com')
  }

  await mongoose.connect(process.env.MONGODB_URI)
  const user = await User.findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { $set: { role: 'admin', isActive: true } },
    { returnDocument: 'after', runValidators: true },
  ).select('_id email role')

  if (!user) throw new Error('No account found for that email address.')

  console.log(`Administrator access granted to ${user.email}.`)
}

promoteAdmin()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  })
