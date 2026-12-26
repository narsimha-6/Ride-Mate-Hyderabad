const mongoose = require('mongoose')

const bookingSchema = new mongoose.Schema(
  {
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
    },

    passenger: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  },
)

// A passenger can have only one booking record per ride.
bookingSchema.index({ ride: 1, passenger: 1 }, { unique: true })

module.exports = mongoose.model('Booking', bookingSchema)