const User = require('../models/User')
const { sessionCookieOptions } = require('../config/session')

async function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: 'Please log in first.',
    })
  }

  try {
    const user = await User.findById(req.session.userId)
      .select('_id role isActive +sessionVersion')
    if (
      !user ||
      !user.isActive ||
      req.session.sessionVersion !== user.sessionVersion
    ) {
      return req.session.destroy((error) => {
        if (error) console.error('Inactive session cleanup failed:', error.message)
        res.clearCookie('connect.sid', sessionCookieOptions)
        return res.status(401).json({ message: 'Your account is unavailable. Please contact support.' })
      })
    }

    req.authenticatedUser = user
    return next()
  } catch (error) {
    console.error('Authentication check failed:', error.message)
    return res.status(500).json({ message: 'Unable to verify your account.' })
  }
}

module.exports = requireAuth