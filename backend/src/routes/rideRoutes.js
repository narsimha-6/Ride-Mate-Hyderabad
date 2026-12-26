const express = require('express')
const requireAuth = require('../middleware/requireAuth')

const {
  createRide,
  searchRides,
  getRideById,
  getMyRides,
  updateRide,
  cancelRide,
  updateRideStatus,
} = require('../controllers/rideController')

const router = express.Router()

router.get('/', requireAuth, searchRides)
router.get('/mine', requireAuth, getMyRides)
router.get('/:id', requireAuth, getRideById)
router.post('/', requireAuth, createRide)
router.put('/:id', requireAuth, updateRide)
router.delete('/:id', requireAuth, cancelRide)
router.patch('/:id/status', requireAuth, updateRideStatus)

module.exports = router