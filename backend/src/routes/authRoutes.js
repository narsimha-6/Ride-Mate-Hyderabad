const express = require('express')
const requireAuth = require('../middleware/requireAuth')
const {
  register,
  login,
  getCurrentUser,
  updateProfile,
  changePassword,
  logout,
} = require('../controllers/authController')

const router = express.Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', requireAuth, getCurrentUser)
router.patch('/profile', requireAuth, updateProfile)
router.patch('/password', requireAuth, changePassword)
router.post('/logout', logout)

module.exports = router