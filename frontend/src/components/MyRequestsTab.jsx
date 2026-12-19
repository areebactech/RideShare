import { useEffect, useState } from 'react';
import { fetchMyRequests } from '../api';

const REQ_BADGE = {
  pending: 'text-bg-warning',
  accepted: 'text-bg-success',
  rejected: 'text-bg-danger',
};

const RIDE_BADGE = {
  open: 'badge-ocean',
  full: 'text-bg-primary',
  completed: 'text-bg-secondary',
  cancelled: 'text-bg-danger',
};

export default function MyRequestsTab({ refreshKey }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchMyRequests()
      .then((data) => {
        if (active) setRequests(data.requests || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return <div className="text-center py-5 text-muted">Loading your seat requests...</div>;
  }

  return (
    <div>
      {error && <div className="alert alert-danger py-2">{error}</div>}

      {requests.length === 0 ? (
        <div className="card-ocean">
          <div className="card-body text-center py-5">
            <h5 className="fw-bold mb-1">No seat requests yet</h5>
            <p className="text-muted small mb-0">
              Search for an open ride and submit a seat request to track your bookings here.
            </p>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {requests.map((reqItem) => {
            const ride = reqItem.ride;
            const totalEstimate = ride ? ride.estimatedCost * reqItem.requestedSeats : 0;

            return (
              <div className="col-md-6" key={reqItem._id}>
                <div className="card-ocean card-ocean-hover h-100">
                  <div className="card-body p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className={`badge rounded-pill text-uppercase ${REQ_BADGE[reqItem.status]}`}>
                        Booking: {reqItem.status}
                      </span>
                      {ride && (
                        <span className={`badge rounded-pill text-uppercase ${RIDE_BADGE[ride.rideStatus]}`}>
                          Ride: {ride.rideStatus}
                        </span>
                      )}
                    </div>

                    {ride ? (
                      <>
                        <ul className="route-timeline my-2">
                          <li>{ride.pickupLocation}</li>
                          <li>{ride.destination}</li>
                        </ul>

                        <div className="small text-muted my-3 p-2 rounded-3 bg-light">
                          <div>
                            <strong>Departure:</strong> {ride.departureDate} at{' '}
                            <strong>{ride.departureTime}</strong>
                          </div>
                          <div>
                            <strong>Seats Requested:</strong> {reqItem.requestedSeats} (Est. Total:
                            PKR {totalEstimate})
                          </div>
                          <div>
                            <strong>Driver:</strong> {ride.driver?.name} (
                            {ride.driver?.studentOrStaffId})
                          </div>
                        </div>

                        {reqItem.note && (
                          <div className="small text-muted fst-italic mb-2">
                            Your note: &ldquo;{reqItem.note}&rdquo;
                          </div>
                        )}

                        <div className="mt-auto pt-3 border-top small">
                          {reqItem.status === 'accepted' ? (
                            <span className="text-success fw-semibold">
                              Confirmed! Driver Contact: {ride.driver?.contact}
                            </span>
                          ) : reqItem.status === 'pending' ? (
                            <span className="text-muted">Waiting for driver approval.</span>
                          ) : (
                            <span className="text-danger">This request was not accepted.</span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-muted small mb-0">Ride details unavailable.</p>
                    )}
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
