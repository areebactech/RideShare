import mongoose from 'mongoose';

const rideRequestSchema = new mongoose.Schema(
  {
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
      index: true,
    },
    passenger: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedSeats: {
      type: Number,
      required: [true, 'Requested seats count is required'],
      min: [1, 'Must request at least 1 seat'],
      max: [8, 'Cannot request more than 8 seats'],
      default: 1,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Pickup note cannot exceed 200 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'accepted', 'rejected'],
        message: 'Request status must be pending, accepted, or rejected',
      },
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate pending or accepted requests from the same passenger on the same ride
rideRequestSchema.index(
  { ride: 1, passenger: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'accepted'] } },
  }
);

export default mongoose.model('RideRequest', rideRequestSchema);
