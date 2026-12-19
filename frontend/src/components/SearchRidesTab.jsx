import { useEffect, useState } from 'react';
import { createSeatRequest, searchRides } from '../api';

const STATUS_BADGE = {
  pending: 'text-bg-warning',
  accepted: 'text-bg-success',
  rejected: 'text-bg-danger',
};

const QUICK_ROUTES = [
  { label: 'Farid Town → COMSATS', pickupLocation: 'Farid Town', destination: 'COMSATS Sahiwal' },
  { label: 'High Street → COMSATS', pickupLocation: 'High Street', destination: 'COMSATS Sahiwal' },
  { label: 'COMSATS → Farid Town', pickupLocation: 'COMSATS Sahiwal', destination: 'Farid Town' },
  { label: 'Okara → COMSATS', pickupLocation: 'Okara', destination: 'COMSATS Sahiwal' },
];

function getScoreBadgeClass(score) {
  if (score >= 75) return 'text-bg-success';
  if (score >= 45) return 'text-bg-warning';
  return 'text-bg-secondary';
}

function getInitials(name = '') {
  return name
    .replace(/^\[Sample\]\s*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'DR';
}

export default function SearchRidesTab({ user, onRequestCreated }) {
  const [filters, setFilters] = useState({
    pickupLocation: '',
    destination: '',
    departureDate: '',
    departureTime: '',
    seatsNeeded: 1,
  });
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });
  const [seatInputs, setSeatInputs] = useState({});
  const [noteInputs, setNoteInputs] = useState({});
  const [submittingId, setSubmittingId] = useState('');

  const canBook = user?.role === 'passenger' || user?.role === 'both';

  const runSearch = async (queryParams = filters) => {
    setLoading(true);
    setError('');
    try {
      const data = await searchRides(queryParams);
      setRides(data.rides || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch({});
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActionMsg({ type: '', text: '' });
    runSearch(filters);
  };

  const applyQuickRoute = (preset) => {
    const next = {
      ...filters,
      pickupLocation: preset.pickupLocation,
      destination: preset.destination,
    };
    setFilters(next);
    setActionMsg({ type: '', text: '' });
    runSearch(next);
  };

  const handleReset = () => {
    const empty = {
      pickupLocation: '',
      destination: '',
      departureDate: '',
      departureTime: '',
      seatsNeeded: 1,
    };
    setFilters(empty);
    setActionMsg({ type: '', text: '' });
    runSearch(empty);
  };

  const handleRequestSeat = async (ride) => {
    setActionMsg({ type: '', text: '' });
    setSubmittingId(ride._id);
    const requestedSeats = Number(seatInputs[ride._id] ?? filters.seatsNeeded ?? 1);
    const note = noteInputs[ride._id] || '';

    try {
      await createSeatRequest({
        rideId: ride._id,
        requestedSeats,
        note,
      });
      setActionMsg({
        type: 'success',
        text: `Seat request (${requestedSeats}) sent to ${ride.driver?.name || 'driver'}.`,
      });
      await runSearch(filters);
      if (onRequestCreated) onRequestCreated();
    } catch (err) {
      setActionMsg({ type: 'danger', text: err.message });
    } finally {
      setSubmittingId('');
    }
  };

  const hasActiveFilters = Boolean(
    filters.pickupLocation.trim() ||
      filters.destination.trim() ||
      filters.departureDate ||
      filters.departureTime
  );

  return (
    <div>
      <div className="card-ocean mb-4">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h4 className="fw-bold mb-1">Search &amp; Match Campus Rides</h4>
              <p className="text-muted small mb-0">
                Transparent rule-based matching across pickup points, destination, schedule, and open seats.
              </p>
            </div>
            <span className="badge rounded-pill badge-ocean px-3 py-2">
              {rides.length} Open Ride{rides.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span className="small text-muted fw-semibold">Popular Routes:</span>
            {QUICK_ROUTES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="quick-chip"
                onClick={() => applyQuickRoute(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit}>
            <div className="row g-2 align-items-end">
              <div className="col-md-3">
                <label className="form-label small fw-semibold mb-1">Pickup / Stopover</label>
                <input
                  type="text"
                  className="form-control"
                  name="pickupLocation"
                  placeholder="e.g. Farid Town"
                  value={filters.pickupLocation}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="col-md-3">
                <label className="form-label small fw-semibold mb-1">Destination</label>
                <input
                  type="text"
                  className="form-control"
                  name="destination"
                  placeholder="e.g. COMSATS Sahiwal"
                  value={filters.destination}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="col-md-2">
                <label className="form-label small fw-semibold mb-1">Date</label>
                <input
                  type="date"
                  className="form-control"
                  name="departureDate"
                  value={filters.departureDate}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="col-md-2">
                <label className="form-label small fw-semibold mb-1">Time (optional)</label>
                <input
                  type="time"
                  className="form-control"
                  name="departureTime"
                  value={filters.departureTime}
                  onChange={handleFilterChange}
                />
              </div>

              <div className="col-md-2">
                <label className="form-label small fw-semibold mb-1">Seats Needed</label>
                <input
                  type="number"
                  className="form-control"
                  name="seatsNeeded"
                  min={1}
                  max={8}
                  value={filters.seatsNeeded}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="mt-3 d-flex gap-2 flex-wrap">
              <button type="submit" className="btn btn-ocean btn-sm px-4" disabled={loading}>
                {loading ? 'Searching...' : 'Find Matching Rides'}
              </button>
              <button
                type="button"
                className="btn btn-outline-ocean btn-sm px-3"
                onClick={handleReset}
                disabled={loading}
              >
                Show All Open Rides
              </button>
            </div>
          </form>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {actionMsg.text && (
        <div className={`alert alert-${actionMsg.type} py-2`}>{actionMsg.text}</div>
      )}

      {loading ? (
        <div className="text-center py-5 text-muted">Finding matching rides...</div>
      ) : rides.length === 0 ? (
        <div className="card-ocean">
          <div className="card-body text-center py-5">
            <h5 className="fw-bold mb-1">No matching open rides found</h5>
            <p className="text-muted small mb-3">
              Try broadening your pickup/destination keywords or clearing the date/time filter.
            </p>
            <button type="button" className="btn btn-outline-ocean btn-sm" onClick={handleReset}>
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {rides.map((ride) => {
            const isOwnRide = ride.driver?._id === user?.id;
            const existingReq = ride.myRequest;
            const isBlockedByExisting =
              existingReq && ['pending', 'accepted'].includes(existingReq.status);

            return (
              <div className="col-md-6" key={ride._id}>
                <div className="card-ocean card-ocean-hover h-100">
                  <div className="card-body d-flex flex-column p-4">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div className="d-flex flex-wrap gap-1">
                        <span
                          className={`badge rounded-pill ${
                            hasActiveFilters
                              ? getScoreBadgeClass(ride.matchScore)
                              : 'badge-ocean'
                          }`}
                        >
                          {hasActiveFilters ? `${ride.matchScore}% Match` : 'Open Ride'}
                        </span>
                        <span className="badge rounded-pill text-bg-light border text-dark">
                          PKR {ride.estimatedCost} / seat
                        </span>
                      </div>
                      <span className="badge rounded-pill bg-dark text-white">
                        {ride.availableSeats} seat{ride.availableSeats > 1 ? 's' : ''} left
                      </span>
                    </div>

                    <ul className="route-timeline my-2">
                      <li>{ride.pickupLocation}</li>
                      <li>{ride.destination}</li>
                    </ul>

                    <div className="d-flex align-items-center gap-2 my-3 p-2 rounded-3 bg-light">
                      <span className="avatar-circle avatar-circle-sm">
                        {getInitials(ride.driver?.name)}
                      </span>
                      <div className="small lh-sm">
                        <div className="fw-semibold">
                          {ride.driver?.name}{' '}
                          <span className="text-muted fw-normal">
                            ({ride.driver?.studentOrStaffId})
                          </span>
                        </div>
                        <div className="text-muted">
                          Departs {ride.departureDate} at <strong>{ride.departureTime}</strong>
                        </div>
                      </div>
                    </div>

                    {ride.pickupPoints?.length > 0 && (
                      <div className="mb-3 d-flex flex-wrap gap-1">
                        {ride.pickupPoints.map((pt) => (
                          <span key={pt} className="badge rounded-pill text-bg-light border text-secondary">
                            Stop: {pt}
                          </span>
                        ))}
                      </div>
                    )}

                    {ride.matchReasons?.length > 0 && (
                      <div className="match-box p-2 mb-3 small">
                        <strong className="d-block text-dark mb-1" style={{ fontSize: '0.76rem' }}>
                          WHY THIS MATCHED
                        </strong>
                        <span className="text-secondary">{ride.matchReasons.join(' • ')}</span>
                      </div>
                    )}

                    <div className="mt-auto pt-3 border-top">
                      {isOwnRide ? (
                        <span className="badge rounded-pill text-bg-secondary">Your Posted Ride</span>
                      ) : isBlockedByExisting ? (
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                          <span className={`badge rounded-pill ${STATUS_BADGE[existingReq.status]}`}>
                            Request {existingReq.status} ({existingReq.requestedSeats} seat
                            {existingReq.requestedSeats > 1 ? 's' : ''})
                          </span>
                          {existingReq.status === 'accepted' && (
                            <small className="text-success fw-semibold">
                              Driver Contact: {ride.driver?.contact}
                            </small>
                          )}
                        </div>
                      ) : !canBook ? (
                        <small className="text-muted">
                          Switch to a Passenger or Both account to request seats.
                        </small>
                      ) : (
                        <div className="row g-2 align-items-center">
                          <div className="col-3">
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              min={1}
                              max={ride.availableSeats}
                              value={
                                seatInputs[ride._id] ??
                                Math.min(Number(filters.seatsNeeded) || 1, ride.availableSeats)
                              }
                              onChange={(e) =>
                                setSeatInputs((prev) => ({
                                  ...prev,
                                  [ride._id]: e.target.value,
                                }))
                              }
                              aria-label="Seats to request"
                            />
                          </div>
                          <div className="col-5">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Pickup note (optional)"
                              maxLength={200}
                              value={noteInputs[ride._id] || ''}
                              onChange={(e) =>
                                setNoteInputs((prev) => ({
                                  ...prev,
                                  [ride._id]: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div className="col-4 d-grid">
                            <button
                              type="button"
                              className="btn btn-ocean btn-sm"
                              disabled={submittingId === ride._id}
                              onClick={() => handleRequestSeat(ride)}
                            >
                              {submittingId === ride._id ? 'Sending...' : 'Request Seat'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
