import { useMemo, useState } from 'react';
import SearchRidesTab from '../components/SearchRidesTab';
import CreateRideTab from '../components/CreateRideTab';
import MyRidesTab from '../components/MyRidesTab';
import MyRequestsTab from '../components/MyRequestsTab';
import CarRoadAnimation from '../components/CarRoadAnimation';

const TAB_ICONS = {
  search: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  'my-requests': (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  create: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  ),
  'my-rides': (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
};

export default function Dashboard({ user }) {
  const canDrive = user?.role === 'driver' || user?.role === 'both';
  const canRide = user?.role === 'passenger' || user?.role === 'both';

  const tabs = useMemo(() => {
    const list = [];
    if (canRide) {
      list.push({ id: 'search', label: 'Search & Match Rides' });
      list.push({ id: 'my-requests', label: 'My Seat Requests' });
    }
    if (canDrive) {
      list.push({ id: 'create', label: 'Create Ride' });
      list.push({ id: 'my-rides', label: 'My Rides & Incoming Requests' });
    }
    return list;
  }, [canDrive, canRide]);

  const [activeTab, setActiveTab] = useState(canRide ? 'search' : 'create');
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleRideCreated = () => {
    triggerRefresh();
    setActiveTab('my-rides');
  };

  return (
    <div className="container py-4">
      <div className="ocean-hero p-4 mb-4">
        <div className="row g-3 align-items-center position-relative">
          <div className="col-lg-7">
            <span className="badge rounded-pill bg-white text-dark fw-semibold px-3 py-1 mb-2">
              COMSATS University Islamabad &middot; Sahiwal Campus
            </span>
            <h2 className="fw-bold mb-1">Welcome, {user.name}</h2>
            <p className="mb-2 opacity-75 small">
              ID: {user.studentOrStaffId} &middot; {user.universityEmail} &middot; Contact:{' '}
              {user.contact}
            </p>
            <span className="badge bg-white text-dark px-3 py-1 rounded-pill">
              Role: {user.role === 'both' ? 'Driver & Passenger' : user.role}
            </span>
          </div>
          <div className="col-lg-5">
            <CarRoadAnimation
              fromLabel="Sahiwal City"
              toLabel="COMSATS Campus"
              compact
            />
          </div>
        </div>
      </div>

      <ul className="nav ocean-tabs gap-2 mb-4 shadow-sm flex-wrap">
        {tabs.map((tab) => (
          <li className="nav-item" key={tab.id}>
            <button
              type="button"
              className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {TAB_ICONS[tab.id]}
              <span>{tab.label}</span>
            </button>
          </li>
        ))}
      </ul>

      {activeTab === 'search' && canRide && (
        <SearchRidesTab user={user} onRequestCreated={triggerRefresh} />
      )}
      {activeTab === 'create' && canDrive && (
        <CreateRideTab onRideCreated={handleRideCreated} />
      )}
      {activeTab === 'my-rides' && canDrive && (
        <MyRidesTab refreshKey={refreshKey} onDataChanged={triggerRefresh} />
      )}
      {activeTab === 'my-requests' && canRide && (
        <MyRequestsTab refreshKey={refreshKey} />
      )}
    </div>
  );
}
