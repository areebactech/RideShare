import { useState } from 'react';
import { createRide } from '../api';

const SAHIWAL_SPOTS = [
  'COMSATS Sahiwal',
  'Farid Town',
  'High Street Sahiwal',
  'Sahiwal Bypass',
  'Pakpattan Chowk',
  'Jehaz Ground',
  'General Bus Stand Sahiwal',
  'Okara Bypass',
  'Chichawatni',
  'Arifwala',
];

const ROUTE_PRESETS = [
  {
    label: 'Farid Town → COMSATS',
    pickupLocation: 'Farid Town',
    destination: 'COMSATS Sahiwal',
    pickupPoints: 'Jehaz Ground, Sahiwal Bypass',
  },
  {
    label: 'High Street → COMSATS',
    pickupLocation: 'High Street Sahiwal',
    destination: 'COMSATS Sahiwal',
    pickupPoints: 'Pakpattan Chowk, Bypass Gate',
  },
  {
    label: 'COMSATS → Farid Town',
    pickupLocation: 'COMSATS Sahiwal',
    destination: 'Farid Town',
    pickupPoints: 'COMSATS Main Gate, Canal Bridge',
  },
];

function getTodayDate() {
  const dt = new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CreateRideTab({ onRideCreated }) {
  const [form, setForm] = useState({
    pickupLocation: '',
    destination: 'COMSATS Sahiwal',
    departureDate: getTodayDate(),
    departureTime: '08:15',
    availableSeats: 3,
    estimatedCost: 150,
    pickupPoints: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      pickupLocation: preset.pickupLocation,
      destination: preset.destination,
      pickupPoints: preset.pickupPoints,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        availableSeats: Number(form.availableSeats),
        estimatedCost: Number(form.estimatedCost),
      };
      const data = await createRide(payload);
      setSuccess(
        `Ride posted: ${data.ride.pickupLocation} → ${data.ride.destination} (${data.ride.availableSeats} seats).`
      );
      setForm((prev) => ({
        ...prev,
        pickupLocation: '',
        pickupPoints: '',
      }));
      if (onRideCreated) onRideCreated(data.ride);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card-ocean">
      <div className="card-body p-4">
        <div className="mb-3">
          <h4 className="fw-bold mb-1">Offer a Campus Ride</h4>
          <p className="text-muted small mb-0">
            Post your route to or from COMSATS Sahiwal so fellow students and staff can request seats.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
          <span className="small text-muted fw-semibold">Quick Fill:</span>
          {ROUTE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="quick-chip"
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-danger py-2">{error}</div>}
        {success && <div className="alert alert-success py-2">{success}</div>}

        <form onSubmit={handleSubmit}>
          <datalist id="sahiwal-locations">
            {SAHIWAL_SPOTS.map((spot) => (
              <option key={spot} value={spot} />
            ))}
          </datalist>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Pickup Location</label>
              <input
                type="text"
                className="form-control"
                name="pickupLocation"
                list="sahiwal-locations"
                placeholder="e.g. Farid Town"
                value={form.pickupLocation}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-semibold">Destination</label>
              <input
                type="text"
                className="form-control"
                name="destination"
                list="sahiwal-locations"
                placeholder="e.g. COMSATS Sahiwal"
                value={form.destination}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold">Departure Date</label>
              <input
                type="date"
                className="form-control"
                name="departureDate"
                value={form.departureDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold">Departure Time</label>
              <input
                type="time"
                className="form-control"
                name="departureTime"
                value={form.departureTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold">Available Seats</label>
              <input
                type="number"
                className="form-control"
                name="availableSeats"
                min={1}
                max={8}
                value={form.availableSeats}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold">Est. Cost / Seat (PKR)</label>
              <input
                type="number"
                className="form-control"
                name="estimatedCost"
                min={0}
                step={10}
                value={form.estimatedCost}
                onChange={handleChange}
                required
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-semibold">
                Optional Stopover Pickup Points{' '}
                <span className="text-muted fw-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                className="form-control"
                name="pickupPoints"
                placeholder="e.g. Jehaz Ground, Pakpattan Chowk, Sahiwal Bypass"
                value={form.pickupPoints}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="mt-4 d-flex gap-2">
            <button type="submit" className="btn btn-ocean px-4 py-2" disabled={submitting}>
              {submitting ? 'Posting Ride...' : 'Post Campus Ride'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
