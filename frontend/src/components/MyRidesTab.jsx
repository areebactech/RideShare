import { useEffect, useState } from 'react';
import { fetchMyRides, respondToRequest, updateRideStatus } from '../api';

const RIDE_STATUS_BADGE = {
  open: 'text-bg-success',
  full: 'badge-ocean',
  completed: 'text-bg-secondary',
  cancelled: 'text-bg-danger',
};

const REQ_STATUS_BADGE = {
  pending: 'text-bg-warning',
  accepted: 'text-bg-success',
  rejected: 'text-bg-danger',
};

function getInitials(name = '') {
  return name
    .replace(/^\[Sample\]\s*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'PS';
}

export default function MyRidesTab({ refreshKey, onDataChanged }) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  const loadRides = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyRides();
      setRides(data.rides || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRides();
  }, [refreshKey]);

  const handleRespond = async (requestId, decision) => {
    setFeedback({ type: '', text: '' });
    setBusyId(requestId);
    try {
      await respondToRequest(requestId, decision);
      setFeedback({
        type: 'success',
        text: `Seat request ${decision} successfully.`,
      });
      await loadRides();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message });
    } finally {
      setBusyId('');
    }
  };

  const handleRideStatus = async (rideId, rideStatus) => {
    setFeedback({ type: '', text: '' });
    setBusyId(rideId);
    try {
      await updateRideStatus(rideId, rideStatus);
      setFeedback({
        type: 'success',
        text: `Ride marked as ${rideStatus}.`,
      });
      await loadRides();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.message });
    } finally {
      setBusyId('');
    }
  };

  if (loading) {
    return <div className="text-center py-5 text-muted">Loading your posted rides...</div>;
  }

  return (
    <div>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {feedback.text && (
        <div className={`alert alert-${feedback.type} py-2`}>{feedback.text}</div>
      )}

      {rides.length === 0 ? (
        <div className="card-ocean">
          <div className="card-body text-center py-5">
            <h5 className="fw-bold mb-1">No rides posted yet</h5>
            <p className="text-muted small mb-0">
              Use the &ldquo;Create Ride&rdquo; tab to post your first COMSATS Sahiwal ride.
            </p>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {rides.map((ride) => {
            const bookedSeats = Math.max(0, ride.totalSeats - ride.availableSeats);
            const fillPct = ride.totalSeats > 0 ? Math.round((bookedSeats / ride.totalSeats) * 100) : 0;

            return (
              <div className="card-ocean" key={ride._id}>
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <h5 className="fw-bold mb-0">
                          {ride.pickupLocation} &rarr; {ride.destination}
                        </h5>
                        <span
                          className={`badge rounded-pill text-uppercase ${
                            RIDE_STATUS_BADGE[ride.rideStatus]
                          }`}
                        >
                          {ride.rideStatus}
                        </span>
                      </div>
                      <div className="small text-muted">
                        {ride.departureDate} at <strong>{ride.departureTime}</strong> &middot; PKR{' '}
                        {ride.estimatedCost}/seat &middot;{' '}
                        <strong>
                          {ride.availableSeats}/{ride.totalSeats}
                        </strong>{' '}
                        seats left
                      </div>
                      {ride.pickupPoints?.length > 0 && (
                        <div className="mt-2 d-flex flex-wrap gap-1">
                          {ride.pickupPoints.map((pt) => (
                            <span
                              key={pt}
                              className="badge rounded-pill text-bg-light border text-secondary"
                            >
                              Stop: {pt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {['open', 'full'].includes(ride.rideStatus) && (
                      <div className="d-flex align-items-center gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-ocean btn-sm"
                          disabled={busyId === ride._id}
                          onClick={() => handleRideStatus(ride._id, 'completed')}
                        >
                          Mark Completed
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={busyId === ride._id}
                          onClick={() => handleRideStatus(ride._id, 'cancelled')}
                        >
                          Cancel Ride
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Seat Occupancy Bar */}
                  <div className="mb-3">
                    <div className="d-flex justify-content-between small text-muted mb-1">
                      <span>Seat Capacity</span>
                      <span>
                        {bookedSeats} booked / {ride.totalSeats} total
                      </span>
                    </div>
                    <div className="progress" style={{ height: '7px' }}>
                      <div
                        className="progress-bar"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: '#0d9488',
                        }}
                      />
                    </div>
                  </div>

                  <h6 className="small text-uppercase text-muted fw-bold mb-2">
                    Incoming Seat Requests ({ride.requests?.length || 0})
                  </h6>

                  {!ride.requests || ride.requests.length === 0 ? (
                    <p className="text-muted small mb-0">No passenger requests yet.</p>
                  ) : (
                    <div className="list-group">
                      {ride.requests.map((reqItem) => {
                        const canAccept =
                          reqItem.status === 'pending' &&
                          ride.rideStatus === 'open' &&
                          ride.availableSeats >= reqItem.requestedSeats;

                        return (
                          <div
                            key={reqItem._id}
                            className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-2"
                          >
                            <div className="d-flex align-items-center gap-2">
                              <span className="avatar-circle avatar-circle-sm">
                                {getInitials(reqItem.passenger?.name)}
                              </span>
                              <div>
                                <div className="fw-semibold small">
                                  {reqItem.passenger?.name || 'Passenger'}{' '}
                                  <span className="text-muted fw-normal">
                                    ({reqItem.passenger?.studentOrStaffId}) &middot;{' '}
                                    {reqItem.passenger?.contact}
                                  </span>
                                </div>
                                <div className="small text-muted">
                                  Requested: <strong>{reqItem.requestedSeats}</strong> seat(s)
                                  {reqItem.note ? ` • "${reqItem.note}"` : ''}
                                </div>
                              </div>
                            </div>

                            <div className="d-flex align-items-center gap-2">
                              <span
                                className={`badge rounded-pill text-uppercase ${
                                  REQ_STATUS_BADGE[reqItem.status]
                                }`}
                              >
                                {reqItem.status}
                              </span>

                              {reqItem.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-ocean btn-sm"
                                    disabled={!canAccept || busyId === reqItem._id}
                                    title={
                                      !canAccept
                                        ? 'Not enough seats remaining or ride not open'
                                        : 'Accept seat request'
                                    }
                                    onClick={() => handleRespond(reqItem._id, 'accepted')}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm"
                                    disabled={busyId === reqItem._id}
                                    onClick={() => handleRespond(reqItem._id, 'rejected')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
