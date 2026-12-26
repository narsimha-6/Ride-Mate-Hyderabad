const Ride = require('../models/Ride')
const Booking = require('../models/Booking')
const Notification = require('../models/Notification')
const mongoose = require('mongoose')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isValidLocation(location) {
  return (
    location !== null &&
    typeof location === 'object' &&
    typeof location.lat === 'number' &&
    Number.isFinite(location.lat) &&
    location.lat >= -90 &&
    location.lat <= 90 &&
    typeof location.lng === 'number' &&
    Number.isFinite(location.lng) &&
    location.lng >= -180 &&
    location.lng <= 180
  )
}

function hasLocationPair(body) {
  return body.pickupLocation !== undefined && body.destinationLocation !== undefined
}

function rideForResponse(ride) {
  const result = ride.toObject ? ride.toObject() : { ...ride }

  if (result.status === 'cancelled') {
    result.displayStatus = 'Cancelled'
  } else if (result.status === 'ongoing') {
    result.displayStatus = 'Ongoing'
  } else if (result.status === 'completed' || new Date(result.departureAt) <= new Date()) {
    result.displayStatus = 'Completed'
  } else {
    result.displayStatus = 'Upcoming'
  }

  return result
}

function sendOperationError(res, error, fallbackMessage) {
  if (error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message })
  }

  console.error(fallbackMessage, error.message)
  return res.status(500).json({ message: fallbackMessage })
}

async function createRide(req, res) {
  try {
    const { from, to, departureAt, vehicle, price } = req.body || {}
    const seatCapacity = req.body?.seatCapacity === undefined ? 1 : req.body.seatCapacity
    const hasPickupLocation = req.body?.pickupLocation !== undefined
    const hasDestinationLocation = req.body?.destinationLocation !== undefined

    if (
      !Number.isInteger(seatCapacity) ||
      seatCapacity < 1 ||
      seatCapacity > 1
    ) {
      return res.status(400).json({
        message: 'Passenger capacity must be 1 for a two-wheeler ride.',
      })
    }
    if (
      hasPickupLocation !== hasDestinationLocation ||
      (hasPickupLocation &&
        (!isValidLocation(req.body.pickupLocation) ||
          !isValidLocation(req.body.destinationLocation)))
    ) {
      return res.status(400).json({
        message: 'Please provide valid pickup and destination map locations together.',
      })
    }

    if (
      typeof from !== 'string' ||
      typeof to !== 'string' ||
      typeof vehicle !== 'string' ||
      typeof departureAt !== 'string' ||
      typeof price !== 'number'
    ) {
      return res.status(400).json({
        message: 'Please provide valid ride details.',
      })
    }
    const cleanFrom = from.trim()
    const cleanTo = to.trim()
    const cleanVehicle = vehicle.trim()
    const departure = new Date(departureAt)

    if (
      !cleanFrom ||
      !cleanTo ||
      !cleanVehicle ||
      cleanFrom.length > 100 ||
      cleanTo.length > 100 ||
      cleanVehicle.length > 100
    ) {
      return res.status(400).json({
        message: 'Please enter valid locations and vehicle details.',
      })
    }

    if (cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
      return res.status(400).json({
        message: 'Pickup and destination must be different.',
      })
    }

    if (Number.isNaN(departure.getTime()) || departure <= new Date()) {
      return res.status(400).json({
        message: 'Please choose a valid future departure date and time.',
      })
    }

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        message: 'Please enter a valid contribution amount.',
      })
    }

    const ride = await Ride.create({
      driver: req.session.userId,
      from: cleanFrom,
      to: cleanTo,
      departureAt: departure,
      vehicle: cleanVehicle,
      price,
      seatCapacity,
      availableSeats: seatCapacity,
      ...(hasPickupLocation
        ? {
            pickupLocation: req.body.pickupLocation,
            destinationLocation: req.body.destinationLocation,
          }
        : {}),
    })

    return res.status(201).json({
      message: 'Ride created successfully.',
      ride: rideForResponse(ride),
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to create the ride. Please try again.')
  }
}

