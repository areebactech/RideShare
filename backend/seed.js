/**
 * OPTIONAL SAMPLE DATA SEED SCRIPT
 * Clearly marked sample users and rides for COMSATS University Islamabad, Sahiwal Campus.
 * Run with: npm run seed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Ride from './models/Ride.js';
import RideRequest from './models/RideRequest.js';

function formatDateOffset(daysFromToday) {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysFromToday);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in backend/.env');
  }

  await connectDB();

  // Clear existing collections for a clean sample dataset
  await RideRequest.deleteMany({});
  await Ride.deleteMany({});
  await User.deleteMany({});

  // Create sample users (password for all sample accounts: SamplePass123)
  const sampleUsers = await User.create([
    {
      name: '[Sample] Ayesha Khan',
      universityEmail: 'ayesha.sample@students.cuisahiwal.edu.pk',
      studentOrStaffId: 'FA22-BCS-011',
      password: 'SamplePass123',
      role: 'driver',
      contact: '0300-1112233',
    },
    {
      name: '[Sample] Bilal Ahmed',
      universityEmail: 'bilal.sample@students.cuisahiwal.edu.pk',
      studentOrStaffId: 'SP23-BSE-024',
      password: 'SamplePass123',
      role: 'both',
      contact: '0321-4445566',
    },
    {
      name: '[Sample] Sana Tariq',
      universityEmail: 'sana.sample@students.cuisahiwal.edu.pk',
      studentOrStaffId: 'FA23-BBA-008',
      password: 'SamplePass123',
      role: 'passenger',
      contact: '0333-7778899',
    },
  ]);

  const [ayesha, bilal, sana] = sampleUsers;
  const today = formatDateOffset(0);
  const tomorrow = formatDateOffset(1);

  const sampleRides = await Ride.create([
    {
      driver: ayesha._id,
      pickupLocation: 'Farid Town',
      destination: 'COMSATS Sahiwal',
      departureDate: today,
      departureTime: '08:15',
      totalSeats: 3,
      availableSeats: 3,
      estimatedCost: 150,
      pickupPoints: ['Farid Town Gol Chakkar', 'Jehaz Ground', 'Sahiwal Bypass'],
      rideStatus: 'open',
    },
    {
      driver: bilal._id,
      pickupLocation: 'High Street Sahiwal',
      destination: 'COMSATS Sahiwal',
      departureDate: tomorrow,
      departureTime: '08:30',
      totalSeats: 4,
      availableSeats: 4,
      estimatedCost: 180,
      pickupPoints: ['General Bus Stand', 'Pakpattan Chowk', 'Bypass Gate'],
      rideStatus: 'open',
    },
    {
      driver: ayesha._id,
      pickupLocation: 'COMSATS Sahiwal',
      destination: 'Farid Town',
      departureDate: tomorrow,
      departureTime: '14:30',
      totalSeats: 3,
      availableSeats: 2,
      estimatedCost: 150,
      pickupPoints: ['COMSATS Main Gate', 'Canal Bridge'],
      rideStatus: 'open',
    },
    {
      driver: bilal._id,
      pickupLocation: 'Okara Bypass',
      destination: 'COMSATS Sahiwal',
      departureDate: tomorrow,
      departureTime: '07:45',
      totalSeats: 3,
      availableSeats: 3,
      estimatedCost: 350,
      pickupPoints: ['Yousafwala', 'Qadirabad', 'Sahiwal Toll Plaza'],
      rideStatus: 'open',
    },
  ]);

  // One sample pending request from Sana on Bilal's ride
  await RideRequest.create({
    ride: sampleRides[1]._id,
    passenger: sana._id,
    requestedSeats: 1,
    note: 'Will wait near Pakpattan Chowk.',
    status: 'pending',
  });

  console.log('Sample data seeded successfully:');
  console.log('  Driver:    ayesha.sample@students.cuisahiwal.edu.pk / SamplePass123');
  console.log('  Both:      bilal.sample@students.cuisahiwal.edu.pk / SamplePass123');
  console.log('  Passenger: sana.sample@students.cuisahiwal.edu.pk / SamplePass123');

  await mongoose.connection.close();
}

seed().catch(async (err) => {
  console.error('Seed error:', err);
  await mongoose.connection.close();
  process.exit(1);
});
