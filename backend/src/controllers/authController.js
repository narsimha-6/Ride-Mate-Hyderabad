const bcrypt = require('bcryptjs')
const User = require('../models/User')
const { sessionCookieOptions } = require('../config/session')

async function register(req, res) {
  try {
    const { name, email, mobile, password } = req.body || {}

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof mobile !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please provide name, email, mobile and password.',
      })
    }

    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()
    const cleanMobile = mobile.trim()

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({
        message: 'Name must contain between 1 and 100 characters.',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address.',
      })
    }

    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({
        message: 'Please enter a valid 10-digit Indian mobile number.',
      })
    }

    if (password.length < 8 || bcrypt.truncates(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and at most 72 bytes.',
      })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      mobile: cleanMobile,
      password: passwordHash,
    })

    return res.status(201).json({
      message: 'Account created successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email or mobile number is already registered.',
      })
    }

    console.error('Registration error:', error.message)

    return res.status(500).json({
      message: 'Unable to create account. Please try again.',
    })
  }
}
async function login(req, res) {
  try {
    const { identifier, password } = req.body || {}

    if (
      typeof identifier !== 'string' ||
      typeof password !== 'string' ||
      !identifier.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Please enter your email or mobile number and password.',
      })
    }

    const loginIdentifier = identifier.trim()

    // Search by email when the input contains @; otherwise search by mobile.
    const query = loginIdentifier.includes('@')
      ? { email: loginIdentifier.toLowerCase() }
      : { mobile: loginIdentifier }

    // The User model hides the password by default, so select it here.
    const user = await User.findOne(query).select('+password +sessionVersion')

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email/mobile number or password.',
      })
    }

    const passwordMatches = await bcrypt.compare(password, user.password)

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email/mobile number or password.',
      })
    }
    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account is inactive. Please contact support.',
      })
    }

    // Create a new session ID after successful authentication.
req.session.regenerate((error) => {
  if (error) {
    console.error('Session creation error:', error.message)

    return res.status(500).json({
      message: 'Unable to start your session.',
    })
  }

  req.session.userId = user._id.toString()
  req.session.sessionVersion = user.sessionVersion

  req.session.save((saveError) => {
    if (saveError) {
      console.error('Session save error:', saveError.message)

      return res.status(500).json({
        message: 'Unable to start your session.',
      })
    }

    return res.status(200).json({
      message: 'Login successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    })
  })
})

  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Unable to verify credentials. Please try again.',
    })
  }
}
async function getCurrentUser(req, res) {
  try {
    const user = req.authenticatedUser

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('Session check error:', error.message)

    return res.status(500).json({
      message: 'Unable to check your session.',
    })
  }
}

async function updateProfile(req, res) {
  try {
    const updates = {}
    const { name, email, mobile } = req.body || {}

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
        return res.status(400).json({ message: 'Name must contain between 1 and 100 characters.' })
      }
      updates.name = name.trim()
    }
    if (email !== undefined) {
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ message: 'Please enter a valid email address.' })
      }
      updates.email = cleanEmail
    }
    if (mobile !== undefined) {
      const cleanMobile = typeof mobile === 'string' ? mobile.trim() : ''
      if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
        return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' })
      }
      updates.mobile = cleanMobile
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Provide at least one profile detail to update.' })
    }

    const user = await User.findByIdAndUpdate(req.session.userId, updates, {
      returnDocument: 'after',
      runValidators: true,
    })
    if (!user) {
      return res.status(404).json({ message: 'User no longer exists. Please log in again.' })
    }

    return res.json({
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email or mobile number is already registered.' })
    }
    console.error('Profile update error:', error.message)
    return res.status(500).json({ message: 'Unable to update your profile.' })
  }
}

async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body || {}
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      !currentPassword ||
      newPassword.length < 8 ||
      bcrypt.truncates(newPassword)
    ) {
      return res.status(400).json({
        message: 'Enter your current password and a new password of at least 8 characters (maximum 72 bytes).',
      })
    }

    const user = await User.findById(req.session.userId).select('+password')
    if (!user) {
      return res.status(404).json({ message: 'User no longer exists. Please log in again.' })
    }
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(401).json({ message: 'Your current password is incorrect.' })
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        $set: { password: await bcrypt.hash(newPassword, 12) },
        $inc: { sessionVersion: 1 },
      },
      { returnDocument: 'after', runValidators: true },
    ).select('+sessionVersion')
    if (!updatedUser) {
      return res.status(404).json({ message: 'User no longer exists. Please log in again.' })
    }

    return req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error('Session regeneration error:', regenerateError.message)
        res.clearCookie('connect.sid', sessionCookieOptions)
        return res.status(500).json({
          message: 'Password changed; please log in again to continue.',
        })
      }

      req.session.userId = updatedUser._id.toString()
      req.session.sessionVersion = updatedUser.sessionVersion
      return req.session.save((saveError) => {
        if (saveError) {
          console.error('Session refresh error:', saveError.message)
          return req.session.destroy((destroyError) => {
            if (destroyError) console.error('Session cleanup error:', destroyError.message)
            res.clearCookie('connect.sid', sessionCookieOptions)
            return res.status(500).json({
              message: 'Password changed; please log in again to continue.',
            })
          })
        }

        return res.json({ message: 'Password changed successfully.' })
      })
    })
  } catch (error) {
    console.error('Password change error:', error.message)
    return res.status(500).json({ message: 'Unable to change your password.' })
  }
}
  function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error.message)

      return res.status(500).json({
        message: 'Unable to log out. Please try again.',
      })
    }

    res.clearCookie('connect.sid', sessionCookieOptions)

    return res.json({
      message: 'Logged out successfully.',
    })
  })
  }

module.exports = {
  register,
  login,
  getCurrentUser,
  updateProfile,
  changePassword,
  logout,
}