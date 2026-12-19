import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import rideRoutes from './routes/rideRoutes.js';
import requestRoutes from './routes/requestRoutes.js';

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('ERROR: MONGO_URI and JWT_SECRET must be defined in backend/.env');
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: CLIENT_URL.split(',').map((u) => u.trim()),
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CampusRide AI API (COMSATS Sahiwal)' });
});

app.use('/api/auth', authRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/requests', requestRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'API route not found.' });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CampusRide AI backend running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start backend:', err.message);
    process.exit(1);
  });
