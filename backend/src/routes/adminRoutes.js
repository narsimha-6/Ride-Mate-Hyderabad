const express = require('express')
const requireAuth = require('../middleware/requireAuth')
const requireAdmin = require('../middleware/requireAdmin')
const { listUsers, updateUserStatus } = require('../controllers/adminController')

const router = express.Router()

router.use(requireAuth, requireAdmin)
router.get('/users', listUsers)
router.patch('/users/:id/status', updateUserStatus)

module.exports = router