async function searchRides(req, res) {
  try {
    const { from, to, departureAt, date, time, minSeats, sort } = req.query

    if (
      typeof from !== 'string' ||
      typeof to !== 'string' ||
      !from.trim() ||
      !to.trim()
    ) {
      return res.status(400).json({
        message: 'Please provide pickup and destination locations.',
      })
    }
    if (time !== undefined && date === undefined && departureAt === undefined) {
      return res.status(400).json({
        message: 'A travel date is required when filtering by departure time.',
      })
    }

    const filters = {
      from: new RegExp(`^${escapeRegex(from.trim())}$`, 'i'),
      to: new RegExp(`^${escapeRegex(to.trim())}$`, 'i'),
      departureAt: { $gt: new Date() },
      status: 'available',
      availableSeats: { $gt: 0 },
    }

    if (departureAt !== undefined) {
      if (typeof departureAt !== 'string' || Number.isNaN(new Date(departureAt).getTime())) {
        return res.status(400).json({ message: 'Please provide a valid departure time.' })
      }

      const requestedTime = new Date(departureAt)
      const window = 60 * 60 * 1000
      filters.departureAt = {
        $gt: new Date(),
        $gte: new Date(Math.max(requestedTime.getTime() - window, Date.now())),
        $lte: new Date(requestedTime.getTime() + window),
      }
    } else if (date !== undefined) {
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'Please provide a valid travel date.' })
      }

      const [year, month, day] = date.split('-').map(Number)
      const dayStart = new Date(year, month - 1, day)
      if (
        Number.isNaN(dayStart.getTime()) ||
        dayStart.getFullYear() !== year ||
        dayStart.getMonth() !== month - 1 ||
        dayStart.getDate() !== day
      ) {
        return res.status(400).json({ message: 'Please provide a valid travel date.' })
      }
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)

      if (time !== undefined && (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time))) {
        return res.status(400).json({ message: 'Please provide a valid departure time.' })
      }

      if (typeof time === 'string') {
        const [hours, minutes] = time.split(':').map(Number)
        if (hours > 23 || minutes > 59) {
          return res.status(400).json({ message: 'Please provide a valid departure time.' })
        }
        const requestedTime = new Date(dayStart)
        requestedTime.setHours(hours, minutes, 0, 0)
        const window = 60 * 60 * 1000
        filters.departureAt = {
          $gt: new Date(),
          $gte: new Date(Math.max(requestedTime.getTime() - window, Date.now())),
          $lte: new Date(Math.min(requestedTime.getTime() + window, dayEnd.getTime())),
        }
      } else {
        filters.departureAt = { $gt: new Date(), $gte: dayStart, $lt: dayEnd }
      }
    }

    if (minSeats !== undefined) {
      const seatCount = Number(minSeats)
      if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 1) {
        return res.status(400).json({ message: 'Please provide a valid available-seat filter.' })
      }
      filters.availableSeats.$gte = seatCount
    }

    const sortOrder = sort === 'departureAt_desc' ? -1 : 1
    const rides = await Ride.find(filters)
      .populate('driver', 'name')
      .sort({ departureAt: sortOrder })
      .limit(50)

    return res.json({ rides: rides.map(rideForResponse) })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to search for rides. Please try again.')
  }
}

async function getRideById(req, res) {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid ride ID.' })
    }

    const ride = await Ride.findById(id).populate('driver', 'name')

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' })
    }

    return res.json({ ride: rideForResponse(ride) })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to load ride details.')
  }
}

