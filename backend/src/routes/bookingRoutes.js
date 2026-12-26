const express = require('express')
const requireAuth = require('../middleware/requireAuth')
const {
  requestSeat,
  getMyBookings,
  getReceivedRequests,
  updateBookingStatus,
} = require('../controllers/bookingController')

const router = express.Router()

router.get('/mine', requireAuth, getMyBookings)
router.get('/received', requireAuth, getReceivedRequests)
router.post('/', requireAuth, requestSeat)
router.patch('/:id', requireAuth, updateBookingStatus)

module.exports = router