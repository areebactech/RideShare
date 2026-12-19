import { Link } from 'react-router-dom';

const ROLE_LABELS = {
  passenger: 'Passenger',
  driver: 'Driver',
  both: 'Driver & Passenger',
};

function getInitials(name = '') {
  return name
    .replace(/^\[Sample\]\s*/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'CR';
}

export default function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar navbar-expand-lg navbar-glass sticky-top py-2">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 text-decoration-none" to="/">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style={{
              width: 34,
              height: 34,
              background: 'linear-gradient(135deg, #0d9488, #062c30)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11z" />
              <circle cx="12" cy="11" r="2.5" />
            </svg>
          </span>
          <span className="brand-title fs-4 fw-bold">
            CampusRide <span>AI</span>
          </span>
          <span className="badge rounded-pill badge-ocean d-none d-sm-inline-block">
            CUI Sahiwal
          </span>
        </Link>

        <div className="ms-auto d-flex align-items-center gap-2 flex-wrap">
          {user ? (
            <>
              <div className="d-flex align-items-center gap-2 bg-white border rounded-pill py-1 ps-1 pe-3">
                <span className="avatar-circle avatar-circle-sm">{getInitials(user.name)}</span>
                <div className="lh-1">
                  <div className="fw-semibold small">{user.name}</div>
                  <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {user.studentOrStaffId} &middot; {ROLE_LABELS[user.role] || user.role}
                  </small>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline-ocean btn-sm rounded-pill px-3"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="btn btn-outline-ocean btn-sm rounded-pill px-3" to="/login">
                Login
              </Link>
              <Link className="btn btn-ocean btn-sm rounded-pill px-3" to="/register">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
