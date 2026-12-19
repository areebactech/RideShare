import express from 'express';
import mongoose from 'mongoose';
import Ride from '../models/Ride.js';
import RideRequest from '../models/RideRequest.js';
import { protect, authorizeRoles } from '../middleware/auth.js';
import { scoreRideMatch } from '../utils/rideMatching.js';

const router = express.Router();

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function parsePickupPoints(rawPoints) {
  if (!rawPoints) return [];
  const list = Array.isArray(rawPoints)
    ? rawPoints
    : String(rawPoints).split(',');
  const cleaned = list
    .map((item) => String(item).trim())
    .filter(Boolean);
  return [...new Set(cleaned)];
}

// POST /api/rides — Create a ride (driver or both)
router.post('/', protect, authorizeRoles('driver', 'both'), async (req, res) => {
  try {
    const {
      pickupLocation,
      destination,
      departureDate,
      departureTime,
      availableSeats,
      estimatedCost,
      pickupPoints,
    } = req.body || {};

    if (
      !pickupLocation ||
      !destination ||
      !departureDate ||
      !departureTime ||
      availableSeats === undefined ||
      estimatedCost === undefined
    ) {
      return res.status(400).json({ message: 'Please fill in all required ride details.' });
    }

    if (!isValidCalendarDate(departureDate)) {
      return res.status(400).json({ message: 'Please provide a valid departure date (YYYY-MM-DD).' });
    }

    const seats = Number(availableSeats);
    const cost = Number(estimatedCost);
    if (!Number.isInteger(seats) || seats < 1 || seats > 8) {
      return res.status(400).json({ message: 'Available seats must be a whole number between 1 and 8.' });
    }
    if (Number.isNaN(cost) || cost < 0) {
      return res.status(400).json({ message: 'Estimated cost must be 0 or greater.' });
    }

    const ride = await Ride.create({
      driver: req.user._id,
      pickupLocation: String(pickupLocation).trim(),
      destination: String(destination).trim(),
      departureDate: String(departureDate).trim(),
      departureTime: String(departureTime).trim(),
      totalSeats: seats,
      availableSeats: seats,
      estimatedCost: cost,
      pickupPoints: parsePickupPoints(pickupPoints),
      rideStatus: 'open',
    });

    await ride.populate('driver', 'name universityEmail studentOrStaffId contact role');
    return res.status(201).json({ ride });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMsg = Object.values(error.errors)[0]?.message || 'Invalid ride details.';
      return res.status(400).json({ message: firstMsg });
    }
    console.error('Create ride error:', error);
    return res.status(500).json({ message: 'Failed to create ride.' });
  }
});

// GET /api/rides/search — Search & transparently score matching open rides
router.get('/search', protect, async (req, res) => {
  try {
    const seatsNeeded = Math.max(1, Number(req.query.seatsNeeded) || 1);

    const openRides = await Ride.find({
      rideStatus: 'open',
      availableSeats: { $gte: seatsNeeded },
    })
      .populate('driver', 'name universityEmail studentOrStaffId contact role')
      .lean();

    const rideIds = openRides.map((r) => r._id);
    const myRequests = await RideRequest.find({
      ride: { $in: rideIds },
      passenger: req.user._id,
    })
      .select('ride status requestedSeats')
      .lean();

    const requestByRide = new Map(
      myRequests.map((reqDoc) => [reqDoc.ride.toString(), reqDoc])
    );

    const matchedRides = openRides
      .map((ride) => {
        const result = scoreRideMatch(ride, req.query);
        if (!result.matched) return null;

        const existingReq = requestByRide.get(ride._id.toString()) || null;
        return {
          ...ride,
          matchScore: result.matchScore,
          matchReasons: result.matchReasons,
          myRequest: existingReq
            ? {
                id: existingReq._id,
                status: existingReq.status,
                requestedSeats: existingReq.requestedSeats,
              }
            : null,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
        if (a.departureDate !== b.departureDate) {
          return a.departureDate.localeCompare(b.departureDate);
        }
        return a.departureTime.localeCompare(b.departureTime);
      });

    return res.json({ rides: matchedRides, count: matchedRides.length });
  } catch (error) {
    console.error('Search rides error:', error);
    return res.status(500).json({ message: 'Failed to search rides.' });
  }
});

// GET /api/rides/my — Driver's posted rides with incoming requests
router.get('/my', protect, authorizeRoles('driver', 'both'), async (req, res) => {
  try {
    const rides = await Ride.find({ driver: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const rideIds = rides.map((r) => r._id);
    const requests = await RideRequest.find({ ride: { $in: rideIds } })
      .populate('passenger', 'name universityEmail studentOrStaffId contact')
      .sort({ createdAt: -1 })
      .lean();

    const requestsByRide = new Map();
    for (const reqItem of requests) {
      const key = reqItem.ride.toString();
      if (!requestsByRide.has(key)) requestsByRide.set(key, []);
      requestsByRide.get(key).push(reqItem);
    }

    const enrichedRides = rides.map((ride) => ({
      ...ride,
      requests: requestsByRide.get(ride._id.toString()) || [],
    }));

    return res.json({ rides: enrichedRides });
  } catch (error) {
    console.error('Fetch my rides error:', error);
    return res.status(500).json({ message: 'Failed to load your posted rides.' });
  }
});

// PATCH /api/rides/:id/status — Driver updates rideStatus (completed or cancelled)
router.patch('/:id/status', protect, authorizeRoles('driver', 'both'), async (req, res) => {
  try {
    const { id } = req.params;
    const nextStatus = String(req.body?.rideStatus || '').trim().toLowerCase();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid ride ID.' });
    }
    if (!['completed', 'cancelled'].includes(nextStatus)) {
      return res.status(400).json({
        message: 'Ride status can only be updated to completed or cancelled.',
      });
    }

    const ride = await Ride.findById(id);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own rides.' });
    }
    if (!['open', 'full'].includes(ride.rideStatus)) {
      return res.status(400).json({
        message: `Ride is already ${ride.rideStatus} and cannot be changed.`,
      });
    }

    ride.rideStatus = nextStatus;
    await ride.save();

    if (nextStatus === 'cancelled') {
      await RideRequest.updateMany(
        { ride: ride._id, status: 'pending' },
        { $set: { status: 'rejected' } }
      );
    }

    return res.json({ ride });
  } catch (error) {
    console.error('Update ride status error:', error);
    return res.status(500).json({ message: 'Failed to update ride status.' });
  }
});

export default router;
