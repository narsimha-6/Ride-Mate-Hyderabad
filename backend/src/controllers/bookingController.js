const mongoose = require('mongoose')
const Booking = require('../models/Booking')
const Ride = require('../models/Ride')
const Notification = require('../models/Notification')

function operationError(message, statusCode) {
  return Object.assign(new Error(message), { statusCode })
}

function sendOperationError(res, error, fallbackMessage) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message })
  }

  console.error(fallbackMessage, error.message)
  return res.status(500).json({ message: fallbackMessage })
}

async function requestSeat(req, res) {
  const { rideId } = req.body || {}
  if (typeof rideId !== 'string' || !mongoose.isValidObjectId(rideId)) {
    return res.status(400).json({ message: 'Please provide a valid ride ID.' })
  }

  let session
  try {
    session = await mongoose.startSession()
    let createdBooking
    await session.withTransaction(async () => {
      const ride = await Ride.findById(rideId).session(session)
      if (!ride) throw operationError('Ride not found.', 404)

      if (ride.driver.toString() === req.session.userId) {
        throw operationError('You cannot request a seat on your own ride.', 400)
      }

      if (
        ride.status !== 'available' ||
        ride.availableSeats < 1 ||
        ride.departureAt <= new Date()
      ) {
        throw operationError('This ride is no longer available.', 409)
      }

      const [booking] = await Booking.create(
        [{
          ride: ride._id,
          passenger: req.session.userId,
          status: 'pending',
        }],
        { session },
      )
      await Notification.create(
        [{
          user: ride.driver,
          type: 'booking_request',
          title: 'New seat request',
          message: `A passenger requested a seat for ${ride.from} to ${ride.to}.`,
          link: '/bookings',
        }],
        { session },
      )
      createdBooking = booking
    })

    return res.status(201).json({
      message: 'Seat request sent successfully.',
      booking: createdBooking,
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already requested this ride.' })
    }

    return sendOperationError(res, error, 'Unable to request a seat. Please try again.')
  } finally {
    if (session) await session.endSession()
  }
}

async function getMyBookings(req, res) {
  try {
    const bookings = await Booking.find({ passenger: req.session.userId })
      .populate({
        path: 'ride',
        populate: { path: 'driver', select: 'name' },
      })
      .sort({ createdAt: -1 })

    return res.json({ bookings })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to load your bookings.')
  }
}

async function getReceivedRequests(req, res) {
  try {
    const rides = await Ride.find({ driver: req.session.userId }).select('_id')
    const rideIds = rides.map((ride) => ride._id)
    const bookings = await Booking.find({ ride: { $in: rideIds } })
      .populate('passenger', 'name email mobile')
      .populate('ride')
      .sort({ createdAt: -1 })

    return res.json({ bookings })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to load received requests.')
  }
}

async function updateBookingStatus(req, res) {
  const { id } = req.params
  const { status } = req.body || {}

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid booking ID.' })
  }
  if (!['accepted', 'rejected', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Choose a valid booking status.' })
  }

  let session
  try {
    session = await mongoose.startSession()
    let updatedBooking

    await session.withTransaction(async () => {
      const booking = await Booking.findById(id).session(session)
      if (!booking) {
        throw operationError('Booking not found.', 404)
      }

      const isPassenger = booking.passenger.toString() === req.session.userId
      const ride = await Ride.findById(booking.ride).session(session)
      if (!ride) {
        throw operationError('Ride not found.', 404)
      }
      const isPublisher = ride.driver.toString() === req.session.userId

      if (status === 'accepted' || status === 'rejected') {
        if (!isPublisher) {
          throw operationError('Only the ride publisher can respond to this request.', 403)
        }
        if (booking.status !== 'pending') {
          throw operationError('Only pending booking requests can be accepted or rejected.', 409)
        }
        if (status === 'accepted') {
          const reservedRide = await Ride.findOneAndUpdate(
            {
              _id: ride._id,
              driver: req.session.userId,
              status: 'available',
              departureAt: { $gt: new Date() },
              availableSeats: { $gte: 1 },
            },
            { $inc: { availableSeats: -1 } },
            { returnDocument: 'after', session },
          )
          if (!reservedRide) {
            throw operationError('No available seats remain for this ride.', 409)
          }
        }
        booking.status = status
      } else {
        if (!isPassenger) {
          throw operationError('Only the passenger can cancel this booking.', 403)
        }
        if (!['pending', 'accepted'].includes(booking.status)) {
          throw operationError('This booking can no longer be cancelled.', 409)
        }
        if (ride.departureAt <= new Date()) {
          throw operationError('A booking cannot be cancelled after the ride has departed.', 409)
        }

        if (booking.status === 'accepted' && ride.status === 'available') {
          const releasedRide = await Ride.findOneAndUpdate(
            {
              _id: ride._id,
              status: 'available',
              availableSeats: { $lt: ride.seatCapacity },
            },
            { $inc: { availableSeats: 1 } },
            { returnDocument: 'after', session },
          )
          if (!releasedRide) {
            throw operationError('Unable to release the reserved seat. Please retry.', 409)
          }
        }
        booking.status = 'cancelled'
      }

      await booking.save({ session })
      if (status === 'accepted' || status === 'rejected') {
        await Notification.create(
          [{
            user: booking.passenger,
            type: status === 'accepted' ? 'booking_accepted' : 'booking_rejected',
            title: status === 'accepted' ? 'Booking accepted' : 'Booking declined',
            message: `Your request for ${ride.from} to ${ride.to} was ${status}.`,
            link: '/bookings',
          }],
          { session },
        )
      } else {
        await Notification.create(
          [{
            user: ride.driver,
            type: 'booking_cancelled',
            title: 'Booking cancelled',
            message: `A passenger cancelled a booking for ${ride.from} to ${ride.to}.`,
            link: '/bookings',
          }],
          { session },
        )
      }
      updatedBooking = booking
    })

    return res.json({
      message: `Booking ${status} successfully.`,
      booking: updatedBooking,
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to update the booking. Please try again.')
  } finally {
    if (session) await session.endSession()
  }
}

module.exports = {
  requestSeat,
  getMyBookings,
  getReceivedRequests,
  updateBookingStatus,
}
