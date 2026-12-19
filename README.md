# CampusRide AI — COMSATS University Islamabad, Sahiwal Campus (MVP)

A clean, modular MERN stack MVP focused strictly on **Ride Creation, Transparent Search/Matching, and Seat Booking with Driver Approval**.

## Project Structure

```text
├── backend/
│   ├── config/db.js           # MongoDB connection
│   ├── middleware/auth.js     # JWT verification & role guards
│   ├── models/                # User, Ride, RideRequest Mongoose schemas
│   ├── routes/                # authRoutes, rideRoutes, requestRoutes
│   ├── utils/rideMatching.js  # Transparent rule-based ride match scorer
│   ├── seed.js                # Optional sample data seeder
│   ├── server.js              # Express app entrypoint
│   └── .env.example           # Backend environment template
└── frontend/
    ├── src/api.js             # Fetch API client + JWT session storage
    ├── src/components/        # Navbar + 4 role-based Dashboard tabs
    ├── src/pages/             # AuthPage (Login/Register) & Dashboard
    └── .env.example           # Frontend environment template
```

## Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

## Quick Setup (PowerShell)

### 1. Backend Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit .env to set a strong JWT_SECRET and your MONGO_URI
npm run seed   # Optional: inserts clearly marked [Sample] users & rides
npm run dev    # Starts backend on http://localhost:5000
```

### 2. Frontend Setup (new PowerShell terminal)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev    # Starts Vite dev server on http://localhost:5173
```

## Core Features & Viva Talking Points

1. **JWT Auth & Roles (`passenger`, `driver`, `both`)**: Passwords hashed with `bcryptjs`; basic email/ID format validation without claiming official institutional verification.
2. **Ride Creation**: Drivers post routes with `pickupLocation`, `destination`, `departureDate`, `departureTime`, `availableSeats`, `estimatedCost`, and comma-separated `pickupPoints` converted to an array.
3. **Transparent Ride Matching (`utils/rideMatching.js`)**: Scores open rides (0–100%) using weighted criteria (pickup/stopovers, destination, date, time proximity, seat capacity) and returns human-readable `matchReasons`.
4. **Atomic Seat Booking & Approval**: Partial unique index prevents duplicate `pending`/`accepted` requests per passenger per ride; accepting a request atomically decrements `availableSeats` via `findOneAndUpdate` (`$gte` guard + `$inc`) and marks the ride `full` when `availableSeats === 0`.

## Optional Sample Accounts (if `npm run seed` was run)

- **Driver**: `ayesha.sample@students.cuisahiwal.edu.pk` / `SamplePass123`
- **Both**: `bilal.sample@students.cuisahiwal.edu.pk` / `SamplePass123`
- **Passenger**: `sana.sample@students.cuisahiwal.edu.pk` / `SamplePass123`