async function getMyRides(req, res) {
  try {
    const rides = await Ride.find({ driver: req.session.userId })
      .populate('driver', 'name')
      .sort({ departureAt: -1 })
    const rideIds = rides.map((ride) => ride._id)
    const bookings = await Booking.find({ ride: { $in: rideIds } })
      .populate('passenger', 'name email mobile')
      .sort({ createdAt: -1 })
    const bookingsByRide = new Map()

    for (const booking of bookings) {
      const rideId = booking.ride.toString()
      const rideBookings = bookingsByRide.get(rideId) || []
      rideBookings.push(booking)
      bookingsByRide.set(rideId, rideBookings)
    }

    return res.json({
      rides: rides.map((ride) => ({
        ...rideForResponse(ride),
        bookings: bookingsByRide.get(ride._id.toString()) || [],
      })),
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to load your rides.')
  }
}

async function updateRide(req, res) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ride ID.' })
  }

  const { from, to, departureAt, vehicle, price, seatCapacity } = req.body || {}
  const updates = {}
  const hasPickupLocation = Object.prototype.hasOwnProperty.call(req.body || {}, 'pickupLocation')
  const hasDestinationLocation = Object.prototype.hasOwnProperty.call(req.body || {}, 'destinationLocation')

  if (from !== undefined) {
    if (typeof from !== 'string' || !from.trim() || from.trim().length > 100) {
      return res.status(400).json({ message: 'Please enter a valid pickup location.' })
    }
    updates.from = from.trim()
  }
  if (to !== undefined) {
    if (typeof to !== 'string' || !to.trim() || to.trim().length > 100) {
      return res.status(400).json({ message: 'Please enter a valid destination.' })
    }
    updates.to = to.trim()
  }
  if (updates.from && updates.to && updates.from.toLowerCase() === updates.to.toLowerCase()) {
    return res.status(400).json({ message: 'Pickup and destination must be different.' })
  }
  if (departureAt !== undefined) {
    const departure = new Date(departureAt)
    if (typeof departureAt !== 'string' || Number.isNaN(departure.getTime()) || departure <= new Date()) {
      return res.status(400).json({ message: 'Please choose a valid future departure date and time.' })
    }
    updates.departureAt = departure
  }
  if (vehicle !== undefined) {
    if (typeof vehicle !== 'string' || !vehicle.trim() || vehicle.trim().length > 100) {
      return res.status(400).json({ message: 'Please enter valid vehicle details.' })
    }
    updates.vehicle = vehicle.trim()
  }
  if (price !== undefined) {
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: 'Please enter a valid contribution amount.' })
    }
    updates.price = price
  }
  if (seatCapacity !== undefined) {
    if (!Number.isInteger(seatCapacity) || seatCapacity < 1 || seatCapacity > 1) {
      return res.status(400).json({ message: 'Passenger capacity must be 1 for a two-wheeler ride.' })
    }
    updates.seatCapacity = seatCapacity
  }
  if (hasPickupLocation || hasDestinationLocation) {
    if (!hasLocationPair(req.body)) {
      return res.status(400).json({
        message: 'Provide both pickup and destination map locations.',
      })
    }
    const { pickupLocation, destinationLocation } = req.body
    if (
      !(pickupLocation === null && destinationLocation === null) &&
      (!isValidLocation(pickupLocation) || !isValidLocation(destinationLocation))
    ) {
      return res.status(400).json({
        message: 'Please provide valid pickup and destination map locations together.',
      })
    }
    updates.pickupLocation = pickupLocation
    updates.destinationLocation = destinationLocation
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Provide at least one ride detail to update.' })
  }

  let session
  try {
    session = await mongoose.startSession()
    let updatedRide
    await session.withTransaction(async () => {
      const ride = await Ride.findOne({
        _id: id,
        driver: req.session.userId,
        status: 'available',
        departureAt: { $gt: new Date() },
      }).session(session)

      if (!ride) {
        const exists = await Ride.exists({ _id: id, driver: req.session.userId }).session(session)
        throw Object.assign(new Error(exists ? 'This ride can no longer be edited.' : 'Ride not found.'), {
          statusCode: exists ? 409 : 404,
        })
      }

      if (await Booking.exists({ ride: id, status: 'accepted' }).session(session)) {
        throw Object.assign(new Error('Rides with accepted passengers cannot be edited.'), {
          statusCode: 409,
        })
      }

      if (
        updates.from &&
        !updates.to &&
        updates.from.toLowerCase() === ride.to.toLowerCase()
      ) {
        throw Object.assign(new Error('Pickup and destination must be different.'), {
          statusCode: 400,
        })
      }
      if (
        updates.to &&
        !updates.from &&
        updates.to.toLowerCase() === ride.from.toLowerCase()
      ) {
        throw Object.assign(new Error('Pickup and destination must be different.'), {
          statusCode: 400,
        })
      }

      Object.assign(ride, updates)
      if (updates.seatCapacity !== undefined) {
        ride.availableSeats = updates.seatCapacity
      }
      await ride.save({ session })
      updatedRide = ride
    })

    return res.json({
      message: 'Ride updated successfully.',
      ride: rideForResponse(updatedRide),
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to update the ride.')
  } finally {
    if (session) await session.endSession()
  }
}

async function cancelRide(req, res) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ride ID.' })
  }

  let session
  try {
    session = await mongoose.startSession()
    let cancelledRide
    await session.withTransaction(async () => {
      const ride = await Ride.findOne({
        _id: id,
        driver: req.session.userId,
        status: 'available',
      }).session(session)

      if (!ride) {
        const exists = await Ride.exists({ _id: id, driver: req.session.userId }).session(session)
        throw Object.assign(new Error(exists ? 'This ride can no longer be cancelled.' : 'Ride not found.'), {
          statusCode: exists ? 409 : 404,
        })
      }
      if (ride.departureAt <= new Date()) {
        throw Object.assign(new Error('A ride that has already departed cannot be cancelled.'), {
          statusCode: 409,
        })
      }
      if (await Booking.exists({ ride: id, status: 'accepted' }).session(session)) {
        throw Object.assign(new Error('Cancel accepted passenger bookings before cancelling this ride.'), {
          statusCode: 409,
        })
      }

      const pendingBookings = await Booking.find({ ride: id, status: 'pending' })
        .select('passenger')
        .session(session)
      ride.status = 'cancelled'
      await ride.save({ session })
      await Booking.updateMany(
        { ride: id, status: 'pending' },
        { $set: { status: 'cancelled' } },
        { session },
      )
      if (pendingBookings.length > 0) {
        await Notification.create(
          pendingBookings.map((booking) => ({
            user: booking.passenger,
            type: 'ride_cancelled',
            title: 'Ride cancelled',
            message: `The ride from ${ride.from} to ${ride.to} was cancelled by the publisher.`,
            link: '/bookings',
          })),
          { session },
        )
      }
      cancelledRide = ride
    })

    return res.json({
      message: 'Ride cancelled successfully.',
      ride: rideForResponse(cancelledRide),
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to cancel the ride.')
  } finally {
    if (session) await session.endSession()
  }
}

async function updateRideStatus(req, res) {
  const { id } = req.params
  const { status } = req.body || {}

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ride ID.' })
  }
  if (!['ongoing', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Choose a valid ride status.' })
  }

  try {
    const previousStatus = status === 'ongoing' ? 'available' : 'ongoing'
    const filter = { _id: id, driver: req.session.userId, status: previousStatus }
    if (status === 'ongoing') filter.departureAt = { $lte: new Date() }
    const ride = await Ride.findOneAndUpdate(
      filter,
      { $set: { status } },
      { returnDocument: 'after' },
    )
    if (!ride) {
      const exists = await Ride.exists({ _id: id, driver: req.session.userId })
      if (!exists) return res.status(404).json({ message: 'Ride not found.' })
      if (
        status === 'ongoing' &&
        await Ride.exists({
          _id: id,
          driver: req.session.userId,
          status: 'available',
          departureAt: { $gt: new Date() },
        })
      ) {
        return res.status(409).json({ message: 'A ride can only be marked ongoing after its departure time.' })
      }
      return res.status(409).json({ message: 'This ride cannot move to that status.' })
    }

    return res.json({
      message: `Ride marked ${status}.`,
      ride: rideForResponse(ride),
    })
  } catch (error) {
    return sendOperationError(res, error, 'Unable to update the ride status.')
  }
}

module.exports = {
  createRide,
  searchRides,
  getRideById,
  getMyRides,
  updateRide,
  cancelRide,
  updateRideStatus,
}
