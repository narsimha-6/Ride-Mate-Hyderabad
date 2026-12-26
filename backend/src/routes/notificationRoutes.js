const express = require('express')
const requireAuth = require('../middleware/requireAuth')
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController')

const router = express.Router()

router.use(requireAuth)
router.get('/', getMyNotifications)
router.patch('/read-all', markAllNotificationsRead)
router.patch('/:id/read', markNotificationRead)

module.exports = router
