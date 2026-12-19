import mongoose from 'mongoose';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const rideSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
      maxlength: [120, 'Pickup location cannot exceed 120 characters'],
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      maxlength: [120, 'Destination cannot exceed 120 characters'],
    },
    departureDate: {
      type: String,
      required: [true, 'Departure date is required'],
      match: [DATE_REGEX, 'Departure date must be in YYYY-MM-DD format'],
      index: true,
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required'],
      match: [TIME_REGEX, 'Departure time must be in HH:mm (24-hour) format'],
    },
    totalSeats: {
      type: Number,
      required: true,
      min: [1, 'At least 1 seat is required'],
      max: [8, 'Maximum 8 seats allowed per ride'],
    },
    availableSeats: {
      type: Number,
      required: [true, 'Available seats count is required'],
      min: [0, 'Available seats cannot be negative'],
      max: [8, 'Maximum 8 seats allowed per ride'],
    },
    estimatedCost: {
      type: Number,
      required: [true, 'Estimated cost per seat is required'],
      min: [0, 'Estimated cost cannot be negative'],
    },
    pickupPoints: {
      type: [String],
      default: [],
    },
    rideStatus: {
      type: String,
      enum: {
        values: ['open', 'full', 'completed', 'cancelled'],
        message: 'Ride status must be open, full, completed, or cancelled',
      },
      default: 'open',
      index: true,
    },
  },
  { timestamps: true }
);

rideSchema.index({ rideStatus: 1, departureDate: 1, availableSeats: 1 });

export default mongoose.model('Ride', rideSchema);
