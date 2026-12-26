const mongoose = require('mongoose')
const MAX_PASSENGERS = 1

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false },
)

const rideSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    from: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    to: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    pickupLocation: {
      type: locationSchema,
      default: undefined,
    },

    destinationLocation: {
      type: locationSchema,
      default: undefined,
    },

    departureAt: {
      type: Date,
      required: true,
    },

    vehicle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    seatCapacity: {
      type: Number,
      default: 1,
      min: 1,
      max: MAX_PASSENGERS,
      validate: Number.isInteger,
    },

    availableSeats: {
      type: Number,
      default: 1,
      min: 0,
      max: MAX_PASSENGERS,
      validate: Number.isInteger,
    },

    status: {
      type: String,
      enum: ['available', 'ongoing', 'cancelled', 'completed'],
      default: 'available',
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model('Ride', rideSchema)