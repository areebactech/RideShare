import express from 'express';
import mongoose from 'mongoose';
import Ride from '../models/Ride.js';
import RideRequest from '../models/RideRequest.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// POST /api/requests — Passenger requests seat(s) on an open ride
router.post('/', protect, authorizeRoles('passenger', 'both'), async (req, res) => {
  try {
    const { rideId, requestedSeats = 1, note = '' } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(rideId)) {
      return res.status(400).json({ message: 'Invalid ride ID.' });
    }

    const seats = Number(requestedSeats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 8) {
      return res.status(400).json({ message: 'Requested seats must be a whole number (1-8).' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    if (ride.driver.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot request seats on your own ride.' });
    }

    if (ride.rideStatus !== 'open' || ride.availableSeats < 1) {
      return res.status(400).json({ message: 'This ride is no longer open for booking.' });
    }

    if (seats > ride.availableSeats) {
      return res.status(400).json({
        message: `Only ${ride.availableSeats} seat(s) available on this ride.`,
      });
    }

    const duplicate = await RideRequest.findOne({
      ride: ride._id,
      passenger: req.user._id,
      status: { $in: ['pending', 'accepted'] },
    });

    if (duplicate) {
      return res.status(409).json({
        message: `You already have a ${duplicate.status} request for this ride.`,
      });
    }

    const seatRequest = await RideRequest.create({
      ride: ride._id,
      passenger: req.user._id,
      requestedSeats: seats,
      note: String(note || '').trim(),
      status: 'pending',
    });

    await seatRequest.populate({
      path: 'ride',
      populate: { path: 'driver', select: 'name universityEmail studentOrStaffId contact' },
    });

    return res.status(201).json({ request: seatRequest });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You already have a pending or accepted request for this ride.',
      });
    }
    if (error.name === 'ValidationError') {
      const firstMsg = Object.values(error.errors)[0]?.message || 'Invalid request data.';
      return res.status(400).json({ message: firstMsg });
    }
    console.error('Create seat request error:', error);
    return res.status(500).json({ message: 'Failed to submit seat request.' });
  }
});

// GET /api/requests/my — Passenger views all their seat requests and statuses
router.get('/my', protect, authorizeRoles('passenger', 'both'), async (req, res) => {
  try {
    const requests = await RideRequest.find({ passenger: req.user._id })
      .populate({
        path: 'ride',
        populate: {
          path: 'driver',
          select: 'name universityEmail studentOrStaffId contact role',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ requests });
  } catch (error) {
    console.error('Fetch my requests error:', error);
    return res.status(500).json({ message: 'Failed to load your seat requests.' });
  }
});

// PATCH /api/requests/:id/respond — Driver accepts or rejects a pending request atomically
router.patch('/:id/respond', protect, authorizeRoles('driver', 'both'), async (req, res) => {
  try {
    const { id } = req.params;
    const rawDecision = String(req.body?.status || req.body?.action || '')
      .trim()
      .toLowerCase();

    const decisionMap = {
      accept: 'accepted',
      accepted: 'accepted',
      reject: 'rejected',
      rejected: 'rejected',
    };
    const decision = decisionMap[rawDecision];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid request ID.' });
    }
    if (!decision) {
      return res.status(400).json({ message: 'Decision must be accepted or rejected.' });
    }

    const existingRequest = await RideRequest.findById(id);
    if (!existingRequest) {
      return res.status(404).json({ message: 'Seat request not found.' });
    }

    const ride = await Ride.findById(existingRequest.ride);
    if (!ride) {
      return res.status(404).json({ message: 'Associated ride not found.' });
    }

    if (ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the ride driver can respond to this request.' });
    }

    if (existingRequest.status !== 'pending') {
      return res.status(409).json({
        message: `This request has already been ${existingRequest.status}.`,
      });
    }

    if (decision === 'rejected') {
      const rejectedReq = await RideRequest.findOneAndUpdate(
        { _id: existingRequest._id, status: 'pending' },
        { $set: { status: 'rejected' } },
        { new: true }
      ).populate('passenger', 'name universityEmail studentOrStaffId contact');

      if (!rejectedReq) {
        return res.status(409).json({ message: 'Request has already been processed.' });
      }
      return res.json({ request: rejectedReq, ride });
    }

    // decision === 'accepted'
    if (ride.rideStatus !== 'open') {
      return res.status(409).json({
        message: `Cannot accept requests because ride status is "${ride.rideStatus}".`,
      });
    }

    // Step 1: Atomically claim this pending request so concurrent double-clicks cannot double-deduct
    const lockedReq = await RideRequest.findOneAndUpdate(
      { _id: existingRequest._id, status: 'pending' },
      { $set: { status: 'accepted' } },
      { new: true }
    );

    if (!lockedReq) {
      return res.status(409).json({ message: 'This seat request has already been processed.' });
    }

    // Step 2: Atomically decrement availableSeats only when ride is open and enough seats remain
    let updatedRide = await Ride.findOneAndUpdate(
      {
        _id: ride._id,
        driver: req.user._id,
        rideStatus: 'open',
        availableSeats: { $gte: lockedReq.requestedSeats },
      },
      { $inc: { availableSeats: -lockedReq.requestedSeats } },
      { new: true }
    );

    if (!updatedRide) {
      // Roll back request to pending if seats ran out concurrently
      await RideRequest.updateOne(
        { _id: lockedReq._id, status: 'accepted' },
        { $set: { status: 'pending' } }
      );
      return res.status(409).json({
        message: 'Not enough available seats or ride is no longer open.',
      });
    }

    // Step 3: Automatically mark ride as full when availableSeats reaches 0
    if (updatedRide.availableSeats === 0) {
      const fullRide = await Ride.findOneAndUpdate(
        { _id: updatedRide._id, availableSeats: 0, rideStatus: 'open' },
        { $set: { rideStatus: 'full' } },
        { new: true }
      );
      if (fullRide) {
        updatedRide = fullRide;
      }
    }

    await lockedReq.populate('passenger', 'name universityEmail studentOrStaffId contact');
    return res.json({ request: lockedReq, ride: updatedRide });
  } catch (error) {
    console.error('Respond to request error:', error);
    return res.status(500).json({ message: 'Failed to process seat request.' });
  }
});

export default router;
